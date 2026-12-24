import { criaPasseio } from './passeio.js';
import { LOJA, COMODOS, APARELHOS, CIRCUITO, SINAIS } from './config.js';
import { CIRCUITOS, criaCasa } from './casa.js';

const $ = (s) => document.querySelector(s);
const suave = matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const link = (t) => `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(t)}`;
const novo = (tag, texto, classe) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (classe) e.className = classe; return e; };

/* ---------- estado do pedido ---------- */
const marcados = {}; // cômodo -> Set de problemas
CIRCUITOS.forEach((c) => (marcados[c] = new Set()));
marcados.casa = new Set(); // casos e sinais de risco, que valem para a casa toda
const nomeDe = (c) => (c === 'casa' ? 'Na casa' : COMODOS[c].nome);
let atual = null, geral = true, casa = null, abrindo = true, acabou = 0;

/* ---------- quadro de disjuntores ---------- */
const chaves = {};
const quadro = $('#quadro');
for (const c of ['geral', 'sala', 'cozinha', 'quarto', 'banheiro', 'laje', 'fachada']) {
  const b = novo('button'); b.type = 'button'; b.append(novo('i'), novo('span', c === 'geral' ? 'Geral' : COMODOS[c].nome));
  if (c === 'geral') { b.className = 'geral'; b.setAttribute('aria-label', 'Disjuntor geral: ligar ou desligar as luzes da casa'); b.onclick = () => { if (abrindo) return fim(); if (Date.now() - acabou < 600) return; geral = !geral; pinta(); }; }
  else b.onclick = () => (atual === c ? abre(null) : abre(c));
  chaves[c] = b; quadro.append(b);
}

// com a geral desligada a página inteira fica de noite; ao ligar, a luz sai da casa e toma a tela
function dia(sim) {
  const s = $('#inicio').getBoundingClientRect(), r = $('#casa').getBoundingClientRect();
  $('#inicio').style.setProperty('--cx', r.left - s.left + r.width * .55 + 'px'); $('#inicio').style.setProperty('--cy', r.top - s.top + r.height * .55 + 'px');
  document.body.classList.toggle('noite', !sim);
}

function pinta() {
  for (const c of CIRCUITOS) {
    const ruim = marcados[c].size > 0;
    chaves[c].classList.toggle('caiu', ruim || !geral);
    chaves[c].setAttribute('aria-pressed', String(atual === c));
    if (casa && !abrindo) casa.brilho(c, !geral ? 0 : ruim ? .07 : atual && atual !== c ? .3 : 1);
  }
  if (!abrindo) dia(geral);
  chaves.geral.classList.toggle('caiu', !geral || abrindo); chaves.geral.setAttribute('aria-pressed', String(geral));
  mensagem();
}

function abre(c) {
  const antes = atual; atual = c; abrindo = false; casa?.ritmo(7); if (c) geral = true;
  $('#inicio').classList.toggle('perto', !!c); $('#painel').hidden = !c; $('#etiqueta').classList.remove('vis');
  casa?.olha(c); pinta();
  if (!c) { if (antes) chaves[antes].focus({ preventScroll: true }); return; }
  $('#painel-nome').textContent = COMODOS[c].nome;
  $('#problemas').replaceChildren(...COMODOS[c].problemas.map((p) => {
    const b = novo('button', p); b.type = 'button'; b.setAttribute('aria-pressed', String(marcados[c].has(p)));
    b.onclick = () => {
      const tinha = marcados[c].size; marcados[c].has(p) ? marcados[c].delete(p) : marcados[c].add(p);
      b.setAttribute('aria-pressed', String(marcados[c].has(p))); pinta();
      if (!tinha && marcados[c].size) casa?.falha(c, .07);
    };
    return b;
  }));
  $('#painel-nome').focus({ preventScroll: true });
  if (innerWidth <= 860) scrollTo({ top: $('#casa').getBoundingClientRect().top + scrollY - 64, behavior: suave ? 'auto' : 'smooth' });
}
$('#voltar').onclick = () => abre(null);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && atual) abre(null); });

