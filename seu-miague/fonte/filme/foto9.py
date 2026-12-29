"""O preparo inteiro do sushi numa tomada so, no Blender por codigo.  uso: python preparo3d.py cel|pc pasta amostras escala quadro [quadro...]
Unidade: 1 = 1 cm. A folha e descrita por (x, s, h): x ao longo do rolo, s ao longo do enrolar, h altura sobre a alga."""
import bpy, math, sys, os
os_=os
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from scipy.interpolate import PchipInterpolator as Pchip
import pecas as P
from pecas import No, lin, obj, grade
N=240; LX=14.; LS=17.; R=LS/(2*math.pi); Y0=8.5; NS=8
sua=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rng=np.random.default_rng(7)

def grao_real():
    """grao curto de sushi: uma ponta mais fina, barriga cheia, lados levemente achatados"""
    nu,nv=14,12; V=[]
    for j in range(nv):
        w=-math.cos(math.pi*(.03+.94*j/(nv-1))); rr=(1-abs(w)**2.2)**.57*(1-.12*w)
        for i in range(nu):
            a=2*math.pi*i/nu; V.append((.158*rr*math.cos(a)+.026*w*w,.136*rr*math.sin(a),.298*w*1.17+0))
    F=grade(nu,nv); return np.array(V),np.array([f for f in F])
_G=grao_real(); P.grao=lambda:_G
def varia(n,g):
    """n graos diferentes: gordos, finos, amassados de um lado, com quinas macias de quem cozinhou encostado"""
    V=_G[0]; w=V[:,2]/.3487; a=np.arctan2(V[:,1],V[:,0]-.022*w*w); u=lambda lo,hi:g.uniform(lo,hi,(n,1))
    k=(1+u(-.10,.16)*w)*(1+u(.03,.09)*np.cos(2*a+u(0,6.3)+u(-.6,.6)*w)+u(.02,.065)*np.cos(3*a+u(0,6.3))+u(0,.045)*np.cos(4*a+u(0,6.3)+w))
    f=u(0,6.3); k=k*(1-u(0,.22)*np.clip(np.cos(a-f),0,1)**2*np.exp(-((w-u(-.6,.6))/.45)**2))   # amassado de encostar no vizinho
    b,c=u(-.035,.035),u(-.03,.03); return np.stack([V[:,0]*k*u(.88,1.14)+b*w*w,V[:,1]*k*u(.86,1.12)+c*w*w,V[:,2]*u(.80,1.16)],2)
