import { desenhaRua, desfoca, bokeh, ACHADOS, LARG, ALT, luzes } from './cena.js';
import { MODELOS, CORES, CORES_DO_TIPO, VISTA, acha, centro } from './modelos.js';
const $ = (s) => document.querySelector(s), L = window.LOJA, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const est = { modelo: 'redondo', cor: 'tartaruga', sol: false, lente: 0 };
const src = (m, c) => `assets/armacoes/${m}-${c}.webp`, fotos = {};
const foto = (m, c) => (fotos[m + c] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src(m, c); }));
const contorno = (m) => { const cx = centro(m), p = new Path2D(); for (const s of [1, -1]) { m.forma.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](s * (x + cx), -y)); p.closePath(); } return p; };
let armacao = null; // { m, img, path }

/* ---------- Abertura: a rua fora de foco ---------- */
const rua = $('#rua'), rx = rua.getContext('2d'), pega = $('#oculos');
let nitida, borrada, W = 0, H = 0, esc = 1, dpr = 1, pos = { x: 1.25, y: .6 }, pedido = 0, ruaVisivel = true;
function preparaRua() {
  const b = rua.getBoundingClientRect(); if (b.width === W && Math.abs(b.height - H) < 90 && nitida) return; // barra do navegador no celular não redesenha
  W = b.width; H = b.height; dpr = Math.min(devicePixelRatio || 1, 2); rua.width = W * dpr; rua.height = H * dpr; esc = Math.max(H / ALT, W / LARG);
  const k = Math.min(esc * dpr, 1.6); nitida = tela(LARG * k, ALT * k); const x = nitida.getContext('2d'); x.scale(k, k); desenhaRua(x, 'tarde'); embaca();
}
function embaca() {
  const raio = Math.max(1, +$('#grau').value * 1.5), c = tela(1000, 500), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(desfoca(nitida, 500, 250, raio), 0, 0, 1000, 500); x.scale(.5, .5); bokeh(x, 'tarde', raio * 5.2); borrada = c; pinta();
}
const larguraOculos = () => Math.min(W * .94, 700);
function pinta() { if (!pedido) pedido = requestAnimationFrame(quadro); }
function quadro() {
  pedido = 0; if (!nitida || !ruaVisivel) return;
  const px = pos.x * W, py = pos.y * H, sobra = LARG * esc - W, dx = -sobra * lim(pos.x, 0, 1), dy = H - ALT * esc, lw = larguraOculos(), mm = lw / VISTA.w;
  rx.setTransform(dpr, 0, 0, dpr, 0, 0); rx.imageSmoothingQuality = 'high'; rx.drawImage(borrada, dx, dy, LARG * esc, ALT * esc);
  if (armacao) {
    rx.save(); rx.translate(px, py); rx.scale(mm, mm); rx.save(); rx.clip(armacao.path); rx.scale(1 / mm, 1 / mm); rx.translate(-px, -py); rx.drawImage(nitida, dx, dy, LARG * esc, ALT * esc);
    if (est.sol) { rx.fillStyle = 'rgba(10,30,36,.5)'; rx.fillRect(0, 0, W, H); } rx.restore();
    const g = rx.createLinearGradient(-60, -30, 40, 30); g.addColorStop(0, 'rgba(190,225,255,.2)'); g.addColorStop(.3, 'rgba(190,225,255,.04)'); g.addColorStop(1, 'rgba(120,255,210,.07)'); rx.fillStyle = g; rx.fill(armacao.path);
    rx.shadowColor = 'rgba(2,8,40,.55)'; rx.shadowBlur = 16 * dpr; rx.shadowOffsetY = 9 * dpr; rx.drawImage(armacao.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); rx.restore();
    const cx = centro(armacao.m) * mm;
    for (const a of ACHADOS) if (!a.ok) { const ax = a.x * esc + dx, ay = a.y * esc + dy; if ([-1, 1].some((s) => Math.hypot(ax - px - s * cx, ay - py) < 17 * mm)) { if (chegou) { a.ok = 1; $('#a-' + a.id).classList.add('sim'); } } }
  }
  const h = lw * VISTA.h / VISTA.w; pega.style.width = lw + 'px'; pega.style.height = h + 'px'; pega.style.transform = `translate(${px - lw / 2}px,${py - h / 2}px)`;
}
let chegou = false;
function poe(x, y) { pos.x = lim(x, .03, .97); pos.y = lim(y, .26, .84); pinta(); }
function entra() {
  const fim = { x: W < 700 ? .47 : .56, y: W < 700 ? .6 : .62 }; if (calmo) { chegou = true; return poe(fim.x, fim.y); }
  const t0 = performance.now(); (function anda(t) { if (chegou) return; const k = Math.min(1, Math.max(0, t - t0) / 1700), e = 1 - (1 - k) ** 3; pos.x = 1.3 + (fim.x - 1.3) * e; pos.y = fim.y - .05 * Math.sin(k * Math.PI); pinta(); if (k < 1) requestAnimationFrame(anda); else chegou = true; })(t0);
}
let g0 = null; pega.addEventListener('pointerdown', (e) => { chegou = true; g0 = [e.clientX - pos.x * W, e.clientY - pos.y * H]; pega.setPointerCapture(e.pointerId); });
pega.addEventListener('pointermove', (e) => { if (g0) poe((e.clientX - g0[0]) / W, (e.clientY - g0[1]) / H); });
for (const n of ['pointerup', 'pointercancel']) pega.addEventListener(n, () => { g0 = null; });
pega.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, -.03], ArrowDown: [0, .03] }[e.key]; if (d) { e.preventDefault(); chegou = true; poe(pos.x + d[0], pos.y + d[1]); } });
$('#grau').addEventListener('input', (e) => { $('#grauV').textContent = (+e.target.value).toFixed(2).replace('.', ','); clearTimeout(embaca.t); embaca.t = setTimeout(embaca, 16); });
$('#achados').innerHTML = '<li><strong>Ache na rua:</strong></li>' + ACHADOS.map((a) => `<li id="a-${a.id}">${a.nome}</li>`).join('');
new IntersectionObserver(([e]) => { ruaVisivel = e.isIntersecting; $('.flutua').classList.toggle('ve', !e.isIntersecting); if (ruaVisivel) pinta(); }).observe($('#abertura'));

