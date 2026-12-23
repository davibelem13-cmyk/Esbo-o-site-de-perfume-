// Imersão: entrada pela flor ao rolar, pétalas que reagem ao dedo ou ao mouse e cartões que inclinam.
// Tudo aqui é cenário: se este arquivo falhar, o site e o agendamento continuam funcionando.
(() => {
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = t => t * t * (3 - 2 * t);

  /* ---------- Desenho da pétala (feito uma vez, depois só carimba) ---------- */
  const carimbos = [['#ffffff', '#ffe3ec'], ['#fffafc', '#ffd0df'], ['#ffffff', '#fff3d9']].map(([claro, base]) => {
    const c = document.createElement('canvas'); c.width = 80; c.height = 120;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 120);
    g.addColorStop(0, claro); g.addColorStop(.6, claro); g.addColorStop(1, base);
    x.fillStyle = g; x.beginPath(); x.moveTo(40, 116);
    x.bezierCurveTo(4, 88, 2, 34, 40, 4); x.bezierCurveTo(78, 34, 76, 88, 40, 116); x.fill();
    x.strokeStyle = '#e9a9bf55'; x.lineWidth = 1.5;
    for (const d of [-13, 0, 13]) { x.beginPath(); x.moveTo(40, 110); x.quadraticCurveTo(40 + d * 1.4, 60, 40 + d * .6, 22); x.stroke(); }
    return c;
  });

  /* ---------- Chuva de pétalas ---------- */
  // telas: [{ tela, quantas, tamanho }]. alvo: elemento que recebe o dedo ou o mouse.
  function chuva(alvo, telas) {
    let L = 0, A = 0, visivel = false, rodando = false, antes = 0;
    const camadas = telas.map(t => ({ ...t, ctx: t.tela.getContext('2d'), ps: [] }));
    const nova = (c, y) => ({ x: Math.random() * L, y, t: c.tamanho * (.7 + Math.random() * .6), vx: 0, vy: 0, cai: 22 + Math.random() * 26, gira: Math.random() * 6.3, vg: (Math.random() - .5) * 1.1, vira: Math.random() * 6.3, vv: .7 + Math.random() * 1.1, img: carimbos[Math.random() * 3 | 0], solta: false });
    const mede = () => {
      const r = { width: telas[0].tela.offsetWidth, height: telas[0].tela.offsetHeight }; if (!r.width) return;
      const mudou = !L; L = r.width; A = r.height; const d = Math.min(devicePixelRatio || 1, 1.5);
      for (const c of camadas) {
        c.tela.width = L * d; c.tela.height = A * d; c.ctx.setTransform(d, 0, 0, d, 0, 0); c.d = d;
        if (mudou) c.ps = Array.from({ length: L < 700 ? Math.ceil(c.quantas * .6) : c.quantas }, () => nova(c, Math.random() * A));
      }
    };
    const quadro = agora => {
      if (!visivel || document.hidden) { rodando = false; return; }
      const dt = Math.min(.05, (agora - antes) / 1000 || .016); antes = agora;
      for (const c of camadas) {
        const x = c.ctx; x.setTransform(c.d, 0, 0, c.d, 0, 0); x.clearRect(0, 0, L, A);
        c.ps = c.ps.filter(p => {
          p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt;
          p.gira += (p.vg + p.vx * .006) * dt; p.vira += p.vv * dt;
          p.x += (p.vx + Math.sin(p.vira) * 16) * dt; p.y += (p.cai + p.vy) * dt;
          if (p.y > A + 60) { if (p.solta) return false; p.y = -50; p.x = Math.random() * L; p.vx = p.vy = 0; }
          if (p.x < -60) p.x = L + 50; else if (p.x > L + 60) p.x = -50;
          const vira = Math.cos(p.vira), l = p.t * .66, co = Math.cos(p.gira), se = Math.sin(p.gira), k = .25 + .75 * Math.abs(vira);
          x.setTransform(c.d * co * k, c.d * se * k, -c.d * se, c.d * co, c.d * p.x, c.d * p.y);
          x.globalAlpha = c.alfa || 1; x.drawImage(p.img, -l / 2, -p.t / 2, l, p.t);
          return true;
        });
      }
      requestAnimationFrame(quadro);
    };
    const liga = () => { if (visivel && !rodando && !document.hidden) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };
    // O gesto empurra as pétalas que estão perto, na direção do movimento
    let ux = null, uy = 0, ut = 0;
    alvo.addEventListener('pointermove', e => {
      const r = alvo.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, t = performance.now(), dt = Math.max(8, t - ut);
      if (ux !== null && dt < 120) {
        const vx = limita((px - ux) / dt * 1000, -1400, 1400), vy = limita((py - uy) / dt * 1000, -1400, 1400);
        for (const c of camadas) for (const p of c.ps) {
          const f = 1 - Math.hypot(p.x - px, p.y - py) / 190; if (f > 0) { p.vx += vx * f * .22; p.vy += vy * f * .22; p.vg += (Math.random() - .5) * f; }
        }
      }
      ux = px; uy = py; ut = t;
    }, { passive: true });
    new IntersectionObserver(es => { visivel = es[0].isIntersecting; if (visivel && !L) mede(); liga(); }).observe(alvo);
    document.addEventListener('visibilitychange', liga);
    let larg = innerWidth; addEventListener('resize', () => { if (innerWidth !== larg || Math.abs(telas[0].tela.offsetHeight - A) > 120) { larg = innerWidth; mede(); } });
    return { solta(x, y, n = 18) {
      const c = camadas[camadas.length - 1]; if (c.ps.length > 90) return;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4, v = 180 + Math.random() * 330, p = nova(c, y); Object.assign(p, { x, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 26 + Math.random() * 22, gira: a + 1.57, solta: true }); c.ps.push(p); }
    } };
  }

  /* ---------- Abertura: a câmera entra na flor ---------- */
  const abertura = document.querySelector('.abertura'), cena = document.querySelector('.cena');
  if (cena) {
    const foto = cena.querySelector('.campanha'), img = foto.querySelector('img'), texto = cena.querySelector('.abertura-texto');
    const clarao = cena.querySelector('.clarao'), botao = cena.querySelector('.toca-flor');
    const [tras, frente] = cena.querySelectorAll('.petalas');
    const petalas = chuva(cena, [{ tela: tras, quantas: 16, tamanho: 26, alfa: .8 }, { tela: frente, quantas: 5, tamanho: 48 }]);
    let fx = 0, fy = 0, raio = 1;
    const achaFlor = () => {
      if (!img.naturalWidth) return;
      const cel = /cel-/.test(img.currentSrc), [ix, iy] = cel ? [.691, .588] : [.793, .588], [ox, oy] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const l = foto.offsetWidth, a = foto.offsetHeight, e = Math.max(l / img.naturalWidth, a / img.naturalHeight) , w = img.naturalWidth * e, h = img.naturalHeight * e;
      const x = (l - w) * ox + w * ix, y = (a - h) * oy + h * iy;
      foto.style.transformOrigin = x + 'px ' + y + 'px';
      fx = foto.offsetLeft + x; fy = foto.offsetTop + y; raio = w * (cel ? .145 : .1);
      for (const [s, r] of [[botao, raio], [clarao, 60]]) { s.style.left = fx - r + 'px'; s.style.top = fy - r + 'px'; s.style.width = s.style.height = 2 * r + 'px'; }
      pinta();
    };
    let pediu = false;
    const pinta = () => {
      pediu = false;
      const curso = abertura.offsetHeight - cena.offsetHeight; // zero em tela baixa: sem entrada na flor
      const p = curso > 100 ? limita(scrollY / (innerHeight * .6)) : 0;
      foto.style.transform = p ? `scale(${(1 + Math.pow(p, 2.2) * 7).toFixed(4)})` : '';
      texto.style.opacity = p ? limita(1 - p * 2.6).toFixed(3) : ''; texto.style.transform = p ? `translateY(${(-p * 90).toFixed(1)}px)` : '';
      texto.style.visibility = p > .5 ? 'hidden' : '';
      const c = suave(limita((p - .32) / .56)), tudo = Math.hypot(cena.offsetWidth, cena.offsetHeight) / 30;
      clarao.style.opacity = limita(c * 4).toFixed(3); clarao.style.transform = `scale(${(.2 + c * c * tudo).toFixed(3)})`;
      botao.hidden = p > .1;
    };
    addEventListener('scroll', () => { if (!pediu) { pediu = true; requestAnimationFrame(pinta); } }, { passive: true });
    addEventListener('resize', achaFlor); img.addEventListener('load', achaFlor); achaFlor();
    if (document.fonts) document.fonts.ready.then(achaFlor);
    botao.addEventListener('click', () => { botao.classList.add('tocada'); petalas.solta(fx, fy); });
    // Profundidade com o mouse: a foto anda pouco e as pétalas da frente andam mais
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) cena.addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      img.style.translate = `${(-x * 16).toFixed(1)}px ${(-y * 10).toFixed(1)}px`; frente.style.translate = `${(-x * 60).toFixed(1)}px ${(-y * 36).toFixed(1)}px`;
    }, { passive: true });
  }

  /* ---------- Noivas ---------- */
  const noivas = document.querySelector('.noivas');
  if (noivas) chuva(noivas, [{ tela: noivas.querySelector('.petalas'), quantas: 26, tamanho: 24, alfa: .92 }]);

  /* ---------- Equipe: o cartão inclina com o mouse ---------- */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.querySelectorAll('.pessoa').forEach(c => {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(900px) rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translateY(-4px)`; });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });
})();
