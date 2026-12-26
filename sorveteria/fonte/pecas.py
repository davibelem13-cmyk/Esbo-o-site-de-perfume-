"""Sorvetes modelados por código no Blender (pip install bpy numpy). Unidade: 1 = 1 cm."""
import bpy, math, random
import numpy as np
from mathutils import Vector, noise

def lin(h):
    h=h.lstrip('#'); h=h if len(h)==6 else ''.join(x*2 for x in h); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)

# ---------- cena ----------
def cena(w=720,h=960,amostras=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; r=s.render
    r.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=amostras
    s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.05
    s.cycles.use_denoising=True; s.cycles.max_bounces=6; s.cycles.transparent_max_bounces=8
    s.cycles.film_transparent_glass=True
    r.resolution_x=w; r.resolution_y=h; r.film_transparent=True; r.use_persistent_data=True
    r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Standard'
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True
    b=w_.node_tree.nodes['Background']; b.inputs[0].default_value=(.8,.89,1,1); b.inputs[1].default_value=.42
    luz('chave',(-17,-19,24),9,7200,(1,.965,.91)); luz('faixa',(-19,-9,9),(2.2,26),2300,(1,1,1)); luz('lado',(22,-14,9),14,2300,(.88,.94,1))
    luz('contra',(13,19,19),(5,20),7200,(1,1,1)); luz('contra2',(-15,20,14),(5,20),4200,(.9,.95,1))
    return s
def luz(n,p,tam,w,cor):
    d=bpy.data.lights.new(n,'AREA'); d.energy=w; d.color=cor
    if isinstance(tam,tuple): d.shape='RECTANGLE'; d.size,d.size_y=tam
    else: d.size=tam
    o=bpy.data.objects.new(n,d); bpy.context.scene.collection.objects.link(o); o.location=p
    o.rotation_euler=(Vector((0,0,6))-Vector(p)).to_track_quat('-Z','Y').to_euler(); return o
def camera(alvo,dist,alt,lente=70):
    d=bpy.data.cameras.new('c'); d.lens=lente; d.sensor_fit='VERTICAL'; d.sensor_height=36
    o=bpy.data.objects.new('c',d); bpy.context.scene.collection.objects.link(o)
    o.location=(0,-dist,alt); o.rotation_euler=(Vector(alvo)-o.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.camera=o; return o

# ---------- materiais ----------
def mat(nome,cor,rug=.45,sss=0,trans=0,verniz=0,ior=1.45,var=0,gran=0,esc=3,pont=None,metal=0,geada=0,veio=0,fino=0):
    m=bpy.data.materials.new(nome); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']; I=p.inputs
    I['Base Color'].default_value=lin(cor); I['Roughness'].default_value=rug; I['IOR'].default_value=ior; I['Metallic'].default_value=metal
    I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(1,.6,.45); I['Subsurface Scale'].default_value=.6 if geada else .35
    I['Transmission Weight'].default_value=trans; I['Coat Weight'].default_value=verniz; I['Coat Roughness'].default_value=.08
    tc=nt.nodes.new('ShaderNodeTexCoord'); cor_out=None
    if var:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.7; n.inputs['Detail'].default_value=4
        nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; c=lin(cor)
        mx.inputs[6].default_value=tuple(x*(1-var) for x in c[:3])+(1,); mx.inputs[7].default_value=tuple(min(1,x*(1+var*.5)+var*.04) for x in c[:3])+(1,)
        nt.links.new(n.outputs[0],mx.inputs[0]); cor_out=mx.outputs[2]
    if pont:   # pedacinhos (cor, escala, quanto)
        v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=pont[1]; 
        dn=nt.nodes.new('ShaderNodeTexNoise'); dn.inputs['Scale'].default_value=pont[1]*1.6; dn.inputs['Detail'].default_value=3; nt.links.new(tc.outputs['Object'],dn.inputs['Vector'])
        dv=nt.nodes.new('ShaderNodeVectorMath'); dv.operation='MULTIPLY_ADD'; dv.inputs[1].default_value=(.55/pont[1]*1.7,)*3; nt.links.new(dn.outputs[1],dv.inputs[0]); nt.links.new(tc.outputs['Object'],dv.inputs[2])
        nt.links.new(dv.outputs[0],v.inputs['Vector'])
        n2=nt.nodes.new('ShaderNodeTexWhiteNoise'); nt.links.new(v.outputs['Position'],n2.inputs['Vector'])
        g=nt.nodes.new('ShaderNodeMath'); g.operation='LESS_THAN'; g.inputs[1].default_value=pont[2]; nt.links.new(n2.outputs[0],g.inputs[0])
        d=nt.nodes.new('ShaderNodeMath'); d.operation='LESS_THAN'; d.inputs[1].default_value=.34; nt.links.new(v.outputs['Distance'],d.inputs[0])
        k=nt.nodes.new('ShaderNodeMath'); k.operation='MULTIPLY'; nt.links.new(g.outputs[0],k.inputs[0]); nt.links.new(d.outputs[0],k.inputs[1])
        mx2=nt.nodes.new('ShaderNodeMix'); mx2.data_type='RGBA'; mx2.inputs[7].default_value=lin(pont[0]); mx2.inputs[6].default_value=lin(cor)
        if cor_out: nt.links.new(cor_out,mx2.inputs[6])
        nt.links.new(k.outputs[0],mx2.inputs[0]); cor_out=mx2.outputs[2]
    if veio:
        mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,3,.28); nt.links.new(tc.outputs['Object'],mp.inputs[0])
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=8; nt.links.new(mp.outputs[0],n.inputs['Vector'])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; c=lin(cor); mx.inputs[6].default_value=tuple(x*.62 for x in c[:3])+(1,); mx.inputs[7].default_value=tuple(min(1,x*1.22) for x in c[:3])+(1,)
        nt.links.new(n.outputs[0],mx.inputs[0]); cor_out=mx.outputs[2]
    if geada:   # cristais de gelo: manchas claras e foscas, mais fortes nas bordas
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.95; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.72; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.38
        so=nt.nodes.new('ShaderNodeMath'); so.operation='MULTIPLY_ADD'; so.inputs[1].default_value=.32; nt.links.new(lw.outputs['Facing'],so.inputs[0]); nt.links.new(n.outputs[0],so.inputs[2])
        rp=nt.nodes.new('ShaderNodeMapRange'); rp.inputs[1].default_value=.5; rp.inputs[2].default_value=.86; rp.inputs[4].default_value=geada; nt.links.new(so.outputs[0],rp.inputs[0])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; c=lin(cor); mx.inputs[6].default_value=c; mx.inputs[7].default_value=tuple(.42*x+.58 for x in c[:3])+(1,)
        if cor_out: nt.links.new(cor_out,mx.inputs[6])
        nt.links.new(rp.outputs[0],mx.inputs[0]); cor_out=mx.outputs[2]
        rr=nt.nodes.new('ShaderNodeMapRange'); rr.inputs[3].default_value=rug; rr.inputs[4].default_value=.62; nt.links.new(rp.outputs[0],rr.inputs[0]); nt.links.new(rr.outputs[0],I['Roughness'])
    if cor_out: nt.links.new(cor_out,I['Base Color'])
    if gran:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=esc; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.68
        nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=gran; b.inputs['Distance'].default_value=.12
        nt.links.new(n.outputs[0],b.inputs['Height']); ult=b
        if fino:   # grão miúdo de cristal ou de bolha de ar
            n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=16; n.inputs['Detail'].default_value=3; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
            b2=nt.nodes.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=fino; b2.inputs['Distance'].default_value=.03; nt.links.new(n.outputs[0],b2.inputs['Height']); nt.links.new(b.outputs[0],b2.inputs['Normal']); ult=b2
        nt.links.new(ult.outputs[0],I['Normal'])
    return m
def massa(cor,pont=None): return mat('massa'+cor,cor,.5,.25,var=.14,gran=.8,esc=3.2,pont=pont,fino=.55)
def plast(cor,rug=.35): return mat('pl'+cor,cor,rug,verniz=.3)

# ---------- malhas ----------
def obj(nome,vs,fs,m,liso=True):
    me=bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in vs],[],fs); me.update()
    for x in (m if isinstance(m,list) else [m]): me.materials.append(x)
    if liso: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(nome,me); bpy.context.scene.collection.objects.link(o); return o
