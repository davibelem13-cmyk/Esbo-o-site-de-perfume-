"""Prepara as 9 fotos do David para o Blender: atlas de graos, varas, faces do corte e relevos."""
import numpy as np, os
from PIL import Image, ImageFilter
from scipy import ndimage as nd
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex','david')+'/'; L=lambda n:np.asarray(Image.open(D+n).convert('RGB'),'f4')
S=lambda a,n:Image.fromarray(np.uint8(np.clip(a,0,255))).save(D+n)
def pega(a,x,y,o=1): return np.stack([nd.map_coordinates(a[...,c],[y,x],order=o,mode='reflect') for c in range(3)],-1)
# 16 graos recortados da foto, cada um deitado na sua celula (u = comprimento)
a=L('arroz.png'); G=[(328,465,90,83,48),(715,365,32,82,42),(632,618,14,78,38),(812,622,-48,70,38),(1060,455,-45,85,50),(880,958,-22,80,42),(1045,680,40,78,30),(147,173,-65,82,45),(540,312,65,75,43),(757,218,-75,65,45),(880,875,-22,78,42),(510,730,65,80,45),(198,838,-20,65,42),(1035,1100,-70,88,40),(300,1150,65,85,45),(407,1022,-70,75,45)]
c=256; at=np.zeros((4*c,4*c,3),'f4'); v,u=np.mgrid[-1:1:c*1j,-1:1:c*1j]
for i,(x,y,an,hl,hw) in enumerate(G):
    t=np.radians(an); U,V=u*hl*.98,v*hw*.92; t=pega(a,x+U*np.cos(t)-V*np.sin(t),y+U*np.sin(t)+V*np.cos(t),3); at[i//4*c:i//4*c+c,i%4*c:i%4*c+c]=t
S(at,'p_graos.png')
# varas do bambu, sem as cordas: 20 linhas, uma por vara
a=L('esteira.png'); g=a[:,300:560].mean((1,2)); vao=[y for y in range(3,1250) if g[y]==g[max(0,y-22):y+23].min()]; vao=[y for i,y in enumerate(vao) if i==0 or y-vao[i-1]>40]; print('varas',len(vao)-1,vao[:5])
ln=[]
for p,q in zip(vao,vao[1:]):
    for x0,x1 in ((228,604),(658,1052)):
        yy,xx=np.mgrid[p+4:q-3:64j,x0:x1:1024j]; ln.append(pega(a,xx,yy))
ln=ln[:32]; S(np.concatenate(ln),'p_varas.png')
# corte do maki: borda achada por angulo e levada a um circulo perfeito; altura = detalhe local
a=L('corte.png'); m=nd.binary_fill_holes(a.min(2)<215); lb,n=nd.label(m); m=lb==1+np.argmax(nd.sum(m,lb,range(1,n+1))); cy,cx=nd.center_of_mass(m)
th=np.linspace(-np.pi,np.pi,721); rr=np.arange(300,640); bo=np.array([rr[np.nonzero(m[np.clip((cy+rr*np.sin(t)).astype(int),0,1253),np.clip((cx+rr*np.cos(t)).astype(int),0,1253)])[0].max()] for t in th]); bo=nd.gaussian_filter1d(nd.minimum_filter1d(bo,5,mode='wrap'),2,mode='wrap')-5; print('corte',cx,cy,bo.min(),bo.max())
n=1200; y,x=np.mgrid[-1:1:n*1j,-1:1:n*1j]; r=np.hypot(x,y); t=np.arctan2(y,x); rs=np.random.default_rng(4)
def detalhe(l,s): return l-nd.gaussian_filter(l,s)
for k in range(4):
    dx,dy=[nd.gaussian_filter(rs.normal(size=(n,n)).astype('f4'),75,mode='wrap') for _ in 'ab']; f=(0 if k==0 else 22/max(abs(dx).max(),abs(dy).max()))*np.clip((1-r)/.18,0,1)
    R=np.minimum(r,1.0)*np.interp(t,th,bo); im=pega(a,cx+R*np.cos(t)+dx*f,cy+R*np.sin(t)+dy*f); S(im,f'p_corte{k}.png')
    l=nd.gaussian_filter(im.mean(2),2.5); h=detalhe(l,26); h=np.clip(h/70,-1,1); np.save(D+f'p_corte{k}.npy',h.astype('f4'))
# wasabi e gengibre: mascara e profundidade
for nme in ('wasabi','gengibre'):
    a=L(nme+'.png'); m=nd.binary_fill_holes(nd.gaussian_filter(a.min(2),1.2)<222); lb,q=nd.label(m); m=lb==1+np.argmax(nd.sum(m,lb,range(1,q+1))); m=nd.binary_erosion(m,iterations=4)
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); cheio=a[i[0],i[1]]; S(cheio,f'p_{nme}.png')
    d=nd.distance_transform_edt(m); cup=np.sqrt(np.clip(1-(1-np.clip(d/d.max(),0,1))**2,0,1)); l=nd.gaussian_filter(cheio.mean(2),3); h=np.clip(detalhe(l,40)/60,-1,1); np.savez(D+f'p_{nme}.npz',m=m,cup=cup.astype('f4'),h=h.astype('f4')); ys,xs=np.nonzero(m); print(nme,xs.min(),xs.max(),ys.min(),ys.max())
