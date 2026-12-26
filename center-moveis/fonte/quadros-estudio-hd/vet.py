import cv2,numpy as np,potrace
l=cv2.imread('logo.jpg');big=cv2.GaussianBlur(cv2.resize(l,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC),(0,0),2.2).astype(int);G=big[...,1]
def path(m,ox,oy,turd):
    d='';f=lambda q:f'{q.x/4+ox:.2f} {q.y/4+oy:.2f}'
    for c in potrace.Bitmap(~m).trace(turdsize=turd,alphamax=1.0,opttolerance=.6):
        d+='M'+f(c.start_point)
        for s in c.segments:d+=('L'+f(s.c)+'L'+f(s.end_point)) if s.is_corner else 'C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point)
        d+='Z'
    return d
yy,xx=np.mgrid[:G.shape[0],:G.shape[1]];d=np.hypot(xx-764.5*4,yy-399.5*4)/4
m=((G<110)&(d<169.6)&(abs(yy/4-400)<112)&(abs(xx/4-765)<139)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23)));M=path(m>0,0,0,3000);T=path(G[640*4:840*4,380*4:1155*4]>128,380,640,20)
c='cx="764.5" cy="399.5"'
em=f'<defs><clipPath id="e"><path d="M500 150h266v500H500z"/></clipPath><clipPath id="d"><path d="M766 150h300v500H766z"/></clipPath></defs><circle {c} r="217.5" fill="#fff"/><circle {c} r="207.3" fill="#ffcc10"/><circle {c} r="207.3" fill="#e31829" clip-path="url(#e)"/><circle {c} r="167.4" fill="#ffcc10"/><circle {c} r="170.4" fill="none" stroke="#e31829" stroke-width="4" clip-path="url(#d)"/><path d="{M}" fill="#e31829"/>'
tx=f'<path d="{T}" fill="#fff"/>'
w=lambda vb,b:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{b}</svg>'
for n,v,b in (('emblema','547 182 435 435',em),('nome','380 645 775 190',tx),('logo','380 170 775 665',em+tx)):open(n+'.svg','w').write(w(v,b))