/* ---------- Armações ---------- */
let visor, carregandoVisor;
$('#modelos').innerHTML = MODELOS.map((m) => `<button role="radio" data-m="${m.id}"><img src="${src(m.id, m.tipo === 'metal' || m.id === 'quadrado' || m.id === 'sobrancelha' ? CORES_DO_TIPO[m.tipo][0] : 'tartaruga')}" width="1092" height="462" alt="" loading="lazy">${m.nome}</button>`).join('');
$('#troca').innerHTML = MODELOS.map((m) => `<button data-m="${m.id}" aria-label="${m.nome}"><img src="" width="1092" height="462" alt=""></button>`).join('');
async function escolhe(troca = {}, girar = true) {
  Object.assign(est, troca); const m = acha(est.modelo), op = CORES_DO_TIPO[m.tipo]; if (!op.includes(est.cor)) est.cor = op[0];
  $('#nomeArm').textContent = `${m.nome}, ${CORES[est.cor].nome.toLowerCase()}`;
  if (!troca.cor || troca.modelo || !$('#cores').children.length) $('#cores').innerHTML = op.map((c) => `<button role="radio" data-c="${c}" aria-label="${CORES[c].nome}" title="${CORES[c].nome}"></button>`).join('');
  $('#cores').querySelectorAll('button').forEach((b) => { b.style.setProperty('--c', CORES[b.dataset.c].hex); b.setAttribute('aria-checked', b.dataset.c === est.cor); });
  $('#modelos').querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b.dataset.m === est.modelo));
  $('#troca').querySelectorAll('button').forEach((b) => { const o = CORES_DO_TIPO[acha(b.dataset.m).tipo]; b.firstChild.src = src(b.dataset.m, o.includes(est.cor) ? est.cor : o[0]); b.setAttribute('aria-pressed', b.dataset.m === est.modelo); });
  $('#visorFoto').src = src(est.modelo, est.cor); visor?.mostra(est.modelo, est.cor, est.sol, girar);
  const img = await foto(est.modelo, est.cor); if (m.id === est.modelo) { armacao = { m, img, path: contorno(m) }; pinta(); pintaRosto(); }
}
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.dataset.m) escolhe({ modelo: b.dataset.m }); if (b?.dataset.c) escolhe({ cor: b.dataset.c }, false); });
$('#sol').addEventListener('change', (e) => escolhe({ sol: e.target.checked }, false));
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting || carregandoVisor) return; o.disconnect(); carregandoVisor = 1;
  const s = document.createElement('script'); s.src = 'visor.js'; s.onload = () => { try { visor = window.VISOR.criaVisor($('#visor3d')); visor.mostra(est.modelo, est.cor, est.sol, true); $('.visor').classList.add('pronto'); } catch { visor = null; } }; document.head.append(s);
}, { rootMargin: '500px' }).observe($('.vitrine'));

