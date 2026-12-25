import { MODELOS, MARCAS, VISTA, acha, daMarca, marcaDe } from './marcas-dados.js';
const $ = (s) => document.querySelector(s), L = window.LOJA, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const est = { marca: MODELOS[0].marca, modelo: MODELOS[0].id, cor: MODELOS[0].cores[0].id, sol: false, lado: false, lente: 0 };
const pasta = 'assets/marcas-v1/', mini = (c) => `${pasta}mini/${c}.webp`, src = (c) => `${pasta}${c}.webp`, lado = (c) => `${pasta}lado/${c}.webp`, fotos = {}; // c: modelo e cor, como no código da marca
const pronto = (i) => (window.createImageBitmap ? createImageBitmap(i) : i.decode().then(() => i)).catch(() => i); // já aberta na memória: o primeiro desenho não trava
const foto = (c) => (fotos[c] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => pronto(i).then(ok); i.onerror = no; i.src = src(c); }));
const leves = {}, leve = (c) => (leves[c] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = mini(c); }));
const traco = (v) => v.lentes.map((l) => 'M' + l.map((p) => p.join(' ')).join('L') + 'Z').join(''), meio = (l) => { const x = l.map((p) => p[0]); return (Math.min(...x) + Math.max(...x)) / 2; };
const corDe = () => acha(est.modelo).cores.find((c) => c.id === est.cor);
let antes = null, desde = 0, armacao = null; // { img, path, cx: centro de cada lente }

const abre = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => pronto(i).then(ok); i.onerror = no; i.src = `assets/fotos/${n}.webp`; });

