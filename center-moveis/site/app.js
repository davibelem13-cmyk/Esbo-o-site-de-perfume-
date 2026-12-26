// Center Móveis: abertura com fotos, palco para experimentar, loja, ficha e pedido.
const $ = s => document.querySelector(s), M = window.PRODUTOS, C = window.CORES, L = window.LOJA, por = id => M.find(m => m.id === id);
const reais = v => 'R$ ' + v.toLocaleString('pt-BR'), met = v => v.toFixed(2).replace('.', ',') + ' m', cm = v => Math.round(v * 100) + ' cm';
const SEM = 'Consultar preço', preco = (m, c) => (m.precos && m.precos[c]) || m.preco || 0, valorDe = v => v ? reais(v) : SEM, foto = (id, c, mini, n) => `assets/fotos2/${id}-${id === 'tv' ? 55 : c}${n ? '-' + (n + 1) : ''}${mini ? '-m' : ''}.webp`, zap = t => `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(t)}`;
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const k in a) k in e && k !== 'style' ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...f); return e; };
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tRec; const recado = t => { const r = $('#recado'); r.textContent = t; r.classList.add('vem'); clearTimeout(tRec); tRec = setTimeout(() => r.classList.remove('vem'), 2600); };
/** botões de opção: bolinha para cor, texto para tamanho */
function opcoes(alvo, cores, atual, muda) { alvo.replaceChildren(...cores.map(c => el('button', { type: 'button', className: C[c][1] ? 'cor' : 'tam', 'aria-pressed': c === atual, ...(C[c][1] ? { style: `--c:${C[c][1]}` } : {}), onclick: e => { alvo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); muda(c); } }, C[c][1] ? C[c][0] : c + '″'))); }

