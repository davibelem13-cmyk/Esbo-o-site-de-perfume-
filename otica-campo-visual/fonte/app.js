import { MODELOS, CORES, CORES_DO_TIPO, VISTA, acha, centro } from './modelos.js';
const $ = (s) => document.querySelector(s), L = window.LOJA, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const est = { modelo: 'redondo', cor: 'tartaruga', sol: false, lente: 0 };
const mini = (m, c) => `assets/armacao/mini/${m}-${c}.webp`, src = (m, c) => `assets/armacao/${m}-${c}.webp`, fotos = {};
const pronto = (i) => (window.createImageBitmap ? createImageBitmap(i) : i.decode().then(() => i)).catch(() => i); // já aberta na memória: o primeiro desenho não trava
const foto = (m, c) => (fotos[m + c] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => pronto(i).then(ok); i.onerror = no; i.src = src(m, c); }));
const contorno = (m) => { const cx = centro(m), p = new Path2D(); for (const s of [1, -1]) { m.forma.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](s * (x + cx), -y)); p.closePath(); } return p; };
let armacao = null; // { m, img, path }

const abre = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => pronto(i).then(ok); i.onerror = no; i.src = `assets/fotos/${n}.webp`; });

/* ---------- Abertura: a rua fora de foco ---------- */
const LARG = 1600, ALT = 900, NIVEIS = [.5, 1, 1.5, 2, 3, 4, 5, 6];
const ACHADOS = [{ id: 'gato', x: 788, y: 385, nome: 'o gato no fio' }, { id: 'pipa', x: 947, y: 378, nome: 'a pipa' }, { id: 'onibus', x: 1182, y: 645, nome: 'para onde vai o ônibus' }];
const rua = $('#rua'), rx = rua.getContext('2d'), pega = $('#oculos'), borradas = {};
let nitida, W = 0, H = 0, esc = 1, dpr = 1, pos = { x: 1.35, y: .6 }, vista = .5, pedido = 0, ruaVisivel = true, chegou = false, aproxima = 1, giro = 0;
const borra = (g) => (borradas[g] ??= (() => { const b = {}; abre('rua-' + String(g).replace('.', '')).then((i) => { b.img = i; pinta(); }).catch(() => {}); return b; })());
function mede() {
  const b = rua.getBoundingClientRect(); if (b.width === W && Math.abs(b.height - H) < 90) return; // a barra do navegador no celular não redesenha
  W = b.width; H = b.height; dpr = Math.min(devicePixelRatio || 1, 2); rua.width = W * dpr; rua.height = H * dpr; esc = Math.max(H / ALT, W / LARG); pinta();
}
const larguraOculos = () => Math.min(W * .94, 720);
function pinta() { if (!pedido) pedido = requestAnimationFrame(quadro); }
function quadro() {
  pedido = 0; if (!ruaVisivel) return;
  const alvo = chegou ? lim(pos.x, 0, 1) : .5; vista = calmo ? alvo : vista + (alvo - vista) * .14; if (Math.abs(alvo - vista) > .0006) pinta();
  const px = pos.x * W, py = pos.y * H, dx = -(LARG * esc - W) * vista, dy = (H - ALT * esc) / 2, lw = larguraOculos(), mm = lw / VISTA.w * aproxima, cena = (im) => rx.drawImage(im, dx, dy, LARG * esc, ALT * esc);
  rx.setTransform(dpr, 0, 0, dpr, 0, 0); rx.imageSmoothingQuality = 'high';
  const g = +$('#grau').value, k = NIVEIS.findIndex((n) => n >= g), b = borra(NIVEIS[k]), a = k ? borra(NIVEIS[k - 1]) : b, base = a.img || b.img || borradas[3]?.img; if (!base) return;
  cena(base); if (a.img && b.img && a !== b) { rx.globalAlpha = (g - NIVEIS[k - 1]) / (NIVEIS[k] - NIVEIS[k - 1]); cena(b.img); rx.globalAlpha = 1; }
  if (armacao && nitida) {
    rx.save(); rx.translate(px, py); rx.rotate(giro); rx.scale(mm, mm); rx.save(); rx.clip(armacao.path); rx.scale(1 / mm, 1 / mm); rx.rotate(-giro); rx.translate(-px, -py); cena(nitida);
    if (est.sol) { rx.fillStyle = 'rgba(10,30,36,.5)'; rx.fillRect(0, 0, W, H); } rx.restore();
    const v = rx.createLinearGradient(-60, -30, 40, 30); v.addColorStop(0, 'rgba(190,225,255,.17)'); v.addColorStop(.3, 'rgba(190,225,255,.03)'); v.addColorStop(1, 'rgba(120,255,210,.06)'); rx.fillStyle = v; rx.fill(armacao.path);
    if (aproxima < 1.05) rx.shadowColor = 'rgba(2,8,40,.6)'; rx.shadowBlur = 20 * dpr; rx.shadowOffsetY = 11 * dpr; rx.drawImage(armacao.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); rx.restore();
    const cx = centro(armacao.m) * mm;
    if (chegou) for (const c of ACHADOS) if (!c.ok && [-1, 1].some((s) => Math.hypot(c.x * esc + dx - px - s * cx, c.y * esc + dy - py) < 16 * mm)) { c.ok = 1; $('#a-' + c.id).classList.add('sim'); }
  }
  const h = lw * VISTA.h / VISTA.w; pega.style.width = lw + 'px'; pega.style.height = h + 'px'; pega.style.transform = `translate(${px - lw / 2}px,${py - h / 2}px)`;
}
function poe(x, y) { pos.x = lim(x, .03, .97); pos.y = lim(y, .24, .86); pinta(); }
let entrou = false;
const lugar = () => ({ x: W < 700 ? .48 : .5, y: W < 700 ? .6 : .64 });
function poseDaLente(fim) { // k = 0: a lente cobre a tela inteira; k = 1: óculos no lugar
  const mm = larguraOculos() / VISTA.w, raio = Math.min(...armacao.m.forma.map((p) => Math.hypot(...p))), Z = Math.hypot(W, H) / 2 / (raio * mm) * 1.12, c = centro(armacao.m) * mm;
  return (k) => { const e = 1 - (1 - k) ** 3.4, d = 1 - e; aproxima = Z ** d; giro = -.16 * Math.sin(Math.PI * Math.min(1, e * 1.02)) * d ** .5; const lx = .5 * W * d + (fim.x * W - c) * e, ly = .5 * H * d + fim.y * H * e; pos.x = (lx + c * aproxima * Math.cos(giro)) / W; pos.y = (ly + c * aproxima * Math.sin(giro)) / H; pinta(); };
}
let avisaAberta; const aberta = new Promise((ok) => { avisaAberta = ok; }); // tudo que pesa (3D, outros graus de desfoque) espera a abertura terminar
function entra(daLente) { // a câmera já está dentro da lente esquerda; os óculos recuam até o lugar e a rua em volta perde o foco
  if (entrou) return; entrou = true; const fim = lugar(); if (calmo || !armacao || !nitida) { chegou = true; avisaAberta(); return poe(fim.x, fim.y); }
  if (!daLente) { aproxima = 1; giro = 0; pos.x = 1.35; let t0 = 0; return requestAnimationFrame(function anda(t) { t0 ||= t; const k = lim((t - t0) / 1100, 0, 1), e = 1 - (1 - k) ** 3; if (chegou) return avisaAberta(); pos.x = 1.35 + (fim.x - 1.35) * e; pos.y = fim.y; pinta(); if (k < 1) requestAnimationFrame(anda); else { chegou = true; avisaAberta(); } }); } // sem a abertura, os óculos só deslizam da direita
  let t0 = 0; const poeEm = poseDaLente(fim);
  poeEm(0); (function anda(t) { if (chegou) { aproxima = 1; giro = 0; avisaAberta(); return pinta(); } t0 ||= t; const k = lim((t - t0 - 90) / 1500, 0, 1); poeEm(k); if (k < 1) requestAnimationFrame(anda); else { aproxima = 1; giro = 0; chegou = true; avisaAberta(); poe(fim.x, fim.y); } })(performance.now());
}
let g0 = null; pega.addEventListener('pointerdown', (e) => { chegou = true; g0 = [e.clientX - pos.x * W, e.clientY - pos.y * H]; pega.setPointerCapture(e.pointerId); });
pega.addEventListener('pointermove', (e) => { if (g0) poe((e.clientX - g0[0]) / W, (e.clientY - g0[1]) / H); });
for (const n of ['pointerup', 'pointercancel']) pega.addEventListener(n, () => { g0 = null; });
pega.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, -.03], ArrowDown: [0, .03] }[e.key]; if (d) { e.preventDefault(); chegou = true; poe(pos.x + d[0], pos.y + d[1]); } });
$('#grau').addEventListener('input', (e) => { $('#grauV').textContent = (+e.target.value).toFixed(2).replace('.', ','); pinta(); });
$('#achados').innerHTML = '<li><strong>Ache na rua:</strong></li>' + ACHADOS.map((a) => `<li id="a-${a.id}">${a.nome}</li>`).join('');
new IntersectionObserver(([e]) => { ruaVisivel = e.isIntersecting; $('.flutua').classList.toggle('ve', !e.isIntersecting); if (ruaVisivel) pinta(); }).observe($('.marco')); // a abertura fica presa atrás da folha das armações, então quem avisa é o marco

