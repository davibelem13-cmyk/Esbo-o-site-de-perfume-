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

/* A abertura: o olho da logo abre, a logo se completa e entra em foco, e a câmera entra pela pupila, onde o site já está. Toca toda vez que o site é aberto; só não toca em link direto para outra parte (#provador etc.). */
const intro = $('#intro'), html = document.documentElement, palco = $('#armacoes'), vis = $('.visor');
let avisaAberta; const aberta = new Promise((ok) => { avisaAberta = ok; }); // o que não aparece na abertura espera ela terminar
const ABRE = [.25, .95], MERGULHA = 2.35, DURA = 1.15; // segundos: olho abrindo, início e duração do mergulho
const faixa = (t, a, b) => lim((t - a) / (b - a), 0, 1), sai = (k) => 1 - (1 - k) ** 3;
function fimIntro(corta) {
  if (fimIntro.ok) return; fimIntro.ok = 1; palco.style.clipPath = ''; html.classList.remove('em-intro'); intro.remove(); vis.style.transform = '';
  if (corta) palco.animate([{ opacity: 0 }, { opacity: 1 }], 350); setTimeout(avisaAberta, corta ? 400 : 350);
}
function comecaIntro() {
  let sem = 0; try { sem = sessionStorage.semAbertura; } catch {} // chave usada só nos testes
  const direto = location.hash && location.hash !== '#armacoes';
  if (!direto) { try { history.scrollRestoration = 'manual'; } catch {} scrollTo(0, 0); } // recarregar no meio da página também começa pela abertura
  if (sem || direto) { intro.remove(); fimIntro.ok = 1; html.classList.remove('em-intro'); return avisaAberta(); }
  const q = (c) => intro.querySelector(c), selo = q('.selo'), aro = q('.aro'), disco = q('.disco'), anel = q('.anel'), nome = q('.nome'), pup = q('.pupila'), raios = q('.raios'), brilho = q('.brilho');
  const olho = (k) => { // k: 0 fechado, 1 aberto como na logo
    const c = 338 - 176 * k + 22 * (1 - k), b = 338 + 158 * k + 26 * (1 - k), f = `M284 338Q540 ${2 * (338 - 114 * k) - 338 + 24 * (1 - k)} 796 338Q540 ${2 * (338 + 114 * k) - 338 + 26 * (1 - k)} 284 338Z`;
    q('.fenda').setAttribute('d', f); q('.branco').setAttribute('d', f); q('.sombra').setAttribute('d', `M284 338Q540 ${130 + 232 * (1 - k)} 796 338Q540 ${200 + 172 * (1 - k)} 284 338Z`);
    q('.cima').setAttribute('d', `M266 326Q540 ${2 * c - 356} 816 326Q540 ${2 * c - 288} 266 326Z`); q('.baixo').setAttribute('d', `M264 352Q540 ${2 * b - 346} 818 352Q540 ${2 * b - 374} 264 352Z`);
  };
  const parada = () => { olho(1); disco.style.opacity = nome.style.opacity = anel.style.opacity = 1; anel.style.strokeDashoffset = 0; };
  $('#pular').addEventListener('click', () => fimIntro(true)); addEventListener('scroll', () => { if (scrollY > 80) fimIntro(true); }, { passive: true });
  if (calmo) { parada(); setTimeout(() => fimIntro(true), 1800); return; } // celular com animações reduzidas: a logo aparece parada e o site entra
  const pronta = Promise.race([$('#visorFoto').decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 3500))]); let pode = 0, t0 = 0, ant = 0, t = 0, de; pronta.then(() => { pode = 1; });
  olho(0); requestAnimationFrame(function anda(agora) {
    if (fimIntro.ok) return; t0 ||= ant = agora; t += Math.min(50, agora - ant) / 1000; ant = agora; if (!pode) t = Math.min(t, MERGULHA); // o mergulho espera a foto dos óculos; um engasgo não pula pedaço
    const ab = faixa(t, ...ABRE), k = ab < 1 ? sai(ab) : 1, dc = sai(faixa(t, .7, 1.35)), tx = sai(faixa(t, 1.05, 1.75));
    if (t < MERGULHA + .1) {
      olho(k); disco.style.opacity = dc; disco.style.transform = `scale(${.55 + .45 * dc})`; { const g = sai(faixa(t, .75, 1.6)); anel.style.strokeDashoffset = 1 - g; anel.style.opacity = g ? 1 : 0; }
      nome.style.opacity = tx; nome.style.filter = tx < 1 ? `blur(${(1 - tx) * 14}px)` : ''; pup.setAttribute('r', 74 - 28 * sai(faixa(t, .6, 1.3))); raios.style.transform = `rotate(${-50 * (1 - sai(faixa(t, .4, 1.7)))}deg)`;
      selo.style.transform = `scale(${1.14 - .14 * sai(faixa(t, 0, 2))})`;
    }
    if (t >= MERGULHA) { // a pupila cresce até virar a tela inteira
      if (!de) { const b = selo.getBoundingClientRect(), v = vis.getBoundingClientRect(); de = { x: b.left + b.width * 540 / 1088, y: b.top + b.height * 338 / 1088, r: b.width * 46 / 1088, vw: v.width, vx: v.left + v.width / 2, vy: v.top + v.height / 2, max: Math.hypot(innerWidth, intro.clientHeight) }; selo.style.transformOrigin = `${540 / 10.88}% ${338 / 10.88}%`; brilho.style.opacity = 0; }
      const p = faixa(t, MERGULHA, MERGULHA + DURA), z = Math.pow(de.max / de.r, p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2), m = p * p * (3 - 2 * p), x = de.x + (de.vx - de.x) * m, y = de.y + (de.vy - de.y) * m, r = de.r * z, e = sai(faixa(p, .12, 1));
      selo.style.transform = `translate(${x - de.x}px,${y - de.y}px) scale(${z})`; nome.style.opacity = 1 - faixa(p, .1, .4); palco.style.clipPath = `circle(${r * .985}px at ${x}px ${y}px)`; palco.style.opacity = faixa(p, .1, .42); vis.style.transform = `translate(${(x - de.vx) * (1 - e)}px,${(y - de.vy) * (1 - e)}px) scale(${Math.min(.16 + .84 * e, r * 1.75 / de.vw)})`;
      if (p === 1) { palco.style.opacity = ''; return fimIntro(); }
    }
    requestAnimationFrame(anda);
  });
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
// Moldes do 3D: o contorno de cada armação vira volume num worker, sem ocupar a página. Começa durante a abertura, para o 3D estar pronto quando ela termina.
const moldes = new Map(), espera = new Map(); let forma = null;
function molde(id) {
  if (!moldes.has(id)) { const p = (async () => {
    if (!forma) { forma = new Worker('forma.js'); forma.onmessage = ({ data }) => { espera.get(data.n)?.(data.f); espera.delete(data.n); }; }
    const d = await fetch(`assets/marcas-3d-v2/${id}.json`).then((x) => { if (!x.ok) throw x.status; return x.json(); }); return { d, f: d.fora && await new Promise((ok) => { espera.set(id, ok); forma.postMessage({ n: id, d }); }) };
  })(); p.catch(() => moldes.delete(id)); moldes.set(id, p); } return moldes.get(id);
}
const folga = (f, max) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: max }) : setTimeout(f, 60));
function vira(de = 1) { if (tres || calmo || !fimIntro.ok) return; giro.animate([{ transform: `perspective(1100px) rotateY(${de * 48}deg) scale(.94)`, opacity: .15 }, { opacity: 1, offset: .4 }, { transform: 'perspective(1100px) rotateY(0) scale(1)', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.16,.84,.3,1)' }); }
function olha(l, de = 1) { est.lado = l; giro.classList.toggle('de-lado', l); $('#vista').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', !!+b.dataset.v === l)); vira(de); }
const mostra3d = (entra) => { const cor = est.cor; return tres.mostra({ id: cor, sol: est.sol, entra }).catch(() => { if (est.cor === cor) vis.classList.remove('tres'); }); }; // sem o 3D desta peça, a foto volta
// Durante a abertura só se baixa (o código e o molde da primeira armação), depois da foto dela; montar e ligar o 3D fica para depois, senão a abertura trava.
setTimeout(() => $('#visorFoto').decode().catch(() => {}).then(() => { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = 'visor3d.js'; document.head.append(l); molde(est.cor).catch(() => {}); }));
aberta.then(() => folga(async () => {
  try {
    const { criaVisor } = await import('./visor3d.js'), tela = $('#tres'), v = criaVisor(tela, giro, { molde, parado: calmo, virou: (l) => { if (l !== est.lado) olha(l); } }); tela.addEventListener('caiu', () => { tres = null; vis.classList.remove('tres'); });
    let certo; do { tres = v; certo = est.cor; const ok = await mostra3d(false); if (ok) vis.classList.add('tres'); } while (certo !== est.cor); if (est.lado) v.vai(true);
    adianta();
  } catch { tres = null; }
}, 300));
function adianta() { // as outras armações da marca ficam prontas aos poucos: trocar de modelo não espera
  const marca = est.marca, fila = daMarca(marca).map((m) => m.cores[0].id); (function uma() { const id = fila.shift(); if (id && tres && est.marca === marca) molde(id).catch(() => {}).then(() => folga(() => { if (tres) tres.aquece(id); folga(uma, 2000); }, 2000)); })();
}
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
    $('#vidro').setAttribute('d', d); f.alt = `${marca} ${m.nome} de frente`; l.alt = `${marca} ${m.nome} de lado`; if (girar) vira(); if (tres && girar && est.lado) olha(false); if (tres) mostra3d(girar).then((ok) => { if (ok) vis.classList.add('tres'); if (novaMarca) adianta(); }); } else if (tres) mostra3d(false);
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
  { nome: 'Antirreflexo', foco: .74, alto: .75, r: 'Menos reflexo à noite', t: 'A luz de poste e de farol atravessa a lente em vez de virar reflexo. Você enxerga melhor e as pessoas enxergam seus olhos.' },
  { nome: 'Multifocal', foco: .49, alto: 1, r: 'Longe e perto no mesmo óculos', t: 'Rua, computador e celular sem ficar tirando e botando. É a lente de quem tem adição na receita.' },
  { nome: 'Polarizada', foco: .54, alto: .7, r: 'Sem brilho no chão e na água', t: 'Corta o brilho que sobe do asfalto molhado, do rio e do vidro dos carros. Boa para quem dirige, pesca ou trabalha no sol.' },
  { nome: 'Fotossensível', foco: .5, alto: .5, sem: 'Dentro de casa', com: 'No sol', r: 'Clara em casa, escura no sol', t: 'A lente escurece sozinha. Serve para quem usa grau o dia inteiro e não quer andar com dois óculos.' },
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
  $('#compara').style.setProperty('--v', v * 100 + '%'); $('#ladoSem').classList.toggle('some', v < .36); $('#ladoCom').classList.toggle('some', v > .64); // no celular as etiquetas ficam paradas nos cantos e somem quando o lado delas fica estreito
}
$('#abas').innerHTML = LENTES.map((l, i) => `<button role="tab" data-l="${i}">${l.nome}</button>`).join('');
let lentesPerto = false;
function abreLente(i) { est.lente = i; [...$('#abas').children].forEach((b, k) => b.setAttribute('aria-selected', k === i)); $('#ladoCom').textContent = LENTES[i].com || LENTES[i].nome; $('#ladoSem').textContent = LENTES[i].sem || 'Lente comum'; $('#resumo').textContent = LENTES[i].r; $('#explica').textContent = LENTES[i].t; $('#divisa').value = 50; if (lentesPerto) montaLente(i).then((p) => { if (p && est.lente === i) { par = p; pintaLente(); } }).catch(() => {}); }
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
