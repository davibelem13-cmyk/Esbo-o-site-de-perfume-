# quadros em pé para o site: a foto cabe inteira na largura e o estúdio cresce para cima e para baixo; e saída em webp do celular e do computador
import cv2,numpy as np,os
from PIL import Image
P='/mnt/project-files/center-moveis/';O='/home/user/esbo-o-site-de-perfume-/center-moveis/site/assets/estudio/';os.makedirs(O,exist_ok=True)
W,H=1170,2532;rng=np.random.default_rng(5);out=[]
for i,n in enumerate(['1-comeco-eclipse','2-sofa','3-geladeira','4-televisao','5-fogao','6-fim-logo'],1):
    f=cv2.imread(P+'quadros-estudio-hd/'+n+'.jpg');h=round(3072*W/1728);f=cv2.resize(f,(W,h),interpolation=cv2.INTER_AREA).astype(np.float32);y0=210;y1=y0+h
    g=np.zeros((H,W,3),np.float32);t=cv2.GaussianBlur(f[:40].mean(0,keepdims=True),(0,0),60);b=cv2.GaussianBlur(f[-40:].mean(0,keepdims=True),(0,0),70)
    g[:H//2]=t;g[H//2:]=b;y=np.arange(H,dtype=np.float32);g*=np.exp(-np.clip(np.maximum(y0-y,y-y1),0,None)/520)[:,None,None]
    m=np.zeros(H,np.float32);r=np.arange(h);m[y0:y1]=np.clip(np.minimum(r,h-1-r)/120,0,1);m=(m*m*(3-2*m))[:,None,None];q=g*(1-m);q[y0:y1]+=f*m[y0:y1]
    q=np.clip(q+rng.normal(0,1.3,(H,W,1))*(1-m*.8),0,255).astype(np.uint8);Image.fromarray(q[...,::-1]).save(f'{O}cel-{i}.webp',quality=84,method=6)
    p=Image.open(P+'quadros-estudio-pc/'+n+'.jpg');p.save(f'{O}pc-{i}.webp',quality=84,method=6);out.append(cv2.resize(q,(312,675),interpolation=cv2.INTER_AREA))
    if i==6:p.crop((0,48,2560,48+1344)).resize((1200,630),1).save(O+'../previa2.jpg',quality=86)
cv2.imwrite('t.jpg',np.hstack(out))
