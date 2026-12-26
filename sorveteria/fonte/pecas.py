"""Sorvetes modelados por código no Blender (pip install bpy numpy). Unidade: 1 = 1 cm."""
import bpy, math, random
import numpy as np
from mathutils import Vector, noise
from ruido import n3,fb,liso

def lin(h):
    h=h.lstrip('#'); h=h if len(h)==6 else ''.join(x*2 for x in h); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)

# ---------- cena ----------
def cena(w=720,h=960,amostras=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; r=s.render
    r.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=amostras
    s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02 if amostras>40 else .08
    s.cycles.use_denoising=True; s.cycles.max_bounces=7; s.cycles.transparent_max_bounces=8
    s.cycles.film_transparent_glass=True
    r.resolution_x=w; r.resolution_y=h; r.film_transparent=True; r.use_persistent_data=True
    r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Khronos PBR Neutral'
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True
    b=w_.node_tree.nodes['Background']; b.inputs[0].default_value=(1,.97,.93,1); b.inputs[1].default_value=.5
    N=w_.node_tree; lp=N.nodes.new('ShaderNodeLightPath'); mm=N.nodes.new('ShaderNodeMath'); mm.operation='MULTIPLY_ADD'; mm.inputs[1].default_value=.9; mm.inputs[2].default_value=.5; N.links.new(lp.outputs['Is Transmission Ray'],mm.inputs[0]); N.links.new(mm.outputs[0],b.inputs[1])
    luz('chave',(-17,-19,24),9,7200,(1,.965,.91)); luz('faixa',(-19,-9,9),(2.2,26),2300,(1,1,1)); luz('lado',(22,-14,9),14,2500,(1,.98,.95))
    luz('contra',(13,19,19),(5,20),7200,(1,1,1)); luz('contra2',(-15,20,14),(5,20),4200,(1,.98,.95))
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
def mat(nome,cor,rug=.45,sss=0,trans=0,verniz=0,ior=1.45,var=0,gran=0,esc=3,pont=None,metal=0,geada=0,veio=0,fino=0,img=None,fruta=None,raio=None):
    m=bpy.data.materials.new(nome); m['cor']=cor; m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']; I=p.inputs
    I['Base Color'].default_value=lin(cor); I['Roughness'].default_value=rug; I['IOR'].default_value=ior; I['Metallic'].default_value=metal
    I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(1,.6,.45); I['Subsurface Scale'].default_value=.6 if geada else .35
    I['Transmission Weight'].default_value=trans; I['Coat Weight'].default_value=verniz; I['Coat Roughness'].default_value=.06
    if raio:
        I['Subsurface Scale'].default_value=raio
        if raio<.5: I['Subsurface Radius'].default_value=(1,.86,.72)
    tc=nt.nodes.new('ShaderNodeTexCoord'); cor_out=None; rel=None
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
        nt.links.new(k.outputs[0],mx2.inputs[0]); cor_out=mx2.outputs[2]; rel=k.outputs[0]
    if img:   # papel impresso, pelo mapa da malha
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img,check_existing=True); t.interpolation='Cubic'; nt.links.new(tc.outputs['UV'],t.inputs[0]); cor_out=t.outputs[0]
    if fruta:   # fatias e pedaços presos dentro do gelo: uns perto da superfície, outros mais fundo
        mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0); mp.inputs['Scale'].default_value=(1/5.2,1,1/8.8)
        sp=nt.nodes.new('ShaderNodeSeparateXYZ'); cb=nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(tc.outputs['Object'],sp.inputs[0])
        for a,b,c0,k0 in ((0,0,1/5.2,.5),(2,1,1/8.8,0)):
            q=nt.nodes.new('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; q.inputs[1].default_value=c0; q.inputs[2].default_value=k0; nt.links.new(sp.outputs[a],q.inputs[0]); nt.links.new(q.outputs[0],cb.inputs[b])
        nt.nodes.remove(mp)
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(fruta,check_existing=True); t.interpolation='Cubic'; nt.links.new(cb.outputs[0],t.inputs[0])
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.75; n.inputs['Detail'].default_value=2; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        rp=nt.nodes.new('ShaderNodeMapRange'); rp.inputs[1].default_value=.36; rp.inputs[2].default_value=.56; rp.inputs[3].default_value=.38; rp.inputs[4].default_value=.97; nt.links.new(n.outputs[0],rp.inputs[0])
        k=nt.nodes.new('ShaderNodeMath'); k.operation='MULTIPLY'; nt.links.new(t.outputs[1],k.inputs[0]); nt.links.new(rp.outputs[0],k.inputs[1])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=lin(cor)
        if cor_out: nt.links.new(cor_out,mx.inputs[6])
        nt.links.new(t.outputs[0],mx.inputs[7]); nt.links.new(k.outputs[0],mx.inputs[0]); cor_out=mx.outputs[2]
    if veio:
        mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,3,.28); nt.links.new(tc.outputs['Object'],mp.inputs[0])
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=8; nt.links.new(mp.outputs[0],n.inputs['Vector'])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; c=lin(cor); mx.inputs[6].default_value=tuple(x*.62 for x in c[:3])+(1,); mx.inputs[7].default_value=tuple(min(1,x*1.22) for x in c[:3])+(1,)
        nt.links.new(n.outputs[0],mx.inputs[0]); cor_out=mx.outputs[2]
    if geada:   # cristais de gelo: manchas claras e foscas, mais fortes nas bordas
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.7; n.inputs['Detail'].default_value=12; n.inputs['Roughness'].default_value=.8; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.38
        so=nt.nodes.new('ShaderNodeMath'); so.operation='MULTIPLY_ADD'; so.inputs[1].default_value=.42; nt.links.new(lw.outputs['Facing'],so.inputs[0]); nt.links.new(n.outputs[0],so.inputs[2])
        rp=nt.nodes.new('ShaderNodeMapRange'); rp.inputs[1].default_value=.56; rp.inputs[2].default_value=.98; rp.inputs[4].default_value=geada; nt.links.new(so.outputs[0],rp.inputs[0])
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
        if rel:   # os pedaços saltam um pouco da massa
            b3=nt.nodes.new('ShaderNodeBump'); b3.inputs['Strength'].default_value=.6; b3.inputs['Distance'].default_value=.05; nt.links.new(rel,b3.inputs['Height']); nt.links.new(ult.outputs[0],b3.inputs['Normal']); ult=b3
        nt.links.new(ult.outputs[0],I['Normal'])
    return m
