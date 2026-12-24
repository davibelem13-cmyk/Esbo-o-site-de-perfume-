// Dá movimento de tecido às roupas do look. As <img> continuam na página (leitor de tela e reserva);
// aqui cada foto vira uma malha presa na gola ou no cós, solta na barra e nas mangas, que responde a vento, dedo, rolagem e troca.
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

  let pecas = [], L = 0, A = 0, t = 0, antes = 0, roda = 0, visivel = false, resto = 0, rajada = .5, puxao = 0;
  const mede = () => { const l = corpo.clientWidth, a = corpo.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!l) return; L = l; A = a; cv.width = Math.round(l * d); cv.height = Math.round(a * d); gl.viewport(0, 0, cv.width, cv.height); };
  function entra(im, lado) {
    const onde = im.dataset.onde;
    for (const p of pecas) if (p.onde === onde && !p.fim) { p.fim = 1; p.alvo = -lado * 1.1; }
    const p = { im, onde, solto: mapas[onde], d: new Float32Array(N * 3), v: new Float32Array(N * 3), x: lado * 1.1, vx: 0, alvo: 0, some: 0, fim: 0, f: null, r: null };
    const pronta = () => { if (p.fim) return; p.f = pegaFoto(im); pecas.sort((a, b) => ORDEM[a.onde] - ORDEM[b.onde]); };
    pecas.push(p); im.complete && im.naturalWidth ? pronta() : im.addEventListener('load', pronta, { once: true });
  }

  function anda(p) { // um passo da física
    const { d, v, solto, onde } = p, rig = p.fim ? 60 : 85, ax = (p.alvo - p.x) * rig - p.vx * (p.fim ? 9 : 12.5); p.vx += ax * PASSO; p.x += p.vx * PASSO;
    const fase = onde === 'baixo' ? 1.9 : 0, sopro = .35 + rajada, solo = onde === 'pe';
    for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
      const s = solto[k], q = k * 3, a = uv[k * 2], b = uv[k * 2 + 1], mola = 34 + 1100 * (1 - s) ** 4;
      const e = i ? q - 3 : q, r = i < NX ? q + 3 : q, c = j ? q - (NX + 1) * 3 : q, f = j < NY ? q + (NX + 1) * 3 : q;
      let fx = 0, fy = 0, fz = 0;
      if (!solo) { const w = t * 2.1 + fase; fx = s * sopro * (2.3 * Math.sin(w - b * 2.6) + 1.1 * Math.sin(w * 1.7 - b * 5 + a * 3)) - ax * s * .16 + puxao * s; fz = s * sopro * (13 * Math.sin(w * 1.5 - b * 7 + a * 5) + 9 * Math.sin(w * 2.3 + a * 11 - b * 4)); fy = -Math.abs(fx) * .12; }
      for (const [n, F] of [[0, fx], [1, fy], [2, fz]]) v[q + n] += (F - mola * d[q + n] + 620 * (d[e + n] + d[r + n] + d[c + n] + d[f + n] - 4 * d[q + n]) - 3.6 * v[q + n]) * PASSO;
    }
    for (let q = 0; q < N * 3; q++) d[q] += v[q] * PASSO;
  }

  function desenha() {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.tela, L, A);
    for (const p of pecas) {
      if (!p.f) continue; if (!p.fim || !p.r) { const w = p.im.offsetWidth, h = p.im.offsetHeight; if (h) p.r = [(L - w) / 2, p.im.offsetTop, w, h]; } if (!p.r) continue;
      const [x, y, w, h] = p.r, d = p.d;
      for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
        const q = k * 3, z = (n) => d[n * 3 + 2], gx = z(i < NX ? k + 1 : k) - z(i ? k - 1 : k), gy = z(j < NY ? k + NX + 1 : k) - z(j ? k - NX - 1 : k), g = p.x * .16 * (uv[k * 2 + 1] - .3);
        malha[k * 4] = d[q] + d[q + 2] * .12 + p.x * w / h * 1.4 + g; malha[k * 4 + 1] = d[q + 1] + p.x * (uv[k * 2] - .5) * .12; malha[k * 4 + 2] = 0; malha[k * 4 + 3] = Math.min(1.05, Math.max(.7, .99 + gx * 5 + gy * 2.6));
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, malha); gl.uniform4f(U.lugar, x, y, w, h); gl.uniform1f(U.some, p.some);
      gl.uniform1f(U.eSombra, 1); gl.uniform3f(U.sombra, 0, 13, 1); gl.bindTexture(gl.TEXTURE_2D, p.f.sombra); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(U.eSombra, 0); gl.uniform3f(U.sombra, 0, 0, 0); gl.bindTexture(gl.TEXTURE_2D, p.f.foto); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
  }
  function avanca(dt) {
    resto = Math.min(resto + dt, .05);
    while (resto >= PASSO) { resto -= PASSO; t += PASSO; rajada = Math.max(0, Math.sin(t * .9) * Math.sin(t * .37 + .8)) * 1.5; puxao *= .95; for (const p of pecas) if (p.f) { anda(p); p.some = p.fim ? Math.max(0, p.some - PASSO * 3.6) : Math.min(1, p.some + PASSO * 5); } }
    pecas = pecas.filter((p) => !p.fim || (p.f && p.some > 0));
  }
  function quadro(agora) { roda = visivel ? requestAnimationFrame(quadro) : 0; const dt = Math.min(.05, (agora - antes) / 1000 || 0); antes = agora; avanca(dt); desenha(); }

  // dedo ou mouse: empurra o pano perto do toque; arrastando, a peça vai um pouco junto
  let ult = null, presa = null;
  area.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = corpo.getBoundingClientRect(), y = (e.clientY - r.top) / r.height, o = y < .4 ? 'cima' : y < .8 ? 'baixo' : 'pe'; presa = [pecas.find((p) => p.onde === o && !p.fim), e.clientX]; ult = null; });
  area.addEventListener('pointermove', (e) => {
    const r = corpo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, agora = e.timeStamp;
    if (ult && agora - ult[2] < 120) { const dx = x - ult[0], dy = y - ult[1]; for (const p of pecas) { if (!p.r || p.fim || p.onde === 'pe') continue; const [px, py, w, h] = p.r; for (let k = 0; k < N; k++) { const a = px + uv[k * 2] * w - x, b = py + uv[k * 2 + 1] * h - y, f = Math.exp(-(a * a + b * b) / (h * h * .035)) * p.solto[k]; if (f < .01) continue; const lim = (n) => Math.max(-.09, Math.min(.09, n / h)); p.v[k * 3] += lim(dx) * f * 4.5; p.v[k * 3 + 1] += lim(dy) * f * 1.6; p.v[k * 3 + 2] += (Math.abs(lim(dx)) + Math.abs(lim(dy))) * f * 9; } } }
    ult = [x, y, agora]; if (presa?.[0]?.r) presa[0].alvo = Math.max(-.3, Math.min(.3, (e.clientX - presa[1]) / presa[0].r[2] * .35));
  });
  const solta = () => { if (presa?.[0] && !presa[0].fim) presa[0].alvo = 0; presa = null; }; addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  let topo = scrollY; addEventListener('scroll', () => { const d = scrollY - topo; topo = scrollY; if (visivel) puxao = Math.max(-5, Math.min(5, puxao + d * .035)); }, { passive: true });

  new ResizeObserver(mede).observe(corpo); mede();
  new IntersectionObserver((v) => { visivel = v.at(-1).isIntersecting; if (visivel && !roda) { antes = performance.now(); roda = requestAnimationFrame(quadro); } }).observe(corpo);
  cv.addEventListener('webglcontextlost', () => { visivel = false; corpo.classList.remove('vivo'); cv.remove(); });
  return { entra };
}