/* A entrada pelo olho: toca uma vez por visita. ?abertura no endereço mostra de novo. */
const intro = $('#intro'), html = document.documentElement;
let pulou = false; const pronta = (ms) => new Promise((ok) => { const t0 = performance.now(); (function ve() { (armacao && nitida) || performance.now() - t0 > ms ? ok() : setTimeout(ve, 40); })(); });
function fimIntro(e) { if (fimIntro.ok) return; fimIntro.ok = 1; try { sessionStorage.viu = 1; } catch {} pronta(1500).then(() => { entra(!pulou); intro.classList.add('sai'); html.classList.remove('em-intro'); setTimeout(() => intro.remove(), 400); }); }
function comecaIntro() {
  let viu = 0; try { viu = sessionStorage.viu; } catch {} if (location.search.includes('abertura')) viu = 0;
  if (calmo || viu || location.hash || scrollY > 50) { intro.remove(); fimIntro.ok = 1; html.classList.remove('em-intro'); return pronta(2500).then(() => entra(false)); }
  const v = intro.querySelector('video'), mergulha = () => { if (fimIntro.ok || !v.paused) return; intro.classList.add('mergulha'); setTimeout(pula, 1300); };
  v.src = innerWidth / innerHeight < .6 ? 'assets/entrada-cel.mp4' : 'assets/entrada-pc.mp4'; // o vídeo em pé cobre telas até 0,6 de proporção
  v.addEventListener('playing', () => { const mostra = () => intro.classList.add('toca'); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(mostra) : setTimeout(mostra, 60); }, { once: true }); v.addEventListener('ended', () => fimIntro()); v.addEventListener('timeupdate', () => { if (v.currentTime > 2.3) fimIntro(); }); v.addEventListener('error', mergulha);
  const pula = () => { if (!fimIntro.ok) pulou = true; fimIntro(); }; $('#pular').addEventListener('click', pula); addEventListener('scroll', () => { if (scrollY > 80) pula(); }, { passive: true });
  pronta(9000).then(() => { if (!entrou && armacao && nitida) poseDaLente(lugar())(0); }); // primeiro desenho pesado feito por trás do vídeo
  // o olho só aparece inteiro, e o tempo da logo conta a partir daí
  const olho = intro.querySelector('.foto'); Promise.race([olho.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 4000))]).then(() => { intro.classList.add('foto-pronta'); setTimeout(() => { if (fimIntro.ok) return; intro.classList.add('vai'); const pronto = v.readyState >= 3 ? Promise.resolve() : new Promise((r) => { v.addEventListener('canplay', r, { once: true }); setTimeout(r, 3500); }); pronto.then(() => v.play()).catch(mergulha); setTimeout(() => { if (v.currentTime < .1) { v.pause(); mergulha(); } }, 5500); setTimeout(pula, 9000); }, 1300); });
}

