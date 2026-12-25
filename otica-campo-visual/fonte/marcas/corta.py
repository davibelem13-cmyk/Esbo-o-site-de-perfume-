# lente (contorno limpo) + frente sem hastes -> recorte com transparência na escala do site
import sys,json,numpy as np,cv2
sys.path.insert(0,'/tmp/m'); from seg import embute,mascara
W0,H0,PX=1092,462,7
def maior(m):
    n,l,s,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); return (l==1+np.argmax(s[1:,4])) if n>1 else m
def abre(m,k): return cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))>0
def guia(g,p,r,e):
    f=lambda x:cv2.boxFilter(x,-1,(r,r)); g=g.astype(np.float32)/255; p=p.astype(np.float32); mg,mp=f(g),f(p); a=(f(g*p)-mg*mp)/(f(g*g)-mg*mg+e); return np.clip(f(a)*g+f(mp-a*mg),0,1)
C=json.load(open('corte.json')); I=[]; saida={}
for k,j in C.items():
    if len(sys.argv)>1 and k not in sys.argv[1:]: continue
    z=np.load(f'seg/{k}.npz'); a,bg=z['a'],z['bg']; H,w=a.shape[:2]; ls=[z['l'],z['r']]
    L=[]
    for i,m in enumerate(ls):
        m=m.copy(); m[:, :int(.52*w)] &= i==0; m[:, int(.48*w):] &= i==1
        m=maior(abre(m,j.get('abre',41)))
        c=max(cv2.findContours(m.astype(np.uint8),0,1)[0],key=cv2.contourArea); 
        ex=np.array(j.get('LR'[i],[]),np.float32).reshape(-1,1,2)*w/1000; c=c.astype(np.float32)
        if 'LR'[i] in j.get('so',''): c=ex
        L.append(cv2.convexHull(np.concatenate([c,ex])).astype(np.int32))
    lente=np.zeros((H,w),np.uint8); [cv2.fillPoly(lente,[h],1) for h in L]
    lente=(cv2.GaussianBlur(lente*255,(0,0),9)>127)
    if k.startswith('jm'): lente=cv2.dilate(lente.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*j.get('cresce',7)+1,)*2))>0
    d=np.abs(a.astype(np.int16)-bg.astype(np.int16)).max(2).astype(np.uint8)
    if j['modo']=='cheio':
        f=(d>j['thr'])|(lente>0); ce=slice(int(.43*w),int(.57*w)); f[:,ce]|=(d[:,ce]>22) if k.startswith('ah') else False
        if 'baixo' in j: f[int(.7*H):]&=d[int(.7*H):]>j['baixo']
        if 'perto' in j: f|=(d>j['perto'][1])&(cv2.dilate(lente.astype(np.uint8),np.ones((2*j['perto'][0]+1,)*2,np.uint8))>0)
        if j.get('sam',1): f&=cv2.dilate(z['fr'].astype(np.uint8),np.ones((5,5)))>0; f|=lente; f[:,ce]|=(d[:,ce]>22) if k.startswith('ah') else False
        for p in j.get('fora',[]): cv2.fillPoly((u:=f.astype(np.uint8)),[np.array([(x*w/1000,y*w/1000) for x,y in p],np.int32)],0); f=u>0
        g0=f; f=abre(f,7); f[:,ce]|=g0[:,ce]; n,l_,s_,_=cv2.connectedComponentsWithStats(f.astype(np.uint8)); f=np.isin(l_,[q for q in range(1,n) if s_[q,4]>j.get('ilha',.02)*w*H]); f=cv2.morphologyEx(f.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))
        f=(cv2.GaussianBlur(f*255,(0,0),7 if k.startswith('jm') else 3)>127).astype(np.uint8)
        for p in j.get('fora',[]): cv2.fillPoly(f,[np.array([(x*w/1000,y*w/1000) for x,y in p],np.int32)],0)
        if k.startswith('jm'):
            pt=cv2.dilate(lente.astype(np.uint8),np.ones((27,27),np.uint8))>0; f[pt&(cv2.GaussianBlur(d,(0,0),2)<45)]=0
            f=cv2.morphologyEx(f,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))
        f=cv2.erode(f,np.ones((3,3),np.uint8)); al=cv2.GaussianBlur(f.astype(np.float32),(0,0),1.6)
    else:
        al=np.clip((d.astype(np.float32)-j.get('piso',8))/j['thr'],0,1)
        m=np.zeros((H,w),np.uint8); m[:]=1
        for p in j.get('fora',[]): cv2.fillPoly(m,[np.array([(x*w/1000,y*w/1000) for x,y in p],np.int32)],0)
        al*=m
    li=cv2.erode(lente.astype(np.uint8),np.ones((3,3),np.uint8)) if j['modo']=='cheio' else cv2.erode(lente.astype(np.uint8),np.ones((j.get('aro',9),)*2,np.uint8))
    for p in j.get('fica',[]): cv2.fillPoly(li,[np.array([(x*w/1000,y*w/1000) for x,y in p],np.int32)],0)
    if j['modo']!='cheio': al=al**.72
    al*=1-cv2.GaussianBlur(li.astype(np.float32),(0,0),1.6)
    c=a.astype(np.float32); 
    if j['modo']!='cheio': A=np.maximum(al,.15)[...,None]; c=np.clip((c-(1-A)*bg)/A,0,255)
    c=np.dstack([c,al*255])
    # escala: largura da lente em mm; nivela pelos centros
    ct=[np.array(cv2.minEnclosingCircle(h)[0]) for h in L]; bb=[cv2.boundingRect(h) for h in L]
    ct=[np.array([b[0]+b[2]/2,b[1]+b[3]/2]) for b in bb]; mm=(bb[0][2]+bb[1][2])/2/(j['mm']); an=np.degrees(np.arctan2(ct[1][1]-ct[0][1],ct[1][0]-ct[0][0])); mid=(ct[0]+ct[1])/2
    e=PX/mm; M=cv2.getRotationMatrix2D(tuple(map(float,mid)),an,e); M[0,2]+=W0/2-mid[0]; M[1,2]+=H0*.52-mid[1]
    al=c[...,3:]/255; pm=np.dstack([c[...,:3]*al,c[...,3]]); 
    if e<1: pm=cv2.GaussianBlur(pm,(0,0),max(.01,.35/e))
    r=cv2.warpAffine(pm,M,(W0,H0),flags=cv2.INTER_CUBIC); A=np.clip(r[...,3:],0,255); rgb=np.clip(r[...,:3]/np.maximum(A/255,1e-3),0,255); r=np.dstack([rgb,A]).astype(np.uint8)
    r[:j.get('topo',0),:,3]=0
    lp=[]
    for h in L:
        q=np.zeros((H,w),np.uint8); cv2.fillPoly(q,[h],255); q=cv2.dilate(q,np.ones((2*(j.get('cresce',7)+6)+1,)*2,np.uint8)) if j['modo']=='cheio' else q; q=cv2.warpAffine(q,M,(W0,H0)); q=cv2.GaussianBlur(q,(0,0),2.5); h2=max(cv2.findContours((q>120).astype(np.uint8),0,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)[:,0,:]
        n=48; lp.append([[round((float(x)-W0/2)/PX,2),round((float(y)-H0/2)/PX,2)] for x,y in h2[np.linspace(0,len(h2),n,endpoint=False).astype(int)]])
    cx=[(min(p[0] for p in l)+max(p[0] for p in l))/2 for l in lp]
    if j.get('vidro'):
        g=np.zeros((H0,W0),np.uint8); [cv2.polylines(g,[(np.array(l)*PX*8+np.array([W0/2,H0/2])*8).astype(np.int32)],True,255,3,cv2.LINE_AA,3) for l in lp]; q=g.astype(np.float32)/255*.6*(1-r[...,3]/255.); A=r[...,3]/255.; n=A+q; r[...,:3]=((r[...,:3]*A[...,None]+np.array([150,135,125])*q[...,None])/np.maximum(n,1e-3)[...,None]).astype(np.uint8); r[...,3]=(n*255).astype(np.uint8)
    xs=np.where(r[...,3].max(0)>60)[0]
    saida[k]=dict(lentes=lp); print(k,'largura mm',round((xs[-1]-xs[0])/PX),'centros',[round(x,1) for x in cx],'angulo',round(float(an),2))
    cv2.imwrite(f'seg/{k}.png',r)
    v=np.full((H0,W0,3),(150,190,225),np.uint8); A=r[...,3:]/255; v=(v*(1-A)+r[...,:3]*A).astype(np.uint8)
    for l in lp: cv2.polylines(v,[np.array([[x*PX+W0/2,y*PX+H0/2] for x,y in l],np.int32)],True,(255,0,255),1)
    cv2.putText(v,k,(5,20),0,.7,(0,0,255),2); I.append(cv2.resize(v,(655,277),interpolation=cv2.INTER_AREA))
json.dump(saida,open('seg/lentes'+('-p' if len(sys.argv)>1 else '')+'.json','w'))
while len(I)%3: I.append(np.zeros((277,655,3),np.uint8))
cv2.imwrite('/tmp/b/corte.png',np.vstack([np.hstack(I[i:i+3]) for i in range(0,len(I),3)]))
