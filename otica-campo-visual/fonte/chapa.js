// Frente de acetato como sai da fresa: lateral reta, quina polida e face quase plana. A leve coroa da face vem de uma "bolha" (equação de Poisson) presa no contorno, então o brilho corre liso.
import * as T from 'three';
const PAREDE = 1.35, QUINA = .62, coroa = (U) => .36 * (1 - Math.exp(-Math.max(0, U) / 3)), incl = (U) => .36 / 3 * Math.exp(-Math.max(0, U) / 3);
export const FACE = PAREDE + QUINA + .2; // altura da face, para assentar os rebites
export function chapaBoleada(anel, buracos, passo = .32) {
  const area = (r) => r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  const aneis = [area(anel) > 0 ? anel : [...anel].reverse(), ...buracos.map((b) => (area(b) < 0 ? b : [...b].reverse()))]; // material sempre à esquerda
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of anel) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 -= 3 * passo; y0 -= 3 * passo; const W = Math.ceil((x1 - x0) / passo) + 4, H = Math.ceil((y1 - y0) / passo) + 4, d = new Float32Array(W * H).fill(1e6), R = 9;
  for (const r of aneis) r.forEach((a, i) => { // distância com sinal, só perto do contorno
    const b = r[(i + 1) % r.length], ex = b[0] - a[0], ey = b[1] - a[1], L = ex * ex + ey * ey || 1e-9, mx = Math.round(((a[0] + b[0]) / 2 - x0) / passo), my = Math.round(((a[1] + b[1]) / 2 - y0) / passo);
    for (let j = Math.max(0, my - R); j <= Math.min(H - 1, my + R); j++) for (let k = Math.max(0, mx - R); k <= Math.min(W - 1, mx + R); k++) {
      const px = x0 + k * passo - a[0], py = y0 + j * passo - a[1], t = Math.max(0, Math.min(1, (px * ex + py * ey) / L)), q = Math.hypot(px - t * ex, py - t * ey), o = j * W + k;
      if (q < Math.abs(d[o]) - 1e-7) d[o] = ex * py - ey * px >= 0 ? q : -q;
    }
  });
  for (let j = 0; j < H; j++) { let s = -1; for (let k = 0; k < W; k++) { const o = j * W + k; if (Math.abs(d[o]) > 1e5) d[o] = s * 9; else s = Math.sign(d[o]) || 1; } }
  const u = new Float32Array(W * H), dentro = []; for (let o = 0; o < W * H; o++) if (d[o] > 0) dentro.push(o);
  const viz = [1, -1, W, -W], h2 = passo * passo;
  for (let v = 0; v < 110; v++) for (let cor = 0; cor < 2; cor++) for (const o of dentro) {
    if (((o % W) + Math.floor(o / W) & 1) !== cor) continue; let soma = 0, peso = 4;
    for (const n of viz) { const q = d[o + n]; if (q > 0) soma += u[o + n]; else { const t = Math.max(.12, d[o] / (d[o] - q)); peso += (1 - t) / t; } }
    u[o] += 1.8 * ((soma + h2) / peso - u[o]);
  }
  for (let o = W; o < W * H - W; o++) if (d[o] <= 0) { let m = 0, n = 0; for (const v of viz) if (d[o + v] > 0) { m += u[o + v] * d[o] / Math.max(.25 * passo, d[o + v]); n++; } if (n) u[o] = Math.max(-.6, m / n); }
  const le = (x, y) => { const fx = (x - x0) / passo, fy = (y - y0) / passo, k = Math.floor(fx), j = Math.floor(fy), a = fx - k, b = fy - j, o = j * W + k; return (u[o] * (1 - a) + u[o + 1] * a) * (1 - b) + (u[o + W] * (1 - a) + u[o + W + 1] * a) * b; };
  const pos = [], nor = [], uv = [], idx = [], alt = (U) => PAREDE + QUINA + coroa(U);
  const poe = (x, y, z, nx, ny, nz) => { const l = Math.hypot(nx, ny, nz) || 1; for (const s of [1, -1]) { pos.push(x, y, s * z); nor.push(nx / l, ny / l, s * nz / l); uv.push(x, y); } return pos.length / 3 - 2; };
  const tri = (a, b, c) => idx.push(a, b, c, a + 1, c + 1, b + 1);
  const BORDA = .9, F = [[0, 0, 1, 0], [0, PAREDE, 1, 0], ...[15, 30, 45, 60, 75, 90].map((g) => { const t = g * Math.PI / 180; return [QUINA * (1 - Math.cos(t)), PAREDE + QUINA * Math.sin(t), Math.cos(t), Math.sin(t)]; }), [BORDA + .08, PAREDE + QUINA, 0, 1]]; // [recuo, altura, normal para fora, normal para a frente]
  for (const r of aneis) { // faixa da borda, acompanhando o contorno
    const M = r.length, N = r.map((p, i) => { const a = r[(i + M - 1) % M], b = r[(i + 1) % M], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const base = r.map((p, i) => Math.max(.05, le(p[0] + N[i][0] * .8, p[1] + N[i][1] * .8) / .8)); // inclinação da bolha junto da borda
    const lisa = base.map((_, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += base[(i + k + M) % M]; return s / 9; }), ini = pos.length / 3;
    r.forEach((p, i) => F.forEach(([q, z, nf, nz]) => { const w = Math.min(1, q / .8), U = q * (lisa[i] * (1 - w) + base[i] * w), k = nf - incl(U) * nz * -lisa[i]; poe(p[0] + N[i][0] * q, p[1] + N[i][1] * q, z + coroa(U) * nz, -N[i][0] * k, -N[i][1] * k, nz || 1e-4); }));
    const K = F.length; for (let i = 0; i < M; i++) for (let k = 0; k < K - 1; k++) { const a = ini + (i * K + k) * 2, b = ini + (((i + 1) % M) * K + k) * 2; tri(a, b, a + 2); tri(b, b + 2, a + 2); }
  }
  const mapa = new Map(), no = (x, y, ch) => { let i = mapa.get(ch); if (i === undefined) { const e = passo * .75; i = poe(x, y, alt(le(x, y)), (alt(le(x - e, y)) - alt(le(x + e, y))) / (2 * e), (alt(le(x, y - e)) - alt(le(x, y + e))) / (2 * e), 1); mapa.set(ch, i); } return i; };
  for (let j = 1; j < H - 2; j++) for (let k = 1; k < W - 2; k++) { // miolo, recortado na faixa
    const c = [[k, j], [k + 1, j], [k + 1, j + 1], [k, j + 1]], v = c.map(([a, b]) => d[b * W + a] - BORDA); if (v.every((q) => q <= 0)) continue; const poli = [];
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4, [a, b] = c[i], [e, f] = c[n]; if (v[i] > 0) poli.push(no(x0 + a * passo, y0 + b * passo, b * W + a)); if (v[i] > 0 !== v[n] > 0) { const t = v[i] / (v[i] - v[n]); poli.push(no(x0 + (a + (e - a) * t) * passo, y0 + (b + (f - b) * t) * passo, `${Math.min(b * W + a, f * W + e)}_${a === e ? 'v' : 'h'}`)); } }
    for (let i = 1; i < poli.length - 1; i++) tri(poli[0], poli[i], poli[i + 1]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
