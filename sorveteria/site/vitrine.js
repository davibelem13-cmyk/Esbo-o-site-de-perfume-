// Abertura e vitrine: a mesma tela primeiro apresenta a casa e depois vira o carrossel que se arrasta.
(function () {
  'use strict';
  var C = window.CONFIG, S = window.SORVETE, V = C.vitrine, $ = function (s) { return document.querySelector(s); };
  var cv = $('#vit-tela'), sec = $('#vitrine'), atual = 0, antes = null, desde = 0, prontos = {}, puxo = 0, puxando = null, pulo = null, viva = true, raf = 0;
  var abertura = null, fonte = false;
  function agora() { return performance.now() / 1000; }

  function caixaDe(W, H, p) {
    var larga = W > 820, h = larga ? Math.min(H * .86, W * .62) : Math.min(H * .66, W * 1.42), w = h * .75;
    if (p === 'picoles' && !larga) { h = Math.min(H * .62, W * 1.4); w = h * .75; }
    var pe = larga ? H * .93 : Math.min(H * .735, H - 212);   // sobra lugar para a frase e o botão em tela baixa
    if (!larga && pe < H * .735) { var enc = pe / (H * .735); h *= enc; w *= enc; }
    return { x: (W - w) / 2 + (larga ? W * .06 : 0), y: pe - h * S.PE[p], w: w, h: h };
  }
  function letreiro(g, W, H, v, dx) {
    var larga = W > 820, t = v.titulo; g.font = '100px Shrikhand';
    var m = g.measureText(t).width, tam = Math.min((larga ? W * .86 : W * .92) / m * 100, H * (larga ? .42 : .2));
    g.font = tam + 'px Shrikhand'; g.fillStyle = v.tinta; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(t, W / 2 + dx, larga ? H * .15 + tam * .72 : H * .105 + tam * .74);
  }
  function chao(g, b, cor, forca) {
    g.save(); g.translate(b.x + b.w / 2, b.y + b.h * .885); g.scale(1, .13);
    var r = b.w * .4, d = g.createRadialGradient(0, 0, r * .2, 0, 0, r); d.addColorStop(0, 'rgba(5,15,70,' + .34 * forca + ')'); d.addColorStop(1, 'rgba(5,15,70,0)');
    g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
  }
  function fundo(g, W, H, v, dx) { g.fillStyle = v.cor; g.fillRect(0, 0, W, H); if (fonte) letreiro(g, W, H, v, dx || 0); }

  function quadro() {
    raf = 0; if (!viva) return;
    var q = S.tela(cv), g = q.g, W = q.W, H = q.H, t = agora(), mais = false; if (!W) return;
    if (abertura) { mais = abertura(g, W, H, t); if (mais) { pede(); return; } abertura = null; }
    var v = V[atual], tt = t - desde, b, u;
    if (antes) {
      u = Math.min(1, tt / .75); fundo(g, W, H, V[antes.i], antes.dx * .3);
      g.save(); S.calda(g, W, H, u * u * (3 - 2 * u), atual + 1); g.clip(); fundo(g, W, H, v, 0); g.restore();
      b = caixaDe(W, H, V[antes.i].id); var k = Math.min(1, tt / .42), kk = k * k;
      if (k < 1) S.desenhar(g, V[antes.i].id, 99, b.x + antes.dx + antes.lado * kk * W * 1.1, b.y - kk * H * .06, b.w, b.h, antes.lado * kk * .5);
      if (u >= 1) antes = null; mais = true;
    } else fundo(g, W, H, v, puxo * .3);
    if (prontos[v.id]) {
      b = caixaDe(W, H, v.id); var pt = tt - (antes || tt < .4 ? .22 : .22), pu = null;
      if (pulo != null) { var d = t - pulo; if (d < .5) { pu = [99.5, -Math.sin(d / .5 * Math.PI) * H * .07]; mais = true; } else if (d < 1.4) { pu = [pt - (d - .5), 0]; mais = true; } else pulo = null; }
      if (v.id !== 'picoles') chao(g, b, v.cor, Math.min(1, Math.max(0, pt / .4)));
      if (pt > 0) S.desenhar(g, v.id, pt, b.x + puxo, b.y, b.w, b.h, puxo / W * .35, pu);
      if (pt < S.duracao(v.id) + .4) mais = true;
    } else mais = true;
    if (puxando || puxo) mais = true;
    if (puxo && !puxando) { puxo *= .78; if (Math.abs(puxo) < .5) puxo = 0; }
    if (mais) pede();
  }
  function pede() { if (!raf && viva) raf = requestAnimationFrame(quadro); }

  // ---------- texto e bolinhas ----------
  function texto() {
    var v = V[atual];
    sec.style.setProperty('--tinta', v.tinta); sec.style.setProperty('--cor', v.cor);
    document.body.dataset.vit = v.id;
    $('#vit-nome').textContent = v.titulo; $('#vit-texto').textContent = v.texto;
    var b = $('#vit-botao'); b.textContent = v.botao; b.href = '#' + v.alvo;
    var c = $('#vit-copy'); c.classList.remove('troca'); void c.offsetWidth; c.classList.add('troca');
    document.querySelectorAll('#vit-pontos button').forEach(function (x, i) { x.setAttribute('aria-current', i === atual ? 'true' : 'false'); });
  }
  function ir(i, lado) {
    i = (i + V.length) % V.length; if (i === atual) return;
    antes = { i: atual, dx: puxo, lado: lado || (i > atual ? -1 : 1) }; atual = i; desde = agora(); puxo = 0; pulo = null; texto(); pede();
    carrega((i + 1) % V.length); carrega((i + V.length - 1) % V.length);
  }
  function carrega(i) { var p = V[i].id; return S.carregar(p).then(function () { if (!prontos[p]) { prontos[p] = 1; if (i === atual && !abertura) desde = agora(); } pede(); }); }
  $('#vit-pontos').innerHTML = V.map(function (v, i) { return '<button type="button" data-i="' + i + '" aria-label="' + v.titulo + '"></button>'; }).join('');
  $('#vit-pontos').addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) ir(+b.dataset.i); });
  $('#vit-ant').addEventListener('click', function () { ir(atual - 1, 1); });
  $('#vit-prox').addEventListener('click', function () { ir(atual + 1, -1); });
  sec.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') ir(atual + 1, -1); if (e.key === 'ArrowLeft') ir(atual - 1, 1); });

  // ---------- arrastar ----------
  cv.addEventListener('pointerdown', function (e) { if (abertura) return; puxando = { x: e.clientX, y: e.clientY, t: agora() }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
  cv.addEventListener('pointermove', function (e) { if (!puxando) return; puxo = e.clientX - puxando.x; pede(); });
  function solta(e) {
    if (!puxando) return; var d = e.clientX - puxando.x, v = d / Math.max(.05, agora() - puxando.t); puxando = null;
    if (e.type === 'pointercancel') { pede(); return; }
    if (Math.abs(d) > cv.clientWidth * .18 || (Math.abs(v) > 420 && Math.abs(d) > 24)) ir(atual + (d < 0 ? 1 : -1), d < 0 ? -1 : 1);
    else if (Math.abs(d) < 8 && agora() - desde > S.duracao(V[atual].id)) pulo = agora();   // toque: o sorvete pula
    pede();
  }
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);

  if ('IntersectionObserver' in window) new IntersectionObserver(function (l) { viva = l[0].isIntersecting; pede(); }).observe(sec);
  window.addEventListener('resize', pede);

  // ---------- abertura ----------
  // três sorvetes se montam depressa, um escorrendo por cima do outro, e o nome aparece
  var BOLAS = ['morango', 'creme', 'ceu-azul'].map(function (n) { return S.img('/assets/monte-2/' + n + '.webp'); });
  function fazAbertura(rapidez, fim) {
    var ini = agora(), cenas = [[0, 'taca', 0, 1.62], [1.72, 'shake', 1, 1.62], [3.42, 'picoles', 2, 1.62], [4.75, null, 0, 1]], NOME = 5.05, FIM = 7.1, acabou = false;
    var az = V[0].cor;
    function cor(i) { return i < 3 ? V[i].cor : az; }
    var f = function (g, W, H, t) {
      t -= ini; var i = 0, k; for (k = 0; k < cenas.length; k++) if (t >= cenas[k][0]) i = k;
      g.fillStyle = cor(i ? i - 1 : 0); g.fillRect(0, 0, W, H);
      function produto(c, tt) {
        if (!c[1]) return; var b = caixaDe(W, H, c[1]), z = (c[1] === 'picoles' && W < 821 ? .9 : 1.12) + tt * .05, w = b.w * z, h = b.h * z;
        S.desenhar(g, c[1], tt * c[3], (W - w) / 2, H * .56 - h * .5, w, h, 0);
      }
      if (i) { produto(cenas[i - 1], t - cenas[i - 1][0]); }
      var u = i ? Math.min(1, (t - cenas[i][0]) / .55) : 1;
      g.save(); if (i) { S.calda(g, W, H, u * u * (3 - 2 * u), i + 3); g.clip(); g.fillStyle = cor(i); g.fillRect(0, 0, W, H); }
      produto(cenas[i], t - cenas[i][0]); g.restore();
      if (t > NOME) {
        // três bolas caem e o nome pula, letra por letra
        var n = C.nome, tam; g.font = '100px Shrikhand'; tam = Math.min(W * .84 / g.measureText(n).width * 100, H * .34); g.font = tam + 'px Shrikhand';
        var x = (W - g.measureText(n).width) / 2, y = H * .62; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        for (k = 0; k < n.length; k++) {
          var a = t - NOME - k * .055, larg = g.measureText(n.slice(0, k + 1)).width - g.measureText(n.slice(0, k)).width, e = 1 - Math.exp(-9 * Math.max(0, a)) * Math.cos(15 * Math.max(0, a));
          if (a > 0) { g.save(); g.translate(x + larg / 2, y); g.scale(1, Math.max(.02, e)); g.fillStyle = '#fff'; g.fillText(n[k], -larg / 2, 0); g.restore(); }
          x += larg;
        }
        [['morango', -.86, 0], ['creme', .86, .1], ['ceu-azul', 0, .26]].forEach(function (c, j) {
          var a = t - NOME - .3 - c[2], im = BOLAS[j]; if (a < 0 || !im.naturalWidth) return;
          var lb = Math.min(W * .3, H * .2), ab = lb * im.naturalHeight / im.naturalWidth, q = Math.min(1, a / .34), base = y - tam * .8 - (j === 2 ? ab * .7 : 0), am = S.amasso([[.34, .16]], a);
          g.save(); g.translate(W / 2 + c[1] * lb * .5, base - (1 - q * q) * H * .8); g.scale(1 + am * .7, 1 - am); g.drawImage(im, -lb / 2, -ab, lb, ab); g.restore();
        });
      }
      if (t >= FIM && !acabou) { acabou = true; fim(); }
      return t < FIM;
    };
    f.pula = function () { if (acabou) return; acabou = true; abertura = null; fim(); };
    return f;
  }
  function comeca() { document.body.classList.remove('abrindo'); desde = agora() + .05; texto(); pede(); carrega(1); carrega(3); }
  window.VITRINE = {
    iniciar: function (semAbertura) {
      texto();
      var f = document.fonts && document.fonts.load ? document.fonts.load('100px Shrikhand', 'Friozim ãçé').then(function () { fonte = true; pede(); }) : Promise.resolve(fonte = true);
      if (semAbertura) { document.body.classList.remove('abrindo'); carrega(0).then(comeca); return; }
      var tudo = Promise.all([f, carrega(0), carrega(1), carrega(2)]), cansou = new Promise(function (ok) { setTimeout(ok, 6000, 'cansou'); });
      Promise.race([tudo, cansou]).then(function (r) {
        if (r === 'cansou' || !document.body.classList.contains('abrindo')) { comeca(); return; }
        document.body.classList.add('tocando');
        abertura = fazAbertura(1, function () { document.body.classList.remove('tocando'); comeca(); });
        $('#pular').onclick = abertura.pula; pede();
      });
      $('#pular').onclick = comeca;
    }
  };
})();
