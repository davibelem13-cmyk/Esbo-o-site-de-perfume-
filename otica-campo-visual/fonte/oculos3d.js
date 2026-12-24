import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import pc from 'polygon-clipping';
import { CORES, centro } from './modelos.js';

const curva = (x) => -x * x * 0.0011;
function engrossa(f, esp) {
  const n = f.length;
  return f.map((p, i) => {
    const a = f[(i + n - 1) % n], b = f[(i + 1) % n];
    let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const e = esp(nx, ny); return [p[0] + nx * e, p[1] + ny * e];
  });
}
function reamostra(r, passo) {
  const s = []; let sobra = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let t = sobra; while (t < d) { s.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); t += passo; } sobra = t - d;
  }
  return s;
}
function alisa(r, voltas) {
  for (let k = 0; k < voltas; k++) r = r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  return r;
}
let texTartaruga;
function tartaruga() {
  if (texTartaruga) return texTartaruga;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#a5581c'; x.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const px = r() * 512, py = r() * 512, R = 14 + r() * 46;
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
      const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, R), k = r;
      const cor = i % 5 === 0 ? '214,140,52' : i % 2 ? '38,16,6' : '92,40,12';
      g.addColorStop(0, `rgba(${cor},.85)`); g.addColorStop(.55, `rgba(${cor},.5)`); g.addColorStop(1, `rgba(${cor},0)`);
      x.fillStyle = g; x.beginPath(); x.ellipse(px + ox, py + oy, R, R * .7, i, 0, 7); x.fill();
    }
  }
  texTartaruga = new T.CanvasTexture(c); texTartaruga.colorSpace = T.SRGBColorSpace; texTartaruga.wrapS = texTartaruga.wrapT = T.RepeatWrapping; texTartaruga.repeat.set(1 / 48, 1 / 48);
  return texTartaruga;
}
function acetato(cor) {
  const m = new T.MeshPhysicalMaterial({ color: CORES[cor].hex, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 }); m.color.multiplyScalar(.55);
  if (cor === 'tartaruga') { m.color.set('#cdb9a6'); m.map = tartaruga(); }
  if (cor === 'cristal') { m.transparent = true; m.opacity = .7; m.roughness = .05; m.color.set('#a9c3ca'); }
  return m;
}
const metal = (cor) => new T.MeshPhysicalMaterial({ color: cor === 'preto' ? '#22262a' : CORES[cor].hex, metalness: 1, roughness: cor === 'preto' ? .38 : .2 });

