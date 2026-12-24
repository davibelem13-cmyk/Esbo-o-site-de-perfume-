// Página de trabalho: fotografa cada armação de frente para assets/armacoes.
import { montaOculos, palco } from './oculos3d.js';
import { MODELOS, CORES_DO_TIPO, VISTA, acha } from './modelos.js';
const cv = document.createElement('canvas'), { r, c, T } = palco(cv, { preserveDrawingBuffer: true });
const S = 7; r.setSize(VISTA.w * S, VISTA.h * S, false);
const cam = new T.OrthographicCamera(-VISTA.w / 2, VISTA.w / 2, VISTA.h / 2, -VISTA.h / 2, 1, 500); cam.position.z = 200;
window.LISTA = MODELOS.flatMap((m) => CORES_DO_TIPO[m.tipo].map((k) => [m.id, k]));
window.tira = (id, cor) => { const g = montaOculos(acha(id), cor, { lentes: null, hastes: false }); c.add(g); r.render(c, cam); c.remove(g); return cv.toDataURL('image/webp', .9); };
window.gira = (id, cor, a, sol) => { const g = montaOculos(acha(id), cor, { lentes: sol ? 'sol' : 'clara' }); g.rotation.set(.12, a, 0); c.add(g); const k = new T.PerspectiveCamera(24, VISTA.w / VISTA.h, 1, 3000); k.position.z = 210; k.lookAt(0, 0, -30); r.render(c, k); c.remove(g); return cv.toDataURL('image/webp', .9); };
