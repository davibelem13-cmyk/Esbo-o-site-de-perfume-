# termina os recortes (tira o disco da geladeira, contorna a TV à mão) e guarda em site/assets/carrossel
import cv2,numpy as np,os
from PIL import Image
O='/home/user/esbo-o-site-de-perfume-/center-moveis/site/assets/carrossel/';os.makedirs(O,exist_ok=True);P='/mnt/project-files/center-moveis/quadros-estudio-hd/';out=[]
def ganho(im,g,s=.0):
    x=im.astype(np.float32)/255;x=np.clip(x,0,1)**g;L=x.mean(2,keepdims=True);return np.uint8(np.clip(x*(1-s)+L*s,0,1)*255)
def salva(n,im,a):
    a=cv2.erode(a,np.ones((3,3),np.uint8));a=cv2.GaussianBlur(a,(0,0),.7);k,lab,st,_=cv2.connectedComponentsWithStats((a>90).astype(np.uint8));j=1+np.argmax(st[1:,4]);b=cv2.dilate((lab==j).astype(np.uint8),np.ones((9,9)));a=a*b
    y,x=np.where(a>40);y0,y1,x0,x1=y.min(),y.max()+1,x.min(),x.max()+1;p=Image.fromarray(np.dstack([im[...,::-1],a])[y0:y1,x0:x1]);p.thumbnail((640,560),1);p.save(O+n+'.webp',quality=86,method=6);out.append(p);print(n,p.size)
s=cv2.imread('seg/2-sofa.png',-1);z=s[:850,:,3];s[:850,:,3]=np.maximum(z,cv2.morphologyEx(z,cv2.MORPH_CLOSE,np.ones((61,41),np.uint8)));salva('sofa',ganho(s[...,:3],.9),s[...,3])
g=cv2.imread('seg/3-geladeira.png',-1);im=g[...,:3];h,w=im.shape[:2];q=np.zeros((h,w),np.uint8);f=im.astype(int);am=((f[...,2]>110)&(f[...,2]-f[...,0]>90)).astype(np.uint8);k,lab,st,_=cv2.connectedComponentsWithStats(am)
for j in range(1,k):
    if st[j,4]>4000:q|=(lab==j).astype(np.uint8)
a=g[...,3].copy();a[cv2.dilate(q,np.ones((5,5)))>0]=0;a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((25,25),np.uint8));salva('geladeira',ganho(im,.78,.55),a)
t=cv2.imread(P+'4-televisao.jpg');a=np.zeros(t.shape[:2],np.uint8);pe=np.array([(125,452),(165,440),(850,150),(850,60),(990,65),(1020,140),(1100,230),(1200,320),(1222,360),(1085,412),(1060,352),(500,485),(170,553),(125,553)])/5+[300,1970]
for c in ([(217,1191),(1508,1161),(1510,2009),(216,1977)],pe,[(1257,2000),(1276,2000),(1277,2060),(1268,2106),(1256,2106),(1252,2070)]):cv2.fillPoly(a,[np.int32(np.array(c)*16)],255,cv2.LINE_AA,4)
salva('tv',t,a)
f=cv2.imread('seg/5-fogao.png',-1);salva('fogao',ganho(f[...,:3],.85,.45),f[...,3])
for n,o in (('cama-noite','cama'),('guardaroupa-freijo','roupeiro'),('lavadora-branco','lavadora')):salva(o,cv2.imread(f'fu/{n}.png'),cv2.resize(cv2.imread(f'mkf/{n}.png',-1)[...,3],cv2.imread(f'fu/{n}.png').shape[1::-1]))
W=Image.new('RGB',(2100,900));C=['#ffcc10','#d3131f','#ffcc10','#f1e5e0','#780812','#ffcc10','#d3131f']
for i,p in enumerate(out):
    b=Image.new('RGB',(520,440),C[i]);p=p.copy();p.thumbnail((460,380));b.paste(p,((520-p.width)//2,420-p.height),p);W.paste(b,(i%4*525,i//4*450))
W.save('t.jpg')
