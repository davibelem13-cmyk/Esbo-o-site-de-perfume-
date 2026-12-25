# Redesenha em vetor a logo da ótica (a que temos veio de um print, com 272 px) para a abertura. Escreve o SVG dentro do index.html, entre <!--logo--> e <!--/logo-->.
# Uso: python3 fonte/logo.py <pasta com @fontsource>   Fontes: Montserrat e Kaushan Script (livres, OFL). Trocar pela logo original quando a loja mandar.
import sys,re
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
F=sys.argv[1]
def texto(t,arq,x0,x1,y0,y1,solto=0): # encaixa o texto na caixa (y1 = linha de base); solto = espaço entre letras, em fração do corpo
    f=TTFont(f'{F}/{arq}'); g=f.getGlyphSet(); c=f.getBestCmap(); hm=f['hmtx']; em=f['head'].unitsPerEm; x=0; L=[]
    for q in t: n=c[ord(q)]; L.append((n,x)); x+=hm[n][0]+solto*em
    def caixa(l):
        b=BoundsPen(g); [g[n].draw(TransformPen(b,(1,0,0,1,p,0))) for n,p in l]; return b.bounds
    a,_,d,_=caixa(L); ref=caixa([(c[ord('C' if t[0]!='B' else 'B')],0)]); sy=(y1-y0)/ref[3]; sx=(x1-x0)/(d-a); p=SVGPathPen(g,ntos=lambda v:str(round(v,1)).rstrip('0').rstrip('.') if '.' in str(round(v,1)) else str(round(v,1)))
    for n,q in L: g[n].draw(TransformPen(p,(sx,0,0,-sy,x0+(q-a)*sx,y1)))
    return p.getCommands()
M='@fontsource/montserrat/files/montserrat-latin-%d-normal.woff2'
O=texto('ÓTICAS',M%500,330,760,532,588,.2); C=texto('CAMPO VISUAL',M%800,62,1022,616,716,-.03); S=texto('SUA VISÃO LEVADA A SÉRIO',M%500,158,944,751,780,.16); B=texto('Belém-PE','@fontsource/kaushan-script/files/kaushan-script-latin-400-normal.woff2',366,738,836,914)
raios=''.join(f'<path d="M540 {y} L540 {y+l}" transform="rotate({i*7.5} 540 338)"/>' for i in range(48) for y,l in [(238+(i%3)*5,38+(i*7%5)*4)])
svg=f'''<svg class="aro" viewBox="0 0 1088 1088" aria-hidden="true"><defs>
<radialGradient id="lA" cx=".5" cy=".28" r=".85"><stop offset="0" stop-color="#1f97f6"/><stop offset=".45" stop-color="#0a5fdc"/><stop offset="1" stop-color="#06309f"/></radialGradient>
<linearGradient id="lO" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b7a45"/><stop offset=".14" stop-color="#fff6cf"/><stop offset=".26" stop-color="#b79a55"/><stop offset=".45" stop-color="#d9e3ea"/><stop offset=".62" stop-color="#8f7b48"/><stop offset=".84" stop-color="#ffefae"/><stop offset="1" stop-color="#94814e"/></linearGradient>
<linearGradient id="lT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset=".5" stop-color="#ecd9a0"/><stop offset="1" stop-color="#b8964c"/></linearGradient>
<linearGradient id="lP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d98a5"/><stop offset=".45" stop-color="#ffffff"/><stop offset="1" stop-color="#b9a472"/></linearGradient>
<radialGradient id="lI"><stop offset=".3" stop-color="#8ff0ff"/><stop offset=".55" stop-color="#2aa6f5"/><stop offset=".82" stop-color="#0b4fc4"/><stop offset="1" stop-color="#051c6b"/></radialGradient></defs>
<circle class="disco" cx="544" cy="544" r="524" fill="url(#lA)"/><circle class="anel" cx="544" cy="544" r="527" fill="none" stroke="url(#lO)" stroke-width="22" pathLength="1" transform="rotate(-90 544 544)"/></svg>
<svg class="nome" viewBox="0 0 1088 1088" aria-hidden="true"><path fill="url(#lT)" d="{O}"/><path fill="none" stroke="#9dbbe6" stroke-width="4" d="M106 557H290M796 557H980M233 872H342M756 872H858"/><path fill="#fff" d="{C}"/><path fill="#8db6f3" d="{S}"/><path fill="url(#lT)" d="{B}"/></svg>
<svg class="globo" viewBox="0 0 1088 1088" aria-hidden="true"><defs><clipPath id="lC"><path class="fenda"/></clipPath></defs><path class="branco" fill="#f4f8ff"/><g clip-path="url(#lC)"><circle cx="540" cy="338" r="118" fill="url(#lI)"/><g class="raios" stroke="#bff6ff" stroke-width="3.4" stroke-linecap="round" opacity=".45">{raios}</g><circle class="pupila" cx="540" cy="338" r="46" fill="#02040f"/><path class="sombra" fill="#061a5c" opacity=".35"/><ellipse class="brilho" cx="586" cy="296" rx="17" ry="23" fill="#fff" transform="rotate(28 586 296)"/></g><path class="cima" fill="url(#lP)"/><path class="baixo" fill="url(#lP)"/></svg>'''
p=__file__.replace('fonte/logo.py','site/index.html'); h=open(p).read(); novo=re.sub(r'<!--logo-->.*?<!--/logo-->',lambda _:'<!--logo-->'+svg.replace('\n','')+'<!--/logo-->',h,flags=re.S); assert '<!--logo-->' in h; open(p,'w').write(novo); print(len(svg))