function entorta(g) {
  const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); p.setZ(i, p.getZ(i) + curva(x));
    v.set(n.getX(i) + 0.0022 * x * n.getZ(i), n.getY(i), n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
function chapa(anel, buracos, prof, bis) {
  const s = new T.Shape(anel.map((p) => new T.Vector2(...p)));
  for (const b of buracos) s.holes.push(new T.Path(b.map((p) => new T.Vector2(...p))));
  const g = new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelSize: bis, bevelThickness: bis, bevelOffset: -bis, bevelSegments: 4, curveSegments: 1 });
  g.translate(0, 0, -prof / 2); return toCreasedNormals(g, .7);
}
function arame(pts, r, fechado) {
  const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], (p[2] || 0) + curva(p[0]))), fechado);
  return new T.TubeGeometry(c, fechado ? 160 : 40, r, 12, fechado);
}
function haste(X, Y, lado, larg, alt, de, ate) {
  const caminho = [], N = 60, M = 20, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = de + (ate - de) * i / N, d = s * 142;
    const cai = d > 92 ? 34 * ((d - 92) / 50) ** 1.7 : 0;
    caminho.push([lado * (X - .035 * d - (d > 70 ? ((d - 70) / 72) ** 2 * 3 : 0)), Y - cai, curva(X) - d * (1 - .0005 * cai), s]);
  }
  caminho.forEach((c, i) => {
    const h = alt(c[3]), w = larg(c[3]);
    const a = caminho[Math.max(0, i - 1)], b = caminho[Math.min(N, i + 1)], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(ty, tz), ny = -tz / l, nz = ty / l;
    for (let j = 0; j <= M; j++) {
      const t = j / M * Math.PI * 2, u = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** .55 * w, v = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** .55 * h;
      pos.push(c[0] + u, c[1] + v * ny, c[2] + v * nz); uv.push(c[2], c[1] + v);
    }
  });
  const k = M + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * k + j; idx.push(a, a + k, a + 1, a + 1, a + k, a + k + 1); }
  for (const i of [0, N]) { const c = caminho[i], n = pos.length / 3; pos.push(c[0], c[1], c[2]); uv.push(c[2], c[1]); for (let j = 0; j < M; j++) idx.push(n, i * k + j, i * k + j + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function montaOculos(m, cor, { lentes = 'clara', hastes = true } = {}) {
  const G = new T.Group(), cx = centro(m);
  const dir = m.forma.map(([x, y]) => [x + cx, y]), esq = m.forma.map(([x, y]) => [-x - cx, y]).reverse();
  const topo = Math.max(...m.forma.map((p) => p[1])), fora = Math.max(...dir.map((p) => p[0]));
  const mat = m.tipo === 'metal' ? metal(cor) : acetato(cor), ouro = metal(m.tipo === 'misto' ? 'dourado' : cor === 'preto' ? 'prata' : 'dourado');
  const poe = (g, mt) => { const o = new T.Mesh(g, mt); if (mt.transparent) mt.side = T.DoubleSide; G.add(o); return o; };
  const yH = topo - (m.tipo === 'metal' ? 9 : 7); let X = fora + 5;

  if (m.tipo === 'acetato') {
    const esp = (nx, ny) => 3.3 + 1.3 * Math.max(0, ny) + .9 * Math.max(0, nx);
    const oD = engrossa(m.forma, esp).map(([x, y]) => [x + cx, y]), oE = oD.map(([x, y]) => [-x, y]).reverse();
    const b = m.ponte / 2 + 6, ponte = []; for (let i = 0; i <= 20; i++) { const x = -b + 2 * b * i / 20; ponte.push([x, m.py + 5.2 - .012 * x * x]); }
    for (let i = 20; i >= 0; i--) { const x = -b + 2 * b * i / 20; ponte.push([x, m.py + .2 - .05 * x * x]); }
    const pont = (s) => [[s * (fora - 4), yH + 4.6], [s * (fora + 6.6), yH + 4.2], [s * (fora + 6.6), yH - 3.4], [s * (fora - 2), yH - 5.5]];
    const u = pc.union([oD], [oE], [ponte], [pont(1)], [pont(-1)])[0];
    const anel = alisa(reamostra(u[0], .7), 7);
    poe(entorta(chapa(anel, [dir, esq], 2.6, .95)), mat);
    X = fora + 4.9;
    for (const s of [-1, 1]) for (const dy of [1.3, -1.3]) { const r = poe(new T.CylinderGeometry(.62, .62, .5, 16), ouro); r.rotation.x = Math.PI / 2; r.position.set(s * (fora + 3.2), yH + dy, curva(fora) + 2.35); }
  } else {
    const aro = m.tipo === 'misto' ? ouro : mat;
    for (const f of [dir, esq]) poe(arame(f, .85, true), aro);
    const xi = (f, y) => Math.min(...f.filter((p) => Math.abs(p[1] - y) < 2.4).map((p) => p[0]));
    const xb = xi(dir, m.py - 1); poe(arame([[-xb, m.py - 1.4, .4], [-xb * .55, m.py + 1.6, 1.6], [0, m.py + 2.4, 2], [xb * .55, m.py + 1.6, 1.6], [xb, m.py - 1.4, .4]], 1.05), aro);
    if (m.dupla) { const y = topo - 1.2, x = cx - 9; poe(arame([[-x, y, .6], [-x * .4, y + 1, 1.3], [x * .4, y + 1, 1.3], [x, y, .6]], .95), aro); }
    for (const s of [-1, 1]) {
      poe(arame([[s * (xb - .4), -1, 0], [s * (xb - 2.4), -2.5, -3.5], [s * (xb - 1.6), -5, -5]], .45), aro);
      const p = poe(new T.SphereGeometry(1, 20, 14), new T.MeshPhysicalMaterial({ color: '#eef3f3', transparent: true, opacity: .55, roughness: .1 })); p.scale.set(1.3, 4.2, 2.3); p.position.set(s * (xb - 1.6), -6, -5.4); p.rotation.z = s * .22;
      if (m.tipo === 'metal') { const xo = Math.max(...dir.filter((q) => Math.abs(q[1] - yH) < 2.4).map((q) => q[0])); X = fora + 4.6; poe(arame([[s * (xo - .2), yH, 0], [s * (xo + 2.6), yH + .3, .8], [s * (X - .3), yH, 0], [s * X, yH, -3]], 1.05), aro); }
    }
    if (m.tipo === 'misto') {
      const y0 = topo * .1, cima = m.forma.filter((p) => p[1] > y0).reverse();
      const ext = engrossa(m.forma, (nx, ny) => 2 + 3.6 * Math.max(0, ny) + 1.6 * Math.max(0, nx)).filter((p, i) => m.forma[i][1] > y0);
      const intr = cima.map(([x, y]) => [x * .985, y - 1]);
      const poli = [...ext, ...intr].map(([x, y]) => [x + cx, y]);
      const pont = [[fora - 4, yH + 5.5], [fora + 6.4, yH + 4.6], [fora + 6.4, yH - 2.6], [fora - 1, yH - 4]];
      const u = alisa(reamostra(pc.union([poli], [pont])[0][0], .6), 6);
      for (const s of [1, -1]) poe(entorta(chapa(s > 0 ? u : u.map(([x, y]) => [-x, y]).reverse(), [], 3, .95)), mat);
      X = fora + 4.7;
    }
  }
  if (hastes) for (const s of [-1, 1]) {
    if (m.tipo === 'metal') { poe(haste(X, yH, s, () => .75, () => 1.05, .01, .72), mat); poe(haste(X, yH, s, () => 1.5, (k) => 1.9 + 1.4 * k, .66, 1), acetato(cor === 'preto' ? 'preto' : 'tartaruga')); }
    else poe(haste(X, yH, s, () => 1.75, (k) => 4 - 1.7 * Math.sin(Math.min(1, k * 1.5) * Math.PI / 2) + (k > .7 ? (k - .7) * 4.5 : 0), .012, 1), mat);
  }
  if (lentes) for (const f of [dir, esq]) {
    const g = new T.ShapeGeometry(new T.Shape(f.map((p) => new T.Vector2(...p)))); entorta(g);
    const sol = lentes === 'sol';
    const o = poe(g, new T.MeshPhysicalMaterial({ color: sol ? '#1c2b2a' : '#e6f5f0', transparent: true, opacity: sol ? .86 : .16, roughness: .03, clearcoat: 1, side: T.DoubleSide, depthWrite: false })); o.renderOrder = 2;
  }
  return G;
}
export function palco(canvas, extra = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, ...extra }); r.setClearColor(0, 0); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  const c = new T.Scene(), p = new T.PMREMGenerator(r); c.environment = p.fromScene(new RoomEnvironment(), .03).texture; c.environmentIntensity = .85;
  const l = new T.DirectionalLight('#fff3df', 2.2); l.position.set(-60, 120, 140); c.add(l);
  return { r, c, T };
}
