// Banner da abertura: tecido líquido em WebGL com o nome liso por cima. Reage ao ponteiro.
const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
// O tecido é todo desfocado: calcula pequeno (textura de ~420 px) e só amplia. O nome é desenhado por cima em tamanho real.
const PANO = `precision highp float; varying vec2 uv; uniform float r, t; uniform vec3 dedo;
float h(vec2 p){ // dobras longas do tecido, com o ponto do dedo afundando
  vec2 q = p; float s = 0., a = 1.; q += .55 * vec2(sin(q.y * 1.3 + t * .16), cos(q.x * 1.1 - t * .13));
  for (int i = 0; i < 4; i++) { s += a * sin(q.x * 1.5 + q.y * .9 + t * .2 + s * .9); q = mat2(.8, -.62, .62, .8) * q * 1.62; a *= .48; }
  vec2 d = p - dedo.xy; return s + dedo.z * 1.5 * exp(-dot(d, d) * 3.2); }
void main(){
  vec2 p = (uv - .5) * vec2(r, 1.) * 2.1; float e = .012, c = h(p);
  vec3 n = normalize(vec3(c - h(p + vec2(e, 0.)), c - h(p + vec2(0., e)), e * 3.4));
  vec3 l1 = normalize(vec3(-.5 + .5 * sin(t * .17), .75, .55)), l2 = normalize(vec3(.8, -.35, .4));
  float d1 = max(dot(n, l1), 0.), d2 = max(dot(n, l2), 0.), b = pow(max(dot(reflect(-l1, n), vec3(0., 0., 1.)), 0.), 14.), f = pow(1. - n.z, 2.2);
  vec3 iri = .5 + .5 * cos(6.283 * (vec3(.0, .12, .26) + c * .16 + n.x * .35 + .56));
  gl_FragColor = vec4(vec3(.035, .04, .048) + vec3(.23, .25, .28) * d1 * d1 + vec3(.05, .07, .12) * d2 + b * vec3(.62, .66, .7) + f * iri * vec3(.2, .24, .34), 1.); }`;
const FS = `precision highp float; varying vec2 uv; uniform float abre; uniform sampler2D nome, pano;
void main(){
  vec3 cor = texture2D(pano, uv).rgb;
  cor += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) * .022;
  vec2 q = (uv - .5) * vec2(1., 2.6); cor *= 1. - .5 * exp(-dot(q, q) * 3.); // escurece atrás do nome para ele ler limpo
  vec4 m = texture2D(nome, uv) * smoothstep(.1, 1., abre); cor = cor * (1. - m.a) + m.rgb;
  gl_FragColor = vec4(cor, 1.); }`;

export function criaBanner(tela, texto, enfeite) {
  const gl = tela.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const programa = (fs, nomes) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; for (const n of nomes) u[n] = gl.getUniformLocation(p, n); return { p, u }; };
  const pano = programa(PANO, ['r', 't', 'dedo']), fim = programa(FS, ['abre', 'nome', 'pano']);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const textura = (i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return x; };
  textura(0); const alvos = [1].map((i) => ({ i, x: textura(i), f: gl.createFramebuffer() })); let pl = 0, pa = 0;
  gl.useProgram(fim.p); gl.uniform1i(fim.u.nome, 0); gl.uniform1i(fim.u.pano, 1);
  let L = 0, A = 0, esc = 1, visivel = true, roda = false, t = 0, ant = 0, custo = 0, quadros = 0; const d = { x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0 };
  function mede() {
    const r = tela.getBoundingClientRect(); if (!r.width || (L === Math.round(r.width) && A === Math.round(r.height))) return; L = Math.round(r.width); A = Math.round(r.height); ajusta();
    const c = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, 2048 / L, 2); c.width = L * k; c.height = A * k; const x = c.getContext('2d'); x.scale(k, k); x.fillStyle = '#fff';
    // sigla grande e o complemento embaixo, os dois com a mesma largura; tudo medido pela tinta das letras
    const larg = Math.min(L * (L < 720 ? .76 : .5), A * .92), linha = (s, f) => { x.font = `${f}px Michroma`; const m = x.measureText(s); return { s, f, e: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent }; };
    x.textAlign = 'left'; x.strokeStyle = '#fff'; x.lineJoin = 'miter';
    const [g, p] = texto.map((s) => linha(s, 100 * larg / linha(s, 100).w)), vao = g.h * .24, x0 = (L - larg) / 2, y0 = (A - g.h - vao - p.h) / 2 + g.h * .12;
    for (const [l, y] of [[g, y0 + g.h], [p, y0 + g.h + vao + p.h]]) { x.font = `${l.f}px Michroma`; x.lineWidth = l.f * .045; x.fillText(l.s, x0 + l.e, y); x.strokeText(l.s, x0 + l.e, y); } // contorno engrossa a letra, que só existe fina
    if (enfeite) { const w = g.h * .92; x.translate(x0 + g.h * .3, y0 + g.h * .02); x.rotate(-.2); x.drawImage(enfeite, -w * .52, -w * .74, w, w / 1.2); }
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const v = 420 / Math.max(L, A); pl = Math.round(L * v); pa = Math.round(A * v);
    for (const o of alvos) { gl.activeTexture(gl.TEXTURE0 + o.i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pl, pa, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.x, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function ajusta() { const k = Math.min(devicePixelRatio || 1, 1.5) * esc; tela.width = L * k; tela.height = A * k; }
  function desenha(dt = .016) {
    const s = 1 - Math.exp(-dt * 5); d.x += (d.ax - d.x) * s; d.y += (d.ay - d.y) * s; d.z += (d.az - d.z) * s * .8;
    gl.useProgram(pano.p); gl.viewport(0, 0, pl, pa); gl.uniform1f(pano.u.r, L / A); gl.uniform1f(pano.u.t, t + 3); gl.uniform3f(pano.u.dedo, d.x, d.y, d.z);
    for (const o of alvos) { gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(fim.p); gl.viewport(0, 0, tela.width, tela.height); gl.uniform1f(fim.u.abre, Math.min(1, t / 1.8)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function quadro(n) {
    if (!visivel || document.hidden) { roda = false; return; }
    const dt = Math.max(0, (n - ant) / 1000); ant = n; t += Math.min(dt, .05);
    if (t > 3) { custo += dt; if (++quadros === 60) { if (custo / 60 > .03 && esc > .5) { esc *= .75; ajusta(); } custo = quadros = 0; } } // só aparelho muito lento, e depois da abertura, desenha menor
    desenha(Math.min(dt, .05)); requestAnimationFrame(quadro);
  }
  const liga = () => { if (!roda && visivel && !document.hidden) { roda = true; ant = performance.now(); requestAnimationFrame(quadro); } };
  new IntersectionObserver((v) => { visivel = v[v.length - 1].isIntersecting; liga(); }).observe(tela); document.addEventListener('visibilitychange', liga);
  tela.parentElement.addEventListener('pointermove', (e) => { const r = tela.getBoundingClientRect(); d.ax = ((e.clientX - r.left) / r.width - .5) * r.width / r.height * 2.1; d.ay = (.5 - (e.clientY - r.top) / r.height) * 2.1; d.az = 1; });
  tela.parentElement.addEventListener('pointerleave', () => { d.az = 0; });
  mede(); new ResizeObserver(mede).observe(tela); liga(); return { ate(s) { t = s; desenha(); } };
}
