(() => {
  const L = window.LOJA, P = L.perfumes;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const real = v => "R$ " + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const zap = t => `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(t)}`;
  const porId = id => P.find(p => p.id === id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOMES = { masculino: "Masculino", feminino: "Feminino", arabe: "Árabe" };
  const bolsa = '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';

  /* ---------- painéis ---------- */
  function abrirPainel(id) { $(id).hidden = false; document.body.style.overflow = "hidden"; }
  function fecharPainel(el) { el.hidden = true; if (!$$(".painel").some(p => !p.hidden)) document.body.style.overflow = ""; }
  $$(".painel").forEach(p => p.addEventListener("click", e => { if (e.target.closest("[data-fechar]")) fecharPainel(p); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") $$(".painel").forEach(p => !p.hidden && fecharPainel(p)); });

  /* ---------- topo: troca de perfume ---------- */
  const T = (L.topo || P.map(p => p.id)).map(porId).filter(p => p && p.cena);
  const cenas = $("#cenas"), pontos = $("#pontos"), hero = $("#inicio"), info = $("#infoPerfume");
  const fotos = [...new Set(T.map(p => p.cena.foto))];
  cenas.innerHTML = fotos.map(f => `<div class="cena" data-foto="${f}"><img data-src="${f}" alt="" draggable="false"></div>`).join("");
  const carregar = p => { const im = cenas.querySelector(`.cena[data-foto="${p.cena.foto}"] img`); if (im && !im.src) im.src = im.dataset.src; };
  pontos.innerHTML = T.map(p => `<button aria-label="Ver ${esc(p.nome)}"></button>`).join("");
  const pt = $$("button", pontos);
  let atual = -1, movendo = 0;
  // câmera: centraliza o frasco escolhido, sem deixar borda vazia
  function enquadrar(img, c, comAnim) {
    if (!img.naturalWidth) { img.onload = () => enquadrar(img, c, false); return; }
    const box = cenas.getBoundingClientRect(), W = box.width, H = box.height;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const [ax, aw] = c.area || [0, 1];
    const base = Math.max(W / (iw * aw), H / ih);           // a foto de verdade cobre a tela
    const z = c.zoom || 1, sw = iw * base * z, sh = ih * base * z;
    const px = (ax + aw * c.x / 100) * iw * base * z, py = (c.y / 100) * ih * base * z;
    const tx = Math.min(0, Math.max(W - sw, W / 2 - px));
    const ty = Math.min(0, Math.max(H - sh, H / 2 - py));
    if (!comAnim) img.style.transition = "none";
    img.style.width = iw * base + "px"; img.style.height = ih * base + "px";
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
    if (!comAnim) { void img.offsetWidth; img.style.transition = ""; }
  }
  addEventListener("resize", () => { const p = T[atual]; if (p) enquadrar($(".cena.on img", cenas), p.cena, false); });
  function ir(i) {
    i = (i + T.length) % T.length;
    if (i === atual) return;
    const p = T[i], c = p.cena, primeira = atual < 0;
    const el = cenas.querySelector(`.cena[data-foto="${c.foto}"]`);
    carregar(p); [1, -1, 2].forEach(d => carregar(T[(i + d + T.length) % T.length]));
    $$(".cena", cenas).forEach(x => x.classList.toggle("on", x === el));
    enquadrar($("img", el), c, !primeira);
    if (!primeira) { hero.classList.add("movendo"); clearTimeout(movendo); movendo = setTimeout(() => hero.classList.remove("movendo"), 700); }
    $("#iNome").textContent = p.nome;
    $("#iTipo").textContent = `${p.tipo} ${p.ml} ml`;
    $("#iPreco").textContent = real(p.preco);
    info.classList.remove("troca"); void info.offsetWidth; info.classList.add("troca");
    pt.forEach((b, k) => b.classList.toggle("on", k === i));
    atual = i;
  }
  pt.forEach((b, i) => b.onclick = () => ir(i));
  $("#anterior").onclick = () => ir(atual - 1);
  $("#proximo").onclick = () => ir(atual + 1);
  $("#iVer").onclick = () => abrir(T[atual].id);
  let x0 = null, y0 = 0;
  hero.addEventListener("pointerdown", e => { x0 = e.clientX; y0 = e.clientY; });
  hero.addEventListener("pointerup", e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) ir(atual + (dx < 0 ? 1 : -1));
  });
  document.addEventListener("keydown", e => {
    if ($$(".painel").some(x => !x.hidden) || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowLeft") ir(atual - 1);
    if (e.key === "ArrowRight") ir(atual + 1);
  });
  ir(Math.max(0, T.findIndex(p => p.id === L.comecaEm)));

  /* ---------- queridinhos ---------- */
  $("#cartoes").innerHTML = P.filter(p => p.destaque).map(p => `
    <article class="cartao" data-id="${p.id}" tabindex="0">
      <div class="foto"><img src="${p.foto}" alt="Frasco do perfume ${esc(p.nome)}" loading="lazy"></div>
      <div class="info">
        <h3>${esc(p.nome)}</h3>
        <p class="resumo">${esc(p.resumo)}</p>
        <p class="preco">${real(p.preco)}</p>
        <button class="btn-preto" data-comprar="${p.id}">${bolsa}Comprar</button>
      </div>
    </article>`).join("");

  /* ---------- coleção ---------- */
  const TITULOS = { "": "Coleção completa", masculino: "Masculinos", feminino: "Femininos", arabe: "Perfumes árabes" };
  function filtrar(cat) {
    const lista = P.filter(p => !cat || p.categorias.includes(cat));
    $("#tituloColecao").textContent = TITULOS[cat];
    $$("#filtros button").forEach(b => b.classList.toggle("on", b.dataset.cat === cat));
    
    $("#grade").innerHTML = lista.length ? lista.map(p => `
      <article class="item" data-id="${p.id}" tabindex="0">
        <div class="foto"><img src="${p.foto}" alt="Frasco do perfume ${esc(p.nome)}" loading="lazy"></div>
        <h3>${esc(p.nome)}</h3>
        <p class="cats">${p.categorias.map(c => NOMES[c]).join(" · ")}</p>
        <p class="preco">${real(p.preco)}</p>
      </article>`).join("") : `<p class="vazio">Os perfumes desta seção chegam em breve.</p>`;
  }
  $$("#filtros button").forEach(b => b.onclick = () => filtrar(b.dataset.cat));
  $$("[data-cat]").forEach(a => { if (a.tagName === "A") a.addEventListener("click", () => {
    if (a.dataset.cat) filtrar(a.dataset.cat);
    const m = a.closest(".painel"); if (m) fecharPainel(m);
  }); });
  filtrar("");

  // clique nos cartões
  document.addEventListener("click", e => {
    const c = e.target.closest("[data-comprar]");
    if (c) { e.stopPropagation(); adicionar(c.dataset.comprar, 1); abrirPainel("#sacola"); return; }
    const card = e.target.closest(".cartao,.item");
    if (card) abrir(card.dataset.id);
  });
  document.addEventListener("keydown", e => {
    const card = e.target.closest && e.target.closest(".cartao,.item");
    if (card && e.key === "Enter") abrir(card.dataset.id);
  });

  /* ---------- detalhe ---------- */
  let aberto = null, qtd = 1;
  function abrir(id) {
    const p = porId(id); if (!p) return;
    aberto = p; qtd = 1; $("#qtd").textContent = 1;
    $("#mFoto").src = p.foto; $("#mFoto").alt = "Frasco do perfume " + p.nome;
    $("#mTag").textContent = p.categorias.map(c => NOMES[c]).join(" · ");
    $("#mNome").textContent = p.nome;
    $("#mTipo").textContent = `${p.tipo} · ${p.ml} ml`;
    $("#mResumo").textContent = p.resumo;
    $("#mNotas").innerHTML = p.notas ? [["Saída", p.notas.saida], ["Coração", p.notas.coracao], ["Fundo", p.notas.fundo]].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join("") : "";
    preco();
    abrirPainel("#modal");
  }
  function preco() {
    $("#mPreco").textContent = real(aberto.preco * qtd);
    $("#comprarJa").href = zap(`Olá! Quero ${qtd}x ${aberto.nome} (${aberto.tipo} ${aberto.ml} ml) - ${real(aberto.preco * qtd)}. Pagamento: Pix ou cartão.`);
  }
  $("#menos").onclick = () => { if (qtd > 1) { qtd--; $("#qtd").textContent = qtd; preco(); } };
  $("#mais").onclick = () => { qtd++; $("#qtd").textContent = qtd; preco(); };
  $("#addSacola").onclick = () => { adicionar(aberto.id, qtd); fecharPainel($("#modal")); abrirPainel("#sacola"); };

  /* ---------- sacola ---------- */
  let sacola = {};
  try { sacola = JSON.parse(localStorage.getItem("maison_arabe_sacola")) || {}; } catch (e) {}
  function salvar() { try { localStorage.setItem("maison_arabe_sacola", JSON.stringify(sacola)); } catch (e) {} desenhar(); }
  function adicionar(id, q) { sacola[id] = (sacola[id] || 0) + q; salvar(); }
  function desenhar() {
    const ids = Object.keys(sacola).filter(porId);
    const total = ids.reduce((t, id) => t + porId(id).preco * sacola[id], 0);
    $("#contaSacola").textContent = ids.reduce((t, id) => t + sacola[id], 0);
    $("#itensSacola").innerHTML = ids.length ? ids.map(id => {
      const p = porId(id);
      return `<li><img src="${p.foto}" alt=""><div><div class="nome">${esc(p.nome)}</div><small>${sacola[id]} × ${real(p.preco)}</small></div><button class="tirar" data-tirar="${id}">Tirar</button></li>`;
    }).join("") : `<li style="display:block;border:0;color:var(--suave)">Sua sacola está vazia.</li>`;
    $$("[data-tirar]").forEach(b => b.onclick = () => { delete sacola[b.dataset.tirar]; salvar(); });
    $("#totalSacola").textContent = real(total);
    const f = $("#finalizar");
    f.href = zap(`Olá! Quero fazer este pedido:\n${ids.map(id => `• ${sacola[id]}x ${porId(id).nome} (${porId(id).ml} ml) - ${real(porId(id).preco * sacola[id])}`).join("\n")}\nTotal: ${real(total)}\nPagamento: Pix ou cartão.`);
    f.style.pointerEvents = ids.length ? "" : "none"; f.style.opacity = ids.length ? "" : ".45";
  }
  $("#abrirSacola").onclick = () => abrirPainel("#sacola");
  desenhar();

  /* ---------- busca ---------- */
  const campo = $("#campoBusca");
  const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function buscar() {
    const q = norm(campo.value.trim());
    const lista = P.filter(p => !q || norm([p.nome, p.resumo, p.categorias.map(c => NOMES[c]).join(" "), Object.values(p.notas || {}).join(" ")].join(" ")).includes(q));
    $("#resultados").innerHTML = lista.map(p => `<li><button data-ver="${p.id}"><img src="${p.foto}" alt=""><span><strong>${esc(p.nome)}</strong><br><small>${real(p.preco)}</small></span></button></li>`).join("")
      || `<li style="padding:.6rem;color:var(--suave)">Nada encontrado.</li>`;
    $$("[data-ver]").forEach(b => b.onclick = () => { fecharPainel($("#busca")); abrir(b.dataset.ver); });
  }
  $("#abrirBusca").onclick = () => { abrirPainel("#busca"); campo.value = ""; buscar(); setTimeout(() => campo.focus(), 50); };
  campo.oninput = buscar;

  /* ---------- menu, ajuda, atendimento ---------- */
  $("#abrirMenu").onclick = () => abrirPainel("#menuCel");
  $$("[data-ajuda]").forEach(b => b.onclick = () => { if (!$("#menuCel").hidden) fecharPainel($("#menuCel")); abrirPainel("#ajuda"); });
  $$(".painel--esq a").forEach(x => x.addEventListener("click", () => fecharPainel($("#menuCel"))));
  const cai = $(".cai");
  if (cai) {
    const b = $(".cai-btn", cai);
    b.onclick = () => { const ab = cai.classList.toggle("aberta"); b.setAttribute("aria-expanded", ab); };
    $$("a", cai).forEach(x => x.addEventListener("click", () => { cai.classList.remove("aberta"); b.blur(); x.blur(); }));
    document.addEventListener("click", e => { if (!cai.contains(e.target)) cai.classList.remove("aberta"); });
  }
  $("#linkAtendimento").href = zap("Olá! Quero ajuda para escolher um perfume.");
})();
