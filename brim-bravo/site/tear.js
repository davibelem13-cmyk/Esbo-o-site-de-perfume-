// O conjunto se fazendo: os fios descem, a trama fecha linha por linha e as peças se juntam. Uma lupa mostra a trama de perto.
const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
const FS = `precision highp float; varying vec2 uv; uniform vec2 tela; uniform float p, t, raio; uniform vec2 lupa; uniform vec2 corte; uniform sampler2D foto;
float ruido(vec2 v){ return fract(sin(dot(v, vec2(41.3, 289.1))) * 45758.5); }
float fio(float x){ x = fract(x) - .5; return sqrt(max(0., 1. - x * x * 4.4)); }
float sarja(vec2 q){ vec2 c = floor(q); float cima = step(mod(c.x + c.y, 4.), 1.5); float u = fio(q.x) * (.72 + .28 * cos((fract(q.y) - .5) * 3.1)), w = fio(q.y) * (.72 + .28 * cos((fract(q.x) - .5) * 3.1));
  return mix(w * .86, u, cima) + (ruido(floor(vec2(q.x * 7. , q.y * (cima > .5 ? 1.6 : 7.)))) - .5) * .14; }
float malha(vec2 q){ float x = fract(q.x) - .5, l = abs(x) * 2.; float y = fract(q.y * .8 + l * .62); float k = 1. - pow(abs(l - .5) * 2., 2.); return k * sqrt(max(0., 1. - pow((y - .5) * 2.05, 2.))) * .95 + (ruido(floor(vec2(q.x * 9. + y * 3., q.y * 5.))) - .5) * .13; }
float trama(vec2 q, float tipo){ return mix(malha(q), sarja(q), tipo); }
vec4 le(vec2 v){ return texture2D(foto, v); }
void main(){
  vec2 px = uv * tela; vec4 f = le(uv); float tipo = step(corte.x, uv.y);
  float frente = p * 1.28 - .1, perto = uv.y - frente; // > 0: ainda é só fio
  vec2 q = px / 5.; float h = trama(q, 1.); vec3 cor = f.rgb; float a = f.a;
  float faixa = smoothstep(-.17, .0, perto); cor = mix(f.rgb, f.rgb * (.35 + 1.05 * h) + .1 * h, faixa); a *= mix(1., smoothstep(.12, .5, h), faixa);
  if (perto > 0.) { float x = px.x + sin(px.y * .02 + t * 2. + floor(px.x / 5.)) * 1.2 * smoothstep(0., .3, perto); float v = smoothstep(.45, .95, fio(x / 5.)) * step(.35, ruido(vec2(floor(x / 5.), 3.))); a = f.a * v * exp(-perto * 3.4) * .85; cor = mix(vec3(.75, .8, .88), f.rgb + .18, .45); }
  cor += exp(-pow(perto * 90., 2.)) * vec3(.55, .7, 1.) * step(p, .995) * f.a; vec4 o = vec4(cor * a, a);
  vec2 d = px - lupa; float r = length(d);
  if (raio > 1. && r < raio + 2.) {
    float k = r / raio; vec2 z = (lupa + d * (.2 + .06 * k * k)) / tela; vec4 m = vec4(0.); for (int i = 0; i < 9; i++) { float w = float(i); m += le(z + vec2(mod(w, 3.) - 1., floor(w / 3.) - 1.) * 5. / tela); } m /= 9.;
    vec2 g = (d * (1. - .16 * k * k) + lupa * 5.) / mix(17., 13., tipo); float e = .09, c0 = trama(g, tipo), nx = c0 - trama(g + vec2(e, 0.), tipo), ny = c0 - trama(g + vec2(0., e), tipo);
    float luz = .5 + .62 * c0 + (nx * .9 + ny * 1.1) * .55; vec3 c = m.rgb / max(m.a, .02) * luz + .05 * c0; if (uv.y > corte.y) c = le(lupa / tela + d * .45 / tela).rgb;
    float dentro = smoothstep(raio + 1., raio - 1., r), alfa = uv.y > corte.y ? le(lupa / tela + d * .45 / tela).a : smoothstep(.25, .75, m.a); vec3 fundo = vec3(.1, .11, .125); c = mix(fundo, c, alfa); c *= 1. - .35 * pow(k, 6.); c = mix(c, vec3(.88, .91, .95), smoothstep(raio - 3.5, raio - 1.5, r));
    o = mix(o, vec4(c, 1.), dentro); }
  gl_FragColor = o; }`;

