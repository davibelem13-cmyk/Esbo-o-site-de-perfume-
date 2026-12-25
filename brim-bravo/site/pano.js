// Dá movimento de tecido às roupas do look. As <img> continuam na página (leitor de tela e reserva);
// aqui cada foto vira uma malha presa na gola ou no cós, solta na barra e nas mangas, parada até alguém puxar: estica no dedo, volta balançando e para. Também balança ao trocar de peça.
const NX = 16, NY = 22, N = (NX + 1) * (NY + 1), PASSO = 1 / 120, ORDEM = { pe: 0, baixo: 1, cima: 2 };
const VS = `#version 300 es
in vec2 uv; in vec3 d; in float luz; uniform vec4 lugar; uniform vec2 tela; uniform vec3 sombra; out vec2 t; out float l;
void main(){ t = uv; l = luz; vec2 c = uv; if (sombra.z > 0.) c = (uv - .5) * 1.3 + .5; vec2 p = lugar.xy + c * lugar.zw + d.xy * lugar.w + sombra.xy; gl_Position = vec4(p.x / tela.x * 2. - 1., 1. - p.y / tela.y * 2., 0., 1.); }`;
const FS = `#version 300 es
precision mediump float; in vec2 t; in float l; uniform sampler2D foto; uniform float some, eSombra; out vec4 o;
void main(){ vec4 c = texture(foto, t); o = eSombra > .5 ? vec4(.063, .067, .075, 1.) * c.a * .34 * some : vec4(min(c.rgb * l, c.aaa), c.a) * some; }`;

