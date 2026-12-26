import cv2,numpy as np,sys
O=sys.argv[1]+'/';a=cv2.imread('m6.png');E=cv2.imread('emblema.png',-1).astype(np.float32);lg=cv2.imread('logo.jpg').astype(np.float32)
m=np.zeros(a.shape[:2],np.uint8);m[546:572,2690:2740]=255;m[2550:2566,490:530]=255;a=cv2.inpaint(a,m,4,cv2.INPAINT_TELEA)
q=a[1552:3072,2060:3072].astype(np.float32);h,w=q.shape[:2];cx=round(1287*2)-2060;hor=2604-1552
# tira o disco liso: fundo refeito pelas laterais, linha a linha
b=cv2.GaussianBlur(q,(0,0),6);L=b[:,60];R=b[:,w-50];u=np.linspace(0,1,w)[None,:,None];bg=L[:,None]*(1-u)+R[:,None]*u;bg+=np.random.default_rng(2).normal(0,1.3,(h,w,1))
yy,xx=np.mgrid[:h,:w].astype(np.float32);d=np.hypot(xx-cx,yy-(2270-1552));mk=np.clip((470-d)/70,0,1);mk[hor-1:]=0;q=q*(1-mk[...,None])+bg*mk[...,None]
cy=1020-0+0-520;D=610;cy=D//2+170
gl=np.exp(-(np.maximum(np.hypot(xx-cx,yy-cy)-D/2,0)/95)**1.2)[...,None];gl[hor:]=0;q+=gl*np.float32([14,40,150])*.62
def poe(im,s,cx,cy,w):
    s=s.copy();s[...,:3]*=s[...,3:]/255;hh=round(s.shape[0]*w/s.shape[1]);s=cv2.resize(s,(w,hh),interpolation=cv2.INTER_AREA);x,y=cx-w//2,cy-hh//2;r=im[y:y+hh,x:x+w];r[:]=r*(1-s[...,3:]/255)+s[...,:3]
poe(q,E,cx,cy,D)
t=lg[645:835,380:1155];A=np.clip((t[...,1:2]-22)/213,0,1)*255;poe(q,np.concatenate([np.full_like(t,250),A],2),cx,cy+D//2+125,760)
C=[(0,0,1012,1528),(1036,0,2036,1528),(2060,0,3072,1528),(0,1552,1012,3072),(1036,1552,2036,3072)];F=[a[y:Y,x:X] for x,y,X,Y in C]+[np.clip(q,0,255).astype(np.uint8)]
N=['1-comeco-eclipse','2-sofa','3-geladeira','4-televisao','5-fogao','6-fim-o-circulo-vira-a-logo'];S=np.full((1240,1230,3),255,np.uint8)
for j,(n,f) in enumerate(zip(N,F)):cv2.imwrite(O+n+'.jpg',f,[1,94]);S[j//3*620:j//3*620+610,j%3*410:j%3*410+405]=cv2.resize(f,(405,610),interpolation=cv2.INTER_AREA)
cv2.imwrite('t.jpg',S);cv2.imwrite('t2.jpg',F[5])
