// Cupom de 58 ou 80 mm: direto na impressora Bluetooth (Chrome no Android, Bluefy no iPhone) ou, no computador, na impressora do Windows.
(function () {
  'use strict';
  var C = window.CONFIG, P = window.PAINEL, $ = function (s) { return document.querySelector(s); }, COL = 32;
  function reais(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }
  function ascii(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e\n]/g, '?'); }
  function quebrar(t, w) {
    var out = [], l = '';
    ascii(t).split(/\s+/).forEach(function (p) {
      while (p.length > w) { if (l) { out.push(l); l = ''; } out.push(p.slice(0, w)); p = p.slice(w); }
      if (!l) l = p; else if ((l + ' ' + p).length <= w) l += ' ' + p; else { out.push(l); l = p; }
    });
    if (l) out.push(l);
    return out;
  }
  function duas(esq, dir) {
    esq = ascii(esq); dir = ascii(dir);
    var sobra = COL - dir.length - 1;
    if (esq.length > sobra) { var q = quebrar(esq, sobra); var ult = q.pop(); return q.concat([ult + ' '.repeat(Math.max(1, COL - ult.length - dir.length)) + dir]); }
    return [esq + ' '.repeat(COL - esq.length - dir.length) + dir];
  }
  function textoCupom(p) {
    var d = new Date(p.criado_em), L = [ascii(C.nome).toUpperCase(), P.local(p).toUpperCase() + '   PEDIDO ' + p.numero, d.toLocaleDateString('pt-BR') + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2), '-'.repeat(COL)];
    p.itens.forEach(function (i) { L = L.concat(duas(i.q + 'x ' + P.nomeItem(i), reais(i.q * i.preco))); if (i.sabores.length) L = L.concat(quebrar('   ' + i.sabores.join(', '), COL)); if (i.adicionais && i.adicionais.length) L = L.concat(quebrar('+ ' + i.adicionais.map(function (a) { return a.nome; }).join(', '), COL)); });
    var en = p.entrega; L.push('-'.repeat(COL));
    if (en) L = L.concat(duas('Taxa de entrega', en.taxa == null ? 'a combinar' : reais(en.taxa)));
    L = L.concat(duas('TOTAL', reais(p.total)), quebrar('Cliente: ' + p.cliente, COL));
    if (en) { L = L.concat(quebrar('Fone: ' + P.fone(en.telefone), COL), quebrar('End.: ' + en.rua, COL), quebrar('Bairro: ' + en.bairro, COL)); if (en.referencia) L = L.concat(quebrar('Ref.: ' + en.referencia, COL)); L = L.concat(quebrar('PAGAR: ' + P.pagar(en), COL)); }
    if (p.obs) L = L.concat(quebrar('Obs: ' + p.obs, COL));
    if (p.pagamento) L.push('PAGO: ' + ascii(p.pagamento));
    return L.join('\n');
  }
  var ANDROID = /Android/i.test(navigator.userAgent), IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function marcarImpresso(p) { P.mudar(p, { impresso: true }); }
  function imprimir(p) {
    if (navigator.bluetooth && (ANDROID || IOS)) {
      ((BT.dev && BT.dev.gatt.connected && BT.ch) ? Promise.resolve() : escolherImpressora()).then(function () { return escreverBT(textoCupom(p)); })
        .then(function () { marcarImpresso(p); P.aviso('Cupom enviado para a impressora'); })
        .catch(function (e) { BT.ch = null; P.aviso(e && e.name === 'NotFoundError' ? 'Nenhuma impressora escolhida' : 'Não consegui imprimir. Ligue a impressora e tente de novo.', true); });
      return;
    }
    papel(p);
  }
  function papel(p) { $('#cupom-print').textContent = textoCupom(p); window.print(); marcarImpresso(p); }
  // ---- impressão automática por Bluetooth (Chrome no Android) ----
  var BT = { dev: null, ch: null, ligada: false, fila: [], ocupado: false, wake: null };
  var SERVICOS = ['000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb',
    '0000fee7-0000-1000-8000-00805f9b34fb', '0000fff0-0000-1000-8000-00805f9b34fb', '0000ff12-0000-1000-8000-00805f9b34fb',
    '0000ae30-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
  function estadoAuto(txt, cls) { var e = $('#auto-estado'); e.textContent = txt; e.className = 'auto-estado' + (cls ? ' ' + cls : ''); }
  function acharCaracteristica(server) {
    return server.getPrimaryServices().then(function (ss) {
      var achado = null;
      return ss.reduce(function (cadeia, s) {
        return cadeia.then(function () {
          if (achado) return;
          return s.getCharacteristics().then(function (cs) {
            cs.forEach(function (c) { if (!achado && (c.properties.write || c.properties.writeWithoutResponse)) achado = c; });
          }).catch(function () {});
        });
      }, Promise.resolve()).then(function () { if (!achado) throw new Error('sem caracteristica'); return achado; });
    });
  }
  function conectarBT() {
    return BT.dev.gatt.connect().then(acharCaracteristica).then(function (c) { BT.ch = c; });
  }
  function escreverBT(txt) {
    var bytes;
    bytes = new Uint8Array([0x1b, 0x40].concat(Array.prototype.slice.call(new TextEncoder().encode(ascii(txt) + '\n\n\n\n'))));
    var i = 0, ch = BT.ch, sem = ch.properties.writeWithoutResponse;
    function prox() {
      if (i >= bytes.length) return Promise.resolve();
      var pedaco = bytes.slice(i, i + 100); i += 100;
      var w = (sem && ch.writeValueWithoutResponse) ? ch.writeValueWithoutResponse(pedaco) : ch.writeValue(pedaco);
      return w.then(function () { return new Promise(function (r) { setTimeout(r, 30); }); }).then(prox);
    }
    return prox();
  }
  function rodarFila() {
    if (BT.ocupado || !BT.fila.length) return;
    BT.ocupado = true;
    var p = BT.fila[0];
    var pronto = (BT.dev.gatt.connected && BT.ch) ? Promise.resolve() : conectarBT();
    pronto.then(function () { return escreverBT(textoCupom(p)); })
      .then(function () { BT.ultimoOk = true; BT.fila.shift(); marcarImpresso(p); estadoAuto('Ligada. Último cupom: pedido ' + p.numero, 'ok'); })
      .catch(function () { BT.ultimoOk = false; BT.ch = null; estadoAuto('Não consegui imprimir o pedido ' + p.numero + '. Veja se a impressora está ligada e perto. Vou tentar de novo.', 'ruim'); })
      .then(function (ok) { BT.ocupado = false; if (BT.fila.length) setTimeout(rodarFila, BT.ultimoOk ? 700 : 4000); });
  }
  function escolherImpressora() {
    return navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVICOS })
      .then(function (d) { BT.dev = d; d.addEventListener('gattserverdisconnected', function () { BT.ch = null; }); return conectarBT(); });
  }
  function ligarAuto() {
    if (!navigator.bluetooth) return;
    estadoAuto('Procurando… escolha a sua impressora na lista.', '');
    escolherImpressora()
      .then(function () {
        BT.ligada = true; $('#btn-auto').textContent = 'Impressão automática LIGADA';
        estadoAuto('Ligada. Deixe esta tela aberta e o celular com a tela acesa. Cada pedido novo imprime sozinho.', 'ok');
        if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { BT.wake = w; }).catch(function () {});
        // cupom de teste curto
        return escreverBT('IMPRESSAO AUTOMATICA\nLIGADA\n' + ascii(C.nome || ''));
      })
      .catch(function (e) {
        BT.ligada = false;
        estadoAuto(e && e.name === 'NotFoundError' ? 'Nenhuma impressora escolhida.' : 'Não deu para conectar. Ligue a impressora, deixe o Bluetooth do celular ligado e tente de novo.', 'ruim');
      });
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && BT.ligada && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { BT.wake = w; }).catch(function () {});
  });
  // ---- impressão automática no computador: usa a impressora padrão do Windows ----
  var PC = { ligada: false, fila: [], ocupado: false };
  function le(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function grava(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function filaPC(l) {
    l.forEach(function (x) { if (!PC.fila.some(function (f) { return f.id === x.id; })) PC.fila.push(x); }); if (PC.ocupado) return; PC.ocupado = true;
    (function prox() { var p = PC.fila[0]; if (!p) { PC.ocupado = false; return; } papel(p); PC.fila.shift(); estadoAuto('Impressão automática ligada. Último cupom enviado: pedido ' + p.numero + '.', 'ok'); setTimeout(prox, 1500); })();
  }
  function prepararPC(b) {
    $('#ajuda-pc').hidden = false;
    $('#atalho').textContent = '"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --kiosk-printing --autoplay-policy=no-user-gesture-required --user-data-dir="C:\\QbombomCaixa" --app=https://qbombom-caixa.vercel.app';
    $('#copiar').addEventListener('click', function () { navigator.clipboard.writeText($('#atalho').textContent).then(function () { P.aviso('Texto copiado'); }, function () { P.aviso('Selecione o texto e copie com Ctrl + C', true); }); });
    var larg = le('sorv_papel') === '80' ? '80' : '58';
    function usa(v) { document.body.classList.toggle('papel80', v === '80'); }
    usa(larg); document.querySelectorAll('[name=papel]').forEach(function (r) { r.checked = r.value === larg; r.addEventListener('change', function () { grava('sorv_papel', r.value); usa(r.value); }); });
    function mostra() { b.textContent = PC.ligada ? 'Impressão automática ligada' : 'Ligar impressão automática'; b.setAttribute('aria-pressed', PC.ligada); estadoAuto(PC.ligada ? 'Cada pedido novo vai para a impressora deste computador. Deixe o painel aberto.' : '', PC.ligada ? 'ok' : ''); }
    PC.ligada = le('sorv_imprime') === '1'; mostra();
    b.addEventListener('click', function () { PC.ligada = !PC.ligada; grava('sorv_imprime', PC.ligada ? '1' : '0'); mostra(); });
  }
  (function () {
    var b = $('#btn-auto');
    if (!ANDROID && !IOS) { prepararPC(b); return; }
    if (!navigator.bluetooth) {
      b.hidden = true;
      estadoAuto(ANDROID ? 'Impressão automática precisa do navegador Chrome. Abra o painel no Chrome.' : 'No iPhone, abra este painel no app grátis Bluefy (App Store) para imprimir direto e ligar a impressão automática.', '');
      return;
    }
    b.addEventListener('click', ligarAuto);
  })();

  window.CUPOM = { imprimir: imprimir, texto: textoCupom, atrasados: function (l) { if (PC.ligada && l.length) filaPC(l); }, novos: function (l) { if (PC.ligada) { filaPC(l); return; } if (!BT.ligada) return; l.forEach(function (x) { if (!BT.fila.some(function (f) { return f.id === x.id; })) BT.fila.push(x); }); rodarFila(); } };
})();