def massa(cor,pont=None): return mat('massa'+cor,cor,.4,.55,var=.1,gran=.45,esc=7,pont=pont,fino=.3,verniz=.22,raio=.3)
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
def torno(nome,perfil,m,seg=96,listras=None,mapa=None):
    """perfil [(r,z)] girado; listras=(n,mat2) pinta gomos alternados"""
    vs=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z) for r,z in perfil for i in range(seg)]
    o=obj(nome,vs,grade(seg,len(perfil)),[m]+([listras[1]] if listras else []))
    uv=o.data.uv_layers.new(name='uv'); L=[0]
    for r0,r1 in zip(perfil,perfil[1:]): L.append(L[-1]+math.hypot(r1[0]-r0[0],r1[1]-r0[1]))
    vv=np.array(mapa if mapa else L,'f4'); vv=vv if mapa else vv/vv[-1]; j,i=np.divmod(np.arange(len(o.data.polygons)),seg); q=np.empty((len(j),4,2),'f4')
    q[:,0]=np.c_[i/seg,vv[j]]; q[:,1]=np.c_[(i+1)/seg,vv[j]]; q[:,2]=np.c_[(i+1)/seg,vv[j+1]]; q[:,3]=np.c_[i/seg,vv[j+1]]; uv.data.foreach_set('uv',q.ravel())
    if listras:
        k=seg//listras[0]
        o.data.polygons.foreach_set('material_index',[(i%seg)//k%2 for i in range(len(o.data.polygons))])
    return o
def fbm(p,o=4):
    s=0;a=1
    for _ in range(o): s+=a*noise.noise(p); p=p*2.03; a*=.5
    return s
def malha(nome,V,nu,nv,m,vira=True):
    """malha em grade a partir de pontos do numpy (nv linhas de nu pontos)"""
    me=bpy.data.meshes.new(nome); j,i=np.divmod(np.arange(nu*(nv-1)),nu); a=j*nu+i; b=j*nu+(i+1)%nu; F=np.stack([a+nu,b+nu,b,a] if vira else [a,b,b+nu,a+nu],1).astype('i4')
    me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype('f4').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F),dtype='i4')*4)
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(m)
    o=bpy.data.objects.new(nome,me); bpy.context.scene.collection.objects.link(o); return o
def esfera(nu,nv,phmax=math.pi):
    ph=np.linspace(.001,phmax-.001 if phmax>3 else phmax,nv); t=np.arange(nu)*2*math.pi/nu; P,T=np.meshgrid(ph,t,indexing='ij'); P=P.ravel(); T=T.ravel()
    return np.stack([np.sin(P)*np.cos(T),np.sin(P)*np.sin(T),np.cos(P)],1),P,T
