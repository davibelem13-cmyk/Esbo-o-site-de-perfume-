"""Sushis modelados por código no Blender (pip install bpy numpy). Unidade: 1 = 1 cm."""
import bpy, math, random
import numpy as np
from mathutils import Vector, noise

def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)

# ---------- cena ----------
def cena(w,h,amostras=40):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; r=s.render; r.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=amostras
    s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.05; s.cycles.use_denoising=True; s.cycles.max_bounces=6
    r.resolution_x=w; r.resolution_y=h; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Khronos PBR Neutral'
    W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; b=W.node_tree.nodes['Background']
    b.inputs[0].default_value=(.95,.98,1,1); b.inputs[1].default_value=.55
    luz('chave',(-16,12,26),9,6200,(1,.97,.92)); luz('frente',(10,-24,20),16,2300,(1,.98,.96)); luz('contra',(16,20,14),(4,18),4200,(1,1,1))
    return s
def luz(n,p,tam,w,cor):
    d=bpy.data.lights.new(n,'AREA'); d.energy=w; d.color=cor
    if isinstance(tam,tuple): d.shape='RECTANGLE'; d.size,d.size_y=tam
    else: d.size=tam
    o=bpy.data.objects.new(n,d); bpy.context.scene.collection.objects.link(o); o.location=p
    o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