export function criaTear(tela, aoOlhar) {
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const lp = gl.getAttribLocation(pg, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const u of ['tela', 'p', 't', 'raio', 'lupa', 'corte']) U[u] = gl.getUniformLocation(pg, u);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  const mesa = document.createElement('canvas'), x = mesa.getContext('2d'); let L = 0, A = 0, K = 1, pecas = null, t = 0, ant = 0, visivel = false, roda = false, junta = -1, raio = 0, mao = 0, olhando = -1; const lu = { x: 0, y: 0, ax: 0, ay: 0 };
  const suave = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  function compoe(s) { // s = 1 peças afastadas, 0 juntas
    x.clearRect(0, 0, mesa.width, mesa.height); if (!pecas) return; const W = mesa.width, H = mesa.height, util = .88;
    pecas.map((p, i) => [p, i]).sort((a, b) => b[1] - a[1]).forEach(([p, i]) => { const alt = p.h * util * H, larg = alt * p.im.naturalWidth / p.im.naturalHeight, y = (p.y * util + .02 + i * .045 * s) * H; x.drawImage(p.im, W / 2 - larg / 2 + [-.03, .03, -.02][i] * W * s, y, larg, alt); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mesa);
  }
  function mede() { const r = tela.getBoundingClientRect(); if (!r.width || (L === r.width && A === r.height)) return; L = r.width; A = r.height; K = Math.min(devicePixelRatio || 1, 1.75); tela.width = mesa.width = Math.round(L * K); tela.height = mesa.height = Math.round(A * K); gl.viewport(0, 0, tela.width, tela.height); junta = -1; }
  const FAZ = 4.6, JUNTA = 1;
  function desenha() {
    const s = 1 - suave((t - FAZ) / JUNTA); if (s !== junta) { junta = s; compoe(s); } const pronto = t > FAZ + JUNTA + .3;
    if (pronto && !mao) { const v = t * .5; lu.ax = L * .5 + Math.min(L * .06, A * .045) * Math.sin(v * 1.3); lu.ay = A * (.36 - .22 * Math.cos(v * .7)); }
    if (raio < 1) { lu.x = lu.ax; lu.y = lu.ay; }
    const m = mao ? .25 : .05; lu.x += (lu.ax - lu.x) * m; lu.y += (lu.ay - lu.y) * m; raio += ((pronto ? Math.min(L, A) * .17 : 0) - raio) * .1;
    const c1 = pecas ? pecas[1].y * .88 + .05 : .4, c2 = pecas ? pecas[2].y * .88 + .02 : .9, y = lu.y / A, qual = pronto ? (y < c1 ? 0 : y < c2 ? 1 : 2) : -1; if (qual !== olhando) { olhando = qual; aoOlhar(qual); }
    gl.uniform2f(U.tela, L, A); gl.uniform1f(U.p, Math.min(1, t / FAZ)); gl.uniform1f(U.t, t); gl.uniform1f(U.raio, raio); gl.uniform2f(U.lupa, lu.x, lu.y); gl.uniform2f(U.corte, c1, c2); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function quadro(n) { if (!visivel || document.hidden || !pecas) { roda = false; return; } t += Math.min((n - ant) / 1000, .1); ant = n; desenha(); requestAnimationFrame(quadro); }
  const liga = () => { if (!roda && visivel && pecas && !document.hidden) { roda = true; ant = performance.now(); requestAnimationFrame(quadro); } };
  new IntersectionObserver((v) => { visivel = v[v.length - 1].isIntersecting; liga(); }, { threshold: .25 }).observe(tela); document.addEventListener('visibilitychange', liga);
  const segue = (e) => { const r = tela.getBoundingClientRect(); lu.ax = e.clientX - r.left; lu.ay = e.clientY - r.top; mao = 1; };
  tela.addEventListener('pointermove', segue); tela.addEventListener('pointerdown', segue); for (const e of ['pointerleave', 'pointerup', 'pointercancel']) tela.addEventListener(e, (v) => { if (e !== 'pointerup' || v.pointerType !== 'mouse') mao = 0; });
  mede(); new ResizeObserver(mede).observe(tela);
  return { ate(s) { t = s; for (let i = 0; i < 60; i++) desenha(); }, async veste(lista) { const c = await Promise.all(lista.map(async (p) => { const im = new Image(); im.src = p.src; await im.decode(); return { ...p, im }; })); pecas = c; t = 0; raio = 0; junta = -1; lu.x = L / 2; lu.y = A * .15; if (L) desenha(); liga(); } };
}
