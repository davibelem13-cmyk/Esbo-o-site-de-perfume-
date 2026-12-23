// Arara em 3D: a peça do meio fica de frente, as outras ficam de lado no varão. A lista do HTML continua por cima (rolagem, toque, teclado); aqui só se desenha.
const VS = `#version 300 es
in vec3 p; in vec3 n; in vec2 uv; uniform vec4 lugar; uniform vec2 giro, tela; uniform vec3 mede; uniform vec3 pano; out vec2 v; out vec3 nn; out float prof;
// pano: x = curva do corpo, y = tamanho das dobras, z = fase. As dobras nascem no ombro e crescem até a barra.
float dobra(vec2 u){ float k = 2. * u.x - 1.; return pano.x * (.5 - k * k) + pano.y * u.y * u.y * (sin(u.x * 15. + pano.z) + .55 * sin(u.x * 26. - pano.z * 1.7 + 1.3)); }
void main(){
  vec3 q = p * mede, m = normalize(n / max(abs(mede), .001));
  if (pano.x > 0.) { float e = .01; q.z += dobra(uv); m = normalize(vec3(-(dobra(uv + vec2(e, 0.)) - dobra(uv - vec2(e, 0.))) / (2. * e * mede.x), -(dobra(uv + vec2(0., e)) - dobra(uv - vec2(0., e))) / (2. * e * mede.y), 1.)); }
  float c = cos(giro.x), s = sin(giro.x), a = cos(giro.y), b = sin(giro.y);
  q.y += lugar.w; q = vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s); nn = vec3(m.x * c + m.z * s, m.y, m.z * c - m.x * s);
  q = vec3(q.x * a - q.y * b, q.x * b + q.y * a, q.z); prof = q.z; v = uv;
  float w = 1. - (q.z + lugar.z) / 2400.; q += lugar.xyz; // cada peça tem o próprio ponto de fuga, então o varão fica reto
  gl_Position = vec4(((lugar.x + (q.x - lugar.x) / w) / tela.x * 2. - 1.), 1. - (lugar.y + (q.y - lugar.y) / w) / tela.y * 2., -q.z / 1500., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; in vec3 nn; in float prof; uniform sampler2D foto; uniform vec4 cor; uniform float modo, some, longe; out vec4 o;
float vulto(vec2 u){ vec2 d = smoothstep(.5, .44, abs(u - .5)); return d.x * d.y * textureLod(foto, u, 4.4).a; }
void main(){
  vec3 n = normalize(nn), base; float a = 1.;
  if (modo > .5) { float s = 0., t = 0.; for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) { float g = exp(-float(i * i + j * j) * .16); s += g * vulto(v + vec2(i, j) * vec2(.026, .018)); t += g; } a = s / t * .32 * (1. - some); o = vec4(vec3(.03, .035, .05) * a, a); return; }
  if (cor.a > 0.) { float e = pow(max(dot(n, normalize(vec3(-.35, -.6, .75))), 0.), 26.); base = cor.rgb * (.42 + .62 * max(dot(n, normalize(vec3(-.4, -.75, .55))), 0.)) + e * cor.a; }
  else { vec4 t = texture(foto, v); if (t.a < .004) discard; base = t.rgb / t.a; a = smoothstep(.35, .85, t.a); float f = clamp(n.z, 0., 1.);
    base *= mix(.5, 1., smoothstep(.02, .82, f)); base += (1. - smoothstep(.15, .75, f)) * vec3(.035, .038, .045); base *= clamp(1. + prof / 1500., .8, 1.04); }
  base = mix(base, vec3(.91, .918, .929), longe); a *= 1. - some; o = vec4(base * a, a); }`;

