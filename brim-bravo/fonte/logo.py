"""Desenha o nome da abertura em vetor (nítido em qualquer tamanho): uma linha no computador, duas no celular.
uso: python3 fonte/logo.py site/assets/fontes/michroma.woff2"""
import re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

f = TTFont(sys.argv[1]); gs, cm, hm = f.getGlyphSet(), f.getBestCmap(), f['hmtx']; em = f['head'].unitsPerEm
def desenha(classe, linhas, extra):
    todas = []
    for t in linhas:
        pos, x = [], 0
        for c in t: pos.append((cm[ord(c)], x)); x += hm[cm[ord(c)]][0]
        b = BoundsPen(gs)
        for g, dx in pos: gs[g].draw(TransformPen(b, (1, 0, 0, 1, dx, 0)))
        todas.append((pos, b.bounds[0], b.bounds[2] - b.bounds[0]))
    h = BoundsPen(gs); gs[cm[ord('I')]].draw(h); cap = h.bounds[3]; k = 1000 / max(w for _, _, w in todas); p = SVGPathPen(gs, lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
    for i, (pos, x0, w) in enumerate(todas):
        for g, dx in pos: gs[g].draw(TransformPen(p, (k, 0, 0, -k, (dx - x0) * k + (1000 - w * k) / 2, (cap + i * 1.12 * em) * k)))
    alto = (cap + (len(linhas) - 1) * 1.12 * em) * k
    return f'<svg class="logo {classe}" viewBox="0 0 1000 {alto:.0f}" {extra}><path fill="#f6f8fa" stroke="#f6f8fa" stroke-width="{em * k * .045:.1f}" d="{p.getCommands()}"/></svg>'  # o contorno engrossa a letra, que só existe fina

novo = desenha('larga', ['BRIM BRAVO'], 'role="img" aria-label="Brim Bravo"') + '\n  ' + desenha('pilha', ['BRIM', 'BRAVO'], 'role="img" aria-label="Brim Bravo"')
h = open('site/index.html').read(); h = re.sub(r'\s*<svg class="logo.*?</svg>', '', h, flags=re.S)
tela = '<canvas id="banner" aria-hidden="true"></canvas>'; assert tela in h
open('site/index.html', 'w').write(h.replace(tela, tela + '\n  ' + novo))
