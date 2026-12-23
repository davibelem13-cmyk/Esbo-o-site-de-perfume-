// Arara em 3D: cada foto vira uma peça com volume, pendurada de lado no varão. A lista do HTML continua embaixo (rolagem, toque, teclado); aqui só se desenha.
const VS = `#version 300 es
in vec3 p; in vec3 n; in vec2 uv; uniform vec4 lugar; uniform vec2 giro, tela; uniform vec3 mede; out vec2 v; out vec3 nn; out float prof;
void main(){
  vec3 q = p * mede, m = normalize(n / mede); float c = cos(giro.x), s = sin(giro.x), a = cos(giro.y), b = sin(giro.y);
  q.y += lugar.w; q = vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s); nn = vec3(m.x * c + m.z * s, m.y, m.z * c - m.x * s);
  q = vec3(q.x * a - q.y * b, q.x * b + q.y * a, q.z) + lugar.xyz; v = uv; prof = q.z;
  float w = 1. - q.z / 2600.; gl_Position = vec4((q.x / tela.x * 2. - 1.), (1. - q.y / tela.y * 2.) + (w - 1.) * .55, -q.z / 1200. * w, w); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; in vec3 nn; in float prof; uniform sampler2D foto; uniform vec4 cor; uniform float verso, some; out vec4 o;
void main(){
  vec3 n = normalize(nn), base; float a = 1.;
  if (cor.a > 0.) { float e = pow(max(dot(n, normalize(vec3(-.35, -.6, .75))), 0.), 26.); base = cor.rgb * (.42 + .62 * max(dot(n, normalize(vec3(-.4, -.75, .55))), 0.)) + e * cor.a; }
  else { vec4 t = texture(foto, v); base = t.rgb / max(t.a, .004); a = clamp((t.a - .5) / max(fwidth(t.a), .02) + .5, 0., 1.); if (a < .02) discard; float f = abs(n.z); base *= verso > .5 ? .74 + .1 * f : mix(.8, 1.03, smoothstep(.05, .85, f)) - .1 * max(0., n.x); }
  base *= clamp(1. + prof / 900., .72, 1.06); o = vec4(mix(base, vec3(.91, .918, .929), some), a); }`;