def bola_r(d,semente,saia=1,detalhe=True):
    """raio da bola em cada direção: rasgos da colher, massa quebradiça, furinhos de ar e saia na base"""
    s=np.array([semente*7.13,semente*3.7,semente*1.9]); r=1+.05*fb(d*1.6+s,3); z=d[:,2]
    k=np.exp(-((z+.4)/.17)**2); a=np.arctan2(d[:,1],d[:,0]); anel=np.stack([np.cos(a),np.sin(a),z*0],1)
    r=r+saia*k*(.1+.1*n3(anel*2.3+s))
    if not detalhe: return r
    inc=(semente*1.7)%.9-.45; q=d.copy(); q[:,2]=z+inc*d[:,0]*.45; w=q+.1*np.stack([fb(q*2.1+s+9,3),fb(q*2.1+s+31,3),fb(q*2.1+s+57,3)],1)
    # rasgos: degraus que a colher deixa quando enrola a massa
    f=fb(w*np.array([1.5,1.5,5.2])+s,3,.45); deg=1-np.abs(np.clip(f*1.5,-1,1)); onde=liso(-.35,.35,n3(d*1.9+s+70))*liso(.98,.45,z)
    r=r-.075*onde*deg**4
    f2=fb(w*np.array([3.2,3.2,11])+s+5,3); r=r-.02*(.25+.75*onde)*(1-np.abs(np.clip(f2*1.6,-1,1)))**4
    q2=d*(1+.0*z[:,None]); r=r+.017*fb(q2*5+s,4,.5)+.003*fb(q2*30+s,2)
    r=r-.05*np.clip(n3(q2*11+s+3)-.42,0,1)-.05*np.clip(n3(q2*22+s+3)-.5,0,1)
    return r+saia*k*(.06*np.abs(fb(anel*6+q*np.array([1,1,5])+s,3))+.03*fb(q2*14+s,3))
def bola(nome,R,m,semente=1,saia=1,sub=(620,420)):
    nu,nv=sub; d,_,_=esfera(nu,nv); V=d*bola_r(d,semente,saia)[:,None]; piso=-.6+.03*n3(d*4+semente); V[:,2]=np.maximum(V[:,2],piso)
    o=malha(nome,V*R,nu,nv,m); o['sem']=semente; o['R']=R; return o
def calda(nome,b,m,larg=1.0,gotas=8,semente=3,saia=1):
    """calda grossa escorrendo por cima da bola b"""
    R=b['R']; nu,nv=420,150; rnd=random.Random(semente); d,P,T=esfera(nu,nv,1.); u=P
    e=.8+.09*np.sin(3*T+semente)+.05*np.sin(5*T+1)
    gota=np.zeros_like(T)
    for k in range(gotas):
        a=2*math.pi*(k+rnd.uniform(-.28,.28))/gotas; l=rnd.uniform(.15,.7); w=rnd.uniform(.1,.17); x=np.arctan2(np.sin(T-a),np.cos(T-a)); g=np.exp(-(np.abs(x)/w)**2.6); e=e+l*g; gota=np.maximum(gota,g*min(1,l*2))
    ph=np.maximum(.001,e*larg*u/u.max()); u=u/u.max(); d=np.stack([np.sin(ph)*np.cos(T),np.sin(ph)*np.sin(T),np.cos(ph)],1)
    esp=.07*np.sqrt(np.clip(1-u**9,0,1))+(.03+.045*gota)*np.exp(-((u-.9)/.075)**2)+.012*n3(d*3+semente)
    o=malha(nome,d*(bola_r(d,b['sem'],saia,False)+esp-.02)[:,None]*R,nu,nv,m); o.location=b.location; o.rotation_euler=b.rotation_euler; return o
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
def nata_p(u,t,R,H,gomos=7,voltas=3.3,tor=1.15,inf=0):
    """ponto do chantilly de bico estrela na altura u e no ângulo t"""
    fase=u*voltas*2*math.pi*(1+.22*u); env=(1-u)**.58*(1-.1*u); g=np.abs(np.cos(gomos*.5*(t+tor*u*2*math.pi*.6)+.25*np.sin(fase)))
    onda=1+.17*np.sin(fase-t*.0); r=R*env*onda*(.76+.3*g**.62)+inf
    x=r*np.cos(t); y=r*np.sin(t); z=H*u**.95+.075*R*np.sin(t-fase)*(1-u)
    V=np.stack([x+.1*R*u*u,y,z],1); return V*(1+(.012*fb(V*.9,3)+.004*fb(V*5,2))[:,None]*np.array([1,1,0]))
