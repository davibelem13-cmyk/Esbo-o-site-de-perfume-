# Prepara o 3D de cada armação real: contorno da frente (mm) e um atlas com a foto da frente e a haste desentortada da foto de lado.
import cv2,json,os,sys,numpy as np
S='/tmp/m/seg/'; D='/home/user/esbo-o-site-de-perfume-/otica-campo-visual/'; O=D+'site/assets/marcas-3d-v1/'; os.makedirs(O,exist_ok=True)
MM=7.0 # px por mm na foto de frente (1092 x 462 = 156 x 66 mm)
# haste marcada à mão na foto de lado: caminho dobradiça -> ponta, índice da curva da orelha, alto e baixo da frente; n = trecho do nome (fração do comprimento)
H={'ah10028-04a':([(345,155),(420,143),(550,97),(625,80),(655,155)],3,78,258,None),'ah60002-h01':([(290,150),(370,113),(500,55),(542,45),(588,75)],3,76,238,None),
'ah60003-n01':([(324,100),(370,88),(420,63),(456,46),(466,86)],3,65,222,None),'ah6348-h04':([(402,90),(460,68),(522,46),(537,82)],2,64,215,None),
'ah6378-a01':([(418,133),(435,127),(520,68),(538,58),(541,103)],3,82,262,None),'ah6379-a01':([(371,137),(392,131),(560,73),(628,52),(675,98)],3,94,278,None),
'ah6379-t05':([(464,186),(500,165),(590,115),(630,102),(652,152)],3,142,324,None),'aura-c2':([(487,212),(550,202),(610,195),(810,110),(866,90),(884,160)],4,77,360,None),
'eva-c1':([(556,203),(630,192),(830,102),(882,90),(881,160)],3,87,347,None),'floria-c1':([(580,210),(650,195),(830,103),(882,86),(876,148)],3,98,343,None),
'jm4003-a02':([(383,62),(240,70),(80,92),(55,112),(12,215)],3,3,265,(.1,.34)),'jm6073-a01':([(355,40),(200,58),(80,74),(52,98),(20,195)],3,3,258,(.03,.3)),
'jm6073-c02':([(328,46),(200,59),(70,70),(46,92),(15,203)],3,5,266,(.0,.28)),'jm6092-d02':([(352,33),(200,50),(100,65),(50,97),(12,210)],3,3,256,(.0,.3)),
'jm6126-a02':([(330,52),(200,70),(105,83),(38,104),(14,220)],3,4,266,None),'jm6126-c01':([(338,52),(200,80),(105,98),(40,122),(15,240)],3,3,270,None),
'jm6130-a01':([(305,36),(200,60),(105,86),(20,112),(16,240)],3,5,287,(.0,.36)),'or119-c1':([(532,218),(565,222),(600,212),(830,135),(884,116),(880,162)],4,87,372,None),
'or120-c2':([(564,194),(600,195),(680,165),(840,108),(887,92),(876,138)],4,96,363,None)}
METAL={'ah10028-04a','aura-c2','eva-c1','floria-c1','or119-c1','or120-c2'}; MISTO={'ah6378-a01','ah6379-a01','ah6379-t05'}
AW,FH,TH=1092,462,64
def alisa(v,r=20): # tira pontos soltos e amacia
    q=np.pad(v,r,mode='edge'); m=np.median(np.lib.stride_tricks.sliding_window_view(q,2*r+1),1); k=np.exp(-(np.arange(-15,16)/5)**2/2); return np.convolve(np.pad(m,15,mode='edge'),k/k.sum(),'valid')
def espalha(rgb,m): # a cor da peça invade o fundo, para a borda do 3D não puxar fundo
    r=rgb.copy(); ok=m.copy(); k=np.ones((3,3),np.uint8)
    for _ in range(14):
        s=cv2.blur(np.where(ok[...,None],r,0).astype(np.float32),(3,3)); w=cv2.blur(ok.astype(np.float32),(3,3)); n=(w>0)&~ok; r[n]=(s[n]/w[n][:,None]); ok|=n
    r[~ok]=np.median(rgb[m],0); return r
