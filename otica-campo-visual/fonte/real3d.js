// Armações reais em 3D: o desenho sai da foto da marca; a matéria (metal, acetato, silicone, cristal) é feita aqui, para a luz correr de verdade quando gira.
import * as T from 'three';
import { PECAS } from './pecas3d.js';
import { curva } from './curva.js';
const COMP = 143, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function estudio(r) { // estúdio de foto de joia: caixas de luz grandes sobre um entorno escuro, para o brilho ter desenho
  const s = new T.Scene(), geo = new T.SphereGeometry(100, 32, 24), cor = [], y = geo.attributes.position; for (let i = 0; i < y.count; i++) { const k = suave(-60, 90, y.getY(i)), v = .05 + .42 * k; cor.push(v * .94, v * .98, v * 1.08); } geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); s.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const luz = (p, w, h, f, t = '#ffffff') => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ side: T.DoubleSide, color: new T.Color(t).multiplyScalar(f) })); o.position.set(...p); o.lookAt(0, 0, 0); s.add(o); };
  luz([0, 34, 16], 60, 9, 7); luz([-36, 8, 20], 9, 40, 5, '#fff4e6'); luz([40, 2, 6], 6, 44, 6, '#eef4ff'); luz([0, 12, -42], 70, 10, 3); luz([0, -34, 10], 80, 26, .7);
  luz([-17, -2, 38], 5, 50, .02); luz([20, 0, 36], 9, 50, .02); luz([0, -14, 40], 60, 5, .03); // bandeiras pretas: dão o risco escuro do metal polido
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .012, .1, 300, { size: 256 }).texture; p.dispose(); return t;
}
const junta = (g, pos, idx, extra = {}) => { g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); for (const [n, [v, k]] of Object.entries(extra)) g.setAttribute(n, new T.Float32BufferAttribute(v, k)); g.setIndex(idx); g.computeVertexNormals(); return g; };
// Passa uma seção (superelipse de meia largura a e meia altura b) por um caminho. `cima` diz para onde aponta a altura.
function varre(C, { secao, cima = [0, 1, 0], M = 14, fecha = false, cor, exp = 1 }) {
  const N = C.length, pos = [], idx = [], cores = [], met = [], pot = (v) => Math.sign(v) * Math.abs(v) ** exp, t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), up = new T.Vector3(), V = C.map((p) => new T.Vector3(...p));
  for (let i = 0; i < N; i++) {
    t.subVectors(V[fecha ? (i + 1) % N : Math.min(N - 1, i + 1)], V[fecha ? (i + N - 1) % N : Math.max(0, i - 1)]).normalize(); up.set(...cima); u.crossVectors(up, t).normalize(); v.crossVectors(t, u).normalize();
    const s = N > 1 ? i / (N - 1) : 0, [a, b] = secao(s, i), c = cor?.(s, i);
    for (let j = 0; j < M; j++) { const f = j / M * Math.PI * 2, x = pot(Math.cos(f)) * a, y = pot(Math.sin(f)) * b; pos.push(V[i].x + u.x * x + v.x * y, V[i].y + u.y * x + v.y * y, V[i].z + u.z * x + v.z * y); if (c) { cores.push(...c[0]); met.push(c[1]); } }
  }
  for (let i = 0; i < (fecha ? N : N - 1); i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, d = (i + 1) % N * M + j, e = (i + 1) % N * M + (j + 1) % M; idx.push(a, b, d, b, e, d); }
  if (!fecha) for (const [i, k] of [[0, 1], [N - 1, 0]]) { const c = pos.length / 3; pos.push(V[i].x, V[i].y, V[i].z); if (cor) { const q = cor(i ? 1 : 0, i); cores.push(...q[0]); met.push(q[1]); } for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; k ? idx.push(c, b, a) : idx.push(c, a, b); } }
  return junta(new T.BufferGeometry(), pos, idx, cor ? { color: [cores, 3], metal: [met, 1] } : {});
}
const liso = (P, n) => new T.CatmullRomCurve3(P.map((p) => new T.Vector3(...p)), false, 'centripetal').getPoints(n).map((p) => p.toArray());
const lin = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const rampa = (L, x) => { let i = 0; while (i < L.length - 1 && x >= L[i + 1][0]) i++; const a = L[i], b = L[Math.min(L.length - 1, i + 1)], k = b[0] > a[0] ? lim((x - a[0]) / (b[0] - a[0])) : 0, p = lin(a[1]), q = lin(b[1]); return p.map((v, n) => v + (q[n] - v) * k); };
/* ---------- Materiais ---------- */
const metal = (cor) => new T.MeshPhysicalMaterial({ color: cor, metalness: 1, roughness: .16, envMapIntensity: 1.95 });
function misto(o = {}) { // cada ponto diz se é metal; o acetato leva verniz
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, metalness: 1, roughness: .3, clearcoat: 1, clearcoatRoughness: .05, specularIntensity: .35, ...o });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float metal; varying float vMetal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetal = metal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMetal;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = step(.5, vMetal); diffuseColor.rgb *= 1. + metalnessFactor * .75;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .18, step(.5, vMetal));').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - step(.5, vMetal) * .85;'); };
  m.customProgramCacheKey = () => 'misto'; return m;
}
function acetato(vaza = 0) { // o translúcido clareia onde a peça é fina e deixa ver um pouco do que está atrás
  return new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: 1, clearcoatRoughness: .05, specularIntensity: .35, transparent: vaza > .15, opacity: vaza > .15 ? 1 - vaza * .5 : 1, emissive: '#ffffff', emissiveIntensity: 0, side: T.FrontSide });
}
function vidro(sol) { // corpo quase invisível, reflexo por cima
  const m = new T.MeshPhysicalMaterial({ color: sol ? '#13201f' : '#e4f1ec', roughness: .02, side: T.DoubleSide, depthWrite: false, transparent: true, premultipliedAlpha: true }); m.defines.USE_UV = '';
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float beira = pow(1. - saturate(abs(dot(normalize(normal), normalize(vViewPosition)))), 2.5); vec3 brilho = max(outgoingLight - totalDiffuse, vec3(0.)) * vec3(${sol ? '1.' : '.55,.78,.8'}); float cobre = clamp(${sol ? '.82 + beira * .16 + (vUv.y - .5) * .24' : '.015 + beira * .16'}, 0., 1.); gl_FragColor = vec4(totalDiffuse, 1.);`)
    .replace('#include <premultiplied_alpha_fragment>', 'vec3 luz = linearToOutputTexel(vec4(min(brilho, vec3(1.)), 1.)).rgb; luz *= smoothstep(.1, .6, max(luz.r, max(luz.g, luz.b))) * .8 + .1; gl_FragColor = vec4(gl_FragColor.rgb * cobre * (1. - luz) + luz, cobre + (1. - cobre) * max(luz.r, max(luz.g, luz.b)));'); };
  m.customProgramCacheKey = () => 'v2' + sol; return m;
}
export const vidros = { false: vidro(false), true: vidro(true) };
const SILICONE = new T.MeshPhysicalMaterial({ color: '#f2f4f3', roughness: .2, clearcoat: 1, clearcoatRoughness: .1, transparent: true, opacity: .5 }), CRISTAL = new T.MeshPhysicalMaterial({ color: '#eef6ff', metalness: .85, roughness: .03, flatShading: true, envMapIntensity: 1.8, emissive: '#dbe8f5', emissiveIntensity: .35 });
/* ---------- Peças ---------- */
function lente(f) {
  const n = f.length, K = 7, mx = f.reduce((t, p) => t + p[0], 0) / n, my = f.reduce((t, p) => t + p[1], 0) / n, y0 = Math.min(...f.map((p) => p[1])), y1 = Math.max(...f.map((p) => p[1])), pos = [mx, my, curva(mx) + 1.6], uv = [.5, (my - y0) / (y1 - y0)], idx = [];
  for (let k = 1; k <= K; k++) for (const [a, b] of f) { const t = k / K, x = mx + (a - mx) * t, y = my + (b - my) * t; pos.push(x, y, curva(x) + 1.6 * (1 - t * t)); uv.push(.5, (y - y0) / (y1 - y0)); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(0, 1 + i, 1 + j); for (let k = 0; k < K - 1; k++) { const a = 1 + k * n, b = a + n; idx.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
  return junta(new T.BufferGeometry(), pos, idx, { uv: [uv, 2] });
}
function haste(d, p, lado) { // desce atrás da orelha e fecha de leve para dentro
  const N = 110, w0 = p.w || 1.55, ALT = p.h, alt = (s) => { if (ALT) return s < .06 ? ALT[0] + (ALT[1] - ALT[0]) * s / .06 : s < .3 ? ALT[1] + (ALT[2] - ALT[1]) * (s - .06) / .24 : ALT[2] + (ALT[3] - ALT[2]) * lim((s - .3) / .25); const k = lim(s / .6) * 24, i = Math.min(23, Math.floor(k)); return d.alt2[i] + (d.alt2[i + 1] - d.alt2[i]) * (k - i); };
  const troca = p.haste.find((q, i) => i && q[2] !== p.haste[i - 1][2] && q[0] > .3)?.[0] || .57, metade = p.haste[0][2], X = d.X - (metade ? 1.2 : w0 + .2), z0 = curva(X) - (d.tipo === 'metal' ? 6 : 1.6), PONTA = 2.7;
  const C = [], S = []; for (let i = 0; i <= N; i++) { const s = i / N, e = s * COMP, k = Math.max(0, e - 90), a = .92 * suave(-4, 42, k), quanto = i ? COMP / N : 0, u = C[i - 1]; // a curva da orelha gira aos poucos e segue reta
    C.push(i ? [X + 1.6 * Math.sin(lim(e / 92) * Math.PI) - .03 * e - (e > 80 ? ((e - 80) / 63) ** 2 * 5 : 0), u[1] - Math.sin(a) * quanto, u[2] - Math.cos(a) * quanto] : [X, d.yH, z0]); S.push(s); }
  const plast = (s) => (metade ? suave(troca - .002, troca + .006, s) : 1), dim = (s) => { const h = alt(s), pl = plast(s), g = suave(.55, .9, s), r = (1 - s) * COMP, f = r < 4 ? Math.sqrt(Math.max(.004, 1 - ((4 - r) / 4) ** 2)) : 1, H = metade ? h * (1 - pl) + (1.65 + (PONTA - 1.65) * g) * pl : h + (PONTA - h) * g, W = metade ? w0 * (1 - pl) + 1.45 * pl : w0 - .3 * g; return [W * f, H * f]; };
  const c = varre(C.map(([x, y, z]) => [lado * x, y, z]), { secao: (s) => dim(s), M: 24, exp: .62, cor: (s) => { let i = 0; while (i < p.haste.length - 1 && s >= p.haste[i + 1][0]) i++; return [rampa(p.haste, s), p.haste[i][2]]; } });
  const em = (s) => { const k = s * N, i = Math.min(N - 1, Math.floor(k)), f = k - i, a = C[i], b = C[i + 1]; return { p: [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * f), d: dim(s) }; };
  return { geo: c, em, X, z0 };
}
const caixa = (w, h, p, q = .35) => { const s = new T.Shape(), a = w / 2 - q, b = h / 2 - q; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); const g = new T.ExtrudeGeometry(s, { depth: p, bevelEnabled: true, bevelSize: q, bevelThickness: q, bevelSegments: 3 }); return g; };
const nomes = new Map(), carregaNome = (u) => { if (!nomes.has(u)) { const t = new T.TextureLoader().load(u); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; nomes.set(u, t); } return nomes.get(u); };
let losango; const texLosango = () => { if (losango) return losango; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 512, 128); q.strokeStyle = '#8d8073'; q.lineWidth = 7; for (let i = -4; i < 9; i++) for (const s of [1, -1]) { q.beginPath(); q.moveTo(i * 64, s > 0 ? 0 : 128); q.lineTo(i * 64 + 128, s > 0 ? 128 : 0); q.stroke(); } losango = new T.CanvasTexture(c); losango.anisotropy = 8; return losango; };
function adesivo(H, s0, s1, lado, folga = .06) { // acompanha a face de fora da haste
  const N = 24, pos = [], uv = [], idx = []; for (let i = 0; i <= N; i++) { const { p, d } = H.em(s0 + (s1 - s0) * i / N); for (const v of [-1, 1]) { pos.push(lado * (p[0] + d[0] + folga), p[1] + v * d[1] * .72, p[2]); uv.push(lado > 0 ? i / N : i / N, v / 2 + .5); } }
  for (let i = 0; i < N; i++) { const a = i * 2; lado > 0 ? idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  if (lado < 0) for (let i = 0; i < uv.length; i += 2) uv[i] = 1 - uv[i];
  return junta(new T.BufferGeometry(), pos, idx, { uv: [uv, 2] });
}
export function monta(id, d, f, base) {
  const p = PECAS[id], G = new T.Group(), poe = (g, m, em = G) => { const o = new T.Mesh(g, m); em.add(o); return o; }, M = p.metal && metal(p.metal), fio = d.tipo === 'metal'; const h = d.alt.slice(); for (let v = 0; v < 6; v++) for (let i = 1; i < 24; i++) h[i] = (h[i - 1] + 2 * h[i] + h[i + 1]) / 4; d.alt2 = h;
  const espelha = (r, s) => (s > 0 ? r : r.map(([x, y]) => [-x, y]).reverse());
  if (f) { // frente de acetato, com volume feito no worker
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(f.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(f.nor, 3)); g.setIndex(new T.BufferAttribute(f.idx, 1));
    const c = new Float32Array(f.pos.length); for (let i = 0; i < c.length; i += 3) c.set(rampa(p.frente, Math.abs(f.pos[i])), i); g.setAttribute('color', new T.BufferAttribute(c, 3)); const mat = acetato(p.vaza); poe(g, mat).renderOrder = 1;
    if (!p.ponte) for (const s of [1, -1]) { // apoio do nariz, do próprio acetato
      const x = Math.min(...d.furo.map((q) => q[0])), o = poe(new T.SphereGeometry(1, 20, 14), new T.MeshPhysicalMaterial({ color: new T.Color(...rampa(p.frente, 9)), roughness: .3, clearcoat: 1, clearcoatRoughness: .05, transparent: mat.transparent, opacity: mat.opacity })), y = d.pe - 7.5; let bx = 0; for (const [a, b] of d.fora) if (a > 0 && a < 30 && Math.abs(b - y) < 1 && (!bx || a < bx)) bx = a; o.scale.set(1.3, 4.8, 2.5); o.position.set(s * ((bx || x) + 1.9), y, -2.3); o.rotation.set(.12, s * .35, s * .3); }
  }
  if (fio && p.aro) for (const s of [1, -1]) { // aro de fio polido
    const cx = d.furo.reduce((t, q) => t + q[0], 0) / d.furo.length, r = d.furo, n = r.length, C = r.map((q, i) => { const a = r[(i + n - 1) % n], b = r[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, k = Math.sign(nx * (q[0] - cx) + ny * q[1]) || 1; return [q, [nx * k, ny * k]]; });
    const sinal = C.reduce((t, [q, m]) => t + m[0] * (q[0] - cx) + m[1] * q[1], 0) > 0 ? 1 : -1, raio = (y) => (p.topo ? p.aro + (p.topo[1] - p.aro) * suave(p.topo[2] - .4, p.topo[2] + .4, y) : p.aro), preto = p.topo && lin(p.topo[0]), ouro = lin(p.metal);
    const K = C.map(([q, m]) => { const k = raio(q[1]) * sinal; return [s * (q[0] + m[0] * k), q[1] + m[1] * k, curva(q[0])]; }); if (s < 0) K.reverse(); const alturas = K.map((q) => q[1]);
    poe(varre(K, { fecha: true, cima: [0, 0, 1], M: 12, secao: (_, i) => { const q = raio(alturas[i]); return [q, Math.max(.75, q * 1.05)]; }, ...(p.topo && { cor: (_, i) => (alturas[i] > p.topo[2] ? [preto, 0] : [ouro, 1]) }) }), p.topo ? misto() : M);
  }
  if (p.ponte) { // ponte de metal, com arco para a frente
    const meia = p.ponte.map(([x, y]) => [x, y, curva(x) + 1.1 * (1 - (x / p.ponte[0][0]) ** 2) + .1]), C = liso([...meia, ...meia.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])], 90); poe(varre(C, { cima: [0, 0, 1], M: 14, secao: () => [p.pr[1], p.pr[0] + .1], exp: .85 }), M);
    for (const s of [1, -1]) { // plaqueta e o fio que a segura
      const [x, y, cor] = p.plaq, z = -5.2, o = poe(new T.SphereGeometry(1, 28, 20), cor ? new T.MeshPhysicalMaterial({ color: cor, metalness: .75, roughness: .25, clearcoat: 1 }) : SILICONE); o.scale.set(.95, 6, 3.3); o.position.set(s * x, y, z); o.rotation.set(.1, s * .62, s * .36, 'ZYX'); if (!cor) o.renderOrder = 3;
      const b = new T.Mesh(new T.CylinderGeometry(.85, .85, .9, 18), M); b.rotation.z = Math.PI / 2; b.position.set(s * (x + 1.1), y + .2, z + .3); G.add(b);
      const xr = fio && p.aro ? Math.min(...d.furo.filter((q) => Math.abs(q[1] - y - 3) < 2).map((q) => q[0])) : x + 2.4, fim = d.furo[0] && p.aro === 0 ? [[s * 11, 5.4, curva(11) - .8], [s * 12.6, 2.5, -3.4]] : [[s * xr, y + 4.4, curva(xr) - .5], [s * (xr + .7), y + 3.4, -3.6]];
      poe(varre(liso([...fim, [s * (x + 2), y + 1.4, z - 1], [s * (x + 1.2), y + .2, z + .1]], 24), { cima: [.3, 0, 1], M: 8, secao: () => [.32, .32] }), M);
    }
  }
  G.userData.hastes = [-1, 1].map((s) => {
    const H = haste(d, p, s), e = new T.Group(), px = s * (H.X - 1.2), pz = H.z0 + .4, dentro = new T.Group(); e.position.set(px, 0, pz); dentro.position.set(-px, 0, -pz); e.add(dentro); G.add(e);
    poe(H.geo, misto(), dentro);
    const aco = M || metal(PRATA_), y = d.yH; // dobradiça de três dentes, do lado de dentro
    for (const [k, em] of [[-1, G], [0, dentro], [1, G]]) { const c = poe(new T.CylinderGeometry(.85, .85, .92, 18), aco, em); c.position.set(s * (H.X - (p.w || 1.55) - .5), y + k * .98, H.z0 + .35); }
    const ch = poe(caixa(.8, 2.6, 4.2, .2), aco, dentro); ch.position.set(s * (H.X - (p.w || 1.55) - .15), y, H.z0 - 4.6);
    if (p.olhal) { const [xr, b] = p.olhal, X = H.X, zr = curva(xr), C = liso([[xr - .2, y, zr + .1], [xr + 1.6, y, zr + .2], [(xr + X) / 2 + .8, y, zr], [X - .7, y, zr - 1.1], [X, y, zr - 3.2], [X, y, H.z0 + .5]], 40).map(([a, c, z]) => [s * a, c, z]); poe(varre(C, { M: 20, exp: .5, secao: (t) => [.62 + .25 * suave(.4, 1, t), b * (.86 + .14 * suave(0, .3, t))] }), M); if (p.aro === 0) { const q = poe(new T.CylinderGeometry(.9, .9, 1.4, 20), M); q.rotation.x = Math.PI / 2; q.position.set(s * (xr + .4), y, zr - .6); } }
    if (p.friso) { const x = d.X - 3.4, q = poe(caixa(6, .9, .5, .2), M); q.position.set(s * x, p.friso, curva(x) + 1.55); q.rotation.y = s * Math.atan(-2 * x * .0016) * -1 * -1; }
    for (const [t, b] of p.aneis || []) { const { p: c, d: w } = H.em(t), q = [0, 1].map((k) => { const v = H.em(t + k * .009).p; return [s * v[0], v[1], v[2]]; }); poe(varre([q[0], q[0].map((v, i) => (v + q[1][i]) / 2), q[1]], { M: 24, exp: .62, secao: (k) => { const z = k === .5 ? 1 : .88; return [(w[0] + .3) * z, Math.max(b, w[1] + .3) * z]; } }), M, dentro); }
    for (const [t, l, b] of p.cristal || []) { const { p: c, d: w } = H.em(t), m = poe(caixa(l + 1.3, b * 2 + 1, w[0] * 2 + .2, .3), M, dentro); m.rotation.y = s * Math.PI / 2; m.position.set(s * (c[0] - w[0] - .3), c[1], c[2]); const g = new T.CylinderGeometry(.62, .98, 1, 4, 1); g.rotateY(Math.PI / 4); g.rotateX(Math.PI / 2); const o = poe(g, CRISTAL, dentro); o.scale.set(l / Math.SQRT2, b * 2 / Math.SQRT2, .9); o.rotation.y = s * Math.PI / 2; o.position.set(s * (c[0] + w[0] + .42), c[1], c[2]); }
    if (p.losango) poe(adesivo(H, ...p.losango, s, .03), new T.MeshPhysicalMaterial({ color: p.metal, metalness: 1, roughness: .22, bumpMap: texLosango(), bumpScale: 3, map: texLosango(), envMapIntensity: 1.9 }), dentro);
    if (p.nome) { const [n, s0, s1, cor] = p.nome, o = poe(adesivo(H, s0, s1, s), new T.MeshPhysicalMaterial({ color: cor, map: carregaNome(base + (n === 'ana' ? 'ana' : 'jm6073-a01') + '-nome.webp'), metalness: .2, roughness: .35, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), dentro); o.renderOrder = 1; }
    return { e, s };
  });
  const cx = d.furo.reduce((t, q) => t + q[0], 0) / d.furo.length, cy = d.furo.reduce((t, q) => t + q[1], 0) / d.furo.length, k = fio ? 1.012 : 1.03, borda = d.furo.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
  G.userData.lentes = [1, -1].map((s) => { const l = espelha(borda, s), o = poe(lente(l), vidros.false); o.renderOrder = 2; if (p.aro === 0) { const b = poe(varre(l.map(([x, y]) => [x, y, curva(x) - .3]), { fecha: true, cima: [0, 0, 1], M: 8, exp: .6, secao: () => [.35, .95] }), new T.MeshPhysicalMaterial({ color: '#b9ccd3', roughness: .08, clearcoat: 1, transparent: true, opacity: .42 })); b.renderOrder = 2; } return o; });
  return G;
}
const PRATA_ = '#cfd2d4';
export { T };