/* ---------- A rua fora de foco ---------- */
const LARG = 1600, ALT = 900, NIVEIS = [.5, 1, 1.5, 2, 3, 4, 5, 6];
const ACHADOS = [{ id: 'gato', x: 788, y: 385, nome: 'o gato' }, { id: 'pipa', x: 947, y: 378, nome: 'a pipa' }, { id: 'onibus', x: 1182, y: 645, nome: 'o ônibus' }];
const rua = $('#rua'), rx = rua.getContext('2d'), pega = $('#oculos'), borradas = {};
let foco = 0, emFoco = 0, nitida, W = 0, H = 0, esc = 1, dpr = 1, pos = { x: 1.35, y: .6 }, vista = .5, pedido = 0, ruaVisivel = false, chegou = false;
const borra = (g) => (borradas[g] ??= (() => { const b = {}; abre('rua-' + String(g).replace('.', '')).then((i) => { b.img = i; pinta(); }).catch(() => {}); return b; })());
function mede() {
  const b = { width: rua.clientWidth, height: rua.clientHeight }; if (b.width === W && Math.abs(b.height - H) < 90) return; // a barra do navegador no celular não redesenha
  W = b.width; H = b.height; dpr = Math.min(devicePixelRatio || 1, 2); rua.width = W * dpr; rua.height = H * dpr; esc = Math.max(H / ALT, W / LARG); pinta();
}
const larguraOculos = () => Math.min(W * .94, 720);
function pinta() { if (!pedido) pedido = requestAnimationFrame(quadro); }
function quadro() {
  pedido = 0; if (!ruaVisivel) return;
  const alvo = chegou ? lim(pos.x, 0, 1) : .5; vista = calmo ? alvo : vista + (alvo - vista) * .14; if (Math.abs(alvo - vista) > .0006) pinta();
  const px = pos.x * W, py = pos.y * H, dx = -(LARG * esc - W) * vista, dy = (H - ALT * esc) / 2, lw = larguraOculos(), mm = lw / VISTA.w, cena = (im) => rx.drawImage(im, dx, dy, LARG * esc, ALT * esc);
  rx.setTransform(dpr, 0, 0, dpr, 0, 0); rx.imageSmoothingQuality = 'high';
  const df = emFoco - foco; if (Math.abs(df) > .001) { foco = calmo ? emFoco : foco + Math.sign(df) * Math.min(Math.abs(df), .028); pinta(); } const sua = foco * foco * (3 - 2 * foco), g = +$('#grau').value * (1 - sua), k = NIVEIS.findIndex((n) => n >= g), b = borra(NIVEIS[k]), a = k ? borra(NIVEIS[k - 1]) : b, base = a.img || b.img || borradas[3]?.img; if (!base) return;
  cena(base); if (a.img && b.img && a !== b) { rx.globalAlpha = (g - NIVEIS[k - 1]) / (NIVEIS[k] - NIVEIS[k - 1]); cena(b.img); rx.globalAlpha = 1; }
  if (g < .5 && nitida) { rx.globalAlpha = 1 - g / .5; cena(nitida); rx.globalAlpha = 1; } // "Em foco": o grau vai caindo até a rua ficar nítida
  if (armacao && nitida) {
    rx.save(); rx.translate(px, py); rx.scale(mm, mm); rx.save(); rx.clip(armacao.path); rx.scale(1 / mm, 1 / mm); rx.translate(-px, -py); cena(nitida);
    if (est.sol) { rx.fillStyle = 'rgba(10,30,36,.5)'; rx.fillRect(0, 0, W, H); } rx.restore();
    const v = rx.createLinearGradient(-60, -30, 40, 30); v.addColorStop(0, 'rgba(190,225,255,.17)'); v.addColorStop(.3, 'rgba(190,225,255,.03)'); v.addColorStop(1, 'rgba(120,255,210,.06)'); rx.fillStyle = v; rx.fill(armacao.path);
    rx.shadowColor = 'rgba(2,8,40,.6)'; rx.shadowBlur = 20 * dpr; rx.shadowOffsetY = 11 * dpr; rx.drawImage(armacao.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); rx.restore();
    if (chegou) for (const c of ACHADOS) if (!c.ok && armacao.cx.some((x) => Math.hypot(c.x * esc + dx - px - x * mm, c.y * esc + dy - py) < 16 * mm)) { c.ok = 1; $('#a-' + c.id).classList.add('sim'); }
  }
  const h = lw * VISTA.h / VISTA.w; pega.style.width = lw + 'px'; pega.style.height = h + 'px'; pega.style.transform = `translate(${px - lw / 2}px,${py - h / 2}px)`;
}
function poe(x, y) { pos.x = lim(x, .03, .97); pos.y = lim(y, .24, .86); pinta(); }
let entrou = false; const lugar = () => ({ x: W < 700 ? .48 : .5, y: W < 700 ? .6 : .64 });
function entra() { // os óculos deslizam da direita quando a rua aparece na tela
  if (entrou) return; entrou = true; const fim = lugar(); if (calmo) { chegou = true; return poe(fim.x, fim.y); } let t0 = 0; pos.y = fim.y;
  requestAnimationFrame(function anda(t) { if (chegou) return; t0 ||= t; const k = lim((t - t0) / 1200, 0, 1); pos.x = 1.35 + (fim.x - 1.35) * (1 - (1 - k) ** 3); pinta(); if (k < 1) requestAnimationFrame(anda); else chegou = true; });
}
let g0 = null; pega.addEventListener('pointerdown', (e) => { chegou = true; g0 = [e.clientX - pos.x * W, e.clientY - pos.y * H]; pega.setPointerCapture(e.pointerId); });
pega.addEventListener('pointermove', (e) => { if (g0) poe((e.clientX - g0[0]) / W, (e.clientY - g0[1]) / H); });
for (const n of ['pointerup', 'pointercancel']) pega.addEventListener(n, () => { g0 = null; });
pega.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, -.03], ArrowDown: [0, .03] }[e.key]; if (d) { e.preventDefault(); chegou = true; poe(pos.x + d[0], pos.y + d[1]); } });
const focar = (v) => { emFoco = v; $('#foco').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.f === v)); pinta(); };
$('#foco').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) focar(+b.dataset.f); });
$('#grau').addEventListener('input', (e) => { if (emFoco) focar(0); $('#grauV').textContent = (+e.target.value).toFixed(2).replace('.', ','); pinta(); });
$('#achados').innerHTML = '<li><strong>Ache</strong></li>' + ACHADOS.map((a) => `<li id="a-${a.id}">${a.nome}</li>`).join('');
new IntersectionObserver(([e]) => { ruaVisivel = e.isIntersecting; if (ruaVisivel) pinta(); }).observe($('#jogo'));
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); borra(3); abre('rua').then((i) => { nitida = i; pinta(); }).catch(() => {}); NIVEIS.forEach((n, i) => setTimeout(() => borra(n), 300 + i * 90)); } }, { rootMargin: '900px' }).observe($('#jogo')); // as fotos da rua só são baixadas quando a pessoa chega perto
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); (function espera() { armacao && nitida ? entra() : setTimeout(espera, 80); })(); } }, { threshold: .35 }).observe($('#jogo'));
new IntersectionObserver(([e]) => $('.flutua').classList.toggle('ve', !e.isIntersecting)).observe($('.marco'));

