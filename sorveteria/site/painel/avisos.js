// Aviso de pedido novo na tela do computador. A escolha fica guardada neste navegador.
(function () {
  'use strict';
  var P = window.PAINEL, $ = function (s) { return document.querySelector(s); }, b = $('#btn-avisos'), est = $('#avisos-estado'), abertos = {}, ligado = false;
  var MOVEL = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  window.AVISOS = { novos: function () {}, limpar: function () {}, flutuante: function () {} };
  if (MOVEL) { b.hidden = true; return; }
  function guarda(v) { try { localStorage.setItem('sorv_avisos', v ? '1' : '0'); } catch (e) {} }
  function quer() { try { return localStorage.getItem('sorv_avisos') === '1'; } catch (e) { return false; } }
  function mostra() {
    var neg = Notification.permission === 'denied'; ligado = quer() && Notification.permission === 'granted';
    b.textContent = ligado ? 'Avisos ligados' : 'Ligar avisos no PC'; b.setAttribute('aria-pressed', ligado);
    est.hidden = !neg; if (neg) est.textContent = 'O navegador bloqueou os avisos. Clique no ícone ao lado do endereço do site, permita Notificações e atualize a página.';
  }
  function lanca(titulo, corpo, tag, ped) {
    var n; try { n = new Notification(titulo, { body: corpo, tag: tag, icon: '/assets/logo/aviso.png', requireInteraction: !!ped }); } catch (e) { return; }
    n.onclick = function () { window.focus(); if (ped) ir(ped); n.close(); };
    if (ped) abertos[ped.id] = n;
  }
  // janela pequena que o Chrome e o Edge mantêm por cima de qualquer programa
  var fl = null, bf = $('#btn-flutua');
  function esperando() { return P.pedidos().filter(function (p) { return p.status === 'novo'; }); }
  function flutuante(chegou) {
    if (!fl) return; var l = esperando(), m = fl.document.querySelector('main'), e = P.esc;
    var h = l.length ? '<h1>' + (l.length === 1 ? '1 pedido esperando' : l.length + ' pedidos esperando') + '</h1>' + l.slice().reverse().map(function (p) {
      return '<article data-id="' + p.id + '"><p class="fl-m"><b>' + P.local(p) + '</b><span>' + e(p.cliente) + '</span></p><ul>' + p.itens.map(function (i) { return '<li>' + i.q + 'x ' + e(P.nomeItem(i)) + (i.sabores.length ? '<small>' + e(i.sabores.join(', ')) + '</small>' : '') + (i.adicionais && i.adicionais.length ? '<small>Com ' + e(i.adicionais.map(function (a) { return a.nome.toLowerCase(); }).join(', ')) + '</small>' : '') + '</li>'; }).join('') + '</ul>' + (p.entrega ? '<p class="fl-e">' + e(p.entrega.rua + ', ' + p.entrega.bairro) + '<small>' + e(P.pagar(p.entrega)) + '</small></p>' : '') + (p.obs ? '<p class="fl-o">' + e(p.obs) + '</p>' : '') + '<div class="fl-b"><b>' + P.reais(p.total) + '</b><button type="button" class="btn-sec" data-ver>Ver</button><button type="button" class="btn-pri" data-comeca>Começar</button></div></article>'; }).join('')
      : '<p class="fl-v">Nenhum pedido esperando.<small>Quando chegar, ele aparece aqui.</small></p>';
    if (m.dataset.h !== h) { m.innerHTML = h; m.dataset.h = h; } fl.document.body.classList.toggle('tem', !!l.length); fl.document.title = l.length ? '(' + l.length + ') Pedidos' : 'Pedidos';
    if (chegou) { fl.scrollTo(0, 0); m.classList.remove('chegou'); void m.offsetWidth; m.classList.add('chegou'); }
  }
  function mostraFl() { bf.textContent = fl ? 'Fechar janela por cima' : 'Abrir janela por cima de tudo'; bf.setAttribute('aria-pressed', !!fl); }
  if ('documentPictureInPicture' in window) {
    bf.hidden = false;
    bf.addEventListener('click', function () {
      if (fl) { fl.close(); return; }
      window.documentPictureInPicture.requestWindow({ width: 360, height: 420 }).then(function (w) {
        fl = w; var c = w.document.createElement('style'); c.textContent = [].map.call(document.styleSheets, function (f) { return [].map.call(f.cssRules, function (r) { return r.cssText; }).join('\n'); }).join('\n'); w.document.head.appendChild(c); w.document.documentElement.lang = 'pt-BR'; w.document.body.className = 'flut'; w.document.body.innerHTML = '<main></main>';
        w.document.addEventListener('click', function (e) {
          var a = e.target.closest('article'), p = a && P.pedidos().find(function (x) { return x.id === a.dataset.id; }); if (!p) return;
          if (e.target.closest('[data-comeca]')) P.mudar(p, { status: 'preparando', mudou_em: new Date().toISOString() });
          if (e.target.closest('[data-ver]')) { window.focus(); ir(p); }
        });
        w.addEventListener('pagehide', function () { fl = null; mostraFl(); }); mostraFl(); flutuante();
      }).catch(function () { P.aviso('Não deu para abrir a janela. Atualize o Chrome ou o Edge.', true); });
    });
  }
  function ir(p) { P.irPara('pedidos'); var c = document.querySelector('.ped[data-id="' + p.id + '"]'); if (c) { c.scrollIntoView({ block: 'center' }); c.classList.add('chama'); setTimeout(function () { c.classList.remove('chama'); }, 2400); } }
  if (!('Notification' in window)) { b.hidden = true; window.AVISOS.flutuante = flutuante; window.AVISOS.novos = function () { flutuante(true); }; return; }
  b.addEventListener('click', function () {
    if (ligado) { guarda(false); mostra(); P.aviso('Avisos desligados neste computador'); return; }
    Promise.resolve(Notification.requestPermission()).then(function (r) { guarda(r === 'granted'); mostra(); if (ligado) lanca('Avisos ligados', 'Cada pedido novo vai aparecer aqui, mesmo com o painel minimizado.', 'teste'); });
  });
  window.AVISOS = {
    flutuante: function () { flutuante(); },
    novos: function (l) { flutuante(true); if (ligado) l.forEach(function (p) { lanca(p.entrega ? 'Pedido para entrega' : 'Mesa ' + p.mesa + ' fez um pedido', p.itens.map(function (i) { return i.q + 'x ' + P.nomeItem(i); }).join(', ') + '\n' + P.reais(p.total) + ', ' + p.cliente, 'ped-' + p.id, p); }); },
    // o aviso some sozinho quando alguém começa a montar o pedido
    limpar: function (l) { l.forEach(function (p) { if (p.status !== 'novo' && abertos[p.id]) { abertos[p.id].close(); delete abertos[p.id]; } }); }
  };
  mostra();
})();
