(() => {
'use strict';
const C = window.SALAO;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DEMO = new URLSearchParams(location.search).has('demo');
const FUSO = 'America/Recife';
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const SEMANA_LONGA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f != null) e.append(f.nodeType ? f : document.createTextNode(f));
  return e;
}

/* ---------- Datas no horário de Pernambuco ---------- */
function hojeRecife() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p; // AAAA-MM-DD
}
function somaDias(iso, n) {
  const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function diaSemana(iso) { return new Date(iso + 'T12:00:00Z').getUTCDay(); }
function diaBonito(iso) {
  const hoje = hojeRecife();
  if (iso === hoje) return 'hoje';
  if (iso === somaDias(hoje, 1)) return 'amanhã';
  const [, m, d] = iso.split('-');
  return SEMANA_LONGA[diaSemana(iso)] + ', ' + Number(d) + ' de ' + MESES[Number(m) - 1];
}
function diaCurto(iso) { const [, m, d] = iso.split('-'); return d + '/' + m; }
function proximosDias(qtd = 30) {
  const hoje = hojeRecife(), lista = [];
  for (let i = 0; i <= qtd; i++) { const d = somaDias(hoje, i); if (C.expediente[diaSemana(d)]) lista.push(d); }
  return lista;
}

/* ---------- Banco (Supabase) ---------- */
async function rpc(nome, corpo) {
  if (DEMO) return demo(nome, corpo);
  const r = await fetch(C.supabaseUrl + '/rest/v1/rpc/' + nome, {
    method: 'POST',
    headers: { apikey: C.supabaseChave, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo)
  });
  if (!r.ok) throw new Error('rede ' + r.status);
  return r.json();
}
// Modo de demonstração (?demo): guarda tudo neste navegador, para testar sem o banco.
function demo(nome, c) {
  const db = JSON.parse(localStorage.getItem('flo_demo') || '[]');
  const horasDe = servico => (C.servicos.find(x => x.nome === servico) || { horas: 1 }).horas;
  const num = h => Number(h.slice(0, 2));
  const grade = (dia, horas) => {
    const ex = C.expediente[diaSemana(dia)]; if (!ex) return [];
    const agora = new Date(Date.now() - 2 * 3600e3).toISOString().slice(0, 16);
    const out = [];
    for (let h = ex[0]; h + horas <= ex[1]; h++) { const hh = String(h).padStart(2, '0') + ':00'; if (dia + 'T' + hh >= agora) out.push(hh); }
    return out;
  };
  const pessoas = (servico, prof) => C.equipe.filter(p => (prof === 'auto' || p.nome === prof) && (!servico || p.servicos.includes(servico))).map(p => p.nome);
  const folgas = JSON.parse(localStorage.getItem('flo_demo_folgas') || '[]');
  const folgaDia = (dia, p) => folgas.some(f => f.dia === dia && (!f.profissional || f.profissional === p) && !f.hora_ini);
  const folgaHora = (dia, p, h, n) => folgas.some(f => f.dia === dia && (!f.profissional || f.profissional === p) && (!f.hora_ini || (h < num(f.hora_fim) && h + n > num(f.hora_ini))));
  const livres = (dia, hora, prof, servico) => { const h = num(hora), n = horasDe(servico); return pessoas(servico, prof).filter(p => !folgaHora(dia, p, h, n)
    && !db.some(a => a.dia === dia && a.profissional === p && a.status !== 'cancelado' && num(a.hora) < h + n && num(a.hora) + (a.duracao_min || 60) / 60 > h)); };
  return new Promise(ok => setTimeout(() => {
    if (nome === 'flo_folgas_site') return ok(proximosDias(31).filter(d => pessoas(c.p_servico, c.p_profissional).every(p => folgaDia(d, p))).map(dia => ({ dia })));
    if (nome === 'flo_horarios') return ok(grade(c.p_dia, horasDe(c.p_servico)).filter(h => livres(c.p_dia, h, c.p_profissional, c.p_servico).length).map(hora => ({ hora })));
    if (nome === 'flo_agendar') {
      if (!grade(c.p_dia, horasDe(c.p_servico)).includes(c.p_hora)) return ok({ erro: 'hora' });
      const tel = c.p_telefone.replace(/\D/g, '');
      if (db.some(a => a.dia === c.p_dia && a.hora === c.p_hora && a.telefone === tel && a.status === 'marcado')) return ok({ erro: 'duplicado' });
      const p = livres(c.p_dia, c.p_hora, c.p_profissional, c.p_servico)[0];
      if (!p) return ok({ erro: 'ocupado' });
      const codigo = Math.random().toString(16).slice(2, 8).toUpperCase();
      db.push({ codigo, dia: c.p_dia, hora: c.p_hora, profissional: p, telefone: tel, nome: c.p_nome, servico: c.p_servico, duracao_min: horasDe(c.p_servico) * 60, status: 'marcado' });
      localStorage.setItem('flo_demo', JSON.stringify(db));
      return ok({ codigo, profissional: p, dia: c.p_dia, hora: c.p_hora, servico: c.p_servico });
    }
    if (nome === 'flo_meus') return ok(c.p_itens.map(i => db.find(x => x.codigo === i.codigo && x.telefone === i.telefone.replace(/\D/g, ''))).filter(Boolean)
      .map(x => ({ codigo: x.codigo, status: x.status, cancelado_por: x.cancelado_por || null, dia: x.dia, hora: x.hora, profissional: x.profissional, servico: x.servico || c.servico })));
    if (nome === 'flo_cancelar') {
      const a = db.find(x => x.codigo === c.p_codigo && x.telefone === c.p_telefone && x.status === 'marcado');
      if (a) { a.status = 'cancelado'; a.cancelado_por = 'cliente'; }
      localStorage.setItem('flo_demo', JSON.stringify(db));
      return ok({ ok: !!a });
    }
  }, 350));
}
async function horariosLivres(dia, servico, prof = 'auto') {
  const r = await rpc('flo_horarios', { p_dia: dia, p_servico: servico, p_profissional: prof });
  return r.map(x => x.hora);
}

/* ---------- Partes que o salão pode desligar ---------- */
if (!C.noivas) $$('[data-noivas]').forEach(e => e.remove());
if (!C.esmaltes) $$('[data-esmaltes]').forEach(e => e.remove());

/* ---------- WhatsApp e Instagram ---------- */
const zapLink = texto => 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(texto);
$('#zap').href = zapLink('Olá! Vim pelo site do ' + C.nome + '.');
{ const z = $('#noiva-zap'); if (z) z.href = zapLink('Olá! Vou casar e quero tirar uma dúvida.'); }
if (C.instagram) {
  const ig = $('#link-insta'); ig.hidden = false; ig.textContent = '@' + C.instagram;
  ig.href = 'https://www.instagram.com/' + encodeURIComponent(C.instagram) + '/';
}

/* ---------- Textos de preço e duração ---------- */
const servico = nome => C.servicos.find(s => s.nome === nome) || {};
const tempo = s => s.horas === 1 ? '1 hora' : s.horas + ' horas';
const reais = v => 'R$ ' + v;
const precoTxt = s => s.preco != null ? reais(s.preco) : s.aPartir != null ? 'a partir de ' + reais(s.aPartir) : 'sem custo';
const quemFaz = nome => C.equipe.filter(p => p.servicos.includes(nome));

/* ---------- Abertura ---------- */
requestAnimationFrame(() => $('.abertura').classList.add('pronta'));
$$('svg[data-flor]').forEach(s => Flor.cria(s, s.dataset.flor).pinta(1));

/* ---------- Topo ---------- */
const topo = $('.topo');
const zapFlutua = $('#zap');
// O botão do WhatsApp se recolhe quando ficaria por cima de um botão ou de um preço
const tampa = () => $$('main .btn, main .item, main .categorias button, .time-nav button').some(b => { const r = b.getBoundingClientRect(); return r.width && r.left < innerWidth && r.right > innerWidth - 84 && r.bottom > innerHeight - 88 && r.top < innerHeight - 12; });
const aoRolar = () => { const passou = scrollY > innerHeight * .45; topo.classList.toggle('solido', scrollY > innerHeight * .2); zapFlutua.classList.toggle('visivel', passou && !tampa()); };
addEventListener('scroll', aoRolar, { passive: true }); aoRolar();

/* ---------- Serviços por categoria ---------- */
{
  const abas = $('#categorias'), lista = $('#lista-servicos');
  const mostra = i => {
    const c = C.categorias[i];
    $$('button', abas).forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    lista.setAttribute('aria-labelledby', 'cat-' + i);
    lista.replaceChildren(...C.servicos.filter(s => s.cat === c.nome).map(s => el('button', { type: 'button', class: 'item', 'data-agendar': true, 'data-servico': s.nome, 'aria-label': 'Agendar ' + s.nome + ', ' + precoTxt(s) + ', ' + tempo(s) },
      el('span', { class: 'item-nome' }, el('strong', {}, s.nome), el('small', {}, s.texto)),
      el('span', { class: 'item-preco' }, el('strong', {}, precoTxt(s)), el('small', {}, tempo(s))))));
  };
  abas.append(...C.categorias.map((c, i) => el('button', { type: 'button', role: 'tab', id: 'cat-' + i, 'aria-controls': 'lista-servicos', onclick: () => mostra(i) }, el('img', { src: '/' + c.foto, alt: '', width: 800, height: 800 }), el('span', {}, c.nome))));
  abas.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const bs = $$('button', abas), n = (bs.indexOf(document.activeElement) + d + bs.length) % bs.length; bs[n].focus(); mostra(n);
  });
  mostra(0);
}