/* A rua sobe por cima dos óculos: chega como um cartão menor e abre até ocupar a tela, enquanto a parte dos óculos fica parada e recua. */
if (!calmo) {
  const cx = $('.sobe'), de = $('#armacoes'), para = $('#jogo'); let ped = 0, ult = -1; cx.classList.add('efeito');
  const anda = () => {
    ped = 0; const alt = de.offsetHeight, fica = Math.min(0, innerHeight - alt); de.style.top = fica + 'px';
    const p = lim((scrollY + fica) / (alt + fica) || 0, 0, 1) * (scrollY + fica > 0 ? 1 : 0); if (p === ult || !fimIntro.ok) return; ult = p; const s = 1 - (1 - p) ** 2;
    para.style.transform = p < 1 ? `scale(${.8 + .2 * s})` : ''; de.style.transform = p ? `scale(${1 - .1 * p})` : ''; de.style.opacity = p ? 1 - .55 * p : ''; de.style.visibility = p === 1 ? 'hidden' : '';
  }, pede = () => { ped ||= requestAnimationFrame(anda); };
  addEventListener('scroll', pede, { passive: true }); addEventListener('resize', () => { ult = -1; pede(); }); setTimeout(() => aberta.then(() => { ult = -1; pede(); })); pede();
}
document.addEventListener('click', (e) => { if (e.target.closest('a[href="#armacoes"]')) { e.preventDefault(); scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' }); } });

/* A entrada pelo olho: a câmera avança até a pupila e o site já está lá dentro. Toca toda vez que o site é aberto; só não toca em link direto para outra parte (#provador etc.). */
const intro = $('#intro'), html = document.documentElement, palco = $('#armacoes'), vis = $('.visor');
let avisaAberta; const aberta = new Promise((ok) => { avisaAberta = ok; }); // o que não aparece na abertura espera ela terminar
// Pupila no vídeo, a cada quadro a partir do 48: centro (fração da altura, a partir do meio) e raio (fração da altura). Medida com fonte/pupila.py.
const PUPILA = [[0.0021,0.0083,0.1419],[0.0003,0.0079,0.1435],[-0.0024,0.0071,0.1458],[-0.0059,0.0059,0.1488],[-0.0094,0.0043,0.1523],[-0.0116,0.0026,0.1562],[-0.0116,0.0011,0.1603],[-0.0098,0.0002,0.1646],[-0.008,-0.0001,0.1688],[-0.0073,-0.0001,0.1728],[-0.0073,-0.0001,0.1764],[-0.0075,-0.0002,0.1798],[-0.0073,-0.0011,0.1833],[-0.0069,-0.0029,0.187],[-0.0063,-0.006,0.1911],[-0.0058,-0.0102,0.1957],[-0.0059,-0.0148,0.2009],[-0.0068,-0.0192,0.2066],[-0.0082,-0.023,0.2125],[-0.0095,-0.0257,0.2188],[-0.0097,-0.0277,0.2257],[-0.0091,-0.0294,0.2334],[-0.0086,-0.0313,0.2423],[-0.0096,-0.0332,0.2526],[-0.0128,-0.0352,0.2644],[-0.0175,-0.0375,0.2777],[-0.0231,-0.0403,0.2921],[-0.0283,-0.0436,0.3077],[-0.0324,-0.047,0.324],[-0.0351,-0.0505,0.3414],[-0.0367,-0.0543,0.36],[-0.0385,-0.059,0.3804],[-0.0416,-0.065,0.4031],[-0.0464,-0.0731,0.4286],[-0.0525,-0.0833,0.457],[-0.0587,-0.0952,0.488],[-0.0642,-0.1073,0.5208],[-0.0695,-0.119,0.5554],[-0.0769,-0.133,0.5958],[-0.0861,-0.1507,0.6446],[-0.0972,-0.1761,0.7072],[-0.1056,-0.2025,0.7709],[-0.1123,-0.2266,0.8256]];
function pupila(q) { const k = lim(q - 48, 0, PUPILA.length - 1), i = Math.min(Math.floor(k), PUPILA.length - 2), f = k - i, a = PUPILA[i], b = PUPILA[i + 1], alem = Math.max(0, q - 48 - PUPILA.length + 1); return [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * f + (n === 2 ? alem * .13 : 0)); }
function abrePalco(q, t) { // q: quadro do vídeo; t: segundos desde que o site apareceu na pupila
  const w = innerWidth, h = intro.clientHeight, alt = Math.max(h, w / (w / h < .6 ? .6 : 16 / 9)), [px, py, r] = pupila(q), x = w / 2 + px * alt, y = h / 2 + py * alt, e = 1 - (1 - lim(t / 1.5, 0, 1)) ** 4;
  palco.style.clipPath = `circle(${r * alt * .965}px at ${x}px ${y}px)`; palco.style.opacity = lim((q - 49) / 9, 0, 1);
  const b = abrePalco.b, z = .2 + .8 * e; vis.style.transform = `translate(${(x - b[0]) * (1 - e)}px,${(y - b[1]) * (1 - e)}px) scale(${z})`; return r;
}
function fimIntro(corta) {
  if (fimIntro.ok) return; fimIntro.ok = 1;
  palco.style.clipPath = palco.style.opacity = ''; html.classList.remove('em-intro'); intro.remove(); if (corta) { vis.style.transform = ''; palco.animate([{ opacity: 0 }, { opacity: 1 }], 350); } setTimeout(avisaAberta, corta ? 400 : 900);
}
function comecaIntro() {
  let sem = 0; try { sem = sessionStorage.semAbertura; } catch {} // chave usada só nos testes
  const direto = location.hash && location.hash !== '#armacoes';
  if (!direto) { try { history.scrollRestoration = 'manual'; } catch {} scrollTo(0, 0); } // recarregar no meio da página também começa pela abertura
  if (sem || direto) { intro.remove(); fimIntro.ok = 1; html.classList.remove('em-intro'); return avisaAberta(); }
  const v = intro.querySelector('video'), olho = intro.querySelector('.foto'); let rodando = 0;
  if (calmo) { $('#pular').addEventListener('click', () => fimIntro(true)); Promise.race([olho.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 3000))]).then(() => { intro.classList.add('foto-pronta'); setTimeout(() => fimIntro(true), 1700); }); return; } // celular com animações reduzidas: o olho aparece e o site entra, sem o mergulho
  v.src = innerWidth / innerHeight < .6 ? 'assets/pupila-cel.mp4' : 'assets/pupila-pc.mp4'; // o vídeo em pé cobre telas até 0,6 de proporção
  const vai = (semVideo) => { // o relógio é o do vídeo; se ele não toca, a própria foto aproxima no mesmo ritmo
    if (rodando || fimIntro.ok) return; rodando = 1; intro.classList.add('vai'); const b = vis.getBoundingClientRect(); abrePalco.b = [b.left + b.width / 2, b.top + b.height / 2]; let t0 = 0, r0 = 0, ult = 0, qa = 0;
    requestAnimationFrame(function anda(t) {
      if (fimIntro.ok && !r0) return; t0 ||= t; if (!semVideo && !v.ended && v.currentTime !== ult) { ult = v.currentTime; t0 = t - ult * 1000; } // entre dois quadros do vídeo, segue pelo relógio
      const q = qa = Math.max(qa, Math.min((t - t0) * .06 + (semVideo ? 44 : 0), semVideo || v.ended ? 1e4 : ult * 60 + 3)); if (q >= 49) r0 ||= t;
      if (fimIntro.ok) { const e = 1 - (1 - lim((t - r0) / 1500, 0, 1)) ** 4, [x, y] = fim0; vis.style.transform = e < 1 ? `translate(${x * (1 - e)}px,${y * (1 - e)}px) scale(${.2 + .8 * e})` : ''; if (e < 1) requestAnimationFrame(anda); return; }
      const r = abrePalco(q, r0 ? (t - r0) / 1000 : 0); if (semVideo) { const [px, py] = pupila(q), k = r / .1202; olho.style.transform = `translate(${px * 100}vh,${py * 100}vh) scale(${k})`; }
      if (q >= 97) { const p = pupila(q), alt = Math.max(intro.clientHeight, innerWidth / (innerWidth / intro.clientHeight < .6 ? .6 : 16 / 9)); fim0 = [innerWidth / 2 + p[0] * alt - abrePalco.b[0], intro.clientHeight / 2 + p[1] * alt - abrePalco.b[1]]; fimIntro(); }
      requestAnimationFrame(anda);
    });
  }; let fim0 = [0, 0];
  v.addEventListener('playing', () => { const mostra = () => { intro.classList.add('toca'); vai(); }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(mostra) : setTimeout(mostra, 60); }, { once: true });
  const semVideo = () => { if (!rodando) { v.pause(); vai(true); } }, pula = () => fimIntro(true); $('#pular').addEventListener('click', pula); addEventListener('scroll', () => { if (scrollY > 80) pula(); }, { passive: true });
  const espera = (p, ms) => Promise.race([p.catch(() => {}), new Promise((ok) => setTimeout(ok, ms))]);
  // o olho só aparece inteiro, e o tempo da logo conta a partir daí; a foto dos óculos precisa estar pronta antes do mergulho
  espera(olho.decode(), 4000).then(() => { intro.classList.add('foto-pronta'); setTimeout(() => { if (fimIntro.ok) return; Promise.all([espera($('#visorFoto').decode(), 4000), v.readyState >= 3 ? 0 : espera(new Promise((ok) => v.addEventListener('canplay', ok, { once: true })), 3500)]).then(() => { v.play().catch(semVideo); setTimeout(semVideo, 1500); setTimeout(() => { if (!fimIntro.ok) pula(); }, 6000); }); }, 350); });
}

/* ---------- Armações ---------- */
const giro = $('#giro');
function encaixa() { const w = vis.clientWidth, h = vis.clientHeight; if (!w) return; const l = Math.min(w * (w < 700 ? .94 : .62), h * .96 * VISTA.w / VISTA.h, 1040); giro.style.width = l + 'px'; giro.style.height = l * VISTA.h / VISTA.w + 'px'; }
new ResizeObserver(encaixa).observe(vis);
for (const lista of [$('#marcas'), $('#marcas2')]) lista.innerHTML = MARCAS.map((b) => `<button role="radio" data-marca="${b.id}">${b.nome}</button>`).join('');
function listaModelos() {
  const l = daMarca(est.marca);
  $('#modelos').innerHTML = l.map((m) => `<button role="radio" data-m="${m.id}"><img src="${mini(m.cores[0].id)}" width="1092" height="462" alt=""><span>${m.nome}</span></button>`).join('');
  $('#troca').innerHTML = l.map((m) => `<button data-m="${m.id}" aria-label="${m.nome}"><img src="${mini(m.cores[0].id)}" width="1092" height="462" alt=""></button>`).join('');
}
let tres = null; // visor 3D, quando já carregou
function vira(de = 1) { if (tres || calmo || !fimIntro.ok) return; giro.animate([{ transform: `perspective(1100px) rotateY(${de * 48}deg) scale(.94)`, opacity: .15 }, { opacity: 1, offset: .4 }, { transform: 'perspective(1100px) rotateY(0) scale(1)', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.16,.84,.3,1)' }); }
function olha(l, de = 1) { est.lado = l; giro.classList.toggle('de-lado', l); $('#vista').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', !!+b.dataset.v === l)); vira(de); }
const mostra3d = (entra) => { const cor = est.cor; return tres.mostra({ id: cor, sol: est.sol, entra }).catch(() => { if (est.cor === cor) vis.classList.remove('tres'); }); }; // sem o 3D desta peça, a foto volta
aberta.then(() => setTimeout(() => (window.requestIdleCallback || setTimeout)(async () => { // só depois da abertura, para ela não travar
  try {
    const { criaVisor } = await import(String('./visor3d.js')), tela = $('#tres'), v = criaVisor(tela, giro, { parado: calmo, virou: (l) => { if (l !== est.lado) olha(l); } }); tela.addEventListener('caiu', () => { tres = null; vis.classList.remove('tres'); });
    let certo; do { tres = v; certo = est.cor; const ok = await mostra3d(false); if (ok) vis.classList.add('tres'); } while (certo !== est.cor); if (est.lado) v.vai(true);
  } catch { tres = null; }
}, { timeout: 1500 }), calmo ? 0 : 1600));
async function escolhe(troca = {}, girar = true) {
  if (troca.marca && troca.marca !== est.marca) troca.modelo = daMarca(troca.marca)[0].id;
  Object.assign(est, troca); let m = acha(est.modelo); est.marca = m.marca; if (!m.cores.some((c) => c.id === est.cor)) est.cor = m.cores[0].id;
  const v = corDe(), marca = marcaDe(m).nome, novaMarca = $('#modelos').dataset.marca !== m.marca; if (novaMarca) { listaModelos(); $('#modelos').dataset.marca = m.marca; }
  $('#palavra').textContent = m.nome; $('#palavra').style.setProperty('--letras', Math.max(8, m.nome.length)); $('#armacoes').style.setProperty('--palco', v.palco); $('#nomeArm').textContent = $('#usando').textContent = `${marca} ${m.nome}, ${v.nome.toLowerCase()}`;
  document.querySelectorAll('[data-marca]').forEach((b) => b.setAttribute('aria-checked', b.dataset.marca === m.marca));
  for (const lista of [$('#cores'), $('#cores2')]) { lista.classList.toggle('uma', m.cores.length < 2); if (lista.dataset.m !== m.id) { lista.dataset.m = m.id; lista.innerHTML = m.cores.map((c) => `<button role="radio" data-c="${c.id}" aria-label="${c.nome}" title="${c.nome}" style="--c:${c.hex}"></button>`).join(''); }
  lista.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b.dataset.c === est.cor)); }
  $('#modelos').querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-checked', b.dataset.m === m.id));
  $('#troca').querySelectorAll('button').forEach((b) => { const eu = b.dataset.m === m.id; if (eu) b.firstChild.src = mini(est.cor); b.setAttribute('aria-pressed', eu); });
  { const c = $('#troca'), b = c.querySelector(`[data-m=${m.id}]`); c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: calmo || novaMarca ? 'auto' : 'smooth' }); }
  $('#modelos').querySelector(`[data-m=${m.id}] img`).src = mini(est.cor);
  const f = $('#visorFoto'), l = $('#visorLado'), cor = est.cor, d = traco(v); if (f.dataset.c !== cor) { // a miniatura já baixada aparece na hora; a foto grande entra quando chega
    f.dataset.c = cor; const parada = !fimIntro.ok; f.src = parada ? src(cor) : mini(cor); if (!parada) foto(cor).then(() => { if (est.cor === cor) f.src = src(cor); }).catch(() => {}); l.removeAttribute('src'); aberta.then(() => { if (est.cor === cor) { l.width = v.lado[0]; l.height = v.lado[1]; l.src = lado(cor); } });
    $('#vidro').setAttribute('d', d); f.alt = `${marca} ${m.nome} de frente`; l.alt = `${marca} ${m.nome} de lado`; if (girar) vira(); if (tres && girar && est.lado) olha(false); if (tres) mostra3d(girar).then((ok) => { if (ok) vis.classList.add('tres'); }); } else if (tres) mostra3d(false);
  giro.classList.toggle('sol', est.sol);
  const vale = () => cor === est.cor, veste = (img, nova) => { if (nova && armacao) { antes = armacao; desde = 0; } armacao = { img, path: new Path2D(d), cx: v.lentes.map(meio) }; pinta(); pintaRosto(); };
  let grande = 0, ja = 0; const p = foto(cor); // a miniatura, que já está na página, veste o rosto na hora; a foto grande entra por cima quando chega
  leve(cor).then((img) => { if (vale() && !grande) { ja = 1; veste(img, true); } }).catch(() => {});
  const img = await p; if (vale()) { grande = 1; veste(img, !ja); if (lentesPerto && est.lente === 3) abreLente(3); }
}
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.marca) escolhe({ marca: b.dataset.marca }); if (b.dataset.m) escolhe({ modelo: b.dataset.m }); if (b.dataset.c) escolhe({ cor: b.dataset.c }, false); if (b.dataset.v) { olha(!!+b.dataset.v); if (tres) tres.vai(est.lado); } });
$('#sol').addEventListener('change', (e) => { if (!tres && e.target.checked && est.lado) olha(false); escolhe({ sol: e.target.checked }, false); });
{ // arrastar inclina a armação; passando do ponto, troca entre a foto de frente e a de lado
  let x0 = null, dx = 0; const solta = () => { if (x0 === null) return; x0 = null; const v = dx; dx = 0; const t = giro.style.transform; giro.style.transform = ''; if (Math.abs(v) > 60) olha(!est.lado, -Math.sign(v)); else if (t && !calmo) giro.animate([{ transform: t }, { transform: 'perspective(1100px) rotateY(0)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); };
  vis.addEventListener('pointerdown', (e) => { if (tres || e.target.closest('button')) return; x0 = e.clientX; vis.setPointerCapture(e.pointerId); });
  vis.addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; giro.style.transform = `perspective(1100px) rotateY(${lim(dx * .28, -42, 42)}deg)`; });
  for (const n of ['pointerup', 'pointercancel']) vis.addEventListener(n, solta);
}

/* ---------- Provador ---------- */
const rosto = $('#rosto'), qx = rosto.getContext('2d'), esp = $('#espelho'); rosto.width = 880; rosto.height = 1100;
let modeloG = null, rostoVisivel = false, retrato = null, modelo = null, olhos = [[346.8, 454.9], [550.8, 454.1]];
abre('rosto-p').then((i) => { modelo = i; pintaRosto(); }).catch(() => {});
function some(x, a, b, topo, h) { // o fundo da foto vira a cor da página nas bordas
  for (const [p, q] of [[a, a + (b - a) * .1], [b, b - (b - a) * .1]]) { const g = x.createLinearGradient(p, 0, q, 0); g.addColorStop(0, '#0268cd'); g.addColorStop(1, 'rgba(2,104,205,0)'); x.fillStyle = g; x.fillRect(Math.min(p, q) - 1, topo, Math.abs(q - p) + 2, h); }
}
const SOMBRA = 'rgba(40,14,0,.5)';
function pintaRosto(semPontos) {
  const im = retrato || modelo; if (!im) return; { const k = Math.max(880 / im.width, 1100 / im.height), w = im.width * k, h = im.height * k; qx.drawImage(im, (880 - w) / 2, (1100 - h) / 2, w, h); }
  if (!armacao) return; const [a, b] = olhos, d = Math.hypot(b[0] - a[0], b[1] - a[1]), mm = d / 63 * +$('#tam').value;
  const poeArm = (r, some, sobe) => {
    qx.save(); qx.globalAlpha = some; qx.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); qx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); qx.scale(mm, mm); qx.translate(0, 2.5 - sobe);
    if (est.sol) { const g = qx.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, 'rgba(12,26,30,.93)'); g.addColorStop(1, 'rgba(24,46,46,.74)'); qx.fillStyle = g; } else { const g = qx.createLinearGradient(-60, -30, 50, 30); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.35, 'rgba(255,255,255,.03)'); g.addColorStop(1, 'rgba(160,220,255,.12)'); qx.fillStyle = g; } qx.fill(r.path);
    qx.shadowColor = SOMBRA; qx.shadowBlur = 14; qx.shadowOffsetY = 9 + sobe * mm * .5; qx.drawImage(r.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); qx.restore();
  };
  if (antes && !calmo && rostoVisivel) { // a armação antiga sobe e some; a nova desce e assenta no rosto
    const t = performance.now(); desde ||= t; const k = lim((t - desde) / 480, 0, 1), e = 1 - (1 - k) ** 3; if (k < .5) poeArm(antes, 1 - k * 2, 26 * k * k); poeArm(armacao, lim(k * 2.4 - .3, 0, 1), 20 * (1 - e));
    if (k < 1) { cancelAnimationFrame(pintaRosto.q); pintaRosto.q = requestAnimationFrame(() => pintaRosto()); } else antes = null;
  } else { antes = null; poeArm(armacao, 1, 0); }
  [$('#olhoE'), $('#olhoD')].forEach((p, i) => { p.style.left = olhos[i][0] / 8.8 + '%'; p.style.top = olhos[i][1] / 11 + '%'; });
}
new IntersectionObserver(([e]) => { rostoVisivel = e.isIntersecting; }).observe(esp);
// chegando perto, as fotos dos outros modelos já vão sendo baixadas, uma de cada vez
new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); aberta.then(async () => { for (const m of daMarca(est.marca)) await foto(m.cores[0].id).catch(() => {}); }); }, { rootMargin: '1200px' }).observe(esp);
// a fila de armações funciona como filtro de câmera: a que para no meio vai para o rosto
{ const f = $('#troca'); let espera = 0, dedo = false; const fim = () => { if (dedo) return; const c = f.scrollLeft + f.clientWidth / 2, b = [...f.children].reduce((x, y) => (Math.abs(y.offsetLeft + y.offsetWidth / 2 - c) < Math.abs(x.offsetLeft + x.offsetWidth / 2 - c) ? y : x)); if (rostoVisivel && b && b.dataset.m !== est.modelo) escolhe({ modelo: b.dataset.m }); };
  f.addEventListener('scroll', () => { clearTimeout(espera); espera = setTimeout(fim, 110); }, { passive: true }); f.addEventListener('touchstart', () => { dedo = true; }, { passive: true }); for (const n of ['touchend', 'touchcancel']) f.addEventListener(n, () => { dedo = false; clearTimeout(espera); espera = setTimeout(fim, 160); }, { passive: true }); }
