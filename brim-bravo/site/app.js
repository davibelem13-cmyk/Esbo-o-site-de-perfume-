import { LOJA, TECIDOS, PECAS, FILTROS, LOOKS, SOLTAS } from './dados.js';
import { criaPano } from './pano.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const peca = (id) => PECAS.find((p) => p.id === id);
const foto = (p, cor) => `assets/pecas/${p.id}-${cor}.webp`;
const nomeCor = (p, cor) => p.cores.find((c) => c[0] === cor)[1], hexCor = (p, cor) => p.cores.find((c) => c[0] === cor)[2];
const zap = (t) => `https://wa.me/${LOJA.whats}?text=${encodeURIComponent(t)}`;
// clareia a cor da peça para servir de fundo; peça escura entra em dose menor para não acinzentar
const mistura = (hex, forca) => { const k = parseInt(hex.slice(1, 3), 16) < 110 ? forca * .5 : forca; return '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + [226, 224, 218][(i - 1) / 2] * (1 - k)).toString(16).padStart(2, '0')).join(''); };
let tAviso; const avisa = (t) => { const a = $('#aviso'); a.textContent = t; a.classList.add('mostra'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('mostra'), 2600); };

/* ---------- abertura ---------- */
let tecido = 'indigo', pano = null;
const amostra = { indigo: '#2f4d74', sarja: '#6d7850', risca: 'repeating-linear-gradient(90deg,#3b414d 0 6px,#c9ced7 6px 7px)', xadrez: 'linear-gradient(90deg,#16213a99 40%,transparent 40%) 0/16px 16px,linear-gradient(#16213a88 40%,transparent 40%) 0/16px 16px,#8a2734' };
$('#tecidos').innerHTML = Object.entries(TECIDOS).map(([id, t]) => `<button type="button" data-t="${id}" aria-pressed="${id === tecido}"><i style="background:${amostra[id]}"></i>${t.nome}</button>`).join('');
$('#tecidos').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.dataset.t === tecido) return; tecido = b.dataset.t;
  $$('#tecidos button').forEach((x) => x.setAttribute('aria-pressed', x === b)); pano?.troca(tecido);
  document.documentElement.style.setProperty('--fundo', TECIDOS[tecido].fundo); $('meta[name=theme-color]').content = TECIDOS[tecido].fundo;
});
document.fonts.load('900 80px Anybody').catch(() => {}).then(() => {
  pano = criaPano($('#pano'), tecido); window.__pano = pano;
  if (!pano) { $('#pano').style.background = TECIDOS.indigo.cor; $('#dica').textContent = 'Escolha um tecido.'; }
});

