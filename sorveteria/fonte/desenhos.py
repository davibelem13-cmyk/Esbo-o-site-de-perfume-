"""Pedaços de fruta e rótulos desenhados por código, para vestir os modelos. Saída em PNG na pasta /tmp/desenhos."""
import math,random,os,subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
D='/tmp/desenhos'; os.makedirs(D,exist_ok=True)
E=200   # pontos por cm
def rgb(h,a=255): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
def mis(a,b,t): return tuple(int(x+(y-x)*t) for x,y in zip(rgb(a),rgb(b)))
def forma(R,n,f): return [(R*f(2*math.pi*k/n)*math.cos(2*math.pi*k/n),R*f(2*math.pi*k/n)*math.sin(2*math.pi*k/n)) for k in range(n)]
def carimbo(R,f,cheio=True): 
    L=int(R*2.6); i=Image.new('RGBA',(L,L),(0,0,0,0)); f(ImageDraw.Draw(i),L/2,R,i)
    if cheio: i.putalpha(i.getchannel('A').point(lambda v:255 if v>60 else 0))
    return i
def poli(d,c,pts,cor): d.polygon([(c+x,c+y) for x,y in pts],fill=cor)
def morango(r):
    def f(d,c,R,i):
        def g(t):   # coração: largo em cima, ponta embaixo
            s=math.sin(t); return .8+.12*max(0,s)**2+(.24*max(0,s)**9)-.16*math.exp(-((t-4.712)/.32)**2)+.05*math.cos(t)**2
        for e,cor in ((1,'#8f0a1c'),(.95,'#c4142b'),(.87,'#d9243b'),(.72,'#e8485a'),(.56,'#f27a83'),(.4,'#f9a9a6'),(.2,'#fbd0c8')): poli(d,c,forma(R*e,160,g),rgb(cor))
        for k in range(34):
            t=2*math.pi*k/34+r.uniform(-.06,.06); q=R*g(t); a=r.uniform(.3,.45); b=r.uniform(.66,.82); d.line([(c+q*a*math.cos(t),c+q*a*math.sin(t)),(c+q*b*math.cos(t),c+q*b*math.sin(t))],fill=rgb('#f39a9c'),width=max(2,int(R*.018)))
        for k in range(22):
            t=2*math.pi*k/22+r.uniform(-.08,.08); q=R*g(t)*.955; x,y=c+q*math.cos(t),c+q*math.sin(t); s=R*.026; d.ellipse((x-s,y-s*1.5,x+s,y+s*1.5),fill=rgb('#e9b04a'))
    return f
def citrico(casca,pele,gomo,claro):
    def g(r):
        def f(d,c,R,i):
            for e,cor in ((1,casca),(.93,pele),(.85,claro)): d.ellipse((c-R*e,c-R*e,c+R*e,c+R*e),fill=rgb(cor))
            n=9
            for k in range(n):
                a=2*math.pi*k/n; b=a+2*math.pi/n; m=.07; p=[(c+R*.09*math.cos((a+b)/2),c+R*.09*math.sin((a+b)/2))]+[(c+R*.8*math.cos(a+m+(b-a-2*m)*q/10),c+R*.8*math.sin(a+m+(b-a-2*m)*q/10)) for q in range(11)]
                d.polygon(p,fill=rgb(gomo))
                for _ in range(16):
                    t=r.uniform(a+m*1.6,b-m*1.6); q=r.uniform(.25,.62)*R; d.line([(c+q*math.cos(t),c+q*math.sin(t)),(c+(q+R*.15)*math.cos(t),c+(q+R*.15)*math.sin(t))],fill=rgb(claro,150),width=max(2,int(R*.03)))
        return f
    return g
def pedaco(borda,meio,fibra,quina=4):
    def g(r):
        fase=r.random()*6
        def f(d,c,R,i):
            a,b,k=r.uniform(.06,.16),r.uniform(.05,.1),r.uniform(0,6); h=lambda t:.8+a*math.cos(2*t+fase)+b*math.cos(3*t+k)+.035*math.cos(5*t+fase+k)
            for e,cor in ((1,borda),(.9,mis_hex(borda,meio,.6)),(.74,meio)): poli(d,c,forma(R*e,90,h),rgb(cor))
            for _ in range(22):
                x,y=r.uniform(-.55,.55)*R,r.uniform(-.55,.55)*R; d.line([(c+x,c+y),(c+x+R*.1,c+y+R*.42)],fill=rgb(fibra,130),width=max(2,int(R*.035)))
        return f
    return g