/* ---------- Equipe ---------- */
// Uma profissional por vez em tela cheia. A seção fica presa na tela e cada trecho de rolagem passa para a próxima.
// Também passa com o dedo para o lado e pelos nomes no alto. Em tela baixa vira um carrossel comum, de lado.
{
  const trilho = $('#trilho'), time = $('#time'), nav = $('#time-nav'), n = C.equipe.length, cabe = matchMedia('(min-height:540px)');
  const paineis = C.equipe.map(p => {
    const a = el('article', { class: 'pessoa' },
      el('div', { class: 'pessoa-foto' }, el('img', { src: '/' + (p.fotoGrande || p.foto), alt: 'Foto de ' + p.nome, width: 1140, height: 1254, loading: 'lazy' })),
      el('div', { class: 'pessoa-texto' },
        el('h3', {}, p.nome), el('p', {}, p.especialidade),
        el('ul', {}, ...(p.qualidades || []).map(q => el('li', {}, q))),
        el('button', { class: 'btn btn-branco btn-grande', type: 'button', 'data-agendar': true, 'data-pessoa': p.nome }, 'Agendar com ' + p.nome)));
    a.style.setProperty('--cor', p.cor || '#a80c45');
    return a;
  });
  time.append(...paineis);
  const modelo = new URLSearchParams(location.search).get('carrossel') || C.carrossel;
  $('#equipe').classList.toggle('baralho', modelo !== 'tela');
  let atual = -1;
  const passo = () => (trilho.offsetHeight - trilho.firstElementChild.offsetHeight) / Math.max(1, n - 1);
  const inicio = () => trilho.getBoundingClientRect().top + scrollY - topo.offsetHeight;
  const mostra = i => {
    if (i === atual) return; atual = i;
    time.style.setProperty('--i', i); trilho.style.setProperty('--cor', C.equipe[i].cor || '#a80c45');
    paineis.forEach((p, k) => { p.inert = cabe.matches && k !== i; p.classList.toggle('ativa', k === i);
      // --k: posição na pilha (celular); --c: posição no leque, dando a volta (computador)
      const d = k - i, volta = d > n / 2 ? d - n : d < -(n - 1) / 2 ? d + n : d;
      for (const [nome, v] of [['--k', d], ['--c', volta], ['--ck', Math.abs(volta)]]) p.style.setProperty(nome, v);
      p.classList.toggle('longe', Math.abs(volta) > 1);
      p.classList.toggle('passou', d < 0); });
    botoes.forEach((b, k) => { b.setAttribute('aria-current', String(k === i)); b.classList.toggle('vista', k <= i); });
  };
  const vai = i => { if (i >= 0 && i < n) scrollTo({ top: inicio() + i * passo(), behavior: 'smooth' }); };
  const botoes = C.equipe.map((p, i) => el('button', { type: 'button', onclick: () => vai(i) }, p.nome));
  nav.append(...botoes);
  const le = () => { if (cabe.matches) mostra(Math.min(n - 1, Math.max(0, Math.round((scrollY - inicio()) / passo())))); };
  trilho.style.setProperty('--n', n);
  addEventListener('scroll', le, { passive: true }); addEventListener('resize', le);
  cabe.addEventListener('change', () => { atual = -1; mostra(0); le(); });
  mostra(0); le();
  // As cartas do lado ficam inertes, então o clique nelas chega aqui
  time.addEventListener('click', e => { if (e.target === time && cabe.matches) vai(atual + (e.clientX > innerWidth / 2 ? 1 : -1)); });
  let x0 = null, y0 = 0;
  time.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  time.addEventListener('touchend', e => {
    if (x0 === null || !cabe.matches) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) vai(atual + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

/* ---------- Experimente o esmalte ---------- */
// Foto de verdade em três camadas: mão, esmalte (tela recortada na forma das unhas) e luz por cima. Ver fonte/unhas.py
let corEscolhida = null;
if (C.esmaltes) {
  const maos = $('#maos'), tela = $('.maos-cor', maos), ctx = tela.getContext('2d'), cores = $('#cores'), nome = $('#cor-nome'), dica = $('#dica-esmalte');
  // Área de cada unha na foto, em fração: [esquerda, topo, direita, base]. Do mindinho ao polegar.
  const unhas = [[.14, .46, .215, .605], [.315, .175, .43, .355], [.48, .085, .595, .265], [.63, .22, .745, .395], [.765, .765, .865, .965]]
    .map(caixa => ({ caixa, nome: null, de: null, para: null, inicio: 0 }));
  const mascara = new Image(); mascara.onload = () => desenha(); mascara.src = '/assets/maos-2/mascara.webp';
  let modo = 'todas', atual = C.esmaltesCores[0], pedido = 0;
  const DURA = 420;
  function desenha() {
    pedido = 0; const agora = performance.now(), W = tela.width, H = tela.height; let falta = false;
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
    for (const u of unhas) {
      const [e, t, d, b] = u.caixa, x = e * W, l = (d - e) * W, y = t * H, a = (b - t) * H;
      if (u.de) { ctx.fillStyle = u.de; ctx.fillRect(x, y, l, a); }
      const p = Math.min(1, Math.max(0, (agora - u.inicio) / DURA)); if (p < 1) falta = true;
      if (u.para && p > 0) { // a pincelada sobe da cutícula até a ponta
        const f = 1 - Math.pow(1 - p, 3), topo = y + a * (1 - f); ctx.fillStyle = u.para;
        ctx.beginPath(); ctx.moveTo(x, y + a); ctx.lineTo(x, topo + 16 * (1 - f)); ctx.quadraticCurveTo(x + l / 2, topo - 26 * (1 - f), x + l, topo + 16 * (1 - f)); ctx.lineTo(x + l, y + a); ctx.fill();
      }
    }
    if (mascara.naturalWidth) { ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mascara, 0, 0, W, H); }
    if (falta) pedido = requestAnimationFrame(desenha);
  }
  const pinta = (u, [n, hex], espera = 0) => {
    if (u.para === hex) return;
    u.de = u.para; u.para = hex; u.nome = n; u.inicio = performance.now() + espera;
    if (!pedido) pedido = requestAnimationFrame(desenha);
  };
  const resume = () => {
    const nomes = [...new Set(unhas.map(u => u.nome))];
    corEscolhida = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes.at(-1) : nomes[0];
    nome.textContent = nomes.length > 2 ? nomes.length + ' cores' : corEscolhida;
    dica.textContent = modo === 'todas' ? 'Toque numa cor para pintar a mão toda.' : 'Pincel com ' + atual[0] + '. Toque ou passe o dedo nas unhas.';
  };
  const escolhe = (b, c) => {
    atual = c; $$('button', cores).forEach(x => x.setAttribute('aria-checked', String(x === b)));
    if (modo === 'todas') unhas.forEach((u, i) => pinta(u, c, i * 90));
    resume();
  };
  cores.append(...C.esmaltesCores.map(c => { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', onclick: () => escolhe(b, c) }, el('i', { 'aria-hidden': 'true' }), c[0]); b.style.setProperty('--cor', c[1]); return b; }));
  $$('#modo button').forEach(b => b.addEventListener('click', () => {
    modo = b.dataset.modo; $$('#modo button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    maos.classList.toggle('uma', modo === 'uma'); resume();
  }));
  const passa = e => {
    if (modo !== 'uma') return;
    const r = maos.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, f = .025;
    const u = unhas.find(({ caixa: [e1, t, d, b] }) => x > e1 - f && x < d + f && y > t - f && y < b + f);
    if (u) { pinta(u, atual); resume(); }
  };
  maos.addEventListener('pointerdown', passa);
  maos.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) passa(e); });
  escolhe(cores.firstChild, atual);
}

/* ---------- Horários do salão ---------- */
{
  const NOMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], hoje = diaSemana(hojeRecife());
  $('#horas-salao').append(...[1, 2, 3, 4, 5, 6, 0].map(d => { const e = C.expediente[d];
    return el('div', { class: (d === hoje ? 'hoje' : '') + (e ? '' : ' fechado') }, el('dt', {}, NOMES[d] + (d === hoje ? ' (hoje)' : '')), el('dd', {}, e ? e[0] + 'h às ' + e[1] + 'h' : 'Fechado')); }));
}

/* ---------- Próximo horário livre (na abertura) ---------- */
(async () => {
  const alvo = $('#proximo'), s = C.servicos[0].nome;
  try {
    for (const dia of proximosDias(8).slice(0, 5)) {
      const h = await horariosLivres(dia, s);
      if (h.length) {
        alvo.replaceChildren('Próximo horário de ' + s.toLowerCase() + ': ', el('button', { type: 'button', onclick: () => abrirAgenda({ servico: s, pessoa: 'auto', dia, hora: h[0] }) }, diaBonito(dia) + ' às ' + h[0]));
        return;
      }
    }
  } catch { /* sem aviso: a agenda mostra o erro quando abrir */ }
})();

/* ---------- Agendamento ---------- */
const dlg = $('#agenda');
const est = { servico: null, pessoa: null, dia: null, hora: null, etapa: 1, pedido: 0 };
const florAgenda = Flor.cria($('#flor-agenda'), 'rosa'), florFeito = Flor.cria($('#flor-feito'), 'rosa');
const TITULOS = { 1: 'Qual serviço?', 2: 'Com quem?', 3: 'Quando?', 4: 'Seus dados', 5: 'Horário marcado' };

function abrirModal(d) {
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  document.documentElement.style.overflow = 'hidden';
}
function fecharModal(d) { if (d.open) d.close(); }
$$('dialog').forEach(d => {
  d.addEventListener('close', () => { if (!$$('dialog').some(x => x.open)) document.documentElement.style.overflow = ''; });
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
});
document.addEventListener('click', e => { const f = e.target.closest('[data-fechar]'); if (f) fecharModal(f.closest('dialog')); });

function opcao(grupo, valor, marcado, conteudo, aoEscolher) {
  return el('button', { type: 'button', role: 'radio', class: 'opcao', 'aria-checked': String(marcado), 'data-valor': valor,
    onclick: () => { $$('[role=radio]', grupo).forEach(b => b.setAttribute('aria-checked', 'false')); aoEscolher(); } }, ...conteudo);
}

function montaServicos() {
  const g = $('#op-servicos');
  const pode = C.servicos.filter(s => !est.pessoa || est.pessoa === 'auto' || quemFaz(s.nome).some(p => p.nome === est.pessoa));
  g.replaceChildren(...C.categorias.flatMap(c => {
    const itens = pode.filter(s => s.cat === c.nome);
    return itens.length ? [el('p', { class: 'opcoes-grupo' }, c.nome), ...itens.map(s => opcao(g, s.nome, est.servico === s.nome,
      [el('span', { class: 'cresce' }, el('strong', {}, s.nome), el('small', {}, tempo(s))), el('span', { class: 'opcao-preco' }, precoTxt(s))],
      () => { if (est.servico !== s.nome) est.hora = null; est.servico = s.nome; depoisDoServico(); }))] : [];
  }));
}
// Se só uma pessoa faz o serviço, não há o que escolher: vai direto para o dia
function depoisDoServico() {
  const quem = quemFaz(est.servico);
  est.unica = quem.length === 1;
  if (est.unica) est.pessoa = quem[0].nome;
  else if (est.pessoa && est.pessoa !== 'auto' && !quem.some(p => p.nome === est.pessoa)) est.pessoa = null;
  vaiPara(est.pessoa ? 3 : 2);
}
function montaPessoas() {
  const g = $('#op-pessoas');
  const lista = [{ nome: 'auto', especialidade: 'Mostra todos os horários livres', qualquer: true }, ...quemFaz(est.servico)];
  g.replaceChildren(...lista.map(p => opcao(g, p.nome, est.pessoa === p.nome,
    [p.qualquer ? el('span', { class: 'qualquer', 'aria-hidden': 'true' }) : el('img', { src: '/' + p.foto, alt: '', width: 58, height: 58 }),
     el('span', {}, el('strong', {}, p.qualquer ? 'Quem estiver livre' : p.nome), el('small', {}, p.especialidade))],
    () => { if (est.pessoa !== p.nome) est.hora = null; est.pessoa = p.nome; vaiPara(3); })));
}
function montaDias() {
  const g = $('#dias');
  g.replaceChildren(...proximosDias(30).map(d => {
    const [, m, dd] = d.split('-');
    const b = el('button', { type: 'button', role: 'radio', class: 'dia', 'data-dia': d, 'aria-checked': String(d === est.dia), 'aria-label': diaBonito(d),
      onclick: () => { est.dia = d; est.hora = null; $$('.dia', g).forEach(x => x.setAttribute('aria-checked', String(x === b))); carregaHoras(); } },
      el('small', {}, d === hojeRecife() ? 'hoje' : SEMANA[diaSemana(d)]), el('strong', {}, Number(dd)), el('small', {}, MESES[Number(m) - 1]));
    return b;
  }));
}
// Dias de folga marcados no painel aparecem apagados e não dá para escolher
async function marcaFolgas() {
  const n = est.pedidoFolga = (est.pedidoFolga || 0) + 1;
  let dias = [];
  try { dias = (await rpc('flo_folgas_site', { p_servico: est.servico, p_profissional: est.pessoa || 'auto' })).map(x => x.dia); } catch { return; }
  if (n !== est.pedidoFolga) return;
  $$('.dia', $('#dias')).forEach(b => {
    const folga = dias.includes(b.dataset.dia);
    b.disabled = folga; b.classList.toggle('folga', folga);
    b.setAttribute('aria-label', diaBonito(b.dataset.dia) + (folga ? ', sem atendimento' : ''));
    b.lastChild.textContent = folga ? 'folga' : MESES[Number(b.dataset.dia.split('-')[1]) - 1];
  });
}
async function carregaHoras(procurar = false) {
  const g = $('#horas'), aviso = $('#aviso-horas'), n = ++est.pedido;
  g.replaceChildren(...Array.from({ length: 8 }, () => el('span', { class: 'esqueleto' })));
  aviso.textContent = '';
  try {
    let horas = await horariosLivres(est.dia, est.servico, est.pessoa || 'auto');
    if (n !== est.pedido) return;
    if (!horas.length && procurar) {
      const dias = proximosDias(30), i = dias.indexOf(est.dia);
      for (const d of dias.slice(i + 1, i + 8)) {
        horas = await horariosLivres(d, est.servico, est.pessoa || 'auto');
        if (n !== est.pedido) return;
        if (horas.length) { est.dia = d; break; }
      }
      $$('.dia').forEach(x => x.setAttribute('aria-checked', String(x.dataset.dia === est.dia)));
      const sel = $('.dia[aria-checked=true]'); if (sel) sel.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
    if (!horas.length) { g.replaceChildren(); aviso.textContent = servico(est.servico).horas > 1 ? 'Não há ' + tempo(servico(est.servico)) + ' seguidas livres nesse dia. Tente outro.' : 'Esse dia já está cheio. Tente outro.'; return; }
    g.replaceChildren(...horas.map(h => {
      const b = el('button', { type: 'button', role: 'radio', class: 'hora', 'aria-checked': String(h === est.hora),
        onclick: () => { est.hora = h; $$('.hora', g).forEach(x => x.setAttribute('aria-checked', String(x === b))); setTimeout(() => vaiPara(4), 180); } }, h);
      return b;
    }));
  } catch {
    if (n !== est.pedido) return;
    g.replaceChildren();
    aviso.replaceChildren('Não consegui abrir a agenda agora. ', el('a', { href: zapLink('Olá! Quero agendar um horário.'), target: '_blank', rel: 'noopener' }, 'Agende pelo WhatsApp'), '.');
  }
}
function montaResumo() {
  const quem = est.pessoa === 'auto' ? 'quem estiver livre' : est.pessoa, s = servico(est.servico);
  $('#resumo').replaceChildren(el('strong', {}, est.servico), ' com ', quem, el('br'), diaBonito(est.dia), ' (' + diaCurto(est.dia) + ') às ', el('strong', {}, est.hora), el('br'), tempo(s) + ', ' + precoTxt(s));
  const salvo = JSON.parse(localStorage.getItem('flo_eu') || '{}');
  if (salvo.nome && !$('#f-nome').value) $('#f-nome').value = salvo.nome;
  if (salvo.tel && !$('#f-tel').value) $('#f-tel').value = salvo.tel;
}

function vaiPara(n) {
  est.etapa = n;
  $$('.etapa', dlg).forEach(e => { e.hidden = Number(e.dataset.etapa) !== n; });
  $('#agenda-titulo').textContent = TITULOS[n];
  $('#agenda-passo').textContent = n < 5 ? 'Passo ' + n + ' de 4' : 'Tudo certo';
  florAgenda.abre([0, .12, .32, .52, .74, 1][n], 800);
  if (n === 5) { florFeito.pinta(.1); florFeito.abre(1, 1900); }
  $('#voltar').hidden = n === 1 || n === 5;
  if (n === 1) montaServicos();
  if (n === 2) montaPessoas();
  if (n === 3) { if (!est.dia) est.dia = proximosDias(30)[0]; montaDias(); marcaFolgas(); carregaHoras(true); requestAnimationFrame(() => { const s = $('.dia[aria-checked=true]'); if (s) s.scrollIntoView({ inline: 'center', block: 'nearest' }); }); }
  if (n === 4) { montaResumo(); $('#aviso-dados').textContent = ''; $('#confirmar').disabled = false; }
  dlg.scrollTop = 0;
  const foco = $('.etapa:not([hidden]) [aria-checked=true], .etapa:not([hidden]) button, .etapa:not([hidden]) input', dlg);
  if (foco && n !== 4) foco.focus({ preventScroll: true });
}
$('#voltar').onclick = () => vaiPara(est.etapa === 3 && est.unica ? 1 : Math.max(1, est.etapa - 1));

function abrirAgenda(pre = {}) {
  est.servico = pre.servico || null;
  est.pessoa = pre.pessoa || null;
  est.dia = pre.dia || null;
  est.hora = pre.hora || null;
  abrirModal(dlg);
  est.cor = pre.cor || null; est.unica = false;
  florAgenda.pinta(0);
  if (est.servico && est.hora) vaiPara(4);
  else if (est.servico) depoisDoServico();
  else vaiPara(1);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-agendar]'); if (!b) return;
  abrirAgenda({ servico: b.dataset.servico, pessoa: b.dataset.pessoa, cor: b.hasAttribute('data-cor') ? corEscolhida : null });
});

const telLimpo = v => v.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
$('#f-tel').addEventListener('input', e => {
  const d = telLimpo(e.target.value).slice(0, 11);
  let f = d;
  if (d.length > 2) f = '(' + d.slice(0, 2) + ') ' + d.slice(2);
  if (d.length > 7) f = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
  e.target.value = f;
  e.target.removeAttribute('aria-invalid');
});
$('#form-dados').addEventListener('submit', async e => {
  e.preventDefault();
  const nome = $('#f-nome').value.trim().replace(/\s+/g, ' '), tel = telLimpo($('#f-tel').value), aviso = $('#aviso-dados');
  if (nome.length < 2) { $('#f-nome').setAttribute('aria-invalid', 'true'); aviso.textContent = 'Escreva seu nome.'; $('#f-nome').focus(); return; }
  if (!/^\d{10,11}$/.test(tel)) { $('#f-tel').setAttribute('aria-invalid', 'true'); aviso.textContent = 'Confira o celular com DDD, por exemplo (87) 9 9999-9999.'; $('#f-tel').focus(); return; }
  const btn = $('#confirmar'); btn.disabled = true; btn.textContent = 'Confirmando…'; aviso.textContent = '';
  try {
    const r = await rpc('flo_agendar', { p_dia: est.dia, p_hora: est.hora, p_profissional: est.pessoa || 'auto', p_servico: est.servico, p_nome: nome, p_telefone: tel });
    if (r.erro) {
      const msg = {
        ocupado: 'Esse horário acabou de ser pego. Escolha outro.',
        hora: 'Esse horário não está mais disponível. Escolha outro.',
        duplicado: 'Você já tem um horário marcado nesse mesmo momento.',
        limite: 'Esse celular já tem quatro horários marcados. Cancele um em "Meus horários" ou fale no WhatsApp.',
        antecedencia: 'Dá para marcar com pelo menos 1 hora de antecedência e até 30 dias à frente.',
        bloqueado: 'Não conseguimos marcar por este celular. Fale com o salão no WhatsApp.',
        muitos: 'Muitos agendamentos agora. Tente de novo daqui a pouco ou fale no WhatsApp.',
        nome: 'Escreva seu nome.', telefone: 'Confira o celular com DDD.', servico: 'Escolha o serviço de novo.'
      }[r.erro] || 'Não deu certo. Tente de novo.';
      aviso.textContent = msg;
      if (r.erro === 'ocupado' || r.erro === 'hora' || r.erro === 'antecedencia') setTimeout(() => { est.hora = null; vaiPara(3); $('#aviso-horas').textContent = msg; }, 1400);
      return;
    }
    localStorage.setItem('flo_eu', JSON.stringify({ nome, tel }));
    const meus = JSON.parse(localStorage.getItem('flo_meus') || '[]');
    meus.push({ codigo: r.codigo, tel, nome, dia: r.dia, hora: r.hora, servico: r.servico, profissional: r.profissional, status: 'marcado' });
    localStorage.setItem('flo_meus', JSON.stringify(meus.slice(-10)));
    mostraFeito({ ...r, cor: /Manicure|Pé e mão/.test(r.servico) ? est.cor : null }, nome);
    atualizaMeusBotao();
  } catch {
    aviso.replaceChildren('Sem conexão com a agenda. Tente de novo ou ', el('a', { href: zapLink('Olá! Quero agendar ' + est.servico + ' ' + diaBonito(est.dia) + ' às ' + est.hora + '.'), target: '_blank', rel: 'noopener' }, 'agende pelo WhatsApp'), '.');
  } finally { btn.disabled = false; btn.textContent = 'Confirmar agendamento'; }
});

let ultimo = null;
function mostraFeito(r, nome) {
  ultimo = { ...r, nome };
  vaiPara(5);
  $('#feito-texto').replaceChildren(el('strong', {}, r.servico), ' com ', el('strong', {}, r.profissional), el('br'), diaBonito(r.dia) + ' (' + diaCurto(r.dia) + ') às ' + r.hora);
  $('#feito-codigo').textContent = r.codigo;
  $('#feito-zap').href = zapLink('Olá! Acabei de agendar pelo site.\n' + r.servico + ' com ' + r.profissional + '\n' + diaBonito(r.dia) + ' (' + diaCurto(r.dia) + ') às ' + r.hora + (r.cor ? '\nCor do esmalte: ' + r.cor : '') + '\nNome: ' + nome + '\nCódigo: ' + r.codigo);
  $('#feito-zap').focus({ preventScroll: true });
}
$('#feito-ics').onclick = () => {
  if (!ultimo) return;
  const [y, m, d] = ultimo.dia.split('-'), h = ultimo.hora.replace(':', '');
  const fim = String(Number(ultimo.hora.slice(0, 2)) + (servico(ultimo.servico).horas || 1)).padStart(2, '0') + '00';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Flore//Agenda//PT', 'BEGIN:VEVENT',
    'UID:' + ultimo.codigo + '@flore', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
    'DTSTART;TZID=America/Recife:' + y + m + d + 'T' + h + '00', 'DTEND;TZID=America/Recife:' + y + m + d + 'T' + fim + '00',
    'SUMMARY:' + ultimo.servico + ' no ' + C.nome, 'DESCRIPTION:Com ' + ultimo.profissional + '. Código ' + ultimo.codigo,
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Seu horário no salão é em 1 hora', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'flore-' + ultimo.dia + '.ics' });
  document.body.append(a); a.click(); a.remove();
};

/* ---------- Meus horários (guardados neste aparelho) ---------- */
// "Meus horários" fica guardado neste aparelho e é conferido com o banco:
// atendido, faltou ou cancelado pelo cliente some; cancelado pelo salão aparece com aviso.
const lerMeus = () => JSON.parse(localStorage.getItem('flo_meus') || '[]');
const gravarMeus = l => localStorage.setItem('flo_meus', JSON.stringify(l.slice(-10)));
function meusFuturos() {
  const agora = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 16);
  return lerMeus().filter(a => a.dia + 'T' + a.hora > agora);
}
const visiveis = () => meusFuturos().filter(a => a.status === 'marcado' || (a.status === 'cancelado' && a.cancelado_por === 'salao'));
function atualizaMeusBotao() { $('[data-meus]').hidden = !visiveis().length; }
let sincronizando = null;
function sincronizaMeus() {
  if (sincronizando) return sincronizando;
  const locais = meusFuturos().filter(a => a.status === 'marcado' || a.cancelado_por === 'salao');
  if (!locais.length) { gravarMeus(meusFuturos().filter(a => a.status === 'marcado')); atualizaMeusBotao(); return Promise.resolve(); }
  sincronizando = rpc('flo_meus', { p_itens: locais.map(a => ({ codigo: a.codigo, telefone: a.tel })) }).then(r => {
    const banco = new Map(r.map(x => [x.codigo, x]));
    const lista = [];
    for (const a of meusFuturos()) {
      const b = banco.get(a.codigo);
      if (b) Object.assign(a, { status: b.status, cancelado_por: b.cancelado_por, dia: b.dia, hora: b.hora, profissional: b.profissional, servico: b.servico });
      if (a.status === 'marcado' || (a.status === 'cancelado' && a.cancelado_por === 'salao')) lista.push(a);
    }
    gravarMeus(lista); atualizaMeusBotao(); avisaCancelados();
  }).catch(() => {}).finally(() => { sincronizando = null; });
  return sincronizando;
}
// Aviso no topo quando o salão cancela um horário deste aparelho (aparece uma vez)
function avisaCancelados() {
  const lista = lerMeus(), novos = lista.filter(a => a.status === 'cancelado' && a.cancelado_por === 'salao' && !a.avisado);
  if (!novos.length || $('.aviso-cancelado')) return;
  const a = novos[0];
  const caixa = el('div', { class: 'aviso-cancelado', role: 'alert' },
    el('p', {}, el('strong', {}, 'O salão precisou cancelar seu horário. '), a.servico + ' com ' + a.profissional + ', ' + diaBonito(a.dia) + ' (' + diaCurto(a.dia) + ') às ' + a.hora + '.'),
    el('div', {},
      el('button', { class: 'btn btn-cor', type: 'button', onclick: () => { removeMeu(a.codigo); caixa.remove(); abrirAgenda({ servico: a.servico, pessoa: a.profissional }); } }, 'Marcar outro horário'),
      el('button', { class: 'btn btn-texto', type: 'button', onclick: () => caixa.remove() }, 'Fechar')));
  document.body.append(caixa);
  novos.forEach(x => { x.avisado = true; }); gravarMeus(lista);
}
function removeMeu(codigo) { gravarMeus(lerMeus().filter(t => t.codigo !== codigo)); atualizaMeusBotao(); }
function montaMeus() {
  const lista = $('#meus-lista'), itens = visiveis();
  $('#aviso-meus').textContent = itens.length ? '' : 'Nenhum horário marcado neste aparelho.';
  lista.replaceChildren(...itens.map(a => el('li', { class: a.status },
    el('p', {}, el('strong', {}, a.servico), ' com ' + a.profissional, el('br'), diaBonito(a.dia) + ' às ' + a.hora + ' · código ' + a.codigo),
    a.status === 'marcado'
      ? el('button', { class: 'btn btn-linha', type: 'button', onclick: async ev => {
          const b = ev.currentTarget; b.disabled = true; b.textContent = 'Cancelando…';
          try {
            const r = await rpc('flo_cancelar', { p_codigo: a.codigo, p_telefone: a.tel });
            if (r.ok) removeMeu(a.codigo); else await sincronizaMeus();
            montaMeus();
            $('#aviso-meus').textContent = r.ok ? 'Horário cancelado. Ele já voltou para a agenda.' : 'Esse horário não pode mais ser cancelado pelo site. Fale no WhatsApp.';
          } catch { b.disabled = false; b.textContent = 'Cancelar horário'; $('#aviso-meus').textContent = 'Sem conexão. Tente de novo.'; }
        } }, 'Cancelar horário')
      : el('div', { class: 'cancelado-salao' }, el('p', {}, 'Cancelado pelo salão.'),
          el('button', { class: 'btn btn-cor', type: 'button', onclick: () => { removeMeu(a.codigo); $('#meus').close(); abrirAgenda({ servico: a.servico, pessoa: a.profissional }); } }, 'Marcar outro horário'),
          el('button', { class: 'btn btn-texto', type: 'button', onclick: () => { removeMeu(a.codigo); montaMeus(); } }, 'Tirar da lista'))
  )));
}
$('[data-meus]').onclick = () => { montaMeus(); abrirModal($('#meus')); sincronizaMeus().then(() => { if ($('#meus').open) montaMeus(); }); };
sincronizaMeus();
document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizaMeus(); });
})();