/* peças soltas: arrasta, joga e elas giram com o embalo */
const area = $('#soltas');
const soltas = SOLTAS.map(([pc, x, y, h, g], i) => {
  const [id, cor] = pc.split(':'), b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Ver ${peca(id).nome}`);
  b.style.cssText = `left:${x}%;top:${y}%;height:${h}%;z-index:${i + 1};--atraso:${1.1 + i * .22}s`; b.innerHTML = `<img src="${foto(peca(id), cor)}" alt="" draggable="false">`; area.append(b);
  const o = { b, id, cor, x: 0, y: 0, vx: 0, vy: 0, a: g, va: 0, g, pega: null, andou: 0 };
  b.addEventListener('pointerdown', (e) => { if (e.button) return; o.pega = { x: e.clientX - o.x, y: e.clientY - o.y }; o.andou = 0; b.setPointerCapture(e.pointerId); b.style.zIndex = ++topoZ; mexe(); });
  b.addEventListener('pointermove', (e) => { if (!o.pega) return; const nx = e.clientX - o.pega.x, ny = e.clientY - o.pega.y; o.vx = nx - o.x; o.vy = ny - o.y; o.andou += Math.abs(o.vx) + Math.abs(o.vy); o.x = nx; o.y = ny; o.va += o.vx * .035; const r = $('#pano').getBoundingClientRect(); pano?.empurra(e.clientX - r.left, e.clientY - r.top, o.vx, o.vy); });
  const larga = () => { o.pega = null; mexe(); }; b.addEventListener('pointerup', larga); b.addEventListener('pointercancel', larga);
  b.addEventListener('click', () => { if (o.andou < 8) abreFicha(o.id, o.cor); o.andou = 0; });
  return o;
});
let topoZ = 9, mexendo = false;
function mexe() { if (!mexendo) { mexendo = true; requestAnimationFrame(passoSolta); } }
function passoSolta() {
  let vivo = false; const R = area.getBoundingClientRect();
  for (const o of soltas) {
    if (!o.pega) {
      o.x += o.vx; o.y += o.vy; o.vx *= .94; o.vy *= .94; const cx = o.b.offsetLeft + o.x, cy = o.b.offsetTop + o.y; // bate na borda e volta
      if (cx < 30 && o.vx < 1) o.vx += 1.6; if (cx > R.width - 30 && o.vx > -1) o.vx -= 1.6; if (cy < 0 && o.vy < 1) o.vy += 1.6; if (cy > R.height && o.vy > -1) o.vy -= 1.6;
    }
    o.va += (o.g - o.a) * .02; o.va *= .92; o.a = Math.max(-60, Math.min(60, o.a + o.va));
    if (o.pega || Math.abs(o.vx) + Math.abs(o.vy) + Math.abs(o.va) + Math.abs(o.g - o.a) * .1 > .04) vivo = true;
    o.b.style.transform = `translate(-50%, -50%) translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) rotate(${o.a.toFixed(2)}deg)`;
  }
  if (vivo) requestAnimationFrame(passoSolta); else mexendo = false;
}
mexe();

/* ---------- folga ---------- */
const FOLGA = [['No corpo', 'Peça um número a menos que o seu.'], ['Largo na medida', 'Peça o seu número de sempre. A modelagem já sai larga.'], ['Largo mesmo', 'Peça um número a mais e deixe a manga passar do cotovelo.']];
let folgaEra = -1;
function pintaFolga() { const v = +$('#regua').value, i = v < 34 ? 0 : v < 72 ? 1 : 2; $('#folga-peca').style.setProperty('--w', (.8 + v * .0032).toFixed(3)); $('#folga-peca').style.setProperty('--h', (.92 + v * .0015).toFixed(3)); if (i !== folgaEra) { folgaEra = i; $('#folga-diz h3').textContent = FOLGA[i][0]; $('#folga-diz p').textContent = FOLGA[i][1]; } }
$('#regua').addEventListener('input', pintaFolga); pintaFolga(); $('#folga-ver').onclick = () => abreFicha('camiseta-estonada', 'indigo');

/* ---------- a peça por dentro ---------- */
// caixa de cada parte em % da jaqueta, para onde ela vai solta (x%, y%, giro) e a ordem da costura
const PARTES = [
  ['frente-e', [19.608, 29.778, 28.151, 55.444], [-14, 4, -9], 0], ['frente-d', [53.922, 29.778, 28.571, 54.778], [15, 5, 8], 0],
  ['cos', [20.168, 81.889, 58.543, 9.222], [6, 17, -5], 5], ['manga-e', [.28, 14.889, 22.129, 79], [-27, 5, 13], 3], ['manga-d', [79.972, 15.222, 19.888, 78.556], [26, -3, -15], 3],
  ['punho-e', [0, 92.667, 15.266, 7.333], [-20, 11, -32], 4], ['punho-d', [84.734, 92.889, 15.266, 7.111], [14, 12, 27], 4],
  ['pala-e', [13.165, 6.778, 34.594, 26.889], [-20, -12, -14], 1], ['pala-d', [53.922, 6.556, 33.193, 26], [22, -11, 12], 1],
  ['carcela', [46.919, 12.889, 7.843, 72.333], [0, 9, 3], 6], ['bolso-e', [19.608, 30.667, 22.549, 23.667], [-6, -4, 17], 2], ['bolso-d', [58.543, 30.667, 23.95, 22.556], [2, 6, -20], 2],
  ['gola', [33.754, 0, 32.773, 19.667], [3, -15, -8], 7],
];
const FALAS = ['As duas frentes vêm primeiro.', 'Em cima delas entra a pala.', 'Depois os bolsos, na mesma altura.', 'As mangas fecham os lados.', 'Os punhos seguram a manga.', 'O cós dá o comprimento.', 'A carcela recebe os botões.', 'A gola fecha a peça.'];
const OLHAR = [
  [50, 45, 'Botão', 'Puxe de leve. Botão que gira solto ou balança cai nas primeiras semanas.'],
  [32, 45, 'Bolso', 'Olhe os dois juntos. Bolso torto ou em altura diferente mostra pressa na costura.'],
  [62.5, 13, 'Gola', 'Dobre com a mão e solte. Gola boa volta sozinha para o lugar.'],
  [34, 70, 'Costura', 'Procure duas linhas lado a lado. Costura dupla segura mais do que uma só.'],
];
const molde = $('#molde');
molde.innerHTML = PARTES.map(([n, b]) => `<img src="assets/montagem/${n}.webp" alt="" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%">`).join('')
  + '<img class="inteira" src="assets/pecas/jaqueta-jeans-indigo.webp" alt="Jaqueta jeans índigo montada">'
  + OLHAR.map((o, i) => `<button type="button" class="ponto" data-i="${i}" aria-pressed="false" aria-label="${o[2]}" style="left:${o[0]}%;top:${o[1]}%"></button>`).join('');
const partes = $$('img:not(.inteira)', molde); let relogios = [], montada = false;
const solta = (i) => { const L = molde.clientWidth / 100, [x, y, g] = PARTES[i][2]; partes[i].style.transform = `translate(${x * L}px, ${y * L}px) rotate(${g}deg)`; };
const olharInicial = $('#olhar').innerHTML;
function desmonta() {
  relogios.forEach(clearTimeout); relogios = []; montada = false; molde.classList.remove('pronta'); partes.forEach((_, i) => solta(i));
  $('#fala').textContent = 'Espalhados na mesa, ainda não vestem ninguém.'; $('#desmonta').textContent = 'Costurar'; $('#olhar').style.visibility = 'hidden'; $('#olhar').innerHTML = olharInicial;
  $$('.ponto').forEach((p) => { p.setAttribute('aria-pressed', false); p.tabIndex = -1; });
}
function costura() {
  if (montada) return; montada = true; $('#desmonta').textContent = 'Desmontar';
  FALAS.forEach((f, k) => relogios.push(setTimeout(() => { $('#fala').textContent = f; PARTES.forEach((p, i) => { if (p[3] === k) partes[i].style.transform = 'none'; }); }, 500 + k * 720)));
  relogios.push(setTimeout(() => { molde.classList.add('pronta'); $('#fala').textContent = 'Pronta para vestir.'; $('#olhar').style.visibility = ''; $$('.ponto').forEach((p) => { p.tabIndex = 0; }); }, 500 + 8 * 720 + 500));
}
desmonta(); addEventListener('resize', () => { if (!montada) partes.forEach((_, i) => solta(i)); });
$('#desmonta').addEventListener('click', () => (montada ? desmonta() : costura()));
const veOficio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { veOficio.disconnect(); costura(); } }, { threshold: .45 }); veOficio.observe($('#mesa'));
molde.addEventListener('click', (e) => { const b = e.target.closest('.ponto'); if (!b) return; $$('.ponto').forEach((p) => p.setAttribute('aria-pressed', p === b)); const o = OLHAR[b.dataset.i]; $('#olhar').innerHTML = `<h3>${o[2]}</h3><p>${o[3]}</p>`; });

