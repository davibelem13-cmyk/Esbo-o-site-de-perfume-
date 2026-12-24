// Arara em 3D: a peça do meio fica de frente, as outras ficam de lado no varão. A lista do HTML continua por cima (rolagem, toque, teclado); aqui só se desenha.
const VS = `#version 300 es
in vec3 p; in vec3 n; in vec2 uv; uniform vec4 lugar; uniform vec2 giro, tela; uniform vec3 mede; uniform vec3 pano, vento; out vec2 v; out vec3 nn; out float prof;
// vento: x = tempo, y = força da brisa, z = quanto a barra fica para trás quando o cabide balança.
// pano: x = curva do corpo, y = tamanho das dobras, z = fase. As dobras nascem no ombro e crescem até a barra.
float u2(float y){ return y * y; }
float dobra(vec2 u){ float k = 2. * u.x - 1.; return pano.x * (.5 - k * k) + pano.y * u.y * u.y * (sin(u.x * 15. + pano.z) + .55 * sin(u.x * 26. - pano.z * 1.7 + 1.3)) + vento.y * u.y * (sin(vento.x * 1.5 - u.y * 6. + u.x * 5.) + .6 * sin(vento.x * 2.3 + u.x * 11. - u.y * 4.)); }
void main(){
  vec3 q = p * mede, m = normalize(n / max(abs(mede), .001));
  if (pano.x > 0.) { float e = .01; q.z += dobra(uv); q.x += u2(uv.y) * (vento.z + vento.y * .8 * sin(vento.x - uv.y * 2.5)); m = normalize(vec3(-(dobra(uv + vec2(e, 0.)) - dobra(uv - vec2(e, 0.))) / (2. * e * mede.x), -(dobra(uv + vec2(0., e)) - dobra(uv - vec2(0., e))) / (2. * e * mede.y), 1.)); }
  float c = cos(giro.x), s = sin(giro.x), a = cos(giro.y), b = sin(giro.y);
  q.y += lugar.w; q = vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s); nn = vec3(m.x * c + m.z * s, m.y, m.z * c - m.x * s);
  q = vec3(q.x * a - q.y * b, q.x * b + q.y * a, q.z); prof = q.z; v = uv;
  float w = 1. - (q.z + lugar.z) / 2400.; q += lugar.xyz; // cada peça tem o próprio ponto de fuga, então o varão fica reto
  gl_Position = vec4(((lugar.x + (q.x - lugar.x) / w) / tela.x * 2. - 1.), 1. - (lugar.y + (q.y - lugar.y) / w) / tela.y * 2., -q.z / 1500., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; in vec3 nn; in float prof; uniform sampler2D foto; uniform vec4 cor; uniform float modo, some, longe; uniform vec2 mede2; out vec4 o;
void main(){
  vec3 n = normalize(nn), base; float a = 1.;
  if (modo > 1.5) { // parede com luz embutida atrás do varão e chão claro
    vec2 q = v * mede2; float x = abs(q.x / mede2.x - .5) * 2., chao = mede2.y - 58., luz = exp(-max(q.y - 24., 0.) / 120.);
    float p = mix(.815, .7, smoothstep(.15, 1.05, x)) - .05 * smoothstep(chao - 160., chao, q.y); p += luz * (.985 - p); p = mix(.916, p, smoothstep(2., 24., q.y));
    float f = mix(.735, .916, smoothstep(0., 56., q.y - chao)) + .07 * exp(-pow((q.x - mede2.x * .5) / 260., 2.)) * exp(-pow((q.y - chao - 20.) / 16., 2.)); float k = smoothstep(-.8, .8, q.y - chao);
    p = mix(p, f, k) + (fract(sin(dot(floor(q), vec2(12.99, 78.23))) * 43758.5) - .5) * .008; o = vec4(vec3(p) * vec3(.992, 1., 1.014), 1.); return; }
  if (modo > .5) { a = texture(foto, v).a * .34 * (1. - some); o = vec4(vec3(.03, .035, .05) * a, a); return; } // sombra já borrada
  if (cor.a > .6) { float h = n.y + .6 * n.x - .3 * n.z; float e = mix(.98, .55, smoothstep(-.95, -.1, h)); e = mix(e, .16, smoothstep(-.12, .06, h) * (1. - smoothstep(.1, .5, h))); e = mix(e, .8, smoothstep(.35, .9, h)); base = cor.rgb * e * 1.18 + .5 * pow(max(dot(n, normalize(vec3(-.45, -.6, .66))), 0.), 40.); base *= mix(.5, 1., smoothstep(0., .55, n.z)); } // cromado: reflete luz, horizonte escuro e chão
  else if (cor.a > 0.) { base = cor.rgb * (.55 + .7 * max(-n.y, 0.)) + .42 * smoothstep(.955, .99, dot(n, normalize(vec3(-.08, -.62, .78)))) + .07 * pow(1. - max(n.z, 0.), 3.); } // preto polido, com o reflexo comprido da luz
  else { vec4 t = texture(foto, v); if (t.a < .004) discard; base = t.rgb / t.a; a = smoothstep(.35, .85, t.a); float f = clamp(n.z, 0., 1.);
    base *= mix(.5, 1., smoothstep(.02, .82, f)); base += (1. - smoothstep(.15, .75, f)) * vec3(.035, .038, .045); base *= clamp(1. + prof / 1500., .8, 1.04); }
  base = mix(base, vec3(.76, .77, .785), longe); a *= 1. - some; o = vec4(base * a, a); }`;

