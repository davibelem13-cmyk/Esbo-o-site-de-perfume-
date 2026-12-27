"""Acerta os quadros para o vídeo: varetas da esteira na horizontal (o rolo enrola certo) e tudo no mesmo lugar."""
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
F=Image.open('k.png').convert('RGB'); e=3072/1600
W,H=720,1280; esc=W/392  # px de saida por unidade (folha em 1600)
X=[3,404,803,1206]; NORI=[None,(490,712,266,507),(878,1121,258,513),(1275,1541,246,520)]
ALVO=(68,333,250,522)          # onde a alga fica, em unidades do painel
MAT=(34,366,188,570)           # onde a esteira fica
OY=40                          # recorte de cima
def alinha(k):
    x0=X[k]
    if k==0: a,b,t,u=65,327,207,541; A=MAT
    else: a,b,t,u=NORI[k]; A=ALVO
    kx,ky=(A[1]-A[0])/(b-a),(A[3]-A[2])/(u-t)
    # coordenada da folha para cada pixel de saida
    fx=lambda x:(x-A[0])/kx+a+(0 if k else 3); fy=lambda y:(y-A[2])/ky+t
    c=[fx(0),fy(OY),fx(W/esc),fy(OY+H/esc)]
    print(k,[round(v) for v in c],round(kx,2),round(ky,2))
    lim=(x0,0,x0+391,779)
    src=F.crop([round(v*e) for v in (lim[0],lim[1]+2,lim[2],lim[3])])
    G=np.asarray(src); m=300; G=np.pad(G,((m,m),(m,m),(0,0)),mode='edge'); G=Image.fromarray(G)
    box=[(c[0]-lim[0])*e+m,(c[1]-lim[1]-2)*e+m,(c[2]-lim[0])*e+m,(c[3]-lim[1]-2)*e+m]
    return G.resize((W,H),Image.LANCZOS,box=box)
R=lambda r:[round(r[0]*esc),round((r[2]-OY)*esc),round(r[1]*esc),round((r[3]-OY)*esc)]
q=[alinha(k) for k in range(4)]
# esteira nova: a do quadro 1 girada, com as varetas na horizontal
a=F.crop([round(v*e) for v in (66,209,325,540)]).rotate(90,expand=True)
x0,y0,x1,y1=R(MAT); g=2
nova=a.resize((x1-x0+2*g,y1-y0+2*g),Image.LANCZOS)
def verm(im):  # fundo vermelho
    v=np.asarray(im).astype(int); return (v[...,0]>1.9*v[...,1])&(v[...,0]>1.9*v[...,2])&(v[...,0]>90)
def cobre(im,k):
    z=np.asarray(im).copy(); yy,xx=np.mgrid[0:H,0:W]; v=z.astype(int)
    lum=v.sum(2)/3; sat=v.max(2)-v.min(2)
    bege=(v[...,0]>120)&(v[...,1]>70)&(v[...,0]<2.4*v[...,1])
    dentro=(xx>=x0-34)&(xx<x1+34)&(yy>=y0-34)&(yy<y1+30)
    m=Image.fromarray(((sat<48)&(lum<165)).astype('uint8')*255)
    m=m.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(13)).filter(ImageFilter.MaxFilter(13))
    m=np.asarray(m)>0; m&=~((xx>R(ALVO)[0]+90)&(xx<R(ALVO)[2]-90))
    # tapa os buracos de brilho da luva
    P=Image.new('L',(W+2,H+2),0); P.paste(Image.fromarray(m.astype('uint8')*255),(1,1)); ImageDraw.floodfill(P,(0,0),128)
    maos=np.asarray(P)[1:-1,1:-1]!=128
    pele=(v[...,0]>150)&(v[...,1]>105)&(v[...,2]>75)&(yy>R(MAT)[3]-6)
    maos=maos|pele
    n=R(ALVO); alga=(xx>=n[0]-3)&(xx<n[2]+3)&(yy>=n[1]-3)&(yy<n[3]+3)
    fica=maos|(alga if k else False)
    return z,dentro,fica
E=[]
from PIL import ImageChops
for k in range(4):
    z,d,f=cobre(q[k],k)
    im=Image.fromarray(z)
    # fundo limpo onde a esteira antiga sobra
    lim=Image.fromarray(z); n=np.asarray(lim).astype('f4')
    base=q[k].copy()
    fundo=Image.new('RGB',(W,H)); 
    E.append((base,d,f))
    Image.fromarray((f*255).astype('uint8')).save(f'mf{k}.png')
    p=base.copy(); mm=Image.new('L',(W,H),0); 
    nm=np.zeros((H,W),bool); nm[y0-g:y1+g,x0-g:x1+g]=True
    cam=Image.new('RGB',(W,H)); cam.paste(nova,(x0-g,y0-g))
    mk=Image.fromarray(((nm&~f)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))
    p.paste(cam,(0,0),mk); p.save(f'n{k}.png')
S=Image.new('RGB',(W*4,H))
for k in range(4): S.paste(Image.open(f'n{k}.png'),(k*W,0))
S.resize((1920,853)).save('n.jpg')
