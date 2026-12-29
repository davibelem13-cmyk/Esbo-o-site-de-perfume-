(function () {
  'use strict';
  var C = window.CONFIG, API = C.supabaseUrl, KEY = C.supabaseKey, BUCKET = 'sorv-fotos', $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reais(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }
  function foto(u) { return /^(\/assets\/|https:\/\/)/.test(u || '') ? u : '/assets/logo/icone.svg'; }
  var tA; function aviso(t, ruim) { var a = $('#aviso'); a.textContent = t; a.classList.toggle('ruim', !!ruim); a.classList.add('ver'); clearTimeout(tA); tA = setTimeout(function () { a.classList.remove('ver'); }, 2800); }

  // ---------- sessão ----------
  var sessao = null, renova = null;
  function guardar(s) { sessao = s ? { access_token: s.access_token, refresh_token: s.refresh_token, expira: Date.now() + (s.expires_in || 3600) * 1000 - 60000 } : null; try { s ? localStorage.setItem('sorv_sessao', JSON.stringify(sessao)) : localStorage.removeItem('sorv_sessao'); } catch (e) {} }
  function auth(tipo, corpo) { return fetch(API + '/auth/v1/token?grant_type=' + tipo, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) { j.http = r.status; throw j; } return j; }); }); }
  function token() {
    if (!sessao) return Promise.reject({ sair: true });
    if (Date.now() < sessao.expira) return Promise.resolve(sessao.access_token);
    if (!renova) renova = auth('refresh_token', { refresh_token: sessao.refresh_token }).then(function (s) { guardar(s); return s.access_token; }, function (e) { if (e && e.http) { guardar(null); throw { sair: true }; } throw e; }).finally(function () { renova = null; });
    return renova;
  }
  function api(c, op) {
    op = op || {};
    return token().then(function (t) { var h = { apikey: KEY, Authorization: 'Bearer ' + t }; if (op.json !== undefined) { h['Content-Type'] = 'application/json'; h.Prefer = 'return=representation'; } Object.assign(h, op.headers || {}); return fetch(API + c, { method: op.method || 'GET', headers: h, body: op.json !== undefined ? JSON.stringify(op.json) : op.body }); })
      .then(function (r) { if (r.status === 401) { guardar(null); throw { sair: true }; } return r.text().then(function (t) { if (!r.ok) throw { status: r.status, msg: t }; return t ? JSON.parse(t) : null; }); });
  }
  function tratarErro(e) { if (e && e.sair) { aviso('Sua sessão acabou. Entre de novo.', true); login(); return; } console.error(e); aviso(navigator.onLine === false ? 'Sem internet. Tente de novo.' : 'Não deu certo. Tente de novo.', true); }
  function login() { $('#tela-painel').hidden = true; $('#tela-login').hidden = false; }
  function entrar() { $('#tela-login').hidden = true; $('#tela-painel').hidden = false; var a = 'pedidos'; try { a = localStorage.getItem('sorv_aba') || a; } catch (e) {} carregarPedidos().then(function () { if (window.CAIXA && a !== 'caixa') window.CAIXA.carregar(); }); if (!relogio) relogio = tique(); irPara(a); }
  function tique() { function comum() { relogio = setInterval(carregarPedidos, 5000); return relogio; } try { var w = new Worker('/painel/relogio.js'); w.onmessage = carregarPedidos; w.onerror = comum; return w; } catch (e) { return comum(); } }
  $('#form-login').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, u = f.usuario.value.trim().toLowerCase(), er = $('#erro-login'), b = $('#btn-entrar'); som();
    if (!u || !f.senha.value) { er.textContent = 'Preencha usuário e senha.'; return; }
    er.textContent = ''; b.disabled = true; b.textContent = 'Entrando…';
    auth('password', { email: u.indexOf('@') < 0 ? u + '@' + 'painel.local' : u, password: f.senha.value }).then(function (s) { guardar(s); return api('/rest/v1/sorv_admins?select=user_id'); })
      .then(function (l) { if (!l.length) { guardar(null); throw { fora: true }; } f.senha.value = ''; entrar(); })
      .catch(function (x) { er.textContent = x.fora ? 'Este usuário não tem acesso a este caixa.' : x.http ? 'Usuário ou senha errados.' : 'Não deu para entrar. Confira a internet.'; })
      .then(function () { b.disabled = false; b.textContent = 'Entrar'; });
  });
  $('#sair').addEventListener('click', function () { guardar(null); login(); });

  // ---------- abas ----------
  function irPara(a) {
    ['pedidos', 'caixa', 'cardapio', 'mesas', 'entrega'].forEach(function (x) { $('#aba-' + x).hidden = x !== a; });
    document.querySelectorAll('[data-aba]').forEach(function (b) { if (b.dataset.aba === a) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0); try { localStorage.setItem('sorv_aba', a); } catch (e) {}
    if (a === 'caixa' && window.CAIXA) window.CAIXA.carregar(); if (a === 'cardapio') carregarCardapio(); if (a === 'mesas') carregarMesas(); if (a === 'entrega') carregarLoja();
  }
  document.querySelector('.menu').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) irPara(b.dataset.aba); });

  // ---------- pedidos ----------
  var pedidos = [], vistos = null, relogio = null, ctx = null, comSom = true, pegando = false;
  function som() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) {} }
  document.addEventListener('pointerdown', som, { once: true });
  function toca() { if (!comSom || !ctx) return; [880, 1175, 1568].forEach(function (f, i) { var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .13; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + .5); }); }
  $('#btn-som').addEventListener('click', function () { comSom = !comSom; this.setAttribute('aria-pressed', comSom); this.textContent = comSom ? 'Som ligado' : 'Som desligado'; if (comSom) { som(); toca(); } });
  // o caixa precisa distinguir: "Picolé Flocos", "Pote Flocos", "Copão Flocos"
  function nomeItem(i) { return (/^(picol|milkshake|pote|potinho|mini pote|cop[aã]o)/i.test(i.nome) ? '' : { 'Picolés': 'Picolé ', 'Milkshakes': 'Milkshake ', 'Sorvete de pote': 'Pote ' }[i.categoria] || '') + i.nome; }
  function local(p) { return p.entrega ? 'Entrega' : 'Mesa ' + p.mesa; }
  function fone(t) { t = String(t || ''); return '(' + t.slice(0, 2) + ') ' + t.slice(2, -4) + '-' + t.slice(-4); }
  function pagar(e) { return e.forma + (e.troco ? ', troco para ' + reais(e.troco) : ''); }
  function taxa(e) { return e.taxa == null ? 'taxa a combinar' : Number(e.taxa) ? 'taxa ' + reais(e.taxa) : 'entrega grátis'; }
  function blocoEntrega(p) {
    var e = p.entrega; if (!e) return '';
    return '<div class="ent"><p><b>' + esc(e.rua) + '</b>' + esc(e.bairro) + (e.referencia ? '<small>' + esc(e.referencia) + '</small>' : '') + '</p><p><b>' + esc(pagar(e)) + '</b>' + esc(taxa(e)) + '</p><a href="https://wa.me/55' + encodeURIComponent(e.telefone) + '" target="_blank" rel="noopener">Falar com o cliente, ' + esc(fone(e.telefone)) + '</a></div>';
  }
  function carregarPedidos() {
    if (pegando || !sessao) return Promise.resolve(); pegando = true;
    var d = new Date(); d.setHours(0, 0, 0, 0);
    return api('/rest/v1/sorv_pedidos?select=*&or=(criado_em.gte.' + d.toISOString() + ',status.in.(novo,preparando,pronto))&order=criado_em.asc&limit=800').then(function (l) {
      pedidos = l; var primeira = !vistos, novos = vistos ? l.filter(function (p) { return !vistos[p.id]; }) : [];
      vistos = {}; l.forEach(function (p) { vistos[p.id] = 1; });
      if (novos.length) { toca(); aviso(novos.length === 1 ? (novos[0].entrega ? 'Pedido novo para entrega' : 'Pedido novo da mesa ' + novos[0].mesa) : novos.length + ' pedidos novos'); window.CUPOM.novos(novos); window.AVISOS.novos(novos); }
      if (primeira) window.CUPOM.atrasados(l.filter(function (p) { return p.status === 'novo' && !p.impresso; }));
      window.AVISOS.limpar(l);
      desenhar();
    }).catch(function (e) { if (e && e.sair) tratarErro(e); }).then(function () { pegando = false; });
  }
  var PROX = { novo: ['preparando', 'Começar a montar'], preparando: ['pronto', 'Está pronto'], pronto: ['entregue', 'Entregue'] };
  function faz(p) { var m = Math.floor((Date.now() - new Date(p.criado_em)) / 6e4); return m < 1 ? 'agora' : m < 60 ? 'há ' + m + ' min' : 'há ' + Math.floor(m / 60) + ' h'; }
  function pagoTxt(p) { return p.pagamento || (window.CAIXA && window.CAIXA.lancado(p.id)); }
  function cartao(p) {
    var q = PROX[p.status]; if (p.entrega && p.status === 'preparando') q = ['pronto', 'Saiu para entrega']; var m = (Date.now() - new Date(p.criado_em)) / 6e4;
    return '<article class="ped' + (p.status !== 'pronto' && m > 10 ? ' atrasado' : '') + '" data-id="' + p.id + '"><header>' + (p.entrega ? '<span class="mesa casa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-7 9 7M6 9.500V20h12V9.500M10 20v-6h4v6"/></svg>Entrega</span>' : '<span class="mesa">Mesa <b>' + p.mesa + '</b></span>') + '<span class="quem"><b>' + esc(p.cliente) + '</b>Pedido ' + p.numero + ', ' + faz(p) + '</span></header>' +
      '<ul>' + p.itens.map(function (i) { return '<li><b>' + i.q + '</b><span>' + esc(nomeItem(i)) + (i.sabores.length ? '<small>' + esc(i.sabores.join(', ')) + '</small>' : '') + (i.adicionais && i.adicionais.length ? '<small class="adic">Com ' + esc(i.adicionais.map(function (a) { return a.nome.toLowerCase(); }).join(', ')) + '</small>' : '') + '</span></li>'; }).join('') + '</ul>' +
      blocoEntrega(p) + (p.obs ? '<p class="obs">' + esc(p.obs) + '</p>' : '') +
      '<p class="total"><b>' + reais(p.total) + '</b>' + (pagoTxt(p) ? '<span class="pago">Pago' + (p.pagamento ? ', ' + esc(p.pagamento) : '') + '</span>' : '<button type="button" class="btn-sec receber" data-lancar="' + p.id + '">Receber</button>') + '</p>' +
      '<footer>' + (q ? '<button type="button" class="btn-pri" data-passo="' + q[0] + '">' + q[1] + '</button>' : '<span class="fim">' + (p.status === 'cancelado' ? 'Cancelado' : 'Entregue') + '</span>') +
      '<button type="button" class="btn-sec" data-imprimir>Imprimir</button>' + (q ? '<button type="button" class="btn-sec perigo" data-cancela>Cancelar</button>' : '<button type="button" class="btn-sec" data-passo="pronto">Voltar</button>') + '</footer></article>';
  }
  function desenhar() {
    var abertos = 0;
    document.querySelectorAll('.col').forEach(function (c) {
      var l = pedidos.filter(function (p) { return p.status === c.dataset.col; }); abertos += l.length; c.querySelector('h2 i').textContent = l.length || '';
      var h = l.map(cartao).join('') || '<p class="vazio">' + { novo: 'Nenhum pedido esperando.', preparando: 'Nada na montagem.', pronto: 'Nada para entregar.' }[c.dataset.col] + '</p>', d = c.querySelector('div');
      if (d.dataset.h !== h && !d.querySelector('.certeza')) { d.innerHTML = h; d.dataset.h = h; }
    });
    var f = pedidos.filter(function (p) { return p.status === 'entregue' || p.status === 'cancelado'; }).reverse(); $('#n-feitos').textContent = f.length || ''; $('#feitos').innerHTML = f.map(cartao).join('') || '<p class="vazio">Ainda nada hoje.</p>';
    var v = pedidos.filter(function (p) { return p.status !== 'cancelado'; }), n = pedidos.filter(function (p) { return p.status === 'novo'; }).length;
    $('#ped-resumo').innerHTML = '<b>' + v.length + '</b> ' + (v.length === 1 ? 'pedido' : 'pedidos') + ' hoje, <b>' + reais(v.reduce(function (s, p) { return s + Number(p.total); }, 0)) + '</b>';
    $('#selo').hidden = !n; $('#selo').textContent = n; document.title = (n ? '(' + n + ') ' : '') + 'Caixa e pedidos'; window.AVISOS.flutuante();
  }
  function mudar(p, d) { var a = {}; Object.keys(d).forEach(function (k) { a[k] = p[k]; p[k] = d[k]; }); desenhar(); return api('/rest/v1/sorv_pedidos?id=eq.' + p.id, { method: 'PATCH', json: d }).catch(function (e) { Object.assign(p, a); desenhar(); tratarErro(e); }); }
  $('#aba-pedidos').addEventListener('click', function (e) {
    var el = e.target.closest('.ped'), p = el && pedidos.find(function (x) { return x.id === el.dataset.id; }); if (!p) return;
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.passo) { mudar(p, { status: b.dataset.passo, mudou_em: new Date().toISOString() }); if (b.dataset.passo === 'entregue' && !pagoTxt(p)) aviso((p.entrega ? 'A entrega de ' + p.cliente : 'Mesa ' + p.mesa) + ' ainda não foi paga. O pedido continua na lista do Caixa.', true); }
    if ('imprimir' in b.dataset) window.CUPOM.imprimir(p);
    if ('cancela' in b.dataset) { if (!b.classList.contains('certeza')) { b.classList.add('certeza'); b.textContent = 'Cancelar mesmo?'; setTimeout(function () { if (b.isConnected) { b.classList.remove('certeza'); b.textContent = 'Cancelar'; } }, 3000); } else { b.classList.remove('certeza'); mudar(p, { status: 'cancelado', mudou_em: new Date().toISOString() }); } }
  });

  // ---------- cardápio ----------
  var prods = [], sabs = [], adics = [], edita = null, fotoNova = null;
  // tudo que o cliente vê passa por aqui: produtos, sabores e adicionais, cada um com "Disponível" e "Não disponível"
  var TAB = { p: 'sorv_produtos', s: 'sorv_sabores', a: 'sorv_adicionais' }, tipo = 'tudo', estado = 'todos', tRe;
  function vivosAntes(l) { return l.filter(function (x) { return x.disponivel; }).concat(l.filter(function (x) { return !x.disponivel; })); }
  function carregarCardapio() { return Promise.all([api('/rest/v1/sorv_produtos?select=*&order=ordem,nome'), api('/rest/v1/sorv_sabores?select=*&order=ordem'), api('/rest/v1/sorv_adicionais?select=*&order=ordem,nome')]).then(function (r) { prods = vivosAntes(r[0]); sabs = r[1]; adics = r[2]; desenharCardapio(); }).catch(tratarErro); }
  function grupos() {
    var cats = []; prods.forEach(function (p) { if (cats.indexOf(p.categoria) < 0) cats.push(p.categoria); });
    var ORD = ['Sorvete na bola', 'Picolés', 'Milkshakes', 'Sorvete de pote']; cats.sort(function (a, b) { return (ORD.indexOf(a) + 9) % 9 - (ORD.indexOf(b) + 9) % 9; });
    return cats.map(function (c) { return { id: c, nome: c, k: 'p', l: prods.filter(function (p) { return p.categoria === c; }) }; })
      .concat([{ id: 'sabores', nome: 'Sabores de sorvete', k: 's', l: sabs, sub: 'Os sabores que o cliente escolhe na bola e no milkshake.' }, { id: 'adicionais', nome: 'Adicionais', k: 'a', l: adics, sub: 'Aparecem antes de o item entrar no pedido.' }]).filter(function (g) { return g.l.length; });
  }
  function contas(gs) {
    var l = []; gs.forEach(function (g) { if (tipo === 'tudo' || tipo === g.id) l = l.concat(g.l); }); var d = l.filter(function (x) { return x.disponivel; }).length;
    $('#tipos').innerHTML = [{ id: 'tudo', nome: 'Tudo' }].concat(gs).map(function (g) { return '<button type="button" data-tipo="' + esc(g.id) + '" aria-pressed="' + (tipo === g.id) + '">' + esc({ 'Sorvete na bola': 'Bola', 'Sorvete de pote': 'Potes', 'Sabores de sorvete': 'Sabores' }[g.nome] || g.nome) + '</button>'; }).join('');
    $('#estado').innerHTML = [['todos', 'Todos', l.length], ['sim', 'Disponíveis', d], ['nao', 'Não disponíveis', l.length - d]].map(function (e) { return '<button type="button" data-estado="' + e[0] + '" aria-pressed="' + (estado === e[0]) + '"><b>' + e[2] + '</b>' + e[1] + '</button>'; }).join('');
  }
  function chave(x) { return '<div class="disp" role="group" aria-label="' + esc(x.nome) + '" data-on="' + x.disponivel + '"><i></i><button type="button" data-v="1" aria-pressed="' + x.disponivel + '">Disponível</button><button type="button" data-v="0" aria-pressed="' + !x.disponivel + '">Não disponível</button></div>'; }
  function linhaItem(k, x) {
    var img = k === 'p' ? foto(x.foto_url) : k === 's' ? '/assets/monte-5/' + x.id + '.webp' : '', sub = k === 's' ? '' : (k === 'a' ? '+ ' : '') + reais(x.preco), txt = '<b>' + esc(x.nome) + '</b>' + (sub ? '<small>' + sub + '</small>' : '');
    return '<li class="' + (x.disponivel ? '' : 'fora') + (img ? '' : ' sem-foto') + '" data-k="' + k + '" data-id="' + esc(x.id) + '">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" width="72" height="72">' : '') + (k === 's' ? '<div class="ed">' + txt + '</div>' : '<button type="button" class="ed" data-editar aria-label="Editar ' + esc(x.nome) + '">' + txt + '</button>') + chave(x) + '</li>';
  }
  function desenharCardapio() {
    var q = $('#busca').value.trim().toLowerCase(), gs = grupos(); if (tipo !== 'tudo' && !gs.some(function (g) { return g.id === tipo; })) tipo = 'tudo'; contas(gs);
    $('#lista').innerHTML = gs.map(function (g) {
      if (tipo !== 'tudo' && tipo !== g.id) return '';
      var l = g.l.filter(function (x) { return (estado === 'todos' || x.disponivel === (estado === 'sim')) && (!q || (x.nome + ' ' + g.nome + ' ' + (x.linha || '')).toLowerCase().indexOf(q) >= 0); }), ls = []; if (!l.length) return '';
      l.forEach(function (x) { var n = x.linha || ''; if (ls.indexOf(n) < 0) ls.push(n); });
      return '<section class="grupo"><h2>' + esc(g.nome) + '</h2>' + (g.sub ? '<p class="sub">' + g.sub + '</p>' : '') + ls.map(function (n) { return (n ? '<h3>' + esc(n) + '</h3>' : '') + '<ul>' + l.filter(function (x) { return (x.linha || '') === n; }).map(function (x) { return linhaItem(g.k, x); }).join('') + '</ul>'; }).join('') + '</section>';
    }).join('') || '<p class="vazio">' + (q ? 'Nada com esse nome.' : estado === 'nao' ? 'Está tudo disponível.' : 'Nada disponível aqui.') + '</p>';
  }
  $('#busca').addEventListener('input', desenharCardapio);
  $('#tipos').addEventListener('click', function (e) { var b = e.target.closest('[data-tipo]'); if (b) { tipo = b.dataset.tipo; desenharCardapio(); } });
  $('#estado').addEventListener('click', function (e) { var b = e.target.closest('[data-estado]'); if (b) { estado = b.dataset.estado; desenharCardapio(); } });
  function acha(el) { var li = el.closest('[data-id]'); return { p: prods, s: sabs, a: adics }[li.dataset.k].find(function (x) { return String(x.id) === li.dataset.id; }); }
  // muda só o item tocado, para o efeito do botão aparecer inteiro
  function pinta(li, x, efeito) {
    var d = li.querySelector('.disp'); d.dataset.on = x.disponivel; li.classList.toggle('fora', !x.disponivel);
    d.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.v === '1') === x.disponivel); });
    li.classList.remove('vai'); if (efeito) { void li.offsetWidth; li.classList.add('vai'); if (navigator.vibrate) navigator.vibrate(12); }
  }
  function naTela(k, x) { return [].find.call($('#lista').querySelectorAll('li'), function (li) { return li.dataset.k === k && li.dataset.id === String(x.id); }); }
  $('#lista').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-editar]'), b = e.target.closest('.disp button');
    if (ed) { (ed.closest('li').dataset.k === 'a' ? abreAdic : abreForm)(acha(ed)); return; }
    if (!b) return;
    var li = b.closest('li'), k = li.dataset.k, x = acha(b), v = b.dataset.v === '1'; if (x.disponivel === v) return;
    x.disponivel = v; pinta(li, x, true); contas(grupos());
    // um pedido por vez para cada item: vale sempre o último toque
    var salvo = x.salvo === undefined ? !v : x.salvo; x.salvo = salvo;
    x.fila = (x.fila || Promise.resolve()).then(function () {
      if (x.salvo === x.disponivel) return; var quer = x.disponivel;
      return api('/rest/v1/' + TAB[k] + '?id=eq.' + encodeURIComponent(x.id), { method: 'PATCH', json: { disponivel: quer } }).then(function (r) { if (!r || !r.length) throw { status: 404, msg: 'nada mudou' }; x.salvo = quer; if (x.disponivel === quer) aviso(x.nome + (quer ? ' está disponível' : ' saiu do cardápio')); })
        .catch(function (er) { x.disponivel = x.salvo; var t = naTela(k, x); if (t) pinta(t, x); contas(grupos()); tratarErro(er); });
    });
    clearTimeout(tRe); if (estado !== 'todos') tRe = setTimeout(desenharCardapio, 1100);
  });
  $('#nova').addEventListener('click', function () { abreForm(null); });
  var foco = null; function abrir(s) { foco = document.activeElement; $('#fundo').hidden = false; $(s).hidden = false; document.body.classList.add('preso'); }
  function fechar() { ['#fundo', '#janela', '#jan-caixa', '#jan-adic'].forEach(function (s) { $(s).hidden = true; }); document.body.classList.remove('preso'); if (foco && foco.isConnected) foco.focus(); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-fechar]') || e.target.id === 'fundo') fechar(); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
  var form = $('#form'); function opts(k) { var l = []; prods.forEach(function (p) { if (p[k] && l.indexOf(p[k]) < 0) l.push(p[k]); }); return l.map(function (x) { return '<option value="' + esc(x) + '">'; }).join(''); }
  function verFoto(u) { $('#foto-prev').hidden = !u; $('#foto-vazia').hidden = !!u; if (u) $('#foto-prev').src = u; }
  function abreForm(p) {
    edita = p; fotoNova = null; form.reset(); $('#jan-tit').textContent = p ? 'Editar produto' : 'Adicionar produto'; $('#apagar').hidden = !p; $('#apagar').textContent = 'Apagar'; $('#erro-form').textContent = ''; $('#cats').innerHTML = opts('categoria'); $('#linhas').innerHTML = opts('linha');
    if (p) { ['nome', 'descricao', 'categoria', 'linha', 'sabores_max'].forEach(function (k) { form[k].value = p[k] == null ? '' : p[k]; }); form.preco.value = Number(p.preco).toFixed(2).replace('.', ','); }
    verFoto(p && p.foto_url ? foto(p.foto_url) : ''); abrir('#janela'); form.nome.focus();
  }
  $('#foto-input').addEventListener('change', function () {
    var a = this.files[0]; if (!a) return; var u = URL.createObjectURL(a), im = new Image();
    im.onload = function () { var k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (b) { if (b.type === 'image/webp') { fotoNova = b; verFoto(URL.createObjectURL(b)); } else c.toBlob(function (j) { fotoNova = j; verFoto(URL.createObjectURL(j)); }, 'image/jpeg', .85); }, 'image/webp', .82); };
    im.onerror = function () { aviso('Não consegui abrir essa foto. Tente outra.', true); }; im.src = u;
  });
  function sobeFoto(b) { var n = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + (b.type === 'image/webp' ? '.webp' : '.jpg'); return api('/storage/v1/object/' + BUCKET + '/' + n, { method: 'POST', body: b, headers: { 'Content-Type': b.type } }).then(function () { return API + '/storage/v1/object/public/' + BUCKET + '/' + n; }); }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var er = $('#erro-form'), nome = form.nome.value.trim(), cat = form.categoria.value.trim(), t = form.preco.value.replace(/[^\d,.]/g, ''), v = Number(t.indexOf(',') >= 0 ? t.replace(/\./g, '').replace(',', '.') : t), sb = Number(form.sabores_max.value || 0);
    if (!nome) { er.textContent = 'Escreva o nome.'; form.nome.focus(); return; } if (!cat) { er.textContent = 'Escolha a categoria.'; form.categoria.focus(); return; } if (!t || !isFinite(v)) { er.textContent = 'Escreva o preço. Ex.: 8,50'; form.preco.focus(); return; } if (!(sb >= 0 && sb <= 6)) { er.textContent = 'De 0 a 6 sabores.'; return; }
    er.textContent = ''; var b = $('#salvar'); b.disabled = true; b.textContent = 'Salvando…';
    (fotoNova ? sobeFoto(fotoNova) : Promise.resolve(edita ? edita.foto_url : null)).then(function (u) {
      var d = { nome: nome, categoria: cat, linha: form.linha.value.trim() || null, descricao: form.descricao.value.trim() || null, preco: Math.round(v * 100) / 100, sabores_max: sb, foto_url: u };
      if (!edita) d.ordem = prods.reduce(function (m, p) { return p.categoria === cat ? Math.max(m, p.ordem + 1) : m; }, 0) || 100;
      return edita ? api('/rest/v1/sorv_produtos?id=eq.' + edita.id, { method: 'PATCH', json: d }) : api('/rest/v1/sorv_produtos', { method: 'POST', json: d });
    }).then(function () { fechar(); aviso(edita ? 'Alterações salvas' : nome + ' está no cardápio'); return carregarCardapio(); })
      .catch(function (x) { if (x && x.status === 409) er.textContent = 'Já existe um produto com esse nome nesta categoria.'; else { er.textContent = 'Não deu para salvar. Tente de novo.'; tratarErro(x); } }).then(function () { b.disabled = false; b.textContent = 'Salvar'; });
  });
  $('#apagar').addEventListener('click', function () { if (this.textContent === 'Apagar') { this.textContent = 'Apagar para sempre?'; return; } api('/rest/v1/sorv_produtos?id=eq.' + edita.id, { method: 'DELETE' }).then(function () { fechar(); aviso('Produto apagado'); return carregarCardapio(); }).catch(tratarErro); });

  // ---------- adicionais ----------
  var fa = $('#form-adic'), adic = null;
  $('#adic-novo').addEventListener('click', function () { abreAdic(null); });
  function abreAdic(a) {
    adic = a; fa.reset(); $('#ja-tit').textContent = a ? 'Editar adicional' : 'Novo adicional'; $('#ja-apagar').hidden = !a; $('#ja-apagar').textContent = 'Apagar'; $('#ja-erro').textContent = '';
    var cats = []; prods.forEach(function (p) { if (cats.indexOf(p.categoria) < 0) cats.push(p.categoria); });
    $('#ja-onde').innerHTML = cats.map(function (c) { return '<label><input type="checkbox" value="' + esc(c) + '"' + (a && a.vale.indexOf(c) >= 0 ? ' checked' : '') + '>' + esc(c) + '</label>'; }).join('');
    if (a) { fa.nome.value = a.nome; fa.preco.value = Number(a.preco).toFixed(2).replace('.', ','); } abrir('#jan-adic'); fa.nome.focus();
  }
  fa.addEventListener('submit', function (e) {
    e.preventDefault(); var er = $('#ja-erro'), nome = fa.nome.value.trim(), t = fa.preco.value.replace(/[^\d,.]/g, ''), v = Number(t.indexOf(',') >= 0 ? t.replace(/\./g, '').replace(',', '.') : t), vale = [].map.call($('#ja-onde').querySelectorAll(':checked'), function (x) { return x.value; });
    if (!nome) { er.textContent = 'Escreva o nome.'; fa.nome.focus(); return; } if (!t || !isFinite(v)) { er.textContent = 'Escreva o preço. Ex.: 3,00'; fa.preco.focus(); return; } if (!vale.length) { er.textContent = 'Marque pelo menos um lugar onde ele aparece.'; return; }
    er.textContent = ''; var b = $('#ja-ok'), d = { nome: nome, preco: Math.round(v * 100) / 100, vale: vale }; b.disabled = true; if (!adic) d.ordem = adics.reduce(function (m, a) { return Math.max(m, a.ordem + 1); }, 1);
    api('/rest/v1/sorv_adicionais' + (adic ? '?id=eq.' + adic.id : ''), { method: adic ? 'PATCH' : 'POST', json: d }).then(function () { fechar(); aviso(adic ? 'Alterações salvas' : nome + ' está no cardápio'); return carregarCardapio(); })
      .catch(function (x) { if (x && x.status === 409) er.textContent = 'Já existe um adicional com esse nome.'; else { er.textContent = 'Não deu para salvar. Tente de novo.'; tratarErro(x); } }).then(function () { b.disabled = false; });
  });
  $('#ja-apagar').addEventListener('click', function () { if (this.textContent === 'Apagar') { this.textContent = 'Apagar para sempre?'; return; } api('/rest/v1/sorv_adicionais?id=eq.' + adic.id, { method: 'DELETE' }).then(function () { fechar(); aviso('Adicional apagado'); return carregarCardapio(); }).catch(tratarErro); });

  // ---------- entrega ----------
  var loja = null, fe = $('#form-entrega');
  function carregarLoja() { return api('/rest/v1/sorv_loja?select=*').then(function (l) { loja = l[0]; loja.nome = 'Entrega'; loja.disponivel = loja.entrega; $('#ent-chave').innerHTML = chave(loja); fe.taxa.value = loja.taxa == null ? '' : Number(loja.taxa).toFixed(2).replace('.', ','); $('#ent-link').textContent = (CONFIG.endereco || location.origin) + '/entrega'; }).catch(tratarErro); }
  function salvarLoja(d) { return api('/rest/v1/sorv_loja?id=eq.1', { method: 'PATCH', json: d }).then(function (r) { if (!r || !r.length) throw { status: 404 }; Object.assign(loja, d); }); }
  $('#ent-chave').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !loja) return; var v = b.dataset.v === '1'; if (loja.entrega === v) return;
    function pintar(x) { var d = $('#ent-chave .disp'); d.dataset.on = x; d.querySelectorAll('button').forEach(function (k) { k.setAttribute('aria-pressed', (k.dataset.v === '1') === x); }); }
    pintar(v); salvarLoja({ entrega: v }).then(function () { aviso(v ? 'Entrega ligada' : 'Entrega desligada'); }).catch(function (x) { pintar(loja.entrega); tratarErro(x); });
  });
  fe.addEventListener('submit', function (e) {
    e.preventDefault(); if (!loja) return; var bruto = fe.taxa.value.trim(), t = bruto.replace(/[^\d,.]/g, ''), v = Number(t.indexOf(',') >= 0 ? t.replace(/\./g, '').replace(',', '.') : t), er = $('#ent-erro'); er.textContent = '';
    if (bruto && (!t || !isFinite(v) || v > 999)) { er.textContent = 'Escreva a taxa. Ex.: 5,00'; fe.taxa.focus(); return; }
    var b = $('#ent-ok'); b.disabled = true; salvarLoja({ taxa: bruto ? Math.round(v * 100) / 100 : null }).then(function () { aviso('Taxa salva'); return carregarLoja(); }).catch(tratarErro).then(function () { b.disabled = false; });
  });
  $('#ent-copiar').addEventListener('click', function () { navigator.clipboard.writeText($('#ent-link').textContent).then(function () { aviso('Link copiado'); }, function () { aviso('Segure o link para copiar', true); }); });

  // ---------- mesas e QR ----------
  var mesas = [];
  function link(m) { return (CONFIG.endereco || location.origin) + '/m/' + m.codigo; }
  function qr(m) { var q = window.qrcode(0, 'M'); q.addData(link(m)); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
  function carregarMesas() { return api('/rest/v1/sorv_mesas?select=*&order=numero').then(function (l) { mesas = l; desenharMesas(); }).catch(tratarErro); }
  function desenharMesas() {
    $('#mesas').innerHTML = mesas.map(function (m) { return '<article data-m="' + m.numero + '" class="' + (m.ativa ? '' : 'fora') + '"><h3>Mesa ' + m.numero + '</h3><div class="qr">' + qr(m) + '</div><a class="btn-sec" href="' + link(m) + '" target="_blank" rel="noopener">Abrir como cliente</a><button type="button" class="btn-sec" data-novo>Trocar o QR</button><button type="button" class="btn-sec" data-liga>' + (m.ativa ? 'Desligar mesa' : 'Ligar mesa') + '</button></article>'; }).join('');
    $('#placas').innerHTML = mesas.filter(function (m) { return m.ativa; }).map(function (m) { return '<div class="placa"><img class="pl-logo" src="/assets/logo/qbombom.svg" alt=""><p class="pl-cha">Peça daqui mesmo</p><div class="qr">' + qr(m) + '</div><p class="pl-como">Aponte a câmera do celular</p><p class="pl-mesa">Mesa ' + m.numero + '</p></div>'; }).join('');
  }
  function codigo() { var a = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(8)); return [].map.call(r, function (x) { return a[x % a.length]; }).join(''); }
  $('#mesas').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var m = mesas.find(function (x) { return x.numero === +b.closest('[data-m]').dataset.m; }), d;
    if ('liga' in b.dataset) d = { ativa: !m.ativa }; else if (b.textContent === 'Trocar o QR') { b.textContent = 'A placa atual para de valer. Trocar?'; return; } else d = { codigo: codigo() };
    api('/rest/v1/sorv_mesas?numero=eq.' + m.numero, { method: 'PATCH', json: d }).then(function () { aviso(d.codigo ? 'QR novo. Imprima a placa da mesa ' + m.numero : 'Mesa ' + m.numero + (d.ativa ? ' ligada' : ' desligada')); return carregarMesas(); }).catch(tratarErro);
  });
  $('#mesa-mais').addEventListener('click', function () { var n = mesas.reduce(function (m, x) { return Math.max(m, x.numero); }, 0) + 1; api('/rest/v1/sorv_mesas', { method: 'POST', json: { numero: n, codigo: codigo() } }).then(function () { aviso('Mesa ' + n + ' criada'); return carregarMesas(); }).catch(tratarErro); });
  $('#mesa-print').addEventListener('click', function () { document.body.classList.add('imprime-placas'); window.print(); });
  window.addEventListener('afterprint', function () { document.body.classList.remove('imprime-placas'); });

  window.PAINEL = { api: api, aviso: aviso, esc: esc, reais: reais, demo: false, tratarErro: tratarErro, abrir: abrir, fechar: fechar, irPara: irPara, mudar: mudar, nomeItem: nomeItem, local: local, fone: fone, pagar: pagar, taxa: taxa,
    pedidos: function () { return pedidos; }, redesenharPedidos: desenhar, pago: function (p, forma) { mudar(p, { pagamento: forma }); },
    iniciar: function () { try { sessao = JSON.parse(localStorage.getItem('sorv_sessao') || 'null'); } catch (e) {} if (!sessao) { login(); return; } api('/rest/v1/sorv_admins?select=user_id').then(function (l) { if (l.length) entrar(); else login(); }).catch(login); } };
})();
