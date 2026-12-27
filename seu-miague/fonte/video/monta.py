"""Junta os 5 trechos num vídeo só (720x1280, 24 qps). Tira as mãos fantasmas das emendas: as mãos saem e chegam andando."""
import numpy as np, subprocess, json, sys
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
W,H=720,1280
def L(c,k): return np.asarray(Image.open(f'q{c}/{k:03d}.png').convert('RGB')).astype('f4')
def borra(m,r): return np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype('f4')/255
def maos(h,p):
    v=h; lum=v.mean(2); sat=v.max(2)-v.min(2); d=np.abs(h-p).max(2)
    luva=(lum<150)&(sat<46); pele=(v[...,0]>130)&(v[...,1]>.42*v[...,0])&(v[...,1]<.88*v[...,0])&(v[...,2]>.3*v[...,0])
    m=ndi.binary_opening((luva|pele)&(d>30),iterations=4)
    lab,n=ndi.label(m); t=ndi.sum(m,lab,range(1,n+1)) if n else []
    m=np.isin(lab,[i+1 for i,v in enumerate(t) if v>7000])
    m=ndi.binary_fill_holes(ndi.binary_closing(np.pad(m,20),iterations=5))[20:-20,20:-20]
    return borra(ndi.binary_dilation(m,iterations=2),1.6)
def anda(a,dx,dy):
    o=np.zeros_like(a); dx,dy=int(round(dx)),int(round(dy))
    ys,yd=(slice(0,H-dy),slice(dy,H)) if dy>=0 else (slice(-dy,H),slice(0,H+dy))
    xs,xd=(slice(0,W-dx),slice(dx,W)) if dx>=0 else (slice(-dx,W),slice(0,W+dx))
    o[yd,xd]=a[ys,xs]; return o
def poe(base,h,m,dxl,dxr,dy):
    o=base
    for lado,dx in((slice(0,W//2),dxl),(slice(W//2,W),dxr)):
        q=np.zeros_like(m); q[:,lado]=m[:,lado]; a=anda(q,dx,dy)[...,None]; o=o*(1-a)+anda(h,dx,dy)*a
    return o
out=[]; marca={}
def junta(fs,x=4):
    fs=[f for f in fs]
    if out and x:
        for i in range(x):
            t=(i+1)/(x+1); out[-x+i]=out[-x+i]*(1-t)+fs[i]*t
        fs=fs[x:]
    out.extend(fs)
def sai(h,p,n,dl,dr,dy,ini=0):   # as mãos vão embora
    m=maos(h,p); fundo=h*(1-m[...,None])+p*m[...,None]; r=[]
    for i in range(1,n+1):
        t=i/n; e=t*t*(1-ini)+t*ini; b=fundo*(1-t)+p*t; r.append(poe(b,h,m,-dl*e,dr*e,dy*e))
    return r
def limpa(f,p,y,g=40):           # troca a parte de cima por um fundo sem fantasma
    a=np.clip((y-np.arange(H))/g,0,1)[:,None,None]; return p*a+f*(1-a)
# 1 alga
marca['alga']=0; junta([L(1,k) for k in range(1,97)],0)
def cola(a,b,y,g=30): return limpa(b,a,y,g)
P=cola(cola(cola(L(2,10),L(2,7),880),L(2,5),1090),L(2,3),1170)
junta(sai(L(1,96),P,5,130,210,190,1),0)
# 2 arroz
marca['arroz']=len(out)
lim={6:1150,7:1070,8:990,9:920}
junta([limpa(L(2,k),P,lim[k]) for k in range(6,10)]+[L(2,k) for k in range(10,90)],1)
# 3 recheio
marca['recheio']=len(out)
P=cola(L(3,17),L(3,12),1080)
junta([L(3,k) for k in range(2,8)],2)
f=[P]*7+[limpa(L(3,k),P,y) for k,y in ((13,1235),(14,1190),(15,1140),(16,1090))]+[L(3,k) for k in range(17,74)]
junta(f,5)
junta([L(3,86)]*4+[L(3,k) for k in range(87,90)],4)
# 4 rolo
marca['rolo']=len(out); junta([L(4,k) for k in range(2,97)],1)
# 5 corte: o rolo aparece abrindo do meio
marca['corte']=len(out)
z=out[-1]; n=L(5,1)
for i in range(1,11):
    t=i/11; e=t*t*(3-2*t); a=np.clip((e*(W/2+30)-np.abs(np.arange(W)-W/2))/14,0,1)[None,:,None]; out.append(z*(1-a)+n*a)
out+= [n]*3; marca['pausa']=len(out)-1
out+=[L(5,k) for k in range(8,95)]
# 6 fotos finais, com a camera chegando devagar
fundo=np.asarray(Image.open('q5/096.png').convert('RGB').crop((0,0,W,345)).resize((W,H),Image.BICUBIC)).astype('f4')
def foto(im,k):
    im=im.resize((round(W*k),)*2,Image.LANCZOS); a=np.asarray(im).astype('f4'); s=a.shape[0]; c=H//2-60
    g=np.ones(s); r=min(90,s//6); g[:r]=np.linspace(0,1,r); g[-r:]=np.linspace(1,0,r); x=(s-W)//2; y=c-s//2
    o=fundo.copy(); o[y:y+s]=o[y:y+s]*(1-g[:,None,None])+a[:,x:x+W]*g[:,None,None]; return o
q=Image.open('/home/user/b/m/q12.png').convert('RGB'); c=q.width/4; q=q.crop((round(2*c+12),round(2*c+12),round(3*c-12),round(3*c-12)))
t6=Image.open('/home/user/b/m/m2_6.jpg').convert('RGB'); t6=t6.crop((0,0,min(t6.size),min(t6.size)))
for nome,im,N in(('pecas',q,40),('mesa',t6,48)):
    z=out[-1]; marca[nome]=len(out); yy,xx=np.mgrid[0:H,0:W]
    for i in range(N):
        n=foto(im,1+.05*(1-(1-i/N)**2))
        if i<12:
            t=(i+1)/12; e=t*t*(3-2*t)
            a=np.clip((e*(W/2+90)-np.abs(xx-W/2))/90,0,1) if nome=='pecas' else np.clip((e*830-np.hypot(xx-W/2,yy-H/2+60))/16,0,1)
            n=z*(1-a[...,None])+n*a[...,None]
        out.append(n)
marca['fim']=len(out); json.dump({k:round(v/24,3) for k,v in marca.items()},open('marcas.json','w')); print(marca)
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 720x1280 -r 24 -i - -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset fast -crf 12 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 mestre.mp4'.split(),stdin=subprocess.PIPE)
for f in out: p.stdin.write(np.clip(f,0,255).astype('uint8').tobytes())
p.stdin.close(); p.wait()