def repouso(o,n,g):
    V=_G[0]; c=g.integers(0,16,n); fu=g.choice([-1,1],n)[:,None]; fv=g.choice([-1,1],n)[:,None]
    u=(.5+.43*fu*np.clip(V[None,:,2]/.3487,-1,1)+c[:,None]%4)/4; v=1-(.5+.41*fv*np.clip(V[None,:,0]/.18,-1,1)+c[:,None]//4)/4
    o.data.attributes.new('guv','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.stack([u,v,0*u],2).astype(np.float32).ravel())
    """coordenada presa a cada grao, para a textura nao escorregar quando ele voa"""
    V=_G[0]; q=(V[None]+g.uniform(-40,40,(n,1,3))).reshape(-1,3); o.data.attributes.new('rest','FLOAT_VECTOR','POINT').data.foreach_set('vector',q.astype(np.float32).ravel())
P.varia=varia
# ---------- tempos (em quadros) ----------
T=dict(alga=(2,20),arroz=(18,64),rech=(62,90),rola=(94,134),troca=136,abre=(138,152),sobe=(143,168),corta=(168,186),voa=(188,226))

# ---------- materiais ----------
def rest(k,esc=(1,1,1)):
    a=k.n('ShaderNodeAttribute',attribute_name='rest'); k.co=a.outputs['Vector']; return k
def foto(k,arq,u,v,meio=0):
    """textura de foto; u e v sao pesos de (x,y,z) da posicao de repouso"""
    pt=[]
    for w in (u,v):
        d=k.n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); d.inputs[1].default_value=w; k.liga(k.co,d.inputs[0]); m=k.n('ShaderNodeMath',operation='ADD'); m.inputs[1].default_value=meio; k.liga(d.outputs['Value'],m.inputs[0]); pt.append(m.outputs[0])
    c=k.n('ShaderNodeCombineXYZ'); k.liga(pt[0],c.inputs[0]); k.liga(pt[1],c.inputs[1]); t=k.n('ShaderNodeTexImage',extension='MIRROR',interpolation='Cubic')
    t.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex',arq),check_existing=True); k.liga(c.outputs[0],t.inputs[0]); return t.outputs[0]
def cor_foto(k,t,ganho,sat,tom=.5):
    h=k.n('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=ganho; h.inputs['Hue'].default_value=tom; h.inputs['Saturation'].default_value=sat; k.liga(t,h.inputs['Color']); k.cor=h.outputs[0]; k.liga(k.cor,k.p.inputs['Base Color'])
def fotouv(k,arq,attr='guv',ext='EXTEND'):
    a=k.n('ShaderNodeAttribute',attribute_name=attr); t=k.n('ShaderNodeTexImage',extension=ext,interpolation='Cubic')
    t.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex','david',arq),check_existing=True); k.liga(a.outputs['Vector'],t.inputs[0]); return t.outputs[0]
def m_foto(nome,arq,rug,sss,raio,verniz,ganho,sat,rel,cor=(1,.5,.35)):
    """foto do David colada na peca, com relevo tirado dela mesma"""
    k=No(nome,'#ffffff',rug,sss,raio,verniz); t=fotouv(k,arq); cor_foto(k,t,ganho,sat); k.p.inputs['Subsurface Radius'].default_value=cor; k.p.inputs['Coat Roughness'].default_value=.18; return k.relevo(t,rel,.05).m
def m_nori():
    k=rest(No('nori','#0b1a0d',.42,0,.1,.22)); t=foto(k,'david/nori.png',(1/6.8,.02,0),(-.02,1/6.8,0),.37); cor_foto(k,t,1.12,.95)
    return k.relevo(t,1,.13).relevo(k.ruido(1.1,4),.4,.12).m
def m_arroz():
    """cada grao recebe a foto de um grao de verdade (16 recortes da foto do David)"""
    k=rest(No('arroz','#fffaf0',.27,.6,.2,.8)); I=k.p.inputs; I['Subsurface Radius'].default_value=(1,.88,.72); I['Coat Roughness'].default_value=.16
    t=fotouv(k,'p_graos.png'); cor_foto(k,t,1.0,1.0)
    I['Emission Color'].default_value=lin('#fff1dc'); I['Emission Strength'].default_value=.01
    return k.relevo(t,.55,.03).relevo(k.ruido(9,4),.25,.015).m
def caixa(k,arq,esc,desl=(.13,.42,.31)):
    """foto projetada pelos tres lados, sem esticar nas faces de lado nem no corte"""
    v=k.n('ShaderNodeMapping'); v.inputs['Scale'].default_value=(1/esc,)*3; v.inputs['Location'].default_value=desl; k.liga(k.co,v.inputs[0])
    t=k.n('ShaderNodeTexImage',projection='BOX',projection_blend=.22,extension='MIRROR',interpolation='Cubic')
    t.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex',arq),check_existing=True); k.liga(v.outputs[0],t.inputs[0]); return t.outputs[0]
def m_salmao(esc=4.3,desl=(.13,.42,.31)):
    """foto do salmao por cima e a foto das fibras do corte nos lados"""
    k=rest(No('salmao','#f2561a',.3,.4,.3,.7)); c=caixa(k,'david/salmao-cima.png',esc,desl); l=caixa(k,'david/salmao-lado.png',esc*.8,desl)
    a=k.n('ShaderNodeAttribute',attribute_name='topo'); m=k.n('ShaderNodeMix',data_type='RGBA'); k.liga(a.outputs['Fac'],m.inputs[0]); k.liga(l,m.inputs[6]); k.liga(c,m.inputs[7]); t=m.outputs[2]; cor_foto(k,t,1.12,1.06,.506)
    k.p.inputs['Subsurface Radius'].default_value=(1,.36,.16); k.p.inputs['Coat Roughness'].default_value=.15
    k.liga(k.faixa(k.ruido(1.1,4),.35,.7,.2,.42),k.p.inputs['Roughness'])
    return k.relevo(t,.6,.05).relevo(k.ruido(.9,3),.4,.12).m
def m_creme():
    k=rest(No('creme','#fdf5e2',.36,.4,.3,.3)); t=caixa(k,'david/cream.png',4.2); cor_foto(k,t,1.09,.9); return k.relevo(t,1,.10).relevo(k.ruido(1.6,4),.25,.08).m
def m_verde():
    k=rest(No('verde','#256f18',.24,.25,.2,.8)); t=foto(k,'cebolinha.png',(0,.55,.55),(1/6,0,0)); cor_foto(k,t,1.0,1.0); return k.relevo(k.ruido(5,2,k.mapa((.08,4,4))),.3,.03).m
def m_bambu():
    k=No('bambu','#dcb478',.46,.0,.1,.12); t=fotouv(k,'p_varas.png',ext='MIRROR'); cor_foto(k,t,1.0,.95); return k.relevo(t,.35,.03).m
def m_corda(): return No('corda','#f7f2e6',.7,.1,.1,0).m
def m_verm():
    k=No('verm','#b8040d',.75,0,.1,0); k.p.inputs['Specular IOR Level'].default_value=0; k.p.inputs['Coat Weight'].default_value=0; k.pinta(k.faixa(k.ruido(.05,5),.35,.7,0,.35),'#a5040c'); lp=k.n('ShaderNodeLightPath'); k.pinta(lp.outputs['Is Diffuse Ray'],'#8d5a50'); return k.relevo(k.ruido(1.4,8,rug=.7),.16,.05).m

# ---------- malha com posicao de repouso ----------
def grava(o,nome,v,tipo='FLOAT_VECTOR'):
    a=o.data.attributes.new(nome,tipo,'POINT'); a.data.foreach_set('vector' if tipo=='FLOAT_VECTOR' else 'value',np.asarray(v,'f4').ravel())
def move(o,v): o.data.vertices.foreach_set('co',np.asarray(v,'f4').ravel()); o.data.update()

# ---------- curva da folha ----------
def folha(s,h,c):
    """ponto (y,z) e angulo da folha enrolada ate o contato c"""
    th=np.clip((c-s)/R,0,None); r=R-h; yc=Y0-c
    y=np.where(s<c,yc+np.sin(th)*r,Y0-s); z=np.where(s<c,R-np.cos(th)*r,h); return y,z,th
TM=4.35; M0=-1.9; M1=20.2
def esteira(m,h,c,u):
    Rm=R+.03; slip=max(0,c-TM*Rm); s=m+slip; rr=Rm/max(1e-3,1-u) if u<.995 else 1e4
    th=np.clip((c-s)/rr,0,None); r=rr-h; yc=Y0-c
    return np.where(s<c,yc+np.sin(th)*r,Y0-s), np.where(s<c,rr-np.cos(th)*r,h), th

class Cena:
    def __init__(s):
        s.nori(); s.arroz(); s.recheio(); s.bambu(); s.fatias(); s.prato(); s.soltos()
    # alga: grade fina
    def nori(s):
        nx,ns=60,110; x=np.linspace(-LX/2,LX/2,nx); q=np.linspace(0,LS,ns); X,S=np.meshgrid(x,q)
        X=X+np.where(np.abs(X)>LX/2-.01,.07*np.sin(S*3.1)+.05*np.sin(S*7.7),0); s.nX,s.nS=X.ravel(),S.ravel()
        F=np.array([(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ns-1) for i in range(nx-1)])
        s.nW=.05*np.sin(s.nX*1.7+s.nS*.6)+.04*np.sin(s.nS*2.3-s.nX*.9)
        s.oN=obj('nori',np.zeros((nx*ns,3)),F,MN); grava(s.oN,'rest',np.c_[s.nX,s.nS,0*s.nX])
    def arroz(s):
        pts=[]
        for cam,(h,n,k) in enumerate(((.2,1350,.36),(.45,1350,.36),(.72,1250,.37))):
            c=np.c_[rng.uniform(-LX/2+.35,LX/2-.35,9000),rng.uniform(.5,LS-1.9,9000)]
            from scipy.spatial import cKDTree
            ok=[];vivo=np.ones(len(c),bool);viz=cKDTree(c).query_ball_point(c,k*.78)
            for i in range(len(c)):
                if vivo[i]: ok.append(i); vivo[viz[i]]=False
                if len(ok)>=n: break
            q=c[ok]; pts.append(np.c_[q,h+rng.normal(0,.07,len(q))+.16*np.sin(q[:,0]*1.3)*np.sin(q[:,1]*1.1)+.09*np.sin(q[:,0]*2.9+1)*np.sin(q[:,1]*2.6),np.full(len(q),cam)])
        s.g=np.concatenate(pts); n=len(s.g); V,F=P.grao(); s.gV=varia(n,rng)*1.16
        s.gA=rng.uniform(0,2*math.pi,n); s.gT=rng.normal(0,.42,n); s.gE=rng.uniform(.86,1.12,n)
        a,b=T['arroz']; d=np.hypot(s.g[:,0]/9,(s.g[:,1]-8)/9); s.gt=a+7+(b-a-9)*np.clip(s.g[:,3]/3+.33*rng.uniform(0,1,n)**.8*(.6+.5*d),0,1); s.gq=rng.uniform(-6,6,(n,3)); s.gx=rng.normal(0,1.2,(n,2))
        s.oG=obj('arroz',np.zeros((n*len(V),3)),np.concatenate([F+i*len(V) for i in range(n)]),MA); repouso(s.oG,n,rng)
    # recheio: barras; secao final dentro do rolo (y,z) e secao inicial sobre o arroz
    def recheio(s):
        s.B=[]; S0=5.2
        def barra(nome,m,w,h,fim,ini,ang0,ang1,jx,q=.35,t0=0,peixe=0):
            nx,na=46,28; a=np.arange(na)*2*math.pi/na; e=lambda v:np.sign(v)*np.abs(v)**q; sec=np.c_[e(np.cos(a))*w/2,e(np.sin(a))*h/2]
            x=np.linspace(-LX/2+jx[0],LX/2+jx[1],nx); vs=[]
            for i,xx in enumerate(x):
                k=1 if 0<i<nx-1 else .86; 
                if peixe:
                    d=min(xx-x[0],x[-1]-xx); pt=min(1,.92+.08*math.sin(min(1,d/.55)*math.pi/2)) if 0<i<nx-1 else .86; z=sec[:,1]/h
                    lar=1+.09*math.sin(xx*.62+peixe*2)+.045*math.sin(xx*1.7+peixe*5); alt=1+.10*math.sin(xx*.48+peixe*3.1)+.04*math.sin(xx*1.9+peixe)
                    lado=sec[:,0]*lar*(1-.13*z)+.10*z*w+.05*np.sin(xx*1.3+z*4+peixe); topo=sec[:,1]*alt*(1+.07*sec[:,0]/w*math.sin(xx*.7+peixe))+.03*np.sin(xx*2.3+sec[:,0]*3)
                    vs.append(np.c_[xx+.55*z*(1 if peixe==1 else -1)*max(0,1-d/3.2)+.12*np.sin(sec[:,0]*2.2+peixe),lado*pt,topo*pt])
                else: vs.append(np.c_[np.full(na,xx),sec*k*np.array([1+.05*math.sin(xx*1.1+w*9),1+.07*math.sin(xx*.8+w*5)])])
            vs=np.concatenate(vs); F=[tuple(f) for f in grade(na,nx)]+[tuple(range(na))[::-1],tuple(range(na*(nx-1),na*nx))]
            o=obj(nome,vs,F,m); grava(o,'rest',vs+np.array([w*3,h*7,fim[0]*5])); grava(o,'topo',sua(.05,.6,(np.tile(sec[:,1],nx))/(h/2)),'FLOAT'); s.B.append(dict(o=o,v=vs,fim=np.array(fim),ini=np.array(ini),a0=ang0,a1=ang1,sec=sec,m=m,t0=t0,onda=rng.uniform(0,6),nome=nome,w=w,h=h,q=q))
        barra('sal1',MS,1.55,1.5,(-.78,.42),(-1.75,.78),.12,.35,(.1,-.5),.52,t0=0,peixe=1); barra('sal2',MS2,1.6,1.35,(.72,-.55),(1.75,.72),-.1,.2,(-.4,.2),.52,t0=3,peixe=2)
        barra('creme',MC,.95,1.35,(.62,.75),(.0,.72),.05,-.5,(.3,-.2),.38,t0=8)
        for i,(p,r) in enumerate((((-.62,-.72),.26),((-.2,-1.0),.22),((-1.0,-1.05),.2),((-.4,-.32),.17),((-.08,-.55),.2))): barra('ceb%d'%i,MV,r*2,r*2,p,(-.62+.36*i,1.62+.12*(i%2)),0,0,(-.5+.35*(i%3),.7-.4*(i%2)),1,t0=14+i*1.3)
        s.S0=S0
    def bambu(s):
        MB=m_bambu(); n=int((M1-M0)/.43); na,nx=14,12; GV=[]; a=np.arange(na)*2*math.pi/na; V=[];Rr=[];Va=[];F=[]; s.bm=[]
        for i in range(n):
            m=M0+.43*i+.2; r=.19*rng.uniform(.9,1.06); x=np.linspace(-9.4+rng.uniform(-.25,.25),9.4+rng.uniform(-.25,.25),nx); b0=len(V)*0+i*na*nx
            for xx in x:
                for q in a: V.append((xx,math.cos(q)*r,math.sin(q)*r*.85)); Rr.append((xx+i*7.3,math.cos(q)*r+i*3.1,math.sin(q)*r)); s.bm.append(m); GV.append(((xx+i*5.77)/9.5,1-((i*13)%32+.5-.47*math.cos(q))/32,0)); Va.append(rng.uniform(0,1) if False else (i*.618)%1)
            F+=[tuple(b0+np.array(f)) for f in grade(na,nx)]+[tuple(b0+np.arange(na))[::-1],tuple(b0+na*(nx-1)+np.arange(na))]
        s.bV=np.array(V); s.bm=np.array(s.bm); s.oB=obj('bambu',V,F,MB); grava(s.oB,'rest',Rr); grava(s.oB,'guv',GV)
        # cordinhas: duas linhas trancadas em volta das varas
        nt,q=int((M1-M0)/.43*8),6; V=[];F=[]; s.cd=[]
        for x0 in (-7.9,-2.7,2.7,7.9):
            for sg in (1,-1):
                b0=len(s.cd)
                for j in range(nt+1):
                    m=M0+.1+(M1-M0-.3)*j/nt; f=(m-M0-.2)/.43*math.pi
                    for k in range(q): w=2*math.pi*k/q; s.cd.append((x0+.07*sg*math.sin(f)+.075*math.cos(w),m,sg*.215*math.cos(f)-.0+.07*math.sin(w)))
                F+=[tuple(b0+np.array(g)) for g in grade(q,nt+1)]
        s.cd=np.array(s.cd); s.oC=obj('corda',s.cd,F,m_corda())
    # as 8 pecas, feitas nas coordenadas do rolo inteiro (eixo x, centro na origem)
    def fatias(s):
        s.F=[]; e=LX/NS; na=120; a=np.arange(na)*2*math.pi/na; vs=[];rs=[]; xs=np.linspace(-LX/2,LX/2,70)
        for j,x in enumerate(xs):
            rr=R+.025*np.sin(a*5+x)+.03*np.sin(a*3+2*x)-(.09 if j in(0,69) else 0); vs.append(np.c_[np.full(na,x),np.sin(a)*rr,-np.cos(a)*rr]); rs.append(np.c_[np.full(na,x),LS-a*R,0*a])
        s.oT=obj('inteiro',np.concatenate(vs),grade(na,70),MN); grava(s.oT,'rest',np.concatenate(rs))
        def dentro(y,z,folga):
            r=np.zeros(len(y),bool)
            for b in s.B:
                d=np.c_[y-b['fim'][0],z-b['fim'][1]]; c,k=math.cos(-b['a1']),math.sin(-b['a1']); u=d[:,0]*c-d[:,1]*k; v=d[:,0]*k+d[:,1]*c
                p=2/b['q'] if b['q']<1 else 2; r|=(np.abs(u)/(b['w']/2+folga))**p+(np.abs(v)/(b['h']/2+folga))**p<1
            return r
        for i in range(NS):
            x0,x1=-LX/2+e*i,-LX/2+e*(i+1); os=[]
            na=120; a=np.arange(na)*2*math.pi/na; vs=[];rs=[]
            onda=lambda x:.025*np.sin(a*5+x)+.03*np.sin(a*3+2*x)
            linhas=[(x0+.05,R-.09)]+[(x,R) for x in np.linspace(x0,x1,9)]+[(x1-.05,R-.09)]
            for x,r in linhas:
                rr=r+onda(x); vs.append(np.c_[np.full(na,x),np.sin(a)*rr,-np.cos(a)*rr]); rs.append(np.c_[np.full(na,x),LS-a*R,0*a])
            vs=np.concatenate(vs); o=obj('anel',vs,grade(na,len(linhas)),MN); grava(o,'rest',np.concatenate(rs)); os.append(o)
            # miolo de arroz
            q=R-.1; perf=[(0,x0+.2),(q*.6,x0+.2),(q,x0+.22),(q,x1-.22),(q*.6,x1-.2),(0,x1-.2)]; vs=np.concatenate([np.c_[np.full(72,x),np.sin(np.arange(72)*math.pi/36)*r,np.cos(np.arange(72)*math.pi/36)*r] for r,x in perf]); os.append(obj('miolo',vs,grade(72,6),MA2))
            for lado,x in ((-1,x0),(1,x1)):
                kk=(i*2+(lado>0))%4; nr,nt=80,230; ra=np.linspace(.004,1,nr); ta=np.arange(nt)*2*math.pi/nt; RA,TA=np.meshgrid(ra,ta,indexing='ij'); u,w=(RA*np.cos(TA)).ravel(),(RA*np.sin(TA)).ravel()
                from scipy.ndimage import map_coordinates
                h=map_coordinates(CORTE[kk],[(1-w*.995)*599.5,(1+u*.995)*599.5],order=1); rr=RA.ravel(); q=sua(1,.93,rr); xo=x+lado*(.012+.105*(h+.35)*q-.03*sua(.96,1,rr))
                y,z=-u*(R-.015),w*(R-.015); g=obj('face',np.c_[xo,y,z],[f if lado<0 else f[::-1] for f in grade(nt,nr)],MF[kk]); grava(g,'guv',np.c_[.5+u*.4975,.5+w*.4975,0*u]); g['interno']=int((lado<0 and i>0) or (lado>0 and i<NS-1)); os.append(g)
            pv=bpy.data.objects.new('fatia%d'%i,None); bpy.context.scene.collection.objects.link(pv)
            for o in os: o.parent=pv
            s.F.append((pv,os,(x0+x1)/2))
    def prato(s):
        k=No('laca','#0d0b0b',.2,0,.1,.5); PR=11.6
        L=np.array([(0,.25),(PR*.78,.25),(PR*.86,.32),(PR*.94,.75),(PR*.985,1.1),(PR,1.14),(PR*1.005,1.05),(PR*.95,.55),(PR*.85,.0),(PR*.6,-.1),(0,-.1)])
        for _ in range(3): Q=[L[0]]; [Q.extend([.75*a+.25*b,.25*a+.75*b]) for a,b in zip(L,L[1:])]; Q.append(L[-1]); L=np.array(Q)
        a=P.torno('prato',L,k.m,160)
        os=[a]; az,el=math.radians(-20),math.radians(20); T3=np.array([math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)]); Rr=np.array([math.cos(az),math.sin(az),0]); Up=np.cross(T3,Rr)
        for nome,loc,larg,alt,fundo,amp,mt in (('wasabi',(-7.2,-1.6,.25),3.3,.62,1.35,.17,m_foto('wasabi','p_wasabi.png',.55,.3,.2,.12,.74,.86,.8,(.8,1,.3))),('gengibre',(-3.1,-5.6,.25),3.9,.60,1.3,.30,m_foto('gengibre','p_gengibre.png',.24,.5,.3,.7,1.0,1.0,.6,(1,.5,.4)))):
            d=np.load(os_.path.join(os_.path.dirname(os_.path.abspath(__file__)),'tex','david',f'p_{nome}.npz')); n=230; from scipy.ndimage import map_coordinates
            iy,ix=np.mgrid[70:1184:n*1j,70:1184:n*1j]; g=lambda k:map_coordinates(d[k].astype('f4'),[iy,ix],order=1).ravel(); M,cup,h=g('m')>.5,g('cup'),g('h'); px=(ix.ravel()-627)/1110*larg; py=-(iy.ravel()-627)/1110*larg*alt
            V=px[:,None]*Rr+py[:,None]*Up+(cup*fundo+h*amp)[:,None]*T3+np.array([0,0,larg*alt*.17]); ok=M&(V[:,2]>-.12)
            F=[(b+c+n,b+c+n+1,b+c+1,b+c) for b in range(0,n*(n-1),n) for c in range(n-1) if ok[b+c] and ok[b+c+1] and ok[b+c+n] and ok[b+c+n+1]]
            o=obj(nome,V,F,mt); grava(o,'guv',np.c_[(ix.ravel()+.5)/1254,1-(iy.ravel()+.5)/1254,0*px]); o.location=loc; os.append(o)
        s.P=os; s.P0=[o.location.x for o in os]
    def soltos(s):
        n=90; V,F=P.grao(); s.sV=varia(n,rng)*1.16; s.sp=np.c_[rng.uniform(-6.5,6.5,n),rng.normal(0,1.6,(n,2))]; s.sv=rng.normal(0,1,(n,3))*np.array([5,5,5]); s.sr=rng.uniform(-5,5,(n,3)); s.st=rng.uniform(0,12,n)
        s.oS=obj('soltos',np.zeros((n*len(V),3)),np.concatenate([F+i*len(V) for i in range(n)]),MA); repouso(s.oS,n,rng)

    # ---------- estado no quadro f ----------
    def quadro(s,f):
        a,b=T['rola']; tr=np.clip((f-a)/(b-a),0,1); c=LS*(tr*tr*(3-2*tr)*.6+tr*.4) if f>a else 0.; depois=f>=T['troca']; air=f>=172
        ver=lambda o,v:(setattr(o,'hide_render',not v),setattr(o,'hide_viewport',not v))
        for o in [s.oN,s.oG]+[b['o'] for b in s.B]: ver(o,not depois)
        ver(s.oB,not air); ver(s.oC,not air); [ver(o,f>=160) for o in s.P]; dz=62*float(1-sua(158,184,f)); [setattr(o.location,'x',o0+dz) for o,o0 in zip(s.P,s.P0)]; fo=-46*float(np.clip((f-153)/18,0,1))**2; s.oB.location.x=s.oC.location.x=fo; ver(s.oS,T['corta'][0]<=f<T['corta'][1]+26)
        if not depois:
            y,z,th=folha(s.nS,s.nW*.6,c); 
            a,b=T['alga']; u=np.clip((f-a)/(b-a),0,1); q=1-u
            if q>0: # cai como folha, balancando
                pt=np.stack([s.nX,y,z],1); ce=np.array([0,Y0-LS/2,0]); w=sua(0,.25,q)
                M=(Matrix.Rotation(.75*math.sin(q*5.2)*w,3,'X')@Matrix.Rotation(.55*math.sin(q*4+.6)*w,3,'Y')@Matrix.Rotation(.5*q,3,'Z')); pt=pt-ce; pt[:,2]+=w*(1.9*np.cos(pt[:,1]*.34+q*8)+.8*np.sin(pt[:,0]*.42-q*9)+.35*np.sin(pt[:,0]*.9+pt[:,1]*.5+q*12))
                pt=pt@np.array(M).T+ce+np.array([1.5*math.sin(q*4)*q,2*q,24*q**1.35]); pt[:,2]+=max(0,.02-pt[:,2].min()); move(s.oN,pt)
            else: # assenta: as pontas batem e param
                k=f-b; e=.95*math.exp(-k*.3)*abs(math.sin(k*.75)); move(s.oN,np.stack([s.nX,y,z+e*((s.nX/7)**2*.6+((s.nS-LS/2)/8.5)**2*.6)*(.8+.4*np.sin(s.nX*.8+s.nS*.5))],1))
            # graos
            g=s.g; y,z,th=folha(g[:,1],g[:,2]*(1 if c==0 else 1),c); n=len(g); ca,sa=np.cos(s.gA),np.sin(s.gA)
            ct,st=np.cos(-th),np.sin(-th); ex=np.tile([1.,0,0],(n,1)); es=np.c_[0*ct,-ct*1.,st*1.]; en=np.c_[0*ct,st,ct]  # base local girada
            es=np.c_[np.zeros(n),-np.cos(th),-np.sin(th)*-1*-1]; en=np.c_[np.zeros(n),-np.sin(th),np.cos(th)]
            t=ex*ca[:,None]+es*sa[:,None]; t=t+en*s.gT[:,None]; t/=np.linalg.norm(t,axis=1)[:,None]; bb=np.cross(en,t); bb/=np.linalg.norm(bb,axis=1)[:,None]; cc=np.cross(t,bb)
            pos=np.c_[g[:,0],y,z]; q=np.clip((s.gt-f)/9,0,None); cai=q>0
            Rm=np.stack([bb,cc,t],2)
            if cai.any():
                k=q[cai]; pos[cai]+=np.c_[s.gx[cai]*k[:,None],22*k**1.0*np.minimum(1,.35+k*.65)]
                an=s.gq[cai]*np.minimum(k,1.5)[:,None]; Rm[cai]=rot(an)@Rm[cai]
            vis=(q<1.7)[:,None,None]
            v=np.einsum('nij,nkj->nki',Rm,s.gV)*s.gE[:,None,None]*vis+pos[:,None,:]; move(s.oG,v)
            # recheio
            for b in s.B:
                a0,b0=T['rech']; t=np.clip((f-(a0+b['t0']))/9.5,0,1); q=1-t; alt=20*q**1.5; giro=q*(.9 if b['nome'][0]!='c' else 1.6)
                m=float(sua(s.S0-2.6,s.S0+1.6,c)); yc,zc=Y0-c,R; fi=-(c-s.S0)/R*m if c>s.S0-2.6 else 0
                fi=max(0,(c-s.S0+2.6))/R*-1.*m*0+ -m*max(0,c-s.S0)/R
                cf,sf=math.cos(-fi),math.sin(-fi); p1=np.array([b['fim'][0]*cf-b['fim'][1]*sf+yc,b['fim'][0]*sf+b['fim'][1]*cf+zc]); p0=np.array([Y0-s.S0+b['ini'][0],.95+b['ini'][1]])
                pc=p0*(1-m)+p1*m; an=b['a0']*(1-m)+(b['a1']-fi)*m; ca,sa=math.cos(an),math.sin(an); v=b['v']; on=(1-m)*(.12*np.sin(v[:,0]*.55+b['onda']))
                A=dict(sal=1.15,cre=.7,ceb=2.3)[b['nome'][:3]]; tl=f-(a0+b['t0'])-9.5; fx=A*min(1,(1-q)*3+.35) if tl<=0 else A*math.exp(-tl*.42)*abs(math.cos(tl*.95)); fx*=1-m; dob=fx*((v[:,0]/7)**2-.12*(tl<=0))+q*A*.28*np.sin(v[:,0]*.75+f*.55+b['onda']); yy=v[:,1]*ca-v[:,2]*sa; zz=v[:,1]*sa+v[:,2]*ca; pt=np.c_[v[:,0],yy+on+.08*(1-m)*np.sin(v[:,0]*.8),zz-abs(on)*.4+dob]
                if q>0:
                    M=np.array(Matrix.Rotation(giro*(1 if b['onda']>3 else -1),3,'Y')@Matrix.Rotation(giro*.5*math.cos(b['onda']),3,'Z')); pt=pt@M.T
                pt+=np.array([2.5*q*math.sin(b['onda']*2),pc[0],pc[1]+alt]); move(b['o'],pt); ver(b['o'],t>0)
        # esteira
        if not air:
            a,b=T['abre']; u=float(sua(a,b,f)); v=s.bV; y,z,th=esteira(s.bm,-.35,c,u); y2=y-(v[:,1]*np.cos(th)+v[:,2]*np.sin(th)); z2=z-v[:,1]*np.sin(th)*1+v[:,2]*np.cos(th)
            move(s.oB,np.c_[v[:,0],y2,z2]); d=s.cd; y,z,th=esteira(d[:,1],-.35+d[:,2],c,u); move(s.oC,np.c_[d[:,0],y,z])
        # pecas
        for i,(pv,os,xc) in enumerate(s.F):
            for o in os: ver(o,depois and not (f<T['corta'][0] and (o.get('interno') or o.name.startswith('anel'))))
            if depois: pv.matrix_world=s.peca(i,xc,f)
        ver(s.oT,depois and f<T['corta'][0]); s.oT.matrix_world=s.base(f)
        if T['corta'][0]<=f:
            t=np.clip((f-T['corta'][0]-s.st*.5)/24,0,None); M=np.array(s.base(f)); p=(s.sp@M[:3,:3].T+M[:3,3])+s.sv*(t**.6)[:,None]*1.6; p[:,2]-=26*t**2; k=(t>0)*(t<2)
            move(s.oS,np.einsum('nij,nkj->nki',rot(s.sr*t[:,None]),s.sV)*k[:,None,None]+p[:,None,:])
    def base(s,f):
        """rolo inteiro: da esteira para o ar"""
        u=float(sua(*T['sobe'],f)); q0=Quaternion((1,0,0),0); d=Vector((.60,.62,.50)).normalized(); q1=Vector((1,0,0)).rotation_difference(d)@Quaternion((1,0,0),-.9)
        p=Vector((0,Y0-LS,R)).lerp(Vector((0,-1,17)),u); p.z+=1.2*math.sin(u*math.pi); q=q0.slerp(q1,u)
        q=q@Quaternion((1,0,0),-.004*max(0,f-T['sobe'][1])); return Matrix.Translation(p)@q.to_matrix().to_4x4()
    def peca(s,i,xc,f):
        B=s.base(f); a,b=T['corta']; k=NS-1-i; t=float(sua(a+i*.9,a+i*.9+9,f)); g=(i-3.5)*1.05*t
        gi=Matrix.Rotation(.16*t*math.sin(i*2.1),4,'Y')@Matrix.Rotation(.14*t*math.cos(i*1.7),4,'Z')
        M0=B@Matrix.Translation((xc+g,.45*t*math.sin(i*.9+f*.10),.75*t*math.sin(i*.72+f*.13)))@gi
        # lugar no prato
        if i==0: # a da frente, virada para quem olha
            d=Vector((.12,.82,-.55)).normalized(); fim=Vector((2.9,-6.1,2.35))
        else: d=Vector((.80,.56,-.05-.0*i)).normalized(); fim=Vector((-5.4+(i-1)*1.95,1.2+(i-1)*.72-.0,R+.22))
        q1=Vector((1,0,0)).rotation_difference(d)@Quaternion((1,0,0),i*.8); a,b=T['voa']; ordem=(NS-1-i)*2.6; t0=a+ordem; t=np.clip((f-t0)/15,0,1)
        if t<=0: 
            fl=max(0,f-T['corta'][1])*.03; return Matrix.Translation((0,0,.25*math.sin(fl*3+i)*min(1,fl*3)))@M0@Matrix.Translation((-xc,0,0))
        p0,q0,_=M0.decompose(); p0=p0+Vector((0,0,.25*math.sin((f-T['corta'][1])*.09+i)*min(1,(f-T['corta'][1])*.09))) if f>T['corta'][1] else p0
        e=t*t*(3-2*t); z=1-(1-t)**1 ; p=p0.lerp(fim,e); p.z=p0.z+(fim.z-p0.z)*(t**2.2)+2.0*math.sin(math.pi*t)*(1-t)
        q=q0.slerp(q1,float(sua(0,.85,t))); 
        w=f-(t0+15)
        am=0 if w<=0 else .13*math.exp(-w*.38)*math.cos(w*1.05)
        if w>0: p.z+=.45*abs(math.sin(w*.75))*math.exp(-w*.5)-R*am*.7
        return Matrix.Translation(p)@Matrix.Diagonal((1+am*.5,1+am*.5,1-am,1))@q.to_matrix().to_4x4()@Matrix.Translation((-xc,0,0))
def rot(a):
    an=np.linalg.norm(a,axis=1)+1e-9; k=a/an[:,None]; K=np.zeros((len(a),3,3)); K[:,0,1]=-k[:,2];K[:,0,2]=k[:,1];K[:,1,0]=k[:,2];K[:,1,2]=-k[:,0];K[:,2,0]=-k[:,1];K[:,2,1]=k[:,0]
    return np.eye(3)+np.sin(an)[:,None,None]*K+(1-np.cos(an))[:,None,None]*(K@K)

# ---------- camera: quadro, alvo x y z, azimute, elevacao, largura visivel (cel, pc = altura) ----------
CAM=np.array([
 (0,    0,   0,   1.0, 30, 22, 20,  16),
 (20,   0,   0,   .8,  22, 28, 16,  13),
 (44,   .8, -1,   1.2,  8, 30, 14.5,  11),
 (64,   0,   .5,  1.0,-18, 24, 14.5,  10),
 (90,  -1,   1.5, 1.3,-24, 20, 14.5,  9.5),
 (112,  0,  -2,   1.8, -8, 24, 17,11.5),
 (136,  0,  -7,   2.2,  4, 24, 17,  11),
 (150,  0,  -5.5, 6.5,  4, 18, 17,  13),
 (168,  0,  -1,   16.4,-6,  8, 17,  15),
 (190, -.5,-1.5, 15.6,-12, 11, 18,  17),
 (214,  0,  -1,   4.0,-16, 20, 21,  17),
 (239, .35, -4.4, 2.2,-16, 17, 15,  9.2)],float)
ci=[Pchip(CAM[:,0],CAM[:,i]) for i in range(1,8)]
def camera(o,f,fmt):
    x,y,z,az,el,lc,lp=[float(c(f)) for c in ci]; d=o.data; dist=30; az,el=math.radians(az),math.radians(el)
    d.sensor_fit='HORIZONTAL' if fmt=='cel' else 'VERTICAL'; d.sensor_width=36; d.sensor_height=36; d.lens=36*dist/(lc if fmt=="cel" else lp*1.13)
    d.shift_x=0 if fmt=="cel" else -.145*16/9; d.shift_y=-.2 if fmt=='cel' else 0
    d.dof.use_dof=True; d.dof.focus_distance=dist-2; d.dof.aperture_fstop=d.lens*1e-3/(2*.17)
    A=Vector((x,y,z)); o.location=A+dist*Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el))); o.rotation_euler=(A-o.location).to_track_quat('-Z','Y').to_euler()