export function criaPano(corpo, area) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
  const prog = gl.createProgram();
  for (const [tipo, txt] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); gl.attachShader(prog, s); }
  ['uv', 'd', 'luz'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); const U = {}; for (const n of ['lugar', 'tela', 'sombra', 'some', 'eSombra']) U[n] = gl.getUniformLocation(prog, n);
  corpo.append(cv); corpo.classList.add('vivo');

  const uv = new Float32Array(N * 2), idx = [];
  for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) { uv[k * 2] = i / NX; uv[k * 2 + 1] = j / NY; if (i < NX && j < NY) idx.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const malha = new Float32Array(N * 4); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, malha.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 16, 12);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const guarda = new Map(); // últimas fotos na placa de vídeo
  const textura = (img, mip) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return x; };
  function pegaFoto(im) {
    let f = guarda.get(im.src); if (f) { guarda.delete(im.src); guarda.set(im.src, f); return f; }
    const c = document.createElement('canvas'), h = 44, w = Math.max(12, Math.round(h * im.naturalWidth / im.naturalHeight)); c.width = w; c.height = h; const g = c.getContext('2d'); // sombra: a foto bem pequena, que borra sozinha ao esticar
    g.imageSmoothingQuality = 'high'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) { g.globalAlpha = .35; g.drawImage(im, w * .115 + dx, h * .115 + dy, w * .77, h * .77); }
    f = { foto: textura(im, true), sombra: textura(c, false) }; guarda.set(im.src, f);
    if (guarda.size > 14) { const usadas = new Set(pecas.map((p) => p.f)); for (const [k, v] of guarda) if (!usadas.has(v) && v !== f) { gl.deleteTexture(v.foto); gl.deleteTexture(v.sombra); guarda.delete(k); break; } }
    return f;
  }

  // quanto cada ponto é solto: 0 preso, 1 livre
  const SOLTO = { cima: (u, v) => { const a = Math.abs(2 * u - 1); return Math.min(1, Math.max(0, v - .1) * .85 + Math.max(0, a - .55) * v * .8); }, baixo: (u, v) => Math.max(0, v - .04) * .8, pe: () => .03 };
  const mapas = {}; for (const o in SOLTO) { mapas[o] = new Float32Array(N); for (let k = 0; k < N; k++) mapas[o][k] = SOLTO[o](uv[k * 2], uv[k * 2 + 1]); }

  let pecas = [], L = 0, A = 0, antes = 0, roda = 0, ate = 0, visivel = false, resto = 0, mao = null;
  const mede = () => { const l = corpo.clientWidth, a = corpo.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!l) return; L = l; A = a; cv.width = Math.round(l * d); cv.height = Math.round(a * d); gl.viewport(0, 0, cv.width, cv.height); acorda(700); };
  function entra(im, lado) {
    const onde = im.dataset.onde;
    for (const p of pecas) if (p.onde === onde && !p.fim) { p.fim = 1; p.alvo = -lado * 1.1; }
    const p = { im, onde, solto: mapas[onde], d: new Float32Array(N * 3), v: new Float32Array(N * 3), x: lado * 1.1, vx: 0, alvo: 0, g: 0, vg: 0, inclina: 0, some: 0, fim: 0, f: null, r: null };
    const pronta = () => { if (p.fim) return; p.f = pegaFoto(im); acorda(700); pecas.sort((a, b) => ORDEM[a.onde] - ORDEM[b.onde]); };
    pecas.push(p); acorda(700); im.complete && im.naturalWidth ? pronta() : im.addEventListener('load', pronta, { once: true });
  }

  function anda(p) { // um passo da física
    const { d, v, solto, onde } = p, rig = p.fim ? 60 : 85, ax = (p.alvo - p.x) * rig - p.vx * (p.fim ? 9 : 12.5); p.vx += ax * PASSO; p.x += p.vx * PASSO; p.vg += ((p.inclina - p.g) * (p.inclina ? 90 : 52) - p.vg * (p.inclina ? 11 : 3.4) + (onde === 'pe' ? 0 : ax * .1)) * PASSO; p.g += p.vg * PASSO; // a peça inteira gira presa na gola ou no cós, como no cabide
    const m = mao?.p === p ? mao : null, solo = onde === 'pe';
    for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
      const s = solto[k], q = k * 3, a = uv[k * 2], b = uv[k * 2 + 1], mola = 34 + 1100 * (1 - s) ** 4;
      const e = i ? q - 3 : q, r = i < NX ? q + 3 : q, c = j ? q - (NX + 1) * 3 : q, f = j < NY ? q + (NX + 1) * 3 : q;
      let fx = 0, fy = 0, fz = 0;
      if (!solo) fx = -ax * s * .1; // o pano fica para trás quando a peça corre
      if (m && m.g[k] > .01) { const g = m.g[k]; fx += (m.x - d[q]) * 520 * g; fy += (m.y - d[q + 1]) * 520 * g; fz += m.forca * m.dobra[k]; } // puxada: vai atrás do dedo e forma dobras esticadas na direção dele
      for (const [n, F] of [[0, fx], [1, fy], [2, fz]]) v[q + n] += (F - mola * d[q + n] + 620 * (d[e + n] + d[r + n] + d[c + n] + d[f + n] - 4 * d[q + n]) - 4.6 * v[q + n]) * PASSO;
    }
    for (let q = 0; q < N * 3; q++) d[q] += v[q] * PASSO;
  }

  function desenha() {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.tela, L, A);
    for (const p of pecas) {
      if (!p.f) continue; if (!p.fim || !p.r) { const w = p.im.offsetWidth, h = p.im.offsetHeight; if (h) p.r = [(L - w) / 2, p.im.offsetTop, w, h]; } if (!p.r) continue;
      const [x, y, w, h] = p.r, d = p.d, co = Math.cos(p.g), se = Math.sin(p.g);
      for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
        const q = k * 3, z = (n) => d[n * 3 + 2], gx = z(i < NX ? k + 1 : k) - z(i ? k - 1 : k), gy = z(j < NY ? k + NX + 1 : k) - z(j ? k - NX - 1 : k), X = (uv[k * 2] - .5) * w / h + d[q] + d[q + 2] * .1, Y = uv[k * 2 + 1] - .04 + d[q + 1];
        malha[k * 4] = X * co + Y * se - (uv[k * 2] - .5) * w / h + p.x * w / h * 1.4; malha[k * 4 + 1] = Y * co - X * se - uv[k * 2 + 1] + .04; malha[k * 4 + 2] = 0; malha[k * 4 + 3] = Math.min(1.05, Math.max(.7, .99 + gx * 5 + gy * 2.6));
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, malha); gl.uniform4f(U.lugar, x, y, w, h); gl.uniform1f(U.some, p.some);
      gl.uniform1f(U.eSombra, 1); gl.uniform3f(U.sombra, 0, 13, 1); gl.bindTexture(gl.TEXTURE_2D, p.f.sombra); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(U.eSombra, 0); gl.uniform3f(U.sombra, 0, 0, 0); gl.bindTexture(gl.TEXTURE_2D, p.f.foto); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
  }
  function avanca(dt) {
    resto = Math.min(resto + dt, .05);
    while (resto >= PASSO) { resto -= PASSO; if (mao) { mao.x += (mao.ax - mao.x) * .16; mao.y += (mao.ay - mao.y) * .16; mao.forca = Math.min(1, Math.hypot(mao.x, mao.y) / .06); } for (const p of pecas) if (p.f) { anda(p); p.some = p.fim ? Math.max(0, p.some - PASSO * 3.6) : Math.min(1, p.some + PASSO * 5); } }
    pecas = pecas.filter((p) => !p.fim || (p.f && p.some > 0));
  }
  const quieta = () => { if (mao) return false; for (const p of pecas) { if (p.fim || !p.f || p.some < 1 || Math.abs(p.x - p.alvo) + Math.abs(p.vx) + Math.abs(p.g - p.inclina) + Math.abs(p.vg) * .3 > .002) return false; for (let q = 0; q < N * 3; q += 7) if (Math.abs(p.v[q]) > .004 || Math.abs(p.d[q]) > .0012) return false; } return true; };
  function quadro(agora) { const dt = Math.min(.05, (agora - antes) / 1000 || 0); antes = agora; avanca(dt); desenha(); roda = visivel && (!quieta() || agora < ate) ? requestAnimationFrame(quadro) : 0; }
  function acorda(ms = 0) { ate = Math.max(ate, performance.now() + ms); if (visivel && !roda) { antes = performance.now(); roda = requestAnimationFrame(quadro); } } // parada, não gasta nada do aparelho

  // o dedo segura o pano num ponto e puxa
  area.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button) return; const r = corpo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const p = pecas.filter((q) => !q.fim && q.r && q.onde !== 'pe' && x > q.r[0] - 24 && x < q.r[0] + q.r[2] + 24 && y > q.r[1] && y < q.r[1] + q.r[3]).pop(); if (!p) return; const [px, py, w, h] = p.r;
    const g = new Float32Array(N); for (let k = 0; k < N; k++) { const a = px + uv[k * 2] * w - x, c = py + uv[k * 2 + 1] * h - y; g[k] = Math.exp(-(a * a + c * c) / (h * h * .07)) * Math.min(1, .12 + p.solto[k] * 1.5); }
    mao = { p, id: e.pointerId, cx: x, cy: y, x: 0, y: 0, ax: 0, ay: 0, forca: 0, g, dobra: new Float32Array(N) };
  });
  addEventListener('pointermove', (e) => {
    if (!mao || e.pointerId !== mao.id) return; const r = corpo.getBoundingClientRect(), [px, py, w, h] = mao.p.r, dx = (e.clientX - r.left - mao.cx) / h, dy = (e.clientY - r.top - mao.cy) / h, l = Math.hypot(dx, dy); if (l < .004) return;
    const f = .085 * Math.tanh(l / .3) / l; mao.ax = dx * f; mao.ay = dy * f; mao.p.inclina = Math.tanh(dx * 1.3 * Math.max(.35, mao.cy / A > .4 ? 1 : .8)) * .2; mao.p.alvo = Math.tanh(dx) * .05; // quanto mais puxa, mais o pano resiste
    for (let k = 0; k < N; k++) { const a = (px + uv[k * 2] * w - mao.cx) / h, c = (py + uv[k * 2 + 1] * h - mao.cy) / h; mao.dobra[k] = 26 * mao.g[k] * Math.sin((a * dy - c * dx) / l * 34); }
    acorda();
  });
  const solta = (e) => { if (!mao || e.pointerId !== mao.id) return; if (!mao.p.fim) mao.p.alvo = mao.p.inclina = 0; mao = null; acorda(); }; addEventListener('pointerup', solta); addEventListener('pointercancel', solta);

  new ResizeObserver(mede).observe(corpo); mede();
  new IntersectionObserver((v) => { visivel = v.at(-1).isIntersecting; acorda(100); }).observe(corpo);
  cv.addEventListener('webglcontextlost', () => { visivel = false; corpo.classList.remove('vivo'); cv.remove(); });
  return { entra };
}