/* ---------- arara ---------- */
const CABIDE = {
  cima: '<path d="M110 38V26c0-5 9-6 9-14 0-6-4-9-9-9s-9 3-9 8" fill="none" stroke="#8b93a1" stroke-width="4" stroke-linecap="round"/>',
  baixo: '<path d="M110 38V26c0-5 9-6 9-14 0-6-4-9-9-9s-9 3-9 8" fill="none" stroke="#8b93a1" stroke-width="4" stroke-linecap="round"/><path d="M46 40h128" stroke="#8a5830" stroke-width="9" stroke-linecap="round"/><path d="M66 38v28M154 38v28" stroke="#5d6573" stroke-width="13"/>',
  pe: '<path d="M110 30V22c0-4 9-4 9-11 0-5-4-8-9-8s-9 3-9 8" fill="none" stroke="#8b93a1" stroke-width="4" stroke-linecap="round"/><path d="M110 30 72 118M110 30l38 88" stroke="#16213a" stroke-width="2.500" fill="none"/>',
};
const lista = $('#cabides'), corDe = {}; let filtro = 'tudo';
PECAS.forEach((p) => { corDe[p.id] = p.cores[0][0]; });
const botoesCor = (p, sel) => (p.cores.length > 1 ? p.cores.map((c) => `<button type="button" class="cor" data-cor="${c[0]}" aria-label="${p.nome} ${c[1]}" aria-pressed="${c[0] === sel}" style="--c:${c[2]}"></button>`).join('') : '');
function montaArara() {
  const itens = PECAS.filter((p) => filtro === 'tudo' || p.tipo === filtro);
  lista.innerHTML = itens.map((p, i) => `<li data-id="${p.id}"><button type="button" class="pendura ${p.onde}${p.curta ? ' curta' : ''}" aria-label="Ver ${p.nome}, ${reais(p.preco)}"><span class="vao"><svg viewBox="0 0 220 130" aria-hidden="true">${CABIDE[p.onde]}</svg><img src="${foto(p, corDe[p.id])}" alt="" ${i > 4 ? 'loading="lazy"' : ''}></span></button><h3>${p.nome}</h3><p class="preco">${reais(p.preco)}</p><div class="cores">${botoesCor(p, corDe[p.id])}</div></li>`).join('');
  giro = $$('.pendura', lista).map((el, i) => ({ el, a: 0, v: (i % 2 ? 1 : -1) * 1.6 })); lista.scrollLeft = 0; antes = 0; balanca();
}
$('#filtros').innerHTML = FILTROS.map(([id, n]) => `<button type="button" data-f="${id}" aria-pressed="${id === filtro}">${n}</button>`).join('');
$('#filtros').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; filtro = b.dataset.f; $$('#filtros button').forEach((x) => x.setAttribute('aria-pressed', x === b)); montaArara(); });
let giro = [], antes = 0, girando = false;
function balanca() { if (!girando) { girando = true; requestAnimationFrame(passoGiro); } }
function passoGiro() {
  const s = lista.scrollLeft, d = s - antes; antes = s; let vivo = Math.abs(d) > .1;
  giro.forEach((g, i) => { g.v += d * .012 * (1 + (i % 3) * .18) - g.a * .022; g.v *= .955; g.a = Math.max(-13, Math.min(13, g.a + g.v)); if (Math.abs(g.v) + Math.abs(g.a) > .03) vivo = true; else g.a = g.v = 0; g.el.style.transform = g.a ? `rotate(${g.a.toFixed(2)}deg)` : ''; });
  if (vivo) requestAnimationFrame(passoGiro); else girando = false;
}
lista.addEventListener('scroll', balanca, { passive: true });
lista.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || puxa) return; const p = e.target.closest('.pendura'); if (!p || p.contains(e.relatedTarget)) return; const g = giro.find((x) => x.el === p); if (g) { g.v += e.movementX >= 0 ? -.9 : .9; balanca(); } });
let puxa = null, arrastou = false;
lista.addEventListener('pointerdown', (e) => { arrastou = false; if (e.pointerType === 'mouse' && e.button === 0) puxa = { x: e.clientX, s: lista.scrollLeft, v: 0, u: e.clientX }; });
addEventListener('pointermove', (e) => { if (!puxa) return; const d = e.clientX - puxa.x; if (Math.abs(d) > 6) { arrastou = true; lista.classList.add('puxando'); } if (arrastou) { lista.scrollLeft = puxa.s - d; puxa.v = e.clientX - puxa.u; puxa.u = e.clientX; } });
addEventListener('pointerup', () => { if (!puxa) return; let v = puxa.v; puxa = null; lista.classList.remove('puxando'); const solto = () => { if (Math.abs(v) < .6 || puxa) return; lista.scrollLeft -= v; v *= .94; requestAnimationFrame(solto); }; if (arrastou) solto(); });
lista.addEventListener('dragstart', (e) => e.preventDefault());
lista.addEventListener('click', (e) => {
  if (arrastou) { arrastou = false; return; } const li = e.target.closest('li'); if (!li) return; const p = peca(li.dataset.id), c = e.target.closest('.cor');
  if (c) { corDe[p.id] = c.dataset.cor; $('.vao img', li).src = foto(p, c.dataset.cor); $$('.cor', li).forEach((x) => x.setAttribute('aria-pressed', x === c)); const g = giro.find((x) => li.contains(x.el)); g.v += 1.5; balanca(); return; }
  if (e.target.closest('.pendura')) abreFicha(p.id, corDe[p.id]);
});
$('#vai').onclick = () => lista.scrollBy({ left: lista.clientWidth * .7, behavior: 'smooth' }); $('#volta').onclick = () => lista.scrollBy({ left: -lista.clientWidth * .7, behavior: 'smooth' });
montaArara();

