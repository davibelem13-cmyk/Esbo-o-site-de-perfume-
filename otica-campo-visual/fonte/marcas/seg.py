# máscara das lentes e da frente, com pontos dados à mão (frações da largura do recorte)
import sys,glob,json,numpy as np,cv2,onnxruntime as o
opt=o.SessionOptions(); E=o.InferenceSession('/tmp/sam/encoder.onnx',opt); D=o.InferenceSession('/tmp/sam/decoder.onnx',opt)
def carrega(p,baixo=0):
    a=cv2.imread(sorted(glob.glob('t/'+p))[0]); bg=np.median(np.concatenate([a[:12].reshape(-1,3),a[-12:].reshape(-1,3)]),0)
    d=np.abs(a.astype(int)-bg).max(2).astype(np.uint8); m=cv2.morphologyEx((d>28).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
    n,l,s,_=cv2.connectedComponentsWithStats(cv2.dilate(m,np.ones((7,7))));k=[i for i in range(1,n) if s[i][4]>.03*s[1:,4].max()]
    x0=min(s[i][0] for i in k);y0=min(s[i][1] for i in k);x1=max(s[i][0]+s[i][2] for i in k);y1=max(s[i][1]+s[i][3] for i in k)
    y1=min(a.shape[0],y1+baixo); a=a[y0:y1,x0:x1]; g=14; a=cv2.copyMakeBorder(a,g,g,g,g,cv2.BORDER_REPLICATE)
    e=1800/a.shape[1]; return cv2.resize(a,None,fx=e,fy=e,interpolation=cv2.INTER_CUBIC),bg
def embute(a):
    s=1024/max(a.shape[:2]); b=cv2.cvtColor(cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB).astype(np.float32)
    b=(b-[123.675,116.28,103.53])/[58.395,57.12,57.375]; t=np.zeros((1,3,1024,1024),np.float32); t[0,:,:b.shape[0],:b.shape[1]]=b.transpose(2,0,1)
    return E.run(None,{'x':t})[0],s
def mascara(emb,s,shape,pos,neg=()):
    P=np.array([*pos,*neg,(0,0)],np.float32)*s; L=np.array([1]*len(pos)+[0]*len(neg)+[-1],np.float32); mi=np.zeros((1,1,256,256),np.float32); h=0
    for _ in range(3):
        r=D.run(None,dict(image_embeddings=emb,point_coords=P[None],point_labels=L[None],mask_input=mi,has_mask_input=np.array([h],np.float32),orig_im_size=np.array([64,64],np.float32)))
        mi=r[2][:,:1]; h=1
    q=cv2.resize(r[2][0,0],(1024,1024),interpolation=cv2.INTER_CUBIC); hh,ww=int(shape[0]*s),int(shape[1]*s)
    return cv2.resize(q[:hh,:ww],(shape[1],shape[0]),interpolation=cv2.INTER_CUBIC)
if __name__=='__main__':
    J=json.load(open('pontos.json')); W=[]
    for k,j in J.items():
        if len(sys.argv)>1 and k not in sys.argv[1:]: continue
        a,bg=carrega(j['f'],j.get('baixo',0)); H,w=a.shape[:2]; emb,s=embute(a); f=lambda q:[(x*w,y*H) for x,y in q]
        l=mascara(emb,s,a.shape,f(j['l']),f(j.get('ln',[])))>0; r=mascara(emb,s,a.shape,f(j['r']),f(j.get('rn',[])))>0
        fr=mascara(emb,s,a.shape,f(j['frente']),f(j.get('n',[])))>0
        np.savez_compressed(f'seg/{k}.npz',a=a,bg=bg,l=l,r=r,fr=fr)
        v=a.copy(); v[l]=v[l]//2+np.array([120,60,0],np.uint8); v[r]=v[r]//2+np.array([0,90,0],np.uint8); 
        c,_=cv2.findContours(fr.astype(np.uint8),0,1); cv2.drawContours(v,c,-1,(0,0,255),4); v=cv2.resize(v,(640,int(640*H/w))); q=np.full((330,650,3),255,np.uint8); q[20:20+v.shape[0],:640]=v[:310]; cv2.putText(q,k,(4,14),0,.5,(0,0,255)); W.append(q)
    while len(W)%3: W.append(np.full((330,650,3),255,np.uint8))
    cv2.imwrite('/tmp/b/seg.png',np.vstack([np.hstack(W[i:i+3]) for i in range(0,len(W),3)]))