/* ---------- casa ---------- */
const guarda = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
function fim() { if (!abrindo) return; abrindo = false; acabou = Date.now(); casa?.ritmo(atual ? 7 : 3.2); if (!atual) casa?.olha(null); pinta(); setTimeout(() => casa?.ritmo(7), 1400); }
const alvoCasa = $('#casa'), etiq = $('#etiqueta');
(async () => {
  try {
    const areas = await (await fetch('assets/areas.json')).json();
    casa = await criaCasa($('#tela'), areas, suave);
  } catch { casa = null; }
  if (!casa) { fim(); return; }
  const recente = Date.now() - Number(guarda('abertura') || 0) < 36e5, filme = !suave && !recente && scrollY < 80 && !location.hash;
  if (filme && abrindo) { casa.corta(.47, .7, 2.7); casa.brilho('fachada', 1); }
  alvoCasa.classList.add('viva');
  const ponto = (e) => { const r = alvoCasa.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  alvoCasa.addEventListener('click', (e) => { const c = casa.qual(...ponto(e)); abre(c && c !== atual ? c : null); });
  alvoCasa.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const c = casa.qual(...ponto(e)); alvoCasa.style.cursor = c || atual ? 'pointer' : 'default';
    if (c && c !== atual) { const p = ponto(e), r = alvoCasa.clientWidth; etiq.textContent = COMODOS[c].nome; etiq.style.transform = `translate(${p[0] * r + 14}px,${p[1] * r - 44}px)`; etiq.classList.add('vis'); } else etiq.classList.remove('vis');
  });
  alvoCasa.addEventListener('pointerleave', () => etiq.classList.remove('vis'));
  if (!filme) { fim(); return; }
  // filme de abertura, perto de 4 s: a sala pisca e acende, a câmera recua, os cômodos acendem e a geral liga o dia
  guarda('abertura', Date.now());
  const pula = () => fim(); ['pointerdown', 'keydown', 'wheel'].forEach((t) => addEventListener(t, pula, { once: true, passive: true }));
  await espera(450); if (!abrindo) return; casa.falha('sala', 1); estalo(true);
  await espera(1050); if (!abrindo) return; casa.ritmo(1.9); casa.olha(null);
  for (const c of ['cozinha', 'quarto', 'banheiro', 'laje']) { await espera(330); if (!abrindo) return; casa.brilho(c, 1); }
  await espera(620); fim();
})();

/* ---------- sons (só depois que a pessoa liga) ---------- */
let audio = null, som = false;
$('#som').onclick = () => { som = !som; $('#som').setAttribute('aria-pressed', String(som)); if (som) { audio ??= new AudioContext(); audio.resume(); estalo(true); } };
function estalo(liga) { // o clique seco de um interruptor
  if (!som || !audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), b = audio.createBuffer(1, audio.sampleRate * .05, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 160) + (i > 900 ? .5 * (Math.random() * 2 - 1) * Math.exp(-(i - 900) / 90) : 0);
  const f = audio.createBiquadFilter(), g = audio.createGain(); f.type = 'bandpass'; f.frequency.value = liga ? 2600 : 1500; f.Q.value = .8; g.gain.value = .5;
  n.buffer = b; n.connect(f).connect(g).connect(audio.destination); n.start(t);
}
addEventListener('click', (e) => { if (e.target.closest('.quadro button,.fichas button,.aparelhos button,.avisos button,[data-caso]')) estalo(e.target.closest('button').getAttribute('aria-pressed') === 'true'); });