/* ---------- ficha ---------- */
const ficha = $('#ficha'); let vendo = null;
function abreFicha(id, cor) { const p = peca(id); if (!p) return; vendo = { p, cor: p.cores.some((c) => c[0] === cor) ? cor : p.cores[0][0], tam: null }; pintaFicha(); if (!ficha.open) ficha.showModal(); }
function pintaFicha() {
  const { p, cor, tam } = vendo;
  ficha.innerHTML = `<button type="button" class="fecha" aria-label="Fechar">×</button><div class="foto" style="--c:${mistura(hexCor(p, cor), .3)}"><img src="${foto(p, cor)}" alt="${p.nome}, cor ${nomeCor(p, cor)}"></div>
  <div class="info"><h2 id="ficha-nome">${p.nome}</h2><p class="preco">${reais(p.preco)}</p><p>${p.desc}</p>
  <div><p class="rotulo">Cor: ${nomeCor(p, cor)}</p><div class="cores">${botoesCor(p, cor)}</div></div>
  <div><p class="rotulo">Tamanho</p><div class="tams">${p.tams.map((t) => `<button type="button" data-tam="${t}" aria-pressed="${t === tam}">${t}</button>`).join('')}</div><p class="erro" role="alert"></p></div>
  <div class="acoes"><button type="button" class="botao cheio" data-poe>Pôr na sacola</button><button type="button" class="botao" data-veste>Usar no look</button></div></div>`;
  if (p.cores.length < 2) $('.cores', ficha).remove();
}
ficha.addEventListener('click', (e) => {
  if (e.target === ficha || e.target.closest('.fecha')) return ficha.close();
  const c = e.target.closest('.cor'), t = e.target.closest('[data-tam]');
  if (c) { vendo.cor = c.dataset.cor; pintaFicha(); $(`.cor[data-cor="${vendo.cor}"]`, ficha).focus(); }
  if (t) { vendo.tam = t.dataset.tam; $$('[data-tam]', ficha).forEach((x) => x.setAttribute('aria-pressed', x === t)); $('.erro', ficha).textContent = ''; }
  if (e.target.closest('[data-poe]')) { if (!vendo.tam) { $('.erro', ficha).textContent = 'Escolha um tamanho para pôr na sacola.'; return; } poe(vendo.p.id, vendo.cor, vendo.tam); ficha.close(); avisa(`${vendo.p.nome} na sacola.`); }
  if (e.target.closest('[data-veste]')) { ficha.close(); veste(vendo.p.onde, vendo.p.id, vendo.cor, 1); marcaOcasiao(-1); $('#provador').scrollIntoView(); }
});