export function criaArara(tela, lista, aoFocar) {
  const gl = tela.getContext('webgl2', { alpha: false, antialias: true }); if (!gl) return null;
  const pg = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } gl.attachShader(pg, o); }
  ['p', 'n', 'uv'].forEach((n, i) => gl.bindAttribLocation(pg, i, n)); gl.linkProgram(pg); gl.useProgram(pg);
  const U = {}; for (const u of ['lugar', 'giro', 'tela', 'mede', 'cor', 'pano', 'vento', 'modo', 'longe', 'some', 'mede2']) U[u] = gl.getUniformLocation(pg, u);
  gl.enable(gl.BLEND); gl.cullFace(gl.FRONT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(232 / 255, 234 / 255, 237 / 255, 1);
  function malha(dados, indices) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bs = [gl.createBuffer(), gl.createBuffer()]; gl.bindBuffer(gl.ARRAY_BUFFER, bs[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dados), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bs[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW); [3, 3, 2].forEach((q, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, gl.FLOAT, false, 32, [0, 12, 24][i]); }); gl.bindVertexArray(null); return { vao, bs, n: indices.length }; }
  // tubo que segue um caminho no plano do cabide: serve para gancho, ombro, barra e varão
  function tubo(pts, raio, lados = 10) {
    const d = [], ix = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (let k = 0; k <= lados; k++) { const g = k / lados * Math.PI * 2, c = Math.cos(g), s = Math.sin(g); d.push(p[0] + nx * c * raio, p[1] + ny * c * raio, s * raio, nx * c, ny * c, s, 0, 0); if (i && k) { const m = lados + 1, q = i * m + k; ix.push(q, q - 1, q - m, q - 1, q - m - 1, q - m); } } }); return malha(d, ix);
  }
  // corpo com espessura que muda ao longo do caminho: [x, y, meia altura, meia profundidade]
  function corpo(pts, lados = 16) { const d = [], ix = []; pts.forEach(([x, y, a, f], i) => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l; for (let k = 0; k <= lados; k++) { const g = k / lados * Math.PI * 2, c = Math.cos(g), s = Math.sin(g), m = Math.hypot(c / a, s / f); d.push(x + nx * c * a, y + ny * c * a, s * f, nx * c / a / m, ny * c / a / m, s / f / m, 0, 0); if (i && k) { const w = lados + 1, o = i * w + k; ix.push(o, o - 1, o - w, o - 1, o - w - 1, o - w); } } }); return malha(d, ix); }
  const RG = 11.5, CG = 3.6, volta = []; for (let i = 0; i <= 30; i++) { const g = Math.PI * (1.16 - i / 30 * 1.5); volta.push([Math.cos(g) * RG, CG - Math.sin(g) * RG]); } // o gancho passa por cima do varão e desce até o meio
  const fim = volta[30], desce = []; for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; desce.push([u * u * u * fim[0] + 3 * u * u * t * 1.6, u * u * u * fim[1] + 3 * u * u * t * 16.2 + 3 * u * t * t * 19 + t * t * t * 25]); }
  const fio = [...volta, ...desce, [0, 33], [0, 42]], gancho = corpo(fio.map(([x, y], i) => [x, y, i ? 2.1 : 1.2, i ? 2.1 : 1.2]), 12), ponta = corpo([[-1, .1], [-.7, .72], [0, 1], [.7, .72], [1, .1]].map(([x, a]) => [volta[0][0] + x * 3.1, volta[0][1], a * 3.1, a * 3.1]), 12);
  const anel = corpo([[0, -4, 2.2, 2.2], [0, -3.6, 4.2, 4.2], [0, 2.4, 4.6, 4.6], [0, 3, 3, 3]], 14);
  const curva = (n, y, a, f) => { const p = []; for (let i = -n; i <= n; i++) { const t = i / n, k = Math.abs(t), z = Math.sqrt(Math.max(.02, 1 - Math.pow(k, 14))); p.push([t, y(k), a(k) * z, f(k) * z]); } return p; };
  const ombro = (L) => corpo(curva(22, (k) => 38 * Math.pow(k, 1.6), (k) => 7.5 + 1.5 * k, (k) => 6 + 3 * k).map(([x, ...q]) => [x * L, ...q])), trave = corpo(curva(22, (k) => 7 * k * k, (k) => 5.6 - 1.4 * k, () => 5).map(([x, ...q]) => [x * 60, ...q])), barra = tubo([[-1, 0], [1, 0]], 1, 16);
  const cabide = ombro(58), placa = corpo([[0, -9, 2, 1.5], [0, -8, 5, 3], [0, 6, 6.2, 3.6], [0, 9, 6.2, 3.6], [0, 10, 5, 2]], 14), borracha = corpo([[0, 7, 6, 3], [0, 8, 7, 4.6], [0, 12, 7, 4.6], [0, 13, 6, 3]], 14);
  const GX = 40, GY = 24, folha = (() => { const d = [], ix = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { d.push(i / GX - .5, j / GY, 0, 0, 0, 1, i / GX, j / GY); if (i && j) { const m = GX + 1, q = j * m + i; ix.push(q, q - 1, q - m, q - 1, q - m - 1, q - m); } } return malha(d, ix); })();
  const SX = 1.3, SY = 1.2, sombra = malha([-SX / 2, .5 - SY / 2, 0, 0, 0, 1, 0, 0, SX / 2, .5 - SY / 2, 0, 0, 0, 1, 1, 0, -SX / 2, .5 + SY / 2, 0, 0, 0, 1, 0, 1, SX / 2, .5 + SY / 2, 0, 0, 0, 1, 1, 1], [0, 1, 2, 1, 3, 2]), SB = 56, papel = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); papel.canvas.width = papel.canvas.height = SB;
  function vulto(im) { // a sombra é borrada uma vez só, numa textura pequena: desenhar fica leve
    papel.clearRect(0, 0, SB, SB); papel.drawImage(im, SB * (1 - 1 / SX) / 2, SB * (1 - 1 / SY) / 2, SB / SX, SB / SY); const d = papel.getImageData(0, 0, SB, SB), a = Float32Array.from({ length: SB * SB }, (_, i) => d.data[i * 4 + 3]);
    for (let n = 0; n < 3; n++) for (const [p, q] of [[1, SB], [SB, 1]]) { const o = a.slice(); for (let i = 0; i < SB; i++) for (let j = 0; j < SB; j++) { let s = 0; for (let k = -2; k <= 2; k++) if (j + k >= 0 && j + k < SB) s += o[i * q + (j + k) * p]; a[i * q + j * p] = s / 5; } }
    for (let i = 0; i < SB * SB; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 0; d.data[i * 4 + 3] = a[i]; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q); return t;
  }
  function peca(im) {
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); if (fino) gl.texParameterf(gl.TEXTURE_2D, fino.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
    return { tx, sb: vulto(im), r: im.naturalWidth / im.naturalHeight };
  }
  const fino = gl.getExtension('EXT_texture_filter_anisotropic'), solta = (m) => { gl.deleteTexture(m.tx); gl.deleteTexture(m.sb); };
  let L = 0, A = 0, itens = [], visivel = false, ligado = true, roda = false, ant = 0, rolagem = 0, sobre = null, foco = null, fila = 0, parado = 0, dedo = false, indo = null, tam = 300, chega = 1, tempo = 0, lento = 0, brisa = true; const VARAO = 24, DE_LADO = 1.06;
  function mede() { const r = tela.getBoundingClientRect(); if (!r.width) return; const era = foco; L = r.width; A = r.height; const k = Math.min(devicePixelRatio || 1, 2); tela.width = Math.round(L * k); tela.height = Math.round(A * k); gl.viewport(0, 0, tela.width, tela.height); posicoes(); if (era) centra(era.li, false); acorda(); }
  const posicoes = () => itens.forEach((i) => { i.x = i.li.offsetLeft + i.li.offsetWidth / 2; });
  const centra = (li, suave = true) => { const i = itens.find((q) => q.li === li); parado = -.7; indo = suave ? i : null; if (i) lista.scrollTo({ left: i.x - L / 2, behavior: suave ? 'smooth' : 'instant' }); acorda(); };
  function carrega(it) { it.pede = true; fila++; const im = new Image(); im.src = it.src; im.decode().then(() => { if (itens.includes(it)) it.m = peca(im); }).catch(() => { it.falhou = true; }).finally(() => { fila--; it.pede = false; acorda(); }); }
  function quadro(agora) {
    if (!visivel || !ligado || !L || !itens.length) { roda = false; return; } if (parado > .5 && agora - ant < 13) { requestAnimationFrame(quadro); return; } // parada, a arara não passa de 60 quadros por segundo
    const dt = Math.min((agora - ant) / 1000, .05); ant = agora; let vivo = brisa; tempo += dt; if (brisa && parado > .5) { lento = dt > .034 ? lento + 1 : Math.max(0, lento - 1); if (lento > 45) brisa = false; } // aparelho fraco: desliga a brisa e fica só o balanço
    const rajada = brisa ? .45 + Math.max(0, Math.sin(tempo * .8) * Math.sin(tempo * .33 + .7)) * 1.3 : 0;
    const s = lista.scrollLeft, d = s - rolagem, passo = itens[0].li.offsetWidth, meio = s + L / 2, H = A - 134, vao = L > 820 ? Math.min(92, L * .062) : L * .12; rolagem = s; if (Math.abs(d) > .1) { vivo = true; parado = 0; } else parado += dt;
    let perto = itens[0]; for (const i of itens) if (Math.abs(i.x - meio) < Math.abs(perto.x - meio)) perto = i;
    if (perto !== foco) { foco = perto; aoFocar(foco.li); }
    if (parado > .16 && !dedo && Math.abs(perto.x - meio) > 1.5) centra(perto.li); else if (parado > .16) indo = null; if (parado < .3) vivo = true; // ao parar, a peça mais próxima vem para o meio
    const suave = 1 - Math.exp(-dt * 10), alvo = foco.m ? foco.alt * H / 43 * foco.m.r : tam; tam += (alvo - tam) * suave; if (Math.abs(alvo - tam) > .5) vivo = true;
    if (chega > .002) { const n = itens.some((i) => i.m) ? chega * Math.exp(-dt * 3.2) : chega; for (const i of itens) i.v -= (chega - n) * .22; chega = n; vivo = true; } else chega = 0; // as roupas entram correndo pelo varão
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform2f(U.tela, L, A); gl.uniform2f(U.mede2, L, A); gl.uniform1f(U.modo, 2); gl.uniform4f(U.lugar, L / 2, 0, 0, 0); gl.uniform2f(U.giro, 0, 0); gl.uniform3f(U.mede, L, A, 1); gl.uniform3f(U.pano, 0, 0, 0); gl.bindVertexArray(folha.vao); gl.drawElements(gl.TRIANGLES, folha.n, gl.UNSIGNED_SHORT, 0); gl.uniform1f(U.modo, 0);
    const metal = (m, x, y, z, w, yaw, sw, mx, my, mz, c, b, so = 0, lo = 0) => { gl.enable(gl.CULL_FACE); gl.uniform4f(U.lugar, x, y, z, w); gl.uniform2f(U.giro, yaw, sw); gl.uniform3f(U.mede, mx, my, mz); gl.uniform3f(U.pano, 0, 0, 0); gl.uniform4f(U.cor, ...c, b); gl.uniform1f(U.some, so); gl.uniform1f(U.longe, lo); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); };
    gl.enable(gl.DEPTH_TEST); metal(barra, L / 2, VARAO, 0, 0, 0, 0, L * .7, 5.5, 5.5, [.9, .92, .95], .75); gl.disable(gl.DEPTH_TEST);
    for (const i of itens) {
      i.rel = (i.x - meio) / passo; const q = Math.abs(i.rel), k = Math.min(q, 1), sinal = Math.sign(i.rel), e = k * k * (3 - 2 * k); i.e = e;
      i.tx = L / 2 + sinal * (e * (tam * .5 + vao * .62) + Math.max(0, q - 1) * vao) + chega * L * .9;
      const h = i === sobre && i !== foco ? 1 : 0; i.fo += (h - i.fo) * suave; if (Math.abs(h - i.fo) > .003) vivo = true;
      i.v += Math.sin(tempo * 1.7 - i.k * .55) * rajada * .075 * dt; i.v += d * .0004 * (1 + (i.k % 3) * .2) - i.a * 46 * dt; i.v *= Math.exp(-dt * 2.6); i.a = Math.max(-.11, Math.min(.11, i.a + i.v * dt * 7)); i.b += (i.v - i.b) * (1 - Math.exp(-dt * 7)); if (Math.abs(i.a) + Math.abs(i.v) > .0006) vivo = true; else i.a = i.v = 0;
    }
    for (const i of [...itens].sort((p, q) => Math.abs(q.rel) - Math.abs(p.rel))) { // de longe para perto: a do meio cobre as outras
      const x = i.tx, fora = Math.abs(x - L / 2) - L / 2;
      if (fora > L * 2 + 900) { if (i.m) { solta(i.m); i.m = null; } continue; } if (!i.m) { if (!i.pede && !i.falhou && fora < L * .6 + 300 && fila < 5) carrega(i); if (fora < 200) vivo = vivo || i.pede; continue; } if (fora > 240) continue;
      i.ap = Math.min(1, i.ap + dt * 3.4); if (i.ap < 1) vivo = true;
      const yaw = -Math.sign(i.rel) * i.e * (DE_LADO + ((i.k * 7) % 5 - 2) * .03 - i.fo * .3), h = i.alt * H / 43, larg = h * i.m.r, y = VARAO, z = -i.e * 60 + i.fo * 40, topo = i.onde === 'cima' ? 48 : i.onde === 'pe' ? 58 : 60, so = 1 - i.ap, lo = Math.min(.3, Math.max(0, Math.abs(i.rel) - 3) * .035), preto = [.06, .062, .07], aco = [.9, .92, .95], q = i.onde === 'pe' ? larg * .3 : larg * .36;
      i.meia = larg * Math.cos(yaw) * .5; i.lz = Math.abs(i.rel);
      gl.bindTexture(gl.TEXTURE_2D, i.m.sb); gl.uniform4f(U.cor, 0, 0, 0, 0); gl.uniform1f(U.longe, lo); gl.uniform1f(U.some, so); gl.uniform2f(U.giro, yaw, i.a); gl.uniform3f(U.mede, larg, h, 1);
      gl.uniform1f(U.modo, 1); gl.uniform3f(U.pano, 0, 0, 0); gl.uniform4f(U.lugar, x + 10, y + 12, z - 30, topo); gl.bindVertexArray(sombra.vao); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.uniform1f(U.modo, 0); gl.bindTexture(gl.TEXTURE_2D, i.m.tx);
      metal(i.onde === 'cima' ? cabide : trave, x, y, z, 45, yaw, i.a, i.onde === 'cima' ? Math.min(.95, larg / 360) : (q + 5) / 60, 1, 1, preto, .25, so, lo);
      const gz = .98 - yaw * .12; gl.enable(gl.DEPTH_TEST); for (const m of [gancho, ponta]) metal(m, x, y, 0, 0, gz, i.a, 1, 1, 1, aco, .8, so, lo); gl.disable(gl.DEPTH_TEST); metal(anel, x, y, 0, 37, gz, i.a, 1, 1, 1, aco, .8, so, lo); // o gancho gira: fica sempre atravessado no varão

      gl.uniform4f(U.cor, 0, 0, 0, 0); gl.uniform4f(U.lugar, x, y, z, topo); gl.uniform2f(U.giro, yaw, i.a); gl.uniform3f(U.mede, larg, h, 1); gl.uniform1f(U.longe, lo); gl.uniform1f(U.some, so);
      if (i.onde === 'pe') gl.uniform3f(U.pano, .1, 0, 0); else gl.uniform3f(U.pano, larg * (.03 + .13 * i.e), larg * .016 * i.e, i.k * 1.9 + i.a * 9); if (i.onde !== 'pe') gl.uniform3f(U.vento, tempo * 1.4 - i.k * .5, larg * .027 * rajada, Math.max(-.16, Math.min(.16, i.b * 1.6)) * h);
      gl.bindVertexArray(folha.vao); gl.drawElements(gl.TRIANGLES, folha.n, gl.UNSIGNED_SHORT, 0); gl.uniform3f(U.vento, 0, 0, 0);
      if (i.onde !== 'cima') { const c = Math.cos(yaw), g = Math.sin(yaw); for (const e of [-1, 1]) for (const [m, k, br] of [[borracha, preto, .25], [placa, aco, .8]]) metal(m, x + e * q * c, y, z - e * q * g, 58, yaw, i.a, 1, 1, 1, k, br, so, lo); }
    }
    if (vivo) requestAnimationFrame(quadro); else roda = false;
  }
  function acorda() { if (!roda && visivel && ligado) { roda = true; ant = performance.now(); requestAnimationFrame(quadro); } }
  new IntersectionObserver((v) => { visivel = v[v.length - 1].isIntersecting; acorda(); }, { rootMargin: '200px' }).observe(tela); lista.addEventListener('scroll', acorda, { passive: true }); new ResizeObserver(mede).observe(tela);
  const em = (cx) => { const x = cx - tela.getBoundingClientRect().left; let m = null; for (const i of itens) if (i.m && Math.abs(x - i.tx) < i.meia + 4 && (!m || i.lz < m.lz)) m = i; return m; };
  lista.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !ligado) return; const n = em(e.clientX); if (n) n.v += Math.max(-30, Math.min(30, e.movementX)) * .0006; if (n !== sobre) { sobre = n; acorda(); } }); lista.addEventListener('pointerleave', () => { sobre = null; acorda(); });
  lista.addEventListener('pointerdown', () => { dedo = true; indo = null; }); for (const f of ['pointerup', 'touchend', 'touchcancel']) addEventListener(f, () => { dedo = false; parado = 0; acorda(); }, { passive: true });
  lista.addEventListener('focusin', (e) => { const li = e.target.closest('li[data-id]'); if (ligado && li && e.target.matches(':focus-visible')) centra(li); });
  return {
    monta(novos) { itens.forEach((i) => i.m && solta(i.m)); itens = novos.map((i, k) => ({ ...i, k, a: 0, v: 0, b: 0, fo: 0, ap: 0, x: 0, tx: -9e3, meia: 0 })); sobre = foco = null; chega = .6; mede(); if (itens.length) centra(itens[Math.min(4, itens.length >> 1)].li, false); rolagem = lista.scrollLeft; },
    cor(id, cor) { const i = itens.find((q) => q.li.dataset.id === id && q.li.dataset.cor === cor); if (i) centra(i.li); }, em: (x) => em(x)?.li || null, frente: () => foco?.li || null, centra,
    anda(n) { const k = itens.indexOf(indo || foco) + n; if (itens[k]) centra(itens[k].li); },
    liga(v) { ligado = v; const f = foco; mede(); if (v && f) centra(f.li, false); },
  };
}
