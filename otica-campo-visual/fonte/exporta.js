// Página de trabalho: entrega a geometria de cada armação para o Blender (fonte/estudio.py).
import * as T from 'three';
import { montaOculos } from './oculos3d.js';
import { MODELOS, CORES_DO_TIPO, acha } from './modelos.js';
window.LISTA = MODELOS.map((m) => [m.id, m.tipo, CORES_DO_TIPO[m.tipo]]);
window.exporta = (id) => {
  const g = montaOculos(acha(id), CORES_DO_TIPO[acha(id).tipo][0], { lentes: 'clara' }), pecas = []; g.updateMatrixWorld(true);
  g.traverse((o) => { if (!o.isMesh) return; const k = o.geometry.clone().applyMatrix4(o.matrixWorld), r = (a) => Array.from(a, (v) => +v.toFixed(4));
    pecas.push({ parte: o.userData.parte, haste: !!o.userData.haste, p: r(k.attributes.position.array), n: r(k.attributes.normal.array), uv: k.attributes.uv ? r(k.attributes.uv.array) : null, i: k.index ? Array.from(k.index.array) : null }); });
  return pecas;
};
