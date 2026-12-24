// A rua desenhada por código. Espaço de 2000 x 1000. modo: tarde | noite | dia
export const LARG = 2000, ALT = 1000, CHAO = 770;
const FONTE = '"Bricolage Grotesque", system-ui, sans-serif';
export const ACHADOS = [
  { id: 'gato', x: 812, y: 402, nome: 'o gato no telhado' },
  { id: 'pipa', x: 960, y: 262, nome: 'a pipa presa no fio' },
  { id: 'onibus', x: 1545, y: 646, nome: 'para onde vai o ônibus' },
];
export function luzes(modo) {
  if (modo === 'dia') return [];
  const l = [];
  for (const x of [165, 745, 1330, 1880]) l.push({ x, y: 498, r: 15, c: '255,206,110' });
  for (let f = 0; f < 4; f++) for (let i = 1; i < 12; i++) { const t = i / 12, x = 165 + f * 575 + t * 575, y = 470 + 4 * 46 * t * (1 - t); l.push({ x: Math.min(x, 1995), y, r: 7, c: ['255,214,92', '255,120,96', '120,205,255', '255,240,200'][(i + f) % 4] }); }
  l.push({ x: 1431, y: 733, r: 11, c: '255,244,210' }, { x: 1785, y: 716, r: 8, c: '255,60,50' });
  return l;
}
function sorteio(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const P = {
  tarde: { ceu: ['#0a2a9c', '#2467dc', '#7fb4ee', '#ffd58a'], morro: '#2b5cb4', morro2: '#1f469a', sombra: .3, rua: ['#33457f', '#1a2557'], aceso: 1, tinta: 'rgba(16,28,110,.26)' },
  noite: { ceu: ['#030a30', '#071a5c', '#0f2f86', '#2350a5'], morro: '#0b1f5c', morro2: '#081747', sombra: .45, rua: ['#1c2857', '#0c1433'], aceso: 1, tinta: 'rgba(4,10,60,.56)' },
  dia: { ceu: ['#1f7fe8', '#58a9f5', '#a6d5fb', '#e6f5ff'], morro: '#6aa67c', morro2: '#4d8e66', sombra: .16, rua: ['#9aa0a8', '#777e88'], aceso: 0, tinta: null },
};
const CASAS = [
  { x: 0, w: 215, h: 250, c: '#e8b23a', d: '#fff3cf', t: 'reta' },
  { x: 215, w: 190, h: 300, c: '#e2705a', d: '#ffe6d6', t: 'escada', placa: 'ARMARINHO' },
  { x: 405, w: 245, h: 262, c: '#3f9f8a', d: '#dff5ea', t: 'curva', placa: 'PADARIA', toldo: ['#d8412f', '#fff6e6'] },
  { x: 650, w: 240, h: 338, c: '#f0d9a8', d: '#ffffff', t: 'reta', andar: 1 },
  { x: 890, w: 180, h: 258, c: '#d5588a', d: '#ffe3ee', t: 'bico' },
  { x: 1290, w: 230, h: 300, c: '#3a7bd0', d: '#e4f0ff', t: 'curva', placa: 'FARMÁCIA', toldo: ['#1f8a4c', '#f3fff6'] },
  { x: 1520, w: 235, h: 262, c: '#ef9a3d', d: '#fff0d8', t: 'escada', placa: 'SORVETE' },
  { x: 1755, w: 245, h: 318, c: '#5aa35b', d: '#ecffe9', t: 'bico', andar: 1 },
];
function ret(x, a, b, w, h, r = 0) { x.beginPath(); x.roundRect(a, b, w, h, r); }
function platibanda(x, c, topo) {
  const { x: a, w } = c, b = CHAO; x.beginPath(); x.moveTo(a, b); x.lineTo(a, topo);
  if (c.t === 'escada') { const p = w / 6; x.lineTo(a, topo); x.lineTo(a + p, topo); x.lineTo(a + p, topo - 22); x.lineTo(a + 2 * p, topo - 22); x.lineTo(a + 2 * p, topo - 44); x.lineTo(a + 4 * p, topo - 44); x.lineTo(a + 4 * p, topo - 22); x.lineTo(a + 5 * p, topo - 22); x.lineTo(a + 5 * p, topo); }
  if (c.t === 'curva') { x.lineTo(a + w * .2, topo); x.quadraticCurveTo(a + w * .26, topo - 42, a + w * .5, topo - 44); x.quadraticCurveTo(a + w * .74, topo - 42, a + w * .8, topo); }
  if (c.t === 'bico') { x.lineTo(a + w * .12, topo); x.lineTo(a + w * .5, topo - 52); x.lineTo(a + w * .88, topo); }
  x.lineTo(a + w, topo); x.lineTo(a + w, b); x.closePath();
}
function janela(x, a, b, w, h, d, p, arco, k) {
  x.fillStyle = d; if (arco) { x.beginPath(); x.moveTo(a - 7, b + h + 5); x.lineTo(a - 7, b); x.arc(a + w / 2, b, w / 2 + 7, Math.PI, 0); x.lineTo(a + w + 7, b + h + 5); x.fill(); } else { ret(x, a - 7, b - 7, w + 14, h + 12); x.fill(); }
  const ac = p.aceso && k % 3 !== 1; const g = x.createLinearGradient(0, b, 0, b + h); if (ac) { g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#ffb545'); } else { g.addColorStop(0, p.aceso ? '#274a92' : '#4a86b8'); g.addColorStop(1, p.aceso ? '#16306c' : '#9fd0ea'); }
  x.fillStyle = g; if (arco) { x.beginPath(); x.moveTo(a, b + h); x.lineTo(a, b); x.arc(a + w / 2, b, w / 2, Math.PI, 0); x.lineTo(a + w, b + h); x.fill(); } else x.fillRect(a, b, w, h);
  x.strokeStyle = d; x.lineWidth = 4; x.beginPath(); x.moveTo(a + w / 2, b - (arco ? w / 2 : 0)); x.lineTo(a + w / 2, b + h); x.moveTo(a, b + h * .45); x.lineTo(a + w, b + h * .45); x.stroke();
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(a - 9, b + h + 5, w + 18, 5);
}
function porta(x, a, w, h, cor, d) {
  const b = CHAO - h; x.fillStyle = d; x.fillRect(a - 8, b - 8, w + 16, h + 8); x.fillStyle = cor; x.fillRect(a, b, w, h);
  x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 3; x.strokeRect(a + 1, b + 1, w / 2 - 1, h); x.strokeRect(a + w / 2, b + 1, w / 2 - 1, h);
  for (const s of [0, 1]) for (const t of [.08, .55]) x.strokeRect(a + 7 + s * w / 2, b + h * t, w / 2 - 14, h * .36);
  x.fillStyle = '#ffd45e'; x.beginPath(); x.arc(a + w / 2 + 7, b + h * .52, 3, 0, 7); x.fill();
}
function planta(x, a, b, s, e) { x.fillStyle = '#b5532f'; x.beginPath(); x.moveTo(a - 13 * s, b - 26 * s); x.lineTo(a + 13 * s, b - 26 * s); x.lineTo(a + 9 * s, b); x.lineTo(a - 9 * s, b); x.fill(); x.fillStyle = e; for (let i = -3; i <= 3; i++) { x.beginPath(); x.ellipse(a + i * 6 * s, b - 42 * s + Math.abs(i) * 4 * s, 5 * s, 20 * s, i * .32, 0, 7); x.fill(); } }

export function desenhaRua(x, modo = 'tarde') {
  const p = P[modo], r = sorteio(42); x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  let g = x.createLinearGradient(0, 0, 0, 640); p.ceu.forEach((c, i) => g.addColorStop([0, .42, .74, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, LARG, ALT);
  if (modo === 'noite' || modo === 'tarde') for (let i = 0; i < 110; i++) { x.fillStyle = `rgba(255,255,255,${(.25 + r() * .7) * (modo === 'tarde' ? .55 : 1)})`; x.beginPath(); x.arc(r() * LARG, r() * (modo === 'tarde' ? 210 : 420), .8 + r() * 1.5, 0, 7); x.fill(); }
  if (modo === 'dia') { x.fillStyle = 'rgba(255,255,255,.9)'; for (const [a, b, s] of [[330, 150, 1], [960, 90, .8], [1590, 190, 1.2]]) { x.beginPath(); for (const [u, v, k] of [[-70, 0, 34], [-30, -22, 44], [22, -30, 50], [68, -6, 38], [0, 8, 40]]) { x.moveTo(a + u * s + k * s, b + v * s); x.arc(a + u * s, b + v * s, k * s, 0, 7); } x.fill(); } }
  else { x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(1640, 170, 42, 0, 7); x.fill(); x.fillStyle = modo === 'noite' ? '#061854' : '#1741ae'; x.beginPath(); x.arc(1660, 158, 38, 0, 7); x.fill(); }
  // serras
  for (const [cor, b, amp, f] of [[p.morro, 560, 46, .0042], [p.morro2, 600, 34, .0071]]) { x.fillStyle = cor; x.beginPath(); x.moveTo(0, ALT); for (let a = 0; a <= LARG; a += 10) x.lineTo(a, b - amp * Math.sin(a * f + 1) - amp * .5 * Math.sin(a * f * 2.7)); x.lineTo(LARG, ALT); x.fill(); }
  // igreja
  const I = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  I(1078, 470, 204, 300, '#f7f0e0'); x.fillStyle = '#f7f0e0'; x.beginPath(); x.moveTo(1078, 470); x.quadraticCurveTo(1130, 455, 1140, 410); x.lineTo(1220, 410); x.quadraticCurveTo(1230, 455, 1282, 470); x.fill();
  I(1138, 270, 84, 200, '#fbf6ea'); x.fillStyle = '#2f6bd3'; x.beginPath(); x.moveTo(1130, 272); x.lineTo(1180, 176); x.lineTo(1230, 272); x.fill();
  x.strokeStyle = '#ffd45e'; x.lineWidth = 5; x.beginPath(); x.moveTo(1180, 178); x.lineTo(1180, 140); x.moveTo(1168, 152); x.lineTo(1192, 152); x.stroke();
  for (const [a, b, w] of [[1072, 466, 216], [1132, 268, 96], [1132, 404, 96]]) I(a, b, w, 9, '#2f6bd3');
  x.fillStyle = '#fff'; x.beginPath(); x.arc(1180, 322, 30, 0, 7); x.fill(); x.strokeStyle = '#14307c'; x.lineWidth = 4; x.stroke(); x.lineWidth = 3; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; x.beginPath(); x.moveTo(1180 + Math.cos(t) * 23, 322 + Math.sin(t) * 23); x.lineTo(1180 + Math.cos(t) * 27, 322 + Math.sin(t) * 27); x.stroke(); }
  x.lineWidth = 4; x.beginPath(); x.moveTo(1180, 322); x.lineTo(1180, 302); x.moveTo(1180, 322); x.lineTo(1193, 332); x.stroke();
  janela(x, 1163, 378, 34, 20, '#2f6bd3', p, 1, 0); janela(x, 1106, 560, 34, 60, '#2f6bd3', p, 1, 2); janela(x, 1220, 560, 34, 60, '#2f6bd3', p, 1, 3);
  x.fillStyle = '#2f6bd3'; x.beginPath(); x.moveTo(1144, CHAO); x.lineTo(1144, 650); x.arc(1180, 650, 36, Math.PI, 0); x.lineTo(1216, CHAO); x.fill(); x.fillStyle = p.aceso ? '#ffcf6b' : '#6b3f22'; x.beginPath(); x.moveTo(1152, CHAO); x.lineTo(1152, 652); x.arc(1180, 652, 28, Math.PI, 0); x.lineTo(1208, CHAO); x.fill();
  // casas
  CASAS.forEach((c, i) => {
    const topo = CHAO - c.h; platibanda(x, c, topo); x.fillStyle = c.c; x.fill();
    x.save(); x.clip(); g = x.createLinearGradient(c.x, 0, c.x + c.w, 0); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, `rgba(0,0,40,${p.sombra * .5})`); x.fillStyle = g; x.fillRect(c.x, 0, c.w, ALT);
    x.fillStyle = 'rgba(0,0,0,.05)'; for (let k = 0; k < 60; k++) x.fillRect(c.x + r() * c.w, topo + r() * c.h, 5 + r() * 22, 2); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(c.x, CHAO - 34, c.w, 34); x.restore();
    x.strokeStyle = c.d; x.lineWidth = 7; platibanda(x, c, topo); x.save(); x.clip(); x.stroke(); x.restore();
    x.fillStyle = c.d; x.fillRect(c.x - 2, topo + 14, c.w + 4, 8); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(c.x, topo + 22, c.w, 6);
    if (c.t !== 'reta') { x.fillStyle = c.d; x.beginPath(); x.arc(c.x + c.w / 2, topo - 8, 11, 0, 7); x.fill(); } else for (let k = 0; k < 7; k++) { x.fillStyle = c.d; x.beginPath(); x.moveTo(c.x + c.w * (k + .5) / 7, topo - 2 + 6); x.arc(c.x + c.w * (k + .5) / 7, topo + 4, 7, 0, 7); x.fill(); }
    const m = c.x + c.w / 2;
    if (c.andar) { for (const k of [.24, .5, .76]) janela(x, c.x + c.w * k - 19, topo + 62, 38, 56, c.d, p, 1, i + k * 10 | 0); x.fillStyle = c.d; x.fillRect(c.x, topo + 142, c.w, 7); }
    if (c.placa) {
      const y = topo + 38; x.fillStyle = ['#12309a', '#8d1f2c', '#0f6b43'][i % 3]; ret(x, c.x + 16, y, c.w - 32, 40, 5); x.fill(); x.strokeStyle = '#ffe07a'; x.lineWidth = 2.5; x.stroke();
      x.fillStyle = '#fff'; x.font = `800 27px ${FONTE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.placa, m, y + 22, c.w - 50);
      const vy = CHAO - 142, vx = c.x + 24, vw = c.w * .5; x.fillStyle = c.d; x.fillRect(vx - 7, vy - 7, vw + 14, 104); g = x.createLinearGradient(0, vy, 0, vy + 90); g.addColorStop(0, p.aceso ? '#ffe9a6' : '#bfe3f3'); g.addColorStop(1, p.aceso ? '#ffbc50' : '#7fb8d3'); x.fillStyle = g; x.fillRect(vx, vy, vw, 90);
      x.fillStyle = 'rgba(120,60,20,.75)'; for (const t of [38, 78]) { x.fillRect(vx, vy + t, vw, 4); for (let k = 0; k < 6; k++) { x.fillStyle = ['#a5531d', '#c6353a', '#2a7d56', '#28509c'][(k + i) % 4]; ret(x, vx + 8 + k * (vw - 16) / 6, vy + t - 14 - (k % 3) * 5, (vw - 16) / 6 - 5, 14 + (k % 3) * 5, 3); x.fill(); } x.fillStyle = 'rgba(120,60,20,.75)'; }
      porta(x, c.x + c.w - 72, 50, 122, '#7a3e1d', c.d);
      if (c.toldo) { const ty = CHAO - 172, n = 9, tw = (c.w - 20) / n; for (let k = 0; k < n; k++) { x.fillStyle = c.toldo[k % 2]; x.beginPath(); x.moveTo(c.x + 18 + k * (tw - 1.8), ty - 12); x.lineTo(c.x + 18 + (k + 1) * (tw - 1.8), ty - 12); x.lineTo(c.x + 10 + (k + 1) * tw, ty + 24); x.arc(c.x + 10 + (k + .5) * tw, ty + 24, tw / 2, 0, Math.PI); x.closePath(); x.fill(); } }
    } else { porta(x, m - 26, 52, 130, i % 2 ? '#1f4d9c' : '#7a3e1d', c.d); janela(x, c.x + 26, CHAO - 126, 38, 58, c.d, p, 0, i); janela(x, c.x + c.w - 64, CHAO - 126, 38, 58, c.d, p, 0, i + 1); }
  });
  if (p.tinta) { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = p.tinta; x.fillRect(0, 0, LARG, ALT); x.restore(); }
  // gato na platibanda
  x.fillStyle = '#23180f'; x.beginPath(); x.ellipse(812, 418, 17, 21, 0, 0, 7); x.fill(); x.beginPath(); x.arc(806, 392, 13, 0, 7); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(806 + s * 12, 392); x.lineTo(806 + s * 11, 374); x.lineTo(806 + s * 2, 382); x.fill(); }
  x.strokeStyle = '#23180f'; x.lineWidth = 6; x.beginPath(); x.moveTo(826, 432); x.quadraticCurveTo(852, 436, 846, 408); x.stroke(); x.fillStyle = '#ffe34d'; for (const s of [-5, 5]) { x.beginPath(); x.ellipse(806 + s, 391, 2.6, 3.4, 0, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.beginPath(); x.ellipse(808, 414, 6, 9, 0, 0, 7); x.fill();
  // calçada e rua de paralelepípedo
  x.fillStyle = modo === 'dia' ? '#d9d4c8' : modo === 'noite' ? '#37447a' : '#6a7cb5'; x.fillRect(0, CHAO, LARG, 34); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, CHAO + 32, LARG, 6);
  g = x.createLinearGradient(0, CHAO + 36, 0, ALT); g.addColorStop(0, p.rua[0]); g.addColorStop(1, p.rua[1]); x.fillStyle = g; x.fillRect(0, CHAO + 38, LARG, ALT);
  for (let f = 0, y = CHAO + 40; y < ALT; f++) { const h = 10 + f * 2.2, w = 26 + f * 5; for (let a = -((f % 2) * w / 2); a < LARG; a += w) { const v = r(); x.fillStyle = v > .5 ? `rgba(255,255,255,${(v - .5) * .16})` : `rgba(0,0,0,${v * .22})`; ret(x, a + 1.5, y + 1.5, w - 3, h - 3, 3); x.fill(); } y += h; }
  // fio, bandeirolas de luz e postes
  const D = LARG; x.strokeStyle = 'rgba(10,16,50,.8)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 300); x.quadraticCurveTo(620, 340, 1232, 262); x.quadraticCurveTo(1640, 322, D, 280); x.stroke();
  x.beginPath(); for (let f = -1; f < 4; f++) { const a = 165 + f * 575; x.moveTo(a, 470); x.quadraticCurveTo(a + 287, 562, a + 575, 470); } x.stroke();
  for (const a of [165, 745, 1330, 1880]) { x.fillStyle = '#121a3c'; x.fillRect(a - 5, 462, 10, 320); x.fillRect(a - 12, 756, 24, 28); x.fillRect(a - 22, 476, 44, 6); x.beginPath(); x.moveTo(a - 17, 518); x.lineTo(a + 17, 518); x.lineTo(a + 11, 482); x.lineTo(a - 11, 482); x.fill(); x.fillStyle = p.aceso ? '#fff0b8' : '#e8eef4'; x.fillRect(a - 10, 486, 20, 28); }
  for (const l of luzes(modo)) if (l.r === 7) { x.fillStyle = `rgb(${l.c})`; x.beginPath(); x.ellipse(l.x, l.y + 5, 5, 7, 0, 0, 7); x.fill(); x.fillStyle = '#121a3c'; x.fillRect(l.x - 3, l.y - 4, 6, 5); }
  // pipa
  x.save(); x.translate(960, 262); x.rotate(.35); x.fillStyle = '#ff4f3d'; x.beginPath(); x.moveTo(0, -36); x.lineTo(24, 0); x.lineTo(0, 40); x.lineTo(-24, 0); x.fill(); x.fillStyle = '#ffe34d'; x.beginPath(); x.moveTo(0, -36); x.lineTo(24, 0); x.lineTo(0, 0); x.lineTo(0, 40); x.lineTo(-24, 0); x.lineTo(0, 0); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 40); x.bezierCurveTo(26, 66, -22, 84, 8, 118); x.stroke(); x.fillStyle = '#7fe0ff'; for (const [a, b] of [[6, 62], [-2, 88], [6, 112]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a - 11, b - 6); x.lineTo(a - 11, b + 6); x.moveTo(a, b); x.lineTo(a + 11, b - 6); x.lineTo(a + 11, b + 6); x.fill(); } x.restore();
  for (const [a, s] of [[232, .9], [636, 1], [1068, 1.1], [1290, 1.1], [1768, .9]]) planta(x, a, CHAO + 12, s, modo === 'dia' ? '#2f8b4c' : '#1c6b52');
  onibus(x, 1400, 610, p); bicicleta(x, 480, 868, p);
  // luz no chão
  if (p.aceso) { x.save(); x.globalCompositeOperation = 'lighter'; for (const l of luzes(modo)) if (l.r > 10) { g = x.createRadialGradient(l.x, l.y, 2, l.x, l.y, 130); g.addColorStop(0, `rgba(${l.c},.55)`); g.addColorStop(.25, `rgba(${l.c},.16)`); g.addColorStop(1, `rgba(${l.c},0)`); x.fillStyle = g; x.fillRect(l.x - 130, l.y - 130, 260, 260); x.save(); x.translate(l.x, 880); x.scale(1, .3); g = x.createRadialGradient(0, 0, 0, 0, 0, 190); g.addColorStop(0, `rgba(${l.c},.34)`); g.addColorStop(1, `rgba(${l.c},0)`); x.fillStyle = g; x.fillRect(-200, -200, 400, 400); x.restore(); } x.restore(); }
  x.restore();
}
function onibus(x, a, b, p) {
  const w = 400, h = 200; x.fillStyle = 'rgba(0,0,20,.35)'; x.beginPath(); x.ellipse(a + w / 2, b + h + 36, w * .54, 15, 0, 0, 7); x.fill();
  x.fillStyle = '#f5f7ff'; ret(x, a, b, w, h + 6, [26, 18, 10, 10]); x.fill(); x.fillStyle = '#1747d1'; ret(x, a, b + 128, w, h - 122, [0, 0, 10, 10]); x.fill(); x.fillStyle = '#ffe000'; x.fillRect(a, b + 122, w, 10);
  x.fillStyle = '#101833'; ret(x, a + 60, b + 14, 170, 40, 5); x.fill(); x.fillStyle = '#ffd21f'; x.font = `800 25px ${FONTE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('27 CENTRO', a + 145, b + 35);
  const g = x.createLinearGradient(0, b + 60, 0, b + 118); g.addColorStop(0, p.aceso ? '#fff0b4' : '#9fd1ee'); g.addColorStop(1, p.aceso ? '#ffd066' : '#6aa9cf');
  x.fillStyle = g; ret(x, a + 8, b + 60, 48, 72, [16, 4, 4, 4]); x.fill(); for (let i = 0; i < 4; i++) { ret(x, a + 128 + i * 64, b + 62, 56, 52, 6); x.fill(); }
  x.fillStyle = '#26345f'; ret(x, a + 66, b + 62, 50, h - 62, 5); x.fill(); x.fillStyle = g; ret(x, a + 71, b + 68, 18, 112, 3); x.fill(); ret(x, a + 93, b + 68, 18, 112, 3); x.fill();
  x.fillStyle = 'rgba(40,24,18,.8)'; for (const i of [0, 1, 3]) { const c = a + 156 + i * 64; x.beginPath(); x.arc(c, b + 88, 11, 0, 7); x.fill(); ret(x, c - 16, b + 99, 32, 15, [9, 9, 0, 0]); x.fill(); }
  for (const c of [a + 154, a + 326]) { x.fillStyle = '#0c1230'; x.beginPath(); x.arc(c, b + h + 6, 32, 0, 7); x.fill(); x.fillStyle = '#c9d2ea'; x.beginPath(); x.arc(c, b + h + 6, 15, 0, 7); x.fill(); x.fillStyle = '#5a6794'; x.beginPath(); x.arc(c, b + h + 6, 5, 0, 7); x.fill(); }
  x.fillStyle = p.aceso ? '#fffbe2' : '#dfe8f0'; x.beginPath(); x.ellipse(a + 14, b + 160, 7, 12, 0, 0, 7); x.fill(); x.fillStyle = '#ff3b30'; ret(x, a + w - 11, b + 144, 8, 24, 3); x.fill();
}
function bicicleta(x, a, b, p) {
  x.strokeStyle = p.aceso ? '#0b1233' : '#1d2433'; x.lineWidth = 5; for (const c of [a, a + 118]) { x.beginPath(); x.arc(c, b, 38, 0, 7); x.stroke(); x.save(); x.lineWidth = 1.2; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; x.beginPath(); x.moveTo(c, b); x.lineTo(c + Math.cos(t) * 37, b + Math.sin(t) * 37); x.stroke(); } x.restore(); }
  x.strokeStyle = '#ff5a43'; x.lineWidth = 6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 30, b - 56); x.lineTo(a + 94, b - 56); x.lineTo(a + 54, b); x.closePath(); x.moveTo(a + 30, b - 56); x.lineTo(a + 54, b); x.moveTo(a + 118, b); x.lineTo(a + 90, b - 76); x.stroke();
  x.strokeStyle = '#121833'; x.lineWidth = 6; x.beginPath(); x.moveTo(a + 74, b - 82); x.lineTo(a + 92, b - 78); x.moveTo(a + 30, b - 56); x.lineTo(a + 26, b - 68); x.moveTo(a + 10, b - 70); x.lineTo(a + 42, b - 70); x.stroke();
  x.fillStyle = '#c98a3a'; ret(x, a + 92, b - 78, 40, 28, 4); x.fill(); x.fillStyle = '#ffe34d'; for (const i of [0, 1, 2]) { x.beginPath(); x.arc(a + 101 + i * 11, b - 82, 7, 0, 7); x.fill(); }
}
// Desfoque próprio (ctx.filter não existe em todo iPhone): caixa 3x numa cópia pequena.
export function desfoca(origem, w, h, raio) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(origem, 0, 0, w, h);
  const R = Math.round(raio); if (R < 1) return c;
  const im = x.getImageData(0, 0, w, h); let a = im.data, b = new Uint8ClampedArray(a.length);
  const passa = (o, d, n, m, pn, pm) => { const k = 1 / (2 * R + 1); for (let j = 0; j < m; j++) for (let ch = 0; ch < 3; ch++) { let s = 0; const q = (i) => (i < 0 ? 0 : i >= n ? n - 1 : i) * pn + j * pm + ch; for (let i = -R; i <= R; i++) s += o[q(i)]; for (let i = 0; i < n; i++) { d[i * pn + j * pm + ch] = s * k; s += o[q(i + R + 1)] - o[q(i - R)]; } } };
  for (let v = 0; v < 3; v++) { passa(a, b, w, h, 4, w * 4); passa(b, a, h, w, w * 4, 4); }
  x.putImageData(im, 0, 0); return c;
}
export function bokeh(x, modo, raio, forca = 1) { // cada luz vira um disco, como na vista desfocada
  x.save(); x.globalCompositeOperation = 'lighter';
  for (const l of luzes(modo)) { const R = l.r * .7 + raio, f = forca * Math.min(.5, 2.6 * l.r / (raio + 9)); const g = x.createRadialGradient(l.x, l.y, 0, l.x, l.y, R); g.addColorStop(0, `rgba(${l.c},${f * .72})`); g.addColorStop(.86, `rgba(${l.c},${f})`); g.addColorStop(1, `rgba(${l.c},0)`); x.fillStyle = g; x.beginPath(); x.arc(l.x, l.y, R, 0, 7); x.fill(); }
  x.restore();
}
