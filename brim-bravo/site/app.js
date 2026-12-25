import { LOJA, PECAS, FILTROS, LOOKS, SORTEIO, PANOS } from './dados.js';
import { criaBanner } from './banner.js';
import { criaTear } from './tear.js';
import { criaArara } from './arara3d.js';
import { criaPano } from './pano.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const peca = (id) => PECAS.find((p) => p.id === id);
const foto = (p, cor) => `assets/pecas/${p.id}-${cor}.webp?v=2`;
const nomeCor = (p, cor) => p.cores.find((c) => c[0] === cor)[1], hexCor = (p, cor) => p.cores.find((c) => c[0] === cor)[2];
const zap = (t) => `https://wa.me/${LOJA.whats}?text=${encodeURIComponent(t)}`;
// clareia a cor da peça para servir de fundo; peça escura entra em dose menor para não acinzentar
const mistura = (hex, forca) => { const k = parseInt(hex.slice(1, 3), 16) < 110 ? forca * .5 : forca; return '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + [226, 224, 218][(i - 1) / 2] * (1 - k)).toString(16).padStart(2, '0')).join(''); };
let tAviso; const avisa = (t) => { const a = $('#aviso'); a.textContent = t; a.classList.add('mostra'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('mostra'), 2600); };

/* ---------- abertura ---------- */
{ const b = criaBanner($('#banner')); window.__banner = b; if (!b) $('.abertura').classList.add('sem-gl'); }

/* ---------- do fio ao conjunto ---------- */
let conjunto = 0; const daVez = () => LOOKS[conjunto].slice(3).map((x) => { const [id, cor] = x.split(':'); return [peca(id), cor]; });
const amostras = $('#amostras');
const tear = criaTear($('#tear'), (i) => { [...amostras.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#trama').textContent = i < 0 ? '' : PANOS[daVez()[i][0].trama][2]; }); window.__tear = tear;
function tece() { const it = daVez(), curta = it[1][0].curta; tear?.veste([{ y: .03, h: it[0][0].alt / 100 }, { y: .365, h: it[1][0].alt / 100 }, { y: curta ? .63 : .785, h: .165 }].map((r, k) => ({ ...r, src: foto(...it[k]), pano: PANOS[it[k][0].trama][0], brilho: PANOS[it[k][0].trama][1] })));
  amostras.innerHTML = it.map(([p]) => `<button type="button" aria-pressed="false"><b>${p.trama}</b>${p.nome}</button>`).join(''); }
amostras.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; tear?.mira([...amostras.children].indexOf(b));
  if ($('#tear').getBoundingClientRect().top < 0) $('#tecido').scrollIntoView({ behavior: 'smooth' }); }; // no celular a roupa pode ter saído da tela
tece(); $('#outro').onclick = () => { conjunto = (conjunto + 1) % LOOKS.length; tece(); };

/* ---------- folga ---------- */
const FOLGA = [['No corpo', 'Peça um número a menos que o seu.'], ['Largo na medida', 'Peça o seu número de sempre. A modelagem já sai larga.'], ['Largo mesmo', 'Peça um número a mais e deixe a manga chegar no cotovelo.']];
let folgaEra = -1;
function pintaFolga() { const v = +$('#regua').value, i = v < 34 ? 0 : v < 72 ? 1 : 2; $('#folga-peca').style.setProperty('--w', (.8 + v * .0032).toFixed(3)); $('#folga-peca').style.setProperty('--h', (.92 + v * .0015).toFixed(3)); if (i !== folgaEra) { folgaEra = i; $('#folga-diz h3').textContent = FOLGA[i][0]; $('#folga-diz p').textContent = FOLGA[i][1]; } }
$('#regua').addEventListener('input', pintaFolga); pintaFolga(); $('#folga-ver').onclick = () => abreFicha('camiseta-over', 'preta');

/* ---------- arara ---------- */
const GANCHO = '<path d="M110 40V27c0-5 8-6 8-13 0-5-3.500-8-8-8s-8 3-8 7" fill="none" stroke="#6f757d" stroke-width="2.500" stroke-linecap="round"/>';
const CABIDE = { cima: GANCHO, baixo: GANCHO + '<path d="M52 41h116" stroke="#6f757d" stroke-width="4"/><path d="M68 40v17M152 40v17" stroke="#2a2c30" stroke-width="9"/>', pe: '' };
const lista = $('#cabides'); let filtro = 'tudo';
const botoesCor = (p, sel) => (p.cores.length > 1 ? p.cores.map((c) => `<button type="button" class="cor" data-cor="${c[0]}" aria-label="${p.nome} ${c[1]}" aria-pressed="${c[0] === sel}" style="--c:${c[2]}"></button>`).join('') : '');
const arara = criaArara($('#arara3d'), lista, (li) => { const p = li && peca(li.dataset.id); $('#legenda').innerHTML = p ? `<strong>${p.nome}</strong><p>${botoesCor(p, li.dataset.cor)}<span>${nomeCor(p, li.dataset.cor)}</span><b>${reais(p.preco)}</b></p><button type="button" class="botao cheio" data-ver>Ver esta peça</button>` : ''; $$('#filtros button').forEach((b) => b.classList.toggle('agora', !!p && filtro === 'tudo' && b.dataset.f === p.tipo)); });
if (arara) $('.arara').classList.add('tresd');
function montaArara() {
  const cats = FILTROS.filter(([id]) => id !== 'tudo' && (filtro === 'tudo' || id === filtro)); let n = 0;
  lista.innerHTML = cats.map(([id, nome]) => { const itens = PECAS.filter((p) => p.tipo === id).flatMap((p) => p.cores.map((c) => [p, c])); return (itens.length ? `<li class="separa"><h3>${nome}</h3></li>` : '') + itens.map(([p, c]) => `<li data-id="${p.id}" data-cor="${c[0]}"><button type="button" class="pendura ${p.onde}${p.curta ? ' curta' : ''}" aria-label="Ver ${p.nome}, ${c[1]}, ${reais(p.preco)}"><span class="vao"><svg viewBox="0 0 220 130" aria-hidden="true">${CABIDE[p.onde]}</svg><img src="${foto(p, c[0])}" alt="" ${n++ > 4 ? 'loading="lazy"' : ''}></span></button><h4>${p.nome}</h4><p class="tom">${c[1]}</p><p class="preco">${reais(p.preco)}</p></li>`).join(''); }).join('');
  giro = $$('.pendura', lista).map((el, i) => ({ el, a: 0, v: (i % 2 ? 1 : -1) * .7 })); lista.scrollLeft = 0; antes = 0;
  if (arara) { giro = []; arara.monta($$('li[data-id]', lista).map((li) => { const p = peca(li.dataset.id); return { li, src: foto(p, li.dataset.cor), onde: p.onde, alt: p.onde === 'pe' ? 29 : p.alt }; })); } else balanca();
}
$('#filtros').innerHTML = FILTROS.map(([id, n]) => `<button type="button" data-f="${id}" aria-pressed="${id === filtro}">${n}</button>`).join('');
$('#filtros').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; filtro = b.dataset.f; $$('#filtros button').forEach((x) => x.setAttribute('aria-pressed', x === b)); montaArara(); });
let giro = [], antes = 0, girando = false;
function balanca() { if (!girando) { girando = true; requestAnimationFrame(passoGiro); } }
function passoGiro() {
  const s = lista.scrollLeft, d = s - antes; antes = s; let vivo = Math.abs(d) > .1;
  giro.forEach((g, i) => { g.v += d * .006 * (1 + (i % 3) * .18) - g.a * .022; g.v *= .955; g.a = Math.max(-7, Math.min(7, g.a + g.v)); if (Math.abs(g.v) + Math.abs(g.a) > .03) vivo = true; else g.a = g.v = 0; g.el.style.transform = g.a ? `rotate(${g.a.toFixed(2)}deg)` : ''; });
  if (vivo) requestAnimationFrame(passoGiro); else girando = false;
}
lista.addEventListener('scroll', balanca, { passive: true });
lista.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || puxa) return; const p = e.target.closest('.pendura'); if (!p || p.contains(e.relatedTarget)) return; const g = giro.find((x) => x.el === p); if (g) { g.v += e.movementX >= 0 ? -.4 : .4; balanca(); } });
let puxa = null, arrastou = false;
lista.addEventListener('pointerdown', (e) => { arrastou = false; if (e.pointerType === 'mouse' && e.button === 0) puxa = { x: e.clientX, s: lista.scrollLeft, v: 0, u: e.clientX }; });
addEventListener('pointermove', (e) => { if (!puxa) return; const d = e.clientX - puxa.x; if (Math.abs(d) > 6) { arrastou = true; lista.classList.add('puxando'); } if (arrastou) { lista.scrollLeft = puxa.s - d; puxa.v = e.clientX - puxa.u; puxa.u = e.clientX; } });
addEventListener('pointerup', () => { if (!puxa) return; let v = puxa.v; puxa = null; lista.classList.remove('puxando'); const solto = () => { if (Math.abs(v) < .6 || puxa) return; lista.scrollLeft -= v; v *= .94; requestAnimationFrame(solto); }; if (arrastou) solto(); });
lista.addEventListener('dragstart', (e) => e.preventDefault());
$('#legenda').onclick = (e) => { const li = arara?.frente(); const c = e.target.closest('[data-cor]'); if (li && c) return arara.cor(li.dataset.id, c.dataset.cor); if (li && e.target.closest('[data-ver]')) abreFicha(li.dataset.id, li.dataset.cor); };
lista.addEventListener('click', (e) => {
  if (arrastou) { arrastou = false; return; }
  if (arara && !lista.classList.contains('grade') && e.detail) { const li = arara.em(e.clientX); if (!li) return; if (li === arara.frente()) abreFicha(li.dataset.id, li.dataset.cor); else arara.centra(li); return; } // de lado: vem para a frente; de frente: abre
  const li = e.target.closest('li[data-id]'); if (li && e.target.closest('.pendura')) abreFicha(li.dataset.id, li.dataset.cor);
});
$('#vai').onclick = () => arara ? arara.anda(1) : lista.scrollBy({ left: lista.clientWidth * .7, behavior: 'smooth' }); $('#volta').onclick = () => arara ? arara.anda(-1) : lista.scrollBy({ left: -lista.clientWidth * .7, behavior: 'smooth' });
$('#grade').onclick = () => { const g = lista.classList.toggle('grade'); $('#grade').setAttribute('aria-pressed', g); $('#grade').textContent = g ? 'Ver na arara' : 'Ver tudo em grade'; $('.arara').classList.toggle('em-grade', g); lista.scrollLeft = 0; arara?.liga(!g); $('#arara').scrollIntoView(); };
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
const pano = criaPano(corpo, $('#espelho'));
const LUGAR = { cima: [3, 36], baixo: [36.5, 43], pe: [78.5, 16.5] }; // topo e altura, em % do espelho
function veste(onde, id, cor, lado = 1) {
  const p = peca(id); look[onde] = [id, cor];
  $$(`img[data-onde=${onde}]`, corpo).forEach((v) => { v.style.setProperty('--para', lado > 0 ? '-170%' : '70%'); v.className = 'sai'; setTimeout(() => v.remove(), 350); });
  const im = new Image(); im.src = foto(p, cor); im.alt = `${p.nome} ${nomeCor(p, cor)}`; im.dataset.onde = onde; im.className = lado > 0 ? 'entra-d' : 'entra-e'; im.draggable = false;
  const curta = peca(look.baixo?.[0])?.curta; const [t, h] = [LUGAR[onde][0], p.alt || LUGAR[onde][1]];
  im.style.cssText = `top:${t}%;height:${h}%;z-index:${{ pe: 1, baixo: 2, cima: 3 }[onde]}`; corpo.append(im); pano?.entra(im, lado);
  const pe = $$('img[data-onde=pe]:not(.sai)', corpo)[0]; if (pe) { pe.style.transition = 'top .5s'; pe.style.top = (curta ? 63 : LUGAR.pe[0]) + '%'; }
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
  if ($('#look-nome').textContent !== n || !$('#letreiro').innerHTML) $('#letreiro').innerHTML = Array.from({ length: 4 }, () => `<p>${`<span>${n}</span>`.repeat(8)}</p>`).join('');
  $('#look-nome').textContent = n; $('#look-frase').textContent = f; if (c) $('#provador').style.setProperty('--look', c);
}
function troca(onde, lado) { const v = VARIA[onde], i = v.findIndex(([a, b]) => a === look[onde][0] && b === look[onde][1]); veste(onde, ...v[(i + lado + v.length) % v.length], lado); marcaOcasiao(-1); }
$('#ocasioes').innerHTML = LOOKS.map((o) => `<button type="button" aria-pressed="false">${o[0]}</button>`).join('');
const vaiPara = (i) => { marcaOcasiao(i); ['cima', 'baixo', 'pe'].forEach((o, k) => setTimeout(() => veste(o, ...LOOKS[i][k + 3].split(':'), k % 2 ? -1 : 1), k * 110)); };
$('#ocasioes').addEventListener('click', (e) => { const i = $$('#ocasioes button').indexOf(e.target.closest('button')); if (i >= 0) vaiPara(i); });
$('#trocas').innerHTML = [['cima', 20, 'de cima'], ['baixo', 56, 'de baixo'], ['pe', 89, 'do calçado']].map(([o, t, n]) => `<div style="top:${t}%"><button type="button" class="seta" data-o="${o}" data-l="-1" aria-label="Peça ${n} anterior">‹</button><button type="button" class="seta" data-o="${o}" data-l="1" aria-label="Próxima peça ${n}">›</button></div>`).join('');
$('#trocas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) troca(b.dataset.o, +b.dataset.l); });
let dedo = null; const espelho = $('#espelho');
espelho.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) dedo = [e.clientX, e.clientY, e.timeStamp]; });
addEventListener('pointerup', (e) => { if (!dedo) return; const d = e.clientX - dedo[0]; if (Math.abs(d) > 40 && e.timeStamp - dedo[2] < 280) { const r = corpo.getBoundingClientRect(), y = (dedo[1] - r.top) / r.height; troca(y < .4 ? 'cima' : y < .8 ? 'baixo' : 'pe', d < 0 ? 1 : -1); } dedo = null; });
addEventListener('pointercancel', () => { dedo = null; puxa = null; });
$('#escolhas').addEventListener('click', (e) => { const b = e.target.closest('[data-ver]'); if (b) abreFicha(...look[b.dataset.ver]); });
let monte = []; // embaralha todos os conjuntos e só repete depois de mostrar o último
$('#sorteia').onclick = () => { const agora = ['cima', 'baixo', 'pe'].map((o) => look[o].join(':')).join(); if (!monte.length) monte = SORTEIO.map((s) => [Math.random(), s]).sort((p, q) => p[0] - q[0]).map((p) => p[1]); if (monte.at(-1).slice(0, 3).join() === agora) monte.unshift(monte.pop()); const s = monte.pop(); marcaOcasiao(-1); $('#look-nome').textContent = 'Look sorteado'; $('#look-frase').textContent = s[3]; ['cima', 'baixo', 'pe'].forEach((o, k) => setTimeout(() => veste(o, ...s[k].split(':'), k % 2 ? -1 : 1), k * 130)); };
marcaOcasiao(0); LOOKS[0].slice(3).forEach((x, k) => veste(['cima', 'baixo', 'pe'][k], ...x.split(':')));
$('#look-sacola').onclick = () => { for (const o of ['cima', 'baixo', 'pe']) poe(...look[o], ''); abreSacola(); };

