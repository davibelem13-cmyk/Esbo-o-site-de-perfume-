// A flor da marca, desenhada em SVG e aberta por código (0 = botão fechado, 1 = aberta).
// Usada na abertura do site, no topo do agendamento (abre um pouco a cada passo) e na confirmação.
window.Flor = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let serie = 0;
  const TONS = {
    branca: { sepala: ['#6f8f5a', '#d9809f'], petala: ['#f3a9c1', '#ffffff'], borda: '#e58bab', miolo: '#f4c542', ponta: '#fff3c4', centro: '#c9d99a' },
    rosa: { sepala: ['#3d6b4f', '#5d8a63'], petala: ['#8f0d40', '#e2517f'], borda: '#7d0a37', miolo: '#f4c542', ponta: '#fff3c4', centro: '#c9d99a' }
  };
  // [pétalas, comprimento, largura, giro inicial]
  const CAMADAS = [[16, 100, 7.5, 0, 's'], [15, 94, 13, 11, 'p'], [14, 82, 14, 0, 'p'], [12, 67, 14, 15, 'p'], [10, 50, 13, 0, 'p'], [8, 34, 11, 20, 'p']];
  const no = (tag, at, pai) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (pai) pai.append(e); return e; };
  const sorte = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const petala = (c, l) => `M0 0C${l * .55} ${-c * .18} ${l * 1.05} ${-c * .62} 0 ${-c}C${-l * 1.05} ${-c * .62} ${-l * .55} ${-c * .18} 0 0Z`;
  const suave = t => 1 - Math.pow(1 - t, 3);

  function cria(svg, tom = 'branca') {
    const T = TONS[tom], id = 'flor' + (++serie), partes = [];
    svg.setAttribute('viewBox', '-104 -104 208 208');
    svg.replaceChildren();
    const defs = no('defs', {}, svg);
    for (const [k, cores] of [['s', T.sepala], ['p', T.petala]]) {
      const g = no('linearGradient', { id: id + k, x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
      no('stop', { offset: 0, 'stop-color': cores[0] }, g); no('stop', { offset: k === 'p' ? .62 : 1, 'stop-color': cores[1] }, g);
    }
    CAMADAS.forEach(([n, c, l, giro, tipo], k) => {
      for (let i = 0; i < n; i++) {
        const r = sorte(k * 31 + i), g = no('g', {}, svg), comp = c * (.93 + r * .09);
        no('path', { d: petala(comp, l), fill: `url(#${id + tipo})`, stroke: T.borda, 'stroke-width': .35, 'stroke-opacity': .55 }, g);
        if (tipo === 'p') no('path', { d: `M0 ${-comp * .2}Q${(r - .5) * 3} ${-comp * .6} 0 ${-comp * .9}`, fill: 'none', stroke: T.borda, 'stroke-width': .3, 'stroke-opacity': .4 }, g);
        partes.push({ g, k, ang: giro + i * 360 / n + (r - .5) * 7 });
      }
    });
    const miolo = no('g', {}, svg);
    for (let i = 0; i < 64; i++) {
      const a = i * 2.39996, r = 5 + 15 * Math.sqrt((i + 6) / 70), x = Math.cos(a) * r, y = Math.sin(a) * r;
      no('path', { d: `M${x * .3} ${y * .3}L${x} ${y}`, stroke: T.miolo, 'stroke-width': .5, 'stroke-opacity': .8 }, miolo);
      no('circle', { cx: x, cy: y, r: 1.05, fill: i % 3 ? T.miolo : T.ponta }, miolo);
    }
    for (let i = 0; i < 9; i++) no('path', { d: petala(6.5, 1.3), fill: T.centro, transform: `rotate(${i * 40})` }, miolo);

    let valor = 0, pedido = 0;
    function pinta(a) {
      valor = a;
      for (const p of partes) {
        const t = suave(Math.min(1, Math.max(0, a * 1.7 - (5 - p.k) * .14)));
        p.g.setAttribute('transform', `rotate(${(p.ang + (1 - t) * (38 - p.k * 9)).toFixed(2)}) scale(${(.5 + .5 * t).toFixed(3)} ${(.2 + .8 * t).toFixed(3)})`);
      }
      const m = suave(Math.min(1, Math.max(0, a * 1.8 - .8)));
      miolo.setAttribute('transform', `rotate(${(-30 * (1 - m)).toFixed(2)}) scale(${m.toFixed(3)})`);
    }
    function abre(alvo, ms = 900) {
      const n = ++pedido, de = valor, t0 = performance.now();
      if (!ms || document.hidden) return pinta(alvo);
      const passo = t => {
        if (n !== pedido) return;
        const p = Math.min(1, Math.max(0, (t - t0) / ms));
        pinta(de + (alvo - de) * (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2));
        if (p < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    }
    pinta(0);
    return { abre, pinta };
  }
  return { cria };
})();
