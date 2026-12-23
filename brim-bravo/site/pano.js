// O pano da abertura: uma malha de pontos ligados por fios, com peso e vento.
import { TECIDOS } from './dados.js';

const VS = `attribute vec3 p; attribute vec3 n; attribute vec2 t; uniform vec2 tela; varying vec3 vn; varying vec2 vt;
void main(){ float k = 1. + p.z * .00045; vec2 c = tela * vec2(.5, .3); vec2 q = (p.xy - c) * k + c;
gl_Position = vec4(q.x / tela.x * 2. - 1., 1. - q.y / tela.y * 2., -p.z * .001, 1.); vn = n; vt = t; }`;
const FS = `precision mediump float; varying vec3 vn; varying vec2 vt; uniform sampler2D tex;
void main(){ vec3 n = normalize(vn); if (n.z < 0.) n = -n; vec3 c = texture2D(tex, vt).rgb;
float d = max(dot(n, normalize(vec3(-.45, -.5, .74))), 0.); float r = pow(max(dot(n, normalize(vec3(-.25, -.3, .92))), 0.), 18.);
float s = .30 + .86 * d + .10 * r; gl_FragColor = vec4(c * s + r * .025, 1.); }`;

function desenhaTecido(tec, larg, alt, dpr) {
  const c = document.createElement('canvas');
  const E = Math.min(dpr, 2048 / larg); c.width = Math.round(larg * E); c.height = Math.round(alt * E);
  const x = c.getContext('2d'); x.scale(E, E);
  x.fillStyle = tec.cor; x.fillRect(0, 0, larg, alt);
  if (tec.padrao === 'xadrez') {
    const P = 132;
    for (let i = 0; i < larg; i += P) { x.fillStyle = 'rgba(22,28,52,.62)'; x.fillRect(i, 0, P * .42, alt); }
    for (let j = 0; j < alt; j += P) { x.fillStyle = 'rgba(22,28,52,.55)'; x.fillRect(0, j, larg, P * .42); }
    x.fillStyle = 'rgba(226,176,74,.75)';
    for (let i = P * .71; i < larg; i += P) x.fillRect(i, 0, 3, alt);
    for (let j = P * .71; j < alt; j += P) x.fillRect(0, j, larg, 3);
  }
  if (tec.padrao === 'risca') { x.fillStyle = 'rgba(214,220,230,.5)'; for (let i = 14; i < larg; i += 30) x.fillRect(i, 0, 1.6, alt); }
  // trama: um quadradinho de fios repetido
  const q = document.createElement('canvas'); q.width = q.height = 128; const y = q.getContext('2d'); const im = y.createImageData(128, 128);
  const col = Array.from({ length: 128 }, () => Math.random() * 16 - 8);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
    const w = ((i + j) % 4 < 2 ? 1 : -1) * tec.trama * 26 + col[i] * tec.trama * 1.6 + (Math.random() - .5) * 12, k = (j * 128 + i) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = w > 0 ? 255 : 0; im.data[k + 3] = Math.abs(w) * 1.5;
  }
  y.putImageData(im, 0, 0); x.save(); x.scale(.75, .75); x.fillStyle = x.createPattern(q, 'repeat'); x.fillRect(0, 0, larg / .75, alt / .75); x.restore();
  // nome costurado
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const estreito = larg < 700, linhas = estreito ? ['BRIM', 'BRAVO'] : ['BRIM BRAVO'];
  let tam = 100; const fonte = (t) => { x.font = `900 ${t}px Anybody`; if ('fontStretch' in x) x.fontStretch = 'ultra-expanded'; };
  fonte(tam); const maior = Math.max(...linhas.map((l) => x.measureText(l).width)); tam = Math.min(tam * larg * (estreito ? .8 : .84) / maior, alt * (estreito ? .3 : .52)); fonte(tam);
  const base = alt * (estreito ? .42 : .4) - (linhas.length - 1) * tam * .46 + tam * .33;
  linhas.forEach((l, i) => {
    const Y = base + i * tam * .92;
    x.fillStyle = 'rgba(0,0,0,.28)'; x.fillText(l, larg / 2 + 2, Y + 4);
    // a linha vai por baixo do preenchimento, senão aparece o contorno interno das letras
    x.save(); x.lineWidth = Math.max(5, tam * .05); x.strokeStyle = tec.linha; x.setLineDash([tam * .06, tam * .035]); x.strokeText(l, larg / 2, Y); x.restore();
    x.fillStyle = tec.letra; x.fillText(l, larg / 2, Y);
  });
  x.strokeStyle = tec.linha; x.lineWidth = 2; x.setLineDash([9, 5]);
  for (const d of [22, 31]) { x.beginPath(); x.moveTo(0, alt - d); x.lineTo(larg, alt - d); x.stroke(); }
  return c;
}

