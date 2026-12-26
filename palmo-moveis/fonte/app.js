// Página: abertura, catálogo, ficha e pedido. A sala em 3D fica em sala3d.js e só carrega quando chega perto.
const $ = s => document.querySelector(s), M = window.MOVEIS, C = window.CORES, L = window.LOJA, por = id => M.find(m => m.id === id);
const reais = v => 'R$ ' + v.toLocaleString('pt-BR'), met = v => v.toFixed(2).replace('.', ',') + ' m', cm = v => Math.round(v * 100) + ' cm';
const foto = (id, cor, mini) => `assets/fotos/${id}-${cor}${mini ? '-m' : ''}.webp`, zap = t => `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(t)}`;
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const k in a) k in e && k !== 'style' ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...f); return e; };
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tRec; const recado = t => { const r = $('#recado'); r.textContent = t; r.classList.add('vem'); clearTimeout(tRec); tRec = setTimeout(() => r.classList.remove('vem'), 2600); };
function tintas(alvo, cores, atual, muda) { alvo.replaceChildren(...cores.map(c => el('button', { type: 'button', style: `--c:${C[c][1]}`, title: C[c][0], 'aria-label': C[c][0], 'aria-pressed': c === atual, onclick: e => { alvo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); muda(c); } }))); }

// ---------- abertura: a sala se monta, depois dá para mexer nela
{
  const pal = $('#palco'), A = $('#fundo-a'), B = $('#fundo-b'), V = $('#filme'), sec = $('#inicio'), mq = matchMedia('(max-aspect-ratio: 1/1)');
  let cor = 'vinho', noite = false, fim = false, vez = 0;
  const modo = () => mq.matches ? 'cel' : 'pc', arq = () => `assets/sala/${modo()}-${cor}-${noite ? 'noite' : 'dia'}.webp`;
  const PT = { pc: { sofa3: [52.7, 60], poltrona: [80.4, 65.9], centro: [51.6, 73], estante: [23, 50.4], cota: [37.4, 30.8, 81.5] }, cel: { sofa3: [49.4, 62.5], poltrona: [94, 68], centro: [46.6, 70.8], cota: [17, 64.8, 78.6] } };
  const pontos = () => { const p = PT[modo()], c = p.cota; $('#pontos').replaceChildren(el('div', { className: 'cota', style: `left:${c[0]}%;width:${c[1]}%;top:${c[2]}%` }, el('b', {}, '2,20 m')), ...Object.keys(p).filter(k => k !== 'cota').map(k => el('button', { type: 'button', style: `left:${p[k][0]}%;top:${p[k][1]}%`, 'aria-label': 'Ver ' + por(k).nome, onclick: () => ficha(k, k === 'sofa3' ? cor : null) }, el('span', {}, por(k).nome)))); };
  const pronto = () => { if (fim) return; fim = true; V.classList.add('fim'); sec.classList.add('pronto'); setTimeout(() => V.remove(), 500); ['dia', 'noite'].forEach(h => { new Image().src = `assets/sala/${modo()}-vinho-${h}.webp`; }); };
  const troca = async () => { const n = ++vez, i = new Image(); i.src = arq(); try { await i.decode(); } catch { return; } if (n !== vez) return; B.hidden = false; B.src = i.src; await B.decode().catch(() => {}); B.classList.add('vem'); setTimeout(async () => { if (n !== vez) return; A.src = B.src; await A.decode().catch(() => {}); if (n !== vez) return; B.style.transition = 'none'; B.classList.remove('vem'); B.offsetWidth; B.style.transition = ''; }, calmo ? 30 : 600); };
  A.src = arq(); pontos(); mq.addEventListener('change', () => { A.src = arq(); B.classList.remove('vem'); pontos(); pronto(); });
  tintas($('#cor-sofa'), por('sofa3').cores, cor, c => { cor = c; troca(); });
  $('#luz').onclick = () => { noite = !noite; $('#luz').textContent = noite ? 'Apagar a luz' : 'Acender a luz'; $('#luz').setAttribute('aria-pressed', noite); sec.classList.toggle('noite', noite); document.body.classList.toggle('noite', noite); troca(); };
  if (calmo || scrollY > 200) pronto();
  else { V.poster = `assets/sala/${modo()}-vazia.webp`; V.src = `assets/sala/${modo()}.mp4`; V.onended = pronto; V.onerror = pronto; let andou = false; V.ontimeupdate = () => { andou = true; }; const p = V.play(); p && p.catch(pronto); setTimeout(() => { if (!andou) pronto(); }, 4500); setTimeout(pronto, 9000); }
}
addEventListener('scroll', () => $('#topo').classList.toggle('solido', scrollY > $('#inicio').offsetHeight - 70), { passive: true });

