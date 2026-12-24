// O passeio: quadros dos vídeos desenhados conforme a rolagem. Guarda só os quadros perto da posição atual.
const JANELA = 14;
export function criaPasseio(tela, { trechos, quadros, pasta, foco = () => 50 }) {
  const ctx = tela.getContext('2d', { alpha: false }), total = trechos * quadros;
  const mapas = new Map(), pedidos = new Set(), arquivos = new Map();
  let alvo = 0, pos = 0, rodando = false, ultimo = 0, feito = -1, ligado = false;
  const nome = (i) => `${pasta}/${Math.floor(i / quadros) + 1}-${String(i % quadros).padStart(2, '0')}.webp`;
  const arquivo = (i) => { if (!arquivos.has(i)) arquivos.set(i, fetch(nome(i)).then((r) => { if (!r.ok) throw 0; return r.blob(); }).catch(() => { arquivos.delete(i); return null; })); return arquivos.get(i); };
  async function abre(i) {
    if (i < 0 || i >= total || mapas.has(i) || pedidos.has(i)) return;
    pedidos.add(i);
    try { const b = await arquivo(i); if (b && Math.abs(i - pos) <= JANELA * 2) { mapas.set(i, await createImageBitmap(b)); acorda(); } } catch { /* tenta de novo na próxima passada */ }
    pedidos.delete(i);
  }
  function janela(c) {
    const ida = alvo >= pos ? 1 : -1;
    for (let k = 0; k <= JANELA; k++) { abre(c + k * ida); if (k < 5) abre(c - k * ida); }
    for (const [i, m] of mapas) if (Math.abs(i - c) > JANELA + 6) { m.close(); mapas.delete(i); }
  }
  function desenha(c) {
    let melhor = -1; // se o quadro certo ainda não chegou, usa o mais próximo do mesmo trecho
    for (const i of mapas.keys()) if (melhor < 0 || Math.abs(i - c) < Math.abs(melhor - c)) melhor = i;
    if (melhor < 0 || melhor === feito) return;
    if (Math.abs(melhor - c) > 8) { tela.classList.remove('pronta'); feito = -1; return; } // sem quadro perto: aparece a foto do cômodo
    const m = mapas.get(melhor), W = tela.width, H = tela.height, e = Math.max(W / m.width, H / m.height), w = m.width * e, h = m.height * e;
    ctx.drawImage(m, (W - w) * foco(melhor / quadros) / 100, (H - h) / 2, w, h); feito = melhor; tela.classList.add('pronta');
  }
  function quadro(t) {
    const d = Math.min(.05, (t - ultimo) / 1000 || .016); ultimo = t;
    if (Math.abs(alvo - pos) > quadros * 1.2) pos = alvo; // pulo de cômodo
    pos += (alvo - pos) * (1 - Math.exp(-d * 9)); if (Math.abs(alvo - pos) < .3) pos = alvo;
    const c = Math.min(total - 1, Math.max(0, Math.round(pos))); janela(c); desenha(c);
    if (pos !== alvo) requestAnimationFrame(quadro); else rodando = false;
  }
  function acorda() { if (!rodando && ligado) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } }
  const mede = () => { const k = Math.min(1.5, devicePixelRatio || 1), w = Math.round(tela.clientWidth * k), h = Math.round(tela.clientHeight * k); if (w && (w !== tela.width || h !== tela.height)) { tela.width = w; tela.height = h; feito = -1; acorda(); } };
  new ResizeObserver(mede).observe(tela); mede();
  return {
    vai(v) { alvo = Math.min(total - 1, Math.max(0, v)); acorda(); },
    // baixa tudo em ordem, poucos por vez, para a rolagem não esperar
    async baixa() { if (ligado) return; ligado = true; acorda(); let i = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (i < total) await arquivo(i++); })); },
  };
}
