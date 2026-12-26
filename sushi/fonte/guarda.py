"""PNG do Blender para WebP. uso: python3 guarda.py PASTA_PNG ../site/assets/pratos-1"""
import sys,glob,os
from PIL import Image
o,d=sys.argv[1:3]; os.makedirs(d+'/p',exist_ok=True)
for f in glob.glob(o+'/*.png'):
    n=os.path.basename(f)[:-4]; i=Image.open(f).convert('RGBA'); i.save(f'{d}/{n}.webp',quality=84,method=6)
    if n not in('meia','inteira','voltaemeia'):
        # recorte justo para a esteira
        i.resize((400,350),Image.LANCZOS).save(f'{d}/p/{n}.webp',quality=82,method=6)
