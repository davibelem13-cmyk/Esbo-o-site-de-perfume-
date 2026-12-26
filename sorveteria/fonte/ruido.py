"""Ruído 3D em numpy, para esculpir malhas com centenas de milhares de pontos."""
import numpy as np
_r=np.random.default_rng(7); _P=_r.permutation(256); _P=np.concatenate([_P,_P,_P]); _G=_r.normal(size=(256,3)); _G/=np.linalg.norm(_G,axis=1)[:,None]; _G=_G.astype('f4')
def n3(p):
    p=np.asarray(p,'f4'); i=np.floor(p).astype('i4'); f=p-i; i&=255; u=f*f*f*(f*(f*6-15)+10); s=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                g=_G[_P[_P[_P[i[:,0]+a]+i[:,1]+b]+i[:,2]+c]]
                w=(u[:,0] if a else 1-u[:,0])*(u[:,1] if b else 1-u[:,1])*(u[:,2] if c else 1-u[:,2])
                s=s+w*(g[:,0]*(f[:,0]-a)+g[:,1]*(f[:,1]-b)+g[:,2]*(f[:,2]-c))
    return s*1.5
def fb(p,o=4,g=.5):
    s=0;a=1.
    for k in range(o): s=s+a*n3(p*2.03**k+k*11.3); a*=g
    return s
def liso(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
