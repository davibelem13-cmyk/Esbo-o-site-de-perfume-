"""Junta os EXR em WebP para o site. Uso: python monta.py <pasta_exr> <pasta_site_img>"""
import bpy,sys,numpy as np,json,shutil
from PIL import Image
A,B=sys.argv[1:3]; K=3.0; G=2.4; soma=0
for q in('noite','quarto','banheiro','sala','cozinha','laje','fachada'):
    im=bpy.data.images.load(f'{A}/{q}.exr'); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1]
    rgb=np.clip(a[...,:3],0,K); soma=soma+rgb*(.62 if q=='noite' else 1)
    e=(np.power(rgb/K,1/G)*255+.5).astype(np.uint8)
    Image.fromarray(e).save(f'{B}/luz-{q}.webp',quality=86,method=6)
    if q=='noite': al=np.clip(a[...,3],0,1); Image.fromarray((al*255).astype(np.uint8)).save(f'{B}/recorte.webp',quality=90,method=6)

c=1-np.exp(-soma*1.55); c=np.clip(c,0,1)**(1/2.2); al3=np.maximum(al,1e-3)[...,None]
o=np.dstack([np.clip(c/np.where(al3>.02,al3,1),0,1),al]); im=Image.fromarray((o*255).astype(np.uint8),'RGBA'); im.save(f'{B}/casa-acesa.webp',quality=86,method=6)
