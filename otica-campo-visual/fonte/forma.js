// Worker: transforma o contorno da foto em peça com volume, fora da linha principal, para a página não travar.
import { placa } from './placa.js';
const curva = (x) => -x * x * .0011, sobe = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function forma(d) {
  const fio = d.tipo === 'metal', pos = [], nor = [], uv = [], idx = [];
  const op = fio ? { passo: .3, PAREDE: .35, QUINA: .3, COROA: .1, BORDA: .38 } : { passo: .5 };
  // plaquetas do nariz: tudo o que sobra entre as lentes, abaixo da ponte, vai para trás da frente
  const aros = fio ? d.pecas.flatMap((q) => q.slice(1)).filter((f) => f.length > 90) : d.lentes, dist = (x, y) => { let m = 1e9; for (const l of aros) for (const [a, b] of l) { const q = (a - x) ** 2 + (b - y) ** 2; if (q < m) m = q; } return Math.sqrt(m); };
  const recua = (x, y) => (d.tipo === 'acetato' || Math.abs(x) > 17 || y > d.pad ? 0 : -4.6 * sobe(d.tipo === 'misto' ? 3.6 : 1.7, d.tipo === 'misto' ? 6 : 4.2, dist(x, y)) * sobe(d.pad, d.pad - 3, y));
  for (const [anel, ...furos] of d.pecas) {
    const g = placa(anel, furos, op), n0 = pos.length / 3;
    for (let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i], y = g.pos[i + 1]; pos.push(x, y, g.pos[i + 2] + curva(x) + recua(x, y));
      const nx = g.nor[i] + .0022 * x * g.nor[i + 2], l = Math.hypot(nx, g.nor[i + 1], g.nor[i + 2]) || 1; nor.push(nx / l, g.nor[i + 1] / l, g.nor[i + 2] / l);
      const k = Math.abs(g.nor[i + 2]) < .5 ? fio ? .25 : 1.3 : 0; uv.push((x - nx / l * k + 78) / 156, (y - g.nor[i + 1] / l * k + 33) / 66); // a lateral usa a cor de dentro da peça, sem o serrilhado da borda da foto
    }
    for (const i of g.idx) idx.push(i + n0);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint32Array(idx) };
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = (e) => { const f = forma(e.data.d); postMessage({ n: e.data.n, f }, [f.pos.buffer, f.nor.buffer, f.uv.buffer, f.idx.buffer]); };