def grade_ut(nu,nv,a=0,b=1): U,T=np.meshgrid(np.linspace(a,b,nv),np.arange(nu)*2*math.pi/nu,indexing='ij'); return U.ravel(),T.ravel()
def chantilly(nome,R,H,m,**k):
    nu,nv=560,420; u,t=grade_ut(nu,nv,0,.999); return malha(nome,nata_p(u,t,R,H,**k),nu,nv,m,False)
def calda_nata(nome,R,H,m,gotas=9,semente=4,**k):
    """calda derramada sobre o chantilly, com fios que descem pelos gomos"""
    nu,nv=560,300; v,t=grade_ut(nu,nv); rnd=random.Random(semente); e=.43+.03*np.sin(3*t); go=np.zeros_like(t)
    for q in range(gotas):
        a=2*math.pi*(q+rnd.uniform(-.25,.25))/gotas; l=rnd.uniform(.08,.34); w=rnd.uniform(.12,.2); x=np.arctan2(np.sin(t-a),np.cos(t-a)); g=np.exp(-(np.abs(x)/w)**2.6); e=e+l*g; go=np.maximum(go,g)
    u=1-e*v; u=np.clip(u,0,.999); esp=.09*np.sqrt(np.clip(1-v**8,0,1))+.12*go*np.exp(-((v-.92)/.05)**2)-.03
    return malha(nome,nata_p(u,t,R,H,inf=esp,**k),nu,nv,m,True)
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
    nu,nv=200,420; a=np.tile(np.arange(nu)/nu,nv); z=np.repeat(np.linspace(0,1,nv),nu); h=(a+z*6)%1; rr=r*(1+.16*h**1.4)+.012*np.abs(np.sin(a*2*math.pi*7+z*46))**6+.012*np.abs(np.sin(a*2*math.pi*7-z*46))**6+.01*n3(np.stack([a*0+np.cos(a*6.283)*2,np.sin(a*6.283)*2,z*L*2],1))
    o=malha(nome,np.stack([rr*np.cos(6.2832*a),rr*np.sin(6.2832*a),L*z],1),nu,nv,m,False); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.2; return o

# ---------- picolé ----------
PW,PD,PH=2.35,1.05,8.6
def pic_sec(z,inf=0):
    """meia largura e meia espessura na altura z (0..PH)"""
    topo=PH-PW; w=PW
    if z>topo: w=PW*math.sqrt(max(0,1-((z-topo)/PW)**2))
    base=min(1,(max(0,z)/.6)); arr=math.sqrt(1-(1-base)**2) if base<1 else 1
    d=PD*(1 if z<PH-1.1 else math.sqrt(max(0,1-((z-(PH-1.1))/1.1)**2)))
    return (w*(.8+.2*arr)+inf)*(1 if w>0 else 0),(d*(.62+.38*arr)+inf)
def pic_ponto(z,t,inf=0,sulco=True):
    w,d=pic_sec(z,inf); c,s=math.cos(t),math.sin(t); e=.5
    x=w*math.copysign(abs(c)**e,c); y=d*math.copysign(abs(s)**(e+.14),s)
    if sulco and w>1.6 and 0.9<z<PH-1.9:
        k=min(1,(z-.9)/.5,(PH-1.9-z)/.5); y*=1-.24*k*sum(math.exp(-((x-x0)/.26)**2) for x0 in (-.95,0,.95) if 1)
    return Vector((x,y,z))
def pic_corpo(nome,m,z0=0,z1=PH,inf=0,onda=0,sem=1,sulco=True):
    nu,nv=360,220; vs=[]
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
        z=-4.3+(.62*(1-math.cos(math.pi/2*j/24)) if j<24 else .62+5.88*(j-24)/(nv-25)); w=.62
        if z<-4.3+.62: w=.62*math.sqrt(max(0.0001,1-((-4.3+.62-z)/.62)**2))
        for i in range(nu):
            t=6.2832*i/nu; c,s=math.cos(t),math.sin(t); vs.append((w*math.copysign(abs(c)**.4,c),.15*math.copysign(abs(s)**.5,s),z))
    f=grade(nu,nv); f.append(tuple(range(nu))[::-1]); return obj(nome,vs,f,m)
