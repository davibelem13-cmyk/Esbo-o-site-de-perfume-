// Banner da abertura: tecido líquido em WebGL com o nome refletido nele. Reage ao ponteiro.
const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
// O tecido é todo desfocado: calcula pequeno (textura de ~420 px) e só amplia. O nome é desenhado por cima em tamanho real.
const PANO = `precision highp float; varying vec2 uv; uniform float r, t, guarda; uniform vec3 dedo;
float h(vec2 p){ // dobras longas do tecido, com o ponto do dedo afundando
  vec2 q = p; float s = 0., a = 1.; q += .55 * vec2(sin(q.y * 1.3 + t * .16), cos(q.x * 1.1 - t * .13));
  for (int i = 0; i < 4; i++) { s += a * sin(q.x * 1.5 + q.y * .9 + t * .2 + s * .9); q = mat2(.8, -.62, .62, .8) * q * 1.62; a *= .48; }
  vec2 d = p - dedo.xy; return s + dedo.z * 1.5 * exp(-dot(d, d) * 3.2); }
void main(){
  vec2 p = (uv - .5) * vec2(r, 1.) * 2.1; float e = .012, c = h(p);
  vec3 n = normalize(vec3(c - h(p + vec2(e, 0.)), c - h(p + vec2(0., e)), e * 3.4));
  vec3 l1 = normalize(vec3(-.5 + .5 * sin(t * .17), .75, .55)), l2 = normalize(vec3(.8, -.35, .4));
  float d1 = max(dot(n, l1), 0.), d2 = max(dot(n, l2), 0.), b = pow(max(dot(reflect(-l1, n), vec3(0., 0., 1.)), 0.), 14.), f = pow(1. - n.z, 2.2);
  if (guarda > .5) { gl_FragColor = vec4(n.xy * .5 + .5, d1, b); return; } // relevo, usado para entortar o nome
  vec3 iri = .5 + .5 * cos(6.283 * (vec3(.0, .12, .26) + c * .16 + n.x * .35 + .56));
  gl_FragColor = vec4(vec3(.035, .04, .048) + vec3(.23, .25, .28) * d1 * d1 + vec3(.05, .07, .12) * d2 + b * vec3(.62, .66, .7) + f * iri * vec3(.2, .24, .34), 1.); }`;
const FS = `precision highp float; varying vec2 uv; uniform float abre; uniform sampler2D nome, pano, relevo;
void main(){
  vec3 cor = texture2D(pano, uv).rgb; vec4 g = texture2D(relevo, uv); vec2 n = g.xy * 2. - 1.;
  cor += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) * .022;
  vec2 q = uv + n * .013; float m = texture2D(nome, q).a, ro = texture2D(nome, q + n * .006).a, az = texture2D(nome, q - n * .006).a;
  float corte = smoothstep(uv.x - .12, uv.x + .02, abre * 1.2);
  vec3 metal = vec3(.8, .82, .85) + .3 * (g.z - .4) + g.w * .3;
  cor = mix(cor, metal * vec3(ro / max(m, .001), 1., az / max(m, .001)), m * corte * .97);
  cor += exp(-pow((uv.x - abre * 1.2) * 16., 2.)) * vec3(.3, .36, .46) * step(abre, .99);
  gl_FragColor = vec4(cor, 1.); }`;

export function criaBanner(tela, texto) {
  const gl = tela.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const programa = (fs, nomes) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; for (const n of nomes) u[n] = gl.getUniformLocation(p, n); return { p, u }; };
  const pano = programa(PANO, ['r', 't', 'guarda', 'dedo']), fim = programa(FS, ['abre', 'nome', 'pano', 'relevo']);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const textura = (i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return x; };
  textura(0); const alvos = [1, 2].map((i) => ({ i, x: textura(i), f: gl.createFramebuffer() })); let pl = 0, pa = 0;
  gl.useProgram(fim.p); gl.uniform1i(fim.u.nome, 0); gl.uniform1i(fim.u.pano, 1); gl.uniform1i(fim.u.relevo, 2);
  let L = 0, A = 0, esc = 1, visivel = true, roda = false, t = 0, ant = 0, custo = 0, quadros = 0; const d = { x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0 };
  function mede() {
    const r = tela.getBoundingClientRect(); if (!r.width || (L === Math.round(r.width) && A === Math.round(r.height))) return; L = Math.round(r.width); A = Math.round(r.height); ajusta();
    const c = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, 2048 / L, 2); c.width = L * k; c.height = A * k; const x = c.getContext('2d'); x.scale(k, k); x.fillStyle = '#fff'; x.textAlign = 'center';
    const em = L < 720, linhas = em ? texto.split(' ') : [texto]; x.font = '100px Michroma'; const maior = Math.max(...linhas.map((l) => x.measureText(l).width)), tam = 100 * L * (em ? .86 : .9) / maior; x.font = `${tam}px Michroma`;
    // centro pela tinta das letras, não pela caixa da fonte
    const m = linhas.map((l) => x.measureText(l)), alto = m[0].actualBoundingBoxAscent, passo = tam * 1.12, topo = (A - alto - passo * (linhas.length - 1)) / 2;
    linhas.forEach((l, i) => x.fillText(l, L / 2 + (m[i].actualBoundingBoxLeft - m[i].actualBoundingBoxRight) / 2, topo + alto + i * passo));
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const v = 420 / Math.max(L, A); pl = Math.round(L * v); pa = Math.round(A * v);
    for (const o of alvos) { gl.activeTexture(gl.TEXTURE0 + o.i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pl, pa, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.x, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function ajusta() { const k = Math.min(devicePixelRatio || 1, 1.5) * esc; tela.width = L * k; tela.height = A * k; }
  function desenha(dt = .016) {
    const s = 1 - Math.exp(-dt * 5); d.x += (d.ax - d.x) * s; d.y += (d.ay - d.y) * s; d.z += (d.az - d.z) * s * .8;
    gl.useProgram(pano.p); gl.viewport(0, 0, pl, pa); gl.uniform1f(pano.u.r, L / A); gl.uniform1f(pano.u.t, t + 3); gl.uniform3f(pano.u.dedo, d.x, d.y, d.z);
    for (const o of alvos) { gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.uniform1f(pano.u.guarda, o.i - 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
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