/* ---------- Provador ---------- */
const rosto = $('#rosto'), qx = rosto.getContext('2d'), esp = $('#espelho'); rosto.width = 880; rosto.height = 1100;
let retrato = null, olhos = [[352, 512], [528, 512]];
function rostoExemplo(x) {
  x.fillStyle = '#0b3bd1'; x.fillRect(0, 0, 880, 1100); x.fillStyle = '#2459ee'; x.beginPath(); x.arc(440, 520, 400, 0, 7); x.fill();
  x.fillStyle = '#2a1a16'; x.beginPath(); x.ellipse(440, 470, 262, 300, 0, 0, 7); x.fill(); x.beginPath(); x.roundRect(178, 470, 524, 420, 150); x.fill();
  x.fillStyle = '#ffe000'; x.beginPath(); x.moveTo(80, 1100); x.quadraticCurveTo(110, 930, 340, 890); x.lineTo(540, 890); x.quadraticCurveTo(770, 930, 800, 1100); x.fill();
  x.fillStyle = '#8f5638'; x.beginPath(); x.moveTo(362, 720); x.lineTo(518, 720); x.lineTo(530, 888); x.quadraticCurveTo(440, 990, 350, 888); x.fill();
  x.fillStyle = '#a86a47'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(440 + s * 204, 548, 27, 46, s * .12, 0, 7); x.fill(); }
  x.beginPath(); x.moveTo(236, 480); x.bezierCurveTo(230, 250, 650, 250, 644, 480); x.bezierCurveTo(648, 690, 560, 800, 440, 802); x.bezierCurveTo(320, 800, 232, 690, 236, 480); x.fill();
  x.fillStyle = '#2a1a16'; x.beginPath(); x.moveTo(222, 500); x.bezierCurveTo(210, 200, 670, 190, 658, 500); x.bezierCurveTo(630, 390, 560, 350, 500, 334); x.bezierCurveTo(430, 400, 280, 390, 222, 500); x.fill();
  x.lineCap = 'round'; for (const [a] of olhosEx) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(a, 512, 34, 19, 0, 0, 7); x.fill(); x.fillStyle = '#3a2016'; x.beginPath(); x.arc(a, 511, 17, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a + 6, 505, 5, 0, 7); x.fill(); x.strokeStyle = '#2a1a16'; x.lineWidth = 8; x.beginPath(); x.ellipse(a, 514, 38, 24, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); x.lineWidth = 13; x.beginPath(); x.ellipse(a, 470, 48, 24, 0, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); }
  x.strokeStyle = '#8f5638'; x.lineWidth = 9; x.beginPath(); x.moveTo(424, 622); x.quadraticCurveTo(440, 636, 458, 620); x.stroke(); x.fillStyle = '#b8433f'; x.beginPath(); x.moveTo(380, 694); x.quadraticCurveTo(440, 708, 500, 694); x.quadraticCurveTo(440, 762, 380, 694); x.fill();
}
const olhosEx = [[352, 512], [528, 512]];
function pintaRosto(semPontos) {
  if (retrato) { const k = Math.max(880 / retrato.width, 1100 / retrato.height), w = retrato.width * k, h = retrato.height * k; qx.drawImage(retrato, (880 - w) / 2, (1100 - h) / 2, w, h); } else rostoExemplo(qx);
  if (!armacao) return; const [a, b] = olhos, d = Math.hypot(b[0] - a[0], b[1] - a[1]), mm = d / 63 * +$('#tam').value;
  qx.save(); qx.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); qx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); qx.scale(mm, mm); qx.translate(0, 2.5);
  if (est.sol) { const g = qx.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, 'rgba(12,26,30,.93)'); g.addColorStop(1, 'rgba(24,46,46,.74)'); qx.fillStyle = g; } else { const g = qx.createLinearGradient(-60, -30, 50, 30); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.35, 'rgba(255,255,255,.03)'); g.addColorStop(1, 'rgba(160,220,255,.12)'); qx.fillStyle = g; } qx.fill(armacao.path);
  qx.shadowColor = 'rgba(30,10,0,.45)'; qx.shadowBlur = 14; qx.shadowOffsetY = 9; qx.drawImage(armacao.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); qx.restore();
  [$('#olhoE'), $('#olhoD')].forEach((p, i) => { p.style.left = olhos[i][0] / 8.8 + '%'; p.style.top = olhos[i][1] / 11 + '%'; });
}
$('#tam').addEventListener('input', () => pintaRosto());
$('#foto').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const i = new Image(), u = URL.createObjectURL(f); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const k = Math.min(1, 1600 / Math.max(i.width, i.height)); retrato = tela(i.width * k, i.height * k); retrato.getContext('2d').drawImage(i, 0, 0, retrato.width, retrato.height); URL.revokeObjectURL(u); }
  catch { $('#passo').textContent = 'Essa foto não abriu. Tente outra, em JPG ou PNG.'; return; }
  olhos = [[350, 480], [530, 480]]; for (const s of ['#olhoE', '#olhoD', '#salvar', '#ajuste']) $(s).hidden = false;
  $('#passo').textContent = 'Arraste os dois pontos amarelos até o meio dos seus olhos. Os óculos se encaixam sozinhos.'; $('#rotuloFoto span').textContent = 'Trocar a foto'; pintaRosto(); esp.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
});
[$('#olhoE'), $('#olhoD')].forEach((p, i) => {
  let on = false; const vai = (x, y) => { olhos[i] = [lim(x, 20, 860), lim(y, 20, 1080)]; pintaRosto(); };
  p.addEventListener('pointerdown', (e) => { on = true; p.setPointerCapture(e.pointerId); }); p.addEventListener('pointermove', (e) => { if (!on) return; const b = esp.getBoundingClientRect(); vai((e.clientX - b.left) / b.width * 880, (e.clientY - b.top) / b.height * 1100); });
  for (const n of ['pointerup', 'pointercancel']) p.addEventListener(n, () => { on = false; });
  p.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); vai(olhos[i][0] + d[0], olhos[i][1] + d[1]); } });
});
$('#salvar').addEventListener('click', () => rosto.toBlob(async (b) => {
  const f = new File([b], 'meus-oculos.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch {} return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}, 'image/jpeg', .92));

/* ---------- Lentes ---------- */
const LENTES = [
  { nome: 'Antirreflexo', foco: 1500, t: 'À noite, a luz de poste e de farol bate na lente comum e vira reflexo. Com o antirreflexo a luz atravessa: você enxerga melhor e as pessoas enxergam seus olhos.' },
  { nome: 'Multifocal', foco: 1130, t: 'Longe, computador e celular no mesmo óculos, sem ficar tirando e botando. É a lente de quem tem adição na receita.' },
  { nome: 'Polarizada', foco: 1500, t: 'Corta o brilho que sobe do chão molhado, do rio e do vidro dos carros. Boa para quem dirige, pesca ou trabalha no sol.' },
  { nome: 'Fotossensível', foco: 700, t: 'Clara dentro de casa, escurece no sol. Serve para quem usa grau o dia inteiro e não quer andar com dois óculos.' },
];
const lc = $('#lente'), lx = lc.getContext('2d'); let par = null;
function brilhoChao(x) { x.save(); x.globalCompositeOperation = 'screen'; for (const [a, b, r, f] of [[1500, 880, 420, .95], [900, 860, 330, .8], [350, 900, 380, .85], [1480, 700, 120, .9], [1660, 700, 130, .9]]) { x.save(); x.translate(a, b); x.scale(1, b > 800 ? .24 : .5); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,255,255,${f})`); g.addColorStop(.4, `rgba(255,253,240,${f * .75})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); } x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(0, 0, LARG, ALT); x.restore(); }
function reflexos(x) {
  x.save(); x.globalCompositeOperation = 'lighter'; const ls = luzes('noite').filter((l) => l.r > 8); x.lineCap = 'round';
  for (const l of ls) { const g = x.createRadialGradient(l.x, l.y, 0, l.x, l.y, 170); g.addColorStop(0, `rgba(${l.c},.9)`); g.addColorStop(.2, `rgba(${l.c},.4)`); g.addColorStop(1, `rgba(${l.c},0)`); x.fillStyle = g; x.fillRect(l.x - 170, l.y - 170, 340, 340); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 + .2, R = i % 2 ? 100 : 170, h = x.createLinearGradient(l.x, l.y, l.x + Math.cos(t) * R, l.y + Math.sin(t) * R); h.addColorStop(0, `rgba(${l.c},.75)`); h.addColorStop(1, `rgba(${l.c},0)`); x.strokeStyle = h; x.lineWidth = 5; x.beginPath(); x.moveTo(l.x, l.y); x.lineTo(l.x + Math.cos(t) * R, l.y + Math.sin(t) * R); x.stroke(); } x.fillStyle = 'rgba(120,235,190,.24)'; x.beginPath(); x.ellipse(l.x - 95, l.y - 130, 40, 27, .4, 0, 7); x.fill(); x.fillStyle = 'rgba(170,140,255,.2)'; x.beginPath(); x.ellipse(l.x + 120, l.y + 100, 60, 38, .4, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(140,180,255,.13)'; x.fillRect(0, 0, LARG, ALT); x.restore();
}
function mesa(x, cx) { // computador e celular em primeiro plano
  x.save(); x.translate(cx, 0); x.fillStyle = '#7b4a26'; x.fillRect(-1400, 905, 2800, 95); x.fillStyle = '#925a30'; x.fillRect(-1400, 905, 2800, 12);
  x.fillStyle = '#1b2447'; x.beginPath(); x.roundRect(-235, 660, 290, 200, 12); x.fill(); x.fillStyle = '#fff'; x.fillRect(-224, 671, 268, 178); x.fillStyle = '#0b3bd1'; x.fillRect(-224, 671, 268, 34); x.fillStyle = '#fff'; x.font = '700 20px "Bricolage Grotesque"'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Lista da feira', -212, 689); x.fillStyle = '#07174f'; x.font = '600 20px "Bricolage Grotesque"'; ['2 kg de feijão', '1 dúzia de ovos', 'Café e açúcar', 'Goiaba madura'].forEach((t, i) => x.fillText(t, -208, 730 + i * 31)); x.fillStyle = '#c4cee8'; x.beginPath(); x.moveTo(-250, 912); x.lineTo(-232, 860); x.lineTo(52, 860); x.lineTo(72, 912); x.fill();
  x.translate(172, 800); x.rotate(.07); x.fillStyle = '#0c1230'; x.beginPath(); x.roundRect(-64, -118, 128, 236, 18); x.fill(); x.fillStyle = '#e6fbe9'; x.beginPath(); x.roundRect(-56, -108, 112, 216, 10); x.fill(); x.font = '650 15px "Bricolage Grotesque"'; [['Mãe, já saiu?', '#fff', -88], ['Tô no ônibus', '#bdf3c4', -44], ['Traz pão', '#fff', 0], ['Tá bom', '#bdf3c4', 44]].forEach(([t, c, y], i) => { x.fillStyle = c; x.beginPath(); x.roundRect(i % 2 ? -48 : -52, y, 98, 32, 8); x.fill(); x.fillStyle = '#07174f'; x.fillText(t, i % 2 ? -42 : -46, y + 17); }); x.restore();
}
function montaLente() {
  const i = est.lente, cam = () => tela(LARG, ALT), sem = cam(), com = cam(), a = sem.getContext('2d'), b = com.getContext('2d'), modo = i === 0 ? 'noite' : 'dia', foco = LENTES[i].foco;
  desenhaRua(b, modo); 
  if (i === 1) { const m = cam(); mesa(m.getContext('2d'), foco); a.drawImage(com, 0, 0); for (const [r, f] of [[9, .12], [6, .14], [3, .16]]) for (let k = 0; k < 16; k++) { a.globalAlpha = f; a.drawImage(m, Math.cos(k * .393) * r * 1.5, Math.sin(k * .393) * r * 1.5); } a.globalAlpha = 1; b.drawImage(m, 0, 0); }
  else { a.drawImage(com, 0, 0); if (i === 0) reflexos(a); if (i === 2) { brilhoChao(a); b.globalCompositeOperation = 'multiply'; b.fillStyle = '#d3d6c4'; b.fillRect(0, 0, LARG, ALT); } if (i === 3) { a.globalCompositeOperation = 'screen'; a.fillStyle = 'rgba(255,250,225,.42)'; a.fillRect(0, 0, LARG, ALT); const g = a.createRadialGradient(foco, 60, 0, foco, 60, 800); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); a.fillStyle = g; a.fillRect(0, 0, LARG, ALT); b.globalCompositeOperation = 'multiply'; b.fillStyle = '#8b8478'; b.fillRect(0, 0, LARG, ALT); } }
  par = [sem, com, foco];
}
function pintaLente() {
  if (!par) return; const r = lc.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); lc.width = r.width * d; lc.height = r.height * d; const w = lc.width, h = lc.height, alto = r.width < 860;
  const sh = alto ? 820 : LARG * .82 * h / w, sw = sh * w / h, sx = lim(par[2] - sw / 2, 0, LARG - sw), sy = Math.max(0, ALT - sh - (alto ? 0 : 20)), v = +$('#divisa').value / 100; lx.imageSmoothingQuality = 'high';
  lx.drawImage(par[0], sx, sy, sw, sh, 0, 0, w, h); if (v < 1) lx.drawImage(par[1], sx + sw * v, sy, sw * (1 - v), sh, w * v, 0, w * (1 - v), h); $('#fio').style.left = v * 100 + '%';
}
$('#abas').innerHTML = LENTES.map((l, i) => `<button role="tab" data-l="${i}">${l.nome}</button>`).join('');
let lentesPerto = false;
function abreLente(i) { est.lente = i; [...$('#abas').children].forEach((b, k) => b.setAttribute('aria-selected', k === i)); $('#ladoCom').textContent = LENTES[i].nome; $('#explica').textContent = LENTES[i].t; if (lentesPerto) { montaLente(); pintaLente(); } }
$('#abas').addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b) abreLente(+b.dataset.l); });
$('#divisa').addEventListener('input', pintaLente);

