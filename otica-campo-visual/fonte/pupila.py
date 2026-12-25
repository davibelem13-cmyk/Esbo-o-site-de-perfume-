# Mede a pupila quadro a quadro no vídeo da abertura; o resultado é a tabela PUPILA de app.js: python3 fonte/pupila.py
import cv2,numpy as np,json,sys
for v in ('pc',):
    c=cv2.VideoCapture(f'site/assets/pupila-{v}.mp4'); L=[]; W,H=int(c.get(3)),int(c.get(4)); cx,cy,r=W/2,H/2,130 if v=='cel' else 135; n=0
    while True:
        ok,im=c.read()
        if not ok: break
        h=cv2.cvtColor(cv2.GaussianBlur(im,(5,5),0),cv2.COLOR_BGR2HSV); m=((h[...,0]>12)&(h[...,0]<36)&(h[...,1]>130)&(h[...,2]>110)).astype(np.uint8); P=[]
        for a in np.linspace(0,2*np.pi,180,endpoint=False):
            for q in np.arange(r*.86,r*1.45,1):
                x,y=cx+q*np.cos(a),cy+q*np.sin(a)
                if not(0<=x<W and 0<=y<H): break
                if m[int(y),int(x)]: P.append((x,y)); break
        if len(P)>=40:
            P=np.array(P)
            for _ in range(4):
                A=np.c_[2*P,np.ones(len(P))]; s=np.linalg.lstsq(A,(P**2).sum(1),rcond=None)[0]; R=np.sqrt(s[2]+s[0]**2+s[1]**2); d=abs(np.hypot(P[:,0]-s[0],P[:,1]-s[1])-R); P=P[d<max(3,np.percentile(d,85))]
            cx,cy,r=s[0],s[1],R; L.append((n,round(cx/W,4),round(cy/H,4),round(r/H,4),len(P)))
        else: L.append((n,None,None,None,len(P)))
        n+=1
    print(json.dumps([[round((x-.5)*W/H,4),round(y-.5,4),round(r,4)] for n,x,y,r,p in L if 48<=n<=90 and x]))