/* ---------- Armações ---------- */
let visor, carregandoVisor;
$('#modelos').innerHTML = MODELOS.map((m) => `<button role="radio" data-m="${m.id}"><img src="${mini(m.id, m.tipo === 'metal' || m.id === 'quadrado' || m.id === 'sobrancelha' ? CORES_DO_TIPO[m.tipo][0] : 'tartaruga')}" width="1092" height="462" alt="" loading="lazy">${m.nome}</button>`).join('');
$('#troca').innerHTML = MODELOS.map((m) => `<button data-m="${m.id}" aria-label="${m.nome}"><img src="" width="1092" height="462" alt=""></button>`).join('');
async function escolhe(troca = {}, girar = true) {
  Object.assign(est, troca); const m = acha(est.modelo), op = CORES_DO_TIPO[m.tipo]; if (!op.includes(est.cor)) est.cor = op[0];
  $('#palavra').textContent = m.nome; $('#palavra').style.setProperty('--letras', Math.max(8, m.nome.length)); $('#armacoes').style.setProperty('--palco', CORES[est.cor].palco); $('#nomeArm').textContent = `${m.nome}, ${CORES[est.cor].nome.toLowerCase()}`;
  if (!troca.cor || troca.modelo || !$('#cores').children.length) $('#cores').innerHTML = op.map((c) => `<button role="radio" data-c="${c}" aria-label="${CORES[c].nome}" title="${CORES[c].nome}"></button>`).join('');
  $('#cores').querySelectorAll('button').forEach((b) => { b.style.setProperty('--c', CORES[b.dataset.c].hex); b.setAttribute('aria-checked', b.dataset.c === est.cor); });
  $('#modelos').querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b.dataset.m === est.modelo));
  $('#troca').querySelectorAll('button').forEach((b) => { const o = CORES_DO_TIPO[acha(b.dataset.m).tipo]; b.firstChild.src = mini(b.dataset.m, o.includes(est.cor) ? est.cor : o[0]); b.setAttribute('aria-pressed', b.dataset.m === est.modelo); });
  for (const t of ['#modelos', '#troca']) { const c = $(t), b = c.querySelector(`[data-m=${est.modelo}]`); c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth' }); }
  $('#visorFoto').src = src(est.modelo, est.cor); visor?.mostra(est.modelo, est.cor, est.sol, girar);
  const img = await foto(est.modelo, est.cor); if (m.id === est.modelo) { armacao = { m, img, path: contorno(m) }; pinta(); pintaRosto(); if (lentesPerto && est.lente === 3) abreLente(3); }
}
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.dataset.m) escolhe({ modelo: b.dataset.m }); if (b?.dataset.c) escolhe({ cor: b.dataset.c }, false); });
$('#sol').addEventListener('change', (e) => escolhe({ sol: e.target.checked }, false));
aberta.then(() => { const vai = () => { // o 3D é pesado de montar: vem depois da abertura, no primeiro movimento da página ou quando o aparelho estiver livre
  if (carregandoVisor) return; carregandoVisor = 1; removeEventListener('scroll', vai);
  const s = document.createElement('script'); s.src = 'visor.js'; s.onload = () => { try { visor = window.VISOR.criaVisor($('#visor3d')); visor.mostra(est.modelo, est.cor, est.sol, true, () => $('.visor').classList.add('pronto')); } catch { visor = null; } }; document.head.append(s);
}; addEventListener('scroll', vai, { passive: true }); if (scrollY > 40) vai(); else setTimeout(() => (window.requestIdleCallback || setTimeout)(vai), 1800); });