def castanhas_pic(nome,m,n=70,z0=3.4,sem=4,tam=.2,inf=.2):
    """pedaços espalhados pela frente toda, de tamanhos misturados"""
    r=random.Random(sem); G=[[],[],[]]
    while sum(map(len,G))<n*2:
        z=r.uniform(z0,PH-.1); x=r.uniform(-1,1); w=pic_sec(z,inf)[0]; t=math.pi+math.acos(max(-1,min(1,-math.copysign(abs(x)**2,x)))); p=pic_ponto(z,t,inf-.03)
        if r.random()<.12: p=pic_ponto(z,r.uniform(0,6.28),inf-.03)
        G[r.choice((0,1,1,2,2,2))].append((p,None))
    o=[pedacos(nome+str(k),g,m,tam*f,sem+k) for k,(g,f) in enumerate(zip(G,(1.15,.8,.45)))]
    for x in o[1:]: x.parent=o[0]
    return o[0]
def morde(objs,miolo=None,sem=2,c=(1.75,0,PH-.55),R=1.55):
    """mordida no canto de cima: o recheio fica um fio mais alto que a casquinha"""
    for k,o in enumerate(objs):
        r=random.Random(sem); d,_,_=esfera(180,120); V=[]
        rr=1e9*np.ones(len(d))
        base=np.array(c); S=[(base,R)]+[(base+np.array([R*.92*math.cos(a),0,R*.92*math.sin(a)]),R*r.uniform(.36,.46)) for a in np.linspace(math.radians(150),math.radians(305),6)]
        # superfície da união das esferas vista do centro
        rr=np.full(len(d),R,'f4')
        for p,q in S[1:]:
            v=p-base; b=d@v; D=b*b-(v@v)+q*q; rr=np.where(D>0,np.maximum(rr,b+np.sqrt(np.maximum(D,0))),rr)
        rr=rr+.05*fb(d*3.5+sem,3)+.035*fb(d*11+sem,3)-(.035 if k==0 else 0)
        V=d*rr[:,None]; V[:,1]*=1.75; V=V+base+np.array([0,-1.25,0]); cor=malha('corte',V,180,120,miolo if k==0 and miolo else o.data.materials[0]); f0=[tuple(range(180)),tuple(119*180+i for i in range(180))]
        import bmesh; bm=bmesh.new(); bm.from_mesh(cor.data); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(cor.data); bm.free()
        m=o.modifiers.new('b','BOOLEAN'); m.operation='DIFFERENCE'; m.object=cor; m.solver='EXACT'; m.material_mode='TRANSFER'
        bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; bpy.data.objects.remove(cor)
    return objs
def orvalho(nome,m,n=90,sem=5,inf=0,z0=.3,z1=PH-.3):
    """gotinhas de água na superfície do gelo"""
    r=random.Random(sem); Vs=[];Fs=[]; nu,nv=14,8; b=0
    for _ in range(n):
        z=r.uniform(z0,z1); x=r.uniform(-1,1); t=math.pi+math.acos(max(-1,min(1,-math.copysign(abs(x)**2,x)))); p=pic_ponto(z,t,inf); p2=pic_ponto(z,t+.02,inf); tg=(p2-p).normalized(); nn=tg.cross(Vector((0,0,1))).normalized()
        R=r.choice((.035,.045,.05,.07,.1))*r.uniform(.8,1.2)
        for j in range(nv):
            f=math.pi/2*j/(nv-1)
            for i in range(nu): a=6.2832*i/nu; q=R*math.cos(f); Vs.append(p+tg*(q*math.cos(a))+Vector((0,0,1))*(q*math.sin(a)*(1.15 if math.sin(a)<0 else 1))+nn*(R*.55*math.sin(f)-.01))
        Fs+=[tuple(x+b for x in f) for f in grade(nu,nv)]; b+=nu*nv
    return obj(nome,Vs,Fs,m)
def suave(perfil,n=8):
    """perfil com cantos arredondados (Catmull-Rom)"""
    P=[Vector(p) for p in perfil]; o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]; m1=(c-a)/2; m2=(d-b)/2; L=(c-b).length; m1=m1.normalized()*min(m1.length,L) if m1.length else m1; m2=m2.normalized()*min(m2.length,L) if m2.length else m2
        for k in range(n): t=k/n; o.append(tuple(b*(2*t**3-3*t*t+1)+m1*(t**3-2*t*t+t)+c*(-2*t**3+3*t*t)+m2*(t**3-t*t)))
    return o+[tuple(P[-1])]
def render(arq):
    s=bpy.context.scene; s.render.filepath=arq; bpy.ops.render.render(write_still=True)