/* ---------- sacola ---------- */
let itens = []; try { itens = JSON.parse(localStorage.getItem('brim-sacola') || '[]').filter((i) => peca(i.id)?.cores.some((c) => c[0] === i.cor)); } catch { itens = []; }
const sacola = $('#sacola');
function guarda() { try { localStorage.setItem('brim-sacola', JSON.stringify(itens)); } catch { /* sem armazenamento, vale só nesta visita */ } $('#conta').textContent = itens.reduce((s, i) => s + i.q, 0); }
function poe(id, cor, tam) { const j = itens.find((i) => i.id === id && i.cor === cor && i.tam === tam); if (j) j.q++; else itens.push({ id, cor, tam, q: 1 }); guarda(); const b = $('.botao-sacola'); b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula'); }
function pintaSacola(falta = false) {
  const total = itens.reduce((s, i) => s + peca(i.id).preco * i.q, 0);
  sacola.innerHTML = `<button type="button" class="fecha" aria-label="Fechar">×</button><h2 id="sacola-nome">Sua sacola</h2>` + (itens.length ? `<ul>${itens.map((i, k) => { const p = peca(i.id); return `<li><img src="${foto(p, i.cor)}" alt=""><div><strong>${p.nome}</strong><p>${nomeCor(p, i.cor)}, ${reais(p.preco)}</p><div class="linha"><select data-k="${k}" aria-label="Tamanho de ${p.nome}" class="${falta && !i.tam ? 'falta' : ''}"><option value="">Tamanho</option>${p.tams.map((t) => `<option${t === i.tam ? ' selected' : ''}>${t}</option>`).join('')}</select><div class="qtd"><button type="button" data-q="-1" data-k="${k}" aria-label="Tirar uma ${p.nome}">−</button><span>${i.q}</span><button type="button" data-q="1" data-k="${k}" aria-label="Mais uma ${p.nome}">+</button></div></div></div></li>`; }).join('')}</ul><p class="linha total"><span>Total</span><strong>${reais(total)}</strong></p><p class="erro" role="alert">${falta ? 'Escolha o tamanho das peças marcadas.' : ''}</p><button type="button" class="botao cheio" data-manda>Mandar pedido no WhatsApp</button>` : '<p>Nada aqui ainda. Abra a coleção e escolha a primeira peça.</p><button type="button" class="botao cheio" data-ir>Ver as roupas</button>');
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
