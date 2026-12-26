# Abertura profissional: painéis com a logo correm, a câmera entra e passa pelos ambientes. python filme4.py saida.mp4 [tempos p/ conferir]
import cv2,numpy as np,sys,subprocess
from concurrent.futures import ThreadPoolExecutor
cv2.setNumThreads(1);Z=np.load('f4.npz');W,H,FPS,DUR=864,1296,30,8.4
F=[None]+[Z['f%d'%k] for k in range(1,7)];VZ=cv2.imread('f6v.png');vao,piso,topo=Z['vao'],Z['piso'],Z['topo']
X0,X1,Y0,Y1=112,914,318,1160;xl,xr=501,523
s5=lambda t:(lambda u:u*u*u*(u*(6*u-15)+10))(float(np.clip(t,0,1)))
out=lambda t:1-(1-float(np.clip(t,0,1)))**3
def enq(im,z,cx,cy):  # recorte com zoom z em torno de (cx,cy) relativo
    h,w=im.shape[:2];s=max(W/w,H/h)*z;x=np.clip(cx*w*s-W/2,0,w*s-W);y=np.clip(cy*h*s-H/2,0,h*s-H)
    return cv2.warpAffine(im,np.float32([[s,0,-x],[0,s,-y]]),(W,H),flags=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA)
g=np.zeros((F[1].shape[0]-Y1,F[1].shape[1]),np.float32)
def porta(t):
    ab=s5((t-.55)/1.5);b=F[1].copy()
    if ab>0:
        de=int(round(ab*(xl+3-X0+4)));k=min(1,ab*6);v=vao.astype(np.float32)
        b[:Y0]=cv2.addWeighted(F[1][:Y0],1-k,topo,k,0);b[Y1:]=cv2.addWeighted(F[1][Y1:],1-k,piso,k,0)
        pl=F[1][Y0:Y1,X0:xl+3];pr=F[1][Y0:Y1,xr-3:X1];wl,wr=pl.shape[1]-de,pr.shape[1]-de;v=vao.copy();xx=np.arange(v.shape[1])
        som=1-.45*(np.exp(-np.maximum(xx-max(wl,0),0)/18.)+np.exp(-np.maximum(v.shape[1]-max(wr,0)-xx,0)/18.))*(1-ab);v=(v*som[None,:,None]).clip(0,255).astype(np.uint8)
        if wl>0:v[:,:wl]=pl[:,de:]
        if wr>0:v[:,v.shape[1]-wr:]=pr[:,:wr]
        b[Y0:Y1,X0:X1]=v
    return b
fz=F[1].shape;RS=max(W/fz[1],H/fz[0])
def cena(t):
    # aproxima até o vão ocupar a tela e segue devagar sala adentro
    p=s5((t-1.0)/1.9);z=1.0+.02*min(t,1.5)+.75*p**1.5+.035*max(0,t-2.2);cx,cy=.506,.504
    if t<2.95:return enq(porta(t),z,cx,cy)
    S=RS*z;h,w=fz[:2];x=np.clip(cx*w*S-W/2,0,w*S-W);y=np.clip(cy*h*S-H/2,0,h*S-H);r=F[3];s=max((X1-X0)/r.shape[1],(Y1-Y0)/r.shape[0])*1.06
    ox,oy=int((int(r.shape[1]*s+.5)-(X1-X0))*.5),int((int(r.shape[0]*s+.5)-(Y1-Y0))*.72);k=s*S
    return cv2.warpAffine(cv2.convertScaleAbs(r,alpha=1.05),np.float32([[k,0,(X0-ox)*S-x],[0,k,(Y0-oy)*S-y]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def amb(k,t,z0,z1,c0,c1):
    p=t;return enq(F[k],z0+(z1-z0)*p,c0[0]+(c1[0]-c0[0])*p,c0[1]+(c1[1]-c0[1])*p)
A=[None,(4,4.05,5.75,1.04,1.13,(.42,.5),(.38,.54)),(5,5.45,7.1,1.13,1.04,(.54,.58),(.5,.52))]
vinho=np.float32([20,8,96])
def parede(t):
    b=VZ.astype(np.float32);L=F[6].astype(np.float32);l=s5((t-7.0)/.75);return enq(np.clip(b+(L-b)*l,0,255).astype(np.uint8),1.10-.07*out((t-6.7)/1.7),.505,.45)
def faixa(a,b,p):  # painel vinho atravessa a tela e revela a cena seguinte
    x=int(round((1-p)*(W*1.45)-W*.45));lw=int(W*.45);r=a.copy();c=max(0,x+lw)
    if c<W:r[:,c:]=b[:,c:]
    x0,x1=max(0,x),min(W,x+lw)
    if x1>x0:
        q=(np.arange(x0,x1)-x)/lw;lum=(.62+.38*np.sin(np.pi*q))[None,:,None];r[:,x0:x1]=(vinho*lum).clip(0,255)
        for e in (x,x+lw-3):
            if 0<=e<W-3:r[:,e:e+3]=(13,203,252) if e!=x else (42,24,150)
    return r
def quadro(t):
    im=cena(t)
    for i,(t0) in enumerate((3.85,5.25)):
        if t>=t0:
            k,a,b,*r=A[i+1];p=s5((t-t0)/.62);n=amb(k,np.clip((t-a+.2)/(b-a+.2),0,1),*r);im=faixa(im,n,p) if p<1 else n
    if t>=6.5:
        p=s5((t-6.5)/.62);n=parede(t);im=faixa(im,n,p) if p<1 else n
    return im
def suave(t):
    N=16 if any(a<=t<a+.62 for a in (3.85,5.25,6.5)) else 5;ac=np.zeros((H,W,3),np.uint16)
    for k in range(N):ac+=quadro(t+k/N*.5/FPS)
    return (ac//N).astype(np.uint8)
if len(sys.argv)>2:
    T=[float(x) for x in sys.argv[2].split(',')];c=[cv2.resize(suave(t),(288,432),interpolation=cv2.INTER_AREA) for t in T];n=6
    c+=[np.zeros_like(c[0])]*(-len(c)%n);cv2.imwrite('t.jpg',np.vstack([np.hstack(c[i:i+n]) for i in range(0,len(c),n)]))
else:
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','21','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart','-an',sys.argv[1]],stdin=subprocess.PIPE)
    with ThreadPoolExecutor(4) as ex:
        for q in ex.map(suave,[i/FPS for i in range(int(DUR*FPS))]):p.stdin.write(cv2.cvtColor(q,cv2.COLOR_BGR2RGB).tobytes())
    p.stdin.close();p.wait()
