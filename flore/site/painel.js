(() => {
'use strict';
const C = window.SALAO;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const DEMO = new URLSearchParams(location.search).has('demo');
const SEMANA_LONGA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CHAVE = 'flo_sessao';

function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v; // via CSSOM: a política de segurança barra o atributo style
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f != null) e.append(f.nodeType ? f : document.createTextNode(f));
  return e;
}
const hojeRecife = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const agoraRecife = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 16);
const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const diaSemana = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
const telBonito = t => t ? '(' + t.slice(0, 2) + ') ' + t.slice(2, -4) + '-' + t.slice(-4) : '';

/* ---------- Sessão (Supabase Auth, sem bibliotecas) ---------- */
let sessao = JSON.parse(localStorage.getItem(CHAVE) || 'null');
async function auth(caminho, corpo, metodo = 'POST', token) {
  const r = await fetch(C.supabaseUrl + '/auth/v1/' + caminho, {
    method: metodo,
    headers: { apikey: C.supabaseChave, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(corpo)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error_description || j.msg || j.message || 'erro'), { status: r.status });
  return j;
}
function guarda(j) {
  sessao = { token: j.access_token, renova: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000 };
  localStorage.setItem(CHAVE, JSON.stringify(sessao));
}
async function token() {
  if (DEMO) return 'demo';
  if (!sessao) throw Object.assign(new Error('sem sessão'), { status: 401 });
  if (Date.now() > sessao.expira - 60e3) {
    // uma renovação por vez: duas ao mesmo tempo gastam o mesmo código e a sessão quebra
    if (!token.renovando) token.renovando = (async () => {
      try { guarda(await auth('token?grant_type=refresh_token', { refresh_token: sessao.renova })); }
      catch (e) {
        // sessão vencida ou recusada: volta para a tela de entrar em vez de ficar sem carregar
        if (e.status >= 400 && e.status < 500) { sair(); $('#l-aviso').textContent = 'Sua sessão expirou. Entre de novo.'; throw Object.assign(new Error('sessão expirada'), { status: 401 }); }
        throw e;
      } finally { token.renovando = null; }
    })();
    await token.renovando;
  }
  return sessao.token;
}
function sair() { sessao = null; localStorage.removeItem(CHAVE); mostra('login'); }

async function api(caminho, opcoes = {}) {
  if (DEMO) return demoApi(caminho, opcoes);
  const r = await fetch(C.supabaseUrl + '/rest/v1/' + caminho, {
    ...opcoes,
    headers: { apikey: C.supabaseChave, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json', Prefer: 'return=representation', ...(opcoes.headers || {}) }
  });
  if (r.status === 401) { sair(); throw new Error('sessão expirada'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(j && /caixa_fechado/.test(j.message || '') ? 'Esse atendimento já foi fechado no caixa e não pode ser alterado.' : j && /cedo_demais/.test(j.message || '') ? 'O botão Atendido só libera 20 minutos depois do horário marcado.' : (j && j.message) || 'erro'), { status: r.status, codigo: j && j.code });
  return j;
}
// filtro de dia das consultas (eq, gte, lte, in) para o modo de teste
function casaDia(caminho, d) {
  const eq = /dia=eq\.([\d-]+)/.exec(caminho), ge = /dia=gte\.([\d-]+)/.exec(caminho), le = /dia=lte\.([\d-]+)/.exec(caminho), em = /dia=in\.\(([^)]*)\)/.exec(caminho);
  return (!eq || d === eq[1]) && (!ge || d >= ge[1]) && (!le || d <= le[1]) && (!em || em[1].split(',').includes(d));
}
function demoApi(caminho, op) {
  if (caminho.startsWith('flo_bloqueados')) {
    const bs = JSON.parse(localStorage.getItem('flo_demo_bloq') || '[]');
    const salvaB = () => localStorage.setItem('flo_demo_bloq', JSON.stringify(bs));
    if (!op.method) return Promise.resolve(bs);
    if (op.method === 'POST') { const b = JSON.parse(op.body); if (!bs.some(x => x.telefone === b.telefone)) bs.push(b); salvaB(); return Promise.resolve([b]); }
    if (op.method === 'DELETE') { const t = /telefone=eq\.(\d+)/.exec(caminho)[1]; const i = bs.findIndex(x => x.telefone === t); if (i >= 0) bs.splice(i, 1); salvaB(); return Promise.resolve([]); }
  }
  if (caminho.startsWith('flo_folgas')) {
    const fs = JSON.parse(localStorage.getItem('flo_demo_folgas') || '[]');
    const salvaF = () => localStorage.setItem('flo_demo_folgas', JSON.stringify(fs));
    if (!op.method) {
      return Promise.resolve(fs.filter(f => casaDia(caminho, f.dia)).sort((x, y) => (x.dia + (x.hora_ini || '')).localeCompare(y.dia + (y.hora_ini || ''))));
    }
    if (op.method === 'POST') {
      const novas = [].concat(JSON.parse(op.body));
      for (const b of novas) if (fs.some(f => f.dia === b.dia && (f.profissional || '') === (b.profissional || '') && (f.hora_ini || '') === (b.hora_ini || '') && (f.hora_fim || '') === (b.hora_fim || ''))) return Promise.reject(Object.assign(new Error('dup'), { codigo: '23505' }));
      novas.forEach(b => { b.id = Math.random().toString(16).slice(2, 10); fs.push(b); }); salvaF(); return Promise.resolve(novas);
    }
    if (op.method === 'DELETE') { const id = /id=eq\.(\w+)/.exec(caminho)[1]; const i = fs.findIndex(f => f.id === id); if (i >= 0) fs.splice(i, 1); salvaF(); return Promise.resolve([]); }
  }
  const db = JSON.parse(localStorage.getItem('flo_demo') || '[]');
  const salva = () => localStorage.setItem('flo_demo', JSON.stringify(db));
  if (!op.method) { return Promise.resolve(db.filter(a => casaDia(caminho, a.dia) && a.status !== 'cancelado').map(a => ({ nome: 'Cliente', servico: 'Corte', ...a, id: a.id || a.codigo }))); }
  if (op.method === 'POST') { const b = JSON.parse(op.body); if (db.some(a => a.dia === b.dia && a.profissional === b.profissional && a.status !== 'cancelado' && num(a.hora) < num(b.hora) + horasDe(b) && num(a.hora) + horasDe(a) > num(b.hora))) return Promise.reject(Object.assign(new Error('dup'), { codigo: '23505' })); b.id = b.codigo = Math.random().toString(16).slice(2, 8).toUpperCase(); db.push(b); salva(); return Promise.resolve([b]); }
  if (op.method === 'PATCH') { const id = /id=eq\.(\w+)/.exec(caminho)[1]; const a = db.find(x => (x.id || x.codigo) === id); Object.assign(a, JSON.parse(op.body)); salva(); return Promise.resolve([a]); }
}

/* ---------- Telas ---------- */
function mostra(qual) {
  $('#login').hidden = qual !== 'login';
  $('#agenda').hidden = qual !== 'agenda';
  $('#conta').hidden = qual !== 'agenda' || DEMO;
  if (qual === 'login') setTimeout(() => $('#l-email').focus(), 50);
}
$('#login').addEventListener('submit', async e => {
  e.preventDefault();
  const aviso = $('#l-aviso'); aviso.textContent = 'Entrando…';
  try {
    // usuário sem @ (ex.: admin) vira o e-mail interno do painel
    const usuario = $('#l-email').value.trim().toLowerCase();
    guarda(await auth('token?grant_type=password', { email: usuario.includes('@') ? usuario : usuario + '@painel.local', password: $('#l-senha').value }));
    $('#l-senha').value = ''; aviso.textContent = '';
    const adm = await api('flo_admins?select=user_id');
    if (!adm.length) { aviso.textContent = 'Esse login ainda não tem acesso à agenda. Peça para liberar.'; sessao = null; localStorage.removeItem(CHAVE); return; }
    mostra('agenda'); iniciar();
  } catch (err) {
    aviso.textContent = err.status === 400 ? 'Usuário ou senha incorretos.' : 'Sem conexão. Tente de novo.';
  }
});
$('#btn-sair').onclick = async () => { try { await auth('logout', {}, 'POST', await token()); } catch {} sair(); };
$('#btn-senha').onclick = () => abreModal('Trocar senha', [
  el('label', { for: 'nova' }, 'Nova senha (mínimo 10 caracteres)'), el('input', { id: 'nova', type: 'password', autocomplete: 'new-password', minlength: 10 })
], [
  ['Salvar', 'p-ouro', async () => {
    const s = $('#nova').value; if (s.length < 10) throw new Error('A senha precisa de pelo menos 10 caracteres.');
    await auth('user', { password: s }, 'PUT', await token()); return 'Senha trocada.';
  }],
  ['Fechar', 'p-linha', null]
]);

/* ---------- Dados (com memória curta por dia e por mês) ---------- */
const CAMPOS = 'id,codigo,dia,hora,profissional,servico,duracao_min,nome,telefone,status,origem,valor,pagamento,desconto';
const CAMPOS_F = 'id,dia,profissional,hora_ini,hora_fim,motivo';
const arrumaFolga = f => ({ ...f, hora_ini: f.hora_ini && f.hora_ini.slice(0, 5), hora_fim: f.hora_fim && f.hora_fim.slice(0, 5) });
const arrumaItem = a => ({ ...a, hora: a.hora.slice(0, 5) });
const memoria = new Map();
function esquece() { memoria.clear(); }
async function busca(de, ate) {
  const chave = de + '|' + ate;
  if (!memoria.has(chave)) memoria.set(chave, (async () => {
    const filtro = de === ate ? 'dia=eq.' + de : 'dia=gte.' + de + '&dia=lte.' + ate;
    const [itens, folgas] = await Promise.all([
      api('flo_agendamentos?select=' + CAMPOS + '&' + filtro + '&status=neq.cancelado&order=dia,hora'),
      api('flo_folgas?select=' + CAMPOS_F + '&' + filtro + '&order=dia,hora_ini')
    ]);
    return { itens: itens.map(arrumaItem), folgas: folgas.map(arrumaFolga) };
  })().catch(e => { memoria.delete(chave); throw e; }));
  return memoria.get(chave);
}
// caixa: só atendidos, em páginas de 1000 (o banco devolve no máximo 1000 por vez)
async function buscaCaixa(de, ate) {
  const chave = 'caixa|' + de + '|' + ate;
  if (!memoria.has(chave)) memoria.set(chave, (async () => {
    const filtro = de === ate ? 'dia=eq.' + de : 'dia=gte.' + de + '&dia=lte.' + ate;
    const itens = [];
    for (let pagina = 0; ; pagina++) {
      const parte = await api('flo_agendamentos?select=' + CAMPOS + '&' + filtro + '&status=eq.atendido&order=dia,hora,id&limit=1000&offset=' + pagina * 1000);
      itens.push(...parte);
      if (DEMO || parte.length < 1000) break;
    }
    return { itens: itens.map(arrumaItem), folgas: [] };
  })().catch(e => { memoria.delete(chave); throw e; }));
  return memoria.get(chave);
}
// quantas horas o atendimento ocupa e se ele cobre uma hora da agenda
const horasDe = a => Math.max(1, Math.round((a.duracao_min || 60) / 60));
const num = h => Number(h.slice(0, 2));
const cobre = (a, h) => num(a.hora) <= num(h) && num(h) < num(a.hora) + horasDe(a);
const fimDe = a => String(num(a.hora) + horasDe(a)).padStart(2, '0') + ':00';
const fechado = d => !C.expediente[diaSemana(d)];
const servicosDe = prof => C.servicos.filter(s => (fotoDe(prof).servicos || []).includes(s.nome));
const doDia = (d, dados) => ({ itens: dados.itens.filter(a => a.dia === d), folgas: dados.folgas.filter(f => f.dia === d) });
const fimDoMes = ym => { const [y, m] = ym.split('-').map(Number); return ym + '-' + String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0'); };
const somaMes = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
// quinzena: 'AAAA-MM-1' (dias 1 a 15) ou 'AAAA-MM-2' (16 ao fim do mês)
const quinzenaDe = d => d.slice(0, 7) + '-' + (Number(d.slice(8)) <= 15 ? '1' : '2');
const limitesQuinzena = q => { const ym = q.slice(0, 7); return q.endsWith('1') ? [ym + '-01', ym + '-15'] : [ym + '-16', fimDoMes(ym)]; };
const somaQuinzena = (q, n) => { const k = Number(q.slice(8)) - 1 + n, m = Math.floor(k / 2); return somaMes(q.slice(0, 7), m) + '-' + (k - m * 2 + 1); };
const nomeQuinzena = q => (q.endsWith('1') ? '1ª' : '2ª') + ' quinzena · ' + nomeMes(q.slice(0, 7));
const nomeMes = ym => MESES_LONGOS[Number(ym.slice(5)) - 1] + ' ' + ym.slice(0, 4);
const grade = d => { const e = C.expediente[diaSemana(d)]; if (!e) return []; const out = []; for (let h = e[0]; h < e[1]; h++) out.push(String(h).padStart(2, '0') + ':00'); return out; };
const textoPeriodo = f => f.hora_ini ? 'das ' + f.hora_ini + ' às ' + f.hora_fim : 'o dia todo';
const folgaEm = (folgas, h, prof) => folgas.find(f => (!f.profissional || f.profissional === prof) && (!f.hora_ini || (h >= f.hora_ini && h < f.hora_fim)));
const folgaDiaTodo = (folgas, prof) => folgas.find(f => (!f.profissional || f.profissional === prof) && !f.hora_ini);
function diaCurto(iso) { const [, m, d] = iso.split('-'); return SEMANA_LONGA[diaSemana(iso)].slice(0, 3) + ' ' + d + '/' + m; }
function nomeDia(d) {
  const [, m, dd] = d.split('-'), hoje = hojeRecife();
  const n = d === hoje ? 'Hoje' : d === somaDias(hoje, 1) ? 'Amanhã' : d === somaDias(hoje, -1) ? 'Ontem' : SEMANA_LONGA[diaSemana(d)];
  return n + ', ' + Number(dd) + ' ' + MESES[Number(m) - 1];
}
const clientes = itens => itens.filter(a => a.status !== 'bloqueio');
const fotoDe = nome => (C.equipe.find(p => p.nome === nome) || {});

/* ---------- Tela inicial: os barbeiros em foto ---------- */
async function iniciar() { await carregaBloqueados(); await desenhaInicio(); if (folha.aberta) desenhaFolha(); }
async function desenhaInicio() {
  const hoje = hojeRecife();
  $('#inicio-dia').textContent = nomeDia(hoje);
  let dados;
  try { dados = doDia(hoje, await busca(hoje, hoje)); $('#resumo').textContent = ''; }
  catch { $('#resumo').textContent = 'Não consegui carregar a agenda. Toque em Atualizar.'; dados = { itens: [], folgas: [] }; }
  const agora = agoraRecife().slice(11);
  $('#barbeiros').replaceChildren(...C.equipe.map((p, i) => {
    const meus = clientes(dados.itens.filter(a => a.profissional === p.nome));
    const proximo = meus.find(a => a.status === 'marcado' && a.hora >= agora.slice(0, 2) + ':00');
    const fora = folgaDiaTodo(dados.folgas, p.nome);
    return el('button', { type: 'button', class: 'p-barbeiro', style: '--i:' + i, onclick: () => abreFolha({ modo: 'pessoa', prof: p.nome, vista: 'dia', dia: hoje }) },
            el('img', { src: '/' + (p.recorte || p.foto), alt: '', loading: 'lazy' }),
      el('span', { class: 'p-barbeiro-info' },
        el('strong', {}, p.nome),
        el('small', {}, fechado(hoje) ? 'Salão fechado hoje' : fora ? 'Indisponível hoje' : meus.length ? meus.length + (meus.length === 1 ? ' cliente hoje' : ' clientes hoje') : 'Nenhuma cliente hoje'),
        proximo ? el('small', { class: 'p-prox' }, 'Próximo: ' + proximo.hora + ' · ' + proximo.nome.split(' ')[0]) : null));
  }));
}

/* ---------- Folha que sobe com a agenda ---------- */
const folha = { pedido: 0, aberta: false, modo: 'pessoa', prof: null, vista: 'dia', dia: hojeRecife(), mes: hojeRecife().slice(0, 7), quinzena: quinzenaDe(hojeRecife()), ano: hojeRecife().slice(0, 4) };
function abreFolha(estado) {
  Object.assign(folha, estado, { aberta: true });
  if (estado.dia) { folha.mes = estado.dia.slice(0, 7); folha.quinzena = quinzenaDe(estado.dia); folha.ano = estado.dia.slice(0, 4); }
  const f = $('#folha');
  f.hidden = false; document.body.classList.add('folha-aberta');
  requestAnimationFrame(() => f.classList.add('aberta'));
  desenhaFolha();
  history.pushState({ folha: true }, '');
}
function fechaFolha(viaHistorico) {
  if (!folha.aberta) return;
  folha.aberta = false;
  const f = $('#folha'); f.classList.remove('aberta'); f.style.transform = '';
  document.body.classList.remove('folha-aberta');
  setTimeout(() => { if (!folha.aberta) f.hidden = true; }, 380);
  if (!viaHistorico && history.state && history.state.folha) history.back();
  desenhaInicio();
}
addEventListener('popstate', () => { if (folha.aberta) fechaFolha(true); });

async function desenhaFolha(direcao = 0) {
  const todos = folha.modo === 'todos', ehCaixa = folha.modo === 'caixa';
  const p = fotoDe(folha.prof);
  $('#folha-foto').hidden = todos || ehCaixa;
  if (!todos && !ehCaixa) { $('#folha-foto').src = '/' + (p.recorte || p.foto); }
  $('#folha-nome').textContent = ehCaixa ? 'Caixa' : todos ? 'Toda a equipe' : folha.prof;
  $('#folha').classList.toggle('modo-caixa', ehCaixa);
  if (!ehCaixa && folha.vista !== 'dia' && folha.vista !== 'mes') folha.vista = 'mes';
  $$('#folha-vistas button').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.vista === folha.vista)); if (b.hasAttribute('data-so-caixa')) b.hidden = !ehCaixa; });
  $('#folha-titulo').textContent = folha.vista === 'dia' ? nomeDia(folha.dia) : folha.vista === 'quinzena' ? nomeQuinzena(folha.quinzena) : folha.vista === 'ano' ? 'Ano de ' + folha.ano : nomeMes(folha.mes);
  const corpo = $('#folha-corpo');
  const n = ++folha.pedido;
  let conteudo;
  try {
    if (ehCaixa) {
      const [de, ate, quando] = folha.vista === 'dia' ? [folha.dia, folha.dia, 'no dia']
        : folha.vista === 'quinzena' ? [...limitesQuinzena(folha.quinzena), 'na quinzena']
        : folha.vista === 'ano' ? [folha.ano + '-01-01', folha.ano + '-12-31', 'no ano']
        : [folha.mes + '-01', fimDoMes(folha.mes), 'no mês'];
      conteudo = caixa(await buscaCaixa(de, ate), quando);
    } else if (folha.vista === 'dia') {
      const dados = doDia(folha.dia, await busca(folha.dia, folha.dia));
      conteudo = todos ? diaTodos(folha.dia, dados) : diaBarbeiro(folha.dia, folha.prof, dados);
    } else {
      const dados = await busca(folha.mes + '-01', fimDoMes(folha.mes));
      conteudo = mes(folha.mes, dados, todos ? null : folha.prof);
    }
  } catch { conteudo = el('p', { class: 'p-nota' }, 'Não consegui carregar. Toque em Atualizar.'); }
  if (n !== folha.pedido) return;
  const pagina = el('div', { class: 'p-pagina' + (direcao ? ' entra-' + (direcao > 0 ? 'dir' : 'esq') : '') }, conteudo);
  corpo.replaceChildren(pagina);
}
function anda(n) {
  if (folha.vista === 'dia') folha.dia = somaDias(folha.dia, n);
  else if (folha.vista === 'quinzena') folha.quinzena = somaQuinzena(folha.quinzena, n);
  else if (folha.vista === 'ano') folha.ano = String(Number(folha.ano) + n);
  else folha.mes = somaMes(folha.mes, n);
  desenhaFolha(n);
}