// ---------- abertura: as fotos do estúdio se trocam, param na logo e, depois de uma pausa, a logo sobe sozinha para o topo e a loja entra (tocar passa para a próxima)
{
  const sec = $('#inicio'), cx = $('#fotos'), em = matchMedia('(max-aspect-ratio: 1/1)'), N = 6, T = [1100, 1150, 1150, 1150, 1150]; let im = [], i = 0, relogio, vez = 0;
  // subida automática: PAUSA com a logo parada, SUBIDA até a loja; o dedo ou a roda do mouse assumem na hora e, ao soltar no meio, ela termina
  const PAUSA = 1300, SUBIDA = 1500; let sobeT, sobeA = 0, subindo = false;
  const paraSubida = () => { clearTimeout(sobeT); cancelAnimationFrame(sobeA); }, chegou = () => { paraSubida(); subindo = false; document.body.classList.remove('subindo'); };
  const sobe = espera => {
    paraSubida(); subindo = true; document.body.classList.add('subindo');
    sobeT = setTimeout(() => {
      const a = scrollY, z = sec.clientHeight, t0 = performance.now(), dura = calmo ? 1 : Math.max(500, SUBIDA * (1 - a / z)); if (a >= z - 1) return chegou();
      const f = t => { const k = Math.max(0, Math.min(1, (t - t0) / dura)), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo({ top: a + (sec.clientHeight - a) * e, behavior: 'instant' }); if (k < 1) sobeA = requestAnimationFrame(f); else chegou(); }; sobeA = requestAnimationFrame(f);
    }, espera);
  };
  addEventListener('touchstart', () => { if (subindo) paraSubida(); }, { passive: true }); ['touchend', 'touchcancel'].forEach(n => addEventListener(n, () => { if (subindo) sobe(900); }, { passive: true }));
  addEventListener('wheel', () => { if (subindo) sobe(900); }, { passive: true }); addEventListener('keydown', () => { if (subindo) sobe(900); });
  const fim = espera => { clearTimeout(relogio); if (!sec.classList.contains('pronto') && scrollY < sec.clientHeight - 1) sobe(espera ?? PAUSA); vez++; vai(N - 1); sec.classList.add('pronto'); document.body.classList.add('entrou'); };
  const vai = k => { i = k; im.forEach((e, j) => { e.classList.toggle('vista', j <= k); e.classList.toggle('viva', j === k); }); };
  const monta = () => { const a = em.matches ? 'cel' : 'pc'; im = Array.from({ length: N }, (_, k) => el('img', { alt: '', draggable: false, src: `assets/estudio/${a}-${k === N - 1 ? 7 : k + 1}.webp` })); cx.replaceChildren(...im); };
  const certa = k => Promise.race([im[k].decode().catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  const passa = () => { const v = vez, k = i + 1; clearTimeout(relogio); if (k >= N) return fim(); certa(k).then(() => { if (v !== vez || k !== i + 1) return; if (k === N - 1) return fim(); vai(k); relogio = setTimeout(passa, T[k]); }); };
  const toca = () => { chegou(); vez++; sec.classList.remove('pronto'); document.body.classList.remove('entrou'); vai(-1); const v = vez; certa(0).then(() => { if (v !== vez) return; vai(0); relogio = setTimeout(passa, T[0]); }); };
  monta(); $('#pular').onclick = () => fim(700); $('#rever').onclick = () => { scrollTo({ top: 0, behavior: 'instant' }); toca(); }; cx.onclick = () => { if (!sec.classList.contains('pronto') && i >= 0) passa(); };
  em.addEventListener('change', () => { monta(); fim(); mede(); }); calmo || scrollY > 200 || location.hash.length > 1 && location.hash !== '#loja' ? fim() : toca();
  // a logo é um desenho por cima da última foto: conforme a tela é puxada, ela encolhe e encaixa no topo da loja
  const voa = $('#voa'), brilho = voa.children[0], pecas = [...voa.children].slice(1), cab = $('#topo'), alvo = [...document.querySelectorAll('#topo .logo img')]; let de, para, antes = scrollY;
  const mede = () => {
    const m = em.matches, [W, H, cx0, ey, D, ny, nw] = m ? [1170, 2532, 585, 944.6, 677, 1398, 860] : [2560, 1440, 1280, 478.8, 720, 961, 914], w = sec.clientWidth, h = sec.clientHeight, k = Math.max(w / W, h / H), X = x => (x - W / 2) * k + w / 2, Y = y => (y - H / 2) * k + h / 2, u = nw / 775, t = ny - 95 * u;
    de = [[X(cx0 - D / 2), Y(ey - D / 2), D * k], [X(cx0 - nw / 2 + 4 * u), Y(t + 3 * u), 768 * u * k], [X(cx0 - nw / 2 + 4 * u), Y(t + 115 * u), 768 * u * k]];
    const c = cab.getBoundingClientRect(), r = alvo.map(a => a.getBoundingClientRect()).map(a => [a.left, a.top - c.top, a.width]); para = [r[0], r[1], [r[1][0], r[1][1] + r[1][2] * .146, r[1][2]]];
    pecas.forEach((e, j) => { e.style.width = de[j][2] + 'px'; }); brilho.style.cssText = `width:${de[0][2]}px;height:${de[0][2]}px;--b:${de[0][2] / 100}px`; rola();
  };
  const rola = () => {
    const y = scrollY, p = Math.max(0, Math.min(1, y / sec.clientHeight)), e = 1 - (1 - p) ** 1.7; if (p > .04 && !sec.classList.contains('pronto')) fim();
    if (p < 1) pecas.forEach((el, j) => { const [a, b] = [de[j], para[j]], g = n => a[n] + (b[n] - a[n]) * (n === 2 && !j ? 1 - (1 - e) ** 1.7 : e); el.style.transform = `translate(${g(0)}px,${g(1)}px) scale(${g(2) / a[2]})`; }); brilho.style.transform = pecas[0].style.transform; brilho.style.opacity = Math.max(0, 1 - p * 1.8); pecas[2].style.opacity = Math.max(0, 1 - p * 5);
    cx.style.opacity = 1 - p * .85; document.body.classList.toggle('naloja', p > .45); document.body.classList.toggle('chegou', p >= .999);
    if (Math.abs(y - antes) > 6) { document.body.classList.toggle('semBusca', y > antes && y > sec.clientHeight + 90 && document.activeElement !== $('#q')); antes = y; }
  };
  addEventListener('scroll', rola, { passive: true }); addEventListener('resize', mede); mede(); Promise.all(alvo.map(a => a.decode().catch(() => {}))).then(mede);
  $('#lupa').onclick = () => { document.body.classList.remove('semBusca'); $('#q').focus({ preventScroll: true }); };
}

// ---------- palco: cada produto com o seu jeito de mexer
const palco = $('#palco'), tela = $('#quadros'), cx = tela.getContext('2d'), camadas = $('#camadas'), toques = $('#toques'), ctr = $('#e-controles'), diz = t => { $('#e-diz').textContent = t; };
const N = 20, Q = []; let atual = '', escolha = { sofa3: 'areia' }, aberta = 0, alvo = 0, rodando = false;
const botao = (t, f, on) => el('button', { type: 'button', className: 'tam', 'aria-pressed': !!on, onclick: f }, t);
function desenha() { let i = Math.round(aberta * N); while (i > 0 && !(Q[i] && Q[i].pronto)) i--; if (Q[i] && Q[i].pronto) cx.drawImage(Q[i], 0, 0, 960, 1160); }
function anda() { if (rodando) return; rodando = true; const f = () => { const d = alvo - aberta; aberta += d * .12; if (Math.abs(d) < .004) { aberta = alvo; rodando = false; } desenha(); if (rodando) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function carregaPortas() { if (Q.length) return; for (let i = 0; i <= N; i++) { const im = new Image(); im.onload = () => im.decode().catch(() => {}).then(() => { im.pronto = true; if (atual === 'geladeira') desenha(); }); im.src = `assets/palco2/g${String(i).padStart(2, '0')}.webp`; Q.push(im); } }
const camada = (n, c = '') => el('img', { src: `assets/palco2/${n}.webp`, alt: '', className: c, draggable: false });
const BOCAS = [[.36, .395], [.656, .38], [.33, .33], [.605, .31], [.494, .353]];
const CENA = {
  geladeira() {
    carregaPortas(); tela.hidden = false; aberta = alvo = 0; desenha(); $('#dica').textContent = 'Arraste para os lados para abrir';
    const b = botao('Abrir as portas', () => { alvo = alvo > .5 ? 0 : 1; pinta(); anda(); }), pinta = () => { const a = alvo > .5; b.textContent = a ? 'Fechar as portas' : 'Abrir as portas'; diz(a ? 'Três prateleiras de vidro, duas gavetas e porta-garrafas dos dois lados.' : 'O que você usa todo dia fica na altura dos olhos. O freezer é o gavetão de baixo.'); };
    ctr.append(b); pinta(); CENA.solta = pinta;
  },
  fogao() {
    const on = new Set(); let forno = false; camadas.append(camada('f0')); const im = BOCAS.map((_, i) => camadas.appendChild(camada('b' + i, 'fogo'))), fo = camadas.appendChild(camada('b5', 'fogo')); $('#dica').textContent = 'Toque nas bocas para acender';
    const bs = BOCAS.map(([x, y], i) => toques.appendChild(el('button', { type: 'button', style: `left:${x * 100}%;top:${y * 100}%`, 'aria-label': `Boca ${i + 1}`, 'aria-pressed': false, onclick: () => { on.has(i) ? on.delete(i) : on.add(i); pinta(); } })));
    const t = botao('Acender tudo', () => { on.size ? on.clear() : BOCAS.forEach((_, i) => on.add(i)); pinta(); }), f = botao('Ligar o forno', () => { forno = !forno; pinta(); });
    const pinta = () => { im.forEach((e, i) => e.classList.toggle('on', on.has(i))); bs.forEach((b, i) => b.setAttribute('aria-pressed', on.has(i))); fo.classList.toggle('on', forno); t.textContent = on.size ? 'Apagar as bocas' : 'Acender tudo'; f.textContent = forno ? 'Desligar o forno' : 'Ligar o forno'; t.setAttribute('aria-pressed', !!on.size); f.setAttribute('aria-pressed', forno); if (on.size) $('#dica').textContent = ''; diz(on.size ? `${on.size} de 5 bocas ${on.size === 1 ? 'acesa' : 'acesas'}. A do meio é a maior, para a panela de pressão.` : 'Cinco bocas em mesa de vidro, fácil de limpar.'); };
    ctr.append(t, f); pinta();
  },
  tv() {
    const ts = ['43', '50', '55', '65', '75'], im = Object.fromEntries(ts.map(t => [t, camadas.appendChild(camada('t' + t, 'troca'))]));
    const vai = t => { escolha.tv = t; ts.forEach(x => im[x].classList.toggle('on', x === t)); const d = t * .0254; diz(`Fica boa com o sofá entre ${(d * 1.2).toFixed(1).replace('.', ',')} e ${(d * 1.9).toFixed(1).replace('.', ',')} m da tela. O rack da foto tem 1,80 m.`); valor(); };
    const g = el('div', { className: 'opcoes' }); opcoes(g, ts, escolha.tv, vai); ctr.append(g); vai(escolha.tv);
  },
  sofa3() {
    const cs = por('sofa3').cores, im = Object.fromEntries(cs.map(c => [c, camadas.appendChild(camada('s-' + c, 'troca'))]));
    const vai = c => { escolha.sofa3 = c; cs.forEach(x => im[x].classList.toggle('on', x === c)); diz(`${C[c][0]}. 2,20 m de largura, três pessoas sem aperto.`); valor(); };
    const g = el('div', { className: 'opcoes' }); opcoes(g, cs, escolha.sofa3, vai); ctr.append(g); vai(escolha.sofa3);
  }
};
const valor = () => { $('#e-preco').textContent = reais(preco(por(atual), escolha[atual])); };
function mexe(id) {
  if (atual === id) return; atual = id; CENA.solta = null; escolha[id] ??= por(id).cores[0]; tela.hidden = true; camadas.replaceChildren(); toques.replaceChildren(); ctr.replaceChildren(); $('#dica').textContent = ''; palco.dataset.p = id;
  $('#abas').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); $('#e-nome').textContent = por(id).nome; CENA[id](); valor();
}
$('#abas').append(...[['geladeira', 'Geladeira'], ['fogao', 'Fogão'], ['tv', 'TV'], ['sofa3', 'Sofá']].map(([id, n]) => { const b = el('button', { type: 'button', onclick: () => mexe(id) }, n); b.dataset.id = id; return b; }));
{ // arrastar abre a geladeira
  let x0 = null, a0 = 0; palco.addEventListener('pointerdown', e => { if (atual !== 'geladeira') return; x0 = e.clientX; a0 = aberta; palco.setPointerCapture(e.pointerId); });
  palco.addEventListener('pointermove', e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 4) $('#dica').textContent = ''; alvo = Math.max(0, Math.min(1, a0 + (a0 > .5 ? -Math.abs(d) : Math.abs(d)) / (palco.clientWidth * .42))); anda(); });
  const solta = e => { if (x0 === null) return; const parado = Math.abs(e.clientX - x0) < 5; x0 = null; alvo = parado && e.type === 'pointerup' ? (a0 > .5 ? 0 : 1) : alvo > .5 ? 1 : 0; anda(); CENA.solta && CENA.solta(); }; palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);
}
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); if (!atual) mexe('geladeira'); } }, { rootMargin: '600px' }).observe($('#experimente'));
$('#e-pede').onclick = () => { poe(atual, escolha[atual]); recado('Adicionado ao pedido'); };

