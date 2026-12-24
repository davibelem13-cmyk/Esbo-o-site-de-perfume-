// O passeio: quadros dos vídeos desenhados conforme a rolagem. Guarda só os quadros perto da posição atual.
const FRENTE = 16, TRAS = 4, LONGE = 14;
export function criaPasseio(tela, { trechos, quadros, pasta, foco = () => 50 }) {
  const ctx = tela.getContext('2d', { alpha: false }), total = trechos * quadros;
  const mapas = new Map(), pedidos = new Set(), arquivos = new Map();
  let alvo = 0, pos = 0, rodando = false, ultimo = 0, feito = '', perto = false, baixando = false;
  const escala = Math.min(1.35, devicePixelRatio || 1);
  let leve = false, lentos = 0; // aparelho lento: não mistura quadros
  const nome = (i) => `${pasta}/${Math.floor(i / quadros) + 1}-${String(i % quadros).padStart(2, '0')}.webp`;
  const arquivo = (i) => { if (!arquivos.has(i)) arquivos.set(i, fetch(nome(i)).then((r) => { if (!r.ok) throw 0; return r.blob(); }).catch(() => { arquivos.delete(i); return null; })); return arquivos.get(i); };
  async function abre(i) {
    if (i < 0 || i >= total || mapas.has(i) || pedidos.has(i)) return;
    pedidos.add(i);
    try { const b = await arquivo(i); if (b && Math.abs(i - pos) <= FRENTE + 4) { mapas.set(i, await createImageBitmap(b)); acorda(); } } catch { /* tenta de novo na próxima passada */ }
    pedidos.delete(i);
  }
  function janela(c) {
    const ida = alvo >= pos ? 1 : -1;
    for (let k = 0; k <= FRENTE; k++) { abre(c + k * ida); if (k <= TRAS) abre(c - k * ida); }
    for (const [i, m] of mapas) if (Math.abs(i - c) > FRENTE + 4) { m.close(); mapas.delete(i); }
  }
  function pinta(i, forca) {
    const m = mapas.get(i), W = tela.width, H = tela.height, e = Math.max(W / m.width, H / m.height), w = m.width * e, h = m.height * e;
    ctx.globalAlpha = forca; ctx.drawImage(m, (W - w) * foco(i / quadros) / 100, (H - h) / 2, w, h);
  }
  function desenha() {
    const p = leve ? Math.round(pos) : pos, a = Math.floor(p), f = p - a, sim = mapas.has(a) && (f < .02 || mapas.has(a + 1));
    if (sim) { // entre dois quadros, mistura os vizinhos: o movimento não anda aos degraus
      const chave = a + ':' + f.toFixed(2); if (chave === feito) return;
      pinta(a, 1); if (f >= .02) pinta(a + 1, f); feito = chave;
    } else {
      let melhor = -1; for (const i of mapas.keys()) if (melhor < 0 || Math.abs(i - pos) < Math.abs(melhor - pos)) melhor = i;
      if (melhor < 0 || Math.abs(melhor - pos) > LONGE) { tela.classList.remove('pronta'); feito = ''; return; } // sem quadro perto: aparece a foto do cômodo
      if (feito === 'so' + melhor) return; pinta(melhor, 1); feito = 'so' + melhor;
    }
    tela.classList.add('pronta');
  }
  function quadro(t) {
    if (!leve && t - ultimo > 24 && t - ultimo < 400) { if (++lentos > 8) { leve = true; } } else if (lentos > 0) lentos -= .25;
    const d = Math.min(.05, (t - ultimo) / 1000 || .016); ultimo = t;
    if (Math.abs(alvo - pos) > quadros * 1.2) pos = alvo; // pulo de cômodo
    pos += (alvo - pos) * (1 - Math.exp(-d * 8)); if (Math.abs(alvo - pos) < .04) pos = alvo;
    janela(Math.round(pos)); desenha();
    if (pos !== alvo) requestAnimationFrame(quadro); else rodando = false;
  }
  function acorda() { if (!rodando && perto) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } }
  const mede = () => { const w = Math.round(tela.clientWidth * escala), h = Math.round(tela.clientHeight * escala); if (w && (w !== tela.width || h !== tela.height)) { tela.width = w; tela.height = h; feito = ''; acorda(); } };
  new ResizeObserver(mede).observe(tela); mede();
  return {
    // para sempre num quadro inteiro, que é o mais nítido
    vai(v) { const n = Math.round(Math.min(total - 1, Math.max(0, v))); if (n !== alvo) { alvo = n; acorda(); } },
    chega() { perto = true; acorda(); },
    // baixa do esparso ao completo: logo cedo já há um quadro perto de qualquer posição
    async baixa() {
      if (baixando) return; baixando = true;
      const ordem = [], ja = new Set(); for (const p of [8, 4, 2, 1]) for (let i = 0; i < total; i += p) if (!ja.has(i)) { ja.add(i); ordem.push(i); }
      let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < ordem.length) await arquivo(ordem[i++]); }));
    },
  };
}
