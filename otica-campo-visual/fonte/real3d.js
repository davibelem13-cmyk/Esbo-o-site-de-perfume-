// Armações reais em 3D: a frente nasce do contorno da foto e a foto vira a cor da peça; as hastes usam a foto de lado, desentortada.
import * as T from 'three';
const ATLAS = 462 + 64 * 3, curva = (x) => -x * x * .0011, lim = (v, a, b) => Math.max(a, Math.min(b, v)), COMP = 143;
export function estudio(r) { // ambiente simples de estúdio: caixas de luz sobre fundo claro
  const s = new T.Scene(); s.background = new T.Color(.42, .44, .5);
  const luz = (p, w, h, f) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ side: T.DoubleSide, color: new T.Color(f, f, f) })); o.position.set(...p); o.lookAt(0, 0, 0); s.add(o); };
  luz([0, 28, 12], 46, 10, 9); luz([-34, 6, 18], 7, 38, 7); luz([36, 4, 10], 4, 36, 5); luz([0, -26, 8], 80, 40, .5); luz([-24, 0, 24], 6, 40, .04); luz([24, 0, 26], 7, 40, .04); luz([0, 6, -40], 60, 24, 1.6);
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .02, .1, 200, { size: 128 }).texture; p.dispose(); return t;
}
function haste(d, lado) { // seção arredondada ao longo de um caminho que desce atrás da orelha
  const N = 84, M = 20, pos = [], uv = [], idx = [], metal = d.tipo !== 'acetato', pot = (v, e) => Math.sign(v) * Math.abs(v) ** e, X = d.X - (metal ? .9 : 1.5), z0 = curva(X), lin = (outra, v) => 1 - (462 + 64 * (outra + v)) / ATLAS;
  const texto = d.espelha ? lado > 0 ? 1 : 0 : lado > 0 ? 0 : 1, alt = (s) => { const k = Math.min(1, s / .6) * 24, i = Math.min(23, Math.floor(k)), h = d.alt[i] + (d.alt[i + 1] - d.alt[i]) * (k - i), fim = metal ? 2.1 : 2.9; return s < .58 ? h : h + (fim - h) * Math.sin(Math.min(1, (s - .58) / .3) * Math.PI / 2); };
  const C = []; for (let i = 0; i <= N; i++) { const s = i / N, e = s * COMP, cai = e > 92 ? 27 * ((e - 92) / 51) ** 1.7 : 0; C.push([X + 1.4 * Math.sin(Math.min(1, e / 92) * Math.PI) - .03 * e - (e > 80 ? ((e - 80) / 63) ** 2 * 4 : 0), d.yH - cai, z0 - e * (1 - .0011 * cai), s]); }
  C.forEach((c, i) => {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(N, i + 1)], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(ty, tz), ny = -tz / l, nz = ty / l, resta = (1 - c[3]) * COMP, ponta = resta < 4 ? Math.sqrt(Math.max(0, 1 - ((4 - resta) / 4) ** 2)) : 1, h = alt(c[3]) * ponta, w = (metal ? c[3] < .6 ? .75 : 1.3 : 1.55 - .35 * Math.min(1, c[3] * 2)) * (.3 + .7 * ponta) * (ponta ? 1 : 0);
    for (let j = 0; j <= M; j++) { const t = (j / M + .25) * Math.PI * 2, u = pot(Math.cos(t), .42) * w, v = pot(Math.sin(t), .5) * h; pos.push(lado * (c[0] + u), c[1] + v * ny, c[2] + v * nz); const fora = j > M / 2; uv.push(c[3], lin(fora ? texto : 2, lim(.5 - .5 * Math.sin(t), .03, .97))); }
  });
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; lado > 0 ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function lente(f) {
  const n = f.length, K = 7, mx = f.reduce((t, p) => t + p[0], 0) / n, my = f.reduce((t, p) => t + p[1], 0) / n, y0 = Math.min(...f.map((p) => p[1])), y1 = Math.max(...f.map((p) => p[1])), pos = [mx, my, curva(mx) + 1.9], uv = [.5, (my - y0) / (y1 - y0)], idx = [];
  for (let k = 1; k <= K; k++) for (const [a, b] of f) { const t = k / K, x = mx + (a - mx) * t, y = my + (b - my) * t; pos.push(x, y, curva(x) + 1.9 * (1 - t * t)); uv.push(.5, (y - y0) / (y1 - y0)); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(0, 1 + i, 1 + j); for (let k = 0; k < K - 1; k++) { const a = 1 + k * n, b = a + n; idx.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function vidro(sol) { // corpo quase invisível, reflexo por cima
  const m = new T.MeshPhysicalMaterial({ color: sol ? '#13201f' : '#e4f1ec', roughness: .03, side: T.DoubleSide, depthWrite: false, transparent: true, premultipliedAlpha: true }); m.defines.USE_UV = '';
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 brilho = max(outgoingLight - totalDiffuse, vec3(0.)) * vec3(${sol ? '1.' : '.09,.12,.12'}); float beira = pow(1. - saturate(abs(dot(normalize(normal), normalize(vViewPosition)))), 2.5), cobre = clamp(${sol ? '.82 + beira * .16 + (vUv.y - .5) * .24' : '.02 + beira * .2'}, 0., 1.); gl_FragColor = vec4(totalDiffuse, 1.);`)
    .replace('#include <premultiplied_alpha_fragment>', 'vec3 luz = linearToOutputTexel(vec4(min(brilho, vec3(1.)), 1.)).rgb; gl_FragColor = vec4(gl_FragColor.rgb * cobre * (1. - luz) + luz, cobre + (1. - cobre) * max(luz.r, max(luz.g, luz.b)));'); };
  m.customProgramCacheKey = () => 'v' + sol; return m;
}
export const vidros = { false: vidro(false), true: vidro(true) };
export function monta(d, f, tex, sol) {
  const G = new T.Group(), fio = d.tipo === 'metal', mat = new T.MeshPhysicalMaterial({ map: tex, color: '#7d7d7d', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: fio ? .42 : .5, roughness: .42, metalness: fio ? .3 : 0, specularIntensity: .5, clearcoat: fio ? .3 : .42, clearcoatRoughness: .1, envMapIntensity: .62 });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(f.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(f.nor, 3)); g.setAttribute('uv', new T.BufferAttribute(f.uv, 2)); g.setIndex(new T.BufferAttribute(f.idx, 1));
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - (1 - u.getY(i)) * 462 / ATLAS);
  G.add(new T.Mesh(g, mat)); const mh = d.tipo === 'acetato' ? mat : mat.clone(); if (mh !== mat) Object.assign(mh, { metalness: .3, emissiveIntensity: .42 });
  G.userData.hastes = [-1, 1].map((s) => { const e = new T.Group(), px = s * (d.X - 1.6), pz = curva(d.X) - 1.2, o = new T.Mesh(haste(d, s), mh); e.position.set(px, 0, pz); o.position.set(-px, 0, -pz); e.add(o); G.add(e); return { e, s }; });
  const area = (r) => Math.abs(r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, furos = d.pecas.flatMap((p) => p.slice(1)).sort((a, b) => area(b) - area(a)).slice(0, 2).map((r) => { const cx = r.reduce((t, p) => t + p[0], 0) / r.length, cy = r.reduce((t, p) => t + p[1], 0) / r.length, k = d.tipo === 'metal' ? 1.012 : 1.03; return r.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]); });
  G.userData.lentes = (d.semAro ? d.lentes : furos).map((l) => { const o = new T.Mesh(lente(l), vidros[!!sol]); o.renderOrder = 2; G.add(o);
    if (d.semAro) { const c = new T.CatmullRomCurve3(l.filter((_, i) => i % 2 === 0).map(([x, y]) => new T.Vector3(x, y, curva(x) - .3)), true), b = new T.Mesh(new T.TubeGeometry(c, 160, .55, 6, true), new T.MeshPhysicalMaterial({ color: '#a9bcc4', roughness: .1, transparent: true, opacity: .5 })); G.add(b); } return o; });
  return G;
}
export { T };
