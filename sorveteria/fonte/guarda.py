"""Converte os PNG do Blender em WebP para o site. uso: python3 guarda.py PASTA_CENAS PASTA_FOTOS ../site/assets"""
import sys,glob,os,re
from PIL import Image
C,F,S=sys.argv[1:4]
def webp(i,p,q=84): os.makedirs(os.path.dirname(p),exist_ok=True); i.save(p,quality=q,alpha_quality=88,method=5)
for f in glob.glob(C+'/*/*-*.png'):
    n,k=re.search(r'/([a-z]+)/(etapa|peca-?\w*)-(\d+)\.png',f).group(1,3) if 'etapa' in f else re.search(r'/([a-z]+)/peca-(\d+)\.png',f).groups()
    webp(Image.open(f),f"{S}/vitrine-3/{n}-{'e' if 'etapa' in f else 'p'}{k}.webp")
def par(i,n):   # pequena para a lista, grande (-g) para a ficha
    webp(i.resize((900,900),Image.LANCZOS),f'{S}/fotos-3/{n}-g.webp')
    webp(i.resize((480,480),Image.LANCZOS),f'{S}/fotos-3/{n}.webp')
def grupo(pre,m=.03):
    fs=sorted(f for f in glob.glob(f'{F}/{pre}-*.png') if 'vazio' not in f); bb=[Image.open(f).getbbox() for f in fs]; x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb)
    l=int(max(x1-x0,y1-y0)*(1+2*m)); cx,cy=(x0+x1)//2,(y0+y1)//2
    for f in fs: par(Image.open(f).crop((cx-l//2,cy-l//2,cx-l//2+l,cy-l//2+l)),os.path.basename(f)[:-4])
for g in ('picole','shake','pote'): grupo(g)
copo=Image.open(F+'/copo.png'); webp(copo,S+'/monte-3/copo.webp')
for f in glob.glob(F+'/bola-*.png'):
    b=os.path.basename(f)[5:-4]; i=Image.open(f); webp(i,f'{S}/monte-3/{b}.webp')
    if b.endswith('-d'): c=i.crop(i.getbbox()); c.thumbnail((330,300),Image.LANCZOS); webp(c,f'{S}/monte-3/{b[:-2]}.webp')
for n,l in ((1,[('morango','d')]),(2,[('morango','a'),('creme','b')]),(3,[('morango','a'),('creme','b'),('chocolate','c')])):
    c=copo.copy()
    for s,p in l: c.alpha_composite(Image.open(f'{F}/bola-{s}-{p}.png'))
    b=c.getbbox(); L=int((b[3]-b[1])*1.06); o=Image.new('RGBA',(L,L)); o.alpha_composite(c.crop(b),((L-b[2]+b[0])//2,(L-b[3]+b[1])//2)); par(o,f'bolas-{n}')
webp(Image.open(F+'/pote-vazio.png'),S+'/monte-3/pote.webp')
for f in glob.glob(F+'/cheio-*.png'): webp(Image.open(f),f'{S}/monte-3/pote-{os.path.basename(f)[6:-4]}.webp')
# fotos do menu (i-) e das partes na página de início (b-)
def capa(n,src):
    i=Image.open(src); i=i.crop(i.getbbox()); a=i.copy(); a.thumbnail((104,104),Image.LANCZOS); webp(a,f'{S}/fotos-3/i-{n}.webp')
def bento(n,src): i=Image.open(src); i=i.crop(i.getbbox()); i.thumbnail((760,760),Image.LANCZOS); webp(i,f'{S}/fotos-3/b-{n}.webp')
B=f'{S}/fotos-3/bolas-3-g.webp'
for n,c,b in (('copinho',B,f'{C}/taca/etapa-7.png'),('picole',F+'/picole-foguete.png',C+'/picoles/etapa-4.png'),('shake',F+'/shake-morango.png',C+'/shake/etapa-6.png'),('pote',F+'/pote-m.png',C+'/pote/etapa-6.png')): capa(n,c); bento(n,b)
