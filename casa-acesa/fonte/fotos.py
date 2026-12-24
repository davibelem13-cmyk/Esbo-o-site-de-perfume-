"""PNG das fotos de perto -> WebP. Uso: python fotos.py <pasta_png> <pasta_site_img>"""
import sys,glob,os
from PIL import Image
for f in glob.glob(sys.argv[1]+'/perto-*.png')+glob.glob(sys.argv[1]+'/disj-*.png')+glob.glob(sys.argv[1]+'/caso-*.png'):
    im=Image.open(f).convert('RGB')
    if 'perto-quadro' in f:  # tira o amarelado da sala
        im=Image.merge('RGB',[c.point(lambda v,g=g:min(255,int(v*g))) for c,g in zip(im.split(),(1.16,1.3,1.52))])
    im.save(f'{sys.argv[2]}/{os.path.basename(f)[:-4]}.webp',quality=84,method=6)
