"""Recorta as embalagens das fotos da unidade Araripe (fundo transparente) e gera WebP para o site.
uso: python3 reais.py araripe.json PASTA_FOTOS_ORIGINAIS ../site/assets   (precisa de: pip install rembg)"""
import cv2,numpy as np
import sys,json,re,unicodedata,os
from PIL import Image,ImageOps
from rembg import remove,new_session
J,F,S=sys.argv[1:4]; D=S+'/reais-1'; os.makedirs(D,exist_ok=True)
slug=lambda s:re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip('-')
ses=new_session('isnet-general-use'); parte=sys.argv[4:]   # "0/2" faz metade, para dividir em dois processos
L=[x for x in json.load(open(J)) if x['c'] in('Picolés','Pote de Sorvete','Copão','Potinho') and x['img']]
if parte: a,b=map(int,parte[0].split('/')); L=L[a::b]
for x in L:
    im=ImageOps.exif_transpose(Image.open(f"{F}/{x['i']:02d}.img")).convert('RGB'); im.thumbnail((1600,1600),Image.LANCZOS)
    o=remove(im,session=ses); a=o.getchannel('A')
    if 'Petit' in x['n']:   # embalagem roxa em fundo roxo: usa o contorno todo
        h=cv2.convexHull(cv2.findNonZero((np.asarray(a)>90).astype('u1'))); t=np.zeros(a.size[::-1],'u1'); cv2.fillPoly(t,[h],255); a=Image.fromarray(cv2.GaussianBlur(t,(3,3),0))
    a=np.clip((np.asarray(a,'f4')-40)*255/170,0,255).astype('u1'); fora=cv2.floodFill(cv2.copyMakeBorder((a>30).astype('u1'),1,1,1,1,cv2.BORDER_CONSTANT),None,(0,0),2)[1][1:-1,1:-1]
    a=Image.fromarray(np.where((cv2.erode((fora!=2).astype('u1'),np.ones((5,5)))>0),255,a).astype('u1'))   # por dentro, tudo opaco
    o=im.convert('RGBA'); o.putalpha(a); o=o.crop(a.point(lambda v:255 if v>40 else 0).getbbox())
    pic=x['c']=='Picolés'
    if pic and o.height>o.width and not x['n'].startswith('QMaxx'): o=o.rotate(90,expand=True)   # deita a embalagem: o nome fica na horizontal
    n=('picole-' if pic else 'pote-')+slug(x['n'])
    for suf,m,q in(('',480,82),('-g',1000,84)): w=o.copy(); w.thumbnail((m,m),Image.LANCZOS); w.save(f'{D}/{n}{suf}.webp',quality=q,alpha_quality=90,method=5)
    print(n,o.size,flush=True)
