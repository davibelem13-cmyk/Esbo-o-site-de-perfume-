import numpy as np,subprocess
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
L=lambda k:np.asarray(Image.open(f'g5/{k:03d}.png').convert('RGB')).astype('f4')
A=L(0); H,W=A.shape[:2]
def pol(p,s=1.2):
    i=Image.new('L',(W,H));ImageDraw.Draw(i).polygon(p,fill=255);return np.asarray(i)>0
r=ndi.gaussian_filter(A,(1.2,1.2,0)); fundo=(r[...,0]-r[...,1]>105)&(r[...,1]<75)
l,n=ndi.label(~fundo); t=ndi.sum(~fundo,l,range(1,n+1)); obj=ndi.binary_fill_holes(l==1+int(np.argmax(t)))
bF=[(135,648),(180,660),(230,685),(265,712),(295,738),(318,765),(338,800),(358,832),(372,860),(372,885)]
bM=[(300,496),(335,502),(372,515),(410,540),(450,572),(482,610),(503,650),(515,690),(516,730),(505,745)]
F=obj&pol([(0,700),(60,640)]+bF+[(372,1060),(0,1060)])
M=obj&pol([(60,640),(230,470)]+bM+[(505,1060),(0,1060),(0,700)])&~F
B=obj&~F&~M
def bg(): # fundo vermelho sem o rolo
    m=~ndi.binary_dilation(obj,iterations=30); x=A[::4,::4]*m[::4,::4,None]; w=m[::4,::4].astype('f4'); s=(26,26,0)
    q=ndi.gaussian_filter(x,s)/np.maximum(ndi.gaussian_filter(w,26),1e-4)[...,None]
    q=np.asarray(Image.fromarray(np.clip(q,0,255).astype('u1')).resize((W,H),3)).astype('f4')
    a=ndi.gaussian_filter((~m).astype('f4'),8)[...,None]; return A*(1-a)+q*a
G=bg(); G=np.where(ndi.binary_dilation(obj,iterations=5)[...,None],G,G)
al=[ndi.gaussian_filter(m.astype('f4'),1)[...,None] for m in (B,M,F)]
def mv(x,d): return ndi.shift(x,(d[1],d[0],0),order=1,mode='constant')
ax=np.array([.69,-.72])
def quadro(e): # e=1 inteiro, 0 posicao original, negativo afasta
    o=G.copy()
    for a,s in ((al[0],0),(al[1],40),(al[2],102)):
        d=ax*s*e; aa=mv(a,d); o=o*(1-aa)+mv(A*a,d)
    return o
if __name__=='__main__':
    I=quadro(1); out=[I]*26; corte=20
    for e in (.75,.45,.2,.08,.03,.01,0): out.append(quadro(e))
    f=L(52); u=out[-1]
    out+=[u*.45+255*.55, f*.35+255*.65, f*.8+255*.2]+[L(k) for k in range(53,96)]+[L(95)]*4
    Image.fromarray(np.clip(np.hstack([out[0],out[27],out[32],out[35],out[50]]),0,255).astype('u1')).resize((2000,711)).save('k2.jpg')
    p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 720x1280 -r 24 -i - -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 cena5.mp4'.split(),stdin=subprocess.PIPE)
    for f in out:p.stdin.write(np.clip(f,0,255).astype('u1').tobytes())
    p.stdin.close();p.wait();print(len(out))
