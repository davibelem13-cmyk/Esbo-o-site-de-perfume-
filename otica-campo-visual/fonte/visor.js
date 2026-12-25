// Visor 3D: carregado só quando a pessoa chega perto da seção.
import { montaOculos, palco, chao } from './oculos3d.js';
import { acha, CORES, camera } from './modelos.js';
export function criaVisor(canvas) {
  const { r, c, T, ambiente } = palco(canvas), sombra = chao(r, c), cam = new T.PerspectiveCamera(24, 1, 10, 2000), giro = new T.Group(); c.add(giro);
  const DESCANSO = innerWidth < 600 ? -.38 : -.55, mola = (x, v, a, w, s) => { const y = x - a, j = v + w * y, e = Math.exp(-w * s); return [a + (y + j * s) * e, (v - w * j * s) * e]; }; // mola sem balanço: sai e chega devagar
  let alvo = DESCANSO, ang = -1.2, inc = .1, alvoInc = .1, vAng = 0, vInc = 0, forca = 4, mostraAte = 0, atual, pedido = 0, visivel = true, pega = null, antes = 0, abre = 1, vel = 0, ultimo = null;
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mede() {
    const b = canvas.getBoundingClientRect(); if (!b.width) return;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(b.width, b.height, false);
    cam.aspect = b.width / b.height; const k = camera(b.width, b.height); cam.position.set(...k.olho); cam.lookAt(...k.alvo); cam.updateProjectionMatrix(); anda();
  }
  function quadro(t) {
    const dt = antes ? Math.min(50, t - antes) : 16, s = dt / 1000; pedido = 0; abre = Math.min(1, abre + dt / 1300);
    if (mostraAte) { mostraAte -= dt; if (mostraAte <= 0) { mostraAte = 0; alvo = DESCANSO; } } // apresentação: vira para um lado e depois assenta do outro
    if (parado) { ang = alvo; inc = alvoInc; } else { [ang, vAng] = mola(ang, vAng, alvo, forca, s); [inc, vInc] = mola(inc, vInc, alvoInc, forca, s); }
    for (const [k, h] of (atual?.userData.hastes || []).entries()) { const e = Math.max(0, Math.min(1, abre * 1.25 - k * .25)); h.eixo.rotation.y = h.s * 1.42 * (1 - e) ** 3; } // as hastes abrem uma depois da outra
    giro.rotation.set(inc, ang, 0); sombra(); r.render(c, cam);
    if (visivel && (abre < 1 || mostraAte || Math.abs(vAng) + Math.abs(vInc) > .002 || Math.abs(alvo - ang) + Math.abs(alvoInc - inc) > .0008)) { antes = t; anda(); } else antes = 0;
  }
  const anda = () => { if (!pedido && visivel) pedido = requestAnimationFrame(quadro); };
  canvas.addEventListener('pointerdown', (e) => { mostraAte = 0; forca = 26; alvo = ang; alvoInc = inc; pega = [e.clientX, e.clientY, alvo, alvoInc]; vel = 0; ultimo = [e.clientX, e.timeStamp]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!pega) return; const dt = e.timeStamp - ultimo[1]; if (dt > 0) { vel = vel * .6 + (e.clientX - ultimo[0]) / dt * .4; ultimo = [e.clientX, e.timeStamp]; } alvo = pega[2] + (e.clientX - pega[0]) * .009; alvoInc = Math.max(-.5, Math.min(.7, pega[3] + (e.clientY - pega[1]) * .005)); anda(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (pega && !parado) { forca = 2.8; if (e.timeStamp - ultimo[1] < 80) { vAng = Math.max(-9, Math.min(9, vel * 9)); alvo = ang + vAng / forca; } anda(); } pega = null; }); // solta com embalo
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (d) { e.preventDefault(); mostraAte = 0; forca = 6; alvo += d; anda(); } });
  new ResizeObserver(mede).observe(canvas);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; antes = 0; anda(); }).observe(canvas);
  return {
    mostra(id, cor, sol, girando, pronto) {
      if (atual) { giro.remove(atual); atual.traverse((o) => { if (!o.geometry?.userData.guarda) o.geometry?.dispose(); o.material?.dispose(); }); }
      ambiente(CORES[cor].palco); atual = montaOculos(acha(id), cor, { lentes: sol ? 'sol' : 'clara' }); atual.position.z = 30; giro.add(atual);
      if (pronto) /* a primeira começa de frente, igual à foto, e então vira */ { ang = 0; inc = 0; vAng = vInc = 0; forca = 3.6; alvo = 0; alvoInc = 0; if (parado) alvo = DESCANSO; } else if (girando && !parado) { mostraAte = 0; alvo = DESCANSO; alvoInc = .1; forca = 4; ang = alvo + 1.25; vAng = 0; abre = 0; } if (!pronto) { mede(); return anda(); }
      const vis = visivel; visivel = false; mede(); r.compileAsync(c, cam).catch(() => {}).then(() => { visivel = vis; antes = 0; anda(); pronto(); if (!parado) setTimeout(() => { if (pega || alvo) return; alvo = .5; alvoInc = .1; mostraAte = 850; anda(); }, 380); }); // na primeira vez os efeitos são preparados sem travar a página
    },
  };
}
