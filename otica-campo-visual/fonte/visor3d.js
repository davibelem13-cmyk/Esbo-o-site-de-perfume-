// Visor 3D das armações reais. Carregado só depois da abertura; o contorno vira volume num worker.
import { T, estudio, monta, vidros } from './real3d.js';
const BASE = 'assets/marcas-3d-v1/', D = 560, RECUO = 34, DESCANSO = -.46, LADO = -1.12;
export function criaVisor(canvas, giro, { parado, virou = () => {} }) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); r.setClearColor(0, 0); r.toneMapping = T.NoToneMapping;
  const c = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 50, 1500), eixo = new T.Group(), luz = new T.DirectionalLight('#fff6ea', .9); cam.position.z = D + RECUO; c.add(eixo, luz); luz.position.set(-40, 120, 160); c.environment = estudio(r);
  const tela = document.createElement('canvas'); tela.width = tela.height = 128; const q = tela.getContext('2d'), gr = q.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(7,18,55,.26)'); gr.addColorStop(.5, 'rgba(7,18,55,.1)'); gr.addColorStop(1, 'rgba(7,18,55,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
  const sombra = new T.Mesh(new T.PlaneGeometry(210, 210), new T.MeshBasicMaterial({ map: new T.CanvasTexture(tela), transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.set(0, -38, -34); sombra.renderOrder = -1; eixo.add(sombra);
  const w = new Worker('forma.js'), espera = new Map(), guarda = new Map(); w.onmessage = ({ data }) => { espera.get(data.n)?.(data.f); espera.delete(data.n); };
  const mola = (x, v, a, k, s) => { const y = x - a, j = v + k * y, e = Math.exp(-k * s); return [a + (y + j * s) * e, (v - k * j * s) * e]; };
  let ang = 0, vA = 0, alvo = 0, inc = 0, vI = 0, alvoI = 0, forca = 4, abre = 1, atual = null, quer = null, pedido = 0, antes = 0, visivel = true, pega = null, vel = 0, ult = null;
  const carrega = (id, lentes, semAro) => { if (!guarda.has(id)) { const p = (async () => {
    const [d, img] = await Promise.all([fetch(BASE + id + '.json').then((x) => { if (!x.ok) throw x.status; return x.json(); }), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = BASE + id + '.webp'; }).then(async (i) => { await i.decode(); return i; })]);
    Object.assign(d, { lentes, semAro }); const f = await new Promise((ok) => { espera.set(id, ok); w.postMessage({ n: id, d }); });
    const t = new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return monta(d, f, t, false);
  })(); p.catch(() => guarda.delete(id)); guarda.set(id, p); } return guarda.get(id); };
  function mede() { const b = canvas.getBoundingClientRect(), l = giro.offsetWidth, W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !l) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(W, H, false); cam.aspect = W / H; cam.fov = 2 * Math.atan(H / l * 156 / 2 / D) * 180 / Math.PI;
    const dy = giro.offsetTop + giro.offsetHeight / 2 - (canvas.offsetTop + H / 2); cam.setViewOffset(W, H, 0, -dy, W, H); cam.updateProjectionMatrix(); anda(); }
  const pousa = () => { const s = Math.sin(ang), k = canvas.clientWidth < 700 ? 1 - .3 * s * s : 1; eixo.rotation.set(inc, ang, 0); eixo.scale.setScalar(k); eixo.position.x = (canvas.clientWidth < 700 ? 50 : 24) * s * Math.abs(s); }; // de lado, a peça recua e volta para o meio, para a haste caber na tela
  function quadro(t) {
    const s = (antes ? Math.min(50, t - antes) : 16) / 1000; pedido = 0; abre = Math.min(1, abre + s / 1.1);
    if (parado) { ang = alvo; inc = alvoI; abre = 1; } else { [ang, vA] = mola(ang, vA, alvo, forca, s); [inc, vI] = mola(inc, vI, alvoI, forca, s); }
    if (atual) atual.userData.hastes.forEach(({ e, s: l }, k) => { const v = lim(abre * 1.25 - k * .25); e.rotation.y = l * -1.45 * (1 - v) ** 3; });
    pousa(); r.render(c, cam);
    if (visivel && (abre < 1 || Math.abs(vA) + Math.abs(vI) > .002 || Math.abs(alvo - ang) + Math.abs(alvoI - inc) > .0008)) { antes = t; anda(); } else antes = 0;
  }
  const lim = (v) => Math.max(0, Math.min(1, v)), anda = () => { if (!pedido && visivel) pedido = requestAnimationFrame(quadro); };
  canvas.addEventListener('pointerdown', (e) => { forca = 26; alvo = ang; alvoI = inc; vel = 0; pega = [e.clientX, e.clientY, ang, inc]; ult = [e.clientX, e.timeStamp]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!pega) return; const dt = e.timeStamp - ult[1]; if (dt > 0) { vel = vel * .6 + (e.clientX - ult[0]) / dt * .4; ult = [e.clientX, e.timeStamp]; } alvo = pega[2] + (e.clientX - pega[0]) * .009; alvoI = Math.max(-.45, Math.min(.65, pega[3] + (e.clientY - pega[1]) * .005)); anda(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (pega && !parado) { forca = 2.8; if (e.timeStamp - ult[1] < 80) { vA = Math.max(-9, Math.min(9, vel * 9)); alvo = ang + vA / forca; } anda(); } if (pega) virou(Math.abs(Math.sin(alvo)) > .75); pega = null; });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (d) { e.preventDefault(); forca = 6; alvo += d; anda(); } });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.dispatchEvent(new Event('caiu')); });
  new ResizeObserver(mede).observe(canvas); new ResizeObserver(mede).observe(giro); new IntersectionObserver(([e]) => { visivel = e.isIntersecting; antes = 0; anda(); }).observe(canvas);
  const perto = (a) => a + Math.round((ang - a) / (2 * Math.PI)) * 2 * Math.PI; // volta pelo caminho curto
  return {
    async mostra({ id, lentes, semAro, sol, entra }) {
      quer = id; const g = await carrega(id, lentes, semAro); if (quer !== id) return false; const primeira = !atual, muda = atual !== g;
      if (muda) { if (primeira) { eixo.add(g); g.position.z = RECUO; mede(); await r.compileAsync(c, cam).catch(() => {}); if (quer !== id) { eixo.remove(g); return false; } } else { eixo.remove(atual); eixo.add(g); g.position.z = RECUO; } atual = g; }
      g.userData.lentes.forEach((o) => { o.material = vidros[!!sol]; });
      if (primeira) { ang = inc = vA = vI = 0; alvo = 0; alvoI = 0; if (parado) alvo = DESCANSO; else setTimeout(() => { if (pega || alvo) return; forca = 3; alvo = DESCANSO; alvoI = .1; anda(); }, 420); }
      else if (muda && entra && !parado) { forca = 4; alvo = perto(DESCANSO); alvoI = .1; ang = alvo + 1.1; vA = 0; abre = 0; }
      if (parado) ang = alvo; pousa(); r.render(c, cam); anda(); return true;
    },
    vai(lado) { forca = 4.5; alvo = perto(lado ? LADO : 0); alvoI = lado ? .08 : 0; anda(); },
    aquece(id, lentes, semAro) { carrega(id, lentes, semAro).catch(() => {}); }, _pose(a, i = .1) { ang = alvo = a; inc = alvoI = i; vA = vI = 0; abre = 1; pousa(); atual.userData.hastes.forEach(({ e }) => { e.rotation.y = 0; }); r.render(c, cam); }, info: () => r.info.render,
  };
}
