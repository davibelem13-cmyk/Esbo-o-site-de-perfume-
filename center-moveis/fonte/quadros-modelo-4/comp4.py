import cv2,numpy as np,sys
O=sys.argv[1]+'/';a=cv2.imread('m5.png').astype(np.float32);E=cv2.imread('emblema.png',-1).astype(np.float32);lg=cv2.imread('logo.jpg').astype(np.float32)
C={1:(0,38,1014,1504),3:(2062,38,3072,1504),4:(0,1560,1014,3032),5:(1042,1560,2034,3032),6:(2062,1560,3072,3032)}
f={k:a[y:Y,x:X].copy() for k,(x,y,X,Y) in C.items()}
def sombra(im,al,dx,dy,s,k):
    m=cv2.GaussianBlur(al,(0,0),s);m=cv2.warpAffine(m,np.float32([[1,0,dx],[0,1,dy]]),(al.shape[1],al.shape[0]));im*=1-k*m[...,None]
def poe(im,src,cx,cy,w,luz=1.,k=.55):
    h=round(src.shape[0]*w/src.shape[1]);s=src.copy();s[...,:3]*=s[...,3:]/255;s=cv2.resize(s,(w,h),interpolation=cv2.INTER_AREA);x,y=round(cx-w/2),round(cy-h/2)
    al=np.zeros(im.shape[:2],np.float32);al[y:y+h,x:x+w]=s[...,3]/255;co=np.zeros_like(im);co[y:y+h,x:x+w]=s[...,:3]
    if k: sombra(im,al,3,7,7,k)
    im[:]=im*(1-al[...,None])+np.clip(co*luz,0,255)
# quadro 1: painéis com meia logo em cada um
q=f[1];h=E.shape[0]//2;D=560;cy=690;xl,xr=501,523;cor=.9
def meia(im,half,x_edge,esq):
    w=D//2;s=half.copy();s[...,:3]*=s[...,3:]/255;s=cv2.resize(s,(w,D),interpolation=cv2.INTER_AREA);x=x_edge-w if esq else x_edge;y=cy-D//2
    R=im[y:y+D,x:x+w];al=s[...,3:]/255;g=np.linspace(1.04,.93,D)[:,None,None];R[:]=R*(1-al)+np.clip(s[...,:3]*cor*g,0,255)
meia(q,E[:,:h],xl,True);meia(q,E[:,h:],xr,False)
# quadro 2: os painéis correm para os lados e a sala aparece
X0,X1,Y0,Y1=112,914,318,1160;b=f[1];v=b.copy();r=f[3];W=X1-X0;H=Y1-Y0;s=max(W/r.shape[1],H/r.shape[0])*1.06;R=cv2.resize(r,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);oy=int((R.shape[0]-H)*.72);ox=int((R.shape[1]-W)*.5);v[Y0:Y1,X0:X1]=np.clip(R[oy:oy+H,ox:ox+W]*1.05,0,255)
de=215;pl=b[Y0:Y1,X0:xl+3].copy();pr=b[Y0:Y1,xr-3:X1].copy()
m=np.zeros(b.shape[:2],np.float32);m[Y0:Y1,X0:xl+3-de]=1;m[Y0:Y1,xr-3+de:X1]=1;sombra(v,m,0,4,16,.55)
v[:Y0]=b[:Y0];v[Y1:]=b[Y1:];v[:,:X0]=b[:,:X0];v[:,X1:]=b[:,X1:]
v[Y0:Y1,X0:xl+3-de]=pl[:,de:];v[Y0:Y1,xr-3+de:X1]=pr[:,:pr.shape[1]-de]
# piso: some o risco de luz da fresta e entra um clarão largo
def tapa(R,x0,x1,d,bd=14):
    al=np.zeros(R.shape[1],np.float32);al[x0:x1]=1;al=cv2.GaussianBlur(al[None],(0,0),bd/2)[0];al=np.clip(al*1.6,0,1)[None,:,None];return R*(1-al)+np.roll(R,-d,1)*al
pis=tapa(v[Y1:].copy(),478,546,150);v[Y0-28:Y0]=tapa(v[Y0-28:Y0].copy(),480,544,120)
g=np.zeros(b.shape[:2],np.float32);cv2.fillPoly(g,[np.int32([(xl-de,Y1),(xr+de,Y1),(xr+de+110,b.shape[0]+60),(xl-de-110,b.shape[0]+60)])],1.);g=cv2.GaussianBlur(g,(0,0),40)[Y1:];g*=np.linspace(1,.35,g.shape[0])[:,None]
v[Y1:]=pis*(1+.13*g[...,None]);f[2]=np.clip(v,0,255)
f0=f[6].copy();cv2.imwrite('f6v.png',np.clip(f0,0,255).astype(np.uint8))
# quadro 6: logo na parede, com luz por trás
q=f[6];cx=(1077+1465)-2062;gy=2030-1560
al=np.zeros(q.shape[:2],np.float32);cv2.circle(al,(cx,gy),150,1.,-1);gl=cv2.GaussianBlur(al,(0,0),34)[...,None];q+=gl*np.float32([30,45,105])*.75
poe(q,E,cx,gy,290,.98,.5)
t=lg[645:835,380:1155];A=np.clip((t[...,1:2]-22)/(235-22),0,1)*255;T=np.concatenate([np.full_like(t,248),A],2);poe(q,T,cx,gy+225,560,1.,.4)
N={1:'1-comeco-logo-nos-paineis',2:'2-a-logo-se-abre',3:'3-sala',4:'4-cozinha-e-eletros',5:'5-quarto',6:'6-fim-logo-na-parede'};S=np.full((1200,1230,3),255,np.uint8)
for k in range(1,7):
    im=np.clip(f[k],0,255).astype(np.uint8);cv2.imwrite(O+N[k]+'.jpg',im,[1,93]);j=k-1;S[j//3*600:j//3*600+590,j%3*410:j%3*410+405]=cv2.resize(im,(405,590),interpolation=cv2.INTER_AREA)
cv2.imwrite('t.jpg',S);cv2.imwrite('t2.jpg',np.hstack([f[2][:1466,:1010],f[6][:1466,:1010]]).clip(0,255).astype(np.uint8))

np.savez('f4.npz',**{'f%d'%k:np.clip(x,0,255).astype(np.uint8) for k,x in f.items()},vao=np.clip(R[oy:oy+H,ox:ox+W]*1.05,0,255).astype(np.uint8),piso=np.clip(v[Y1:],0,255).astype(np.uint8),topo=np.clip(v[:Y0],0,255).astype(np.uint8))