def mis_hex(a,b,t): return '#%02x%02x%02x'%mis(a,b,t)[:3]
def semente(r):
    def f(d,c,R,i):
        for e,a in ((1,70),(.8,90)): d.ellipse((c-R*e,c-R*1.2*e,c+R*e,c+R*1.2*e),fill=rgb('#ff8a00',a))
        d.ellipse((c-R*.45,c-R*.68,c+R*.45,c+R*.68),fill=rgb('#1d120c')); d.ellipse((c-R*.22,c-R*.42,c-R*.02,c-R*.1),fill=rgb('#6d5140'))
    return f
def uva(r):
    def f(d,c,R,i):
        for e,cor in ((1,'#32104f'),(.94,'#4f1f78'),(.86,'#7a49a3'),(.7,'#8f61b5'),(.45,'#a47cc4')): d.ellipse((c-R*e,c-R*e*.84,c+R*e,c+R*e*.84),fill=rgb(cor))
        for k in range(12): t=k*.5236+r.uniform(-.1,.1); d.line([(c+R*.3*math.cos(t),c+R*.26*math.sin(t)),(c+R*.74*math.cos(t),c+R*.62*math.sin(t))],fill=rgb('#9b70bf'),width=max(2,int(R*.02)))
        for x in (-.17,.17): d.ellipse((c+R*(x-.09),c-R*.24,c+R*(x+.09),c+R*.24),fill=rgb('#5b3420')); d.ellipse((c+R*(x-.05),c-R*.17,c+R*(x+.01),c+R*.05),fill=rgb('#8a5a3a'))
    return f
def fita(cor,esp=.18):
    def g(r):
        k=r.uniform(-1,1)
        def f(d,c,R,i):
            p=[(c+R*(-1+2*q/14),c+R*k*.22*math.sin(q/14*3.1)) for q in range(15)]; d.line(p,fill=rgb(cor),width=int(R*esp),joint='curve')
        return f
    return g
#        fruta: lista de (desenho, raio cm min, max, quantos)
FRUTAS={'morango':[(morango,.62,1.0,11),(pedaco('#a30d22','#d32a3d','#f58a8a'),.1,.22,34)],
 'limao':[(citrico('#5f9a1e','#eef5cf','#c4e356','#e8f7b0'),.85,1.1,7),(pedaco('#5f9a1e','#86bb3a','#bfe07a'),.05,.12,60)],
 'uva':[(uva,.55,.8,12),(pedaco('#3b0f5c','#5d2486','#8c4bb4'),.08,.2,26)],
 'abacaxi':[(pedaco('#dd8f00','#f9bf1e','#ffe27a',3),.5,.85,14),(pedaco('#dd8f00','#f9bf1e','#ffe27a'),.12,.25,26)],
 'maracuja':[(semente,.2,.29,58)],
 'manga':[(pedaco('#e06a00','#fb9415','#ffc46a',4),.45,.8,15),(pedaco('#e06a00','#fb9415','#ffc46a'),.12,.25,24)],
 'coco':[(fita('#ffffff',.42),.13,.3,120),(fita('#ead9b8',.4),.1,.24,70)],
 'chocolate':[(pedaco('#1c0903','#32140a','#4a2010'),.1,.26,46)],
 'milho':[(pedaco('#eda51a','#ffd03e','#ffe58a'),.14,.27,40)]}
def fruta(n,sem=4):
    """folha de 5,2 x 8,8 cm com os pedaços espalhados sem se encostar"""
    r=random.Random(sem); W,H=int(5.2*E),int(8.8*E); im=Image.new('RGBA',(W,H),(0,0,0,0)); pos=[]
    for des,a,b,q in FRUTAS[n]:
        for _ in range(q):
            for t in range(60):
                R=r.uniform(a,b); x,y=r.uniform(-.1,5.3),r.uniform(0,8.8)
                if all((x-X)**2+(y-Y)**2>((R+Q)*(.95 if R>.3 else .85))**2 for X,Y,Q in pos): break
            else: continue
            pos.append((x,y,R)); c=carimbo(R*E,des(r),des is not semente).rotate(r.uniform(-70,70) if des is not semente else r.uniform(-30,30),Image.BICUBIC)
            if R>.3: c=c.resize((int(c.width*r.uniform(.72,1)),c.height),Image.LANCZOS)
            im.alpha_composite(c,(max(0,int(x*E-c.width/2)),max(0,int(y*E-c.height/2)))) if x*E-c.width/2>=0 and y*E-c.height/2>=0 else im.paste(c,(int(x*E-c.width/2),int(y*E-c.height/2)),c)
    im=im.filter(ImageFilter.GaussianBlur(2.2)); p=f'{D}/{n}.png'; im.save(p); return p