def grade(nu,nv,fecha_u=True):
    f=[]
    for j in range(nv-1):
        for i in range(nu if fecha_u else nu-1):
            a=j*nu+i; b=j*nu+(i+1)%nu; f.append((a,b,b+nu,a+nu))
    return f
def torno(nome,perfil,m,seg=96,listras=None):
    """perfil [(r,z)] girado; listras=(n,mat2) pinta gomos alternados"""
    vs=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z) for r,z in perfil for i in range(seg)]
    o=obj(nome,vs,grade(seg,len(perfil)),[m]+([listras[1]] if listras else []))
    if listras:
        k=seg//listras[0]
        o.data.polygons.foreach_set('material_index',[(i%seg)//k%2 for i in range(len(o.data.polygons))])
    return o
def fbm(p,o=4):
    s=0;a=1
    for _ in range(o): s+=a*noise.noise(p); p=p*2.03; a*=.5
    return s
def bola_r(d,sem,saia=1):
    """raio da bola na direção d: rasgos da colher + saia na base"""
    q=Vector((d.x,d.y,d.z))
    r=1+.045*fbm(q*1.7+sem)
    risco=abs(noise.noise(Vector((d.x*2.2,d.y*2.2,d.z*8))+sem*1.3))
    m=max(0,min(1,(.75-d.z)*1.2))
    r-=.075*m*(1-risco*2)**4 if risco<.5 else 0
    r+=.022*fbm(q*7+sem,3)
    a=math.atan2(d.y,d.x)
    k=math.exp(-((d.z+.42)/.15)**2)
    r+=saia*k*(.13+.13*noise.noise(Vector((math.cos(a)*2.2,math.sin(a)*2.2,3))+sem)+.05*noise.noise(Vector((math.cos(a)*7,math.sin(a)*7,d.z*5))+sem))
    return r
def bola(nome,R,m,semente=1,saia=1,sub=(220,150)):
    sem=Vector((semente*7.13,semente*3.7,semente*1.9)); nu,nv=sub; vs=[]
    for j in range(nv):
        ph=math.pi*(j+.001)/(nv-1)
        if j==nv-1: ph=math.pi-.001
        for i in range(nu):
            t=2*math.pi*i/nu; d=Vector((math.sin(ph)*math.cos(t),math.sin(ph)*math.sin(t),math.cos(ph)))
            v=d*bola_r(d,sem,saia); v.z=max(v.z,-.62+.03*noise.noise(d*4+sem)); vs.append(v*R)
    o=obj(nome,vs,[f[::-1] for f in grade(nu,nv)],m); o['sem']=semente; o['R']=R; return o
def calda(nome,b,m,larg=1.0,gotas=7,semente=3,saia=1):
    """calda escorrendo por cima da bola b"""
    R=b['R']; sem=Vector((b['sem']*7.13,b['sem']*3.7,b['sem']*1.9)); nu,nv=260,70; vs=[]; rnd=random.Random(semente)
    ang=[(2*math.pi*(k+rnd.uniform(-.25,.25))/gotas,rnd.uniform(.12,.62),rnd.uniform(.11,.17)) for k in range(gotas)]
    def borda(t):
        e=.82+.1*math.sin(3*t+semente)
        for a,l,w in ang:
            d=math.atan2(math.sin(t-a),math.cos(t-a)); e+=l*math.exp(-(d/w)**2)
        return e*larg
    for j in range(nv):
        u=j/(nv-1)
        for i in range(nu):
            t=2*math.pi*i/nu; ph=max(.001,borda(t)*u); d=Vector((math.sin(ph)*math.cos(t),math.sin(ph)*math.sin(t),math.cos(ph)))
            esp=.075*(1-u**7)+.035*math.exp(-((u-.9)/.07)**2)
            base=1+.045*fbm(d*1.7+sem)
            k=math.exp(-((d.z+.42)/.15)**2); base+=saia*k*.12
            vs.append(d*(base+esp-.012)*R)
    o=obj(nome,vs,[f[::-1] for f in grade(nu,nv)],m); o.location=b.location; o.rotation_euler=b.rotation_euler; return o
def confeitos(nome,b,cores,n=60,semente=5,phmax=1.0,tam=(.11,.5),desl=1.07,mesh=None):
    """confeitos sobre a bola b; tudo num objeto só"""
    rnd=random.Random(semente); R=b['R']; vs=[];fs=[];mi=[]
    for k in range(n):
        ph=math.acos(1-rnd.random()*(1-math.cos(phmax))); t=rnd.uniform(0,6.283)
        d=Vector((math.sin(ph)*math.cos(t),math.sin(ph)*math.sin(t),math.cos(ph)))
        u=d.orthogonal().normalized(); u.rotate(__import__('mathutils').Quaternion(d,rnd.uniform(0,6.28))); w=d.cross(u); c=d*R*desl
        r,L=tam; b0=len(vs); ns=8; per=[(0,-.5),(.7,-.46),(1,-.38),(1,.38),(.7,.46),(0,.5)]
        for rr,z in per:
            for i in range(ns):
                a=6.283*i/ns; vs.append(c+u*(z*L)+(w*math.cos(a)+d*math.sin(a))*r*rr*.5*2*.5)
        for f in grade(ns,len(per)): fs.append(tuple(x+b0 for x in f)); mi.append(k%len(cores))
    o=obj(nome,vs,fs,cores); o.data.polygons.foreach_set('material_index',mi); o.location=b.location; return o
def pedacos(nome,pontos,m,tam=.28,semente=2):
    """castanhas quebradas nos pontos [(pos,normal)]"""
    rnd=random.Random(semente); vs=[];fs=[]
    for p,n in pontos:
        b0=len(vs); k=[Vector((rnd.uniform(-1,1),rnd.uniform(-1,1),rnd.uniform(-1,1))).normalized()*rnd.uniform(.6,1)*tam for _ in range(9)]
        import bmesh; bm=bmesh.new(); [bm.verts.new(v+p) for v in k]; bmesh.ops.convex_hull(bm,input=bm.verts); bm.verts.index_update()
        vs+= [v.co.copy() for v in bm.verts]; fs+=[tuple(v.index+b0 for v in f.verts) for f in bm.faces]; bm.free()
    return obj(nome,vs,fs,m,False)
def chantilly(nome,R,H,m,gomos=9,voltas=3.2,tor=1.1):
    nu,nv=216,180; vs=[]
    for j in range(nv):
        u=j/(nv-1); env=(1-u)**.72*(1-.12*u)
        onda=1+.13*math.sin(u*voltas*2*math.pi*(1+.25*u))
        for i in range(nu):
            t=2*math.pi*i/nu; g=abs(math.cos(gomos*.5*(t+tor*u*2*math.pi*.55)))
            r=R*env*onda*(.8+.26*g**.8)
            sob=.06*R*math.sin(t-u*voltas*2*math.pi)
            vs.append((r*math.cos(t)+.1*R*u*u,r*math.sin(t),H*(u**.95)+sob*(1-u)))
    return obj(nome,vs,grade(nu,nv),m)
def cereja(nome,R,m,mc):
    nu,nv=64,48; vs=[]
    for j in range(nv):
        ph=max(.001,math.pi*j/(nv-1)); r=1-.28*math.exp(-(ph/.32)**2)
        for i in range(nu):
            t=2*math.pi*i/nu; vs.append((R*r*math.sin(ph)*math.cos(t),R*r*math.sin(ph)*math.sin(t),R*r*math.cos(ph)))
    o=obj(nome,vs,[f[::-1] for f in grade(nu,nv)],m)
    c=tubo(nome+'_cabo',[(0,0,R*.68),(.1*R,0,R*1.5),(.5*R,.1,R*2.4),(1.15*R,.1,R*3.1)],.055*R*1.4,mc); c.parent=o; return o
def tubo(nome,pts,r,m,seg=16,n=60):
    P=[Vector(p) for p in pts]; vs=[]
    def bez(t):
        q=P[:]
        while len(q)>1: q=[a.lerp(b,t) for a,b in zip(q,q[1:])]
        return q[0]
    for j in range(n):
        t=j/(n-1); c=bez(t); d=(bez(min(1,t+.01))-bez(max(0,t-.01))).normalized(); u=d.cross(Vector((0,1,.01))).normalized(); w=d.cross(u)
        for i in range(seg): a=6.283*i/seg; vs.append(c+(u*math.cos(a)+w*math.sin(a))*r)
    f=grade(seg,n); f.append(tuple(range(seg))[::-1]); f.append(tuple((n-1)*seg+i for i in range(seg)))
    return obj(nome,vs,f,m)
def canudo(nome,r,L,m1,m2,voltas=7):
    seg,n=32,240; vs=[(r*math.cos(6.2832*i/seg),r*math.sin(6.2832*i/seg),L*j/(n-1)) for j in range(n) for i in range(seg)]
    o=obj(nome,vs,grade(seg,n),[m1,m2]); o.data.polygons.foreach_set('material_index',[int((((k%seg)/seg)+(k//seg)/n*voltas)*2)%2 for k in range(len(o.data.polygons))])
    s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.06; return o
def biscoito(nome,r,L,m):
    seg,n=48,200; vs=[]
    for j in range(n):
        for i in range(seg):
            a=i/seg; h=(a+j/n*6)%1; rr=r*(1+.13*h); vs.append((rr*math.cos(6.2832*a),rr*math.sin(6.2832*a),L*j/(n-1)))
    o=obj(nome,vs,grade(seg,n),m); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.22; return o

# ---------- picolé ----------
PW,PD,PH=2.35,1.05,8.6
def pic_sec(z,inf=0):
    """meia largura e meia espessura na altura z (0..PH)"""
    topo=PH-PW; w=PW
    if z>topo: w=PW*math.sqrt(max(0,1-((z-topo)/PW)**2))
    base=min(1,(max(0,z)/.45)); arr=math.sqrt(1-(1-base)**2) if base<1 else 1
    d=PD*(1 if z<PH-1.1 else math.sqrt(max(0,1-((z-(PH-1.1))/1.1)**2)))
    return (w*(.86+.14*arr)+inf)*(1 if w>0 else 0),(d*(.8+.2*arr)+inf)
def pic_ponto(z,t,inf=0,sulco=True):
    w,d=pic_sec(z,inf); c,s=math.cos(t),math.sin(t); e=.42
    x=w*math.copysign(abs(c)**e,c); y=d*math.copysign(abs(s)**(e+.18),s)
    if sulco and w>1.6 and 0.9<z<PH-1.9:
        k=min(1,(z-.9)/.5,(PH-1.9-z)/.5); y*=1-.24*k*sum(math.exp(-((x-x0)/.26)**2) for x0 in (-.95,0,.95) if 1)
    return Vector((x,y,z))
def pic_corpo(nome,m,z0=0,z1=PH,inf=0,onda=0,sem=1,sulco=True):
    nu,nv=160,120; vs=[]
    for j in range(nv):
        u=j/(nv-1); u=u if z1<PH else 1-(1-u)**1.7
        for i in range(nu):
            t=2*math.pi*i/nu; zb=z0
            if onda: zb=z0+onda*(noise.noise(Vector((math.cos(t)*1.6,math.sin(t)*1.6,sem)))*1.1+.35*math.sin(t*5+sem))
            z=zb+(z1-zb)*u; esp=inf*min(1,(u*14+.25)) if onda else inf
            p=pic_ponto(min(z,PH-.002),t,esp,sulco); n=.03*fbm(p*1.1+Vector((sem,0,0)),3); p.x*=1+n*.4; p.y*=1+n; p.z=z+(inf*.8*u if z1>=PH else 0); vs.append(p)
    f=grade(nu,nv); f.append(tuple(range(nu))[::-1]); f.append(tuple((nv-1)*nu+i for i in range(nu))); return obj(nome,vs,f,m)
def palito(nome,m):
    vs=[];nu,nv=48,60
    for j in range(nv):
        z=-4.3+6.5*j/(nv-1); w=.62
        if z<-4.3+.62: w=.62*math.sqrt(max(0.0001,1-((-4.3+.62-z)/.62)**2))
        for i in range(nu):
            t=6.2832*i/nu; c,s=math.cos(t),math.sin(t); vs.append((w*math.copysign(abs(c)**.4,c),.15*math.copysign(abs(s)**.5,s),z))
    f=grade(nu,nv); f.append(tuple(range(nu))[::-1]); return obj(nome,vs,f,m)
def castanhas_pic(nome,m,n=70,z0=3.4,sem=4,tam=.2,inf=.2):
    r=random.Random(sem); P=[]
    while len(P)<n:
        z=r.uniform(z0,PH-.25); t=r.uniform(math.pi,2*math.pi) if r.random()<.8 else r.uniform(0,6.28); p=pic_ponto(z,t,inf); P.append((p,None))
    return pedacos(nome,P,m,tam,sem)
def render(arq):
    s=bpy.context.scene; s.render.filepath=arq; bpy.ops.render.render(write_still=True)