// Agenda do dia de um profissional: uma linha por horário
function diaBarbeiro(d, prof, dados) {
  const meus = dados.itens.filter(a => a.profissional === prof);
  const horas = [...new Set([...grade(d), ...meus.map(a => a.hora)])].sort();
  const agora = agoraRecife();
  const qtd = clientes(meus).length;
  const avisos = dados.folgas.filter(f => !f.profissional || f.profissional === prof)
    .map(f => 'Indisponível ' + textoPeriodo(f) + (f.motivo ? ' (' + f.motivo + ')' : '') + '.');
  if (!horas.length) return el('p', { class: 'p-vazio' }, 'O salão não abre neste dia.');
  return el('div', {},
    el('p', { class: 'p-resumo' }, (qtd ? qtd + (qtd === 1 ? ' cliente.' : ' clientes.') : 'Nenhuma cliente marcada.') + (avisos.length ? ' ' + avisos.join(' ') : '')),
    (() => { const pagos = meus.filter(x => x.status === 'atendido'); return pagos.length ? el('p', { class: 'p-caixa-linha' }, 'Caixa: ', el('strong', {}, reais(soma(pagos))), ' em ' + pagos.length + (pagos.length === 1 ? ' atendimento' : ' atendimentos')) : null; })(),
    el('ol', { class: 'p-lista' }, ...horas.map(h => {
      const a = meus.find(x => cobre(x, h)), f = folgaEm(dados.folgas, h, prof);
      const passado = d + 'T' + h < agora;
      return el('li', { class: passado ? 'passado' : '' }, el('span', { class: 'p-lista-hora' }, h), celula(d, h, prof, a, f));
    })));
}
function celula(d, h, prof, a, f) {
  if (a && a.hora !== h) return el('button', { type: 'button', class: 'p-item continua ' + a.status, onclick: () => detalhe(a) }, el('small', {}, a.nome.split(' ')[0] + ' até ' + fimDe(a)));
  if (a) return el('button', { type: 'button', class: 'p-item ' + a.status, onclick: () => detalhe(a) },
    a.status === 'bloqueio' ? el('strong', {}, 'Bloqueado') : el('strong', {}, a.nome),
    a.status === 'bloqueio' ? el('small', {}, a.nome !== 'Bloqueado' ? a.nome : '') : el('small', {}, a.servico + (horasDe(a) > 1 ? ' até ' + fimDe(a) : '') + (a.status === 'atendido' ? ' · ' + (a.valor != null ? reais(a.valor) + ' ' + (PAGAMENTOS_CURTO[a.pagamento] || '') : 'atendido') : a.status === 'faltou' ? ' · faltou' : '')));
  if (f) return el('button', { type: 'button', class: 'p-item indisponivel', onclick: () => detalheFolga(f) }, el('strong', {}, 'Indisponível'), el('small', {}, f.motivo || textoPeriodo(f)));
  return el('button', { type: 'button', class: 'p-item livre', 'aria-label': 'Livre ' + h + ' ' + prof, onclick: () => novo(h, prof, d) }, 'livre');
}
// Dia de todos: tabela com uma coluna por profissional
function diaTodos(d, dados) {
  const horas = [...new Set([...grade(d), ...dados.itens.map(a => a.hora)])].sort();
  if (!horas.length) return el('p', { class: 'p-vazio' }, 'O salão não abre neste dia.');
  const agora = agoraRecife();
  const qtd = clientes(dados.itens).length;
  const partes = [el('div', { class: 'p-cab' }, '')];
  C.equipe.forEach(p => partes.push(el('div', { class: 'p-cab' }, el('img', { src: '/' + p.foto, alt: '' }), p.nome)));
  for (const h of horas) {
    partes.push(el('div', { class: 'p-hora' }, h));
    for (const p of C.equipe) {
      const a = dados.itens.find(x => x.profissional === p.nome && cobre(x, h)), f = folgaEm(dados.folgas, h, p.nome);
      partes.push(el('div', { class: 'p-cel' + (d + 'T' + h < agora ? ' passado' : '') }, celula(d, h, p.nome, a, f)));
    }
  }
  const g = el('div', { class: 'p-grade' }, ...partes); g.style.setProperty('--cols', C.equipe.length);
  return el('div', {}, el('p', { class: 'p-resumo' }, qtd + (qtd === 1 ? ' cliente neste dia.' : ' clientes neste dia.')), g);
}
// Mês: calendário; com prof mostra só ele, sem prof mostra todos
function mes(ym, dados, prof) {
  const primeiro = ym + '-01', hoje = hojeRecife();
  const total = Number(fimDoMes(ym).slice(8));
  const cab = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(s => el('div', { class: 'p-cal-cab' }, s));
  const vazios = Array.from({ length: diaSemana(primeiro) }, () => el('div', { class: 'p-cal-vazio' }));
  const dias = Array.from({ length: total }, (_, i) => {
    const d = ym + '-' + String(i + 1).padStart(2, '0');
    const dd = doDia(d, dados);
    const fecha = fechado(d);
    let info;
    if (prof) {
      const qtd = clientes(dd.itens.filter(a => a.profissional === prof)).length;
      const fdt = folgaDiaTodo(dd.folgas, prof), parcial = !fdt && dd.folgas.some(f => !f.profissional || f.profissional === prof);
      info = [fdt ? el('small', { class: 'p-cal-folga' }, 'folga') : qtd ? el('b', {}, qtd) : null, parcial ? el('i', { class: 'p-cal-ponto', title: 'Indisponível parte do dia' }) : null];
    } else {
      info = [el('span', { class: 'p-cal-todos' }, ...C.equipe.map(p => {
        const qtd = clientes(dd.itens.filter(a => a.profissional === p.nome)).length;
        const fdt = folgaDiaTodo(dd.folgas, p.nome);
        return fecha ? null : el('span', { class: fdt ? 'fora' : qtd ? 'com' : '', title: p.nome + ': ' + (fdt ? 'folga' : qtd + ' clientes') }, (p.sigla || p.nome[0]) + (fdt ? '' : qtd ? ' ' + qtd : ''));
      }))];
    }
    return el('button', { type: 'button', class: 'p-cal-dia' + (d === hoje ? ' hoje' : '') + (fecha ? ' fechado' : '') + (d < hoje ? ' passou' : ''), disabled: fecha,
      'aria-label': diaCurto(d), onclick: () => { folha.dia = d; folha.vista = 'dia'; desenhaFolha(); } },
      el('span', { class: 'p-cal-num' }, i + 1), ...info);
  });
  const soma = prof ? clientes(dados.itens.filter(a => a.profissional === prof)).length : clientes(dados.itens).length;
  return el('div', {}, el('p', { class: 'p-resumo' }, soma + (soma === 1 ? ' cliente no mês.' : ' clientes no mês.') + ' Toque num dia para abrir.'),
    el('div', { class: 'p-cal' + (prof ? '' : ' p-cal-geral') }, ...cab, ...vazios, ...dias));
}

