# começo (eclipse) e fim (logo em vetor) no mesmo estúdio da foto do sofá, 1728x3072
import cv2,numpy as np,sys
O=sys.argv[1]+'/';a=cv2.imread('h-sofa2.png').astype(np.float32);H,W=a.shape[:2];HOR=1935
yy,xx=np.mgrid[:H,:W].astype(np.float32);rng=np.random.default_rng(3)
lin=np.concatenate([a[:,20:70],a[:,W-70:W-20]],1).mean(1)
p=np.empty_like(lin)
for s,e in((0,HOR),(HOR,H)):p[s:e]=cv2.GaussianBlur(lin[s:e][:,None],(1,0) if 0 else (0,0),45,borderType=cv2.BORDER_REPLICATE)[:,0]
t=np.clip((np.arange(H)-(HOR-10))/20,0,1)[:,None];pw=np.where(np.arange(H)[:,None]<HOR,p,p[HOR-1]);pf=np.where(np.arange(H)[:,None]>=HOR,p,p[HOR]);p=pw*(1-t)+pf*t
base=np.repeat(p[:,None],W,1)
def grao(q,s=2.2):return np.clip(q+cv2.GaussianBlur(rng.normal(0,s*1.6,(H,W)).astype(np.float32),(0,0),.8)[...,None],0,255).astype(np.uint8)
def suave(im,s):
    m=cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(m,(0,0),s/4),(W,H),interpolation=cv2.INTER_CUBIC)
def reflexo(luz,f,s=26):  # espelho suave no piso
    r=np.zeros_like(luz);n=min(H-HOR,HOR);r[HOR:HOR+n]=luz[HOR-n:HOR][::-1];r=suave(r,s);fall=np.clip(1-(yy-HOR)/1150,0,1)[...,None]**1.3;r[:HOR]=0;return r*fall*f
def poe(im,src,cx,cy,w,ac=None):
    h=round(src.shape[0]*w/src.shape[1]);s=src.astype(np.float32).copy();s[...,:3]*=s[...,3:]/255;s=cv2.resize(s,(w,h),interpolation=cv2.INTER_AREA);x,y=cx-w//2,cy-h//2
    for k in (im,ac):
        if k is not None:r=k[y:y+h,x:x+w];r[:]=r*(1-s[...,3:]/255)+s[...,:3]
# logo
E=cv2.imread('emblema-v.png',-1);N=cv2.imread('nome-v.png',-1);cx,cy,D=W//2,1085,1000;d=np.hypot(xx-cx,yy-cy)
q=base.copy();g=np.exp(-np.maximum(d-D/2,0)/120)*.55+np.exp(-np.maximum(d-D/2,0)/420)*.32;g[HOR:]=0;
ac=np.zeros_like(q);poe(ac,E,cx,cy,D);poe(ac,N,cx,1755,1270);q+=reflexo(ac+g[...,None]*np.float32([20,30,150]),.42,52)
cv2.imwrite(O+'6-fim-vazio.jpg',grao(q,1.4),[1,95])

# mesma medida dos quadros do site (cel.py e pc.py), sem a logo: ela é um desenho por cima, que sobe até o topo
from PIL import Image
S=sys.argv[2]+'/';f=cv2.imread(O+'6-fim-vazio.jpg')
W2,H2=1170,2532;h=round(3072*W2/1728);c=cv2.resize(f,(W2,h),interpolation=cv2.INTER_AREA).astype(np.float32);y0,y1=210,210+h;g=np.zeros((H2,W2,3),np.float32);g[:H2//2]=c[:40].mean((0,1));g[H2//2:]=cv2.GaussianBlur(c[-40:].mean(0,keepdims=True),(0,0),70)
y=np.arange(H2,dtype=np.float32);g*=np.exp(-np.clip(np.maximum(y0-y,y-y1),0,None)/520)[:,None,None];m=np.zeros(H2,np.float32);r=np.arange(h);m[y0:y1]=np.clip(np.minimum(r,h-1-r)/120,0,1);m=(m*m*(3-2*m))[:,None,None];q=g*(1-m);q[y0:y1]+=c*m[y0:y1]
q+=rng.normal(0,1.3,(H2,W2,1))*(1-m*.8);Image.fromarray(np.clip(q,0,255).astype(np.uint8)[...,::-1]).save(S+'cel-7.webp',quality=84,method=6)
W2,H2=2560,1440;c=cv2.resize(f[420:2420],(1244,H2),interpolation=cv2.INTER_AREA).astype(np.float32);x0=658;k=37;fe=62
def lado(e):return cv2.GaussianBlur(np.repeat(e.mean(1,keepdims=True),3,1),(3,31),0)[:,1:2]
g=np.zeros((H2,W2,3),np.float32);g[:,:W2//2]=lado(c[:,:k]);g[:,W2//2:]=lado(c[:,-k:]);x=np.arange(W2,dtype=np.float32);d=np.where(x<W2/2,x0-x,x-(x0+1244))/x0;v=.42+.58*np.exp(-np.clip(d,0,None)**2*1.6);m=np.zeros(W2,np.float32);r=np.arange(1244);m[x0:x0+1244]=np.clip(np.minimum(r,1243-r)/fe,0,1);m=(m*m*(3-2*m))[None,:,None]
a=g.copy();a[:,x0:x0+1244]=c;p=(g*(1-m)+a*m)*v[None,:,None]+rng.normal(0,1.3,(H2,W2,1))*(1-m*.8);Image.fromarray(np.clip(p,0,255).astype(np.uint8)[...,::-1]).save(S+'pc-7.webp',quality=84,method=6)
