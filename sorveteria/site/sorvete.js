// Motor da vitrine: monta os sorvetes parte por parte, com queda, amasso e calda escorrendo.
(function () {
  'use strict';
  // cada parte: [segundo em que entra, jeito de entrar]
  // cai = despenca de cima | sobe = enche de baixo para cima | escorre = desce de cima para baixo
  var PARTES = {
    taca: [[0, 'cai'], [.38, 'cai', -.5], [.62, 'cai', .2], [.92, 'cai', .5], [1.36, 'escorre', .2, .58], [1.64, 'cai'], [1.88, 'cai', .8], [2.12, 'cai', -.8]],
    shake: [[0, 'cai'], [.42, 'sobe', .8, .43], [.98, 'sobe', .5, .28], [1.42, 'cai', .5], [1.62, 'escorre', .28, .48], [1.92, 'cai'], [2.14, 'cai']],
    picoles: [[0, 'cai', -1.2], [.16, 'cai', 1.2], [.34, 'cai', -.7], [.5, 'cai', .7], [.72, 'cai']],
    pote: [[0, 'cai', .8], [.2, 'cai'], [.56, 'cai'], [.76, 'cai', -.5], [.96, 'cai', .5], [1.24, 'cai'], [1.62, 'cai']]
  };
  var QUEDA = .4, CORRE = .55, PE = { taca: .925, shake: .9, picoles: .74, pote: .778 };
  var imgs = {};
  function img(src) {
    if (imgs[src]) return imgs[src];
    var i = new Image(); i.decoding = 'async';
    i.pronta = new Promise(function (ok) { i.onload = function () { (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(ok); }; i.onerror = ok; });
    i.src = src; imgs[src] = i; return i;
  }
  function peca(p, tipo, k) { return img('/assets/vitrine-6/' + p + '-' + tipo + k + '.webp'); }
  function carregar(p) {
    var l = PARTES[p].map(function (_, k) { return peca(p, 'e', k).pronta; });
    PARTES[p].forEach(function (x, k) { if (k && x[1] === 'cai') l.push(peca(p, 'p', k).pronta); });
    return Promise.all(l);
  }
  function duracao(p) { var u = PARTES[p][PARTES[p].length - 1]; return u[0] + QUEDA + .5; }

  // amasso: cada parte que chega empurra o conjunto
  function amasso(chegadas, t) {
    var s = 0;
    chegadas.forEach(function (c) { var d = t - c[0]; if (d > 0 && d < .9) s += c[1] * Math.exp(-7 * d) * Math.cos(24 * d); });
    return s;
  }
  function pinta(g, im, x, y, w, h) { if (im && im.naturalWidth) g.drawImage(im, x, y, w, h); }
  // desenha o produto p no instante t, em pé no retângulo (x, y, w, h)
  function desenhar(g, p, t, x, y, w, h, giro, pulo) {
    var P = PARTES[p], base = -1, soltas = [], cheg = [];
    P.forEach(function (q, k) {
      var d = q[1] === 'cai' ? QUEDA : CORRE;
      if (t >= q[0] + d) base = k; else if (t >= q[0]) soltas.push([k, (t - q[0]) / d]);
      if (q[1] === 'cai') cheg.push([q[0] + QUEDA, k ? .05 : .075]);
    });
    if (pulo) cheg.push([pulo[0], .07]);
    var a = amasso(cheg, t), pe = PE[p] * h;
    g.save();
    g.translate(x + w / 2, y + pe + (pulo ? pulo[1] : 0)); g.rotate(giro || 0); g.scale(1 + a * .7, 1 - a);
    g.translate(-w / 2, -pe);
    if (base >= 0) pinta(g, peca(p, 'e', base), 0, 0, w, h);
    soltas.forEach(function (s) {
      var k = s[0], u = s[1], q = P[k];
      if (q[1] === 'cai') {
        var alt = -(1 - u * u) * h * 1.15, lado = (q[2] || 0) * (1 - u) * w * .25;
        g.save(); g.translate(w / 2 + lado, h / 2 + alt); g.rotate((q[2] || (k % 2 ? .25 : -.25)) * (1 - u) * .8); g.scale(1 - .05 * u, 1 + .09 * u); g.translate(-w / 2, -h / 2);
        pinta(g, k ? peca(p, 'p', k) : peca(p, 'e', 0), 0, 0, w, h); g.restore();
      } else {
        // enche ou escorre: mostra a etapa nova só até a linha ondulada
        var e = 1 - Math.pow(1 - u, 2.2), lin = (q[2] + (q[3] - q[2]) * e) * h, desce = q[1] === 'escorre', i;
        g.save(); g.beginPath(); g.moveTo(0, desce ? 0 : h);
        for (i = 0; i <= 24; i++) g.lineTo(w * i / 24, lin + Math.sin(i * 1.1 + t * 9) * h * .009 * (desce ? 2.4 : 1) * (1 - e * .6));
        g.lineTo(w, desce ? 0 : h); g.closePath(); g.clip();
        pinta(g, peca(p, 'e', k), 0, 0, w, h); g.restore();
      }
    });
    g.restore();
  }
  // cortina de calda: a cor nova desce escorrendo (u de 0 a 1)
  function calda(g, W, H, u, semente) {
    var n = Math.max(5, Math.round(W / 95)), l = W / n, topo = -H * .35 + u * H * 1.5, i;
    g.beginPath(); g.moveTo(0, -10); g.lineTo(0, topo);
    for (i = 0; i < n; i++) {
      var r = Math.abs(Math.sin((i + 1) * 12.9898 + semente * 7.1)) , comp = topo + H * (.06 + .3 * r) * Math.sin(Math.min(1, u * 1.25) * Math.PI * .5 + .2), x = i * l, m = l * .29;
      g.lineTo(x, topo);
      g.bezierCurveTo(x + l * .12, topo, x + l * .5 - m, topo + l * .1, x + l * .5 - m, topo + l * .45);
      g.lineTo(x + l * .5 - m, Math.max(comp, topo + l * .5)); g.arc(x + l * .5, Math.max(comp, topo + l * .5), m, Math.PI, 0, true);
      g.lineTo(x + l * .5 + m, topo + l * .45); g.bezierCurveTo(x + l * .5 + m, topo + l * .1, x + l * .88, topo, x + l, topo);
    }
    g.lineTo(W, -10); g.closePath();
  }
  function tela(cv) {
    var d = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    var g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, W: W, H: H };
  }
  window.SORVETE = { PARTES: PARTES, PE: PE, img: img, carregar: carregar, duracao: duracao, desenhar: desenhar, calda: calda, amasso: amasso, tela: tela };
})();