/* ---------- provador ---------- */
const VARIA = {}; for (const o of ['cima', 'baixo', 'pe']) VARIA[o] = PECAS.filter((p) => p.onde === o).flatMap((p) => p.cores.map((c) => [p.id, c[0]]));
const look = { cima: null, baixo: null, pe: null }, corpo = $('#corpo');
const LUGAR = { cima: [0, 38], baixo: [31, 55], pe: [82, 15.5] }; // topo e altura, em % do espelho
function veste(onde, id, cor, lado = 1) {
  const p = peca(id); look[onde] = [id, cor];
  $$(`img[data-onde=${onde}]`, corpo).forEach((v) => { v.style.setProperty('--para', lado > 0 ? '-170%' : '70%'); v.className = 'sai'; setTimeout(() => v.remove(), 350); });
  const im = new Image(); im.src = foto(p, cor); im.alt = `${p.nome} ${nomeCor(p, cor)}`; im.dataset.onde = onde; im.className = lado > 0 ? 'entra-d' : 'entra-e'; im.draggable = false;
  const curta = peca(look.baixo?.[0])?.curta; const [t, h] = [LUGAR[onde][0], p.alt || LUGAR[onde][1]];
  im.style.cssText = `top:${t}%;height:${h}%;z-index:${{ pe: 1, baixo: 2, cima: 3 }[onde]}`; corpo.append(im);
  const pe = $$('img[data-onde=pe]:not(.sai)', corpo)[0]; if (pe) { pe.style.transition = 'top .5s'; pe.style.top = (curta ? 65 : LUGAR.pe[0]) + '%'; }
  if (look.cima && look.baixo && look.pe) pintaLook();
}
function pintaLook() {
  const it = ['cima', 'baixo', 'pe'].map((o) => [o, peca(look[o][0]), look[o][1]]);
  $('#escolhas').innerHTML = it.map(([o, p, c]) => `<li><button type="button" data-ver="${o}">${p.nome}${p.cores.length > 1 ? ', ' + nomeCor(p, c).toLowerCase() : ''}</button><span>${reais(p.preco)}</span></li>`).join('');
  $('#total').textContent = reais(it.reduce((s, [, p]) => s + p.preco, 0));
}
// i = -1: a pessoa montou o próprio look
function marcaOcasiao(i) {
  $$('#ocasioes button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const [n, f, c] = LOOKS[i] || ['Seu look', 'Montado por você. Continue trocando ou ponha na sacola.'];
  if ($('#look-nome').textContent !== n || !$('#letreiro').innerHTML) $('#letreiro').innerHTML = Array.from({ length: 5 }, () => `<p>${`<span>${n}</span>`.repeat(8)}</p>`).join('');
  $('#look-nome').textContent = n; $('#look-frase').textContent = f; if (c) $('#provador').style.setProperty('--look', c);
}
function troca(onde, lado) { const v = VARIA[onde], i = v.findIndex(([a, b]) => a === look[onde][0] && b === look[onde][1]); veste(onde, ...v[(i + lado + v.length) % v.length], lado); marcaOcasiao(-1); }
$('#ocasioes').innerHTML = LOOKS.map((o) => `<button type="button" aria-pressed="false">${o[0]}</button>`).join('');
const vaiPara = (i) => { marcaOcasiao(i); ['cima', 'baixo', 'pe'].forEach((o, k) => setTimeout(() => veste(o, ...LOOKS[i][k + 3].split(':'), k % 2 ? -1 : 1), k * 110)); };
$('#ocasioes').addEventListener('click', (e) => { const i = $$('#ocasioes button').indexOf(e.target.closest('button')); if (i >= 0) vaiPara(i); });
$('#trocas').innerHTML = [['cima', 20, 'de cima'], ['baixo', 56, 'de baixo'], ['pe', 89, 'do calçado']].map(([o, t, n]) => `<div style="top:${t}%"><button type="button" class="seta" data-o="${o}" data-l="-1" aria-label="Peça ${n} anterior">‹</button><button type="button" class="seta" data-o="${o}" data-l="1" aria-label="Próxima peça ${n}">›</button></div>`).join('');
$('#trocas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) troca(b.dataset.o, +b.dataset.l); });
let dedo = null; const espelho = $('#espelho');
espelho.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) dedo = [e.clientX, e.clientY]; });
addEventListener('pointerup', (e) => { if (!dedo) return; const d = e.clientX - dedo[0]; if (Math.abs(d) > 40) { const r = corpo.getBoundingClientRect(), y = (dedo[1] - r.top) / r.height; troca(y < .4 ? 'cima' : y < .8 ? 'baixo' : 'pe', d < 0 ? 1 : -1); } dedo = null; });
addEventListener('pointercancel', () => { dedo = null; puxa = null; });
$('#escolhas').addEventListener('click', (e) => { const b = e.target.closest('[data-ver]'); if (b) abreFicha(...look[b.dataset.ver]); });
$('#sorteia').onclick = () => { marcaOcasiao(-1); ['cima', 'baixo', 'pe'].forEach((o, k) => { const v = VARIA[o].filter(([a, c]) => a !== look[o][0] || c !== look[o][1]); setTimeout(() => veste(o, ...v[Math.floor(Math.random() * v.length)], k % 2 ? -1 : 1), k * 130); }); };
marcaOcasiao(0); LOOKS[0].slice(3).forEach((x, k) => veste(['cima', 'baixo', 'pe'][k], ...x.split(':')));
$('#look-sacola').onclick = () => { for (const o of ['cima', 'baixo', 'pe']) poe(...look[o], ''); abreSacola(); };

