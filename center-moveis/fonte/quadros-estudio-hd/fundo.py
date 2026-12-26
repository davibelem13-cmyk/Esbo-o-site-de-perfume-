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
# eclipse
cx,cy,R=867,1409,528;d=np.hypot(xx-cx,yy-cy);q=base*.33
q*=np.clip((d-R)/1.5,0,1)[...,None]*.94+.06
ang=np.arctan2(yy-cy,xx-cx);forca=.22+.78*np.exp(-((ang+.85)/.95)**2)
anel=np.exp(-(np.abs(d-R)/2.4)**2);l=(anel*forca)[...,None]*np.float32([150,225,255])*1.25
halo=(np.exp(-np.maximum(d-R,0)/34)*.42+np.exp(-np.maximum(d-R,0)/170)*.2)*(d>=R-1)*forca;l+=halo[...,None]*np.float32([18,120,250])
fx,fy=cx+R*np.cos(-.85),cy+R*np.sin(-.85);df=np.hypot(xx-fx,yy-fy);l+=(np.exp(-df/16)*1.2+np.exp(-df/85)*.42)[...,None]*np.float32([120,205,255])
l[HOR:]=0;im=q+l+reflexo(l,.55)*2.2;cv2.imwrite(O+'1-comeco-eclipse.jpg',grao(im,1.6),[1,95])
# logo
E=cv2.imread('emblema-v.png',-1);N=cv2.imread('nome-v.png',-1);cx,cy,D=W//2,1085,1000;d=np.hypot(xx-cx,yy-cy)
q=base.copy();g=np.exp(-np.maximum(d-D/2,0)/120)*.55+np.exp(-np.maximum(d-D/2,0)/420)*.32;g[HOR:]=0;q+=g[...,None]*np.float32([22,34,190])
ac=np.zeros_like(q);poe(ac,E,cx,cy,D);poe(ac,N,cx,1755,1270);q+=reflexo(ac+g[...,None]*np.float32([20,30,150]),.42,52);poe(q,E,cx,cy,D);poe(q,N,cx,1755,1270)
cv2.imwrite(O+'6-fim-logo.jpg',grao(q,1.4),[1,95])