def monta(fmt,am,esc):
    global MN,MA,MA2,MS,MS2,MC,MV,MF,CORTE
    CORTE=[np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex','david',f'p_corte{i}.npy')) for i in range(4)]
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; r=s.render; r.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=am; c.use_adaptive_sampling=True; c.adaptive_threshold=.06; c.use_denoising=True; c.use_light_tree=False
    c.denoising_quality='HIGH'; c.denoising_prefilter='ACCURATE'; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=1; c.caustics_reflective=False; c.caustics_refractive=False; r.use_persistent_data=True
    r.resolution_x,r.resolution_y=(1080,2220) if fmt=='cel' else (2240,1260); r.resolution_percentage=esc; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGB'; r.image_settings.compression=15
    s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'
    W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; b=W.node_tree.nodes['Background']; b.inputs[0].default_value=(1,.93,.9,1); b.inputs[1].default_value=.09
    MN,MA,MS,MC,MV=m_nori(),m_arroz(),m_salmao(),m_creme(),m_verde(); MS2=m_salmao(4.6,(.61,.17,.05)); MF=[m_foto('corte%d'%i,'p_corte%d.png'%i,.34,.3,.14,.4,1.07,.98,.6) for i in range(4)]; MA2=No('miolo','#efe7d8',.6,.2,.2,0).m
    # mesa e parede, com a curva entre elas
    pf=[(-90,-.58),(26,-.58)]+[(26+14*math.sin(a),-.58+14*(1-math.cos(a))) for a in np.linspace(.15,math.pi/2,10)]+[(40,90)]; vs=[(x,y,z) for y,z in pf for x in (-120,120)]
    obj('mesa',vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pf)-1)],m_verm()); bpy.data.objects['mesa'].visible_shadow=False
    d=bpy.data.lights.new('sol','SUN'); d.energy=4.6; d.angle=math.radians(2.2); d.color=(1,.92,.80); o=bpy.data.objects.new('sol',d); s.collection.objects.link(o); L=Vector((-.8,.34,.85)); o.rotation_euler=(-L).to_track_quat('-Z','Y').to_euler()
    P.luz('frente',(16,-34,18),14,3300,(1,.98,.96)); P.luz('brilho',(-6,50,34),1,9000,(1,.98,.95)); d=bpy.data.lights['brilho']; d.shape='RECTANGLE'; d.size=46; d.size_y=12; P.luz('rosto',(-20,-26,10),8,2900,(1,.95,.9)); P.luz('borda',(26,22,16),(6,26),5200,(1,.90,.80)); P.luz('topo',(-6,4,38),(26,10),3300,(1,.97,.93))
    k=bpy.data.materials.new('p'); q=obj('janela',[(-110,46,40),(60,85,40),(60,220,40),(-110,220,40)],[(0,1,2,3)],k); q.visible_camera=q.visible_diffuse=q.visible_glossy=q.visible_transmission=False
    cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); s.collection.objects.link(co); s.camera=co
    return s,co
if __name__=='__main__':
    fmt,pasta,am,esc=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); q=[float(x) for x in sys.argv[5:]]
    s,co=monta(fmt,am,esc); C=Cena()
    for m in bpy.data.materials:   # espalhamento mais rapido, metade do tempo
        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes: m.node_tree.nodes['Principled BSDF'].subsurface_method='BURLEY'
    os.makedirs(pasta,exist_ok=True); import time
    for f in q:
        nome=f'{pasta}/{fmt}-{int(f):03d}.png'
        if os.path.exists(nome) and '--refaz' not in sys.argv and pasta[0]=='f': continue
        t=time.time(); C.quadro(f); camera(co,f,fmt); s.render.filepath=nome; bpy.ops.render.render(write_still=True); print('Q',f,round(time.time()-t,1),flush=True)