// ---------- catálogo
const grade = $('#grade');
function lista(amb) { grade.classList.toggle('so', !!amb); grade.replaceChildren(...M.filter(m => !amb || m.amb === amb).map(m => el('button', { type: 'button', className: 'item', onclick: () => ficha(m.id) }, el('span', { className: 'q' }, el('img', { loading: 'lazy', decoding: 'async', width: 900, height: 900, alt: '', src: foto(m.id, m.cores[0]) })), el('span', {}, el('strong', {}, m.nome), el('span', {}, el('b', { style: 'font-weight:560' }, reais(m.preco)), document.createTextNode(met(m.l) + ' de largura')))))); }
$('#filtro').append(...[['', 'Todos'], ...Object.entries(window.AMBIENTES)].map(([k, n]) => el('button', { type: 'button', 'aria-pressed': !k, onclick: e => { $('#filtro').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); lista(k); } }, n)));
lista('');

// ---------- pedido (fica guardado no aparelho)
let ped = []; try { ped = JSON.parse(localStorage.palmo || '[]').filter(i => por(i.id) && C[i.cor] && i.q > 0); } catch {}
function guarda() { try { localStorage.palmo = JSON.stringify(ped); } catch {} const n = ped.reduce((s, i) => s + i.q, 0); $('#conta').textContent = n; $('#abre-pedido').setAttribute('aria-label', `Ver pedido, ${n} ${n === 1 ? 'móvel' : 'móveis'}`); }
function poe(id, cor, q = 1) { const i = ped.find(i => i.id === id && i.cor === cor); i ? i.q += q : ped.push({ id, cor, q }); guarda(); }
function mostra() {
  const v = !ped.length; $('#p-lista').replaceChildren(...ped.map(i => { const m = por(i.id), n = d => () => { i.q += d; if (i.q < 1) ped = ped.filter(x => x !== i); guarda(); mostra(); }; return el('li', {}, el('img', { src: foto(i.id, i.cor, 1), alt: '' }), el('div', {}, m.nome, el('small', {}, C[i.cor][0]), el('small', {}, reais(m.preco * i.q))), el('div', { className: 'qtd' }, el('button', { type: 'button', 'aria-label': 'Tirar um', onclick: n(-1) }, '−'), String(i.q), el('button', { type: 'button', 'aria-label': 'Mais um', onclick: n(1) }, '+'))); }));
  $('#p-total').textContent = v ? 'Nada aqui ainda. Escolha um móvel ou monte a sua sala.' : 'Total ' + reais(ped.reduce((s, i) => s + por(i.id).preco * i.q, 0)); $('#p-envia').hidden = $('#p-nota').hidden = v;
}
const abre = d => { if (!d.open) d.showModal(); document.body.classList.add('preso'); };
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.fecha').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }); d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) document.body.classList.remove('preso'); }); });
$('#abre-pedido').onclick = () => { mostra(); abre($('#pedido')); };
$('#p-envia').onclick = () => { const s = window.salaMedida; open(zap(`Olá! Montei este pedido no site da ${L.nome}:\n\n` + ped.map(i => `${i.q}x ${por(i.id).nome} (${C[i.cor][0]}), ${reais(por(i.id).preco * i.q)}`).join('\n') + `\n\nTotal no site: ${reais(ped.reduce((t, i) => t + por(i.id).preco * i.q, 0))}` + (s ? `\nMeu cômodo mede ${met(s[0])} x ${met(s[1])}.` : '') + '\n\nPode confirmar preço, prazo e entrega?'), '_blank', 'noopener'); };
guarda();