/* ---------- Provador ---------- */
const rosto = $('#rosto'), qx = rosto.getContext('2d'), esp = $('#espelho'); rosto.width = 880; rosto.height = 1100;
let retrato = null, modelo = null, olhos = [[346.8, 454.9], [550.8, 454.1]];
abre('rosto').then((i) => { modelo = i; pintaRosto(); if (est.lente === 3 && lentesPerto) abreLente(3); }).catch(() => {});
function some(x, a, b, topo, h) { // o fundo da foto vira a cor da página nas bordas
  for (const [p, q] of [[a, a + (b - a) * .1], [b, b - (b - a) * .1]]) { const g = x.createLinearGradient(p, 0, q, 0); g.addColorStop(0, '#0268cd'); g.addColorStop(1, 'rgba(2,104,205,0)'); x.fillStyle = g; x.fillRect(Math.min(p, q) - 1, topo, Math.abs(q - p) + 2, h); }
}
const SOMBRA = 'rgba(40,14,0,.5)';
function pintaRosto(semPontos) {
  const im = retrato || modelo; if (!im) return; { const k = Math.max(880 / im.width, 1100 / im.height), w = im.width * k, h = im.height * k; qx.drawImage(im, (880 - w) / 2, (1100 - h) / 2, w, h); }
  if (!armacao) return; const [a, b] = olhos, d = Math.hypot(b[0] - a[0], b[1] - a[1]), mm = d / 63 * +$('#tam').value;
  qx.save(); qx.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); qx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); qx.scale(mm, mm); qx.translate(0, 2.5);
  if (est.sol) { const g = qx.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, 'rgba(12,26,30,.93)'); g.addColorStop(1, 'rgba(24,46,46,.74)'); qx.fillStyle = g; } else { const g = qx.createLinearGradient(-60, -30, 50, 30); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.35, 'rgba(255,255,255,.03)'); g.addColorStop(1, 'rgba(160,220,255,.12)'); qx.fillStyle = g; } qx.fill(armacao.path);
  qx.shadowColor = SOMBRA; qx.shadowBlur = 14; qx.shadowOffsetY = 9; qx.drawImage(armacao.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); qx.restore();
  [$('#olhoE'), $('#olhoD')].forEach((p, i) => { p.style.left = olhos[i][0] / 8.8 + '%'; p.style.top = olhos[i][1] / 11 + '%'; });
}
$('#tam').addEventListener('input', () => pintaRosto());
$('#foto').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const i = new Image(), u = URL.createObjectURL(f); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const k = Math.min(1, 1600 / Math.max(i.width, i.height)); retrato = tela(i.width * k, i.height * k); retrato.getContext('2d').drawImage(i, 0, 0, retrato.width, retrato.height); URL.revokeObjectURL(u); }
  catch { $('#passo').textContent = 'Essa foto não abriu. Tente outra, em JPG ou PNG.'; return; }
  olhos = [[350, 480], [530, 480]]; esp.classList.add('sua'); for (const s of ['#olhoE', '#olhoD', '#salvar', '#ajuste']) $(s).hidden = false;
  $('#passo').textContent = 'Arraste os dois pontos amarelos até o meio dos seus olhos. Os óculos se encaixam e os pontos somem sozinhos.'; $('#rotuloFoto span').textContent = 'Trocar a foto'; pintaRosto(); pontos(9000); esp.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
});
// os pontos somem sozinhos para o olho aparecer; tocar na foto ou em "Ajustar os olhos" traz de volta
let apagar = 0; const pontos = (ms) => { clearTimeout(apagar); esp.classList.remove('limpo'); $('#ajustar').hidden = true; if (ms) apagar = setTimeout(() => { esp.classList.add('limpo'); $('#ajustar').hidden = false; }, ms); };
$('#ajustar').addEventListener('click', (e) => { e.stopPropagation(); pontos(6000); });
esp.addEventListener('click', (e) => { if (retrato && !e.target.closest('.olho')) pontos(4000); });
[$('#olhoE'), $('#olhoD')].forEach((p, i) => {
  let on = false; const vai = (x, y) => { olhos[i] = [lim(x, 20, 860), lim(y, 20, 1080)]; pintaRosto(); };
  p.addEventListener('pointerdown', (e) => { on = true; pontos(0); p.setPointerCapture(e.pointerId); }); p.addEventListener('pointermove', (e) => { if (!on) return; const b = esp.getBoundingClientRect(); vai((e.clientX - b.left) / b.width * 880, (e.clientY - b.top) / b.height * 1100); });
  for (const n of ['pointerup', 'pointercancel']) p.addEventListener(n, () => { on = false; pontos(2500); });
  p.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); pontos(4000); vai(olhos[i][0] + d[0], olhos[i][1] + d[1]); } });
});
$('#salvar').addEventListener('click', () => rosto.toBlob(async (b) => {
  const f = new File([b], 'meus-oculos.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch {} return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}, 'image/jpeg', .92));

/* ---------- Lentes ---------- */
const LENTES = [
  { nome: 'Antirreflexo', foco: .74, alto: .75, t: 'À noite, a luz de poste e de farol bate na lente comum e vira reflexo. Com o antirreflexo a luz atravessa: você enxerga melhor e as pessoas enxergam seus olhos.' },
  { nome: 'Multifocal', foco: .49, alto: 1, t: 'Longe, computador e celular no mesmo óculos, sem ficar tirando e botando. É a lente de quem tem adição na receita.' },
  { nome: 'Polarizada', foco: .54, alto: .7, t: 'Corta o brilho que sobe do chão molhado, do rio e do vidro dos carros. Boa para quem dirige, pesca ou trabalha no sol.' },
  { nome: 'Fotossensível', foco: .5, alto: .5, sem: 'Dentro de casa', com: 'No sol', t: 'Clara dentro de casa, escurece no sol. Serve para quem usa grau o dia inteiro e não quer andar com dois óculos.' },
];
const lc = $('#lente'), lx = lc.getContext('2d'); let par = null;
const LUZ = [[34, 406, 1], [141, 373, 1.2], [228, 388, 1.2], [361, 409, 1], [505, 409, 1], [835, 530, 1.2], [1095, 530, 1], [1205, 540, .8], [1252, 522, .8], [1132, 733, 2.2], [1230, 735, 2.2], [1410, 566, .9], [1580, 580, 2.6]];
function reflexos(x) {
  x.save(); x.globalCompositeOperation = 'screen'; x.lineCap = 'round';
  for (const [a, b, f] of LUZ) {
    const R = 80 * f, g = x.createRadialGradient(a, b, 0, a, b, R); g.addColorStop(0, 'rgba(255,244,214,.95)'); g.addColorStop(.14, 'rgba(255,226,160,.6)'); g.addColorStop(.45, 'rgba(255,205,130,.17)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(a - R, b - R, 2 * R, 2 * R);
    for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + .3, r = R * (i % 3 ? .8 : 1.5), h = x.createLinearGradient(a, b, a + Math.cos(t) * r, b + Math.sin(t) * r); h.addColorStop(0, 'rgba(255,240,205,.8)'); h.addColorStop(1, 'rgba(255,220,160,0)'); x.strokeStyle = h; x.lineWidth = 1.6 * f; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * r, b + Math.sin(t) * r); x.stroke(); }
    if (f > 1) { const u = 800 + (800 - a) * .55, v = 450 + (450 - b) * .55, G = x.createRadialGradient(u, v, 0, u, v, 26 * f); G.addColorStop(0, 'rgba(120,235,190,.3)'); G.addColorStop(.8, 'rgba(120,235,190,.2)'); G.addColorStop(1, 'rgba(120,235,190,0)'); x.fillStyle = G; x.fillRect(u - 60, v - 60, 120, 120); }
  }
  const s = x.createLinearGradient(300, 0, 1100, 900); s.addColorStop(0, 'rgba(170,205,255,.05)'); s.addColorStop(.42, 'rgba(190,215,255,.3)'); s.addColorStop(.5, 'rgba(190,215,255,.12)'); s.addColorStop(1, 'rgba(170,205,255,.12)'); x.fillStyle = s; x.fillRect(0, 0, 1600, 900); x.restore();
}
function noRosto(x, sol) { // retrato no meio, fundo do estúdio dos lados
  x.fillStyle = '#0268cd'; x.fillRect(0, 0, 2000, 1125); const k = 1420 / modelo.width; x.drawImage(modelo, 290, -290, 1420, modelo.height * k); some(x, 290, 1710, 0, 1125); if (!armacao) return;
  const f = 1420 / 2304, a = [908 * f + 290, 1287 * f - 290], b = [1442 * f + 290, 1285 * f - 290], mm = (b[0] - a[0]) / 63; x.save(); x.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2.5 * mm); x.scale(mm, mm);
  const g = x.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, sol ? 'rgba(20,24,22,.93)' : 'rgba(255,255,255,.12)'); g.addColorStop(1, sol ? 'rgba(48,46,36,.78)' : 'rgba(255,255,255,.02)'); x.fillStyle = g; x.fill(armacao.path); x.shadowColor = SOMBRA; x.shadowBlur = 14; x.shadowOffsetY = 9; x.drawImage(armacao.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); x.restore();
  if (sol) { x.save(); x.globalCompositeOperation = 'soft-light'; const s = x.createLinearGradient(1700, 0, 300, 1125); s.addColorStop(0, 'rgba(255,236,170,.95)'); s.addColorStop(1, 'rgba(255,214,140,.25)'); x.fillStyle = s; x.fillRect(0, 0, 2000, 1125); x.restore(); }
}
async function montaLente(i) {
  if (i === 3) { if (!modelo) return; const s = tela(2000, 1125), c = tela(2000, 1125); noRosto(s.getContext('2d'), 0); noRosto(c.getContext('2d'), 1); return [s, c]; }
  if (i === 0) { const r = nitida || await abre('rua'), s = tela(2000, 1125), x = s.getContext('2d'); x.drawImage(r, 0, 0, 2000, 1125); x.scale(1.25, 1.25); reflexos(x); return [s, r]; }
  const n = i === 1 ? 'mesa' : 'rio'; return Promise.all([abre(n + '-sem'), abre(n)]);
}
function pintaLente() {
  if (!par) return; const r = lc.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); lc.width = r.width * d; lc.height = r.height * d; const w = lc.width, h = lc.height, alto = r.width < 860;
  const v = +$('#divisa').value / 100, fx = LENTES[est.lente].foco; lx.imageSmoothingQuality = 'high';
  const cena = (im) => { const k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; lx.drawImage(im, lim(w / 2 - iw * fx, w - iw, 0), (h - ih) * (alto ? .5 : LENTES[est.lente].alto), iw, ih); };
  cena(par[0]); if (v < 1) { lx.save(); lx.beginPath(); lx.rect(w * v, 0, w, h); lx.clip(); cena(par[1]); lx.restore(); }
  $('#compara').style.setProperty('--v', v * 100 + '%');
}
$('#abas').innerHTML = LENTES.map((l, i) => `<button role="tab" data-l="${i}">${l.nome}</button>`).join('');
let lentesPerto = false;
function abreLente(i) { est.lente = i; [...$('#abas').children].forEach((b, k) => b.setAttribute('aria-selected', k === i)); $('#ladoCom').textContent = LENTES[i].com || LENTES[i].nome; $('#ladoSem').textContent = LENTES[i].sem || 'Lente comum'; $('#explica').textContent = LENTES[i].t; if (lentesPerto) montaLente(i).then((p) => { if (p && est.lente === i) { par = p; pintaLente(); } }).catch(() => {}); }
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
function termo(t) { $('.papel').dataset.on = t; $('#termoN').textContent = TERMOS[t][0]; $('#termoT').textContent = TERMOS[t][1]; document.querySelectorAll('[data-t]').forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', b.dataset.t === t); }); }
$('.papel').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) termo(b.dataset.t); }); termo('esf');

