"""Videos da abertura: quadros do Blender + acabamento + raios de luz, 20 quadros por segundo.
uso: python abre_video.py cel|pc  -> grava sem perda em /home/user/b/ab/{p}.mkv e a capa"""
import sys,subprocess,numpy as np
from multiprocessing import Pool
from PIL import Image
sys.path.insert(0,'/home/user/b/v3')
from acaba import acaba
p=sys.argv[1]; W,H=(1080,2220) if p=='cel' else (1920,1080)
D=f'/home/user/b/v3/fn_{p}/'
rng=np.random.RandomState(4); R=rng.rand(400)
def r1(x):
    i=np.floor(x); f=x-i; f=f*f*(3-2*f); i=i.astype(int)%399; return R[i]*(1-f)+R[i+1]*f
def raios(t):
    w,h=W//4,H//4; y,x=np.mgrid[0:1:h*1j,0:1:w*1j]; a=H/W
    ox,oy=x+.08,(y+.16)*a; an=np.arctan2(oy,ox); ds=np.hypot(ox,oy)/(np.hypot(1,a)*1.15)
    r=r1(an*11+t*.10+50)*.6+r1(an*27-t*.16+90)*.4
    r=np.clip((r-.42)/.53,0,1); r=r*r*(3-2*r)*np.clip(1-ds,0,1)**1.5*.34
    return np.asarray(Image.fromarray(np.uint8(np.clip(r,0,1)*255)).resize((W,H),Image.BICUBIC),'f4')[:,:,None]/255*np.array([1,.72,.5],'f4')
def faz(k):
    i=acaba(Image.open(D+F[k]).convert('RGB'),nitidez=60)
    if i.size!=(W,H): i=i.resize((W,H),Image.LANCZOS)
    a=np.asarray(i,'f4')/255; a=1-(1-a)*(1-raios(k/20))
    return (np.clip(a+(np.random.RandomState(k).rand(H,W,1)-.5)/255,0,1)*255+.5).astype('u1').tobytes()
import os
F=sorted(f for f in os.listdir(D) if f.endswith('.png')); assert len(F)==160
if __name__=='__main__':
    q=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','20','-i','-','-c:v','libx264','-qp','8','-preset','ultrafast','-pix_fmt','yuv444p',f'/home/user/b/ab/{p}.mkv'],stdin=subprocess.PIPE)
    with Pool(2) as P:
        for k,b in enumerate(P.imap(faz,range(160))):
            if k in(0,159): Image.frombytes('RGB',(W,H),b).save(f'/home/user/b/ab/{p}-{k}.png')
            q.stdin.write(b)
    q.stdin.close(); print(p,q.wait())