// ---------- ficha do móvel
let F = null, giro = null;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
const temAR = droid || (ios && document.createElement('a').relList.supports('ar'));
function passa() {
  const m = F.m, w = +$('#f-porta').value / 100, p = $('#f-passa'); $('#v-porta').textContent = cm(w);
  const menor = a => Math.min(m.p, a, Math.max(m.p, a) <= 2.05 ? 9 : 9, m.l > 2.05 ? 9 : m.l), livre = w - .02, s = menor(m.a), s2 = menor(m.a - (m.pes || 0));
  p.textContent = m.desmonta ? 'Sim. Este vai desmontado e é montado no lugar.' : s <= livre ? `Sim, e ainda sobram ${cm(livre - s)}.` : s2 <= livre ? `Sim, tirando os pés. Sobram ${cm(livre - s2)}.` : `Não passa inteiro: faltam ${cm(s2 - livre)}. Fale com a loja antes de comprar.`;
}
function para() { if (giro) { giro.fim(); giro = null; } $('#f-tela').hidden = true; $('#f-gira').hidden = false; $('#f-gira').textContent = 'Girar em 3D'; }
function ficha(id, cor) {
  const m = por(id); para(); F = { m, cor: cor || m.cores[0] };
  const pinta = () => { $('#f-img').src = foto(id, F.cor); $('#f-img').alt = `${m.nome}, ${C[F.cor][0]}`; $('#f-cor').textContent = C[F.cor][0]; if (giro) giro.troca(id, F.cor); };
  $('#f-nome').textContent = m.nome; $('#f-preco').textContent = reais(m.preco); $('#f-desc').textContent = m.texto; tintas($('#f-cores'), m.cores, F.cor, c => { F.cor = c; pinta(); }); pinta();
  $('#f-med').replaceChildren(...[['Largura', m.l], ['Profundidade', m.p], ['Altura', m.a]].map(([n, v]) => el('div', {}, el('dt', {}, n), el('dd', {}, met(v)))));
  passa(); $('#f-ar').hidden = !temAR; abre($('#ficha')); $('#ficha').scrollTop = 0;
}
$('#ficha').addEventListener('close', para); $('#f-porta').oninput = passa;
$('#f-pede').onclick = () => { poe(F.m.id, F.cor); recado('Adicionado ao pedido'); $('#ficha').close(); };
$('#f-sala').onclick = async () => { const { m, cor } = F; $('#ficha').close(); $('#monte').scrollIntoView(); const s = await sala(); s && s.poe(m.id, cor); };
$('#f-gira').onclick = async () => { const b = $('#f-gira'), f = F; b.textContent = 'Carregando…'; try { const m = await modulo(); if (F !== f || !$('#ficha').open) return; $('#f-tela').hidden = false; giro = m.gira($('#f-tela')); await giro.troca(f.m.id, f.cor); b.hidden = true; } catch (e) { console.error(e); para(); recado('O 3D não abriu neste aparelho'); } };
$('#f-ar').onclick = async () => {
  const u = new URL(`assets/3d/${F.m.id}-${F.cor}.glb`, location.href).href;
  if (droid) { location.href = `intent://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(u)}&mode=ar_preferred&resizable=false&title=${encodeURIComponent(F.m.nome)}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(location.href.split('#')[0])};end;`; return; }
  const b = $('#f-ar'), t = b.textContent;
  if (b.pronto === F.m.id + F.cor) { b.link.click(); return; }
  b.textContent = 'Preparando…'; try { const f = F, m = await modulo(), url = URL.createObjectURL(await m.usdz(f.m.id, f.cor)); const a = el('a', { rel: 'ar', href: url }); a.append(el('img', { alt: '' })); a.download = f.m.id + '.usdz'; b.link = a; b.pronto = f.m.id + f.cor; a.click(); } catch (e) { console.error(e); recado('Não abriu a câmera neste aparelho'); } b.textContent = t;
};

// ---------- sala em 3D
let mod, inst; const modulo = () => mod || (mod = import('./sala3d.js'));
const sala = () => inst || (inst = modulo().then(m => m.sala({ M, C, por, foto, reais, met, cm, tintas, recado, pede: l => { l.forEach(i => poe(i.id, i.cor)); mostra(); abre($('#pedido')); } })).catch(e => { console.error(e); $('#espera').textContent = 'Este aparelho não abriu o 3D. Você pode ver as medidas de cada móvel logo abaixo.'; return null; }));
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); sala(); } }, { rootMargin: '500px' }).observe($('#monte'));
$('#fale').href = zap(L.recado); $('#aviso').textContent = L.exemplo ? 'Site em preparação: nomes, preços e medidas são de exemplo.' : '';
