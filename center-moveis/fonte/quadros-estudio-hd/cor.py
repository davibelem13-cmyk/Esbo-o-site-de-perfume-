# iguala o amarelo do círculo ao da logo nas quatro fotos
import cv2,numpy as np,sys
O=sys.argv[1]+'/';T=np.float32([28,203,255]);out=[]
for f,n in (('h-sofa2','2-sofa'),('h-gel','3-geladeira'),('h-tv','4-televisao'),('h-fog','5-fogao')):
    a=cv2.imread(f+'.png').astype(np.float32);B,G,R=a[...,0],a[...,1],a[...,2]
    m=np.clip((R-175)/40,0,1)*np.clip((G-95)/50,0,1)*np.clip((R-B-55)/40,0,1)
    n_,lab,st,_=cv2.connectedComponentsWithStats((m>.4).astype(np.uint8));k=1+np.argmax(st[1:,4]);c=(lab==k).astype(np.uint8)
    c=cv2.dilate(c,np.ones((9,9),np.uint8)).astype(np.float32);m=cv2.GaussianBlur(m*c,(0,0),1.2)[...,None]
    s=(m[...,0]>.9);Y=.114*B+.587*G+.299*R;y=(Y/np.median(Y[s]))[...,None];novo=T*np.clip(y,.3,1.12)**.75
    novo=np.minimum(novo,255);q=a*(1-m*.8)+novo*m*.8;q=np.clip(q,0,255).astype(np.uint8);cv2.imwrite(O+n+'.jpg',q,[1,95]);out.append(q)
F=[cv2.imread('hd/1-comeco-eclipse.jpg')]+out+[cv2.imread('hd/6-fim-logo.jpg')]
cv2.imwrite('t.jpg',np.hstack([cv2.resize(x,(330,587),interpolation=cv2.INTER_AREA) for x in F]));cv2.imwrite('t2.jpg',cv2.resize(out[1],(864,1536),interpolation=cv2.INTER_AREA))
