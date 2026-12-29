"""Acabamento de cinema nos quadros: bloom, contraste, vinheta. uso: from acaba import acaba"""
import numpy as np
from PIL import Image,ImageFilter
_v={}
def acaba(i,bloom=.24,nitidez=0):
    i=i.convert('RGB')
    if nitidez: i=i.filter(ImageFilter.UnsharpMask(1.1,nitidez,2)).filter(ImageFilter.UnsharpMask(6,int(nitidez*.22),2))   # detalhe fino e depois volume
    w,h=i.size; a=np.asarray(i,'f4')/255
    # bloom: so o que passa do limite, borrado em tres tamanhos e somado em tela
    l=a.max(2,keepdims=True); m=a.min(2,keepdims=True); claro=np.clip((.6*l+.4*m-.62)/.38,0,1)*a
    p=Image.fromarray(np.uint8(claro*255)).resize((w//4,h//4),Image.BOX); g=0; k=min(w,h)/4/100
    for r,f in ((1.2,.45),(4,.33),(11,.30)): g=g+f*np.asarray(p.filter(ImageFilter.GaussianBlur(r*k)).resize((w,h),Image.BILINEAR),'f4')/255
    a=1-(1-a)*(1-np.clip(g*bloom*np.array([1.05,1,.9],'f4'),0,1))
    s=a*a*(3-2*a); a=a*.45+s*.55                     # contraste suave
    if (w,h) not in _v:
        y,x=np.mgrid[-1:1:h*1j,-1:1:w*1j]; _v[w,h]=(1-.42*np.clip((x*x*.75+y*y*.55)-.25,0,1))[:,:,None].astype('f4')
    return Image.fromarray(np.uint8(np.clip(a*_v[w,h],0,1)*255+.5))
