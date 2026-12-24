// Visor 3D: carregado só quando a pessoa chega perto da seção.
import { montaOculos, palco, quandoTartaruga } from './oculos3d.js';
import { acha } from './modelos.js';
export function criaVisor(canvas) {
  const { r, c, T } = palco(canvas), cam = new T.PerspectiveCamera(24, 1, 10, 2000), giro = new T.Group(); c.add(giro);
  let alvo = -.55, ang = -1.2, inc = .1, alvoInc = .1, atual, pedido = 0, visivel = true, pega = null;
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mede() {
    const b = canvas.getBoundingClientRect(); if (!b.width) return;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(b.width, b.height, false);
    cam.aspect = b.width / b.height; const larg = 182; cam.position.set(0, 6, Math.max(larg / cam.aspect, 105) / 2 / Math.tan(12 * Math.PI / 180) + 40); cam.lookAt(0, -3, -30); cam.updateProjectionMatrix(); anda();
  }
  function quadro() {
    pedido = 0; ang += (alvo - ang) * (parado ? 1 : .11); inc += (alvoInc - inc) * .11;
    giro.rotation.set(inc, ang, 0); r.render(c, cam);
    if (visivel && Math.abs(alvo - ang) + Math.abs(alvoInc - inc) > .0008) anda();
  }
  const anda = () => { if (!pedido && visivel) pedido = requestAnimationFrame(quadro); };
  quandoTartaruga(() => anda());
  canvas.addEventListener('pointerdown', (e) => { pega = [e.clientX, e.clientY, alvo, alvoInc]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!pega) return; alvo = pega[2] + (e.clientX - pega[0]) * .009; alvoInc = Math.max(-.5, Math.min(.7, pega[3] + (e.clientY - pega[1]) * .005)); anda(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { pega = null; });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (d) { e.preventDefault(); alvo += d; anda(); } });
  new ResizeObserver(mede).observe(canvas);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; anda(); }).observe(canvas);
  return {
    mostra(id, cor, sol, girando) {
      if (atual) { giro.remove(atual); atual.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
      atual = montaOculos(acha(id), cor, { lentes: sol ? 'sol' : 'clara' }); atual.position.z = 30; giro.add(atual);
      if (girando && !parado) { ang = alvo - .7; } mede(); anda();
    },
  };
}
