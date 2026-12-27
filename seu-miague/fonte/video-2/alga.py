import numpy as np,subprocess
from PIL import Image
from scipy import ndimage as ndi
L=lambda k:np.asarray(Image.open(f'g1/{k:03d}.png').convert('RGB')).astype('f4')
K=50; A=L(K); E=L(95); H,W=E.shape[:2]
def masc(x,g):
    v=x.astype('f4'); r=ndi.gaussian_filter(v,(2,2,0)); lum=r.mean(2)
    # alga: verde escuro (g>=r quase); bambu tem r bem maior e e claro
    m=(r[...,0]-r[...,1]<28)&(r[...,1]-r[...,2]>4)&(lum<175)
    m[:520]=0; m[850:]=0
    m=ndi.binary_opening(m,iterations=3); l,n=ndi.label(m); t=ndi.sum(m,l,range(1,n+1)); m=l==1+int(np.argmax(t))
    return ndi.binary_dilation(ndi.binary_fill_holes(ndi.binary_closing(m,iterations=8)),iterations=g)
mE=masc(E,12); mA=masc(A,2)
P=E.copy(); falta=mE.copy()
pt=[(0,0,107,525),(1,0,217,578),(2,0,347,640),(0,1,522,355),(1,1,647,400),(-1,1,387,320)]
M=[];q=[]
for u,t,x,y in pt:
    x*=1.08;y=y*1.08+300
    M+=[[u,t,1,0,0,0,-x*u,-x*t],[0,0,0,u,t,1,-y*u,-y*t]];q+=[x,y]
Hm=np.append(np.linalg.lstsq(np.array(M),np.array(q),rcond=None)[0],1).reshape(3,3); Hi=np.linalg.inv(Hm)
yy,xx=np.mgrid[0:H,0:W]; g=Hi@np.stack([xx.ravel(),yy.ravel(),np.ones(H*W)]); g/=g[2]
for k in (1,-1,2,-2,3,-3):
    z=Hm@np.stack([g[0]+k,g[1],g[2]]); c=[(z[1]/z[2]).reshape(H,W),(z[0]/z[2]).reshape(H,W)]
    sh=np.stack([ndi.map_coordinates(E[...,j],c,order=1,mode='constant') for j in range(3)],-1)
    sm=ndi.map_coordinates(mE.astype('f4'),c,order=0,mode='constant',cval=1)>.5
    u=falta&~sm&(ndi.uniform_filter(sh[...,0]-sh[...,1],7)<95)&(sh.sum(2)>60)
    P=np.where(u[...,None],sh,P); falta&=~u
print('falta',falta.sum(),'E',mE.sum(),'A',mA.sum())
if falta.any():
    i=ndi.distance_transform_edt(falta,return_distances=False,return_indices=True); P[falta]=P[i[0][falta],i[1][falta]]
al=ndi.gaussian_filter(mA.astype('f4'),1.3)[...,None]; A2=A*al
F=A*(1-(ndi.gaussian_filter(ndi.binary_dilation(mA,iterations=6).astype('f4'),4)[...,None]))+P*ndi.gaussian_filter(ndi.binary_dilation(mA,iterations=6).astype('f4'),4)[...,None]
def sobe(x,d):
    o=np.zeros_like(x); d=int(round(d)); o[:H-d]=x[d:] if d else x; return o
N=22; out=[P]*8
for i in range(N):
    b=0;a=0;S=8
    for s in range(S):
        t=min(1,(i+s/S*.5)/N); y=900*(1-t)**1.6*(1) ; a=a+sobe(al,y)/S; b=b+sobe(A2,y)/S
    w=max(0,(i/N-.55)/.45); out.append((P*(1-w)+F*w)*(1-a)+b)
out+=[L(k) for k in range(K,96)]
Image.fromarray(np.clip(np.hstack([P[300:1200],out[14][300:1200],out[24][300:1200],out[29][300:1200],out[30][300:1200]]),0,255).astype('u1')).resize((2000,500)).save('k.jpg')
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 720x1280 -r 24 -i - -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 cena1.mp4'.split(),stdin=subprocess.PIPE)
for f in out:p.stdin.write(np.clip(f,0,255).astype('u1').tobytes())
p.stdin.close();p.wait();print(len(out))
