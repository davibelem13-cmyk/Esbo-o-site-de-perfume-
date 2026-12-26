"""Tira o fundo preto da logo e redesenha em vetor, peça por peça. uso: python3 logo.py ../site (pip install potracer scipy)"""
import sys,os,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
import potrace
E=2
def pecas(f):
    im=Image.open(f).convert('RGB'); W,H=im.size
    g=np.asarray(im.resize((W*E,H*E),Image.LANCZOS)); r=g[...,0]>127; am=nd.uniform_filter(np.asarray(im.resize((W*E,H*E),Image.BICUBIC))[...,1].astype('f4'),5)
    lab,n=nd.label(r); out=[]
    for i,s in enumerate(nd.find_objects(lab),1):
        m=lab[s]==i
        if m.sum()<60*E*E: continue
        cor='a' if np.median(g[s][...,1][m])>100 else 'v'
        m=nd.gaussian_filter(np.pad(m,4).astype("f4"),4 if s[1].stop-s[1].start>900*E else 1)>.5; y0,x0=s[0].start-4,s[1].start-4
        d=''
        P=lambda p:'%g %g'%(round((p.x+x0)/E,1),round((p.y+y0)/E,1))
        for c in potrace.Bitmap(~m).trace(turdsize=20,alphamax=1.05,opttolerance=.5):
            d+='M'+P(c.start_point)
            for q in c.segments: d+=('L'+P(q.c)+'L'+P(q.end_point)) if q.is_corner else 'C'+P(q.c1)+' '+P(q.c2)+' '+P(q.end_point)
            d+='Z'
        out.append(dict(c=cor,d=d,x=round(s[1].start/E,1),y=round(s[0].start/E,1),w=round((s[1].stop-s[1].start)/E,1),h=round((s[0].stop-s[0].start)/E,1)))
    return W,H,sorted(out,key=lambda o:o['x'])
COR={'v':'#fe0000','a':'#ffcc01'}
def svg(W,H,ps,ant='',vb=None): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb or f"0 0 {W} {H}"}">{ant}'+''.join(f'<path fill="{COR[c]}" fill-rule="evenodd" d="{"".join(o["d"] for o in ps if o["c"]==c)}"/>' for c in 'va')+'</svg>'
if __name__=='__main__':
    S=sys.argv[1]; A=os.path.dirname(os.path.abspath(__file__))+'/logo/'
    W,H,a=pecas(A+'logo-arco.jpg'); open(S+'/assets/logo/qbombom.svg','w').write(svg(W,H,a))
    w,h,r=pecas(A+'logo-reta.jpg'); open(S+'/assets/logo/qbombom-reta.svg','w').write(svg(w,h,r))
    q=[o for o in a if o['x']<110 and o['w']<300]   # o Q com o palito vira o ícone
    open(S+'/assets/logo/icone.svg','w').write(svg(0,0,q,'<rect x="-34" y="50" width="272" height="272" rx="60" fill="#fff"/>','-34 50 272 272'))
    # peças separadas para a abertura: q, palito, letras, arco e o resto (sorvetes e o R)
    def tipo(o):
        if o['w']>900: return 'arco'
        if o['x']<110: return 'q' if o['c']=='v' else 'palito'
        return 'letra' if o['h']>90 else 'fim'
    open(S+'/logo.js','w').write('// Logo em vetor para a abertura. Gerado por fonte/logo.py\nwindow.LOGO = '+json.dumps(dict(W=W,H=H,p=[dict(t=tipo(o),c=COR[o['c']],d=o['d'],x=o['x'],y=o['y'],w=o['w'],h=o['h']) for o in a]))+';\n')