/* ---------- Receita ---------- */
const TERMOS = {
  esf: ['Esférico', 'É o grau principal. Com sinal de menos é miopia: o que está longe embaça. Com sinal de mais é hipermetropia: de perto cansa mais.'],
  cil: ['Cilíndrico', 'É o grau do astigmatismo, que deixa letras e luzes esticadas ou com sombra. Se estiver em branco, não há astigmatismo para corrigir.'],
  eixo: ['Eixo', 'Vai de 0 a 180 graus e diz para que lado o astigmatismo está virado. A lente precisa ser montada nesse ângulo exato.'],
  dnp: ['DNP', 'É a distância, em milímetros, do meio do nariz até o centro de cada pupila. Se a receita vier sem ela, a medida é feita na loja.'],
  add: ['Adição', 'É o grau a mais para enxergar de perto. Costuma aparecer depois dos 40 anos e é o que pede lente multifocal ou óculos de leitura.'],
  olhos: ['OD e OE', 'Olho direito e olho esquerdo. É normal cada um ter um grau diferente.'],
};
function termo(t) { $('#termoN').textContent = TERMOS[t][0]; $('#termoT').textContent = TERMOS[t][1]; document.querySelectorAll('[data-t]').forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', b.dataset.t === t); }); }
$('.papel').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) termo(b.dataset.t); }); termo('esf');

