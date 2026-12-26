# quadros deitados (2560x1440) a partir das fotos em pé: o estúdio é alargado para os lados
import cv2,numpy as np,os
I='/mnt/project-files/center-moveis/quadros-estudio-hd/';O='/mnt/project-files/center-moveis/quadros-estudio-pc/';os.makedirs(O,exist_ok=True)
W,H=2560,1440;rng=np.random.default_rng(3);out=[]
# nome: (topo, base) do trecho aproveitado da foto em pé
C={'1-comeco-eclipse':(560,2560),'2-sofa':(700,2560),'3-geladeira':(250,2850),'4-televisao':(620,2420),'5-fogao':(330,2900),'6-fim-logo':(420,2420)}
for n,(a,b) in C.items():
    f=cv2.imread(I+n+'.jpg')[a:b];s=H/(b-a);w=round(1728*s);f=cv2.resize(f,(w,H),interpolation=cv2.INTER_AREA).astype(np.float32)
    x0=(W-w)//2;g=np.zeros((H,W,3),np.float32);k=max(12,int(w*.03))
    lados=[]
    for e in (f[:,:k],f[:,-k:]):
        c=e.mean(1,keepdims=True);lados.append(cv2.GaussianBlur(c,(1,0),sigmaX=.1,sigmaY=5) if 0 else cv2.GaussianBlur(np.repeat(c,3,1),(3,31),0)[:,1:2])
    x=np.arange(W,dtype=np.float32)
    d=np.where(x<W/2,(x0-x),(x-(x0+w)))/max(x0,1);q=.42+.58*np.exp(-np.clip(d,0,None)**2*1.6)
    g[:,:W//2]=lados[0];g[:,W//2:]=lados[1]
    fe=int(w*.05);m=np.zeros(W,np.float32);r=np.arange(w);m[x0:x0+w]=np.clip(np.minimum(r,w-1-r)/fe,0,1);m=m*m*(3-2*m)
    full=g.copy();full[:,x0:x0+w]=f
    p=g*(1-m[None,:,None])+full*m[None,:,None];p*=q[None,:,None]
    gr=rng.normal(0,1.3,(H,W,1)).astype(np.float32);p+=gr*(1-m[None,:,None]*.8)
    p=np.clip(p,0,255).astype(np.uint8);cv2.imwrite(O+n+'.jpg',p,[1,94]);out.append(cv2.resize(p,(960,540),interpolation=cv2.INTER_AREA))
cv2.imwrite('t.jpg',np.vstack([np.hstack(out[i:i+2]) for i in (0,2,4)]))
