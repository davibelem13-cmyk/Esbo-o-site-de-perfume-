import * as T from 'three';
import pc from 'polygon-clipping';
import { CORES, centro } from './modelos.js';
import { chapaBoleada } from './chapa.js';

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
  texTartaruga = new T.TextureLoader().load('assets/tartaruga.webp', () => tartaruga.pronta?.()); texTartaruga.colorSpace = T.SRGBColorSpace; texTartaruga.wrapS = texTartaruga.wrapT = T.RepeatWrapping; texTartaruga.anisotropy = 8; texTartaruga.repeat.set(1 / 48, 1 / 48);
  return texTartaruga;
}
export const quandoTartaruga = (f) => { tartaruga.pronta = f; };
const ACETATO = { preto: '#0a0c0f', petroleo: '#07566f', vinho: '#7d1231', cristal: '#c3dbe4' };
function acetato(cor) {
  const m = new T.MeshPhysicalMaterial({ color: ACETATO[cor] || '#ffffff', roughness: .3, clearcoat: 1, clearcoatRoughness: .03, ior: 1.5 });
  if (cor === 'tartaruga') { m.map = m.emissiveMap = tartaruga(); m.emissive.set('#ffffff'); m.emissiveIntensity = .07; } // um pouco de luz atravessa o acetato
  if (cor === 'cristal') { m.roughness = .06; vidro(m, { base: .3, borda: .62 }); }
  return m;
}
// Vidro e cristal: o corpo é quase transparente, o reflexo é somado por cima inteiro e a borda fica mais densa, como na peça real.
function vidro(m, { base, borda, reflexo = [1, 1, 1], degrade = 0 }) {
  Object.assign(m, { transparent: true, premultipliedAlpha: true }); if (degrade) m.defines.USE_UV = '';
  const n = (v) => v.toFixed(3);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 brilho = max(outgoingLight - totalDiffuse - totalEmissiveRadiance, vec3(0.)) * vec3(${reflexo.map(n)});
      float beira = pow(1. - saturate(abs(dot(normalize(normal), normalize(vViewPosition)))), 2.5), cobre = clamp(${n(base)} + beira * ${n(borda)}${degrade ? ` + (vUv.y - .5) * ${n(degrade)}` : ''}, 0., 1.);
      gl_FragColor = vec4(totalDiffuse + totalEmissiveRadiance, 1.);`)
      .replace('#include <premultiplied_alpha_fragment>', `vec3 luz = linearToOutputTexel(vec4(toneMapping(brilho), 1.)).rgb; gl_FragColor = vec4(gl_FragColor.rgb * cobre * (1. - luz) + luz, cobre + (1. - cobre) * max(luz.r, max(luz.g, luz.b)));`);
  };
  m.customProgramCacheKey = () => [base, borda, reflexo, degrade].join(); return m;
}
const metal = (cor) => new T.MeshPhysicalMaterial({ color: cor === 'preto' ? '#22262a' : CORES[cor].hex, metalness: 1, roughness: cor === 'preto' ? .3 : .13 });

function entorta(g) {
  const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); p.setZ(i, p.getZ(i) + curva(x));
    v.set(n.getX(i) + 0.0022 * x * n.getZ(i), n.getY(i), n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
function arame(pts, r, fechado) {
  const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], (p[2] || 0) + curva(p[0]))), fechado);
  return new T.TubeGeometry(c, fechado ? 320 : 64, r, 20, fechado);
}
function haste(X, Y, lado, larg, alt, de, ate) {
  const caminho = [], N = 110, M = 28, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = de + (ate - de) * i / N, d = s * 142;
    const cai = d > 84 ? 34 * ((d - 84) / 58) ** 1.9 : 0;
    caminho.push([lado * (X - .035 * d - (d > 70 ? ((d - 70) / 72) ** 2 * 3 : 0)), Y - cai, curva(X) - d * (1 - .0005 * cai), s]);
  }
  caminho.forEach((c, i) => {
    const fim = Math.min(1, (ate - c[3]) * 142 / 3.2), arr = ate === 1 ? Math.sqrt(Math.max(.02, 1 - (1 - fim) ** 2)) : 1, h = alt(c[3]) * arr, w = larg(c[3]) * arr;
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

const prontas = {}, guarda = (k, f) => { if (!prontas[k]) { prontas[k] = f(); prontas[k].userData.guarda = 1; } return prontas[k]; }; // a frente é a parte demorada: trocar de cor reaproveita
// lente com curva de verdade: anéis do contorno até o centro, mais alta no meio
function lente(f) {
  const n = f.length, K = 16, mx = f.reduce((t, p) => t + p[0], 0) / n, my = f.reduce((t, p) => t + p[1], 0) / n, y0 = Math.min(...f.map((p) => p[1])), y1 = Math.max(...f.map((p) => p[1])), pos = [mx, my, curva(mx) + 2.5], uv = [.5, (my - y0) / (y1 - y0)], idx = [];
  for (let k = 1; k <= K; k++) for (const [a, b] of f) { const t = k / K, x = mx + (a - mx) * t, y = my + (b - my) * t; pos.push(x, y, curva(x) + 2.5 * (1 - t * t)); uv.push(.5, (y - y0) / (y1 - y0)); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(0, 1 + i, 1 + j); for (let k = 0; k < K - 1; k++) { const a = 1 + k * n, b = a + n; idx.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function montaOculos(m, cor, { lentes = 'clara', hastes = true } = {}) {
  const G = new T.Group(), cx = centro(m);
  const dir = m.forma.map(([x, y]) => [x + cx, y]), esq = m.forma.map(([x, y]) => [-x - cx, y]).reverse();
  const topo = Math.max(...m.forma.map((p) => p[1])), fora = Math.max(...dir.map((p) => p[0]));
  const mat = m.tipo === 'metal' ? metal(cor) : acetato(cor), ouro = metal(m.tipo === 'misto' ? 'dourado' : cor === 'preto' ? 'prata' : 'dourado');
  const poe = (g, mt, parte) => { const o = new T.Mesh(g, mt); o.userData.parte = parte || (mt === ouro ? 'ouro' : 'corpo'); if (mt.transparent) mt.side = T.DoubleSide; o.castShadow = o.receiveShadow = parte !== 'lente' && parte !== 'plaqueta'; G.add(o); return o; };
  const yH = topo - (m.tipo === 'metal' ? 9 : 7); let X = fora + 5;

  if (m.tipo === 'acetato') {
    const esp = (nx, ny) => 3.3 + 1.3 * Math.max(0, ny) + .9 * Math.max(0, nx);
    const oD = engrossa(m.forma, esp).map(([x, y]) => [x + cx, y]), oE = oD.map(([x, y]) => [-x, y]).reverse();
    const b = m.ponte / 2 + 6, ponte = []; for (let i = 0; i <= 20; i++) { const x = -b + 2 * b * i / 20; ponte.push([x, m.py + 5.2 - .012 * x * x]); }
    for (let i = 20; i >= 0; i--) { const x = -b + 2 * b * i / 20; ponte.push([x, m.py + .2 - .05 * x * x]); }
    const pont = (s) => [[s * (fora - 4), yH + 4.6], [s * (fora + 6.6), yH + 4.2], [s * (fora + 6.6), yH - 3.4], [s * (fora - 2), yH - 5.5]];
    const u = pc.union([oD], [oE], [ponte], [pont(1)], [pont(-1)])[0];
    const anel = alisa(reamostra(u[0], .7), 7);
    poe(guarda(m.id, () => entorta(chapaBoleada(anel, [dir, esq]))), mat);
    X = fora + 4.9;
    for (const s of [-1, 1]) for (const dy of [1.3, -1.3]) { const r = poe(new T.CylinderGeometry(.6, .62, 1.6, 28), ouro); r.rotation.x = Math.PI / 2; r.position.set(s * (fora + 2.1), yH + dy, curva(fora) + 2.05); }
  } else {
    const aro = m.tipo === 'misto' ? ouro : mat;
    for (const f of [dir, esq]) poe(arame(f, .85, true), aro);
    const xi = (f, y) => Math.min(...f.filter((p) => Math.abs(p[1] - y) < 2.4).map((p) => p[0]));
    const xb = xi(dir, m.py - 1); poe(arame([[-xb, m.py - 1.4, .4], [-xb * .55, m.py + 1.6, 1.6], [0, m.py + 2.4, 2], [xb * .55, m.py + 1.6, 1.6], [xb, m.py - 1.4, .4]], 1.05), aro);
    if (m.dupla) { const y = topo - 1.2, x = cx - 9; poe(arame([[-x, y, .6], [-x * .4, y + 1, 1.3], [x * .4, y + 1, 1.3], [x, y, .6]], .95), aro); }
    for (const s of [-1, 1]) {
      poe(arame([[s * (xb - .4), -1, 0], [s * (xb - 2.4), -2.5, -3.5], [s * (xb - 1.6), -5, -5]], .45), aro);
      const p = poe(new T.SphereGeometry(1, 20, 14), vidro(new T.MeshPhysicalMaterial({ color: '#f3f6f4', roughness: .12 }), { base: .34, borda: .5 }), 'plaqueta'); p.scale.set(1.3, 4.2, 2.3); p.position.set(s * (xb - 1.6), -6, -5.4); p.rotation.z = s * .22;
      if (m.tipo === 'metal') { const xo = Math.max(...dir.filter((q) => Math.abs(q[1] - yH) < 2.4).map((q) => q[0])); X = fora + 4.6; poe(arame([[s * (xo - .2), yH, 0], [s * (xo + 2.6), yH + .3, .8], [s * (X - .3), yH, 0], [s * X, yH, -3]], 1.05), aro); }
    }
    if (m.tipo === 'misto') {
      const y0 = topo * .1, cima = m.forma.filter((p) => p[1] > y0).reverse();
      const ext = engrossa(m.forma, (nx, ny) => 2 + 3.6 * Math.max(0, ny) + 1.6 * Math.max(0, nx)).filter((p, i) => m.forma[i][1] > y0);
      const intr = cima.map(([x, y]) => [x * .985, y - 1]);
      const poli = [...ext, ...intr].map(([x, y]) => [x + cx, y]);
      const pont = [[fora - 4, yH + 5.5], [fora + 6.4, yH + 4.6], [fora + 6.4, yH - 2.6], [fora - 1, yH - 4]];
      const u = alisa(reamostra(pc.union([poli], [pont])[0][0], .6), 6);
      for (const s of [1, -1]) poe(guarda(m.id + s, () => entorta(chapaBoleada(s > 0 ? u : u.map(([x, y]) => [-x, y]).reverse(), []))), mat);
      X = fora + 4.7;
    }
  }
  const antes = G.children.length;
  if (hastes) for (const s of [-1, 1]) {
    if (m.tipo === 'metal') { poe(haste(X, yH, s, () => .75, () => 1.05, .01, .72), mat); poe(haste(X, yH, s, () => 1.5, (k) => 1.9 + 1.4 * k, .66, 1), acetato(cor === 'preto' ? 'preto' : 'tartaruga'), 'ponteira'); }
    else poe(haste(X, yH, s, () => 1.75, (k) => 4 - 1.7 * Math.sin(Math.min(1, k * 1.5) * Math.PI / 2) + (k > .7 ? (k - .7) * 4.5 : 0), .012, 1), mat);
  }
  if (hastes) { // dobradiça: cada haste gira no próprio pino, então pode abrir e fechar
    const zP = curva(X) - (m.tipo === 'metal' ? 3 : 2.6), pecas = G.children.slice(antes), porLado = pecas.length / 2; G.userData.hastes = [];
    [-1, 1].forEach((s, k) => {
      const eixo = new T.Group(), xP = s * (X - (m.tipo === 'metal' ? .2 : 1.9)); eixo.position.set(xP, yH, zP); G.add(eixo);
      for (const p of pecas.slice(k * porLado, (k + 1) * porLado)) { p.position.set(-xP, -yH, -zP); p.userData.haste = true; eixo.add(p); }
      const pino = (y, h, r, onde) => { const o = poe(new T.CylinderGeometry(r, r, h, 24), ouro); o.position.set(onde === eixo ? 0 : xP, onde === eixo ? y : yH + y, onde === eixo ? 0 : zP); onde.add(o); o.userData.haste = true; };
      if (m.tipo === 'metal') { pino(0, 1.7, 1.15, eixo); pino(1.15, .5, 1.15, G); pino(-1.15, .5, 1.15, G); }
      else { // três gomos por dentro e a chapinha presa na haste, com dois rebites por fora
        pino(0, 1.5, 1, eixo); pino(1.65, 1.5, 1, G); pino(-1.65, 1.5, 1, G);
        const ch = poe(new T.BoxGeometry(.5, 3, 7.5), ouro); ch.position.set(s * -.05, 0, -4.4); ch.userData.haste = true; eixo.add(ch);
        for (const dz of [-5, -8]) { const b = poe(new T.CylinderGeometry(.6, .6, .5, 24), ouro); b.rotation.z = Math.PI / 2; b.position.set(s * (1.9 + 1.72 + .035 * dz), 0, dz); b.userData.haste = true; eixo.add(b); }
      }
      G.userData.hastes.push({ eixo, s });
    });
  }
  if (lentes) for (const f of [dir, esq]) {
    const sol = lentes === 'sol', mt = new T.MeshPhysicalMaterial({ color: sol ? '#10201f' : '#dff3ea', roughness: .015, ior: sol ? 1.6 : 1.5, side: T.DoubleSide, depthWrite: false });
    poe(lente(f), vidro(mt, sol ? { base: .84, borda: .16, degrade: .24 } : { base: .035, borda: .3, reflexo: [.27, .42, .37] }), 'lente').renderOrder = 2; // reflexo esverdeado do antirreflexo
  }
  return G;
}
// Estúdio de produto: ambiente escuro com caixas de luz, para o brilho ter contraste. O chão e a parede levam a cor do fundo da seção, que assim aparece refletida na peça.
function estudio(fundo) {
  const s = new T.Scene(), cor = new T.Color(fundo), ceu = cor.clone().lerp(new T.Color('#ffffff'), .35).multiplyScalar(.3); s.background = ceu;
  const luz = (pos, w, h, f, c = '#ffffff') => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f), side: T.DoubleSide })); o.position.set(...pos); o.lookAt(0, 0, 0); s.add(o); };
  luz([0, -30, 4], 90, 70, .62, fundo); luz([0, 4, -60], 120, 50, .7, fundo);
  luz([0, 27, 14], 46, 9, 13, '#fff7ea'); luz([-10, 22, 38], 34, 8, 7, '#fffaf2');
  luz([-34, 6, 18], 7, 40, 11); luz([-26, 4, 34], 2, 34, 6); luz([36, 4, 10], 3, 38, 8, '#e4efff'); luz([20, 0, 46], 7, 9, 1.6, '#f2f7ff');
  luz([-30, 10, -26], 4, 34, 2.4); luz([30, 10, -28], 4, 34, 2);
  luz([-24, 0, 22], 5, 44, .02); luz([24, 0, 26], 7, 44, .02); luz([0, -14, 34], 60, 5, .03); // bandeiras pretas: desenham o contorno
  return s;
}
export function palco(canvas, extra = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, ...extra }); r.setClearColor(0, 0); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const c = new T.Scene(), p = new T.PMREMGenerator(r), feitos = {};
  const ambiente = (fundo = '#c3cfe6') => { c.environment = (feitos[fundo] ??= p.fromScene(estudio(fundo), .008, .1, 200)).texture; }; ambiente();
  const sol = new T.DirectionalLight('#fff4e2', 1.5); sol.position.set(-50, 130, 110); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .35; Object.assign(sol.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 400 }); c.add(sol);
  return { r, c, T, ambiente };
}
// Sombra de contato: a peça é vista de baixo, desfocada e pintada no chão, então a sombra gira junto com os óculos.
export function chao(r, c, y = -37, L = 250, S = 256) {
  const alvos = [0, 1].map(() => new T.WebGLRenderTarget(S, S)), cam = new T.OrthographicCamera(-L / 2, L / 2, L / 2, -L / 2, 0, 90); cam.position.set(0, y, 0); cam.rotation.x = Math.PI / 2;
  const alto = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float z; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); z = gl_Position.z * .5 + .5; }', fragmentShader: 'varying float z; void main(){ gl_FragColor = vec4(0., 0., 0., clamp(1.15 - z * 1.1, 0., 1.)); }' });
  const tela = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { t: { value: null }, d: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ float s = 0., p = 0.; for (int i = -8; i <= 8; i++) { float w = exp(-float(i * i) / 28.); s += texture2D(t, u + d * float(i)).a * w; p += w; } gl_FragColor = vec4(0., 0., 0., s / p); }' })); tela.frustumCulled = false;
  const so = new T.Scene(); so.add(tela); const plana = new T.OrthographicCamera();
  const piso = new T.Mesh(new T.PlaneGeometry(L, L), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: alvos[0].texture } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ vec2 q = abs(u - .5) * 2.; float a = min(1., texture2D(t, vec2(u.x, 1. - u.y)).a * 1.25) * smoothstep(1., .7, max(q.x, q.y)); gl_FragColor = vec4(vec3(.027, .06, .2) * a * .62, a * .62); }', blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); piso.rotation.x = -Math.PI / 2; piso.position.y = y; piso.renderOrder = -1; c.add(piso);
  return () => {
    const some = []; c.traverse((o) => { if (o === piso || o.userData.parte === 'lente') { if (o.visible) { o.visible = false; some.push(o); } } });
    c.overrideMaterial = alto; const sombra = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(alvos[0]); r.clear(); r.render(c, cam); c.overrideMaterial = null; r.shadowMap.autoUpdate = sombra; some.forEach((o) => { o.visible = true; });
    for (const e of [1.6, .8]) for (const [a, b, v] of [[0, 1, [e, 0]], [1, 0, [0, e]]]) { tela.material.uniforms.t.value = alvos[a].texture; tela.material.uniforms.d.value.set(v[0] / S, v[1] / S); r.setRenderTarget(alvos[b]); r.render(so, plana); }
    r.setRenderTarget(null);
  };
}