def rotulo(n,circ,alt,logo_cm,logo_z,fundo='#ee1712',sem=2):
    """papel do pote da loja: vermelho, logo branca na frente (e atrás) e Qs miúdos espalhados"""
    p=f'{D}/{n}.png'; q=130; W,H=int(circ*q),int(alt*q); r=random.Random(sem); im=Image.new('RGB',(W,H),fundo)
    lg=Image.open(peca_logo('branca')); lw=int(logo_cm*q); lg=lg.resize((lw,lg.height*lw//lg.width),Image.LANCZOS); Q=Image.open(peca_logo('q')); pos=[]
    cx=[int(u*W) for u in (.75,.25)]; cy=int(H-logo_z*q)
    for _ in range(4000):
        t=r.choice((.42,.5,.62,.8,.95))*q; x,y=r.uniform(0,W),r.uniform(-.1*q,H+.1*q)
        if any(abs(x-c)<lw/2+t*.62 and abs(y-cy)<lg.height/2+t*.62 for c in cx): continue
        if any(min(abs(x-X),W-abs(x-X))**2+(y-Y)**2<((t+T)*.5+.42*q)**2 for X,Y,T in pos): continue
        pos.append((x,y,t)); i=Q.resize((int(t*Q.width/Q.height),int(t)),Image.LANCZOS).rotate(r.uniform(-14,14),Image.BICUBIC,expand=True)
        for dx in (-W,0,W): im.paste(i,(int(x+dx-i.width/2),int(y-i.height/2)),i)
    for c in cx: im.paste(lg,(int(c-lw/2),int(cy-lg.height/2)),lg)
    im.save(p); return p
def peca_logo(qual):
    """partes da logo em PNG: 'branca' (inteira, em branco) ou 'q' (só o Q branco com o palito amarelo)"""
    p=f'{D}/logo-{qual}.png'
    if os.path.exists(p): return p
    js=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/logo.js')
    open(D+'/pl.js','w').write(f"""global.window={{}};require({os.path.abspath(js)!r});const L=window.LOGO,so={str(qual=='q').lower()};const P=L.p.filter(p=>!so||p.t=='q'||p.t=='palito');
const x=Math.min(...P.map(p=>p.x))-4,y=Math.min(...P.map(p=>p.y))-4,w=Math.max(...P.map(p=>p.x+p.w))+4-x,h=Math.max(...P.map(p=>p.y+p.h))+4-y,k=so?3:1.6;
const s=`<style>*{{margin:0}}</style><svg xmlns="http://www.w3.org/2000/svg" width="${{w*k}}" height="${{h*k}}" viewBox="${{x}} ${{y}} ${{w}} ${{h}}">`+P.map(p=>`<path fill-rule="evenodd" fill="${{so&&p.t=='palito'?'#ffb700':'#fff'}}" d="${{p.d}}"/>`).join('')+'</svg>';
const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const g=await b.newPage({{viewport:{{width:Math.ceil(w*k),height:Math.ceil(h*k)}}}});await g.setContent(s);await g.screenshot({{path:{p!r},omitBackground:true}});await b.close()}})()""")
    subprocess.run(['node',D+'/pl.js'],check=True); return p
def pingado(n,base,cald,sem=1):
    """creme do milkshake com calda escorrida por dentro do copo"""
    r=random.Random(sem); W,H=2000,1100; a=np.zeros((H,W,3),'f4'); a[:]=rgb(base)[:3]; m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    if cald:
        x=0
        while x<W:
            w=r.uniform(60,190); L=H*r.choice((r.uniform(.12,.3),r.uniform(.3,.75))); pts=[(x+18*math.sin(y/90+x),y) for y in range(0,int(L),12)]
            for i,(X,Y) in enumerate(pts): e=w*(1-.55*i/len(pts)); d.ellipse((X-e/2,Y-e/2,X+e/2,Y+e/2),fill=235)
            X,Y=pts[-1]; e=w*.62; d.ellipse((X-e/2,Y-e/2,X+e/2,Y+e*.8),fill=250); x+=w+r.uniform(-30,60)
        d.rectangle((0,0,W,34),fill=235)
        k=(np.asarray(m.filter(ImageFilter.GaussianBlur(9)))/255.)[...,None]*.9; a=a*(1-k)+np.array(rgb(cald)[:3])*k
    p=f'{D}/shake-{n}.png'; Image.fromarray(a.astype('u1')).save(p); return p
def logo():
    p=D+'/logo.png'
    if os.path.exists(p): return p
    s=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/assets/logo/qbombom.svg'); t=open(s).read().replace('<svg ','<svg width="1816" height="622" ')
    j=f"const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:1816,height:622}}}});await p.setContent({t!r}.replace(/^/,'<style>*{{margin:0}}</style>'));await p.screenshot({{path:'{p}',omitBackground:true}});await b.close()}})()"
    open('/tmp/desenhos/l.js','w').write(j); subprocess.run(['node','/tmp/desenhos/l.js'],check=True); return p
if __name__=='__main__':
    logo(); [fruta(n) for n in FRUTAS]; rotulo('copo',26.7,4.5,6.4,2.2); rotulo('pote',26.8,5.4,6.9,2.6,sem=5)
