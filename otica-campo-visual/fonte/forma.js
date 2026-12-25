// Worker: transforma o contorno em peça de acetato com volume, fora da linha principal, para a página não travar.
import { placa } from './placa.js';
import { curva } from './curva.js';
export function forma(d) {
  const pos = [], nor = [], idx = [], op = { passo: .5, PAREDE: 1.25, QUINA: .75, COROA: .5, BORDA: 1.02 }, esp = (r) => r.map(([x, y]) => [-x, y]).reverse();
  const pecas = d.tipo === 'misto' ? [[d.fora, d.furo], [esp(d.fora), esp(d.furo)]] : [[d.fora, d.furo, esp(d.furo)]];
  for (const [anel, ...furos] of pecas) {
    const g = placa(anel, furos, op), n0 = pos.length / 3;
    for (let i = 0; i < g.pos.length; i += 3) { const x = g.pos[i]; pos.push(x, g.pos[i + 1], g.pos[i + 2] + curva(x)); const nx = g.nor[i] + .0032 * x * g.nor[i + 2], l = Math.hypot(nx, g.nor[i + 1], g.nor[i + 2]) || 1; nor.push(nx / l, g.nor[i + 1] / l, g.nor[i + 2] / l); }
    for (const i of g.idx) idx.push(i + n0);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = (e) => { const f = forma(e.data.d); postMessage({ n: e.data.n, f }, [f.pos.buffer, f.nor.buffer, f.idx.buffer]); };
