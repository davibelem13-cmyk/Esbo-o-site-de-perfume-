import cv2,numpy as np,sys
O=sys.argv[1]+'/'
a=cv2.imread('m4.png').astype(np.float32);E=cv2.imread('emblema.png',-1).astype(np.float32);N=E.shape[0]
def warp(src,Q,quad):
    M=cv2.getPerspectiveTransform(np.float32(Q),np.float32(quad));s=cv2.GaussianBlur(src,(0,0),1.6)
    big=cv2.warpPerspective(s,np.diag([2,2,1.]).astype(np.float32)@M.astype(np.float32),(6144,6144),flags=cv2.INTER_AREA)
    return cv2.resize(big,(3072,3072),interpolation=cv2.INTER_AREA)
def cola(w,forca,luz):
    global a
    al=w[...,3:]/255; g=cv2.GaussianBlur(a,(0,0),9).max(2,keepdims=True); ref=np.median(g[al[...,0]>.9]); sh=np.clip((g/ref),.55,1.6)**forca
    a=a*(1-al)+np.clip(w[...,:3]*sh*luz,0,255)*al
P=E.copy();P[...,:3]*=1
h=N//2;L,R=P[:,:h],P[:,h:]
# quadro 1: metade em cada porta, encostada na fresta de luz
r=176;cy=775
for half,x0,x1 in((L,511-r,511),(R,535,535+r)):
    cola(warp(half,[(0,0),(h,0),(h,N),(0,N)],[(x0,cy-r),(x1,cy-r),(x1,cy+r),(x0,cy+r)]),.8,.86)
# quadro 2: as mesmas metades nas portas meio abertas
def porta(q,half,esq):
    W,H=220.,770.;M=cv2.getPerspectiveTransform(np.float32([(0,0),(W,0),(W,H),(0,H)]),np.float32(q)*2)
    c=278.;x=(W-r-2,W-2) if esq else (2,r+2);pts=np.float32([[(x[0],c-r)],[(x[1],c-r)],[(x[1],c+r)],[(x[0],c+r)]])
    cola(warp(half,[(0,0),(h,0),(h,N),(0,N)],cv2.perspectiveTransform(pts,M)[:,0]),.8,.8 if esq else .62)
porta([(628,247),(703,218),(703,636),(628,622)],L,True)
porta([(843,218),(908,246),(908,622),(843,636)],R,False)
# quadro 6: logo na televisao
g=a[2000:2360,2280:2850].min(2);ys,xs=np.where(g>195);x0,x1=xs.min()+2280,xs.max()+2281;y0,y1=ys.min()+2000,ys.max()+2001;print(x0,x1,y0,y1)
l=cv2.imread('logo.jpg').astype(np.float32);ar=(x1-x0)/(y1-y0);H=840;Wd=round(H*ar);cx=766;t=500-H//2
c=l[t:t+H,max(26,cx-Wd//2):min(1508,cx+Wd//2)];print(c.shape,ar)
s=cv2.resize(cv2.resize(c,((x1-x0)*2,(y1-y0)*2),interpolation=cv2.INTER_AREA),(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)
m=np.zeros(a.shape[:2],np.float32);m[y0:y1,x0:x1]=1;m=cv2.GaussianBlur(m,(0,0),.7)[...,None]
full=np.zeros_like(a);full[y0-3:y1+3,x0-3:x1+3]=cv2.copyMakeBorder(s,3,3,3,3,cv2.BORDER_REPLICATE);a=a*(1-m)+np.clip(full*1.12+4,0,255)*m
a=np.clip(a,0,255).astype(np.uint8)
B=[('1-comeco-logo-fechada',0,0,1010,1526),('2-a-logo-se-divide-e-abre',1038,0,2034,1526),('3-a-casa-esta-dentro',2062,0,3072,1526),('4-cada-prateleira-um-comodo',0,1552,1010,3072),('5-camera-entra-na-sala',1038,1552,2034,3072),('6-fim-logo-na-televisao',2062,1552,3072,3072)]
S=np.full((1240,1230,3),255,np.uint8)
for j,(n,x,y,X,Y) in enumerate(B):
    f=a[y:Y,x:X];cv2.imwrite(O+n+'.jpg',f,[1,93]);S[j//3*620:j//3*620+610,j%3*410:j%3*410+405]=cv2.resize(f,(405,610),interpolation=cv2.INTER_AREA)
cv2.imwrite('t.jpg',S);cv2.imwrite('t2.jpg',np.hstack([a[380:1300,250:800],a[380:1300,1200:1850],cv2.resize(a[1980:2380,2250:2870],(1426,920))]))