export function criaArara(tela, lista, aoFocar) {
  const gl = tela.getContext('webgl2', { alpha: false, antialias: true }); if (!gl) return null;
  const pg = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } gl.attachShader(pg, o); }
  ['p', 'n', 'uv'].forEach((n, i) => gl.bindAttribLocation(pg, i, n)); gl.linkProgram(pg); gl.useProgram(pg);
  const U = {}; for (const u of ['lugar', 'giro', 'tela', 'mede', 'cor', 'verso', 'some']) U[u] = gl.getUniformLocation(pg, u);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.clearColor(232 / 255, 234 / 255, 237 / 255, 1);
  function malha(dados, indices) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bs = [gl.createBuffer(), gl.createBuffer()]; gl.bindBuffer(gl.ARRAY_BUFFER, bs[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dados), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bs[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW); [3, 3, 2].forEach((q, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, gl.FLOAT, false, 32, [0, 12, 24][i]); }); gl.bindVertexArray(null); return { vao, bs, n: indices.length }; }
  // tubo que segue um caminho no plano do cabide: serve para gancho, ombro, barra e varão
  function tubo(pts, raio, lados = 10) {
    const d = [], ix = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (let k = 0; k <= lados; k++) { const g = k / lados * Math.PI * 2, c = Math.cos(g), s = Math.sin(g); d.push(p[0] + nx * c * raio, p[1] + ny * c * raio, s * raio, nx * c, ny * c, s, 0, 0); if (i && k) { const m = lados + 1, q = i * m + k; ix.push(q, q - 1, q - m, q - 1, q - m - 1, q - m); } } }); return malha(d, ix);
  }
  const arco = []; for (let i = 0; i <= 18; i++) { const g = Math.PI * (1.12 - i / 18 * 1.42); arco.push([Math.cos(g) * -8.5, -Math.sin(g) * 8.5]); }
  const gancho = tubo([...arco.reverse().map(([x, y]) => [-x, y]), [4, 11], [0, 17], [0, 38]].map((p) => p), 1.7);
  const ombro = tubo([[-1, .62], [-.72, .4], [-.34, .13], [-.1, .02], [0, 0], [.1, .02], [.34, .13], [.72, .4], [1, .62]].map(([x, y]) => [x * 44, y * 44]), 4.6), barra = tubo([[-1, 0], [1, 0]], 1, 12), garra = tubo([[0, -1], [0, 1]], 1, 4);
  const GX = 46, GY = 58;
  function peca(im) { // volume a partir do recorte: quanto mais longe da borda, mais cheia
    const w = 92, h = 116, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 1, 1, w - 2, h - 2); const a = x.getImageData(0, 0, w, h).data, D = new Float32Array(w * h), kx = 1, ky = im.naturalHeight / h / (im.naturalWidth / w), kd = Math.hypot(kx, ky);
    for (let i = 0; i < w * h; i++) D[i] = a[i * 4 + 3] > 128 ? 99 : 0;
    const v = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : D[j * w + i]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) D[j * w + i] = Math.min(v(i, j), v(i - 1, j) + kx, v(i, j - 1) + ky, v(i - 1, j - 1) + kd, v(i + 1, j - 1) + kd);
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) D[j * w + i] = Math.min(v(i, j), v(i + 1, j) + kx, v(i, j + 1) + ky, v(i + 1, j + 1) + kd, v(i - 1, j + 1) + kd);
    const Z = D.map((d) => { const t = 1 - Math.min(d / 23, 1); return Math.sqrt(1 - t * t); }); for (let r = 0; r < 3; r++) { const o = Z.slice(); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { let s = 0; for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) s += o[(j + b) * w + i + e]; Z[j * w + i] = s / 9; } }
    const z = (u, t) => { const X = Math.max(0, Math.min(w - 1.01, u * (w - 2) + .5)), Y = Math.max(0, Math.min(h - 1.01, t * (h - 2) + .5)), i = X | 0, j = Y | 0, f = X - i, g = Y - j; return (Z[j * w + i] * (1 - f) + Z[j * w + i + 1] * f) * (1 - g) + (Z[(j + 1) * w + i] * (1 - f) + Z[(j + 1) * w + i + 1] * f) * g; };
    const faz = (s) => { const d = [], ix = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { const u = i / GX, t = j / GY, e = .02; d.push(u - .5, t, s * Math.max(0, z(u, t) - .1) * 1.11, -(z(u + e, t) - z(u - e, t)) / (2 * e), -(z(u, t + e) - z(u, t - e)) / (2 * e), s, u, t); if (i && j) { const m = GX + 1, q = j * m + i; ix.push(q, q - 1, q - m, q - 1, q - m - 1, q - m); } } return malha(d, ix); };
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
    return { frente: faz(1), verso: faz(-1), tx, r: im.naturalWidth / im.naturalHeight };
  }
  const solta = (m) => { for (const x of [m.frente, m.verso]) { gl.deleteVertexArray(x.vao); x.bs.forEach((b) => gl.deleteBuffer(b)); } gl.deleteTexture(m.tx); };
  let L = 0, A = 0, itens = [], visivel = false, ligado = true, roda = false, ant = 0, rolagem = 0, sobre = null, aberto = null, foco = null, fila = 0, meia = 0; const VARAO = 24;
  function mede() { const r = tela.getBoundingClientRect(); if (!r.width) return; L = r.width; A = r.height; const k = Math.min(devicePixelRatio || 1, 2); tela.width = Math.round(L * k); tela.height = Math.round(A * k); gl.viewport(0, 0, tela.width, tela.height); posicoes(); acorda(); }
  const posicoes = () => itens.forEach((i) => { i.x = i.li.offsetLeft + i.li.offsetWidth / 2; });
  function carrega(it) { it.pede = true; fila++; const im = new Image(); im.src = it.src; im.decode().then(() => { if (itens.includes(it)) it.m = peca(im); }).catch(() => {}).finally(() => { fila--; it.pede = false; acorda(); }); }
  const DE_LADO = .98;
  function quadro(agora) {
    if (!visivel || !ligado || !L) { roda = false; return; } const dt = Math.min((agora - ant) / 1000, .05); ant = agora; let vivo = false;
    const s = lista.scrollLeft, d = s - rolagem; rolagem = s; if (Math.abs(d) > .1) vivo = true;
    const meio = s + L / 2, lim = lista.scrollWidth - L, alvoX = L > 820 ? meio + (lim > 0 ? (s / lim - .5) * L * .8 : 0) : meio; let perto = null, dist = 1e9; for (const i of itens) { const q = Math.abs(i.x - alvoX); if (q < dist) { dist = q; perto = i; } }
    const novo = aberto || sobre || perto; if (novo !== foco) { foco = novo; aoFocar(foco?.li || null); }
    const suave = 1 - Math.exp(-dt * 9), f = foco; let abre = 0;
    for (const i of itens) { const q = i === aberto ? 1 : 0; i.ab += (q - i.ab) * suave; i.fo += ((i === f ? 1 : 0) - i.fo) * suave; if (Math.abs(q - i.ab) + Math.abs((i === f ? 1 : 0) - i.fo) > .002) vivo = true; }
    let soma = 0; const total = itens.reduce((t, i) => t + i.fo * .5 + i.ab * .8, 0); // as vizinhas abrem espaço para a peça em foco
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(U.tela, L, A);
    const metal = (m, x, y, z, w, yaw, sw, mx, my, mz, c, b, so = 0) => { gl.uniform4f(U.lugar, x, y, z, w); gl.uniform2f(U.giro, yaw, sw); gl.uniform3f(U.mede, mx, my, mz); gl.uniform4f(U.cor, ...c, b); gl.uniform1f(U.some, so); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
    metal(barra, L / 2, VARAO, 0, 0, 0, 0, L * .7, 5.5, 5.5, [.74, .76, .79], .75);
    itens.forEach((i, k) => {
      const peso = i.fo * .5 + i.ab * .8, lado = soma + peso / 2 - total / 2; soma += peso; const x = i.x - s + lado * i.vao * 1.5;
      i.v += (d * .00042 * (1 + (k % 3) * .2) - i.a * 46 * dt); i.v *= Math.exp(-dt * 2.4); i.a = Math.max(-.13, Math.min(.13, i.a + i.v * dt * 7)); if (Math.abs(i.a) + Math.abs(i.v) > .0006) vivo = true; else i.a = i.v = 0;
      const longe = Math.abs(x - L / 2) - L / 2; if (longe > L * 2 + 600) { if (i.m) { solta(i.m); i.m = null; } return; } if (!i.m) { if (!i.pede && longe < L * .6 + 200 && fila < 4) carrega(i); if (longe < 200) vivo = vivo || i.pede; return; } if (longe > 260) return;
      i.ap = Math.min(1, i.ap + dt * 3.4); if (i.ap < 1) vivo = true;
      const yaw = (DE_LADO + ((k * 7) % 5 - 2) * .025) * (1 - .52 * i.fo) * (1 - i.ab), h = i.alt * (A - 96) / 43, larg = h * i.m.r, z = i.fo * 90 + i.ab * 130, y = VARAO, topo = i.onde === 'cima' ? 38 : i.onde === 'pe' ? 48 : 50, so = 1 - i.ap;
      const madeira = [.13, .135, .145];
      metal(gancho, x, y, z, 2, yaw, i.a, 1, 1, 1, [.62, .64, .67], .8, so);
      if (i.onde === 'cima') metal(ombro, x, y, z, 35, yaw, i.a, Math.min(1.5, larg / 230), .8, 1, madeira, .25, so);
      else { const q = i.onde === 'pe' ? larg * .3 : larg * .36; metal(barra, x, y, z, 40, yaw, i.a, q + 8, 2.6, 2.6, [.62, .64, .67], .8, so); for (const e of [-1, 1]) { const c = Math.cos(yaw), g = Math.sin(yaw); metal(garra, x + e * q * c, y, z - e * q * g, 49, yaw, i.a, 7, 12, 6, madeira, .2, so); } }
      gl.bindTexture(gl.TEXTURE_2D, i.m.tx); gl.uniform4f(U.cor, 0, 0, 0, 0); gl.uniform4f(U.lugar, x, y, z, topo); gl.uniform2f(U.giro, yaw, i.a); gl.uniform1f(U.some, so);
      const g = larg * (i.onde === 'cima' ? .13 : .12); gl.uniform3f(U.mede, larg, h, g); for (const [m, vs] of [[i.m.verso, 1], [i.m.frente, 0]]) { gl.uniform1f(U.verso, vs); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); }
    });
    if (f) { const c = Math.cos(DE_LADO * (1 - .52 * f.fo)); meia = f.m ? f.alt * (A - 96) / 43 * f.m.r * c * .5 : 0; }
    if (vivo) requestAnimationFrame(quadro); else roda = false;
  }
  function acorda() { if (!roda && visivel && ligado) { roda = true; ant = performance.now(); requestAnimationFrame(quadro); } }
  new IntersectionObserver((v) => { visivel = v[v.length - 1].isIntersecting; acorda(); }, { rootMargin: '200px' }).observe(tela); lista.addEventListener('scroll', acorda, { passive: true }); new ResizeObserver(mede).observe(tela);
  const de = (e) => itens.find((i) => i.li === e.target.closest?.('li[data-id]')) || null;
  lista.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { sobre = de(e); acorda(); } }); lista.addEventListener('pointerleave', () => { sobre = null; acorda(); });
  lista.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { sobre = de(e); acorda(); } }); lista.addEventListener('focusout', () => { sobre = null; acorda(); });
  return {
    monta(novos) { itens.forEach((i) => i.m && solta(i.m)); itens = novos.map((i) => ({ ...i, a: 0, v: 0, ab: 0, fo: 0, ap: 0, x: 0, vao: i.li.offsetWidth })); sobre = aberto = foco = null; rolagem = lista.scrollLeft; mede(); },
    em(x) { return foco && Math.abs(x - tela.getBoundingClientRect().left - (foco.x - lista.scrollLeft)) < meia ? foco.li : null; }, // no toque, a peça da frente cobre as vizinhas
    liga(v) { ligado = v; mede(); }, vira(li) { aberto = itens.find((i) => i.li === li) || null; acorda(); return new Promise((r) => setTimeout(r, 520)); }, desvira() { aberto = null; acorda(); },
  };
}