/* ---------- sacola ---------- */
let itens = []; try { itens = JSON.parse(localStorage.getItem('brim-sacola') || '[]').filter((i) => peca(i.id)?.cores.some((c) => c[0] === i.cor)); } catch { itens = []; }
const sacola = $('#sacola');
function guarda() { try { localStorage.setItem('brim-sacola', JSON.stringify(itens)); } catch { /* sem armazenamento, vale só nesta visita */ } $('#conta').textContent = itens.reduce((s, i) => s + i.q, 0); }
function poe(id, cor, tam) { const j = itens.find((i) => i.id === id && i.cor === cor && i.tam === tam); if (j) j.q++; else itens.push({ id, cor, tam, q: 1 }); guarda(); const b = $('.botao-sacola'); b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula'); }
function pintaSacola(falta = false) {
  const total = itens.reduce((s, i) => s + peca(i.id).preco * i.q, 0);
  sacola.innerHTML = `<button type="button" class="fecha" aria-label="Fechar">×</button><h2 id="sacola-nome">Sua sacola</h2>` + (itens.length ? `<ul>${itens.map((i, k) => { const p = peca(i.id); return `<li><img src="${foto(p, i.cor)}" alt=""><div><strong>${p.nome}</strong><p>${nomeCor(p, i.cor)}, ${reais(p.preco)}</p><div class="linha"><select data-k="${k}" aria-label="Tamanho de ${p.nome}" class="${falta && !i.tam ? 'falta' : ''}"><option value="">Tamanho</option>${p.tams.map((t) => `<option${t === i.tam ? ' selected' : ''}>${t}</option>`).join('')}</select><div class="qtd"><button type="button" data-q="-1" data-k="${k}" aria-label="Tirar uma ${p.nome}">−</button><span>${i.q}</span><button type="button" data-q="1" data-k="${k}" aria-label="Mais uma ${p.nome}">+</button></div></div></div></li>`; }).join('')}</ul><p class="linha total"><span>Total</span><strong>${reais(total)}</strong></p><p class="erro" role="alert">${falta ? 'Escolha o tamanho das peças marcadas.' : ''}</p><button type="button" class="botao cheio" data-manda>Mandar pedido no WhatsApp</button>` : '<p>Nada aqui ainda. Puxe a arara e escolha a primeira peça.</p><button type="button" class="botao cheio" data-ir>Ver as roupas</button>');
}
function abreSacola() { pintaSacola(); if (!sacola.open) sacola.showModal(); }
$('.botao-sacola').onclick = abreSacola;
sacola.addEventListener('change', (e) => { const s = e.target.closest('select'); if (!s) return; itens[s.dataset.k].tam = s.value; guarda(); s.classList.remove('falta'); });
sacola.addEventListener('click', (e) => {
  if (e.target === sacola && e.clientX < sacola.getBoundingClientRect().left || e.target.closest('.fecha')) return sacola.close();
  const q = e.target.closest('[data-q]'); if (q) { const i = itens[q.dataset.k]; i.q += +q.dataset.q; if (i.q < 1) itens.splice(q.dataset.k, 1); guarda(); pintaSacola(); }
  if (e.target.closest('[data-ir]')) { sacola.close(); $('#arara').scrollIntoView(); }
  if (e.target.closest('[data-manda]')) {
    if (itens.some((i) => !i.tam)) { pintaSacola(true); $('select.falta', sacola)?.focus(); return; }
    const base = location.origin + location.pathname;
    const t = `Olá, ${LOJA.nome}! Quero pedir:\n\n` + itens.map((i) => { const p = peca(i.id); return `${i.q}x ${p.nome}, ${nomeCor(p, i.cor)}, tamanho ${i.tam} (${reais(p.preco * i.q)})\n${base}?peca=${i.id}&cor=${i.cor}`; }).join('\n\n') + `\n\nTotal: ${reais(itens.reduce((s, i) => s + peca(i.id).preco * i.q, 0))}`;
    window.open(zap(t), '_blank', 'noopener');
  }
});
guarda(); $('#fala-loja').href = zap(`Olá, ${LOJA.nome}! Vi o site e quero tirar uma dúvida.`);
const q = new URLSearchParams(location.search); if (q.get('peca')) abreFicha(q.get('peca'), q.get('cor'));
