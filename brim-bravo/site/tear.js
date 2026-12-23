// O conjunto se fazendo: os fios descem, a trama fecha linha por linha e as peças se juntam. Uma lupa mostra a trama de perto.
const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
const FS = `precision highp float; varying vec2 uv; uniform vec2 tela; uniform float p, t, raio; uniform vec2 lupa; uniform vec2 corte; uniform sampler2D foto, pano0, pano1, pano2; uniform vec3 brilho;
float ruido(vec2 v){ return fract(sin(dot(v, vec2(41.3, 289.1))) * 45758.5); }
float fio(float x){ x = fract(x) - .5; return sqrt(max(0., 1. - x * x * 4.4)); }
float sarja(vec2 q){ vec2 c = floor(q); float cima = step(mod(c.x + c.y, 4.), 1.5); float u = fio(q.x) * (.72 + .28 * cos((fract(q.y) - .5) * 3.1)), w = fio(q.y) * (.72 + .28 * cos((fract(q.x) - .5) * 3.1));
  return mix(w * .86, u, cima) + (ruido(floor(vec2(q.x * 7. , q.y * (cima > .5 ? 1.6 : 7.)))) - .5) * .14; }
vec4 le(vec2 v){ return texture2D(foto, v); }
void main(){
  vec2 px = uv * tela; vec4 f = le(uv);
  float frente = p * 1.28 - .1, perto = uv.y - frente; // > 0: ainda é só fio
  vec2 q = px / 5.; float h = sarja(q); vec3 cor = f.rgb; float a = f.a;
  float faixa = smoothstep(-.17, .0, perto); cor = mix(f.rgb, f.rgb * (.35 + 1.05 * h) + .1 * h, faixa); a *= mix(1., smoothstep(.12, .5, h), faixa);
  if (perto > 0.) { float x = px.x + sin(px.y * .02 + t * 2. + floor(px.x / 5.)) * 1.2 * smoothstep(0., .3, perto); float v = smoothstep(.45, .95, fio(x / 5.)) * step(.35, ruido(vec2(floor(x / 5.), 3.))); a = f.a * v * exp(-perto * 3.4) * .85; cor = mix(vec3(.75, .8, .88), f.rgb + .18, .45); }
  cor += exp(-pow(perto * 90., 2.)) * vec3(.55, .7, 1.) * step(p, .995) * f.a; vec4 o = vec4(cor * a, a);
  vec2 d = px - lupa; float r = length(d);
  if (raio > 1. && r < raio + 2.) {
    float k = r / raio; vec2 z = (lupa + d * (.05 + .03 * k * k)) / tela; vec4 m = vec4(0.); for (int i = 0; i < 9; i++) { float w = float(i); vec4 a = le(z + vec2(mod(w, 3.) - 1., floor(w / 3.) - 1.) * 4. / tela); m += vec4(a.rgb * a.a, a.a); } vec3 base = m.rgb / max(m.a, .01); m.a /= 9.;
    vec2 g = (d * (1. - .2 * k * k) + lupa * 3.) / (90. + raio * .95); vec3 a; float bri; // amostra do tecido da peça que está embaixo da lupa
    if (z.y < corte.x) { a = texture2D(pano0, g).rgb; bri = brilho.x; } else if (z.y < corte.y) { a = texture2D(pano1, g).rgb; bri = brilho.y; } else { a = texture2D(pano2, g).rgb; bri = brilho.z; }
    float claro = dot(base, vec3(.33)); vec3 n = vec3((a.xy * 2. - 1.) * mix(1., .62, claro), 0.); n.xy += .4 * d / raio * k * k; n.z = sqrt(max(.05, 1. - dot(n.xy, n.xy))); n = normalize(n);
    vec3 luz = normalize(vec3(-.5 + .3 * sin(t * .8), -.6, .72)), meio = normalize(luz + vec3(0., 0., 1.));
    float branco = smoothstep(.49, .55, a.b), som = mix(min(a.b / .44, 1.), clamp((a.b - .6) / .4, 0., 1.), branco), dif = max(dot(n, luz) * .8 + .2, 0.), esp = pow(max(dot(n, meio), 0.), mix(10., 46., bri));
    som = mix(som, 1., .5 * claro); base = base * .93 + .055; vec3 c = mix(base, vec3(.8, .83, .87), branco) * som * (.36 + mix(.95, .94, claro) * dif) + esp * som * mix(.05, .34, bri) * mix(1., .4, claro);
    float dentro = smoothstep(raio + 1., raio - 1., r), alfa = smoothstep(.3, .7, m.a); c = mix(vec3(.1, .11, .125), c, alfa); c *= 1. - .45 * pow(k, 7.); c += .1 * smoothstep(.75, 1., k) * max(0., -d.y / raio); c = mix(c, vec3(.93, .95, .98), smoothstep(raio - 3., raio - 1.5, r));
    o = mix(o, vec4(c, 1.), dentro); }
  gl_FragColor = o; }`;