// ---------- loja: departamentos, categorias, prateleira, busca, filtro e ordem
const TIPOS = { sofas: ['Sofás', 'sofaverde', 'sofa3', 'sofa2', 'poltrona'], tv: ['TVs', 'tv'], geladeira: ['Geladeiras', 'geladeira2', 'geladeira'], fogao: ['Fogões', 'fogao4', 'fogao', 'microondas'], camas: ['Camas', 'cama2', 'cama', 'criado'], roupeiro: ['Guarda-roupas', 'roupeiro4', 'guardaroupa'], mesas: ['Mesas e cadeiras', 'jantar2', 'jantar', 'cadeira', 'centro', 'escrivaninha'], lavar: ['Lavadoras', 'lavadora2', 'lavadora'], ar: ['Ar-condicionado', 'ar'], estantes: ['Racks e estantes', 'rack', 'estante'] };
const DEPS = { '': 'Tudo', sala: 'Sala', cozinha: 'Cozinha', quarto: 'Quarto', ele: 'Eletros' }, menor = m => m.precos ? Math.min(...Object.values(m.precos)) : m.preco || 0;
const limpo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), V = { f: '', q: '', o: '' };
const texto = (m, tudo) => ' ' + limpo([m.nome, tudo ? m.texto : '', window.AMBIENTES[m.amb], m.ele ? 'eletro eletrodomestico' : 'movel', m.id === 'tv' ? 'televisao televisor smart' : '', TIPOS.roupeiro.includes(m.id) ? 'roupeiro armario' : '', TIPOS.lavar.includes(m.id) ? 'maquina de lavar' : '', TIPOS.geladeira.includes(m.id) ? 'refrigerador' : '', ...Object.entries(TIPOS).filter(([, t]) => t.includes(m.id)).map(([, t]) => t[0]), ...m.cores.map(c => C[c][0])].join(' ').replace(/-/g, ' '));
const cartao = m => {
  const bol = m.cores.filter(c => C[c][1]), abreF = () => ficha(m.id);
  return el('article', { className: 'item' }, el('button', { type: 'button', className: 'q', 'aria-label': `Ver ${m.nome}`, onclick: abreF }, el('img', { loading: 'lazy', decoding: 'async', width: 900, height: 900, alt: '', src: foto(m.id, m.cores[0]) })),
    el('div', { className: 'i-t' }, el('strong', {}, m.nome), el('span', { className: 'bol', 'aria-label': m.precos ? '5 tamanhos' : `${bol.length} ${bol.length === 1 ? 'cor' : 'cores'}` }, ...(m.precos ? ['43 a 75 polegadas'] : bol.map(c => el('i', { style: `--c:${C[c][1]}` })))), el('span', { className: 'v' }, m.precos ? el('small', {}, 'a partir de ') : '', menor(m) ? reais(menor(m)) : el('em', {}, SEM))),
    el('button', { type: 'button', className: 'mais', 'aria-label': m.precos ? `Escolher tamanho de ${m.nome}` : `Adicionar ${m.nome} ao pedido`, onclick: () => { if (m.precos) return abreF(); poe(m.id, m.cores[0]); recado(`${m.nome} no pedido`); } }, '+'));
};
function lista() {
  const t = TIPOS[V.f], ps = limpo(V.q).split(/\s+/).filter(Boolean).map(p => p.length > 3 ? p.replace(/(oes|ao)$/, '').replace(/s$/, '').replace(/[ao]$/, '') : p);
  let l = M.filter(m => (!V.f || (t ? t.includes(m.id) : V.f === 'ele' ? m.ele : m.amb === V.f)) && ps.every(p => texto(m).includes(' ' + p)));
  if (!l.length && ps.length) l = M.filter(m => ps.every(p => texto(m, true).includes(' ' + p)));
  if (V.o) l = [...l].sort((a, b) => !menor(a) - !menor(b) || (menor(a) - menor(b)) * (V.o === 'menor' ? 1 : -1)); // sem preço vai para o fim
  $('#t-prod').textContent = V.q ? `Busca: ${V.q}` : t ? t[0] : V.f ? DEPS[V.f] : 'Todos os produtos';
  $('#achados').textContent = l.length ? `${l.length} ${l.length === 1 ? 'produto' : 'produtos'}` : 'Nenhum produto com esse nome. Tente outra palavra ou fale com a loja.';
  $('#grade').replaceChildren(...l.map(cartao)); document.querySelectorAll('#filtro button, #deps button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === V.f && !V.q));
}
const irProdutos = () => $('#produtos').scrollIntoView();
function filtra(f, vai) { V.f = f; V.q = ''; $('#q').value = ''; lista(); if (vai) irProdutos(); }
const chips = vai => Object.entries(DEPS).map(([k, n]) => { const b = el('button', { type: 'button', onclick: () => filtra(k, vai) }, n); b.dataset.f = k; return b; });
$('#filtro').append(...chips(false)); $('#deps').append(...chips(true), el('a', { href: '#experimente' }, 'Experimente'), el('a', { href: '#contato' }, 'Contato'));
$('#cats').append(...Object.entries(TIPOS).map(([k, t]) => el('button', { type: 'button', className: 'cat', onclick: () => filtra(k, true) }, el('img', { src: foto(t[1], por(t[1]).cores[0]), alt: '', width: 900, height: 900, loading: 'lazy', decoding: 'async' }), t[0])));
// carrossel: anda um cartão por vez, sem fim; para com o dedo, com o mouse em cima, no botão e fora da tela
{
  const R = $('#roda'), B = $('#pausa'), G = [['sofas', 'Sofás', 'sofa', '#ffcc10', 1], ['geladeira', 'Geladeiras', 'geladeira', '#d3131f'], ['tv', 'TVs', 'tv', '#f3e4dd', 1], ['fogao', 'Fogões', 'fogao', '#ffcc10', 1], ['camas', 'Camas', 'cama', '#780812'], ['roupeiro', 'Guarda-roupas', 'roupeiro', '#f3e4dd', 1], ['lavar', 'Lavadoras', 'lavadora', '#d3131f']];
  const faz = extra => G.map(([f, n, im, cor, esc]) => { const b = el('button', { type: 'button', className: 'cd' + (esc ? ' esc' : ''), style: `--f:${cor}`, onclick: () => filtra(f, true) }, el('strong', {}, n), el('img', { src: `assets/carrossel/${im}.webp`, alt: '', draggable: false, decoding: 'async' })); if (extra) { b.tabIndex = -1; b.setAttribute('aria-hidden', true); } return b; });
  R.append(...faz(1), ...faz(0), ...faz(1)); let para = calmo, dedo = false, visto = false, anim = 0, solto = 0;
  const passo = () => R.children[1].offsetLeft - R.children[0].offsetLeft, volta = () => passo() * G.length;
  const arruma = () => { const v = volta(); if (R.scrollLeft < v * .5) R.scrollLeft += v; else if (R.scrollLeft >= v * 1.5) R.scrollLeft -= v; };
  const anda = () => { arruma(); const a = R.scrollLeft, p = passo(), z = Math.round(a / p + 1) * p, t0 = performance.now(); R.style.scrollSnapType = 'none'; cancelAnimationFrame(anim); const f = t => { const k = Math.min(1, (t - t0) / 800), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; R.scrollLeft = a + (z - a) * e; if (k < 1) anim = requestAnimationFrame(f); else { anim = 0; R.style.scrollSnapType = ''; } }; anim = requestAnimationFrame(f); };
  const segura = () => { dedo = true; cancelAnimationFrame(anim); anim = 0; R.style.scrollSnapType = ''; }, solta = () => { dedo = false; solto = Date.now(); };
  R.addEventListener('touchstart', segura, { passive: true }); R.addEventListener('touchend', solta); R.addEventListener('touchcancel', solta); R.addEventListener('wheel', () => { segura(); solta(); }, { passive: true });
  let mouse = false; R.addEventListener('pointerenter', e => { mouse = e.pointerType === 'mouse'; }); R.addEventListener('pointerleave', () => { mouse = false; });
  const pinta = () => { B.classList.toggle('parado', para); B.setAttribute('aria-label', para ? 'Passar o carrossel' : 'Parar o carrossel'); }; B.onclick = () => { para = !para; pinta(); if (!para) anda(); }; pinta();
  new IntersectionObserver(e => { visto = e[0].isIntersecting; }, { threshold: .3 }).observe(R);
  const inicio = () => { R.scrollLeft = volta(); }; inicio(); addEventListener('resize', inicio);
  setInterval(() => { if (!para && !dedo && !mouse && visto && !document.hidden && !R.querySelector(':focus-visible') && Date.now() - solto > 2500) anda(); }, 2600);
}
$('#p-ele').append(...M.filter(m => m.ele).map(cartao));
document.querySelectorAll('.setas button').forEach(b => b.onclick = () => { const f = b.closest('section').querySelector('.fila'); f.scrollBy({ left: b.dataset.d * f.clientWidth * .8, behavior: calmo ? 'auto' : 'smooth' }); });
$('#ordem').onchange = e => { V.o = e.target.value; lista(); };
$('#q').oninput = e => { V.q = e.target.value.trim(); V.f = ''; lista(); if (V.q && Math.abs($('#produtos').getBoundingClientRect().top) > innerHeight * .5) $('#produtos').scrollIntoView({ behavior: 'instant' }); };
$('#busca').onsubmit = e => { e.preventDefault(); $('#q').blur(); irProdutos(); }; lista();

// ---------- pedido (fica guardado no aparelho)
let ped = []; try { ped = JSON.parse(localStorage.center || '[]').filter(i => por(i.id) && C[i.cor] && i.q > 0); } catch {}
const soma = () => ped.reduce((s, i) => s + preco(por(i.id), i.cor) * i.q, 0);
const semPreco = () => ped.some(i => !preco(por(i.id), i.cor)), textoTotal = () => !soma() ? 'Preço a consultar com a loja' : `Total ${reais(soma())}${semPreco() ? ', mais os itens a consultar' : ''}`;
function guarda() { try { localStorage.center = JSON.stringify(ped); } catch {} const n = ped.reduce((s, i) => s + i.q, 0); document.querySelectorAll('.conta').forEach(e => { e.textContent = n; }); document.querySelectorAll('.abre-pedido').forEach(b => b.setAttribute('aria-label', `Ver pedido, ${n} ${n === 1 ? 'item' : 'itens'}`)); }
function poe(id, cor) { const i = ped.find(i => i.id === id && i.cor === cor); i ? i.q++ : ped.push({ id, cor, q: 1 }); guarda(); }
function mostra() {
  const v = !ped.length; $('#p-lista').replaceChildren(...ped.map(i => { const m = por(i.id), n = d => () => { i.q += d; if (i.q < 1) ped = ped.filter(x => x !== i); guarda(); mostra(); }; return el('li', {}, el('img', { src: foto(i.id, i.cor, 1), alt: '' }), el('div', {}, m.nome, el('small', {}, C[i.cor][0]), el('small', {}, valorDe(preco(m, i.cor) * i.q))), el('div', { className: 'qtd' }, el('button', { type: 'button', 'aria-label': 'Tirar um', onclick: n(-1) }, '−'), String(i.q), el('button', { type: 'button', 'aria-label': 'Mais um', onclick: n(1) }, '+'))); }));
  $('#p-total').textContent = v ? 'Nada aqui ainda. Escolha um produto.' : textoTotal(); $('#p-envia').hidden = $('#p-nota').hidden = v;
}
const abre = d => { if (!d.open) d.showModal(); document.body.classList.add('preso'); };
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.fecha').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }); d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) document.body.classList.remove('preso'); }); });
document.querySelectorAll('.abre-pedido').forEach(b => b.onclick = () => { mostra(); abre($('#pedido')); });
$('#p-envia').onclick = () => open(zap(`Olá! Montei este pedido no site da ${L.nome}:\n\n` + ped.map(i => `${i.q}x ${por(i.id).nome} (${C[i.cor][0]}), ${preco(por(i.id), i.cor) ? reais(preco(por(i.id), i.cor) * i.q) : 'preço a consultar'}`).join('\n') + `\n\n${soma() ? 'Total no site: ' + reais(soma()) + (semPreco() ? ' (sem os itens a consultar)' : '') : 'Quero saber os preços.'}\n\nPode confirmar preço, prazo e entrega?`), '_blank', 'noopener');
guarda();

// ---------- ficha
let F = null;
function passa() {
  const m = F.m, w = +$('#f-porta').value / 100, p = $('#f-passa'); $('#v-porta').textContent = cm(w); const menor = a => Math.min(m.p, a, m.l), livre = w - .02, s = menor(m.a), s2 = Math.min(s, m.a - (m.pes || 0));
  p.textContent = m.desmonta ? 'Sim. Vai desmontado e é montado no lugar.' : s <= livre ? `Sim, e ainda sobram ${cm(livre - s)}.` : s2 <= livre ? `Sim, tirando os pés. Sobram ${cm(livre - s2)}.` : `Não passa inteiro: faltam ${cm(s2 - livre)}. Fale com a loja antes de comprar.`;
}
const medida = (m, c) => m.precos ? [c * .0254 * .8716 + .012, .24, c * .0254 * .4903 + .09] : [m.l, m.p, m.a];
function ficha(id) {
  const m = por(id); F = { m, cor: m.cores[0], n: 0 };
  const pinta = () => { const c = F.cor; $('#f-img').src = foto(id, c, 0, F.n); $('#f-img').alt = `${m.nome}, ${C[c][0]}${m.vistas ? ', ' + m.vistas[F.n].toLowerCase() : ''}`; $('#f-preco').textContent = valorDe(preco(m, c)); $('#f-vistas').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === F.n)); $('#f-med').hidden = !m.l && !m.precos; if ($('#f-med').hidden) return; $('#f-med').replaceChildren(...['Largura', 'Profundidade', 'Altura'].map((n, i) => el('div', {}, el('dt', {}, n), el('dd', {}, met(medida(m, c)[i]))))); };
  F.vai = n => { F.n = n; pinta(); }; $('#ficha').classList.toggle('galeria', !!m.vistas); $('#f-vistas').replaceChildren(...(m.vistas || []).map((n, i) => el('button', { type: 'button', onclick: () => F.vai(i) }, el('img', { src: foto(id, F.cor, 1, i), alt: '', width: 160, height: 160 }), n))); (m.vistas || []).slice(1).forEach((_, i) => { new Image().src = foto(id, F.cor, 0, i + 1); });
  $('#f-nome').textContent = m.nome; $('#f-desc').textContent = m.texto; opcoes($('#f-cores'), m.precos ? ['43', '50', '55', '65', '75'] : m.cores, F.cor, c => { F.cor = c; pinta(); }); pinta();
  $('#f-bloco-porta').hidden = !m.l || Math.min(m.l, m.p, m.a) < .45; if (!$('#f-bloco-porta').hidden) passa(); $('#f-palco').hidden = !m.palco; abre($('#ficha')); $('#ficha').scrollTop = 0;
}
{ let x0 = 0; const im = $('#f-img'); im.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); im.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0, t = F.m.vistas ? F.m.vistas.length : 0; if (t && Math.abs(d) > 40) F.vai((F.n + (d < 0 ? 1 : t - 1)) % t); }); }
$('#f-porta').oninput = passa; $('#f-pede').onclick = () => { poe(F.m.id, F.cor); recado('Adicionado ao pedido'); $('#ficha').close(); };
$('#f-palco').onclick = () => { const { m, cor } = F; $('#ficha').close(); if (atual === m.id) atual = ''; escolha[m.id] = cor; mexe(m.id); $('#experimente').scrollIntoView(); };
$('#fale').href = zap(L.recado); $('#aviso').textContent = L.exemplo ? 'Site em preparação: fotos ilustrativas, preços e medidas de exemplo.' : '';