/* ---------- Loja e WhatsApp ---------- */
const MSG = {
  oi: () => 'Olá! Vim pelo site da Campo Visual.',
  armacao: () => `Olá! Vi no site a armação ${acha(est.modelo).nome}, cor ${CORES[est.cor].nome.toLowerCase()}${est.sol ? ', com lente de sol' : ''}. Vocês têm parecida na loja?`,
  lente: () => `Olá! Quero um orçamento de lente ${LENTES[est.lente].nome.toLowerCase()}.`,
  receita: () => 'Olá! Tenho a receita e quero um orçamento. Vou mandar a foto dela aqui.',
  exame: () => 'Olá! Ainda não tenho receita. Quando vai ter exame de vista?',
};
document.querySelectorAll('[data-zap]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; const liga = () => { a.href = `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(MSG[a.dataset.zap]())}`; }; liga(); for (const n of ['pointerdown', 'focus', 'click']) a.addEventListener(n, liga); });
document.querySelectorAll('[data-cidade]').forEach((e) => { e.textContent = L.cidade; }); $('#insta').href = `https://www.instagram.com/${L.instagram}/`; if (L.endereco) { $('#endereco').hidden = false; $('#endereco').textContent = L.endereco; }
{ const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Recife', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((q) => [q.type, q.value])), m = +p.hour * 60 + +p.minute, util = !['Sat', 'Sun'].includes(p.weekday); $('#aberto').textContent = util && m >= L.abre && m < L.fecha ? 'No horário de atendimento agora' : 'Fora do horário agora. Pode deixar mensagem.'; }
const rd = $('#ruaDia'); let ruaDia; function pintaDia() { if (!ruaDia) return; const r = rd.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), k = Math.max(r.width / LARG, Math.min(r.height, 1000) / ALT); rd.width = r.width * d; rd.height = r.height * d; const x = rd.getContext('2d'); x.scale(d, d); x.fillStyle = '#1f7fe8'; x.fillRect(0, 0, r.width, r.height); x.imageSmoothingQuality = 'high'; x.drawImage(ruaDia, (r.width - LARG * k) * .72, r.height - ALT * k, LARG * k, ALT * k); }

/* ---------- Partida ---------- */
(async () => {
  await Promise.race([document.fonts.load('800 27px "Bricolage Grotesque"', 'Ó'), new Promise((r) => setTimeout(r, 2500))]);
  preparaRua(); await escolhe({}, false).catch(() => {}); entra();
  addEventListener('resize', () => { preparaRua(); pintaLente(); pintaDia(); });
  const quando = (el, f) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); f(); } }, { rootMargin: '600px' }).observe(el);
  quando($('#lentes'), () => { lentesPerto = true; montaLente(); pintaLente(); }); quando($('#loja'), () => { ruaDia = tela(LARG, ALT); desenhaRua(ruaDia.getContext('2d'), 'dia'); pintaDia(); });
})();
abreLente(0);