/* ---------- visita: a rolagem anda pela casa e acende cada cômodo ---------- */
const visita = $('#servicos'), palco = $('#palco'), porta = $('#porta'), breu = $('#breu');
const quartos = [...porta.querySelectorAll('.quarto')], falas = [...porta.querySelectorAll('.fala')], teclas = [...$('#interruptores').children], N = quartos.length;
let onde = -1, aceso = null, pedidoQuadro = false;
quartos.forEach((q) => { new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { quartos.forEach((x) => (x.loading = 'eager')); o.disconnect(); } }, { rootMargin: '1200px' }).observe(visita); });
// linha do tempo em telas roladas: a porta abre, depois uma parada por cômodo e uma caminhada entre eles
const ABRE = .8, PARA = .6, CAMINHA = suave ? .3 : 1.1, PASSO = PARA + CAMINHA;
visita.style.setProperty('--telas', (ABRE + N * PARA + (N - 1) * CAMINHA + 1).toFixed(2));
// enquadramento (%) ao longo de cada caminhada, para telas estreitas; os mesmos números de fonte/passeio.py
const FOCO = [[[0, 54], [.6, 54], [1, 3]], [[0, 3], [.45, 66], [1, 38]], [[0, 38], [.35, 78], [1, 70]], [[0, 70], [.3, 78], [1, 56]]];
function foco(v) {
  const k = Math.min(N - 2, Math.floor(v)), t = v - k, f = FOCO[k], j = f.findIndex(([b]) => t <= b);
  if (j < 0) return f.at(-1)[1]; if (!j) return f[0][1];
  const [a, x] = f[j - 1], [b, y] = f[j], e = (t - a) / (b - a); return x + (y - x) * e * e * (3 - 2 * e);
}
const QUADROS = 72; // por caminhada; o mesmo Q de fonte/passeio.py
let passeio = null, aAntes = -1;
if (!suave && !navigator.connection?.saveData) {
  const pe = palco.clientWidth / palco.clientHeight < .62; // celular em pé usa quadros já recortados
  passeio = criaPasseio($('#filme'), { trechos: N - 1, quadros: QUADROS, pasta: `assets/passeio2/${pe ? 'cel' : 'pc'}`, foco: pe ? undefined : foco });
  // começa a baixar depois que a abertura terminou de carregar, ou antes se a pessoa já desceu
  const baixa = () => passeio.baixa(); addEventListener('load', () => setTimeout(baixa, 1500));
  new IntersectionObserver((v, o) => { if (!v[0].isIntersecting) return; o.disconnect(); baixa(); passeio.chega(); }, { rootMargin: '1200px' }).observe(visita);
}
function anda() {
  pedidoQuadro = false;
  const r = visita.getBoundingClientRect(), alt = palco.clientHeight, p = -r.top / alt;
  if (p < -1.2 || r.bottom < -alt) return;
  const e = Math.min(1, Math.max(0, p / ABRE)), abre_ = suave ? Number(e > .3) : e * e * (3 - 2 * e);
  if (abre_ !== aAntes) { aAntes = abre_; porta.style.setProperty('--a', (1 - abre_).toFixed(4)); $('#entre').style.setProperty('--a', Math.min(1, abre_ * 2.2).toFixed(3)); porta.classList.toggle('aberta', abre_ === 1); }
  const t = Math.max(0, p - ABRE), k = Math.min(N - 1, Math.floor(t / PASSO)), dentro_ = t - k * PASSO;
  const c = k === N - 1 ? 0 : Math.max(0, Math.min(1, (dentro_ - PARA) / CAMINHA)); // quanto da caminhada já foi
  const i = c > .5 ? k + 1 : k, luz = p > ABRE * .92 && (c < .04 || c > .93);
  passeio?.vai((k + c) * QUADROS);
  porta.classList.toggle('andando', c >= .04 && c <= .93);
  if (i !== onde) { onde = i; [quartos, falas, teclas].forEach((l) => l.forEach((x, n) => x.classList.toggle('agora', n === i))); teclas.forEach((x, n) => (n === i ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'))); falas.forEach((f, n) => (f.inert = n !== i)); }
  if (luz !== aceso) { if (aceso !== null && p > .5 && r.bottom > alt * .5) estalo(luz); aceso = luz; porta.classList.toggle('acesa', luz); }
}
const marca = () => { if (!pedidoQuadro) { pedidoQuadro = true; requestAnimationFrame(anda); } };
addEventListener('scroll', marca, { passive: true }); addEventListener('resize', marca); anda();
teclas.forEach((b, i) => (b.onclick = () => scrollTo({ top: visita.offsetTop + palco.clientHeight * (ABRE + i * PASSO + PARA * .45), behavior: suave ? 'auto' : 'smooth' })));
// lanterna: no escuro, o dedo ou o mouse ilumina
porta.addEventListener('pointermove', (e) => { const r = porta.getBoundingClientRect(); breu.style.setProperty('--x', e.clientX - r.left + 'px'); breu.style.setProperty('--y', e.clientY - r.top + 'px'); }, { passive: true });

/* ---------- antes e depois ---------- */
document.querySelectorAll('.compara').forEach((c) => c.querySelector('input').addEventListener('input', (e) => c.style.setProperty('--p', e.target.value + '%')));
const troca = (p) => { marcados.casa.has(p) ? marcados.casa.delete(p) : marcados.casa.add(p); pinta(); };
document.querySelectorAll('[data-caso]').forEach((b) => (b.onclick = () => troca(b.dataset.caso)));

/* ---------- sinais de risco ---------- */
const avisos = SINAIS.map(([s, r]) => {
  const b = novo('button'); b.type = 'button'; b.dataset.sinal = s; b.append(novo('i'), novo('strong', s), novo('span', r)); b.onclick = () => troca(s); return b;
});
$('#avisos').append(...avisos);
$('#revisao').onclick = () => { marcados.casa.add('Revisão geral da instalação'); pinta(); $('#pedido').scrollIntoView(); };
function casaToda() {
  avisos.forEach((b) => b.setAttribute('aria-pressed', String(marcados.casa.has(b.dataset.sinal))));
  document.querySelectorAll('[data-caso]').forEach((b) => { const s = marcados.casa.has(b.dataset.caso); b.setAttribute('aria-pressed', String(s)); b.dataset.texto ??= b.textContent; b.textContent = s ? 'Está no seu pedido' : b.dataset.texto; });
  const n = avisos.filter((b) => marcados.casa.has(b.dataset.sinal)).length;
  $('#conta').textContent = n === 0 ? 'Nenhum sinal marcado.' : n === 1 ? '1 sinal marcado. Já vale olhar de perto.' : `${n} sinais marcados. Peça uma revisão antes que vire conserto.`;
}

/* ---------- por que o disjuntor cai ---------- */
const ligados = new Set(), sec = $('#disjuntor');
const botoes = APARELHOS.map(([n, w]) => {
  const b = novo('button', n); b.type = 'button'; b.append(novo('span', w.toLocaleString('pt-BR') + ' W')); b.setAttribute('aria-pressed', 'false');
  b.onclick = () => { ligados.has(n) ? ligados.delete(n) : ligados.add(n); b.setAttribute('aria-pressed', String(ligados.has(n))); mede(); };
  return b;
});
$('#aparelhos').append(...botoes);
function mede() {
  const amp = APARELHOS.reduce((s, [n, w]) => s + (ligados.has(n) ? w : 0), 0) / CIRCUITO.volts, caiu = amp > CIRCUITO.amperes;
  sec.classList.toggle('caiu', caiu); $('#religar').hidden = !caiu;
  $('#barra').style.transform = `scaleX(${Math.min(1, amp / CIRCUITO.amperes)})`;
  const a = amp.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  $('#leitura').textContent = caiu ? `Caiu: ${a}\u00a0A num circuito de ${CIRCUITO.amperes}\u00a0A` : `${a} A de ${CIRCUITO.amperes} A`;
  $('#recado').textContent = caiu ? 'O disjuntor desligou para o fio não esquentar. Trocar por um disjuntor maior tira essa proteção e pode causar incêndio. O certo é dividir os aparelhos em mais circuitos.'
    : amp > CIRCUITO.amperes * .75 ? 'Está perto do limite. Mais um aparelho forte e a cozinha fica sem energia.' : 'Conta feita para um circuito de tomadas de 20 A em 220 V. O consumo de cada aparelho varia com o modelo.';
}
$('#religar').onclick = () => { ligados.clear(); botoes.forEach((b) => b.setAttribute('aria-pressed', 'false')); mede(); botoes[0].focus({ preventScroll: true }); };
mede();

/* ---------- casa ou rua ---------- */
const RESP = {
  sim: ['A falha deve ser na rede da rua. Quem resolve é a Neoenergia, e a ligação é gratuita: ', 'ligue 116', 'tel:116', '. Fio partido, poste danificado e problema no medidor também são com ela.'],
  nao: ['Deve ser dentro da sua casa. Veja no quadro se algum disjuntor está para baixo e religue uma vez. Se cair de novo, deixe desligado e ', 'peça um orçamento', '#pedido', '.'],
};
document.querySelectorAll('[data-rua]').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('[data-rua]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  const [a, t, h, d] = RESP[b.dataset.rua]; const l = novo('a', t); l.href = h; const p = novo('p'); p.append(a, l, d); $('#resposta').replaceChildren(p);
}));

/* ---------- pedido ---------- */
const lista = () => [...CIRCUITOS, 'casa'].filter((c) => marcados[c].size).map((c) => [c, [...marcados[c]]]);
function texto() {
  const v = (id) => $(id).value.trim(), nome = v('#nome'), bairro = v('#bairro'), det = v('#detalhe');
  const l = [`Olá! ${nome ? `Meu nome é ${nome}. ` : ''}Quero um orçamento de serviço elétrico.`];
  const p = lista(); if (p.length) l.push('', ...p.map(([c, x]) => `*${nomeDe(c)}:* ${x.join(', ')}`));
  if (det) l.push('', det);
  l.push('', `*Para quando:* ${document.querySelector('[name=quando]:checked').value}`); if (bairro) l.push(`*Local:* ${bairro}`);
  return l.join('\n');
}
function mensagem() {
  casaToda();
  const fichas = lista().flatMap(([c, x]) => x.map((p) => {
    const b = novo('button', c === 'casa' ? p : `${COMODOS[c].nome}: ${p}`); b.type = 'button'; b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', `Tirar ${p} (${nomeDe(c)})`);
    b.onclick = () => { marcados[c].delete(p); if (atual === c) abre(c); else pinta(); $('#detalhe').focus({ preventScroll: true }); }; return b;
  }));
  if (!fichas.length) { const p = novo('p', 'Nada marcado ainda. '), a = novo('a', 'Escolha na casa'); a.href = '#inicio'; p.append(a, ' ou descreva abaixo.'); fichas.push(p); }
  $('#escolhidos').replaceChildren(...fichas);
  $('#balao').textContent = texto().replaceAll('*', '');
}
$('#form').addEventListener('input', () => { $('#erro').textContent = ''; mensagem(); });
$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!lista().length && !$('#detalhe').value.trim()) { $('#erro').textContent = 'Marque um problema na casa ou escreva o que está acontecendo.'; $('#detalhe').focus(); return; }
  open(link(texto()), '_blank', 'noopener');
});
document.querySelectorAll('[data-zap]').forEach((a) => { a.href = link('Olá! Quero um orçamento de serviço elétrico.'); a.target = '_blank'; a.rel = 'noopener'; });
pinta();