export function criaTear(tela, aoOlhar) {
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const lp = gl.getAttribLocation(pg, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const u of ['tela', 'p', 't', 'raio', 'lupa', 'corte', 'brilho', 'foto', 'pano0', 'pano1', 'pano2']) U[u] = gl.getUniformLocation(pg, u);
  const textura = (i, borda, menor) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_WRAP_S, borda], [gl.TEXTURE_WRAP_T, borda], [gl.TEXTURE_MIN_FILTER, menor], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
  textura(0, gl.CLAMP_TO_EDGE, gl.LINEAR); for (const i of [1, 2, 3]) textura(i, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); ['foto', 'pano0', 'pano1', 'pano2'].forEach((n, i) => gl.uniform1i(U[n], i));
  const mesa = document.createElement('canvas'), x = mesa.getContext('2d'); let L = 0, A = 0, K = 1, pecas = null, t = 0, ant = 0, visivel = false, roda = false, junta = -1, raio = 0, mao = 0, olhando = -1, fixa = -1, brilho = [0, 0, 0]; const lu = { x: 0, y: 0, ax: 0, ay: 0 };
  let pedido = 0; const suave = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  function compoe(s) { // s = 1 peças afastadas, 0 juntas
    x.clearRect(0, 0, mesa.width, mesa.height); if (!pecas) return; const W = mesa.width, H = mesa.height, util = .88;
    pecas.map((p, i) => [p, i]).sort((a, b) => b[1] - a[1]).forEach(([p, i]) => { const alt = p.h * util * H, larg = alt * p.im.naturalWidth / p.im.naturalHeight, y = (p.y * util + .02 + i * .045 * s) * H; x.drawImage(p.im, W / 2 - larg / 2 + [-.03, .03, -.02][i] * W * s, y, larg, alt); });
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mesa);
  }
  function mede() { const r = tela.getBoundingClientRect(); if (!r.width || (L === r.width && A === r.height)) return; L = r.width; A = r.height; K = Math.min(devicePixelRatio || 1, 1.75); tela.width = mesa.width = Math.round(L * K); tela.height = mesa.height = Math.round(A * K); gl.viewport(0, 0, tela.width, tela.height); junta = -1; }
  const FAZ = 4.6, JUNTA = 1;
  function desenha() {
    const s = 1 - suave((t - FAZ) / JUNTA); if (s !== junta) { junta = s; compoe(s); } const pronto = t > FAZ + JUNTA + .3;
    if (pronto && !mao) { // passeia de peça em peça, ou fica na que a pessoa escolheu
      const v = t - FAZ - JUNTA, i = fixa >= 0 ? fixa : Math.floor(v / 4.5) % 3, q = pecas[i], alt = q.h * .88 * A, larg = alt * q.im.naturalWidth / q.im.naturalHeight, [fx, fy] = [[.13, .46], [.25, .42], [.24, .6]][i];
      lu.ax = L / 2 + fx * larg + Math.sin(t * .7) * larg * .03; lu.ay = (q.y * .88 + .02) * A + fy * alt + Math.cos(t * .5) * alt * .03; }
    const alvo = Math.min(L, A) * .19; if (!mao) lu.ay = Math.max(alvo + 3, Math.min(A - alvo - 3, lu.ay));
    if (raio < 1) { lu.x = lu.ax; lu.y = lu.ay; }
    const m = mao ? .25 : .05; lu.x += (lu.ax - lu.x) * m; lu.y += (lu.ay - lu.y) * m; raio += ((pronto ? alvo : 0) - raio) * .1;
    const c1 = pecas ? pecas[1].y * .88 + .05 : .4, c2 = pecas ? pecas[2].y * .88 + .02 : .9, y = lu.y / A, qual = pronto ? (y < c1 ? 0 : y < c2 ? 1 : 2) : -1; if (qual !== olhando) { olhando = qual; aoOlhar(qual); }
    gl.uniform2f(U.tela, L, A); gl.uniform1f(U.p, Math.min(1, t / FAZ)); gl.uniform1f(U.t, t); gl.uniform1f(U.raio, raio); gl.uniform2f(U.lupa, lu.x, lu.y); gl.uniform2f(U.corte, c1, c2); gl.uniform3f(U.brilho, ...brilho); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function quadro(n) { if (!visivel || document.hidden || !pecas) { roda = false; return; } t += Math.min((n - ant) / 1000, .1); ant = n; desenha(); requestAnimationFrame(quadro); }
  const liga = () => { if (!roda && visivel && pecas && !document.hidden) { roda = true; ant = performance.now(); requestAnimationFrame(quadro); } };
  new IntersectionObserver((v) => { visivel = v[v.length - 1].isIntersecting; liga(); }, { threshold: .25 }).observe(tela); document.addEventListener('visibilitychange', liga);
  const segue = (e) => { const r = tela.getBoundingClientRect(); lu.ax = e.clientX - r.left; lu.ay = e.clientY - r.top; mao = 1; };
  tela.addEventListener('pointermove', segue); tela.addEventListener('pointerdown', segue); for (const e of ['pointerleave', 'pointerup', 'pointercancel']) tela.addEventListener(e, (v) => { if (e !== 'pointerup' || v.pointerType !== 'mouse') mao = 0; });
  mede(); new ResizeObserver(mede).observe(tela);
  return { mira(i) { fixa = i; mao = 0; if (t < FAZ + JUNTA + .3) t = FAZ + JUNTA + .3; }, ate(s) { t = s; for (let i = 0; i < 60; i++) desenha(); }, async veste(lista) { const vez = ++pedido, c = await Promise.all(lista.map(async (p) => { const im = new Image(); im.src = p.src; const pano = new Image(); pano.src = `assets/tecidos/${p.pano}.webp`; await Promise.all([im.decode(), pano.decode()]); return { ...p, im, pano }; })); if (vez !== pedido) return; pecas = c; fixa = -1; brilho = c.map((p) => p.brilho);
    c.forEach((p, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, p.pano); gl.generateMipmap(gl.TEXTURE_2D); });
    t = 0; raio = 0; junta = -1; lu.x = L / 2; lu.y = A * .15; if (L) desenha(); liga(); } };
}