def camera(largura,alvo=(0,0,.8),elev=50,dist=90):
    d=bpy.data.cameras.new('c'); d.sensor_width=36; d.lens=36*dist/largura
    o=bpy.data.objects.new('c',d); bpy.context.scene.collection.objects.link(o); e=math.radians(elev)
    o.location=Vector(alvo)+Vector((0,-dist*math.cos(e),dist*math.sin(e))); o.rotation_euler=(Vector(alvo)-o.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.camera=o

# ---------- materiais ----------
class No:
    """atalho para montar materiais: cor, brilho e relevo em coordenadas do objeto"""
    def __init__(s,nome,cor,rug=.45,sss=0,raio=.3,verniz=0,metal=0):
        m=s.m=bpy.data.materials.new(nome); m.use_nodes=True; s.t=m.node_tree; s.p=s.t.nodes['Principled BSDF']; I=s.p.inputs
        I['Base Color'].default_value=lin(cor); I['Roughness'].default_value=rug; I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(1,.55,.4)
        I['Subsurface Scale'].default_value=raio; I['Coat Weight'].default_value=verniz; I['Coat Roughness'].default_value=.08; I['Metallic'].default_value=metal
        s.cor=None; s.base=lin(cor); s.nrm=None; s.co=s.n('ShaderNodeTexCoord').outputs['Object']
    def n(s,tipo,**k):
        x=s.t.nodes.new(tipo)
        for a,b in k.items(): setattr(x,a,b)
        return x
    def liga(s,a,b): s.t.links.new(a,b)
    def mapa(s,esc=(1,1,1),rot=(0,0,0)):
        x=s.n('ShaderNodeMapping'); x.inputs['Scale'].default_value=esc; x.inputs['Rotation'].default_value=rot; s.liga(s.co,x.inputs[0]); return x.outputs[0]
    def ruido(s,esc,det=4,vet=None,rug=.55):
        x=s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=esc; x.inputs['Detail'].default_value=det; x.inputs['Roughness'].default_value=rug; s.liga(vet or s.co,x.inputs['Vector']); return x.outputs[0]
    def faixa(s,f,a,b,c=0,d=1):
        x=s.n('ShaderNodeMapRange'); x.interpolation_type='SMOOTHSTEP'
        for i,v in enumerate((a,b,c,d)): x.inputs[i+1].default_value=v
        s.liga(f,x.inputs[0]); return x.outputs[0]
    def pinta(s,f,cor):
        x=s.n('ShaderNodeMix',data_type='RGBA'); x.inputs[6].default_value=s.base; x.inputs[7].default_value=lin(cor)
        if s.cor: s.liga(s.cor,x.inputs[6])
        s.liga(f,x.inputs[0]); s.cor=x.outputs[2]; s.liga(s.cor,s.p.inputs['Base Color']); return s
    def onda(s,esc,dist,rot=(0,0,0),dir='X',det=2,desc=1.2):
        x=s.n('ShaderNodeTexWave',wave_type='BANDS',bands_direction=dir); x.inputs['Scale'].default_value=esc; x.inputs['Distortion'].default_value=dist; x.inputs['Detail'].default_value=det; x.inputs['Detail Scale'].default_value=desc
        s.liga(s.mapa(rot=rot),x.inputs['Vector']); return x.outputs[1]
    def relevo(s,f,forca,d=.08):
        x=s.n('ShaderNodeBump'); x.inputs['Strength'].default_value=forca; x.inputs['Distance'].default_value=d; s.liga(f,x.inputs['Height'])
        if s.nrm: s.liga(s.nrm,x.inputs['Normal'])
        s.nrm=x.outputs[0]; s.liga(s.nrm,s.p.inputs['Normal']); s.liga(s.nrm,s.p.inputs['Coat Normal']); return s
def m_arroz():  return No('arroz','#fbf8f0',.38,.55,.18,.12).m
def m_salmao(ang=.75,esc=.62):
    k=No('salmao','#ff7038',.3,.45,.35,.45); w=k.onda(esc,2.2,(0,0,ang)); k.pinta(k.faixa(w,.80,.97),'#ffd2b4'); k.pinta(k.faixa(k.ruido(.7,3),.45,.75,0,.5),'#f2541f'); return k.relevo(w,.18).m
def m_atum():
    k=No('atum','#a81c2c',.3,.4,.3,.45); w=k.onda(.5,3,(0,0,.7)); k.pinta(k.faixa(w,.85,1,0,.45),'#d9626a'); k.pinta(k.faixa(k.ruido(.9,3),.4,.8,0,.6),'#7f1020'); return k.relevo(w,.15).m
def m_nori():
    k=No('nori','#10241c',.42,0,.1,.12); k.pinta(k.faixa(k.ruido(2.2,6),.45,.7),'#22402c'); return k.relevo(k.ruido(5,6),.5,.06).m
def m_simples(cor,rug=.4,sss=.3,verniz=.2,gr=.15,esc=5,var=None):
    k=No('s'+cor,cor,rug,sss,.25,verniz)
    if var: k.pinta(k.faixa(k.ruido(1.3,5),.4,.7),var)
    return k.relevo(k.ruido(esc,5),gr).m

# ---------- malhas ----------
def obj(nome,vs,fs,m,liso=True):
    me=bpy.data.meshes.new(nome); me.from_pydata([tuple(map(float,v)) for v in vs],[],[tuple(map(int,f)) for f in fs]); me.update()
    for x in (m if isinstance(m,list) else [m]): me.materials.append(x)
    if liso: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(nome,me); bpy.context.scene.collection.objects.link(o); return o
def grade(nu,nv,fecha=True): return [(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv-1) for i in range(nu if fecha else nu-1)]
def torno(nome,perfil,m,seg=128,forma=None):
    a=np.arange(seg)*2*math.pi/seg; vs=[]
    for r,z in perfil:
        k=forma(a,z) if forma else 1; vs+=list(np.c_[r*k*np.cos(a),r*k*np.sin(a),np.full(seg,z)])
    return obj(nome,vs,grade(seg,len(perfil)),m)
def bloco(nome,dim,m,q=.18,ruido=0,sem=0,n=26):
    """bloco de cantos arredondados (superelipsoide)"""
    u=np.linspace(-math.pi/2,math.pi/2,n); v=np.arange(n*2)*math.pi/n; sg=lambda x,e: np.sign(x)*np.abs(x)**e; vs=[]
    for a in u:
        for b in v:
            p=np.array([sg(math.cos(a),q)*sg(math.cos(b),q),sg(math.cos(a),q)*sg(math.sin(b),q),sg(math.sin(a),q)])*np.array(dim)/2
            if ruido: p=p*(1+ruido*noise.noise(Vector(p*1.1)+Vector((sem*5.3,sem,0))))
            vs.append(p)
    return obj(nome,vs,grade(n*2,n),m)
_g=None
varia=None
def grao():
    global _g
    if _g is None:
        nu,nv=10,9; V=[]
        for j in range(nv):
            u=j/(nv-1); r=.5*math.sin(math.pi*max(.02,min(.98,u)))**.7
            for i in range(nu): a=2*math.pi*i/nu; V.append((r*math.cos(a)*.27*1.15,r*math.sin(a)*.27,(u-.5)*.66+0*a))
        _g=(np.array(V),np.array(grade(nu,nv)))
    return _g
def graos(nome,pn,m,sem=1,k=1.0,fundo=.02):
    """grãos de arroz deitados sobre os pontos [(posição, normal)]"""
    r=np.random.default_rng(sem); V,F=grao(); VV=varia(len(pn),r) if varia else [V]*len(pn); Vs=[];Fs=[]
    for i,(p,n) in enumerate(pn):
        n=np.array(n,float); n/=np.linalg.norm(n); t=np.cross(n,r.normal(size=3)); t/=np.linalg.norm(t); t=t+n*r.normal(0,.16); t/=np.linalg.norm(t); b=np.cross(n,t); b/=np.linalg.norm(b); c=np.cross(t,b)
        R=np.stack([b,c,t],1); Vs.append((VV[i]*k*r.uniform(.88,1.1))@R.T+np.array(p)-n*(fundo-r.uniform(-.03,.05))); Fs.append(F+i*len(V))
    return obj(nome,np.concatenate(Vs),np.concatenate(Fs),m)
def espalha(cand,dist,n):
    """escolhe pontos sem amontoar"""
    P=np.zeros((0,3)); out=[]
    for p,q in cand:
        if len(P) and np.min(np.sum((P-p)**2,1))<dist*dist: continue
        P=np.vstack([P,p]); out.append((p,q))
        if len(out)>=n: break
    return out
def junta(*os_):
    """um pivô para mover a peça inteira"""
    e=bpy.data.objects.new('pv',None); bpy.context.scene.collection.objects.link(e)
    for o in os_:
        if o.parent is None: o.parent=e
    return e
def poe(e,x,y,z=0,rz=0,rx=0,ry=0,k=1): e.location=(x,y,z); e.rotation_euler=(rx,ry,rz); e.scale=(k,k,k); return e

# ---------- prato ----------
PRATOS={'azul':('#f7f9fd','#1d3fa8'),'wasabi':('#a9c24a','#f4f7dc'),'gema':('#f7b52c','#fff3cf'),'laca':('#d3222f','#ffd9c9')}
def prato(cor,R=7.2):
    c,l=PRATOS[cor]; k=No('prato',c,.16,0,.1,.6); g=k.n('ShaderNodeSeparateXYZ'); k.liga(k.co,g.inputs[0])
    q=k.n('ShaderNodeVectorMath',operation='LENGTH'); f=k.n('ShaderNodeCombineXYZ'); k.liga(g.outputs[0],f.inputs[0]); k.liga(g.outputs[1],f.inputs[1]); k.liga(f.outputs[0],q.inputs[0]); r=q.outputs['Value']
    def anel(a,b):
        x=k.n('ShaderNodeMath',operation='COMPARE'); x.inputs[1].default_value=(a+b)/2; x.inputs[2].default_value=(b-a)/2; k.liga(r,x.inputs[0]); k.pinta(x.outputs[0],l)
    anel(R*.945,R*.99); anel(R*.89,R*.905)
    if cor=='azul':   # ondas azuis na borda, como louça pintada à mão
        a=k.n('ShaderNodeMath',operation='ARCTAN2'); k.liga(g.outputs[1],a.inputs[0]); k.liga(g.outputs[0],a.inputs[1])
        s=k.n('ShaderNodeMath',operation='MULTIPLY'); s.inputs[1].default_value=22; k.liga(a.outputs[0],s.inputs[0]); s2=k.n('ShaderNodeMath',operation='SINE'); k.liga(s.outputs[0],s2.inputs[0])
        z=k.n('ShaderNodeMath',operation='MULTIPLY_ADD'); z.inputs[1].default_value=.17; z.inputs[2].default_value=R*.825; k.liga(s2.outputs[0],z.inputs[0])
        d=k.n('ShaderNodeMath',operation='SUBTRACT'); k.liga(r,d.inputs[0]); k.liga(z.outputs[0],d.inputs[1]); b=k.n('ShaderNodeMath',operation='ABSOLUTE'); k.liga(d.outputs[0],b.inputs[0]); t=k.n('ShaderNodeMath',operation='LESS_THAN'); t.inputs[1].default_value=.085; k.liga(b.outputs[0],t.inputs[0]); k.pinta(t.outputs[0],l)
    P=[(0,-.05),(R*.5,-.05),(R*.7,0),(R*.8,.14),(R*.92,.5),(R*.985,.74),(R,.8),(R*1.008,.76),(R*.99,.62),(R*.85,.1),(R*.6,-.35),(R*.58,-.8),(R*.54,-.82),(R*.53,-.4),(0,-.4)]
    # suaviza o perfil
    P=np.array(P)
    for _ in range(3): Q=[P[0]]; [Q.extend([.75*a+.25*b,.25*a+.75*b]) for a,b in zip(P,P[1:])]; Q.append(P[-1]); P=np.array(Q)
    return torno('prato',P,k.m,160)

# ---------- peças ----------
def bolinho(m,L=5.0,W=2.3,H=1.7,sem=1):
    """arroz do nigiri"""
    r=np.random.default_rng(sem); f=lambda d: d/np.power(np.sum(np.abs(d/np.array([L/2,W/2,H/2]))**2.7,1),1/2.7)[:,None]
    d=r.normal(size=(1500,3))*np.array([L,W,H]); p=f(d); n=np.sign(p)*np.abs(p/np.array([L/2,W/2,H/2]))**1.7/np.array([L/2,W/2,H/2])
    corpo=bloco('corpo',(L*.95,W*.95,H*.95),m,.62); g=graos('g',espalha(list(zip(p,n)),.2,620),m,sem,.84); return [corpo,g]
def manta(nome,L,W,esp,m,cai=.75,H=.9,sem=1,cauda=0,onda=0,topo=None):
    """fatia deitada sobre o arroz, caindo nas pontas"""
    nu,nv=44,70; r=random.Random(sem); vs=[]; f=lambda x,y: H-cai*(abs(x)/(L/2))**2.6-.42*(abs(y)/(W/2))**2.4+.05*noise.noise(Vector((x*.8,y*.8,sem*3)))+onda*math.cos(x*4.6)
    def meia(x): u=abs(x)/(L/2); return W/2*(1-u**5.5)**.42*(1+.05*math.sin(x*1.4+sem))*(1-(cauda*max(0,x/(L/2)) if cauda else 0))
    for j in range(nv):
        x=-L/2+L*j/(nv-1); w=max(.02,meia(x))
        for i in range(nu):
            a=2*math.pi*i/nu; c,s=math.cos(a),math.sin(a); y=w*math.copysign(abs(c)**.55,c); e=esp/2*min(1,(1-(abs(x)/(L/2))**12)**.5+.05); vs.append((x+.16*y,y,f(x,y)+esp/2+e*math.copysign(abs(s)**.7,s)))
    return obj(nome,vs,[f[::-1] for f in grade(nu,nv)],m)
def nigiri(tipo,sem=1):
    A=m_arroz(); p=bolinho(A,sem=sem)
    if tipo=='salmao': p.append(manta('s',6.3,2.75,.5,m_salmao(),sem=sem))
    if tipo=='atum': p.append(manta('s',6.2,2.7,.5,m_atum(),sem=sem))
    if tipo=='flambado':
        k=No('flamb','#ff8a50',.32,.35,.3,.6); w=k.onda(.62,2.2,(0,0,.75)); k.pinta(k.faixa(w,.78,.96),'#ffdcbf'); k.pinta(k.faixa(k.ruido(1.1,5),.47,.62,0,.92),'#7a3413'); k.pinta(k.faixa(k.ruido(2.6,6),.58,.68,0,.9),'#2c1008')
        p.append(manta('s',6.3,2.75,.5,k.relevo(w,.2).m,sem=sem)); p+=riscos([(-2.3,-.5),(-1.4,.6),(-.5,-.6),(.4,.6),(1.3,-.6),(2.2,.5)],lambda x,y:1.5-.75*(abs(x)/3.15)**2.6-.42*(abs(y)/1.35)**2.4,m_tare(),.13)
    if tipo=='camarao':
        k=No('cam','#fff0e4',.34,.4,.3,.35); w=k.onda(.42,1.2,(0,0,.12),det=1); k.pinta(k.faixa(w,.5,.9,0,.95),'#ff7d4d'); p.append(manta('s',5.9,2.7,.45,k.relevo(w,.5,.12).m,sem=sem,cauda=.45,onda=.03))
        c=m_simples('#e8431f',.25,.3,.6)
        for s in (-1,1): q=bloco('cauda',(1.7,.75,.2),c,.7); q.location=(3.35,.38*s+.2,.42); q.rotation_euler=(0,.35,.42*s); p.append(q)
    if tipo=='tamago':
        k=No('tam','#ffd23f',.42,.4,.3,.15); w=k.onda(1.1,1.5,(0,0,0),'Z'); k.pinta(k.faixa(w,.7,1,0,.6),'#f2ae22'); k.relevo(k.ruido(3,6),.35); t=bloco('tam',(5.8,2.6,1.15),k.m,.24,.03,sem); t.location=(0,0,1.28); p.append(t)
        f=torno('faixa',[(1,-.42),(1,.42)],m_nori(),96,lambda a,z:1/np.power(np.abs(np.cos(a)/1.36)**5+np.abs(np.sin(a)/1.4)**5,.2)); f.rotation_euler=(0,math.pi/2,0); f.location=(0,0,.55); p.append(f)
    return junta(*p)
def m_tare(): return No('tare','#2a0f06',.12,.1,.1,.9).m
def riscos(pts,alt,m,r=.1):
    """fio de molho em zigue-zague acompanhando a altura"""
    P=[np.array(p,float) for p in pts]; C=[]
    for i in range(len(P)-1):
        p0,p1,p2,p3=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for t in np.linspace(0,1,14,endpoint=False): C.append(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    vs=[]; ns=10
    for i,c in enumerate(C):
        d=C[min(i+1,len(C)-1)]-C[max(0,i-1)]; d/=np.linalg.norm(d)+1e-9; n=np.array([-d[1],d[0]]); k=r*(1+.3*math.sin(i*.45))*(1 if 1<i<len(C)-2 else .5)
        for q in range(ns): a=2*math.pi*q/ns; x,y=c+n*math.cos(a)*k; vs.append((x,y,alt(x,y)+math.sin(a)*k*.7))
    return [obj('fio',vs,grade(ns,len(C)),m)]
def anel(r1,r2,z,m,H=None,forma=None):
    """anel de alga: um tubo de parede fina"""
    H=H or .0; return torno('anel',[(r1,z-1),(r1,z),((r1+r2)/2,z+.03),(r2,z),(r2,z-1)],m,96,forma)
def rolo(rec,R=2.05,H=2.5,fora='arroz',sem=1,topo=None):
    """rolinho em pé com o corte para cima. rec: recheios [(forma,x,y,ângulo)]"""
    r=np.random.default_rng(sem); A=m_arroz(); N=m_nori(); p=[]; tor=lambda a,z:1+.025*np.sin(2*a+sem)+.015*np.sin(3*a+sem*2)
    Ra=R-.12 if fora=='nori' else R; p.append(torno('miolo',[(0,.0),(Ra*.93,0),(Ra*.98,.15),(Ra*.98,H-.15),(Ra*.93,H-.04),(0,H-.04)],A,72,tor)); C=[]
    ri=1.3 if fora!='nori' else 0
    for _ in range(1500):
        a=r.uniform(0,6.283); q=math.sqrt(r.uniform((ri+.1)**2 if fora!='nori' else .35,(Ra-.1)**2)); C.append((np.array([q*math.cos(a),q*math.sin(a),H-.03]),(0,0,1)))
    p.append(graos('gt',espalha(C,.21,380),A,sem,.84,.05)); 
    if fora in('arroz','gergelim','tobiko'):
        C=[]
        for _ in range(1900): a=r.uniform(0,6.283); z=r.uniform(.12,H-.1); k=Ra*float(tor(a,z)); C.append((np.array([k*math.cos(a),k*math.sin(a),z]),(math.cos(a),math.sin(a),0)))
        p.append(graos('gl',espalha(C,.205,640),A,sem+9,.84,.05)); S=[]
        for q,n in C[::-1]:
            S.append((q*np.array([1.05,1.05,1]),n))
        if fora=='gergelim': p.append(graos('ger',espalha(S,.42,70),m_simples('#e9c88c',.5,.1),sem+4,.62)); p.append(graos('ger2',espalha(S[700:],.75,26),m_simples('#1d1713',.4,0),sem+5,.6))
        if fora=='tobiko':
            V=[];F=[];b=m_simples('#ff6a1a',.15,.4,.8); T=espalha(S,.16,520); th=np.arange(8)*math.pi/4
            for i,(q,n) in enumerate(T):
                for ph in (.05,.9,1.6,2.3,3.09): V+=[q+.095*np.array([math.sin(ph)*math.cos(t),math.sin(ph)*math.sin(t),math.cos(ph)]) for t in th]
                F+=[tuple(x+i*40 for x in f)[::-1] for f in grade(8,5)]
            p.append(obj('tob',V,F,b))
    if fora=='nori': p.append(torno('fora',[(R-.13,H-.1),(R-.1,H+.05),(R-.02,H+.06),(R,H),(R,.02),(R-.1,0)],N,96,tor))
    else: p.append(torno('dentro',[(ri-.02,H-.2),(ri-.01,H+.07),(ri+.07,H+.08),(ri+.09,H-.2)],N,72,lambda a,z:1+.05*np.sin(2*a+sem)))
    if fora=='panko':
        def f(a,z): return np.array([1+.05*noise.noise(Vector((math.cos(t)*4,math.sin(t)*4,z*2+sem)))+.05*abs(noise.noise(Vector((math.cos(t)*13,math.sin(t)*13,z*6)))) for t in a])
        k=No('panko','#dc8f35',.62,.25,.2,.1); k.pinta(k.faixa(k.ruido(1.6,6),.45,.7),'#a9541a'); k.pinta(k.faixa(k.ruido(6,3),.6,.72,0,.8),'#f5c878'); k.relevo(k.ruido(5,7,rug=.7),1,.16)
        p.append(torno('casca',[(0,-.02),(R*.98,-.02),(R*1.1,.12)]+[(R*1.13,z) for z in np.linspace(.2,H-.15,26)]+[(R*1.1,H+.03),(R*1.03,H+.1),(R*.97,H+.05),(R*.95,H-.2)],k.m,170,f))
        C=[]
        for _ in range(500): a=r.uniform(0,6.283); z=r.uniform(.1,H); C.append((np.array([R*1.15*math.cos(a),R*1.15*math.sin(a),z]),(math.cos(a),math.sin(a),0)))
        p.append(lascas(C[:230],k.m,sem))
    for m,dim,x,y,a in rec:
        b=bloco('rec',(dim[0]*1.24,dim[1]*1.24,.5),m,.3,.12,sem+x); b.location=(x*1.16,y*1.16,H-.13); b.rotation_euler=(0,0,a); p.append(b)
    if topo: p+=topo(H)
    return junta(*p)
def lascas(C,m,sem,t=.16):
    r=np.random.default_rng(sem); V=[];F=[]
    for q,n in C:
        b=len(V); d=r.normal(size=(4,3))*t*.75; V+=[q+x for x in d]; F+=[(b,b+1,b+2),(b,b+2,b+3),(b,b+3,b+1),(b+1,b+3,b+2)]
    return obj('las',V,F,m,False)
def cebolinha(pts,sem=1,r0=.24):
    m=m_simples('#4f9a2f',.35,.3,.3); r=random.Random(sem); o=[]
    for x,y,z in pts:
        q=r0*r.uniform(.7,1.05); t=torno('ceb',[(q*.62,.0),(q*.62,.26),(q,.26),(q,0)],m,20); t.location=(x,y,z); t.rotation_euler=(r.uniform(-.7,.7),r.uniform(-.7,.7),0); o.append(t)
    return o
SAL=lambda: m_salmao(.6,.8)
CRE=lambda: m_simples('#fffdf6',.4,.5,.15,.12,3)
PEP=lambda: m_simples('#a8cf6a',.3,.5,.4,.12,4,'#d5e8a0')
KAN=lambda: m_simples('#f8563c',.38,.4,.3,.3,3,'#fff0ea')
MAN=lambda: m_simples('#ffb01f',.28,.5,.5,.1,3)
PELE=lambda: m_simples('#8a4a2a',.35,.2,.5,.6,4,'#3b1b10')
def joy(sem=1):
    p=bolinho(m_arroz(),4.2,2.9,2.0,sem); 
    for o in p: o.location=(0,0,1.0)
    p.append(torno('volta',[(1.,0),(1.06,.08),(1.09,1.3),(1.06,2.55),(1.0,2.75),(.88,2.72),(.86,2.4)],m_salmao(1.35,.55),96,lambda a,z:1/np.power(np.abs(np.cos(a)/2.35)**2.4+np.abs(np.sin(a)/1.7)**2.4,1/2.4)))
    r=random.Random(sem); s=SAL()
    for k in range(20):
        a=r.uniform(0,6.28); q=math.sqrt(r.random()); b=bloco('cubo',(.85,.8,.7),s,.32,.15,k); b.location=(1.6*q*math.cos(a),1.0*q*math.sin(a),2.55+.75*(1-q)+r.uniform(0,.2)); b.rotation_euler=(r.uniform(-.6,.6),r.uniform(-.6,.6),a); p.append(b)
    p+=cebolinha([(r.uniform(-1.1,1.1),r.uniform(-.7,.7),3.55) for _ in range(9)],sem); return junta(*p)
def fatia(sem=1):
    """sashimi"""
    nu,nv=40,50; V=[]; m=m_salmao(.95,.55)
    for j in range(nv):
        x=-2.9+5.8*j/(nv-1); u=abs(x)/2.9; w=1.45*max(.02,(1-u**4))**.45
        for i in range(nu): a=2*math.pi*i/nu; c,s=math.cos(a),math.sin(a); V.append((x+.35*w*c,w*math.copysign(abs(c)**.5,c),.05*x*x*.5+.33*min(1,(1-u**14)**.5+.05)*math.copysign(abs(s)**.5,s)+.04*noise.noise(Vector((x,c,sem*4)))))
    return obj('fat',V,[f[::-1] for f in grade(nu,nv)],m)
def temaki(sem=1):
    """cone deitado: eixo em x, boca à esquerda"""
    N=m_nori(); A=m_arroz(); nu,nv=120,60; V=[]; L=9.5; R=2.35
    for j in range(nv):
        u=j/(nv-1)
        for i in range(nu):
            a=2*math.pi*i/(nu-1); r=R*(1-u)**.86+.12+.05*a/6.28; boca=-.9*math.sin(a*.5+.5)**2*(1-u)**3; V.append((L*u+boca+.0,r*math.cos(a),r*math.sin(a)))
    c=obj('cone',V,grade(nu,nv,False),N); s=c.modifiers.new('e','SOLIDIFY'); s.thickness=.08; p=[c]; r=random.Random(sem); rn=np.random.default_rng(sem)
    b=bloco('ar',(2.0,3.8,3.8),A,.85); b.location=(.75,0,0); p.append(b); d=rn.normal(size=(900,3)); d/=np.linalg.norm(d,axis=1)[:,None]; d[:,0]=-np.abs(d[:,0]); q=d*np.array([1.15,1.9,1.9])+np.array([.6,0,0]); p.append(graos('g',espalha(list(zip(q,d)),.25,420),A,sem))
    sm=SAL(); cr=CRE()
    for k in range(17):
        a=r.uniform(0,6.28); w=math.sqrt(r.random())*1.55; b=bloco('cu',(1.05,.95,.95),sm if k%4 else cr,.3,.15,k); b.location=(-.55-.55*(1-w/1.6)-r.uniform(0,.35),w*math.cos(a),w*math.sin(a)); b.rotation_euler=(a,r.uniform(-.6,.6),r.uniform(-.6,.6)); p.append(b)
    ce=m_simples('#5aa532',.35,.3,.3)
    for k in range(5): t=torno('t',[(.09,0),(.09,3.4),(0,3.4)],ce,12); t.location=(.3,-.8+.4*k,.9); t.rotation_euler=(r.uniform(-.25,.25),-1.25+r.uniform(-.2,.2),0); p.append(t)
    return junta(*p)
def gengibre(x,y,z,sem=1,n=7):
    k=m_simples('#ffb9b0',.3,.7,.5,.1,3); r=random.Random(sem); o=[]
    for i in range(n):
        nu,nv=26,9; V=[]; f=r.uniform(0,6)
        for j in range(nv):
            q=1.05*j/(nv-1)+.02
            for t in range(nu): a=2*math.pi*t/nu; V.append((q*math.cos(a),q*math.sin(a),.38*q*q*math.sin(3*a+f)+.1*math.sin(5*a)*q))
        b=obj('gen',V,grade(nu,nv),k); b.modifiers.new('e','SOLIDIFY').thickness=.05; b.location=(x+r.uniform(-.55,.55),y+r.uniform(-.55,.55),z+.3+i*.16); b.rotation_euler=(r.uniform(-.7,.7),r.uniform(-.7,.7),f); o.append(b)
    return o
def pasta(x,y,z): b=bloco('wa',(1.7,1.7,1.35),m_simples('#9cc04a',.6,.3,0,.7,3),.75,.35,3); b.location=(x,y,z+.5); return b