export function criaPano(tela, inicial) {
  const gl = tela.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
  gl.enable(gl.DEPTH_TEST);
  const loc = { p: gl.getAttribLocation(pg, 'p'), n: gl.getAttribLocation(pg, 'n'), t: gl.getAttribLocation(pg, 't'), tela: gl.getUniformLocation(pg, 'tela') };
  const B = { p: gl.createBuffer(), n: gl.createBuffer(), t: gl.createBuffer(), i: gl.createBuffer() }, tex = gl.createTexture();
  let L, A, C, R, alt, X, V, N, idx, lig, tec = inicial, solto = false, tempo = 0, visivel = true, rodando = false, ant = 0, ac = 0;
  const dedo = { x: 0, y: 0, vx: 0, vy: 0, on: 0 };

  function textura() {
    const img = desenhaTecido(TECIDOS[tec], L * 1.06, alt, Math.min(devicePixelRatio || 1, 2));
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  }
  const pinoX = (c) => -L * .03 + c / (C - 1) * L * 1.06, pinoZ = (c) => Math.sin(c / (C - 1) * Math.PI * (L < 700 ? 7 : 13)) * 13;
  function enrola() { // pano recolhido no trilho, pronto para cair
    solto = false; const dy = alt / (R - 1);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const k = (r * C + c) * 3; X[k] = pinoX(c); X[k + 1] = 2 + r * dy * .07; X[k + 2] = pinoZ(c) + (r % 2 ? 9 : -9) * Math.min(1, r / 3) + r * .4;
      V[k] = X[k]; V[k + 1] = X[k + 1]; V[k + 2] = X[k + 2];
    }
  }
  function mede() {
    const r = tela.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return; const novo = Math.round(r.width) !== L || Math.round(r.height) !== A; if (!novo) return;
    const primeira = !L; L = Math.round(r.width); A = Math.round(r.height); alt = A * .9; tela.width = L * dpr; tela.height = A * dpr; gl.viewport(0, 0, tela.width, tela.height);
    C = L < 700 ? 34 : 62; R = L < 700 ? 34 : 30; X = new Float32Array(C * R * 3); V = new Float32Array(C * R * 3); N = new Float32Array(C * R * 3);
    const uv = new Float32Array(C * R * 2), I = []; lig = [];
    const dx = L * 1.06 / (C - 1) * 1.035, dy = alt / (R - 1);
    for (let j = 0; j < R; j++) for (let c = 0; c < C; c++) {
      const a = j * C + c; uv[a * 2] = c / (C - 1); uv[a * 2 + 1] = j / (R - 1);
      if (c < C - 1 && j < R - 1) I.push(a, a + 1, a + C, a + 1, a + C + 1, a + C);
      if (c < C - 1) lig.push(a, a + 1, dx); if (j < R - 1) lig.push(a, a + C, dy);
      if (c < C - 1 && j < R - 1) { const D = Math.hypot(dx, dy); if ((c + j) % 2) lig.push(a, a + C + 1, D); else lig.push(a + 1, a + C, D); }
    }
    lig = new Float32Array(lig); idx = I.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, B.t); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc.t); gl.vertexAttribPointer(loc.t, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    gl.uniform2f(loc.tela, L, A); textura(); enrola();
    if (!primeira) for (let i = 0; i < 260; i++) passo();
  }
  function passo() {
    tempo += 1 / 60; const g = .62, n = C * R;
    for (let i = 0; i < n; i++) {
      const k = i * 3, preso = i < C && !solto; if (preso) { X[k] = pinoX(i); X[k + 1] = 2; X[k + 2] = pinoZ(i); V[k] = X[k]; V[k + 1] = X[k + 1]; V[k + 2] = X[k + 2]; continue; }
      const x = X[k], y = X[k + 1], z = X[k + 2], d = .978;
      let ax = 0, ay = g, az = (Math.sin(tempo * .9 + x * .006 + y * .003) + Math.sin(tempo * 1.7 - x * .011)) * .045 - z * .0008;
      if (dedo.on > .01) { const ex = x - dedo.x, ey = y - dedo.y, q = Math.exp(-(ex * ex + ey * ey) / 9000) * dedo.on; az -= q * 4.2; ax += dedo.vx * q * .11; ay += dedo.vy * q * .07; }
      X[k] = x + (x - V[k]) * d + ax; X[k + 1] = y + (y - V[k + 1]) * d + ay; X[k + 2] = z + (z - V[k + 2]) * d + az; V[k] = x; V[k + 1] = y; V[k + 2] = z;
    }
    for (let v = 0; v < 7; v++) for (let i = 0; i < lig.length; i += 3) {
      const a = lig[i] * 3, b = lig[i + 1] * 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], D = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const f = (D - lig[i + 2]) / D, pa = lig[i] < C && !solto, pb = lig[i + 1] < C && !solto; if (pa && pb) continue;
      const wa = pa ? 0 : pb ? 1 : .5, wb = pb ? 0 : pa ? 1 : .5;
      X[a] += dx * f * wa; X[a + 1] += dy * f * wa; X[a + 2] += dz * f * wa; X[b] -= dx * f * wb; X[b + 1] -= dy * f * wb; X[b + 2] -= dz * f * wb;
    }
    dedo.on *= .93; dedo.vx *= .85; dedo.vy *= .85;
  }
  function desenha() {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const a = (r * C + Math.max(0, c - 1)) * 3, b = (r * C + Math.min(C - 1, c + 1)) * 3, d = (Math.max(0, r - 1) * C + c) * 3, e = (Math.min(R - 1, r + 1) * C + c) * 3, k = (r * C + c) * 3;
      const ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[e] - X[d], vy = X[e + 1] - X[d + 1], vz = X[e + 2] - X[d + 2];
      N[k] = uy * vz - uz * vy; N[k + 1] = uz * vx - ux * vz; N[k + 2] = ux * vy - uy * vx;
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [b, d, l] of [[B.p, X, loc.p], [B.n, N, loc.n]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); }
    gl.drawElements(gl.TRIANGLES, idx, gl.UNSIGNED_SHORT, 0);
  }
  function quadro(t) {
    if (!visivel || document.hidden) { rodando = false; return; }
    ac = Math.min(ac + (t - ant) / 1000, .15); ant = t; while (ac >= 1 / 60) { passo(); ac -= 1 / 60; }
    desenha(); requestAnimationFrame(quadro);
  }
  const liga = () => { if (!rodando && visivel && !document.hidden) { rodando = true; ant = performance.now(); requestAnimationFrame(quadro); } };
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; liga(); }).observe(tela);
  document.addEventListener('visibilitychange', liga);
  tela.addEventListener('pointermove', (e) => { const r = tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; dedo.vx = Math.max(-40, Math.min(40, x - dedo.x)); dedo.vy = Math.max(-40, Math.min(40, y - dedo.y)); dedo.x = x; dedo.y = y; dedo.on = 1; });
  tela.addEventListener('pointerdown', (e) => { const r = tela.getBoundingClientRect(); dedo.x = e.clientX - r.left; dedo.y = e.clientY - r.top; dedo.on = 2.4; });
  mede(); new ResizeObserver(mede).observe(tela); liga();
  let espera;
  return {
    troca(novo) { if (novo === tec) return; tec = novo; solto = true; clearTimeout(espera); espera = setTimeout(() => { textura(); enrola(); }, 620); },
    empurra(x, y, vx, vy) { dedo.x = x; dedo.y = y; dedo.vx = Math.max(-40, Math.min(40, vx)); dedo.vy = Math.max(-40, Math.min(40, vy)); dedo.on = 1.1; },
    avanca(n) { for (let i = 0; i < n; i++) passo(); desenha(); },
  };
}