/* ---------- Loja e WhatsApp ---------- */
const MSG = {
  oi: () => 'Olá! Vim pelo site da Campo Visual.',
  armacao: () => `Olá! Vi no site a armação ${acha(est.modelo).nome}, cor ${CORES[est.cor].nome.toLowerCase()}${est.sol ? ', com lente de sol' : ''}. Vocês têm parecida na loja?`,
  lente: () => `Olá! Quero um orçamento de lente ${LENTES[est.lente].nome.toLowerCase()}.`,
  receita: () => 'Olá! Tenho a receita e quero um orçamento. Vou mandar a foto dela aqui.',
  agendar: () => 'Olá! Quero agendar um horário na ótica. Quais dias vocês têm?',
  exame: () => 'Olá! Ainda não tenho receita. Quando vai ter exame de vista?',
};
document.querySelectorAll('[data-zap]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; const liga = () => { a.href = `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(MSG[a.dataset.zap]())}`; }; liga(); for (const n of ['pointerdown', 'focus', 'click']) a.addEventListener(n, liga); });
document.querySelectorAll('[data-cidade]').forEach((e) => { e.textContent = L.cidade; }); $('#insta').href = `https://www.instagram.com/${L.instagram}/`; if (L.endereco) { $('#endereco').hidden = false; $('#endereco').textContent = L.endereco; }
{ const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Recife', weekday: 'short', day: '2-digit', month: '2-digit', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((q) => [q.type, q.value])), m = +p.hour * 60 + +p.minute, feriado = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].includes(p.month + '-' + p.day), util = !feriado && !['Sat', 'Sun'].includes(p.weekday); $('#aberto').textContent = util && m >= L.abre && m < L.fecha ? 'No horário de atendimento agora' : 'Fora do horário agora. Pode deixar mensagem.'; }

{ let y0 = scrollY; addEventListener('scroll', () => { if (Math.abs(scrollY - y0) < 12) return; $('.flutua').classList.toggle('sobe', scrollY < y0); y0 = scrollY; }, { passive: true }); } // no celular o botão flutuante só aparece quando a pessoa volta para cima

/* ---------- Partida ---------- */
html.classList.add('js'); mede(); borra(3); escolhe({}, false).catch(() => {}); comecaIntro();
abre('rua').then((i) => { nitida = i; pinta(); }); aberta.then(() => NIVEIS.forEach((n, i) => setTimeout(() => borra(n), i * 90)));
addEventListener('resize', () => { mede(); pintaLente(); });
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); lentesPerto = true; abreLente(est.lente); } }, { rootMargin: '600px' }).observe($('#lentes'));
{ const o = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('nitido'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); document.querySelectorAll('.foca').forEach((e) => o.observe(e)); }
abreLente(0);
{ const l = [...document.querySelectorAll('.topo nav a')], o = new IntersectionObserver((v) => v.forEach((e) => { const a = l.find((x) => x.hash === '#' + e.target.id); if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -49% 0px' }); document.querySelectorAll('.folha').forEach((s) => o.observe(s)); }