$('#tam').addEventListener('input', () => pintaRosto());
$('#foto').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const i = new Image(), u = URL.createObjectURL(f); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const k = Math.min(1, 1600 / Math.max(i.width, i.height)); retrato = tela(i.width * k, i.height * k); retrato.getContext('2d').drawImage(i, 0, 0, retrato.width, retrato.height); URL.revokeObjectURL(u); }
  catch { $('#passo').textContent = 'Essa foto não abriu. Tente outra, em JPG ou PNG.'; return; }
  olhos = [[350, 480], [530, 480]]; esp.classList.add('sua'); for (const s of ['#olhoE', '#olhoD', '#salvar', '#ajuste']) $(s).hidden = false;
  $('#passo').textContent = 'Arraste os dois pontos amarelos até o meio dos seus olhos. Os óculos se encaixam e os pontos somem sozinhos.'; $('#rotuloFoto span').textContent = 'Trocar a foto'; pintaRosto(); pontos(9000); $('#provador').scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' });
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
  x.fillStyle = '#0268cd'; x.fillRect(0, 0, 2000, 1125); const k = 1420 / modeloG.width; x.drawImage(modeloG, 290, -290, 1420, modeloG.height * k); some(x, 290, 1710, 0, 1125); if (!armacao) return;
  const f = 1420 / 2304, a = [908 * f + 290, 1287 * f - 290], b = [1442 * f + 290, 1285 * f - 290], mm = (b[0] - a[0]) / 63; x.save(); x.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2.5 * mm); x.scale(mm, mm);
  const g = x.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, sol ? 'rgba(20,24,22,.93)' : 'rgba(255,255,255,.12)'); g.addColorStop(1, sol ? 'rgba(48,46,36,.78)' : 'rgba(255,255,255,.02)'); x.fillStyle = g; x.fill(armacao.path); x.shadowColor = SOMBRA; x.shadowBlur = 14; x.shadowOffsetY = 9; x.drawImage(armacao.img, -VISTA.w / 2, -VISTA.h / 2, VISTA.w, VISTA.h); x.restore();
  if (sol) { x.save(); x.globalCompositeOperation = 'soft-light'; const s = x.createLinearGradient(1700, 0, 300, 1125); s.addColorStop(0, 'rgba(255,236,170,.95)'); s.addColorStop(1, 'rgba(255,214,140,.25)'); x.fillStyle = s; x.fillRect(0, 0, 2000, 1125); x.restore(); }
}
async function montaLente(i) {
  if (i === 3) { modeloG ??= await abre('rosto'); const s = tela(2000, 1125), c = tela(2000, 1125); noRosto(s.getContext('2d'), 0); noRosto(c.getContext('2d'), 1); return [s, c]; }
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
  armacao: () => `Olá! Vi no site a armação ${marcaDe(acha(est.modelo)).nome} ${acha(est.modelo).nome}, cor ${corDe().nome.toLowerCase()} (${est.cor.toUpperCase()})${est.sol ? ', com lente de sol' : ''}. Vocês têm na loja?`,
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
html.classList.add('js'); mede(); encaixa(); escolhe({}, false).catch(() => {}); comecaIntro();
addEventListener('resize', () => { mede(); encaixa(); pintaLente(); });
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); lentesPerto = true; abreLente(est.lente); } }, { rootMargin: '600px' }).observe($('#lentes'));
{ const o = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('nitido'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); document.querySelectorAll('.foca').forEach((e) => o.observe(e)); }
abreLente(0);
{ const l = [...document.querySelectorAll('.topo nav a')], o = new IntersectionObserver((v) => v.forEach((e) => { const a = l.find((x) => x.hash === '#' + (e.target.id || 'armacoes')); if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -49% 0px' }); document.querySelectorAll('.folha,.marco').forEach((s) => o.observe(s)); }
