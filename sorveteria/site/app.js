(function () {
  'use strict';
  var C = window.CONFIG, S = window.SORVETE, $ = function (s) { return document.querySelector(s); };
  var API = C.supabaseUrl + '/rest/v1/', CAB = { apikey: C.supabaseKey, 'Content-Type': 'application/json' };
  var produtos = [], sabores = [], mesa = null, BOLA = 'Sorvete na bola';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reais(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }
  function ler(k, v) { try { return JSON.parse(localStorage.getItem('friozim_' + k)) || v; } catch (e) { return v; } }
  function gravar(k, v) { try { v == null ? localStorage.removeItem('friozim_' + k) : localStorage.setItem('friozim_' + k, JSON.stringify(v)); } catch (e) {} }
  function slug(s) { return 'cat-' + String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'); }
  function pega(u) { return fetch(API + u, { headers: CAB }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function rpc(n, corpo) {
    return fetch(API + 'rpc/' + n, { method: 'POST', headers: CAB, body: JSON.stringify(corpo) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
  }
  var tA; function aviso(t) { var a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(tA); tA = setTimeout(function () { a.classList.remove('ver'); }, 2400); }
  function foto(u) { return /^(\/assets\/|https:\/\/)/.test(u || '') ? u : '/assets/icone.svg'; }

  document.title = C.nome + ' Sorveteria: cardápio';
  $('#topo-nome').textContent = $('#rodape-nome').textContent = C.nome;
  var CAIXA = C.retirada !== 'mesa';
  $('#rodape-frase').textContent = CAIXA ? 'Peça da mesa, retire no caixa.' : 'Peça da mesa, a gente leva até você.';
  $('#nota-paga').textContent = CAIXA ? 'Você paga e retira no caixa.' : 'A gente leva até a mesa. Você paga no caixa.';

  // ---------- mesa: o QR abre /m/codigo ----------
  var naUrl = (/^\/m\/([a-z0-9]{6,12})\/?$/i.exec(location.pathname) || [])[1];
  function acharMesa() {
    var g = ler('mesa', null), cod = naUrl || (g && Date.now() - g.em < 4 * 36e5 ? g.codigo : null);
    if (!cod) return Promise.resolve();
    return rpc('sorv_mesa', { cod: cod }).then(function (n) {
      if (!n) { gravar('mesa', null); if (naUrl) aviso('Este QR Code não vale mais. Peça ajuda no caixa.'); return; }
      mesa = { codigo: cod.toLowerCase(), numero: n }; gravar('mesa', { codigo: mesa.codigo, em: naUrl ? Date.now() : g.em });
      $('#topo-mesa').textContent = 'Mesa ' + n; $('#topo-mesa').hidden = false;
    }).catch(function () { if (naUrl) aviso('Sem internet para achar a mesa. Tente recarregar.'); });
  }

  // ---------- sacola: cada linha é produto + sabores ----------
  var sacola = ler('sacola', []); if (!Array.isArray(sacola)) sacola = [];
  function prod(id) { return produtos.find(function (p) { return p.id === id; }); }
  function sab(id) { return sabores.find(function (s) { return s.id === id; }); }
  function chave(l) { return l.id + '|' + (l.sabores || []).slice().sort().join(','); }
  function por(id, q, sb) {
    var l = { id: id, q: q, sabores: sb || [] }, ja = sacola.find(function (x) { return chave(x) === chave(l); });
    if (ja) { ja.q = Math.min(20, ja.q + q); if (ja.q <= 0) sacola.splice(sacola.indexOf(ja), 1); } else if (q > 0) sacola.push(l);
    mudou(q > 0);
  }
  function quantos(id) { return sacola.reduce(function (s, l) { return s + (l.id === id ? l.q : 0); }, 0); }
  function total() { return sacola.reduce(function (s, l) { var p = prod(l.id); return s + (p ? p.preco * l.q : 0); }, 0); }
  function mudou(bate) {
    gravar('sacola', sacola);
    var n = sacola.reduce(function (s, l) { return s + l.q; }, 0), b = $('#barra');
    b.hidden = !n; document.body.classList.toggle('tem-barra', !!n); $('#barra-n').textContent = n; $('#barra-total').textContent = reais(total());
    if (bate) { b.classList.remove('bate'); void b.offsetWidth; b.classList.add('bate'); if (navigator.vibrate) navigator.vibrate(12); }
    document.querySelectorAll('[data-prod]').forEach(function (el) { var p = prod(el.dataset.prod); if (p) el.querySelector('.prod-acao').innerHTML = acao(p); });
    if (!$('#f-pedido').hidden) desenharPedido();
  }
  function acao(p) {
    var q = quantos(p.id);
    if (!q || p.sabores_max) return '<button type="button" class="mais" data-mais="' + p.id + '" aria-label="Pôr ' + esc(p.nome) + ' no pedido">+</button>';
    return '<div class="passo"><button type="button" data-menos="' + p.id + '" aria-label="Tirar um">−</button><span>' + q + '</span><button type="button" data-mais="' + p.id + '" aria-label="Pôr mais um">+</button></div>';
  }

  // ---------- cardápio ----------
  function desenhar() {
    var cats = []; produtos.forEach(function (p) { if (p.categoria !== BOLA && cats.indexOf(p.categoria) < 0) cats.push(p.categoria); });
    var ordem = Object.keys(C.categorias); cats.sort(function (a, b) { return (ordem.indexOf(a) + 1 || 99) - (ordem.indexOf(b) + 1 || 99); });
    var temBola = bolas().length > 0; $('#monte').hidden = !temBola;
    $('#trilho').innerHTML = (temBola ? '<a href="#monte">Monte o seu</a>' : '') + cats.map(function (c) { return '<a href="#' + slug(c) + '">' + esc(c) + '</a>'; }).join('');
    $('#categorias').innerHTML = cats.map(function (c) {
      var k = C.categorias[c] || { tema: 'branco', titulo: c }, its = produtos.filter(function (p) { return p.categoria === c; }), linhas = [];
      its.forEach(function (p) { if (linhas.indexOf(p.linha || '') < 0) linhas.push(p.linha || ''); });
      return '<section class="cat t-' + k.tema + '" id="' + slug(c) + '"><div class="cat-cab"><h2>' + esc(k.titulo) + '</h2>' + (k.texto ? '<p class="cat-texto">' + esc(k.texto) + '</p>' : '') + '</div>' +
        linhas.map(function (l) {
          var g = its.filter(function (p) { return (p.linha || '') === l; });
          return (l ? '<h3 class="linha">' + esc(l) + '</h3>' : '') + '<ul class="grade' + (g[0].sabores_max ? ' tres' : '') + '">' + g.map(cartao).join('') + '</ul>';
        }).join('') + '</section>';
    }).join('') || '<p class="vazio">O freezer está sendo abastecido. Pergunte no caixa o que tem hoje.</p>';
    olharTrilho();
  }
  function cartao(p) {
    return '<li class="prod" data-prod="' + p.id + '"><button type="button" class="prod-foto" data-mais="' + p.id + '" tabindex="-1" aria-hidden="true"><img src="' + esc(foto(p.foto_url)) + '" alt="" loading="lazy" width="440" height="440"></button>' +
      '<h4>' + esc(p.nome) + '</h4><p>' + esc(p.descricao || '') + '</p><div class="prod-pe"><b>' + reais(p.preco) + '</b><div class="prod-acao">' + acao(p) + '</div></div></li>';
  }
  function olharTrilho() {
    var as = [].slice.call(document.querySelectorAll('#trilho a')), secs = as.map(function (a) { return document.getElementById(a.hash.slice(1)); });
    function ver() {
      var i = -1; secs.forEach(function (s, k) { if (s && s.getBoundingClientRect().top < innerHeight * .4) i = k; });
      as.forEach(function (a, k) { if (a.classList.toggle('ativo', k === i) && !a.dataset.v) { var n = a.parentNode; n.scrollTo({ left: a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); } if (k === i) a.dataset.v = 1; else delete a.dataset.v; });
    }
    var esp; window.onscroll = function () { if (!esp) esp = requestAnimationFrame(function () { esp = 0; ver(); }); }; ver();
  }

  // ---------- monte o seu ----------
  var copo = [], caem = {}, LUG = { 1: ['d'], 2: ['a', 'b'], 3: ['a', 'b', 'c'] }, rM = 0;
  function bolas() { return produtos.filter(function (p) { return p.categoria === BOLA && p.sabores_max; }).sort(function (a, b) { return a.sabores_max - b.sabores_max; }); }
  function maxBolas() { var b = bolas(); return b.length ? Math.min(3, b[b.length - 1].sabores_max) : 0; }
  function doCopo() { return bolas().find(function (p) { return p.sabores_max >= copo.length; }); }
  function bolaImg(s, l) { return S.img('/assets/monte/' + s + '-' + l + '.webp'); }
  function pintaCopo() {
    rM = 0; var q = S.tela($('#monte-tela')), g = q.g, W = q.W, H = q.H, t = performance.now() / 1000, L = LUG[copo.length] || [], mais = false, ch = [];
    g.clearRect(0, 0, W, H);
    L.forEach(function (l) { if (caem[l] != null) ch.push([caem[l] + .36, .055]); });
    var a = S.amasso(ch, t); g.save(); g.translate(W / 2, H * .87); g.scale(1 + a * .7, 1 - a); g.translate(-W / 2, -H * .87);
    var c = S.img('/assets/monte/copo.webp'); if (c.complete && c.naturalWidth) g.drawImage(c, 0, 0, W, H); else { mais = true; }
    copo.forEach(function (s, i) {
      var l = L[i], im = bolaImg(s, l), u = caem[l] == null ? 1 : (t - caem[l]) / .36;
      if (!im.complete) { caem[l] = t; mais = true; return; } if (!im.naturalWidth) return;
      if (u < 0) { mais = true; return; } if (u < 1) mais = true; u = Math.min(1, u); if (caem[l] != null && t - caem[l] < 1.4) mais = true;
      g.save(); g.translate(0, -(1 - u * u) * H); g.drawImage(im, 0, 0, W, H); g.restore();
    });
    g.restore(); if (mais) rM = requestAnimationFrame(pintaCopo);
  }
  function monta(novas) {
    var t = performance.now() / 1000; caem = {}; (LUG[copo.length] || []).forEach(function (l, i) { if (novas === true) caem[l] = t + i * .16; else if (i >= copo.length - novas) caem[l] = t; });
    if (!rM) rM = requestAnimationFrame(pintaCopo);
    var p = copo.length && doCopo(), b = $('#monte-add'); b.disabled = !p; b.textContent = p ? 'Pôr no pedido, ' + reais(p.preco) : 'Escolha um sabor';
    $('#monte-limpa').hidden = !copo.length;
    $('#monte-texto').textContent = copo.length ? copo.map(function (s) { return sab(s).nome; }).join(' + ') : 'Toque nos sabores e veja o copinho crescer. Cabem até ' + ['', 'uma bola', 'duas bolas', 'três bolas'][maxBolas()] + '.';
    $('#monte-tela').setAttribute('aria-label', copo.length ? 'Copinho com ' + copo.map(function (s) { return sab(s).nome; }).join(', ') : 'Copinho vazio');
    marca('#sabores', copo);
  }
  function marca(onde, lista) { document.querySelectorAll(onde + ' .sabor').forEach(function (b) { var n = lista.filter(function (s) { return s === b.dataset.sabor; }).length; if (n) b.dataset.n = n; else delete b.dataset.n; }); }
  function listaSabores() { return sabores.map(function (s) { return '<button type="button" class="sabor" data-sabor="' + s.id + '"><img src="/assets/monte/' + s.id + '.webp" alt="" loading="lazy" width="68" height="62">' + esc(s.nome) + '</button>'; }).join(''); }
  $('#sabores').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sabor]'); if (!b) return;
    if (copo.length >= maxBolas()) { aviso('O copinho encheu. Ponha no pedido ou esvazie.'); return; }
    copo.push(b.dataset.sabor); monta(copo.length === 2 ? true : 1);
  });
  $('#monte-limpa').addEventListener('click', function () { copo = []; monta(0); });
  $('#monte-sorte').addEventListener('click', function () { var s = sabores.map(function (x) { return x.id; }).sort(function () { return Math.random() - .5; }); copo = s.slice(0, maxBolas()); monta(true); });
  $('#monte-add').addEventListener('click', function () { var p = doCopo(); if (!p) return; por(p.id, 1, copo.slice()); aviso(p.nome + ' no pedido'); copo = []; monta(0); });
  $('#monte-tela').addEventListener('click', function () { if (copo.length) { copo.pop(); monta(0); } });

  // ---------- folhas ----------
  var aberta = null, foco = null;
  function abre(id) { if (aberta) $(aberta).hidden = true; else foco = document.activeElement; aberta = id; $('#fundo').hidden = false; $(id).hidden = false; document.body.classList.add('preso'); var x = $(id).querySelector('[data-fecha]'); if (x) x.focus({ preventScroll: true }); }
  function fecha() { if (!aberta) return; $(aberta).hidden = true; aberta = null; $('#fundo').hidden = true; document.body.classList.remove('preso'); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); }
  $('#fundo').addEventListener('click', fecha); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });

  // sabores do pote
  var pote = null, noPote = [];
  function abrePote(p) { pote = p; noPote = []; $('#sab-tit').textContent = p.nome; $('#sab-lista').innerHTML = listaSabores(); pintaPote(); abre('#f-sabores'); }
  function pintaPote() {
    marca('#sab-lista', noPote); var b = $('#sab-ok'); b.disabled = !noPote.length; b.textContent = noPote.length ? 'Pôr no pedido, ' + reais(pote.preco) : 'Escolha um sabor';
    $('#sab-dica').textContent = noPote.length ? noPote.map(function (s) { return sab(s).nome; }).join(' + ') : 'Escolha até ' + pote.sabores_max + ' sabores. Toque de novo para tirar.';
  }
  $('#sab-lista').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sabor]'); if (!b) return; var i = noPote.indexOf(b.dataset.sabor);
    if (i >= 0) noPote.splice(i, 1); else if (noPote.length >= pote.sabores_max) { aviso('Neste pote cabem ' + pote.sabores_max + ' sabores'); return; } else noPote.push(b.dataset.sabor);
    pintaPote();
  });
  $('#sab-ok').addEventListener('click', function () { por(pote.id, 1, noPote.slice()); fecha(); aviso(pote.nome + ' no pedido'); });

  function desenharPedido() {
    if (!sacola.length) { fecha(); return; }
    $('#itens').innerHTML = sacola.map(function (l, i) {
      var p = prod(l.id); return '<li><img src="' + esc(foto(p.foto_url)) + '" alt=""><div><strong>' + esc(p.nome) + (p.categoria === BOLA || p.sabores_max ? '' : ' <small>' + esc({ 'Picolés': 'picolé', 'Milkshakes': 'milkshake' }[p.categoria] || p.categoria) + '</small>') + '</strong>' +
        (l.sabores.length ? '<small>' + esc(l.sabores.map(function (s) { return sab(s).nome; }).join(', ')) + '</small>' : '') + '<small>' + reais(p.preco * l.q) + '</small></div>' +
        '<div class="passo"><button type="button" data-l="' + i + '" data-d="-1" aria-label="Tirar um">−</button><span>' + l.q + '</span><button type="button" data-l="' + i + '" data-d="1" aria-label="Pôr mais um">+</button></div></li>';
    }).join('');
    $('#soma').textContent = reais(total()); $('#com-mesa').hidden = !mesa; $('#sem-mesa').hidden = !!mesa;
    if (mesa) $('#enviar').textContent = 'Pedir para a mesa ' + mesa.numero;
  }
  $('#itens').addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (!b) return; var l = sacola[+b.dataset.l]; por(l.id, +b.dataset.d, l.sabores); });
  $('#barra').addEventListener('click', function () { desenharPedido(); abre('#f-pedido'); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-fecha]')) { fecha(); return; }
    var m = e.target.closest('[data-mais]'), n = e.target.closest('[data-menos]');
    if (m) { var p = prod(m.dataset.mais); if (p.sabores_max) abrePote(p); else { var el = m.closest('.prod'); por(p.id, 1); el.classList.add('foi'); setTimeout(function () { el.classList.remove('foi'); }, 260); } }
    if (n) por(n.dataset.menos, -1);
  });

  // ---------- pedir ----------
  var form = $('#form'); form.nome.value = ler('nome', '');
  var ERROS = { mesa: 'Este QR Code não vale mais. Leia de novo o da mesa.', nome: 'Escreva seu nome, pra gente te chamar.', indisponivel: 'Algo do pedido acabou de sair do cardápio. Já atualizamos, confira e peça de novo.', muitos: 'Muitos pedidos ao mesmo tempo. Espere um minutinho e tente de novo.', sabores: 'Falta escolher o sabor de um item.' };
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (!mesa || $('#enviar').disabled) return;
    var nome = form.nome.value.trim(), er = $('#erro'); er.textContent = '';
    if (!nome) { er.textContent = ERROS.nome; form.nome.focus(); return; }
    gravar('nome', nome); var b = $('#enviar'), txt = b.textContent; b.disabled = true; b.textContent = 'Mandando pro caixa…';
    rpc('sorv_pedir', { p: { mesa: mesa.codigo, cliente: nome, obs: form.obs.value.trim(), itens: sacola } }).then(function (r) {
      gravar('pedido', { id: r.id, token: r.token, em: Date.now() }); sacola = []; form.obs.value = ''; mudou(); fecha(); mostra({ status: 'novo', numero: r.numero, mesa: r.mesa, total: r.total }); abre('#f-acomp'); vigia();
    }).catch(function (x) {
      var m = x && x.message; er.textContent = ERROS[m] || 'Não deu para mandar. Confira a internet e tente de novo.';
      if (m === 'indisponivel') carregar();
    }).then(function () { b.disabled = false; b.textContent = txt; });
  });

  // ---------- acompanhar ----------
  var tV, ultimo = null;
  var FASE = {
    novo: ['Pedido no caixa', 'Já chegou. Pode ficar aí na mesa que a gente avisa por aqui.', 1], preparando: ['Estamos montando', 'Seu sorvete está saindo do freezer agora.', 2],
    pronto: CAIXA ? ['Pronto! Corre pro caixa', 'Diga o número do pedido, pague e pegue o seu antes que derreta.', 3] : ['Pronto! Já vai aí', 'Estamos levando até a sua mesa.', 3],
    entregue: ['Bom sorvete!', 'Se bater vontade de mais, é só pedir de novo.', 3], cancelado: ['Pedido cancelado', 'Passe no caixa para saber o que houve.', 0]
  };
  function mostra(p) {
    var f = FASE[p.status], b = $('#barra-status'); if (!f) return;
    $('#f-acomp').dataset.s = p.status; $('#ac-num').textContent = p.numero; $('#ac-mesa').textContent = 'Mesa ' + p.mesa; $('#ac-tit').textContent = f[0]; $('#ac-txt').textContent = f[1];
    $('#ac-total').textContent = p.status === 'cancelado' ? '' : 'Total ' + reais(p.total);
    [].forEach.call($('#ac-bolas').children, function (x, i) { x.className = i < f[2] ? 'cheia' + (i === f[2] - 1 && p.status !== 'entregue' ? ' agora' : '') : ''; });
    var vivo = p.status !== 'entregue' && p.status !== 'cancelado'; b.hidden = !vivo; b.className = 'barra acompanha' + (p.status === 'pronto' ? ' pronto' : ''); b.textContent = 'Pedido ' + p.numero + ': ' + f[0].toLowerCase();
    if (ultimo && ultimo !== p.status) { abreSe(); if (p.status === 'pronto') { if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]); } }
    ultimo = p.status; if (!vivo) { clearInterval(tV); gravar('pedido', null); }
  }
  function abreSe() { if (!aberta || aberta === '#f-acomp') abre('#f-acomp'); else aviso($('#ac-tit').textContent); }
  function olha() { var g = ler('pedido', null); if (!g) return Promise.resolve(); return rpc('sorv_acompanhar', { pid: g.id, ptoken: g.token }).then(function (r) { if (r) mostra(r); else { gravar('pedido', null); clearInterval(tV); $('#barra-status').hidden = true; } }).catch(function () {}); }
  function vigia() { clearInterval(tV); tV = setInterval(function () { if (!document.hidden) olha(); }, 6000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) olha(); });
  $('#barra-status').addEventListener('click', function () { abre('#f-acomp'); });

  // ---------- início ----------
  function carregar() {
    return Promise.all([pega('sorv_produtos?select=id,nome,descricao,categoria,linha,preco,foto_url,sabores_max&disponivel=eq.true&order=ordem,nome'), pega('sorv_sabores?select=id,nome,cor&disponivel=eq.true&order=ordem')]).then(function (r) {
      produtos = r[0].map(function (p) { p.preco = Number(p.preco); return p; }); sabores = r[1];
      sacola = sacola.filter(function (l) { return l && prod(l.id) && (l.sabores || []).every(sab); });
      $('#sabores').innerHTML = listaSabores(); copo = copo.filter(sab); desenhar(); monta(0); mudou();
    }).catch(function () { if (!produtos.length) $('#categorias').innerHTML = '<p class="vazio">Não deu para abrir o cardápio. Confira a internet e recarregue a página.</p>'; });
  }
  var g = ler('pedido', null); if (g && Date.now() - g.em > 6 * 36e5) { gravar('pedido', null); g = null; }
  window.VITRINE.iniciar(!!g || !!location.hash);
  carregar(); acharMesa(); if (g) { olha(); vigia(); }
})();