// Arrastar: para o lado troca o dia (ou o mês); puxar a alça para baixo fecha
(() => {
  const corpo = $('#folha-corpo');
  let x0, y0, ativo = false, lado = null;
  corpo.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; ativo = true; lado = null; x0 = e.clientX; y0 = e.clientY; });
  corpo.addEventListener('pointermove', e => {
    if (!ativo) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (lado === null) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; lado = Math.abs(dx) > Math.abs(dy) * 1.3; if (!lado) { ativo = false; return; } }
    const pg = corpo.firstChild; if (pg) { pg.style.transition = 'none'; pg.style.transform = 'translateX(' + dx + 'px)'; pg.style.opacity = String(1 - Math.min(Math.abs(dx) / 500, .5)); }
  });
  const solta = e => {
    if (!ativo) return; ativo = false;
    const dx = e.clientX - x0, pg = corpo.firstChild;
    if (lado && Math.abs(dx) > 70) { anda(dx < 0 ? 1 : -1); return; }
    if (pg) { pg.style.transition = ''; pg.style.transform = ''; pg.style.opacity = ''; }
  };
  corpo.addEventListener('pointerup', solta);
  corpo.addEventListener('pointercancel', solta);
  // alça
  const alca = $('#folha-alca'), f = $('#folha');
  let ya = null;
  alca.addEventListener('pointerdown', e => { ya = e.clientY; alca.setPointerCapture(e.pointerId); f.style.transition = 'none'; });
  alca.addEventListener('pointermove', e => { if (ya === null) return; const dy = Math.max(0, e.clientY - ya); f.style.transform = 'translateY(' + dy + 'px)'; });
  const soltaAlca = e => { if (ya === null) return; const dy = e.clientY - ya; ya = null; f.style.transition = ''; if (dy > 110 || Math.abs(dy) < 4) fechaFolha(); else f.style.transform = ''; };
  alca.addEventListener('pointerup', soltaAlca);
  alca.addEventListener('pointercancel', soltaAlca);
})();
$('#folha-fechar').onclick = () => fechaFolha();
$('#folha-ant').onclick = () => anda(-1);
$('#folha-prox').onclick = () => anda(1);
$('#folha-hoje').onclick = () => { folha.dia = hojeRecife(); folha.mes = folha.dia.slice(0, 7); folha.quinzena = quinzenaDe(folha.dia); folha.ano = folha.dia.slice(0, 4); desenhaFolha(); };
$$('#folha-vistas button').forEach(b => b.onclick = () => { folha.vista = b.dataset.vista; folha.mes = folha.dia.slice(0, 7); folha.quinzena = quinzenaDe(folha.dia); folha.ano = folha.dia.slice(0, 4); desenhaFolha(); });
document.addEventListener('keydown', e => {
  if (!folha.aberta || $('#modal').open) return;
  if (e.key === 'Escape') fechaFolha();
  if (e.key === 'ArrowRight') anda(1);
  if (e.key === 'ArrowLeft') anda(-1);
});
$('#btn-todos').onclick = () => abreFolha({ modo: 'todos', prof: null, vista: 'mes', dia: hojeRecife() });

