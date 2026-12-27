import numpy as np,subprocess
from PIL import Image,ImageFilter
from scipy import ndimage as ndi
L=lambda k:np.asarray(Image.open(f'f3/{k:03d}.png').convert('RGB')).astype('f4')
P=L(4); K=28; A=L(K); H,W=P.shape[:2]
d=np.abs(ndi.gaussian_filter(A-P,(1,1,0)))[...,1:].max(2)
m=d>26; m=ndi.binary_opening(m,iterations=1); lab,n=ndi.label(m); t=ndi.sum(m,lab,range(1,n+1)); m=np.isin(lab,[i+1 for i,v in enumerate(t) if v>60]); m[600:]=0
m=ndi.binary_fill_holes(ndi.binary_closing(np.pad(m,9),iterations=4))[9:-9,9:-9]
a=ndi.gaussian_filter(m.astype('f4'),1.2)
Image.fromarray((A*a[...,None]).astype('uint8')).save('mat.png')
def sobe(x,dy):
    o=np.zeros_like(x); dy=int(round(dy)); o[:H-dy]=x[dy:] if dy else x; return o
out=[P]*5; N=15; v=7
def off(t): return 640*(1-t)**2+v*N*(1-t)*.6
for i in range(N):
    b=np.zeros_like(P); al=np.zeros_like(a); S=14
    for s in range(S):
        y=off((i+s/S*.6)/N); al+=sobe(a,y)/S; b+=sobe(A*a[...,None],y)/S
    out.append(P*(1-al[...,None])+b)
out+=[L(k) for k in range(K,97)]+[L(96)]*8
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 720x1280 -r 24 -i - -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart cena3.mp4'.split(),stdin=subprocess.PIPE)
for f in out:p.stdin.write(np.clip(f,0,255).astype('uint8').tobytes())
p.stdin.close();p.wait();print(len(out))
