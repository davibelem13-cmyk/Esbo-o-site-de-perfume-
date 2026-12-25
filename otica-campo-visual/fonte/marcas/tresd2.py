# 2ª geração do 3D: do contorno tirado da foto (3d-v1, feito por tresd.py) sai um desenho limpo e simétrico, e do lado sai só o nome gravado.
# Cor, metal e peças (ponte, plaquetas, cristais) ficam em fonte/pecas3d.js.
import json,glob,os,sys,numpy as np,cv2
D=sys.argv[1] if len(sys.argv)>1 else 'site/assets/'; V=os.path.dirname(os.path.abspath(__file__))+'/3d-v1/'; O=D+'marcas-3d-v2/'; os.makedirs(O,exist_ok=True)
L=json.load(open('/tmp/m/seg/lentes.json')) if os.path.exists('/tmp/m/seg/lentes.json') else {}
CORTE={'ah6378-a01':7.6,'ah6379-a01':8.3,'ah6379-t05':8.1} # aros de acetato com ponte de metal: tira a ponte do contorno
NOME={'jm6073-a01':(.02,.2),'jm6073-c02':(.01,.2),'jm6092-d02':(.0,.19)}
def passo(p,m,fecha=True):
    q=np.vstack([p,p[:1]]) if fecha else p; d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; n=max(8,int(d[-1]/m)); t=np.linspace(0,d[-1],n,endpoint=not fecha); return np.stack([np.interp(t,d,q[:,i]) for i in (0,1)],1)
def fourier(p,h): # curva fechada, só com as ondas largas: sai todo dente do recorte
    z=passo(p,.25); f=np.fft.fft(z[:,0]+1j*z[:,1]); n=len(f); k=np.abs(np.fft.fftfreq(n)*n); f*=np.exp(-(k/h)**4); c=np.fft.ifft(f); return passo(np.stack([c.real,c.imag],1),.8)
def amacia(p,s,yb,fecha=True): # gaussiana sem encolher (Taubin)
    def f_(z,s): r=int(4*s/.25); g=np.exp(-(np.arange(-r,r+1)*.25/s)**2/2); g/=g.sum(); f=lambda v:np.stack([np.convolve(np.pad(v[:,i],r,mode='wrap'),g,'valid') for i in (0,1)],1); a=f(z); return a+(a-f(a))
    z=passo(p,.25,fecha); w=1/(1+np.exp((z[:,1]-yb)/1.5))[:,None]; return passo(f_(f_(z,s)*(1-w)+f_(z,3.2)*w,.8),.7) # embaixo, onde a peça é uma curva só, amacia mais
area=lambda r:abs(np.sum(r[:,0]*np.roll(r[:,1],-1)-np.roll(r[:,0],-1)*r[:,1]))/2
R=lambda a:[[round(float(x),2),round(float(y),2)] for x,y in a]
for f in sorted(glob.glob(V+'*.json')):
    k=os.path.basename(f)[:-5]; d=json.load(open(f)); aneis=[np.array(q) for p in d['pecas'] for q in p]; furos=sorted([np.array(q) for p in d['pecas'] for q in p[1:]],key=area)[-2:]
    if k=='floria-c1': furos=[np.array(q,float) for q in L.get(k,{}).get('lentes',[])] if isinstance(L.get(k),dict) else [np.array(q,float) for q in L[k]]
    dir_=max(furos,key=lambda q:q[:,0].mean())
    if k=='floria-c1': dir_=dir_*[1,-1]
    if d['tipo']=='metal' and k!='floria-c1': dir_=cv2.convexHull(dir_.astype(np.float32))[:,0].astype(float) # as plaquetas mordiam o contorno
    furo=fourier(dir_,9 if k=='floria-c1' else 5 if k=='jm4003-a02' else 13); s=dict(tipo=d['tipo'],X=d['X'],yH=d['yH'],alt=d['alt'],furo=R(furo))
    if d['tipo']!='metal':
        a=max(aneis,key=area); a=passo(a,.25)
        if k in CORTE:
            m=a[:,0]>CORTE[k]; i=np.where(m&~np.roll(m,1))[0]; seg=[]
            for j in i: # o trecho mais longo à direita do corte
                e=j; t=[]
                while m[e%len(a)] and len(t)<len(a): t.append(a[e%len(a)]); e+=1
                seg.append(t)
            s['fora']=R(amacia(np.array(max(seg,key=len)),1.3,d['yH']-6))
        else: # metade direita e o espelho dela
            i0=np.argmax(a[:,1]*(np.abs(a[:,0])<.2)-99*(np.abs(a[:,0])>=.2)); b=np.roll(a,-i0,0); b=b if b[len(b)//4,0]>0 else np.vstack([b[:1],b[:0:-1]]); meio=[p for p in b]; fim=next(j for j in range(40,len(b)) if b[j,0]<=0); h=np.array(meio[:fim]); h[0,0]=0; h=np.vstack([h,[0,h[-1,1]]]); e=h[::-1][1:-1]*[-1,1]
            s['fora']=R(amacia(np.vstack([h,e]),1.3,d['yH']-6))
    json.dump(s,open(O+k+'.json','w'),separators=(',',':'))
    if k in NOME: # letra clara sobre a haste -> só a transparência
        g=cv2.cvtColor(cv2.imread(V+k+'.webp')[462:526],cv2.COLOR_BGR2GRAY).astype(np.float32); u,v=[int(x*g.shape[1]) for x in NOME[k]]; g=g[4:60,u:v]; g=g-cv2.GaussianBlur(np.minimum(g,np.percentile(g,70)),(0,0),12); t=np.percentile(g,98.5); a=np.clip((g-.3*t)/(.55*t),0,1); a*=np.minimum(1,np.minimum(np.arange(a.shape[0]),np.arange(a.shape[0])[::-1])/6)[:,None]
        if d['espelha']: a=a[:,::-1]
        a=cv2.resize(a,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC).clip(0,1); a=np.clip((cv2.GaussianBlur(a,(0,0),1.2)-.3)/.4,0,1); q=np.full(a.shape+(4,),255,np.uint8); q[...,3]=a*255; cv2.imwrite(O+k+'-nome.webp',q,[cv2.IMWRITE_WEBP_QUALITY,90])
    print(k,s['tipo'],len(s['furo']),len(s.get('fora',[])))
from PIL import Image,ImageDraw,ImageFont
q=Image.new('L',(720,130)); ImageDraw.Draw(q).text((360,65),'Ana Hickmann',255,ImageFont.truetype(sys.argv[2] if len(sys.argv)>2 else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',92),anchor='mm'); z=Image.new('RGBA',q.size,'white'); z.putalpha(q); z.save(O+'ana-nome.webp',quality=90)