/* ---------- Caixa ---------- */
const PAGAMENTOS = { pix: 'Pix', debito: 'Cartão de débito', credito: 'Cartão de crédito', dinheiro: 'Dinheiro', cheque: 'Cheque' };
const PAGAMENTOS_CURTO = { pix: 'Pix', debito: 'Débito', credito: 'Crédito', dinheiro: 'Dinheiro', cheque: 'Cheque' };
// Atendido libera 20 minutos depois do horário marcado (hora de Recife, igual ao banco)
const LIBERA_MIN = 20;
const liberaAtendido = a => { const d = new Date(a.dia + 'T' + a.hora + ':00Z'); d.setUTCMinutes(d.getUTCMinutes() + LIBERA_MIN); return d.toISOString().slice(0, 16); };
const textoLibera = a => { const l = liberaAtendido(a); return (l.slice(0, 10) === hojeRecife() ? 'hoje' : diaCurto(l.slice(0, 10))) + ' às ' + l.slice(11); };
// atendimento já fechado no caixa fica travado (o banco também recusa alteração)
const fechadoNoCaixa = a => a.status === 'atendido' && a.valor != null && !C.caixaEditavel;
const reais = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const soma = lista => lista.reduce((t, x) => t + Number(x.valor || 0), 0);
const precoDe = servico => { const s = C.servicos.find(x => x.nome === servico); return s && s.preco != null ? s.preco : null; };
// "35", "35,50", "R$ 35,50" -> 35.5
const lerValor = t => { const s = String(t).replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return s ? Number(s) : NaN; };
function fecharAtendimento(a) {
  let forma = a.pagamento || '';
  const preco = precoDe(a.servico);
  let desconto = Number(a.desconto || 0);
  const fixo = preco != null;
  const final = () => Math.max(0, preco - desconto);
  const mostraValor = el('strong', { class: 'p-valor-fixo' }, fixo ? reais(final()) : '');
  const conta = el('small', { class: 'p-valor-conta' });
  const atualizaConta = () => {
    if (!fixo) return;
    mostraValor.textContent = reais(final());
    conta.textContent = desconto ? a.servico + ' ' + reais(preco) + ' − desconto ' + reais(desconto) : a.servico + ' · preço da tabela';
  };
  const chips = el('div', { class: 'p-descontos', hidden: !desconto },
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => el('button', { type: 'button', class: 'p-desc', 'aria-pressed': String(desconto === n),
      onclick: ev => { desconto = n; $$('.p-desc').forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); atualizaConta(); } }, n ? '− R$ ' + n : 'Sem')));
  const abreDesc = el('button', { type: 'button', class: 'p-link p-desc-abre', hidden: !!desconto, onclick: ev => { ev.currentTarget.hidden = true; chips.hidden = false; } }, '+ Adicionar desconto');
  atualizaConta();
  const botoes = Object.entries(PAGAMENTOS).map(([k, rot]) => el('button', { type: 'button', class: 'p-pag', 'data-forma': k, 'aria-pressed': String(forma === k),
    onclick: ev => { forma = k; $$('.p-pag').forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); } }, el('span', { class: 'p-pag-ico p-pag-' + k, 'aria-hidden': 'true' }), rot));
  abreModal('Fechar atendimento', [
    el('p', { class: 'p-nota' }, a.nome + ' · ' + a.servico + ' com ' + a.profissional + ' · ' + diaCurto(a.dia) + ' às ' + a.hora),
    ...(fixo
      ? [el('p', { class: 'p-rotulo-campo' }, 'Valor'), el('div', { class: 'p-valor' }, mostraValor), conta, abreDesc, chips]
      : [el('label', { for: 'c-valor' }, 'Valor fechado com a cliente' + ((C.servicos.find(s => s.nome === a.servico) || {}).aPartir ? ' (a partir de ' + reais(C.servicos.find(s => s.nome === a.servico).aPartir) + ')' : '')),
         el('div', { class: 'p-valor' }, el('span', {}, 'R$'), el('input', { id: 'c-valor', inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00', value: a.valor != null ? String(a.valor).replace('.', ',') : '' }))]),
    el('p', { class: 'p-rotulo-campo' }, 'Forma de pagamento'),
    el('div', { class: 'p-pags' }, ...botoes),
    C.caixaEditavel ? null : el('p', { class: 'p-trava' }, 'Confira antes de confirmar: depois o valor e a forma de pagamento ficam travados.')
  ].filter(Boolean), [
    ['Confirmar', 'p-ouro', async () => {
      let v = fixo ? final() : lerValor($('#c-valor').value);
      if (!(v >= 0) || v > 100000) throw new Error('Escreva o valor, por exemplo 180 ou 180,50.');
      if (!forma) throw new Error('Escolha a forma de pagamento.');
      await muda(a, { status: 'atendido', valor: Math.round(v * 100) / 100, desconto: fixo ? desconto : 0, pagamento: forma });
    }],
    ['Fechar', 'p-linha', null]
  ]);
}
function caixa(dados, quando) {
  // aba: todas ou uma profissional; filtro: forma de pagamento
  const prof = folha.caixaProf || null, forma = folha.caixaPag || null;
  const muda = (campo, v) => { folha[campo] = v; desenhaFolha(); };
  const todosPagos = dados.itens.filter(x => x.status === 'atendido');
  const pagos = prof ? todosPagos.filter(x => x.profissional === prof) : todosPagos;
  const semValor = pagos.filter(x => x.valor == null);
  const comValor = pagos.filter(x => x.valor != null);
  const total = soma(comValor);
  const abas = el('div', { class: 'p-caixa-abas', role: 'tablist' },
    el('button', { type: 'button', role: 'tab', class: 'p-caixa-aba', 'aria-selected': String(!prof), onclick: () => muda('caixaProf', null) }, el('span', { class: 'p-caixa-aba-todos', 'aria-hidden': 'true' }, 'R$'), 'Todas'),
    ...C.equipe.map(p => el('button', { type: 'button', role: 'tab', class: 'p-caixa-aba', 'aria-selected': String(prof === p.nome), onclick: () => muda('caixaProf', p.nome) },
      el('img', { src: '/' + (p.recorte || p.foto), alt: '' }), p.nome)));
  const porForma = Object.keys(PAGAMENTOS).map(k => { const l = comValor.filter(x => x.pagamento === k); return el('button', { type: 'button', class: 'p-caixa-forma' + (l.length ? '' : ' vazio') + (forma === k ? ' ativa' : ''), 'aria-pressed': String(forma === k), onclick: () => muda('caixaPag', forma === k ? null : k) },
    el('span', { class: 'p-pag-ico p-pag-' + k, 'aria-hidden': 'true' }), el('small', {}, PAGAMENTOS_CURTO[k]), el('strong', {}, reais(soma(l))), el('small', {}, l.length + (l.length === 1 ? ' pagamento' : ' pagamentos'))); });
  const porBarbeiro = prof ? null : C.equipe.map(p => { const l = comValor.filter(x => x.profissional === p.nome); return el('button', { type: 'button', class: 'p-caixa-barb', onclick: () => muda('caixaProf', p.nome) },
    el('img', { src: '/' + (p.recorte || p.foto), alt: '' }), el('span', {}, el('strong', {}, p.nome), el('small', {}, l.length + (l.length === 1 ? ' atendimento' : ' atendimentos'))), el('b', {}, reais(soma(l)))); });
  const filtro = el('div', { class: 'p-caixa-filtro', role: 'group', 'aria-label': 'Filtrar por forma de pagamento' },
    ...[[null, 'Tudo'], ['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['debito', 'Débito'], ['credito', 'Crédito'], ['cheque', 'Cheque']].map(([k, rot]) =>
      el('button', { type: 'button', class: 'p-desc', 'aria-pressed': String(forma === k), onclick: () => muda('caixaPag', k) }, rot)));
  const daLista = forma ? comValor.filter(x => x.pagamento === forma) : pagos;
  const lista = [...daLista].sort((x, y) => (y.dia + y.hora).localeCompare(x.dia + x.hora)).map(x => el('li', {},
    el(fechadoNoCaixa(x) ? 'div' : 'button', fechadoNoCaixa(x) ? { class: 'p-caixa-item travado' } : { type: 'button', class: 'p-caixa-item', onclick: () => fecharAtendimento(x) },
      el('span', { class: 'p-lista-hora' }, (quando !== 'no dia' ? x.dia.slice(8) + '/' + x.dia.slice(5, 7) + ' ' : '') + x.hora),
      el('span', { class: 'p-caixa-quem' }, el('strong', {}, x.nome), el('small', {}, x.servico + (prof ? '' : ' · ' + x.profissional))),
      el('span', { class: 'p-caixa-val' }, el('strong', {}, x.valor != null ? reais(x.valor) : '—'), el('small', {}, x.valor != null ? (PAGAMENTOS_CURTO[x.pagamento] || '') + (Number(x.desconto) > 0 ? ' · −' + reais(x.desconto) : '') : 'sem valor')))));
  const quem = prof ? prof : 'o salão';
  return el('div', { class: 'p-caixa' },
    abas,
    el('div', { class: 'p-caixa-total' }, el('small', {}, (prof ? prof + ' fez ' : 'Entrou ') + quando), el('strong', {}, reais(total)),
      el('small', {}, comValor.length + (comValor.length === 1 ? ' atendimento pago' : ' atendimentos pagos') + (comValor.length ? ' · média ' + reais(total / comValor.length) : '')),
      (() => { const d = comValor.reduce((t, x) => t + Number(x.desconto || 0), 0); const n = comValor.filter(x => Number(x.desconto) > 0).length; return d ? el('small', { class: 'p-caixa-desc' }, 'Descontos dados: ' + reais(d) + ' em ' + n + (n === 1 ? ' cliente' : ' clientes')) : null; })()),
    semValor.length ? el('p', { class: 'p-aviso-caixa' }, semValor.length + (semValor.length === 1 ? ' atendimento está' : ' atendimentos estão') + ' sem valor. Toque nele na lista para completar.') : null,
    el('div', { class: 'p-caixa-formas' }, ...porForma),
    porBarbeiro ? el('h3', { class: 'p-caixa-tit' }, 'Por profissional') : null,
    porBarbeiro ? el('div', { class: 'p-caixa-barbs' }, ...porBarbeiro) : null,
    el('h3', { class: 'p-caixa-tit' }, prof ? 'Clientes de ' + prof : 'Atendimentos'),
    filtro,
    forma ? el('p', { class: 'p-caixa-linha' }, PAGAMENTOS[forma] + ': ', el('strong', {}, reais(soma(daLista))), ' em ' + daLista.length + (daLista.length === 1 ? ' cliente' : ' clientes')) : null,
    daLista.length ? el('ol', { class: 'p-caixa-lista' }, ...lista)
      : el('p', { class: 'p-vazio' }, forma ? 'Nenhum pagamento em ' + PAGAMENTOS[forma] + ' ' + quando + '.' : 'Nenhum atendimento fechado por ' + quem + ' ' + quando + '. Quando a profissional tocar em Atendido, o valor aparece aqui.'));
}
$('#btn-caixa').onclick = () => abreFolha({ modo: 'caixa', prof: null, vista: 'dia', dia: hojeRecife(), caixaProf: null, caixaPag: null });

/* ---------- Ações num horário ---------- */
let bloqueados = new Map();
async function carregaBloqueados() { try { bloqueados = new Map((await api('flo_bloqueados?select=telefone,motivo')).map(b => [b.telefone, b.motivo || ''])); } catch {} }
async function atualiza() { esquece(); await carregaBloqueados(); await desenhaInicio(); if (folha.aberta) await desenhaFolha(); }
async function bloqueia(a) {
  try { await api('flo_bloqueados', { method: 'POST', body: JSON.stringify({ telefone: a.telefone, motivo: 'bloqueado no painel' }) }); }
  catch (e) { if (e.codigo !== '23505') throw e; }
  await atualiza();
}
async function desbloqueia(tel) { await api('flo_bloqueados?telefone=eq.' + tel, { method: 'DELETE' }); await atualiza(); }
async function muda(a, campos) {
  try {
    await api('flo_agendamentos?id=eq.' + a.id, { method: 'PATCH', body: JSON.stringify({ ...campos, alterado_em: new Date().toISOString() }) });
  } catch (e) { if (e.codigo === '23P01') throw new Error('Esse horário já foi ocupado por outra cliente.'); throw e; }
  await atualiza();
}
function detalhe(a) {
  if (fechadoNoCaixa(a)) return abreModal(a.nome, [
    el('dl', {},
      el('dt', {}, 'Serviço'), el('dd', {}, a.servico),
      el('dt', {}, 'Profissional'), el('dd', {}, a.profissional),
      el('dt', {}, 'Horário'), el('dd', {}, diaCurto(a.dia) + ' às ' + a.hora),
      el('dt', {}, 'Pago'), el('dd', {}, reais(a.valor) + ' · ' + (PAGAMENTOS[a.pagamento] || '—') + (Number(a.desconto) > 0 ? ' (desconto ' + reais(a.desconto) + ')' : ''))),
    el('p', { class: 'p-trava' }, 'Atendimento fechado no caixa. Para ninguém mexer no valor depois, ele não pode mais ser alterado.')
  ], [['Fechar', 'p-linha', null]]);
  const [, m, d] = a.dia.split('-');
  const msg = 'Olá, ' + a.nome.split(' ')[0] + '! Aqui é do ' + C.nome + '. Confirmando seu horário: ' + a.servico + ' com ' + a.profissional + ', dia ' + d + '/' + m + ' às ' + a.hora + '.';
  const corpo = a.status === 'bloqueio'
    ? [el('p', {}, a.profissional + ' às ' + a.hora + (a.nome && a.nome !== 'Bloqueado' ? ' · ' + a.nome : ''))]
    : [el('dl', {},
        el('dt', {}, 'Serviço'), el('dd', {}, a.servico),
        el('dt', {}, 'Profissional'), el('dd', {}, a.profissional),
        el('dt', {}, 'Horário'), el('dd', {}, d + '/' + m + ', das ' + a.hora + ' às ' + fimDe(a)),
        ...(a.telefone && bloqueados.has(a.telefone) ? [el('dt', {}, 'Atenção'), el('dd', { class: 'p-bloqueado' }, 'Celular bloqueado' + (bloqueados.get(a.telefone) ? ' (' + bloqueados.get(a.telefone) + ')' : '') + '. Não consegue marcar pelo site.')] : []),
        el('dt', {}, 'Celular'), el('dd', {}, a.telefone ? el('a', { href: 'https://wa.me/55' + a.telefone + '?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener' }, telBonito(a.telefone) + ' · WhatsApp') : '—'),
        el('dt', {}, 'Código'), el('dd', {}, a.codigo + (a.origem === 'painel' ? ' (marcado no painel)' : '')),
        ...(a.status === 'atendido' ? [el('dt', {}, 'Pago'), el('dd', {}, a.valor != null ? reais(a.valor) + ' · ' + (PAGAMENTOS[a.pagamento] || 'forma não informada') : 'Valor não informado')] : [])
      )];
  const acoes = a.status === 'bloqueio'
    ? [['Liberar horário', 'p-ouro', () => muda(a, { status: 'cancelado' })], ['Fechar', 'p-linha', null]]
    : [
        // Atendido só libera 20 minutos depois do horário marcado (antes disso: só Faltou e Cancelar)
        liberaAtendido(a) <= agoraRecife()
          ? [a.status === 'atendido' ? 'Editar valor e pagamento' : 'Atendido', 'p-ouro', () => { setTimeout(() => fecharAtendimento(a), 50); }]
          : ['Atendido · libera ' + textoLibera(a), 'p-linha p-bloq', () => 'O botão Atendido só libera ' + textoLibera(a) + ', 20 minutos depois do horário marcado.'],
        ['Faltou', 'p-linha', () => muda(a, { status: 'faltou' })],
        ...(a.status !== 'marcado' ? [['Voltar para marcado', 'p-linha', () => muda(a, { status: 'marcado' })]] : []),
        ...(a.telefone ? [bloqueados.has(a.telefone)
          ? ['Desbloquear celular', 'p-linha', () => desbloqueia(a.telefone)]
          : ['Bloquear celular', 'p-linha', async () => { if (!confirmaDupla()) return 'Toque de novo em Bloquear celular para confirmar. Esse número não vai mais conseguir marcar pelo site.'; await bloqueia(a); }]] : []),
        ['Cancelar horário', 'p-perigo', async () => {
          if (!confirmaDupla()) return 'Toque de novo em Cancelar horário para confirmar.';
          await muda(a, { status: 'cancelado', cancelado_por: 'salao' });
          setTimeout(() => avisaCliente(a), 50);
        }],
        ['Fechar', 'p-linha', null]
      ];
  abreModal(a.status === 'bloqueio' ? 'Horário bloqueado' : a.nome, corpo, acoes);
}
// Depois de cancelar: abre o WhatsApp do cliente com a mensagem pronta (o site dele também mostra o aviso)
function avisaCliente(a) {
  const [, m, d] = a.dia.split('-');
  const msg = 'Olá, ' + a.nome.split(' ')[0] + '! Aqui é do ' + C.nome + '. Infelizmente precisamos cancelar seu horário de ' + a.servico + ' com ' + a.profissional +
    ', dia ' + d + '/' + m + ' às ' + a.hora + '. Desculpe o transtorno! Para marcar outro horário: ' + location.origin;
  abreModal('Horário cancelado', [
    el('p', {}, a.nome + ' já saiu da agenda e o horário ficou livre.'),
    el('p', { class: 'p-nota' }, a.telefone ? 'Toque abaixo para mandar o aviso pronto no WhatsApp da cliente. Quando ela abrir o site, também vai ver que o horário foi cancelado.'
      : 'Essa cliente não deixou celular. Se ela marcou pelo site, vai ver o aviso quando abrir o site de novo.')
  ], [
    ...(a.telefone ? [['Avisar no WhatsApp', 'p-ouro', () => { window.open('https://wa.me/55' + a.telefone + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'); }]] : []),
    ['Fechar', 'p-linha', null]
  ]);
}
let ultimoToque = 0;
function confirmaDupla() { const agora = Date.now(); const ok = agora - ultimoToque < 4000; ultimoToque = ok ? 0 : agora; return ok; }
function novo(h, prof, d) {
  const servicos = servicosDe(prof);
  abreModal(prof + ' · ' + diaCurto(d) + ' · ' + h, [
    el('label', { for: 'n-nome' }, 'Nome da cliente'), el('input', { id: 'n-nome', maxlength: 70, autocomplete: 'off' }),
    el('label', { for: 'n-tel' }, 'Celular (opcional)'), el('input', { id: 'n-tel', type: 'tel', inputmode: 'tel', maxlength: 16, autocomplete: 'off' }),
    el('label', { for: 'n-serv' }, 'Serviço'), el('select', { id: 'n-serv' }, ...servicos.map(s => el('option', { value: s.nome }, s.nome + ' (' + s.horas + 'h)')))
  ], [
    ['Marcar cliente', 'p-ouro', async () => {
      const nome = $('#n-nome').value.trim(), tel = $('#n-tel').value.replace(/\D/g, '');
      if (nome.length < 2) throw new Error('Escreva o nome da cliente.');
      if (tel && !/^\d{10,11}$/.test(tel)) throw new Error('Celular com DDD, ou deixe em branco.');
      await cria({ dia: d, hora: h, profissional: prof, nome, telefone: tel, servico: $('#n-serv').value, duracao_min: 60 * C.servicos.find(s => s.nome === $('#n-serv').value).horas, status: 'marcado' });
    }],
    ['Bloquear horário', 'p-linha', () => cria({ dia: d, hora: h, profissional: prof, nome: $('#n-nome').value.trim() || 'Bloqueado', telefone: '', servico: '—', status: 'bloqueio' })],
    ['Fechar', 'p-linha', null]
  ]);
}
async function cria(campos) {
  try {
    await api('flo_agendamentos', { method: 'POST', body: JSON.stringify({ origem: 'painel', ...campos }) });
  } catch (e) {
    if (e.codigo === '23505' || e.codigo === '23P01') { await atualiza(); throw new Error('Não cabe: ' + campos.profissional + ' já tem outro atendimento nesse período.'); }
    throw e;
  }
  await atualiza();
}

/* ---------- Indisponível (folga ou compromisso) ---------- */
async function removeFolga(f) { await api('flo_folgas?id=eq.' + f.id, { method: 'DELETE' }); await atualiza(); }
function detalheFolga(f) {
  abreModal('Indisponível', [el('p', {}, (f.profissional || 'Salão todo') + ', ' + diaCurto(f.dia) + ', ' + textoPeriodo(f) + (f.motivo ? '. ' + f.motivo : '') + '.'),
    el('p', { class: 'p-nota' }, 'Enquanto estiver marcado, o site não oferece esses horários.')],
    [['Liberar de novo', 'p-ouro', () => removeFolga(f)], ['Fechar', 'p-linha', null]]);
}
const HORAS = Array.from({ length: 13 }, (_, i) => String(i + 8).padStart(2, '0') + ':00'); // 08:00 a 20:00
async function abreFolgas() {
  const hoje = hojeRecife();
  const dias = Array.from({ length: 45 }, (_, i) => somaDias(hoje, i)).filter(d => !fechado(d));
  const base = folha.aberta && folha.vista === 'dia' ? folha.dia : hoje;
  const escolhidos = new Set(base >= hoje && !fechado(base) ? [base] : []);
  let futuras = [];
  try { futuras = (await api('flo_folgas?select=' + CAMPOS_F + '&dia=gte.' + hoje + '&order=dia,hora_ini')).map(arrumaFolga); } catch {}
  const padrao = folha.aberta && folha.modo === 'pessoa' ? folha.prof : C.equipe[0].nome;
  const quem = el('select', { id: 'f-quem' }, ...C.equipe.map(p => el('option', { value: p.nome, selected: p.nome === padrao }, p.nome)), el('option', { value: '' }, 'Salão todo'));
  const gradeDias = el('div', { class: 'p-dias', role: 'group', 'aria-label': 'Dias' });
  const pinta = () => gradeDias.replaceChildren(...dias.map(d => {
    const tem = futuras.some(f => f.dia === d && (f.profissional || '') === quem.value);
    const [, m, dd] = d.split('-');
    return el('button', { type: 'button', class: 'p-dia-op' + (tem ? ' tem' : ''), 'aria-pressed': String(escolhidos.has(d)), title: tem ? 'Já tem indisponível nesse dia' : null,
      onclick: ev => { escolhidos.has(d) ? escolhidos.delete(d) : escolhidos.add(d); ev.currentTarget.setAttribute('aria-pressed', String(escolhidos.has(d))); } },
      el('small', {}, SEMANA_LONGA[diaSemana(d)].slice(0, 3)), el('strong', {}, Number(dd)), el('small', {}, MESES[Number(m) - 1]));
  }));
  quem.onchange = pinta; pinta();
  const ini = el('select', { id: 'f-ini' }, ...HORAS.slice(0, -1).map(h => el('option', { selected: h === '14:00' }, h)));
  const fim = el('select', { id: 'f-fim' }, ...HORAS.slice(1).map(h => el('option', { selected: h === '16:00' }, h)));
  const intervalo = el('div', { class: 'p-intervalo', hidden: true }, el('span', {}, 'das'), ini, el('span', {}, 'às'), fim);
  const tipo = (v, txt, marcado) => el('label', { class: 'p-radio' }, el('input', { type: 'radio', name: 'f-tipo', value: v, checked: marcado, onchange: () => { intervalo.hidden = v !== 'horas'; } }), txt);
  const lista = el('ul', { class: 'p-folgas' }, ...futuras.map(f => el('li', {},
    el('span', {}, el('strong', {}, diaCurto(f.dia)), ' · ' + (f.profissional || 'Salão todo') + ' · ' + textoPeriodo(f) + (f.motivo ? ' · ' + f.motivo : '')),
    el('button', { type: 'button', class: 'p-link', onclick: async ev => { ev.currentTarget.disabled = true; await removeFolga(f); $('#modal').close(); abreFolgas(); } }, 'Liberar'))));
  let conferido = '';
  abreModal('Marcar indisponível', [
    el('p', { class: 'p-nota' }, 'Para folga ou compromisso. O site deixa de oferecer esses horários.'),
    el('label', { for: 'f-quem' }, 'Quem'), quem,
    el('label', {}, 'Dias (toque para escolher, pode ser mais de um)'), gradeDias,
    el('label', {}, 'Período'), el('div', { class: 'p-tipos' }, tipo('dia', 'Dia todo', true), tipo('horas', 'Só um horário', false)), intervalo,
    el('label', { for: 'f-motivo' }, 'Motivo (opcional, só a equipe vê)'), el('input', { id: 'f-motivo', maxlength: 80, autocomplete: 'off', placeholder: 'Ex.: médico, viagem' }),
    ...(futuras.length ? [el('label', {}, 'Já marcados'), lista] : [])
  ], [
    ['Salvar', 'p-ouro', async () => {
      if (!escolhidos.size) throw new Error('Escolha pelo menos um dia.');
      const horas = document.querySelector('input[name=f-tipo]:checked').value === 'horas';
      if (horas && ini.value >= fim.value) throw new Error('O horário final precisa ser depois do inicial.');
      const prof = quem.value || null, ds = [...escolhidos].sort();
      const linhas = ds.map(d => ({ dia: d, profissional: prof, motivo: $('#f-motivo').value.trim(), hora_ini: horas ? ini.value : null, hora_fim: horas ? fim.value : null }));
      // clientes já marcados nesse período não são desmarcados sozinhos: avisa antes
      const chave = JSON.stringify(linhas);
      if (conferido !== chave) {
        const marcados = (await api('flo_agendamentos?select=dia,hora,duracao_min,nome,profissional,status&status=eq.marcado&dia=in.(' + ds.join(',') + ')'))
          .map(arrumaItem)
          .filter(x => x.status === 'marcado' && (!prof || x.profissional === prof) && (!horas || (num(x.hora) < num(fim.value) && num(x.hora) + horasDe(x) > num(ini.value))));
        if (marcados.length) {
          conferido = chave;
          return 'Atenção: ' + marcados.length + (marcados.length === 1 ? ' cliente já marcada' : ' clientes já marcadas') + ' nesse período (' +
            marcados.slice(0, 3).map(x => diaCurto(x.dia) + ' ' + x.hora + ' ' + x.nome).join(', ') + (marcados.length > 3 ? '…' : '') +
            '). Elas continuam marcadas; avise ou cancele pelo horário. Toque em Salvar de novo para confirmar.';
        }
      }
      try { await api('flo_folgas', { method: 'POST', body: JSON.stringify(linhas) }); }
      catch (e) { if (e.codigo === '23505') throw new Error('Algum desses dias já tem esse mesmo indisponível marcado.'); throw e; }
      await atualiza();
    }],
    ['Fechar', 'p-linha', null]
  ]);
}
$('#btn-folga').onclick = abreFolgas;
$('#folha-folga').onclick = abreFolgas;

/* ---------- Janela de ações ---------- */
function abreModal(titulo, corpo, acoes) {
  const m = $('#modal');
  $('#modal-titulo').textContent = titulo;
  $('#modal-corpo').replaceChildren(...corpo);
  $('#modal-aviso').textContent = '';
  $('#modal-acoes').replaceChildren(...acoes.map(([rotulo, classe, fn]) => el('button', { type: fn ? 'button' : 'submit', class: 'p-btn ' + classe,
    onclick: fn ? async ev => {
      const b = ev.currentTarget; b.disabled = true;
      try { const r = await fn(); if (typeof r === 'string') { $('#modal-aviso').textContent = r; b.disabled = false; return; } m.close(); }
      catch (err) { $('#modal-aviso').textContent = err.message && !/^erro$|fetch/i.test(err.message) ? err.message : 'Não deu certo. Tente de novo.'; b.disabled = false; }
    } : null }, rotulo)));
  m.showModal();
  const campo = m.querySelector('input'); if (campo) campo.focus();
}

$('#recarregar').onclick = atualiza;
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#agenda').hidden) atualiza(); });
// confere o banco a cada 20 segundos: cancelamento feito pelo cliente some sozinho da tela
setInterval(() => { if (!document.hidden && !$('#agenda').hidden && !$('#modal').open) atualiza(); }, 20e3);

if (DEMO || sessao) { mostra('agenda'); iniciar(); } else mostra('login');
})();