L=json.load(open(S+'lentes.json')); tudo={}; prova=[]
for k,(pt,ib,y0,y1,nome) in H.items():
    a=cv2.imread(S+k+'.png',-1).astype(np.float32)
    if k=='eva-c1': a[:,AW//2:]=a[:,:AW//2][:,::-1] # o aro da direita saiu falhado na foto
    al=cv2.GaussianBlur(a[...,3]/255,(0,0),1.1)
    if k=='floria-c1': c=a[...,:3]; al=al*((c.max(2)-c.min(2))/(c.max(2)+1)>.22); al[:, :330]*=np.arange(462)[:,None]<235; al=cv2.morphologyEx(al,cv2.MORPH_CLOSE,np.ones((5,5))); al=cv2.GaussianBlur(al,(0,0),1.1)
    branco=np.zeros(al.shape,bool)
    if k not in METAL: # friso branco que sobrou do fundo, por dentro do aro
        cheio=(a[...,3]>110).astype(np.uint8); fora=np.zeros((FH+2,AW+2),np.uint8); q=cheio.copy(); cv2.floodFill(q,fora,(0,0),1); furo=(q==0).astype(np.uint8)
        perto=cv2.dilate(furo,np.ones((3,3),np.uint8),iterations=13)>0; lim=218 if k in('ah60002-h01','ah6379-t05','ah60003-n01') else 175
        cand=(perto&(a[...,:3].min(2)>lim)).astype(np.uint8); n,lab=cv2.connectedComponents(cand|furo); toca=np.unique(lab[furo>0]); branco=np.isin(lab,toca[toca>0])&(cand>0); branco=cv2.dilate(branco.astype(np.uint8),np.ones((3,3),np.uint8))>0; branco&=perto
        al=cv2.GaussianBlur(np.where(branco,0,a[...,3]/255).astype(np.float32),(0,0),1.6)
    if k not in METAL: # as duas metades são iguais na peça: a média delas tira as falhas do recorte
        m=(al>.45).astype(np.uint8); sd=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5); xs=np.where(m.any(0))[0]; M=np.float32([[-1,0,xs.min()+xs.max()],[0,1,0]])
        sd=np.clip(sd,-12,12); sd=(sd+cv2.warpAffine(sd,M,(AW,FH),borderValue=-12))/2; al=np.clip(.45+cv2.GaussianBlur(sd,(0,0),2.2)*.25,0,1).astype(np.float32)
    g=cv2.resize(al,None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC); b=(g>(.36 if k in METAL else .45)).astype(np.uint8)
    cs,h=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); pecas=[]
    def conv(c): 
        c=c[:,0].astype(np.float64); n=len(c); w=np.hanning(27 if k not in METAL else 17); w/=w.sum(); r=len(w)//2
        c=np.stack([np.convolve(np.r_[c[-r:,i],c[:,i],c[:r,i]],w,'valid') for i in (0,1)],1)
        d=np.r_[0,np.cumsum(np.hypot(*(np.roll(c,-1,0)-c).T))]; m=max(8,int(d[-1]/(3*MM)/.7)); t=np.linspace(0,d[-1],m,endpoint=False); q=np.r_[c,c[:1]]
        return [[round(float((np.interp(v,d,q[:,0])/3-AW/2+.17)/MM),2),round(float((FH/2-np.interp(v,d,q[:,1])/3-.17)/MM),2)] for v in t]
    for i,c in enumerate(cs):
        if h[0][i][3]<0 and cv2.contourArea(c)>(4*9*MM*MM if k not in METAL else 9*MM*MM):
            pecas.append([conv(c)]+[conv(cs[j]) for j in range(len(cs)) if h[0][j][3]==i and cv2.contourArea(cs[j])>1.5*9*MM*MM])
    todos=np.array([p for q in pecas for p in q[0]]); X=float((todos[:,0].max()-todos[:,0].min())/2); f=todos[np.abs(todos[:,0])>X-1.6]; yH=float((f[:,1].max()+f[:,1].min())/2); alt=float(np.ptp(todos[:,1]))
    cm=np.where(b[:,b.shape[1]//2-6:b.shape[1]//2+6].any(1))[0]; pad=round(float((FH/2-cm.max()/3)/MM)-.8,2) if len(cm) else 0 # baixo da ponte: dali para baixo são as plaquetas
    # haste
    s=cv2.imread(S+k+'-lado.png',-1).astype(np.float32); sa=s[...,3]/255; s[...,:3]=s[...,:3]*sa[...,None]+236*(1-sa[...,None]); sa=cv2.morphologyEx(sa,cv2.MORPH_CLOSE,np.ones((13,3))); P=np.array(pt,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; mm=alt/(y1-y0)
    N=AW; u=np.linspace(0,1,N); dist=np.where(u<.67,u/.67*d[ib],d[ib]+(u-.67)/.33*(d[-1]-d[ib])); cx=np.interp(dist,d,P[:,0]); cy=np.interp(dist,d,P[:,1])
    r=N//28; ker=np.hanning(2*r+1); ker/=ker.sum(); sm=lambda v:np.convolve(np.pad(v,r,mode='reflect',reflect_type='odd'),ker,'valid'); cx,cy=sm(cx),sm(cy)
    tx,ty=np.gradient(cx),np.gradient(cy); w=np.clip((u-.6)/.14,0,1); lado=np.sign(P[-1][0]-P[0][0]); nl=np.hypot(tx,ty); px,py=-ty/nl*lado,tx/nl*lado # normal para baixo
    nx,ny=px*w,(1-w)+py*w; q=np.hypot(nx,ny); nx/=q; ny/=q
    R=30; t=np.arange(-R,R+.01,.25); A=cv2.remap(sa,(cx+t[:,None]*nx).astype(np.float32),(cy+t[:,None]*ny).astype(np.float32),cv2.INTER_LINEAR)
    lo,hi=np.zeros(N),np.zeros(N); c0=len(t)//2
    for i in range(N):
        v=A[:,i]>max(.12,.45*np.percentile(A[c0-28:c0+29,i],97)); j=c0 if v[c0] else (np.where(v)[0][np.argmin(np.abs(np.where(v)[0]-c0))] if v.any() else c0)
        e=j
        while e>0 and v[e-1]: e-=1
        f_=j
        while f_<len(t)-1 and v[f_+1]: f_+=1
        lo[i],hi[i]=t[e],t[f_]
    lo,hi=alisa(lo),alisa(hi)
    v=np.linspace(.06,.94,TH)[:,None]; o=lo+(hi-lo)*v; rgb=espalha(s[...,:3],sa>.3)
    faixa=cv2.remap(rgb,(cx+o*nx).astype(np.float32),(cy+o*ny).astype(np.float32),cv2.INTER_CUBIC).clip(0,255)
    esp=faixa.copy(); dentro=faixa.copy()
    if nome: 
        i,j=int(nome[0]*N)+4,int(nome[1]*N); esp[:,i:j]=faixa[:,i:j][:,::-1]
        for c in range(3): dentro[:,i:j,c]=np.median(faixa[:,i:j,c],1)[:,None]
    frente=espalha(a[...,:3],(a[...,3]>200)&~branco)
    fora,outra=(faixa,esp); atlas=np.vstack([frente,fora,outra,dentro]).clip(0,255).astype(np.uint8)
    cv2.imwrite(O+k+'.webp',atlas,[cv2.IMWRITE_WEBP_QUALITY,88])
    hh=np.maximum(.6,((hi-lo)*mm/2)[np.linspace(0,.6*N,25).astype(int)])
    if k in METAL or k in MISTO: hh[:2]=np.minimum(hh[:2],1.5); hh=np.minimum(hh,3.1)
    if k in('aura-c2','eva-c1'): hh[:4]=1.5
    if k[:2]=='or': hh[:7]=np.minimum(hh[:7],2.1); hh[:4]=2.0
    alturas=[round(float(x),2) for x in hh]
    tudo[k]=dict(tipo='metal' if k in METAL else 'misto' if k in MISTO else 'acetato',X=round(X,2),yH=round(yH,2),pad=pad,alt=alturas,espelha=bool(lado<0),pecas=pecas)
    print(k,len(pecas),[len(q) for q in pecas],'X',round(X,1),'yH',round(yH,1),alturas[::6]); prova.append(cv2.resize(np.vstack([frente[::2],fora,dentro]).astype(np.uint8),(546,240)))
    json.dump(tudo[k],open(O+k+'.json','w'),separators=(',',':'))
while len(prova)%3: prova.append(prova[0]*0)
cv2.imwrite('/tmp/b/atlas.png',np.vstack([np.hstack(prova[i:i+3]) for i in range(0,len(prova),3)]))
