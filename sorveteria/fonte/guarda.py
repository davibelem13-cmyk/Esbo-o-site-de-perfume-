"""Converte os PNG do Blender em WebP para o site. uso: python3 guarda.py PASTA_CENAS PASTA_FOTOS ../site/assets"""
import sys,glob,os,re
from PIL import Image
C,F,S=sys.argv[1:4]
def webp(i,p,q=84): os.makedirs(os.path.dirname(p),exist_ok=True); i.save(p,quality=q,alpha_quality=88,method=5)
for f in glob.glob(C+'/*/*-*.png'):
    n,k=re.search(r'/([a-z]+)/(etapa|peca-?\w*)-(\d+)\.png',f).group(1,3) if 'etapa' in f else re.search(r'/([a-z]+)/peca-(\d+)\.png',f).groups()
    webp(Image.open(f),f"{S}/vitrine/{n}-{'e' if 'etapa' in f else 'p'}{k}.webp")
def grupo(pre,L=400,m=.04):
    fs=sorted(glob.glob(f'{F}/{pre}-*.png')); bb=[Image.open(f).getbbox() for f in fs]; x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb)
    l=int(max(x1-x0,y1-y0)*(1+2*m)); cx,cy=(x0+x1)//2,(y0+y1)//2
    for f in fs: webp(Image.open(f).crop((cx-l//2,cy-l//2,cx-l//2+l,cy-l//2+l)).resize((L,L),Image.LANCZOS),f'{S}/fotos/{os.path.basename(f)[:-4]}.webp')
for g in ('picole','shake','pote'): grupo(g)
copo=Image.open(F+'/copo.png'); webp(copo,S+'/monte/copo.webp')
for f in glob.glob(F+'/bola-*.png'):
    b=os.path.basename(f)[5:-4]; i=Image.open(f); webp(i,f'{S}/monte/{b}.webp')
    if b.endswith('-d'): c=i.crop(i.getbbox()); c.thumbnail((170,155),Image.LANCZOS); webp(c,f'{S}/monte/{b[:-2]}.webp')
for n,l in ((1,[('ceu-azul','d')]),(2,[('morango','a'),('creme','b')]),(3,[('morango','a'),('creme','b'),('ceu-azul','c')])):
    c=copo.copy()
    for s,p in l: c.alpha_composite(Image.open(f'{F}/bola-{s}-{p}.png'))
    b=c.getbbox(); L=int((b[3]-b[1])*1.06); o=Image.new('RGBA',(L,L)); o.alpha_composite(c.crop(b),((L-b[2]+b[0])//2,(L-b[3]+b[1])//2)); webp(o.resize((400,400),Image.LANCZOS),f'{S}/fotos/bolas-{n}.webp')
