// Banner da abertura: tecido líquido em WebGL com o nome refletido nele. Reage ao ponteiro.
const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const FS = `precision highp float; varying vec2 uv; uniform vec2 tela; uniform float t, abre; uniform vec3 dedo; uniform sampler2D nome;
float h(vec2 p){ // dobras longas do tecido, com o ponto do dedo afundando
  vec2 q = p; float s = 0., a = 1.; q += .55 * vec2(sin(q.y * 1.3 + t * .16), cos(q.x * 1.1 - t * .13));
  for (int i = 0; i < 4; i++) { s += a * sin(q.x * 1.5 + q.y * .9 + t * .2 + s * .9); q = mat2(.8, -.62, .62, .8) * q * 1.62; a *= .48; }
  vec2 d = p - dedo.xy; return s + dedo.z * 1.5 * exp(-dot(d, d) * 3.2); }
void main(){
  float r = tela.x / tela.y; vec2 p = (uv - .5) * vec2(r, 1.) * 2.1; float e = .012, c = h(p);
  vec3 n = normalize(vec3(c - h(p + vec2(e, 0.)), c - h(p + vec2(0., e)), e * 3.4));
  vec3 l1 = normalize(vec3(-.5 + .5 * sin(t * .17), .75, .55)), l2 = normalize(vec3(.8, -.35, .4));
  float d1 = max(dot(n, l1), 0.), d2 = max(dot(n, l2), 0.), b = pow(max(dot(reflect(-l1, n), vec3(0., 0., 1.)), 0.), 14.), f = pow(1. - n.z, 2.2);
  vec3 iri = .5 + .5 * cos(6.283 * (vec3(.0, .12, .26) + c * .16 + n.x * .35 + .56));
  vec3 cor = vec3(.035, .04, .048) + vec3(.23, .25, .28) * d1 * d1 + vec3(.05, .07, .12) * d2 + b * vec3(.62, .66, .7) + f * iri * vec3(.2, .24, .34);
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5); cor += (g - .5) * .022;
  vec2 q = uv + n.xy * .013; float m = texture2D(nome, q).a, ro = texture2D(nome, q + n.xy * .006).a, az = texture2D(nome, q - n.xy * .006).a;
  float corte = smoothstep(uv.x - .12, uv.x + .02, abre * 1.2);
  vec3 metal = vec3(.8, .82, .85) + .3 * (d1 - .4) + b * .3 + (iri - .5) * .12;
  cor = mix(cor, metal * vec3(ro / max(m, .001), 1., az / max(m, .001)), m * corte * .97);
  cor += exp(-pow((uv.x - abre * 1.2) * 16., 2.)) * vec3(.3, .36, .46) * step(abre, .99);
  gl_FragColor = vec4(cor, 1.); }`;

export function criaBanner(tela, texto) {
  const gl = tela.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pg, 0, 'p');
  const lp = gl.getAttribLocation(pg, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const u of ['tela', 't', 'abre', 'dedo', 'nome']) U[u] = gl.getUniformLocation(pg, u);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  let L = 0, A = 0, esc = 1, visivel = true, roda = false, t = 0, ant = 0, custo = 0, quadros = 0; const d = { x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0 };
  function mede() {
    const r = tela.getBoundingClientRect(); if (!r.width || (L === Math.round(r.width) && A === Math.round(r.height))) return; L = Math.round(r.width); A = Math.round(r.height); ajusta();
    const c = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, 2048 / L, 2); c.width = L * k; c.height = A * k; const x = c.getContext('2d'); x.scale(k, k); x.fillStyle = '#fff'; x.textAlign = 'center';
    const em = L < 720, linhas = em ? texto.split(' ') : [texto]; x.font = '100px Michroma'; const maior = Math.max(...linhas.map((l) => x.measureText(l).width)), tam = 100 * L * (em ? .86 : .9) / maior; x.font = `${tam}px Michroma`;
    // centro pela tinta das letras, não pela caixa da fonte
    const m = linhas.map((l) => x.measureText(l)), alto = m[0].actualBoundingBoxAscent, passo = tam * 1.12, topo = (A - alto - passo * (linhas.length - 1)) / 2;
    linhas.forEach((l, i) => x.fillText(l, L / 2 + (m[i].actualBoundingBoxLeft - m[i].actualBoundingBoxRight) / 2, topo + alto + i * passo));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  }
  function ajusta() { const k = Math.min(devicePixelRatio || 1, 1.5) * esc; tela.width = L * k; tela.height = A * k; gl.viewport(0, 0, tela.width, tela.height); }
  function desenha() { d.x += (d.ax - d.x) * .08; d.y += (d.ay - d.y) * .08; d.z += (d.az - d.z) * .06; gl.uniform2f(U.tela, L, A); gl.uniform1f(U.t, t + 3); gl.uniform1f(U.abre, Math.min(1, t / 1.8)); gl.uniform3f(U.dedo, d.x, d.y, d.z); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function quadro(n) {
    if (!visivel || document.hidden) { roda = false; return; }
    const dt = (n - ant) / 1000; ant = n; t += Math.min(dt, .1); custo += dt; if (++quadros === 24) { if (custo / 24 > .03 && esc > .4) { esc *= .7; ajusta(); } custo = quadros = 0; } // aparelho lento: desenha menor
    desenha(); requestAnimationFrame(quadro);
  }
  const liga = () => { if (!roda && visivel && !document.hidden) { roda = true; ant = performance.now(); requestAnimationFrame(quadro); } };
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; liga(); }).observe(tela); document.addEventListener('visibilitychange', liga);
  tela.parentElement.addEventListener('pointermove', (e) => { const r = tela.getBoundingClientRect(); d.ax = ((e.clientX - r.left) / r.width - .5) * r.width / r.height * 2.1; d.ay = (.5 - (e.clientY - r.top) / r.height) * 2.1; d.az = 1; });
  tela.parentElement.addEventListener('pointerleave', () => { d.az = 0; });
  mede(); new ResizeObserver(mede).observe(tela); liga(); return { ate(s) { t = s; desenha(); } };
}