export function criaArara(tela, lista, aoFocar) {
  const gl = tela.getContext('webgl2', { alpha: false, antialias: true }); if (!gl) return null;
  const pg = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } gl.attachShader(pg, o); }
  ['p', 'n', 'uv'].forEach((n, i) => gl.bindAttribLocation(pg, i, n)); gl.linkProgram(pg); gl.useProgram(pg);
  const U = {}; for (const u of ['lugar', 'giro', 'tela', 'mede', 'cor', 'pano', 'modo', 'longe', 'some']) U[u] = gl.getUniformLocation(pg, u);
  gl.enable(gl.BLEND); gl.cullFace(gl.FRONT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(232 / 255, 234 / 255, 237 / 255, 1);
  function malha(dados, indices) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bs = [gl.createBuffer(), gl.createBuffer()]; gl.bindBuffer(gl.ARRAY_BUFFER, bs[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dados), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bs[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW); [3, 3, 2].forEach((q, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, gl.FLOAT, false, 32, [0, 12, 24][i]); }); gl.bindVertexArray(null); return { vao, bs, n: indices.length }; }
  // tubo que segue um caminho no plano do cabide: serve para gancho, ombro, barra e varão
  function tubo(pts, raio, lados = 10) {
    const d = [], ix = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (let k = 0; k <= lados; k++) { const g = k / lados * Math.PI * 2, c = Math.cos(g), s = Math.sin(g); d.push(p[0] + nx * c * raio, p[1] + ny * c * raio, s * raio, nx * c, ny * c, s, 0, 0); if (i && k) { const m = lados + 1, q = i * m + k; ix.push(q, q - 1, q - m, q - 1, q - m - 1, q - m); } } }); return malha(d, ix);
  }
  const arco = []; for (let i = 0; i <= 18; i++) { const g = Math.PI * (1.12 - i / 18 * 1.42); arco.push([Math.cos(g) * -8.5, -Math.sin(g) * 8.5]); }
  const gancho = tubo([...arco.reverse().map(([x, y]) => [-x, y]), [4, 11], [0, 17], [0, 38]].map((p) => p), 1.7);
  const ombro = tubo([[-1, .62], [-.72, .4], [-.34, .13], [-.1, .02], [0, 0], [.1, .02], [.34, .13], [.72, .4], [1, .62]].map(([x, y]) => [x * 44, y * 44]), 4.6), barra = tubo([[-1, 0], [1, 0]], 1, 12), garra = tubo([[0, -1], [0, 1]], 1, 4);
  const GX = 40, GY = 24, folha = (() => { const d = [], ix = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { d.push(i / GX - .5, j / GY, 0, 0, 0, 1, i / GX, j / GY); if (i && j) { const m = GX + 1, q = j * m + i; ix.push(q, q - 1, q - m, q - 1, q - m - 1, q - m); } } return malha(d, ix); })();
  const SX = 1.3, SY = 1.2, sombra = malha([-SX / 2, .5 - SY / 2, 0, 0, 0, 1, .5 - SX / 2, .5 - SY / 2, SX / 2, .5 - SY / 2, 0, 0, 0, 1, .5 + SX / 2, .5 - SY / 2, -SX / 2, .5 + SY / 2, 0, 0, 0, 1, .5 - SX / 2, .5 + SY / 2, SX / 2, .5 + SY / 2, 0, 0, 0, 1, .5 + SX / 2, .5 + SY / 2], [0, 1, 2, 1, 3, 2]);
  function peca(im) {
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); if (fino) gl.texParameterf(gl.TEXTURE_2D, fino.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
    return { tx, r: im.naturalWidth / im.naturalHeight };
  }
  const fino = gl.getExtension('EXT_texture_filter_anisotropic'), solta = (m) => gl.deleteTexture(m.tx);
  let L = 0, A = 0, itens = [], visivel = false, ligado = true, roda = false, ant = 0, rolagem = 0, sobre = null, foco = null, fila = 0, parado = 0, dedo = false, indo = null, tam = 300; const VARAO = 24, DE_LADO = 1.06;
  function mede() { const r = tela.getBoundingClientRect(); if (!r.width) return; const era = foco; L = r.width; A = r.height; const k = Math.min(devicePixelRatio || 1, 2); tela.width = Math.round(L * k); tela.height = Math.round(A * k); gl.viewport(0, 0, tela.width, tela.height); posicoes(); if (era) centra(era.li, false); acorda(); }
  const posicoes = () => itens.forEach((i) => { i.x = i.li.offsetLeft + i.li.offsetWidth / 2; });
  const centra = (li, suave = true) => { const i = itens.find((q) => q.li === li); parado = -.7; indo = suave ? i : null; if (i) lista.scrollTo({ left: i.x - L / 2, behavior: suave ? 'smooth' : 'instant' }); acorda(); };
  function carrega(it) { it.pede = true; fila++; const im = new Image(); im.src = it.src; im.decode().then(() => { if (itens.includes(it)) it.m = peca(im); }).catch(() => { it.falhou = true; }).finally(() => { fila--; it.pede = false; acorda(); }); }
  function quadro(agora) {
    if (!visivel || !ligado || !L || !itens.length) { roda = false; return; } const dt = Math.min((agora - ant) / 1000, .05); ant = agora; let vivo = false;
    const s = lista.scrollLeft, d = s - rolagem, passo = itens[0].li.offsetWidth, meio = s + L / 2, H = A - 92, vao = L > 820 ? Math.min(92, L * .062) : L * .12; rolagem = s; if (Math.abs(d) > .1) { vivo = true; parado = 0; } else parado += dt;
    let perto = itens[0]; for (const i of itens) if (Math.abs(i.x - meio) < Math.abs(perto.x - meio)) perto = i;
    if (perto !== foco) { foco = perto; aoFocar(foco.li); }
    if (parado > .16 && !dedo && Math.abs(perto.x - meio) > 1.5) centra(perto.li); else if (parado > .16) indo = null; if (parado < .3) vivo = true; // ao parar, a peça mais próxima vem para o meio
    const suave = 1 - Math.exp(-dt * 10), alvo = foco.m ? foco.alt * H / 43 * foco.m.r : tam; tam += (alvo - tam) * suave; if (Math.abs(alvo - tam) > .5) vivo = true;
    gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.tela, L, A); gl.uniform1f(U.modo, 0);
    const metal = (m, x, y, z, w, yaw, sw, mx, my, mz, c, b, so = 0, lo = 0) => { gl.enable(gl.CULL_FACE); gl.uniform4f(U.lugar, x, y, z, w); gl.uniform2f(U.giro, yaw, sw); gl.uniform3f(U.mede, mx, my, mz); gl.uniform3f(U.pano, 0, 0, 0); gl.uniform4f(U.cor, ...c, b); gl.uniform1f(U.some, so); gl.uniform1f(U.longe, lo); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); };
    metal(barra, L / 2, VARAO, 0, 0, 0, 0, L * .7, 5.5, 5.5, [.74, .76, .79], .75);
    for (const i of itens) {
      i.rel = (i.x - meio) / passo; const q = Math.abs(i.rel), k = Math.min(q, 1), sinal = Math.sign(i.rel), e = k * k * (3 - 2 * k); i.e = e;
      i.tx = L / 2 + sinal * (e * (tam * .5 + vao * .62) + Math.max(0, q - 1) * vao);
      const h = i === sobre && i !== foco ? 1 : 0; i.fo += (h - i.fo) * suave; if (Math.abs(h - i.fo) > .003) vivo = true;
      i.v += d * .0003 * (1 + (i.k % 3) * .2) - i.a * 46 * dt; i.v *= Math.exp(-dt * 2.6); i.a = Math.max(-.09, Math.min(.09, i.a + i.v * dt * 7)); if (Math.abs(i.a) + Math.abs(i.v) > .0006) vivo = true; else i.a = i.v = 0;
    }
    for (const i of [...itens].sort((p, q) => Math.abs(q.rel) - Math.abs(p.rel))) { // de longe para perto: a do meio cobre as outras
      const x = i.tx, fora = Math.abs(x - L / 2) - L / 2;
      if (fora > L * 2 + 900) { if (i.m) { solta(i.m); i.m = null; } continue; } if (!i.m) { if (!i.pede && !i.falhou && fora < L * .6 + 300 && fila < 5) carrega(i); if (fora < 200) vivo = vivo || i.pede; continue; } if (fora > 240) continue;
      i.ap = Math.min(1, i.ap + dt * 3.4); if (i.ap < 1) vivo = true;
      const yaw = -Math.sign(i.rel) * i.e * (DE_LADO + ((i.k * 7) % 5 - 2) * .03 - i.fo * .3), h = i.alt * H / 43, larg = h * i.m.r, y = VARAO, z = -i.e * 60 + i.fo * 40, topo = i.onde === 'cima' ? 36 : i.onde === 'pe' ? 48 : 50, so = 1 - i.ap, lo = Math.min(.3, Math.max(0, Math.abs(i.rel) - 3) * .035), madeira = [.13, .135, .145], aco = [.62, .64, .67];
      i.meia = larg * Math.cos(yaw) * .5; i.lz = Math.abs(i.rel);
      gl.bindTexture(gl.TEXTURE_2D, i.m.tx); gl.uniform4f(U.cor, 0, 0, 0, 0); gl.uniform1f(U.longe, lo); gl.uniform1f(U.some, so); gl.uniform2f(U.giro, yaw, i.a); gl.uniform3f(U.mede, larg, h, 1);
      gl.uniform1f(U.modo, 1); gl.uniform3f(U.pano, 0, 0, 0); gl.uniform4f(U.lugar, x + 10, y + 12, z - 30, topo); gl.bindVertexArray(sombra.vao); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.uniform1f(U.modo, 0);
      if (i.onde === 'cima') metal(ombro, x, y, z, 40, yaw, i.a, Math.min(1.2, larg / 330), .9, 1, madeira, .25, so, lo);
      metal(gancho, x, y, z, 2, yaw, i.a, 1, 1, 1, aco, .8, so, lo);
      if (i.onde !== 'cima') metal(barra, x, y, z, 40, yaw, i.a, (i.onde === 'pe' ? larg * .3 : larg * .36) + 8, 2.6, 2.6, aco, .8, so, lo);
      gl.uniform4f(U.cor, 0, 0, 0, 0); gl.uniform4f(U.lugar, x, y, z, topo); gl.uniform2f(U.giro, yaw, i.a); gl.uniform3f(U.mede, larg, h, 1); gl.uniform1f(U.longe, lo); gl.uniform1f(U.some, so);
      if (i.onde === 'pe') gl.uniform3f(U.pano, .1, 0, 0); else gl.uniform3f(U.pano, larg * (.03 + .13 * i.e), larg * .016 * i.e, i.k * 1.9 + i.a * 9);
      gl.bindVertexArray(folha.vao); gl.drawElements(gl.TRIANGLES, folha.n, gl.UNSIGNED_SHORT, 0);
      if (i.onde !== 'cima') { const q = i.onde === 'pe' ? larg * .3 : larg * .36, c = Math.cos(yaw), g = Math.sin(yaw); for (const e of [-1, 1]) metal(garra, x + e * q * c, y, z - e * q * g, 49, yaw, i.a, 7, 12, 6, madeira, .2, so, lo); }
    }
    if (vivo) requestAnimationFrame(quadro); else roda = false;
  }
  function acorda() { if (!roda && visivel && ligado) { roda = true; ant = performance.now(); requestAnimationFrame(quadro); } }
  new IntersectionObserver((v) => { visivel = v[v.length - 1].isIntersecting; acorda(); }, { rootMargin: '200px' }).observe(tela); lista.addEventListener('scroll', acorda, { passive: true }); new ResizeObserver(mede).observe(tela);
  const em = (cx) => { const x = cx - tela.getBoundingClientRect().left; let m = null; for (const i of itens) if (i.m && Math.abs(x - i.tx) < i.meia + 4 && (!m || i.lz < m.lz)) m = i; return m; };
  lista.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !ligado) return; const n = em(e.clientX); if (n !== sobre) { sobre = n; acorda(); } }); lista.addEventListener('pointerleave', () => { sobre = null; acorda(); });
  lista.addEventListener('pointerdown', () => { dedo = true; indo = null; }); for (const f of ['pointerup', 'touchend', 'touchcancel']) addEventListener(f, () => { dedo = false; parado = 0; acorda(); }, { passive: true });
  lista.addEventListener('focusin', (e) => { const li = e.target.closest('li[data-id]'); if (ligado && li && e.target.matches(':focus-visible')) centra(li); });
  return {
    monta(novos) { itens.forEach((i) => i.m && solta(i.m)); itens = novos.map((i, k) => ({ ...i, k, a: 0, v: 0, fo: 0, ap: 0, x: 0, tx: -9e3, meia: 0 })); sobre = foco = null; mede(); if (itens.length) centra(itens[Math.min(4, itens.length >> 1)].li, false); rolagem = lista.scrollLeft; },
    em: (x) => em(x)?.li || null, frente: () => foco?.li || null, centra,
    anda(n) { const k = itens.indexOf(indo || foco) + n; if (itens[k]) centra(itens[k].li); },
    liga(v) { ligado = v; const f = foco; mede(); if (v && f) centra(f.li, false); },
  };
}
