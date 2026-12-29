(function () {
  'use strict';
  var C = window.CONFIG, S = window.SORVETE, $ = function (s) { return document.querySelector(s); };
  var API = C.supabaseUrl + '/rest/v1/', CAB = { apikey: C.supabaseKey, 'Content-Type': 'application/json' };
  var produtos = [], sabores = [], adicionais = [], mesa = null, BOLA = 'Sorvete na bola';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reais(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }
  function ler(k, v) { try { return JSON.parse(localStorage.getItem('qbombom_' + k)) || v; } catch (e) { return v; } }
  function gravar(k, v) { try { v == null ? localStorage.removeItem('qbombom_' + k) : localStorage.setItem('qbombom_' + k, JSON.stringify(v)); } catch (e) {} }
  function slug(s) { return 'cat-' + String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'); }
  function pega(u) { return fetch(API + u, { headers: CAB }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function rpc(n, corpo) {
    return fetch(API + 'rpc/' + n, { method: 'POST', headers: CAB, body: JSON.stringify(corpo) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
  }
  var tA; function aviso(t) { var a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(tA); tA = setTimeout(function () { a.classList.remove('ver'); }, 2400); }
  function dito(t) { $('#dito').textContent = t; }   // só para leitor de tela: quem vê, vê a barra do pedido pular
  function foto(u) { return /^(\/assets\/|https:\/\/)/.test(u || '') ? u : '/assets/logo/icone.svg'; }

  document.title = C.nome + ' Sorvetes: cardápio';
  var CAIXA = C.retirada !== 'mesa';
  $('#passo3-t').textContent = CAIXA ? 'Retire no caixa' : 'Receba na mesa';
  $('#passo3').textContent = CAIXA ? 'Diga o número do pedido, pague e aproveite.' : 'A gente leva até você. Pague no caixa quando sair.';
  $('#nota-paga').textContent = CAIXA ? 'Você paga e retira no caixa.' : 'A gente leva até a mesa. Você paga no caixa.';

  // ---------- mesa: o QR abre /m/codigo ----------
  var naUrl = (/^\/m\/([a-z0-9]{6,12})\/?$/i.exec(location.pathname) || [])[1];
  // entrega: o link /entrega, ou o endereço do site sem mesa nenhuma
  var urlEntrega = /^\/entrega\/?$/i.test(location.pathname), loja = null, entrega = false;
  function taxaDaLoja() { return entrega && loja.taxa != null ? Number(loja.taxa) : 0; }
  function acharLoja() { return pega('sorv_loja?select=entrega,taxa').then(function (l) { loja = l[0] || null; }).catch(function () {}); }
  function modo() {
    entrega = !mesa && !!(loja && loja.entrega);
    if (urlEntrega && loja && !loja.entrega) aviso('A entrega está parada agora. Dá para pedir na loja.');
    if (!entrega) return;
    $('#topo-mesa').textContent = 'Entrega'; $('#topo-mesa').hidden = false; $('#passos-tit').textContent = 'O sorvete vai até você';
    $('#passo1').textContent = 'Escolha e mande o pedido com o seu endereço.'; $('#passo2-t').textContent = 'Acompanhe por aqui'; $('#passo2').textContent = 'O celular avisa quando sair para entrega.';
    $('#passo3-t').textContent = 'Receba em casa'; $('#passo3').textContent = 'Pague na entrega: Pix, dinheiro ou cartão.'; $('#nota-paga').textContent = 'Você paga quando receber.'; $('#nota-loja').hidden = false;
    var u = ler('entrega', {}); ['telefone', 'rua', 'bairro', 'referencia'].forEach(function (k) { if (!form[k].value) form[k].value = u[k] || ''; });
  }
  function acharMesa() {
    if (urlEntrega) { gravar('mesa', null); return Promise.resolve(); }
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
  function adi(id) { return adicionais.find(function (a) { return a.id === id; }); }
  function extrasDe(p) { return adicionais.filter(function (a) { return a.vale.indexOf(p.categoria) >= 0; }); }
  function soma(ex) { return (ex || []).reduce(function (s, x) { return s + adi(x).preco; }, 0); }
  function chave(l) { return l.id + '|' + (l.sabores || []).slice().sort().join(',') + '|' + (l.extras || []).slice().sort().join(','); }
  function por(id, q, sb, ex) {
    var l = { id: id, q: q, sabores: sb || [], extras: ex || [] }, ja = sacola.find(function (x) { return chave(x) === chave(l); });
    if (ja) { ja.q = Math.min(20, ja.q + q); if (ja.q <= 0) sacola.splice(sacola.indexOf(ja), 1); } else if (q > 0) sacola.push(l);
    mudou(q > 0);
  }
  function quantos(id) { return sacola.reduce(function (s, l) { return s + (l.id === id ? l.q : 0); }, 0); }
  function total() { return sacola.reduce(function (s, l) { var p = prod(l.id); return s + (p ? (p.preco + soma(l.extras)) * l.q : 0); }, 0); }
  function mudou(bate) {
    gravar('sacola', sacola);
    var n = sacola.reduce(function (s, l) { return s + l.q; }, 0), b = $('#barra');
    b.hidden = !n; document.body.classList.toggle('tem-barra', !!n); $('#barra-n').textContent = n; $('#barra-total').textContent = reais(total()); b.setAttribute('aria-label', 'Ver meu pedido, ' + n + (n === 1 ? ' item, ' : ' itens, ') + reais(total()));
    if (bate) { b.classList.remove('bate'); void b.offsetWidth; b.classList.add('bate'); if (navigator.vibrate) navigator.vibrate(12); }
    document.querySelectorAll('[data-prod]').forEach(function (el) { var p = prod(el.dataset.prod); if (p) el.querySelector('.prod-acao').innerHTML = acao(p); });
    if (!$('#f-pedido').hidden) desenharPedido();
  }
  function acao(p) {
    var q = quantos(p.id);
    if (!q || p.sabores_max || extrasDe(p).length) return '<button type="button" class="mais" data-mais="' + p.id + '" aria-label="Pôr ' + esc(p.nome) + ' no pedido">+</button>';
    return '<div class="passo"><button type="button" data-menos="' + p.id + '" aria-label="Tirar um">−</button><span>' + q + '</span><button type="button" data-mais="' + p.id + '" aria-label="Pôr mais um">+</button></div>';
  }

  // ---------- cardápio: uma tela por parte, escolhida no menu ----------
  var telas = [], tela = 'inicio', filtro = {}, CASA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 12 4l8.5 7.5M6 10v9.5h12V10"/></svg>';
  function daCat(c) { return produtos.filter(function (p) { return p.categoria === c; }); }
  function conf(c) { return C.categorias[c] || { tema: 'branco', titulo: c, aba: c, icone: 'copinho' }; }
  function faixa(l) { var v = l.map(function (p) { return p.preco; }), a = Math.min.apply(0, v), b = Math.max.apply(0, v); return a === b ? curto(a) : curto(a) + ' a ' + curto(b); }
  function curto(v) { return reais(v).replace(',00', '').replace(' ', '\u00a0'); }
  function desde(l) { return (l.length > 1 ? 'a partir de ' : '') + curto(Math.min.apply(0, l.map(function (p) { return p.preco; }))); }
  function desenhar() {
    var cats = []; produtos.forEach(function (p) { if (cats.indexOf(p.categoria) < 0) cats.push(p.categoria); });
    var ordem = Object.keys(C.categorias); cats.sort(function (x, y) { return (ordem.indexOf(x) + 1 || 99) - (ordem.indexOf(y) + 1 || 99); });
    cats = cats.filter(function (c) { return !conf(c).montar || daCat(c).some(function (p) { return p.sabores_max; }) && sabores.length; });
    telas = cats.map(function (c) { var k = conf(c); return { id: k.montar || slug(c), cat: c, k: k }; });
    $('#dock').innerHTML = '<a href="#inicio">' + CASA + 'Início</a>' + telas.map(function (t) { return '<a href="#' + t.id + '"><img src="/assets/fotos-6/i-' + t.k.icone + '.webp" alt="" width="34" height="34">' + esc(t.k.aba) + '</a>'; }).join('');
    $('#bento').innerHTML = telas.map(function (t) {
      var l = daCat(t.cat), txt = t.k.montar ? sabores.length + ' sabores' : l.length + (l.length === 1 ? ' tipo' : ' tipos');
      return '<a class="bt t-' + t.k.tema + ' bt-' + t.k.icone + '" href="#' + t.id + '"><span class="bt-txt"><b>' + esc(t.k.chamada || t.cat) + '</b><span>' + txt + '</span><span>' + desde(l) + '</span></span><img src="/assets/fotos-6/b-' + t.k.icone + '.webp" alt="" loading="lazy"></a>';
    }).join('') || '<p class="vazio">O freezer está sendo abastecido. Pergunte no caixa o que tem hoje.</p>';
    $('#categorias').innerHTML = telas.filter(function (t) { return !t.k.montar; }).map(function (t) {
      var its = daCat(t.cat), linhas = []; its.forEach(function (p) { if (linhas.indexOf(p.linha || '') < 0) linhas.push(p.linha || ''); });
      var f = filtro[t.id]; if (linhas.indexOf(f) < 0) f = filtro[t.id] = null;
      return '<section class="tela cat t-' + t.k.tema + ' de-' + t.k.icone + '" id="' + t.id + '" hidden><div class="cat-cab"><h2>' + esc(t.k.titulo) + '</h2>' + (t.k.texto ? '<p>' + esc(t.k.texto) + '</p>' : '') + '</div>' +
        (linhas.length > 1 ? '<div class="filtros" role="group" aria-label="Mostrar">' + ['Todos'].concat(linhas).map(function (l, i) { return '<button type="button" data-filtro="' + esc(i ? l : '') + '" aria-pressed="' + ((i ? l : null) === f) + '">' + esc(l || 'Outros') + '</button>'; }).join('') + '</div>' : '') +
        linhas.map(function (l) {
          var g = its.filter(function (p) { return (p.linha || '') === l; });
          return '<div class="grupo" data-grupo="' + esc(l) + '"' + (f != null && f !== l ? ' hidden' : '') + '>' + (l ? '<h3><span>' + esc(l) + '</span><small>' + faixa(g) + '</small></h3>' : '') + '<ul class="grade">' + g.map(cartao).join('') + '</ul></div>';
        }).join('') + '</section>';
    }).join('');
    mostraTela(true);
  }
  function grande(u) { return /^\/assets\/(fotos-6|reais-1)\//.test(u) ? u.replace('.webp', '-g.webp') : u; }
  function cartao(p) {
    return '<li class="prod" data-prod="' + p.id + '"><button type="button" class="prod-foto" data-ver="' + p.id + '" aria-label="Ver ' + esc(p.nome) + '"><img src="' + esc(foto(p.foto_url)) + '" alt="" loading="lazy" width="480" height="480"></button>' +
      '<div class="prod-acao">' + acao(p) + '</div><h4>' + esc(p.nome) + '</h4><b>' + reais(p.preco) + '</b></li>';
  }
  $('#categorias').addEventListener('click', function (e) {
    var b = e.target.closest('[data-filtro]'); if (!b) return; var s = b.closest('.tela'), f = b.dataset.filtro || null; filtro[s.id] = f;
    s.querySelectorAll('[data-filtro]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    s.querySelectorAll('.grupo').forEach(function (g) { g.hidden = f != null && g.dataset.grupo !== f; });
    var y = s.querySelector('.filtros').offsetTop; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' });
  });
  // troca de tela: a cor nova escorre por cima, como na vitrine
  function mostraTela(ja) {
    var h = decodeURIComponent(location.hash.slice(1)), t = telas.find(function (x) { return x.id === h; }), id = t ? t.id : 'inicio', velha = tela;
    function troca() {
      tela = id; document.querySelectorAll('.tela').forEach(function (s) { s.hidden = s.id !== id; });
      document.body.dataset.tela = t ? t.k.tema : 'inicio'; document.body.classList.toggle('montando', !!(t && t.k.montar));
      document.querySelectorAll('#dock a').forEach(function (a) { if (a.hash === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (velha !== id) scrollTo({ top: 0, behavior: 'instant' }); if (id === 'monte') copinho.monta(0); if (id === 'pote') doPote.monta(0);
      window.dispatchEvent(new Event('resize'));
    }
    if (ja || velha === id) { troca(); return; }
    fecha(); cortina(t ? { sol: '#ffcc01', vermelho: '#e60a0e', creme: '#ffe89a' }[t.k.tema] || '#ffffff' : getComputedStyle($('#vitrine')).getPropertyValue('--cor').trim() || '#ffcc01', troca);
  }
  var rC = 0;
  function cortina(cor, meio) {
    cancelAnimationFrame(rC); var cv = $('#cortina'), t0 = performance.now(), feito = false, sem = Math.random() * 9; cv.hidden = false; cv.style.opacity = 1;
    (function q() {
      var t = (performance.now() - t0) / 460, r = S.tela(cv), u = Math.min(1, t); r.g.clearRect(0, 0, r.W, r.H); r.g.fillStyle = cor; S.calda(r.g, r.W, r.H, u * u * (3 - 2 * u), sem); r.g.fill();
      if (t >= 1 && !feito) { feito = true; meio(); }
      if (t > 1.05) cv.style.opacity = Math.max(0, 1 - (t - 1.05) / .4);
      if (t < 1.45) rC = requestAnimationFrame(q); else cv.hidden = true;
    })();
  }
  window.addEventListener('hashchange', function () { mostraTela(); });

  // ---------- montar: copinho e pote ----------
  function marca(onde, lista) { onde.querySelectorAll('.sabor').forEach(function (b) { var n = lista.filter(function (s) { return s === b.dataset.sabor; }).length; if (n) b.dataset.n = n; else delete b.dataset.n; b.setAttribute('aria-pressed', !!n); }); }
  function listaSabores() { return sabores.map(function (s) { return '<button type="button" class="sabor" data-sabor="' + s.id + '"><img src="/assets/monte-5/' + s.id + '.webp" alt="" width="68" height="62"><span>' + esc(s.nome) + '</span></button>'; }).join(''); }
  function nomes(l) { return l.map(function (s) { return sab(s).nome; }).join(' + '); }
  // o: base e pre (imagens), pe (altura do pé), max(), produto(), lugares(lista) = [[lugar, sabor]], dica(), repete, cheio(), escala()
  function montador(id, o) {
    var sec = $('#' + id), cv = sec.querySelector('canvas'), ok = sec.querySelector('.monta-ok'), lista = [], caem = {}, antes = {}, raf = 0;
    function im(l, s) { return S.img('/assets/monte-5/' + o.pre + s + '-' + l + '.webp'); }
    function pinta() {
      raf = 0; if (!cv.clientWidth) return; var q = S.tela(cv), g = q.g, W = q.W, H = q.H, t = performance.now() / 1000, mais = false, ch = [], L = o.lugares(lista), k = o.escala ? o.escala() : 1;
      g.clearRect(0, 0, W, H); L.forEach(function (x) { if (caem[x[0]] != null) ch.push([caem[x[0]] + .36, .055]); });
      var a = S.amasso(ch, t); g.save(); g.translate(W / 2, H * o.pe); g.scale(k * (1 + a * .7), k * (1 - a)); g.translate(-W / 2, -H * o.pe);
      var c = S.img('/assets/monte-5/' + o.base + '.webp'); if (c.complete && c.naturalWidth) g.drawImage(c, 0, 0, W, H); else if (!c.complete) mais = true;
      L.forEach(function (x) {
        var l = x[0], i = im(l, x[1]); if (!i.complete) { caem[l] = Math.max(t, caem[l] || 0); mais = true; return; } if (!i.naturalWidth) return;
        var u = caem[l] == null ? 1 : (t - caem[l]) / .36; if (u < 0) { mais = true; return; } if (caem[l] != null && t - caem[l] < 1.4) mais = true; u = Math.min(1, u);
        g.save(); g.translate(0, -(1 - u * u) * H); g.drawImage(i, 0, 0, W, H); g.restore();
      });
      g.restore(); if (mais) raf = requestAnimationFrame(pinta);
    }
    function monta() {
      var t = performance.now() / 1000, novo = {}, n = 0; caem = {};
      o.lugares(lista).forEach(function (x) { novo[x[0]] = x[1]; if (antes[x[0]] !== x[1]) caem[x[0]] = t + n++ * .13; }); antes = novo;
      if (!raf) raf = requestAnimationFrame(pinta);
      var p = lista.length ? o.produto(lista) : null; ok.disabled = !p; ok.textContent = p ? rotulo(p) + reais(p.preco) : 'Escolha um sabor';
      sec.querySelector('.monta-limpa').hidden = !lista.length; sec.querySelector('.monta-texto').textContent = lista.length ? nomes(lista) : o.dica();
      cv.setAttribute('aria-label', lista.length ? 'Com ' + nomes(lista) : 'Vazio'); marca(sec, lista);
    }
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sabor]'), i;
      if (b) {
        i = lista.indexOf(b.dataset.sabor);
        if (i >= 0 && !o.repete) lista.splice(i, 1); else if (lista.length >= o.max()) { aviso(o.cheio()); return; } else lista.push(b.dataset.sabor);
      } else if (e.target.closest('.monta-limpa')) lista = [];
      else if (e.target.closest('.monta-sorte')) lista = sabores.map(function (x) { return x.id; }).sort(function () { return Math.random() - .5; }).slice(0, o.max());
      else if (e.target === cv && lista.length) lista.pop();
      else if (e.target.closest('.monta-ok')) { var p = o.produto(lista); if (!p) return; fechaItem(p, 1, lista.slice(), function () { lista = []; monta(); }); return; }
      else return;
      monta();
    });
    return { monta: monta, sabores: function () { sec.querySelector('.sabores').innerHTML = listaSabores(); lista = lista.filter(sab); }, corta: function () { lista = lista.slice(0, o.max()); monta(); } };
  }
  function comSabor(c) { return daCat(c).filter(function (p) { return p.sabores_max; }).sort(function (a, b) { return a.sabores_max - b.sabores_max || a.preco - b.preco; }); }
  var LUG = { 1: ['d'], 2: ['a', 'b'], 3: ['a', 'b', 'c'] }, POTE = 'Sorvete de pote', tam = null;
  function maxBolas() { var b = comSabor(BOLA); return b.length ? Math.min(3, b[b.length - 1].sabores_max) : 0; }
  var copinho = montador('monte', { base: 'copo', pre: '', pe: .855, repete: true, max: maxBolas, escala: function () { return 1.3; }, produto: function (l) { return comSabor(BOLA).find(function (p) { return p.sabores_max >= l.length; }); },
    lugares: function (l) { return l.map(function (s, i) { return [LUG[l.length][i], s]; }); }, cheio: function () { return 'O copinho encheu. Ponha no pedido ou esvazie.'; },
    dica: function () { return 'Toque nos sabores. Cabem até ' + maxBolas() + ' bolas.'; } });
  function pote() { var l = comSabor(POTE); return l.find(function (p) { return p.id === tam; }) || l[Math.min(1, l.length - 1)]; }
  var doPote = montador('pote', { base: 'pote', pre: 'pote-', pe: .87, max: function () { return Math.min(4, pote().sabores_max); }, produto: pote,
    // o pote sempre fica cheio: os sabores se repetem até completar
    lugares: function (l) { return l.length ? ['a', 'b', 'c', 'd'].slice(0, Math.max(2, Math.min(4, pote().sabores_max))).map(function (x, i) { return [x, l[i % l.length]]; }) : []; },
    escala: function () { var l = comSabor(POTE), i = l.indexOf(pote()); return 1.25 - (l.length - 1 - i) * .12; }, cheio: function () { return 'Neste pote cabem ' + pote().sabores_max + ' sabores'; },
    dica: function () { return 'Escolha até ' + pote().sabores_max + ' sabores.'; } });
  function desenhaTam() {
    $('#tamanhos').innerHTML = comSabor(POTE).map(function (p) { return '<button type="button" data-tam="' + p.id + '" aria-pressed="' + (p === pote()) + '"><b>' + esc(p.nome.replace(/^pote /i, '')) + '</b><span>' + esc((p.descricao || '').split(',')[0]) + '</span><span>' + reais(p.preco) + '</span></button>'; }).join('');
  }
  $('#tamanhos').addEventListener('click', function (e) { var b = e.target.closest('[data-tam]'); if (!b) return; tam = b.dataset.tam; desenhaTam(); doPote.corta(); });

  // ---------- folhas ----------
  var aberta = null, foco = null;
  function abre(id) { if (aberta) $(aberta).hidden = true; else foco = document.activeElement; aberta = id; $('#fundo').hidden = false; $(id).hidden = false; document.body.classList.add('preso'); var x = $(id).querySelector('[data-fecha]'); if (x) x.focus({ preventScroll: true }); }
  function fecha() { if (!aberta) return; $(aberta).hidden = true; aberta = null; $('#fundo').hidden = true; document.body.classList.remove('preso'); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); }
  $('#fundo').addEventListener('click', fecha); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });

  // ficha do produto: foto grande, arrasta para o lado e vem o próximo
  var naFicha = null, fiQ = 1;
  function vizinhos() { var s = document.getElementById(tela), l = s ? [].map.call(s.querySelectorAll('.grupo:not([hidden]) [data-prod]'), function (x) { return prod(x.dataset.prod); }) : []; return l.indexOf(naFicha) < 0 ? [naFicha] : l; }
  function pintaFicha() { $('#fi-q').textContent = fiQ; $('#fi-menos').disabled = fiQ < 2; $('#fi-ok').textContent = rotulo(naFicha) + reais(naFicha.preco * fiQ); }
  function abreFicha(p, lado) {
    naFicha = p; fiQ = 1; var k = conf(p.categoria), f = $('#fi-foto'), l = vizinhos(), so = l.length < 2;
    $('#fi-palco').className = 'fi-palco t-' + k.tema; $('#fi-ant').hidden = $('#fi-prox').hidden = so;
    $('#fi-tipo').textContent = (k.um || p.categoria) + (p.linha ? ' ' + p.linha : ''); $('#fi-nome').textContent = p.nome; $('#fi-desc').textContent = p.descricao || ''; pintaFicha();
    var g = grande(foto(p.foto_url)); f.style.transform = ''; f.src = foto(p.foto_url); if (g !== f.getAttribute('src')) { var i = new Image(); i.onload = function () { if (naFicha === p) f.src = g; }; i.src = g; }
    f.className = ''; void f.offsetWidth; f.className = lado ? (lado > 0 ? 'da-dir' : 'da-esq') : 'cai';
    if (aberta !== '#f-prod') abre('#f-prod');
  }
  function outro(d) { var l = vizinhos(), i = l.indexOf(naFicha); if (l.length > 1) abreFicha(l[(i + d + l.length) % l.length], d); }
  $('#fi-ant').addEventListener('click', function () { outro(-1); }); $('#fi-prox').addEventListener('click', function () { outro(1); });
  $('#fi-menos').addEventListener('click', function () { fiQ = Math.max(1, fiQ - 1); pintaFicha(); }); $('#fi-mais').addEventListener('click', function () { fiQ = Math.min(20, fiQ + 1); pintaFicha(); });
  $('#fi-ok').addEventListener('click', function () { fechaItem(naFicha, fiQ); });
  $('#f-prod').addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') outro(1); if (e.key === 'ArrowLeft') outro(-1); });
  (function () {
    var x0 = null, pl = $('#fi-palco'), f = $('#fi-foto');
    pl.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; x0 = e.clientX; f.className = 'puxa'; try { pl.setPointerCapture(e.pointerId); } catch (x) {} });
    pl.addEventListener('pointermove', function (e) { if (x0 != null) f.style.transform = 'translateX(' + (e.clientX - x0) + 'px) rotate(' + (e.clientX - x0) / 22 + 'deg)'; });
    function solta(e) { if (x0 == null) return; var d = e.clientX - x0; x0 = null; f.className = ''; f.style.transform = ''; if (e.type === 'pointerup' && Math.abs(d) > 50) outro(d < 0 ? 1 : -1); }
    pl.addEventListener('pointerup', solta); pl.addEventListener('pointercancel', solta);
  })();

  // produto de outra parte em que se escolhe sabor
  var oPote = null, noPote = [];
  function abrePote(p) { oPote = p; noPote = []; $('#sab-tit').textContent = p.nome; $('#sab-lista').innerHTML = listaSabores(); pintaPote(); abre('#f-sabores'); }
  function pintaPote() {
    marca($('#sab-lista'), noPote); var b = $('#sab-ok'); b.disabled = !noPote.length; b.textContent = noPote.length ? rotulo(oPote) + reais(oPote.preco) : 'Escolha um sabor';
    $('#sab-dica').textContent = noPote.length ? noPote.map(function (s) { return sab(s).nome; }).join(' + ') : 'Escolha até ' + oPote.sabores_max + ' sabores. Toque de novo para tirar.';
  }
  $('#sab-lista').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sabor]'); if (!b) return; var i = noPote.indexOf(b.dataset.sabor);
    if (i >= 0) noPote.splice(i, 1); else if (noPote.length >= oPote.sabores_max) { aviso('Cabem até ' + oPote.sabores_max + ' sabores'); return; } else noPote.push(b.dataset.sabor);
    pintaPote();
  });
  $('#sab-ok').addEventListener('click', function () { fechaItem(oPote, 1, noPote.slice()); });

  // adicionais: o último passo antes de entrar no pedido
  var exQ = null;
  function rotulo(p) { return extrasDe(p).length ? 'Continuar, ' : 'Pôr no pedido, '; }
  function minusc(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function fechaItem(p, q, sb, depois) {
    exQ = { p: p, q: q, sb: sb || [], ex: [], depois: depois }; if (!extrasDe(p).length) { poeItem(); return; }
    $('#ex-item').textContent = (q > 1 ? q + 'x ' : '') + p.nome + (exQ.sb.length ? ': ' + nomes(exQ.sb) : '') + (q > 1 ? '. O adicional vai em cada um.' : '');
    $('#ex-lista').innerHTML = extrasDe(p).map(function (a) { return '<button type="button" data-extra="' + a.id + '" aria-pressed="false"><b>' + esc(a.nome) + '</b><span>+ ' + curto(a.preco) + '</span></button>'; }).join('');
    pintaExtras(); abre('#f-extras'); $('#f-extras').scrollTop = 0;
  }
  function pintaExtras() {
    $('#ex-lista').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', exQ.ex.indexOf(b.dataset.extra) >= 0); });
    $('#ex-ok').textContent = (exQ.ex.length ? 'Pôr no pedido, ' : 'Pôr sem adicional, ') + reais((exQ.p.preco + soma(exQ.ex)) * exQ.q);
  }
  function poeItem() { por(exQ.p.id, exQ.q, exQ.sb, exQ.ex); fecha(); dito(exQ.p.nome + ' no pedido'); if (exQ.depois) exQ.depois(); }
  $('#ex-lista').addEventListener('click', function (e) { var b = e.target.closest('[data-extra]'); if (!b) return; var i = exQ.ex.indexOf(b.dataset.extra); if (i >= 0) exQ.ex.splice(i, 1); else exQ.ex.push(b.dataset.extra); pintaExtras(); });
  $('#ex-ok').addEventListener('click', poeItem);

  function desenharPedido() {
    if (!sacola.length) { fecha(); return; }
    $('#itens').innerHTML = sacola.map(function (l, i) {
      var p = prod(l.id); return '<li><img src="' + esc(foto(p.foto_url)) + '" alt=""><div><strong>' + esc(p.nome) + (p.categoria === BOLA || p.sabores_max ? '' : ' <small>' + esc((conf(p.categoria).um || p.categoria).toLowerCase()) + '</small>') + '</strong>' +
        (l.sabores.length ? '<small>' + esc(l.sabores.map(function (s) { return sab(s).nome; }).join(', ')) + '</small>' : '') + (l.extras.length ? '<small>Com ' + esc(l.extras.map(function (x) { return minusc(adi(x).nome); }).join(', ')) + '</small>' : '') + '<small>' + reais((p.preco + soma(l.extras)) * l.q) + '</small></div>' +
        '<div class="passo"><button type="button" data-l="' + i + '" data-d="-1" aria-label="Tirar um">−</button><span>' + l.q + '</span><button type="button" data-l="' + i + '" data-d="1" aria-label="Pôr mais um">+</button></div></li>';
    }).join('');
    var tx = taxaDaLoja(); $('#soma').textContent = reais(total() + tx); $('#com-mesa').hidden = !mesa && !entrega; $('#sem-mesa').hidden = !!mesa || entrega; $('#com-entrega').hidden = !entrega;
    $('#linha-taxa').hidden = !entrega; $('#taxa').textContent = entrega && loja.taxa == null ? 'a combinar' : tx ? reais(tx) : 'grátis'; $('#soma-t').textContent = entrega && loja.taxa == null ? 'Total sem a taxa' : 'Total';
    if (entrega) $('#enviar').textContent = 'Pedir para entrega';
    if (mesa) $('#enviar').textContent = 'Pedir para a mesa ' + mesa.numero;
  }
  $('#itens').addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (!b) return; var l = sacola[+b.dataset.l]; por(l.id, +b.dataset.d, l.sabores, l.extras); });
  $('#barra').addEventListener('click', function () { desenharPedido(); abre('#f-pedido'); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-fecha]')) { fecha(); return; }
    var m = e.target.closest('[data-mais]'), n = e.target.closest('[data-menos]');
    var v = e.target.closest('[data-ver]'); if (v) { var pv = prod(v.dataset.ver); if (pv.sabores_max) abrePote(pv); else abreFicha(pv); return; }
    if (m) { var p = prod(m.dataset.mais); if (p.sabores_max) abrePote(p); else if (extrasDe(p).length) fechaItem(p, 1); else { var el = m.closest('.prod'); por(p.id, 1); el.classList.add('foi'); setTimeout(function () { el.classList.remove('foi'); }, 260); } }
    if (n) por(n.dataset.menos, -1);
  });

  // ---------- pedir ----------
  var form = $('#form'); form.nome.value = ler('nome', '');
  var ERROS = { mesa: 'Este QR Code não vale mais. Leia de novo o da mesa.', nome: 'Escreva seu nome, pra gente te chamar.', indisponivel: 'Algo do pedido acabou de sair do cardápio. Já atualizamos, confira e peça de novo.', muitos: 'Muitos pedidos ao mesmo tempo. Espere um minutinho e tente de novo.', sabores: 'Falta escolher o sabor de um item.',
    telefone: 'Escreva o WhatsApp com DDD. Ex.: 87 90000-0000.', rua: 'Escreva a rua e o número.', bairro: 'Escreva o bairro.', endereco: 'Confira a rua, o número e o bairro.', forma: 'Escolha como vai pagar.', troco: 'O troco precisa ser para um valor maior que o total.', 'sem-entrega': 'A entrega parou agora há pouco. Dá para pedir na loja.' };
  document.querySelectorAll('[name=forma]').forEach(function (r) { r.addEventListener('change', function () { $('#campo-troco').hidden = form.forma.value !== 'Dinheiro'; }); });
  // confere o endereço e devolve o que vai para a loja, ou o campo que falta
  function dadosEntrega() {
    var d = { telefone: form.telefone.value.replace(/\D/g, ''), rua: form.rua.value.trim(), bairro: form.bairro.value.trim(), referencia: form.referencia.value.trim(), forma: form.forma.value };
    if (/^55\d{10,11}$/.test(d.telefone)) d.telefone = d.telefone.slice(2);
    var falta = !/^\d{10,11}$/.test(d.telefone) ? 'telefone' : !d.rua ? 'rua' : !d.bairro ? 'bairro' : !d.forma ? 'forma' : null;
    var tr = form.troco.value.replace(/[^\d,.]/g, ''), v = Number(tr.indexOf(',') >= 0 ? tr.replace(/\./g, '').replace(',', '.') : tr);
    if (!falta && d.forma === 'Dinheiro' && tr) { if (!isFinite(v) || v < total() + taxaDaLoja()) falta = 'troco'; else d.troco = String(Math.round(v * 100) / 100); }
    return { falta: falta, d: d };
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (!mesa && !entrega || $('#enviar').disabled) return;
    var nome = form.nome.value.trim(), er = $('#erro'); er.textContent = '';
    if (!nome) { er.textContent = ERROS.nome; form.nome.focus(); return; }
    var en = entrega ? dadosEntrega() : null, corpo = { cliente: nome, obs: form.obs.value.trim(), itens: sacola };
    if (en && en.falta) { er.textContent = ERROS[en.falta]; (en.falta === 'forma' ? form.forma[0] : form[en.falta]).focus(); return; }
    if (en) { corpo.entrega = en.d; gravar('entrega', { telefone: form.telefone.value.trim(), rua: en.d.rua, bairro: en.d.bairro, referencia: en.d.referencia }); } else corpo.mesa = mesa.codigo;
    gravar('nome', nome); var b = $('#enviar'), txt = b.textContent; b.disabled = true; b.textContent = en ? 'Mandando pra loja…' : 'Mandando pro caixa…';
    rpc('sorv_pedir', { p: corpo }).then(function (r) {
      gravar('pedido', { id: r.id, token: r.token, em: Date.now() }); sacola = []; form.obs.value = ''; mudou(); fecha(); mostra({ status: 'novo', numero: r.numero, mesa: r.mesa, total: r.total, entrega: r.entrega }); abre('#f-acomp'); vigia();
    }).catch(function (x) {
      var m = x && x.message; er.textContent = ERROS[m] || 'Não deu para mandar. Confira a internet e tente de novo.';
      if (m === 'indisponivel') carregar(); if (m === 'sem-entrega') acharLoja();
    }).then(function () { b.disabled = false; b.textContent = txt; });
  });

  // ---------- acompanhar ----------
  var tV, ultimo = null;
  var FASE = {
    novo: ['Pedido no caixa', 'Já chegou. Pode ficar aí na mesa que a gente avisa por aqui.', 1], preparando: ['Estamos montando', 'Seu sorvete está saindo do freezer agora.', 2],
    pronto: CAIXA ? ['Pronto! Corre pro caixa', 'Diga o número do pedido, pague e pegue o seu antes que derreta.', 3] : ['Pronto! Já vai aí', 'Estamos levando até a sua mesa.', 3],
    entregue: ['Bom sorvete!', 'Se bater vontade de mais, é só pedir de novo.', 3], cancelado: ['Pedido cancelado', 'Passe no caixa para saber o que houve.', 0]
  };
  var FASE_ENTREGA = {
    novo: ['Pedido na loja', 'Já chegou. A gente avisa por aqui quando sair para entrega.', 1], preparando: ['Estamos montando', 'Seu pedido está saindo do freezer agora.', 2],
    pronto: ['Saiu para entrega', 'Fique de olho no portão e deixe o pagamento à mão.', 3], entregue: FASE.entregue, cancelado: ['Pedido cancelado', 'A loja não conseguiu atender este pedido.', 0]
  };
  function mostra(p) {
    var f = (p.entrega ? FASE_ENTREGA : FASE)[p.status], b = $('#barra-status'); if (!f) return;
    $('#f-acomp').dataset.s = p.status; $('#ac-num').textContent = p.numero; $('#ac-mesa').textContent = p.entrega ? 'Entrega' : 'Mesa ' + p.mesa; $('#ac-tit').textContent = f[0]; $('#ac-txt').textContent = f[1];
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
    return Promise.all([pega('sorv_produtos?select=id,nome,descricao,categoria,linha,preco,foto_url,sabores_max&disponivel=eq.true&order=ordem,nome'), pega('sorv_sabores?select=id,nome,cor&disponivel=eq.true&order=ordem'),
      pega('sorv_adicionais?select=id,nome,preco,vale&disponivel=eq.true&order=ordem,nome').catch(function () { return adicionais; })]).then(function (r) {
      produtos = r[0].map(function (p) { p.preco = Number(p.preco); return p; }); sabores = r[1]; adicionais = r[2].map(function (a) { a.preco = Number(a.preco); return a; });
      sacola = sacola.filter(function (l) { return l && prod(l.id) && (l.sabores || []).every(sab); }); sacola.forEach(function (l) { l.extras = (l.extras || []).filter(adi); });
      copinho.sabores(); if (comSabor(POTE).length) { doPote.sabores(); desenhaTam(); } desenhar(); mudou();
    }).catch(function () { if (!produtos.length) $('#bento').innerHTML = '<p class="vazio">Não deu para abrir o cardápio. Confira a internet e recarregue a página.</p>'; });
  }
  var g = ler('pedido', null); if (g && Date.now() - g.em > 6 * 36e5) { gravar('pedido', null); g = null; }
  // a apresentação passa de novo só depois de C.apresentacaoHoras em cada celular; o link com ?abertura mostra sempre
  var rever = /[?&]abertura\b/.test(location.search);
  var passou = Date.now() - ler('viu', 0), viu = passou >= 0 && passou < (C.apresentacaoHoras || 0) * 36e5;
  window.VITRINE.iniciar(!rever && (viu || !!g) || /^#(?!inicio$)./.test(location.hash), function () { gravar('viu', Date.now()); });
  carregar(); Promise.all([acharMesa(), acharLoja()]).then(modo); if (g) { olha(); vigia(); }
})();
