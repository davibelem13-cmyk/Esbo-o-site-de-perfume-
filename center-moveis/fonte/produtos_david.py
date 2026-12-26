# fotos dos produtos (fundo branco) -> fundo claro da loja, mantendo a sombra. Uso: python produtos_david.py <isnet.onnx> <pasta de saída>
import sys,glob,os,numpy as np,cv2,onnxruntime as o
from PIL import Image
s=o.InferenceSession(sys.argv[1]);n=s.get_inputs()[0].name;S=sys.argv[2];D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'produtos-david');T=1000
y=np.linspace(0,1,T,dtype=np.float32)[:,None,None];F=np.float32([231,221,215])*(1-y)+np.float32([247,236,232])*y;F=np.repeat(F,T,1)
for f in sorted(glob.glob(D+'/*.webp')):
    im=np.asarray(Image.open(f).convert('RGB'));h,w=im.shape[:2]
    x=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255-.5
    m=s.run(None,{n:x.transpose(2,0,1)[None]})[0][0,0];m=(m-m.min())/(m.max()-m.min());m=np.clip((cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC)-.35)/.4,0,1)
    # acertos: cor viva é produto; buraco no meio é produto (menos na mesa, onde se vê o fundo entre as cadeiras); branco puro ligado à borda é fundo
    c=cv2.GaussianBlur(im,(0,0),1.5).astype(int);viva=(c.max(2)-c.min(2)>12).astype(np.uint8);viva=cv2.morphologyEx(viva,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));m=np.maximum(m,cv2.GaussianBlur(viva.astype(np.float32),(0,0),.8))
    if 'jantar' not in f:
        ct,_=cv2.findContours((m>.5).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);z=np.zeros((h,w),np.uint8);cv2.drawContours(z,[t for t in ct if cv2.contourArea(t)>400],-1,1,-1);z=cv2.erode(z,np.ones((3,3),np.uint8));m=np.maximum(m,z)
    b=(im.min(2)>=251).astype(np.uint8);b=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));_,l=cv2.connectedComponents(b);bd=np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]);fora=np.isin(l,bd[bd>0]).astype(np.uint8);m=m*(1-cv2.GaussianBlur(fora.astype(np.float32),(0,0),.8))
    k=int(T*.84);a=cv2.resize(im,(k,k),interpolation=cv2.INTER_AREA).astype(np.float32);m=cv2.resize(m,(k,k),interpolation=cv2.INTER_AREA)[...,None]
    q=(T-k)//2;v=F.copy();r=v[q:q+k,q:q+k];sombra=np.clip(a.mean(2,keepdims=True)/250,0,1);v[q:q+k,q:q+k]=a*m+r*sombra*(1-m)
    p=Image.fromarray(np.uint8(np.clip(v,0,255)));nome=os.path.basename(f)[:-5];p.save(f'{S}/{nome}.webp',quality=84,method=5);p.resize((160,160),Image.LANCZOS).save(f'{S}/{nome}-m.webp',quality=82)
