import cv2,glob,numpy as np,json
P={'ah6379-a01':'AD_AH6379-A01*_0','ah6379-t05':'AD_AH6379-T05*_0','ah6378-a01':'AD_AH6378-A01*_0','ah60003-n01':'AD_AH60003*_0','ah6348-h04':'AD_AH6348*_0','ah60002-h01':'AD_AH60002*_0','ah10028-04a':'AD_AH10028*_0','aura-c2':'R_aura*_2','eva-c1':'R_eva*_2','or119-c1':'R_or119*_2','or120-c2':'R_or120*62_1','floria-c1':'R_floria*76_1'}
for k in ['6073-a01','6073-c02','4003-a02','6130-a01','6126-c01','6126-a02','6092-d02']: P['jm'+k]=f"*JM{k.upper()}_0"
W=[]
for k,p in P.items():
    a=cv2.imread(sorted(glob.glob('t/'+p))[0]).astype(np.float32); m=cv2.GaussianBlur(a,(0,0),3)
    e=np.concatenate([a[:10].reshape(-1,3),a[:,:10].reshape(-1,3),a[:,-10:].reshape(-1,3)]); bg=np.median(e,0)
    if k[:2]=='jm': # fundo liso com leve degradê: ajusta um plano
        H,w=a.shape[:2]; y,x=np.mgrid[0:H:8,0:w:8]; s=a[::8,::8]; ok=np.abs(s-bg).max(2)<14; A=np.c_[x[ok],y[ok],np.ones(ok.sum())]; Y,X=np.mgrid[0:H,0:w]; B=np.dstack([X,Y,np.ones_like(X)]).astype(np.float32)
        bg=np.dstack([B@np.linalg.lstsq(A,s[ok][:,i],rcond=None)[0].astype(np.float32) for i in range(3)])
    c=np.clip(a/bg*1.02,0,1); al=1-c.min(2); al=np.clip((al-.025)/.975,0,1); al[al<.012]=0
    rgb=np.clip((c-(1-al)[...,None])/np.maximum(al,.02)[...,None],0,1); r=(np.dstack([rgb,al])*255).astype(np.uint8)
    ys,xs=np.where(cv2.morphologyEx((al>.16).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2)))>0); r=r[max(0,ys.min()-4):ys.max()+14,max(0,xs.min()-6):xs.max()+7]
    if r.shape[1]>900: f=900/r.shape[1]; r=cv2.resize(r,None,fx=f,fy=f,interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'seg/{k}-lado.png',r); A=r[...,3:]/255; v=(np.array([230,205,195])*(1-A)+r[...,:3]*A).astype(np.uint8); f=min(480/v.shape[1],270/v.shape[0]); v=cv2.resize(v,None,fx=f,fy=f); q=np.full((280,490,3),255,np.uint8); q[:v.shape[0],:v.shape[1]]=v; cv2.putText(q,k,(4,272),0,.5,(0,0,255)); W.append(q)
while len(W)%4: W.append(W[0]*0)
cv2.imwrite('/tmp/b/lado.png',np.vstack([np.hstack(W[i:i+4]) for i in range(0,len(W),4)]))
