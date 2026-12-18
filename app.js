(() => {
  const L = window.LOJA, P = L.perfumes, n = P.length;
  const $ = (s, r = document) => r.querySelector(s);
  const real = v => "R$ " + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const zap = txt => `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(txt)}`;
  const porId = id => P.find(p => p.id === id);
  const FADE = 0.7; // segundos de fusão para esconder a emenda do loop

  P.forEach(p => { p.img = p.cena + "-p.webp"; p.grande = p.cena + ".webp"; p.borrada = p.cena + "-blur.webp"; p.pc = p.pc || {}; });
  // versão 16:9 (vídeos do Flow): tela inteira no computador e recortada no celular.
  // Se um dia houver versões em pé para o celular, troque usaPc para: p => telaPc.matches && !!p.pc.cena
  const telaPc = matchMedia("(min-width: 901px)");
  const usaPc = p => !!p.pc.cena;
  const fotoDe = p => usaPc(p) ? p.pc.cena : p.grande;
  const loopDe = p => usaPc(p) ? (p.pc.loop || "") : (p.loop || "");

  /* ---------- palco: a cena do perfume vira o fundo do site ---------- */
  const cena = $("#cena"), foto = $("#foto"), fotoNova = $("#fotoNova"), trans = $("#trans");
  const vids = [...cena.querySelectorAll(".vid:not(.vid--trans)")];
  const amb = $("#ambiente"), pontos = $("#pontos");
  let atual = 0, ocupado = false;
  const root = document.documentElement;

  P.forEach((p, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "Ver " + p.nome);
    b.onclick = () => ir(i);
    pontos.appendChild(b);
  });

  function aplicarTema(p, seg) {
    root.style.setProperty("--troca", (seg || 1.4) + "s");
    const t = p.tema;
    root.style.setProperty("--fundo", t.fundo);
    root.style.setProperty("--fundo2", t.fundo2);
    root.style.setProperty("--tinta", t.tinta);
    root.style.setProperty("--destaque", t.destaque);
    document.querySelector('meta[name="theme-color"]').content = t.fundo;
    // fundo borrado dos lados (computador)
    const im = new Image();
    im.src = p.borrada; im.alt = ""; im.style.opacity = 0;
    amb.appendChild(im);
    requestAnimationFrame(() => requestAnimationFrame(() => { im.style.opacity = .85; }));
    setTimeout(() => { while (amb.children.length > 1) amb.firstChild.remove(); }, (seg || 1.4) * 1000 + 100);
  }

  function mostrarInfo(p) {
    const info = $("#info");
    $("#infoFamilia").textContent = p.familia;
    $("#infoNome").textContent = p.nome;
    $("#infoTipo").textContent = `${p.tipo} · ${p.ml} ml`;
    $("#infoPreco").textContent = real(p.preco);
    info.classList.remove("troca"); void info.offsetWidth; info.classList.add("troca");
    [...pontos.children].forEach((b, k) => b.classList.toggle("on", k === atual));
    marcarFamilia(p.familia);
  }

  // loop sem emenda: dois vídeos iguais que se revezam com fusão no fim
  let loopAtivo = null;
  function pararLoop() {
    if (!loopAtivo) return;
    cancelAnimationFrame(loopAtivo.raf);
    vids.forEach(v => { v.pause(); v.classList.remove("on"); });
    loopAtivo = null;
  }
  function iniciarLoop(p) {
    pararLoop();
    const lp = loopDe(p);
    cena.classList.toggle("sem-loop", !lp);
    if (!lp) return;
    vids.forEach(v => { if (!v.src.endsWith(lp)) v.src = lp; v.preload = "auto"; });
    const st = { cur: 0, trocando: false, raf: 0 };
    loopAtivo = st;
    const a = vids[0];
    a.currentTime = 0;
    a.play().then(() => a.classList.add("on")).catch(() => {});
    const tick = () => {
      if (loopAtivo !== st) return;
      const v = vids[st.cur], o = vids[1 - st.cur];
      if (!st.trocando && v.duration && v.currentTime >= v.duration - FADE) {
        st.trocando = true;
        o.currentTime = 0; o.play().catch(() => {});
        o.classList.add("on"); v.classList.remove("on");
        setTimeout(() => { v.pause(); st.trocando = false; }, FADE * 1000 + 80);
        st.cur = 1 - st.cur;
      }
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }

  function videoTransicao(de, para, dir) {
    const t = (L.transicoes || []).find(t => dir > 0 ? (t.de === de && t.para === para) : (t.de === para && t.para === de));
    if (!t) return "";
    const a = P.find(p => p.id === de), b = P.find(p => p.id === para);
    if (usaPc(a) && usaPc(b)) return dir > 0 ? (t.idaPc || "") : (t.voltaPc || "");
    if (usaPc(a) || usaPc(b)) return "";
    return dir > 0 ? t.ida : t.volta;
  }

  // termina a troca: nova foto fixa, loop do novo perfume
  function assentar(p) {
    $("#inicio").classList.toggle("cheia", usaPc(p));
    foto.src = fotoDe(p); foto.alt = "Frasco do perfume " + p.nome;
    fotoNova.classList.remove("entra"); fotoNova.style.opacity = 0;
    iniciarLoop(p);
    ocupado = false;
    preparar();
  }

  function ir(i, dir) {
    i = (i % P.length + P.length) % P.length;
    if (i === atual || ocupado) return;
    if (!dir) dir = (i - atual + P.length) % P.length === 1 ? 1 : (atual - i + P.length) % P.length === 1 ? -1 : 0;
    const de = P[atual], p = P[i];
    atual = i;
    ocupado = true;
    mostrarInfo(p);
    const arq = dir ? videoTransicao(de.id, p.id, dir) : "";
    if (arq) {
      // vídeo de transição do Flow: começa no perfume atual e termina no próximo
      trans.src = arq;
      trans.currentTime = 0;
      let pronto = false;
      const comecar = () => {
        if (pronto) return; pronto = true;
        trans.style.opacity = 1;
        pararLoop(); cena.classList.remove("sem-loop");
        aplicarTema(p, Math.max(1, (trans.duration || 6) * .8));
        trans.play().catch(() => { trans.style.opacity = 0; trocaSimples(p); });
      };
      trans.oncanplay = comecar;
      if (trans.readyState >= 3) comecar();
      trans.onended = () => {
        foto.src = fotoDe(p);
        const fim = () => { trans.style.opacity = 0; assentar(p); };
        foto.decode ? foto.decode().then(fim, fim) : fim();
      };
      setTimeout(() => { if (!pronto) { pronto = true; trocaSimples(p); } }, 2500);
    } else trocaSimples(p);
  }

  // sem vídeo de transição: a nova cena surge por cima com um brilho
  function trocaSimples(p) {
    pararLoop();
    aplicarTema(p, 1.2);
    fotoNova.src = fotoDe(p);
    $("#inicio").classList.toggle("cheia", usaPc(p));
    fotoNova.classList.remove("entra"); void fotoNova.offsetWidth; fotoNova.classList.add("entra");
    setTimeout(() => assentar(p), 1250);
  }

  // deixa os vídeos do vizinho já baixando
  function preparar() {
    [1, -1].forEach(d => {
      const v = P[(atual + d + P.length) % P.length];
      const a = videoTransicao(P[atual].id, v.id, d);
      if (a) { const l = document.createElement("link"); l.rel = "prefetch"; l.href = a; document.head.appendChild(l); }
      const im = new Image(); im.src = fotoDe(v);
    });
  }

  $("#anterior").onclick = () => ir(atual - 1, -1);
  $("#proximo").onclick = () => ir(atual + 1, 1);
  $("#verPerfume").onclick = () => abrir(P[atual].id);
  cena.addEventListener("click", () => abrir(P[atual].id));

  // deslizar com o dedo / mouse
  const palco = $("#inicio");
  let x0 = null, y0 = null, arrastou = false;
  palco.addEventListener("pointerdown", e => { x0 = e.clientX; y0 = e.clientY; arrastou = false; });
  palco.addEventListener("pointermove", e => { if (x0 !== null && Math.abs(e.clientX - x0) > 10) arrastou = true; });
  palco.addEventListener("pointerup", e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? ir(atual + 1, 1) : ir(atual - 1, -1);
  });
  palco.addEventListener("click", e => { if (arrastou) { e.stopPropagation(); arrastou = false; } }, true);
  document.addEventListener("keydown", e => {
    if (!$("#modal").hidden || !$("#busca").hidden) return;
    if (e.key === "ArrowLeft") ir(atual - 1, -1);
    if (e.key === "ArrowRight") ir(atual + 1, 1);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pararLoop(); else if ($("#modal").hidden && !ocupado) iniciarLoop(P[atual]);
  });
  telaPc.addEventListener("change", () => { if (!ocupado) { pararLoop(); assentar(P[atual]); } });

  /* ---------- famílias e grade ---------- */
  const fam = $("#familias");
  [...new Set(P.map(p => p.familia))].forEach(f => {
    const b = document.createElement("button");
    b.textContent = f;
    b.dataset.f = f;
    b.onclick = () => {
      const i = P.findIndex(p => p.familia === f);
      if (i >= 0) ir(i);
      $("#inicio").scrollIntoView({ behavior: "smooth" });
    };
    fam.appendChild(b);
  });
  function marcarFamilia(f) {
    fam.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.f === f));
    const b = fam.querySelector(`[data-f="${f}"]`);
    if (b) fam.scrollTo({ left: b.offsetLeft - fam.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" });
  }

  const grade = $("#grade");
  function filtrar(f = {}) {
    const lista = P.filter(p => (!f.familia || p.familia === f.familia) && (!f.publico || p.publico === f.publico));
    $("#filtroAtual").innerHTML = f.publico ? `Coleção ${f.publico} · <button class="limpar" style="text-decoration:underline">ver todas</button>` : "Todas as famílias";
    const lp = $("#filtroAtual .limpar"); if (lp) lp.onclick = () => filtrar();
    grade.innerHTML = lista.length ? lista.map(p => `
      <article class="cartao" data-id="${p.id}" tabindex="0">
        <div class="foto"><img src="${p.img}" alt="${p.nome}" loading="lazy"></div>
        <h3>${p.nome}</h3>
        <p class="tipo">${p.tipo} · ${p.ml} ml</p>
        <p class="preco">${real(p.preco)}</p>
        <span class="selo">${p.familia}</span>
      </article>`).join("") : `<p class="vazio">Nenhum perfume nessa escolha ainda.</p>`;
    grade.querySelectorAll(".cartao").forEach(c => {
      c.onclick = () => abrir(c.dataset.id);
      c.onkeydown = e => { if (e.key === "Enter") abrir(c.dataset.id); };
    });
  }
  document.querySelectorAll(".colecao").forEach(b => b.onclick = () => {
    filtrar({ publico: b.dataset.publico });
    $("#perfumes").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------- detalhe ---------- */
  const modal = $("#modal");
  let aberto = null, qtd = 1;
  function abrir(id) {
    const p = porId(id); if (!p) return;
    aberto = p; qtd = 1; $("#qtd").textContent = 1;
    pararLoop();
    const m = $("#mMidia");
    m.innerHTML = `<img src="${fotoDe(p)}" alt="${p.nome}">`;
    const lp = loopDe(p);
    if (lp) {
      // mesmo vídeo em loop da página inicial, sem emenda (dois vídeos se revezando)
      const vs = [0, 1].map(() => {
        const v = document.createElement("video");
        Object.assign(v, { src: lp, muted: true, playsInline: true, preload: "auto", poster: fotoDe(p) });
        v.setAttribute("playsinline", "");
        m.appendChild(v); return v;
      });
      let cur = 0, troc = false;
      vs[0].classList.add("on"); vs[0].play().catch(() => {});
      const tick = () => {
        if (modal.hidden || !m.contains(vs[0])) return;
        const v = vs[cur], o = vs[1 - cur];
        if (!troc && v.duration && v.currentTime >= v.duration - FADE) {
          troc = true; o.currentTime = 0; o.play().catch(() => {});
          o.classList.add("on"); v.classList.remove("on");
          setTimeout(() => { v.pause(); troc = false; }, FADE * 1000 + 80);
          cur = 1 - cur;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    $("#mFamilia").textContent = `${p.familia} · ${p.publico}`;
    $("#mNome").textContent = p.nome;
    $("#mTipo").textContent = `${p.tipo} · ${p.ml} ml`;
    $("#mTexto").textContent = p.texto;
    $("#mNotas").innerHTML = p.notas ? `<dt>Saída</dt><dd>${p.notas.saida}</dd><dt>Coração</dt><dd>${p.notas.coracao}</dd><dt>Fundo</dt><dd>${p.notas.fundo}</dd>` : "";
    atualizarPreco();
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    history.replaceState(null, "", "#" + p.id);
  }
  function atualizarPreco() {
    const p = aberto;
    $("#mPreco").textContent = real(p.preco * qtd);
    $("#comprarJa").href = zap(`Olá! Quero ${qtd}x ${p.nome} (${p.tipo} ${p.ml} ml) - ${real(p.preco * qtd)}.`);
  }
  function fechar() {
    modal.hidden = true; document.body.style.overflow = "";
    $("#mMidia").innerHTML = "";
    history.replaceState(null, "", location.pathname + location.search);
    if (!ocupado) iniciarLoop(P[atual]);
  }
  modal.querySelectorAll("[data-fechar]").forEach(b => b.onclick = fechar);
  $("#menos").onclick = () => { if (qtd > 1) { qtd--; $("#qtd").textContent = qtd; atualizarPreco(); } };
  $("#mais").onclick = () => { qtd++; $("#qtd").textContent = qtd; atualizarPreco(); };
  $("#addSacola").onclick = () => { adicionar(aberto.id, qtd); fechar(); abrirSacola(); };

  /* ---------- sacola ---------- */
  let sacola = {};
  try { sacola = JSON.parse(localStorage.getItem("aura_sacola")) || {}; } catch (e) {}
  const salvar = () => { localStorage.setItem("aura_sacola", JSON.stringify(sacola)); desenharSacola(); };
  function adicionar(id, q) { sacola[id] = (sacola[id] || 0) + q; salvar(); }
  function desenharSacola() {
    const ids = Object.keys(sacola).filter(porId);
    const total = ids.reduce((t, id) => t + porId(id).preco * sacola[id], 0);
    const qt = ids.reduce((t, id) => t + sacola[id], 0);
    const c = $("#contaSacola"); c.hidden = !qt; c.textContent = qt;
    $("#itensSacola").innerHTML = ids.length ? ids.map(id => {
      const p = porId(id);
      return `<li><img src="${p.img}" alt=""><div><div class="nome">${p.nome}</div><small>${sacola[id]} × ${real(p.preco)}</small></div>
        <button class="tirar" data-id="${id}">Tirar</button></li>`;
    }).join("") : `<li style="display:block;color:var(--suave)">Sua sacola está vazia.</li>`;
    $("#itensSacola").querySelectorAll(".tirar").forEach(b => b.onclick = () => { delete sacola[b.dataset.id]; salvar(); });
    $("#totalSacola").textContent = real(total);
    const linhas = ids.map(id => `• ${sacola[id]}x ${porId(id).nome} (${porId(id).ml} ml) - ${real(porId(id).preco * sacola[id])}`);
    const f = $("#finalizar");
    f.href = zap(`Olá! Quero fazer este pedido:\n${linhas.join("\n")}\nTotal: ${real(total)}`);
    f.style.pointerEvents = ids.length ? "" : "none";
    f.style.opacity = ids.length ? "" : ".4";
  }
  function abrirSacola() { $("#sacola").hidden = false; document.body.style.overflow = "hidden"; }
  $("#abrirSacola").onclick = abrirSacola;
  document.querySelectorAll("[data-fechar-sacola]").forEach(b => b.onclick = () => { $("#sacola").hidden = true; document.body.style.overflow = ""; });

  /* ---------- busca ---------- */
  const busca = $("#busca"), campo = $("#campoBusca");
  const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function buscar() {
    const q = norm(campo.value.trim());
    const lista = P.filter(p => !q || norm([p.nome, p.familia, p.publico, p.notas && Object.values(p.notas).join(" ")].join(" ")).includes(q));
    $("#resultados").innerHTML = lista.map(p => `<li><button data-id="${p.id}"><img src="${p.img}" alt=""><span><strong>${p.nome}</strong><br><small>${p.familia} · ${real(p.preco)}</small></span></button></li>`).join("")
      || `<li style="padding:.6rem;color:var(--suave)">Nada encontrado.</li>`;
    $("#resultados").querySelectorAll("button").forEach(b => b.onclick = () => { busca.hidden = true; abrir(b.dataset.id); });
  }
  $("#abrirBusca").onclick = () => { busca.hidden = false; campo.value = ""; buscar(); setTimeout(() => campo.focus(), 50); };
  campo.oninput = buscar;
  document.querySelectorAll("[data-fechar-busca]").forEach(b => b.onclick = () => busca.hidden = true);
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!modal.hidden) fechar();
    busca.hidden = true;
    if (!$("#sacola").hidden) { $("#sacola").hidden = true; document.body.style.overflow = ""; }
  });

  /* ---------- menu e links ---------- */
  $("#abrirMenu").onclick = () => $("#menu").classList.toggle("aberto");
  $("#menu").querySelectorAll("a").forEach(a => a.onclick = () => {
    $("#menu").classList.remove("aberto");
    $("#menu").querySelectorAll("a").forEach(x => x.classList.toggle("ativo", x === a));
  });
  $("#linkDuvida").href = zap("Olá! Quero ajuda para escolher um perfume.");

  filtrar();
  desenharSacola();
  const inicial = P.findIndex(p => "#" + p.id === location.hash);
  atual = inicial >= 0 ? inicial : 0;
  aplicarTema(P[atual], .01);
  mostrarInfo(P[atual]);
  assentar(P[atual]);
  if (inicial >= 0) abrir(P[inicial].id);
})();
