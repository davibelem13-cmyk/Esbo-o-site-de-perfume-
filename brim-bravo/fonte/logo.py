"""Desenha a logo BSF Multimarcas em vetor (nítida em qualquer tamanho).
uso: python3 fonte/logo.py site/assets/fontes/michroma.woff2"""
import re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

def linha(f, texto, largura, topo, espaco):
    """caminho do texto com a tinta indo de x=0 a x=largura e o topo das retas em `topo`; devolve (path, altura)"""
    gs, cm, hm = f.getGlyphSet(), f.getBestCmap(), f['hmtx']; pos, x = [], 0
    for c in texto: pos.append((cm[ord(c)], x)); x += hm[cm[ord(c)]][0] + espaco
    b = BoundsPen(gs)
    for g, dx in pos: gs[g].draw(TransformPen(b, (1, 0, 0, 1, dx, 0)))
    k = largura / (b.bounds[2] - b.bounds[0]); h = BoundsPen(gs); gs[cm[ord('F')]].draw(h); alto = h.bounds[3] * k; traco = f['head'].unitsPerEm * k * .045; p = SVGPathPen(gs, lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
    for g, dx in pos: gs[g].draw(TransformPen(p, (k, 0, 0, -k, (dx - b.bounds[0]) * k, topo + alto)))
    return f'<path fill="#fff" stroke="#fff" stroke-width="{traco:.1f}" d="{p.getCommands()}"/>', alto  # o contorno engrossa a letra, que só existe fina

f = TTFont(sys.argv[1])
a, ha = linha(f, 'BSF', 1000, 0, 0)
b, hb = linha(f, 'MULTIMARCAS', 1000, ha + 70, 0)
gorro = open('site/assets/gorro.svg').read(); miolo = re.search(r'<svg[^>]*>(.*)</svg>', gorro, re.S)[1]
svg = (f'<svg class="logo" viewBox="0 0 1000 {ha + 70 + hb:.0f}" role="img" aria-label="BSF Multimarcas">{a}{b}'
       f'<g transform="translate(66 6) rotate(-13) scale(2.65) translate(-60 -82)">{miolo}</g></svg>')
h = open('site/index.html').read()
h = re.sub(r'<svg class="logo".*?</svg>', lambda m: svg, h, flags=re.S) if 'class="logo"' in h else h.replace('<canvas id="banner" aria-hidden="true"></canvas>', '<canvas id="banner" aria-hidden="true"></canvas>\n  ' + svg)
open('site/index.html', 'w').write(h)
print(round(ha), round(hb))
