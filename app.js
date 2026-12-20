(() => {
  /* ---------- abertura ---------- */
  (function () {
    const ab = document.getElementById("abertura");
    if (!ab) { requestAnimationFrame(() => document.documentElement.classList.add("pronto")); return; }
    const v = document.getElementById("aberturaVideo");
    const LJ = window.LOJA || {};
    const arq = (matchMedia("(orientation: portrait)").matches && LJ.aberturaCel) || LJ.abertura || "";
    document.documentElement.classList.add("com-abertura");
    let foi = false;
    const sair = () => {
      if (foi) return; foi = true;
      sessionStorage.setItem("liz_intro", "1");
      ab.classList.add("sai");
      setTimeout(() => document.documentElement.classList.add("pronto"), 350);
      document.documentElement.classList.remove("com-abertura");
      setTimeout(() => ab.remove(), 1300);
    };
    document.getElementById("aberturaPular").onclick = sair;
    setTimeout(() => ab.classList.add("mostra-pular"), 1200);
    if (arq) {
      ab.classList.add("com-video");
      if (arq === LJ.aberturaCel) v.poster = "assets/intro/poster2-cel.webp";
      v.src = arq;
      v.addEventListener("ended", () => setTimeout(sair, 500));
      v.addEventListener("error", () => { ab.classList.remove("com-video"); setTimeout(sair, 2600); });
      v.play().catch(() => { ab.classList.remove("com-video"); setTimeout(sair, 2600); });
      setTimeout(sair, 12000); // segurança
    } else {
      setTimeout(sair, 2800); // sem vídeo: a logo surge e o site aparece
    }
  })();
  const L = window.LOJA;
  const TODOS = L.perfumes;                              // catálogo completo (grade, busca, sacola)
  const P = TODOS.filter(p => p.destaque !== false && p.cena); // os que aparecem no topo, com vídeo
  const $ = (s, r = document) => r.querySelector(s);
  const real = v => "R$ " + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const zap = txt => `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(txt)}`;
  const EXTRAS = {};                                     // produtos das páginas das marcas
  const porId = id => TODOS.find(p => p.id === id) || EXTRAS[id];
  const FADE = 0.7; // segundos de fusão para esconder a emenda do loop

  TODOS.forEach(p => {
    p.img = p.foto || p.cena + "-p.webp";
    p.grande = p.foto || p.cena + ".webp";
    p.borrada = p.cena ? p.cena + "-blur.webp" : p.img;
    p.pc = p.pc || {};
  });
  // versão 16:9 (vídeos do Flow): tela inteira no computador e recortada no celular.
  // Se um dia houver versões em pé para o celular, troque usaPc para: p => telaPc.matches && !!p.pc.cena
  const telaPc = matchMedia("(min-width: 901px)");
  const usaPc = p => !!p.pc.cena;
  const fotoDe = p => usaPc(p) ? p.pc.cena : p.grande;
  const loopDe = p => usaPc(p) ? (p.pc.loop || "") : (p.loop || "");

  /* ---------- palco: a cena do perfume vira o fundo do site ---------- */
  const cena = $("#cena"), foto = $("#foto"), fotoNova = $("#fotoNova");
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
    foto.classList.remove("sai");
    fotoNova.classList.remove("entra"); fotoNova.style.opacity = 0;
    iniciarLoop(p);
    ocupado = false;
    preparar();
    if (fila.length) setTimeout(() => { if (!ocupado && fila.length) ir(atual + fila[0], fila.shift()); }, 30);
  }

  // vídeos de transição já carregados (um elemento por arquivo, prontos para tocar na hora)
  const pool = {};
  function transEl(arq) {
    if (pool[arq]) return pool[arq];
    const v = document.createElement("video");
    v.className = "vid vid--trans";
    Object.assign(v, { muted: true, playsInline: true, preload: "auto", src: arq });
    v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    cena.appendChild(v);
    v.load();
    return pool[arq] = v;
  }

  // gestos rápidos entram numa fila e tocam um atrás do outro (mais rápido quando há fila)
  const fila = [];
  let transAtual = null;

  function ir(i, dir) {
    i = (i % P.length + P.length) % P.length;
    if (i === atual) return;
    if (!dir) dir = (i - atual + P.length) % P.length === 1 ? 1 : (atual - i + P.length) % P.length === 1 ? -1 : 0;
    if (ocupado) {
      if (dir && fila.length < 3) fila.push(dir);
      if (transAtual) transAtual.playbackRate = 2;
      return;
    }
    const de = P[atual], p = P[i];
    ultimaDir = dir || 1;
    atual = i;
    ocupado = true;
    mostrarInfo(p);
    const arq = dir ? videoTransicao(de.id, p.id, dir) : "";
    if (!arq) {
      if (transAtual) { transAtual.classList.remove("on", "emenda"); transAtual = null; }
      return trocaSimples(p);
    }
    // vídeo de transição do Flow: começa no perfume atual e termina no próximo
    const el = transEl(arq), anterior = transAtual;
    transAtual = el;
    el.playbackRate = fila.length ? 2 : 1;
    el.currentTime = 0;
    let pronto = false;
    const comecar = () => {
      if (pronto) return; pronto = true;
      el.classList.toggle("emenda", !!anterior); // vindo de outra transição: entra sem fusão
      el.classList.add("on");
      pararLoop(); cena.classList.remove("sem-loop");
      aplicarTema(p, Math.max(.8, (el.duration || 5) * .7 / el.playbackRate));
      el.play().catch(() => { el.classList.remove("on"); transAtual = null; trocaSimples(p); });
      if (anterior && anterior !== el) setTimeout(() => { anterior.classList.remove("on", "emenda"); anterior.pause(); }, 60);
    };
    if (el.readyState >= 3) comecar(); else el.addEventListener("canplay", comecar, { once: true });
    el.onended = () => {
      if (fila.length) { ocupado = false; ir(atual + fila[0], fila.shift()); return; }
      foto.src = fotoDe(p);
      const fim = () => { el.classList.remove("on", "emenda"); transAtual = null; assentar(p); };
      foto.decode ? foto.decode().then(fim, fim) : fim();
    };
    setTimeout(() => { if (!pronto) { pronto = true; transAtual = null; if (anterior) anterior.classList.remove("on"); trocaSimples(p); } }, 3000);
  }

  // sem vídeo de transição: a nova cena surge por cima com um brilho
  let ultimaDir = 1;
  function trocaSimples(p) {
    pararLoop();
    aplicarTema(p, 1.2);
    // avançar: o atual sai para a direita e o novo entra pela esquerda; voltar: o contrário
    fotoNova.style.setProperty("--dx", (ultimaDir * -100) + "%");
    foto.style.setProperty("--dx", (ultimaDir * 100) + "%");
    foto.classList.remove("sai"); void foto.offsetWidth; foto.classList.add("sai");
    fotoNova.src = fotoDe(p);
    $("#inicio").classList.toggle("cheia", usaPc(p));
    fotoNova.classList.remove("entra"); void fotoNova.offsetWidth; fotoNova.classList.add("entra");
    setTimeout(() => assentar(p), fila.length ? 600 : 1250);
  }

  // deixa os vídeos de transição dos vizinhos já carregados
  function preparar() {
    [1, -1, 2, -2].forEach(d => {
      const k = (atual + d + P.length) % P.length, sinal = Math.sign(d);
      const de = P[(k - sinal + P.length) % P.length], v = P[k];
      const a = videoTransicao(de.id, v.id, sinal);
      if (a) transEl(a);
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

  /* ---------- imersão: a cena acompanha o mouse e tem poeira de luz ---------- */
  const calmo = false; // animações sempre ligadas (pedido do David: Windows com "efeitos de animação" desligados não pode perder o movimento)
  palco.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || calmo) return;
    const r = palco.getBoundingClientRect();
    cena.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3));
    cena.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  palco.addEventListener("pointerleave", () => { cena.style.setProperty("--px", 0); cena.style.setProperty("--py", 0); });
  const poeira = $("#poeira");
  if (poeira && !calmo) {
    const ctx = poeira.getContext("2d");
    let W = 0, H = 0, visivel = true, cor = "255,240,210";
    const pts = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, v: .00025 + Math.random() * .0006, f: Math.random() * 6.28, d: (Math.random() - .5) * .0003 }));
    const medir = () => { const d = Math.min(devicePixelRatio || 1, 2); W = poeira.width = poeira.offsetWidth * d; H = poeira.height = poeira.offsetHeight * d; };
    medir(); addEventListener("resize", medir);
    new IntersectionObserver(es => { visivel = es[0].isIntersecting; }).observe(palco);
    const corTema = () => {
      const c = getComputedStyle(root).getPropertyValue("--destaque").trim();
      const m = c.match(/^#([0-9a-f]{6})$/i);
      if (m) { const n = parseInt(m[1], 16); cor = `${n >> 16},${(n >> 8) & 255},${n & 255}`; }
    };
    setInterval(corTema, 700); corTema();
    const quadro = t => {
      requestAnimationFrame(quadro);
      if (!visivel || document.hidden) return;
      ctx.clearRect(0, 0, W, H);
      const d = Math.min(devicePixelRatio || 1, 2);
      for (const p of pts) {
        p.y -= p.v; p.x += p.d + Math.sin(t / 2400 + p.f) * .00012;
        if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        const a = .25 + .45 * (.5 + .5 * Math.sin(t / 900 + p.f * 3));
        ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * d, 0, 6.283);
        ctx.fillStyle = `rgba(${cor},${a.toFixed(2)})`;
        ctx.shadowColor = `rgba(${cor},.9)`; ctx.shadowBlur = 6 * d;
        ctx.fill();
      }
    };
    requestAnimationFrame(quadro);
  }

  /* ---------- famílias e grade ---------- */
  const fam = $("#familias");
  const familias = L.familias || [...new Set(TODOS.map(p => p.familia))];
  TODOS.forEach(p => { if (!familias.includes(p.familia)) familias.push(p.familia); });
  const botaoFam = (rotulo, f, qtd) => {
    const b = document.createElement("button");
    b.dataset.f = f;
    b.innerHTML = `${rotulo}<small>${qtd ? qtd : "em breve"}</small>`;
    if (!qtd) b.classList.add("vazia");
    b.onclick = () => {
      if (f) { const i = P.findIndex(p => p.familia === f); if (i >= 0) ir(i); }
      filtrar(f ? { familia: f } : {});
      fam.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
      $("#perfumes").scrollIntoView({ behavior: "smooth" });
    };
    fam.appendChild(b);
  };
  botaoFam("Todos", "", TODOS.length);
  familias.forEach(f => botaoFam(f, f, TODOS.filter(p => p.familia === f).length));
  function marcarFamilia(f) {
    fam.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.f === f));
    const b = fam.querySelector(`[data-f="${f}"]`);
    if (b) fam.scrollTo({ left: b.offsetLeft - fam.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" });
  }

  const grade = $("#grade");
  function filtrar(f = {}) {
    const lista = TODOS.filter(p => (!f.familia || p.familia === f.familia) && (!f.publico || p.publico === f.publico));
    if (!f.familia) fam.querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.f === ""));
    $("#filtroAtual").innerHTML = f.familia ? `Família ${f.familia} · <button class="limpar">ver todos</button>`
      : f.publico ? `Coleção ${f.publico} · <button class="limpar" style="text-decoration:underline">ver todas</button>` : "Todas as famílias";
    const lp = $("#filtroAtual .limpar"); if (lp) lp.onclick = () => filtrar();
    grade.innerHTML = lista.length ? lista.map(p => `
      <article class="cartao" data-id="${p.id}" tabindex="0">
        <div class="foto"><img src="${p.img}" alt="${p.nome}" loading="lazy"></div>
        <h3>${p.nome}</h3>
        <p class="tipo">${p.tipo} · ${p.ml} ml</p>
        <p class="preco">${real(p.preco)}</p>
        <span class="selo">${p.familia}</span>
      </article>`).join("") : `<p class="vazio">Os perfumes dessa escolha chegam em breve.</p>`;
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
    m.innerHTML = p.marca
      ? `<img class="m-prod" src="${p.img}" alt="${p.nome}">` // produto inteiro, sem cortar
      : `<img src="${fotoDe(p)}" alt="${p.nome}">`;
    m.style.background = "";
    if (p.marca) corDaBorda(p.img).then(c => { if (aberto === p && c) m.style.background = c; });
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
    $("#mFamilia").textContent = p.marca ? `${p.marca} · ${p.familia}` : `${p.familia} · ${p.publico}`;
    $("#mNome").textContent = p.nome;
    $("#mTipo").textContent = p.medida || `${p.tipo} · ${p.ml} ml`;
    $("#mTexto").textContent = p.texto;
    $("#mNotas").innerHTML = p.notas ? `<dt>Saída</dt><dd>${p.notas.saida}</dd><dt>Coração</dt><dd>${p.notas.coracao}</dd><dt>Fundo</dt><dd>${p.notas.fundo}</dd>` : "";
    atualizarPreco();
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    hashAntes = location.hash;
    if (!p.marca) history.replaceState(null, "", "#" + p.id);
  }
  let hashAntes = "";
  // pega a cor das laterais da foto, para o fundo continuar a foto sem emenda
  const coresBorda = {};
  function corDaBorda(src) {
    if (coresBorda[src]) return Promise.resolve(coresBorda[src]);
    return new Promise(ok => {
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement("canvas"); c.width = 4; c.height = 3;
          const x = c.getContext("2d", { willReadFrequently: true });
          x.drawImage(im, 0, 0, im.width * 0.06, im.height, 0, 0, 2, 3);
          x.drawImage(im, im.width * 0.94, 0, im.width * 0.06, im.height, 2, 0, 2, 3);
          const d = x.getImageData(0, 0, 4, 3).data;
          const rgb = (i, j) => { const k = (j * 4 + i) * 4; return `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`; };
          const g = [0, 1, 2].map(j => rgb(0, j)), h = [0, 1, 2].map(j => rgb(3, j));
          ok(coresBorda[src] = `linear-gradient(180deg, ${g[0]}, ${g[1]} 50%, ${g[2]}) left / 50% 100% no-repeat, linear-gradient(180deg, ${h[0]}, ${h[1]} 50%, ${h[2]}) right / 50% 100% no-repeat`);
        } catch (e) { ok(""); }
      };
      im.onerror = () => ok("");
      im.src = src;
    });
  }
  function atualizarPreco() {
    const p = aberto;
    $("#mPreco").textContent = real(p.preco * qtd);
    $("#comprarJa").href = zap(`Olá! Quero ${qtd}x ${p.nome} (${p.marca ? p.marca + ", " + p.medida : p.tipo + " " + p.ml + " ml"}) - ${real(p.preco * qtd)}.`);
  }
  function fechar() {
    modal.hidden = true; document.body.style.overflow = "";
    $("#mMidia").innerHTML = "";
    const eraMarca = aberto && aberto.marca;
    if (!eraMarca) history.replaceState(null, "", location.pathname + location.search);
    if (!ocupado && pm.hidden) iniciarLoop(P[atual]);
  }
  // no celular a janela desce antes de fechar
  const caixa = modal.querySelector(".modal-caixa");
  const celular = () => !telaPc.matches;
  function fecharAnimado() {
    if (!celular()) return fechar();
    caixa.style.transition = "transform .45s cubic-bezier(.4,0,.2,1)";
    caixa.style.transform = "translateY(105%)";
    setTimeout(() => { caixa.style.transition = caixa.style.transform = ""; caixa.classList.remove("grande"); fechar(); }, 450);
  }
  modal.querySelectorAll("[data-fechar]").forEach(b => b.onclick = fecharAnimado);

  // alça: arrastar para baixo fecha, para cima aumenta a janela; tocar alterna o tamanho
  const alca = modal.querySelector(".alca");
  let yIni = null, dy = 0, arrastando = false;
  const inicioArraste = e => { if (!celular()) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} yIni = e.clientY; dy = 0; arrastando = false; caixa.style.transition = "none"; };
  const moveArraste = e => {
    if (yIni === null) return;
    dy = e.clientY - yIni;
    if (Math.abs(dy) > 6) arrastando = true;
    if (arrastando) { e.preventDefault(); caixa.style.transform = `translateY(${Math.max(dy, -40)}px)`; }
  };
  const fimArraste = () => {
    if (yIni === null) return;
    yIni = null;
    caixa.style.transition = "transform .35s cubic-bezier(.2,.8,.2,1)";
    if (!arrastando) { caixa.style.transform = ""; return; }
    if (dy > 110) return fecharAnimado();
    if (dy < -30) caixa.classList.add("grande");
    else if (dy > 40 && caixa.classList.contains("grande")) caixa.classList.remove("grande");
    caixa.style.transform = "";
  };
  [alca, $("#mMidia")].forEach(el => {
    el.addEventListener("pointerdown", inicioArraste);
    el.addEventListener("pointermove", moveArraste);
    el.addEventListener("pointerup", fimArraste);
    el.addEventListener("pointercancel", fimArraste);
  });
  alca.addEventListener("click", () => { if (!arrastando) caixa.classList.toggle("grande"); });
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
    const linhas = ids.map(id => { const p = porId(id); return `• ${sacola[id]}x ${p.nome} (${p.marca ? p.marca + ", " + p.medida : p.ml + " ml"}) - ${real(p.preco * sacola[id])}`; });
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
    const lista = TODOS.filter(p => !q || norm([p.nome, p.familia, p.publico, p.notas && Object.values(p.notas).join(" ")].join(" ")).includes(q));
    $("#resultados").innerHTML = lista.map(p => `<li><button data-id="${p.id}"><img src="${p.img}" alt=""><span><strong>${p.nome}</strong><br><small>${p.familia} · ${real(p.preco)}</small></span></button></li>`).join("")
      || `<li style="padding:.6rem;color:var(--suave)">Nada encontrado.</li>`;
    $("#resultados").querySelectorAll("button").forEach(b => b.onclick = () => { busca.hidden = true; abrir(b.dataset.id); });
  }
  $("#abrirBusca").onclick = () => { busca.hidden = false; campo.value = ""; buscar(); setTimeout(() => campo.focus(), 50); };
  campo.oninput = buscar;
  document.querySelectorAll("[data-fechar-busca]").forEach(b => b.onclick = () => busca.hidden = true);
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!modal.hidden) fecharAnimado();
    busca.hidden = true;
    if (!$("#sacola").hidden) { $("#sacola").hidden = true; document.body.style.overflow = ""; }
  });

  /* ---------- menu e links ---------- */
  $("#abrirMenu").onclick = () => $("#menu").classList.toggle("aberto");
  $("#menu").querySelectorAll("a").forEach(a => a.onclick = () => {
    $("#menu").classList.remove("aberto");
    $("#menu").querySelectorAll("a").forEach(x => x.classList.toggle("ativo", x === a));
  });
  if ($("#bvZap")) $("#bvZap").href = zap("Olá! Vim pelo site da Liz do Brasil e quero ajuda.");
  $("#linkDuvida").href = zap("Olá! Quero ajuda para escolher um perfume.");
  /* ---------- páginas das marcas ---------- */
  // cor de cada marca: a página "cresce" a partir do cartão com essa cor
  const MARCAS = {
    "Avon": { cor: "#e6066d", tinta: "#fff", logo: "assets/marca/avon-v2.webp", pasta: "avon", produtos: [
      ["Rosa Vibrante", "Floral frutado · Para ela", "149,90"], ["Noite Intensa", "Amadeirado · Para ele", "139,90"], ["Brisa Doce", "Cítrico · Para todos", "119,90"]] },
    "Eudora": { cor: "#fefefe", tinta: "#8a5a2b", logo: "assets/marca/eudora-v2.webp", pasta: "eudora", produtos: [
      ["Ouro Velado", "Floral ambarado · Para ela", "219,90"], ["Âmbar Real", "Oriental · Para ele", "229,90"], ["Flor de Seda", "Floral · Para ela", "199,90"]] },
    "Natura": { cor: "#fb5704", tinta: "#fff", logo: "assets/marca/natura-v2.webp", pasta: "natura", produtos: [
      ["Mata Viva", "Verde · Para todos", "189,90"], ["Flor do Cerrado", "Floral · Para ela", "179,90"], ["Cítrico do Sol", "Cítrico · Para todos", "159,90"]] },
    "O Boticário": { cor: "#6a9377", tinta: "#fff", logo: "assets/marca/boticario-v2.webp", pasta: "boticario", produtos: [
      ["Bosque Sereno", "Amadeirado · Para ele", "209,90"], ["Jardim Secreto", "Floral · Para ela", "199,90"], ["Mar Aberto", "Aquático · Para ele", "189,90"]] }
  };
  const pm = $("#paginaMarca");
  const CM = window.CATALOGO_MARCAS || { tipos: [["perfume", "Perfumes"]], produtos: {} };
  let marcaAtual = null, yAntes = 0;
  function itensDo(nome, tipo) {
    const m = MARCAS[nome];
    if (tipo === "perfume") return m.produtos.map(([n, f, p], i) => [n, f, p, `assets/marcas-exemplos/${m.pasta}-${i + 1}.webp`]);
    return ((CM.produtos[nome] || {})[tipo] || []).map(([n, f, p], i) => [n, f, p, `assets/marcas-exemplos/${m.pasta}-${tipo}-${i + 1}.webp`]);
  }
  function mostrarTipo(tipo) {
    const nome = marcaAtual;
    $("#pmAbas").innerHTML = CM.tipos.filter(([t]) => itensDo(nome, t).length).map(([t, rot]) =>
      `<button role="tab" aria-selected="${t === tipo}" class="${t === tipo ? "ativa" : ""}" data-tipo="${t}">${rot}</button>`).join("");
    const g = $("#pmProdutos");
    g.classList.remove("troca"); void g.offsetWidth; g.classList.add("troca"); g.dataset.tipo = tipo;
    g.innerHTML = itensDo(nome, tipo).map(([n, f, p, img], i) => {
      const id = produtoMarca(nome, tipo, i, n, f, p, img);
      return `
      <button type="button" class="pm-produto" style="--i:${i}" data-produto="${id}">
        <img src="${img}" alt="${n}, ${nome}" width="${tipo === "perfume" ? 640 : 480}" height="800" loading="lazy">
        <span class="pm-nome">${n}</span><span class="pm-fam">${f}</span><span class="pm-preco">R$ ${p}</span>
      </button>`; }).join("");
  }
  // cada produto da marca ganha uma página igual à dos perfumes (descrição, quantidade, sacola)
  const TEXTOS = {
    perfume: (n, m) => `${n} é uma fragrância ${m}, marcante e elegante, feita para acompanhar o seu dia e deixar um rastro delicado por onde você passa.`,
    maquiagem: (n, m) => `${n} ${m}: textura confortável, boa fixação e acabamento bonito para a sua make do dia a dia ou para ocasiões especiais.`,
    shampoo: (n, m) => `${n} ${m} limpa os fios com suavidade, sem ressecar, e deixa o cabelo leve, macio e perfumado.`,
    condicionador: (n, m) => `${n} ${m} desembaraça, sela as cutículas e deixa os fios macios e com brilho. Use depois do shampoo da mesma linha.`,
    hidratante: (n, m) => `${n} ${m} hidrata a pele por horas, com absorção rápida e um perfume gostoso que fica na pele.`,
    bodysplash: (n, m) => `${n} ${m}: um perfume leve e refrescante para borrifar no corpo sempre que quiser, ideal para o calor.`
  };
  const ROTULO = Object.fromEntries((window.CATALOGO_MARCAS || { tipos: [] }).tipos);
  function produtoMarca(marca, tipo, i, n, f, p, img) {
    const id = `${MARCAS[marca].pasta}-${tipo}-${i + 1}`;
    if (!EXTRAS[id]) {
      const preco = parseFloat(String(p).replace(/\./g, "").replace(",", "."));
      const familia = tipo === "perfume" ? f.split("·")[0].trim() : (ROTULO[tipo] || tipo);
      const medida = tipo === "perfume" ? `Perfume · ${f.split("·")[1] ? f.split("·")[1].trim() : ""}`.replace(/ · $/, "") : f;
      EXTRAS[id] = { id, nome: n, marca, familia, medida, preco, img, grande: img, pc: {}, texto: (TEXTOS[tipo] || TEXTOS.perfume)(n, marca === "O Boticário" ? "d'O Boticário" : "da " + marca) };
    }
    return id;
  }
  // registra todos já no início, para a sacola reconhecer o que foi guardado antes
  Object.keys(MARCAS).forEach(nome => CM.tipos.forEach(([t]) => itensDo(nome, t).forEach(([n, f, p, img], i) => produtoMarca(nome, t, i, n, f, p, img))));
  document.addEventListener("click", e => { const b = e.target.closest("#pmProdutos [data-produto]"); if (b) abrir(b.dataset.produto); });
  document.addEventListener("click", e => { const b = e.target.closest("#pmAbas button"); if (b) mostrarTipo(b.dataset.tipo); });
  function abrirMarca(nome, origem) {
    const m = MARCAS[nome]; if (!m) return;
    const r = origem.getBoundingClientRect();
    pm.style.setProperty("--cor", m.cor); pm.style.setProperty("--tinta-m", m.tinta);
    pm.style.setProperty("--x", (r.left + r.width / 2) + "px"); pm.style.setProperty("--y", Math.min(Math.max(r.top + r.height / 2, 0), innerHeight) + "px");
    $("#pmLogo").src = m.logo; $("#pmLogo").alt = nome;
    $("#pmTitulo").textContent = nome + " na Liz do Brasil";
    marcaAtual = nome; mostrarTipo("perfume");
    $("#pmZap").href = zap(`Olá! Quero ver os produtos ${nome === "O Boticário" ? "d'O Boticário" : "da " + nome}.`);
    // raio exato até o canto mais longe: o círculo cresce num ritmo uniforme
    const cx = r.left + r.width / 2, cy = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight);
    pm.style.setProperty("--r", Math.ceil(Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))) + 40 + "px");
    yAntes = scrollY;
    pm.hidden = false; pm.scrollTop = 0; pm.classList.remove("abre", "fecha"); void pm.offsetWidth; pm.classList.add("abre");
    document.documentElement.classList.add("marca-aberta"); pararLoop();
    history.pushState({ marca: nome }, "", "#marca-" + nome.toLowerCase().replace(/[^a-z]+/g, "-"));
  }
  function fecharMarca(semHistorico) {
    if (pm.hidden) return;
    pm.classList.remove("abre"); pm.classList.add("fecha");
    setTimeout(() => {
      pm.hidden = true; pm.classList.remove("fecha"); document.documentElement.classList.remove("marca-aberta");
      scrollTo({ top: yAntes, behavior: "instant" }); // volta exatamente para onde a pessoa estava
      if (!ocupado) iniciarLoop(P[atual]);
    }, 650);
    if (!semHistorico && history.state && history.state.marca) history.back();
  }
  document.querySelectorAll(".marca-cartao").forEach(c => c.addEventListener("click", e => { e.preventDefault(); abrirMarca(c.dataset.marca, c); }));
  $("#pmVoltar").onclick = () => fecharMarca();
  addEventListener("popstate", () => fecharMarca(true));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && modal.hidden) fecharMarca(); });

  filtrar();
  desenharSacola();
  const inicial = P.findIndex(p => "#" + p.id === location.hash);
  atual = inicial >= 0 ? inicial : 0;
  const doCatalogo = TODOS.find(p => "#" + p.id === location.hash);
  aplicarTema(P[atual], .01);
  mostrarInfo(P[atual]);
  assentar(P[atual]);
  if (doCatalogo) abrir(doCatalogo.id);
})();
