"""Casa em corte (sobrado com laje) renderizada no Cycles, uma imagem por circuito de luz.
Uso: python casa.py <pasta_saida> [largura] [amostras] [circuito|todos|prova]
"""
import bpy, math, sys, os, json, random
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
OUT=sys.argv[1]; LARG=int(sys.argv[2]) if len(sys.argv)>2 else 700
AM=int(sys.argv[3]) if len(sys.argv)>3 else 32; QUAL=sys.argv[4] if len(sys.argv)>4 else 'prova'
os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection
random.seed(4)
def hexc(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)+(1,)
_m={}
def mat(cor,rug=.6,metal=0,trans=0,nome=None):
    k=(cor,rug,metal,trans)
    if k in _m: return _m[k]
    m=bpy.data.materials.new(nome or cor); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=hexc(cor)
    b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=metal
    b.inputs['Transmission Weight'].default_value=trans
    _m[k]=m; return m
def ladrilho(c1,c2,junta,w,h,rug=.3,off=0,vert=False,var=.0):
    k=('lad',c1,c2,junta,w,h,off,vert)
    if k in _m: return _m[k]
    m=bpy.data.materials.new('lad'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=n['Principled BSDF']; g=n.new('ShaderNodeNewGeometry'); br=n.new('ShaderNodeTexBrick')
    mp=n.new('ShaderNodeMapping'); 
    if vert: mp.inputs['Rotation'].default_value=(math.pi/2,0,0)
    l.new(g.outputs['Position'],mp.inputs['Vector']); l.new(mp.outputs['Vector'],br.inputs['Vector'])
    br.inputs['Color1'].default_value=hexc(c1); br.inputs['Color2'].default_value=hexc(c2); br.inputs['Mortar'].default_value=hexc(junta)
    br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=w; br.inputs['Row Height'].default_value=h
    br.inputs['Mortar Size'].default_value=.008; br.offset=off
    l.new(br.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rug
    _m[k]=m; return m
def usa(o,m,bev=0,seg=3):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev:
        d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=seg; d.limit_method='ANGLE'
        for p in o.data.polygons: p.use_smooth=True
        w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True
    return o
def cx(x0,x1,y0,y1,z0,z1,m,bev=.01,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)); o=bpy.context.object
    o.scale=(abs(x1-x0),abs(y1-y0),abs(z1-z0)); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot: o.rotation_euler=rot
    return usa(o,m,bev)
def cil(x,y,z0,z1,r,m,r2=None,rot=None,v=40,bev=0):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=z1-z0,location=(x,y,(z0+z1)/2)); o=bpy.context.object
    if rot: o.rotation_euler=rot
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    usa(o,m)
    if bev: d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=3
    return o
def bola(x,y,z,r,m,s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=(x,y,z)); o=bpy.context.object; o.scale=s
    for p in o.data.polygons: p.use_smooth=True
    return usa(o,m)
def fio(pts,r,m,suave=True):
    cu=bpy.data.curves.new('fio','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3
    if suave:
        sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
        for p,q in zip(sp.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    else:
        sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for p,q in zip(sp.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new('fio',cu); C.objects.link(o); cu.materials.append(m); return o
def catenaria(a,b,q,n=9):
    a,b=Vector(a),Vector(b); return [tuple(a.lerp(b,i/(n-1))-Vector((0,0,q*4*(i/(n-1))*(1-i/(n-1))))) for i in range(n)]
# --- luz por circuito
LUZ={}
def ponto(c,x,y,z,w,cor=(1,.66,.34),r=.06):
    d=bpy.data.lights.new(c,'POINT'); d.energy=w; d.color=cor; d.shadow_soft_size=r
    o=bpy.data.objects.new(c,d); o.location=(x,y,z); C.objects.link(o); LUZ.setdefault(c,[]).append(('l',d,w)); return o
def brilho(c,forca,cor=(1,.72,.42)):
    m=bpy.data.materials.new('em_'+c); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc('#efe9dd'); b.inputs['Emission Color'].default_value=(*cor,1); b.inputs['Emission Strength'].default_value=forca
    LUZ.setdefault(c,[]).append(('m',b.inputs['Emission Strength'],forca)); return m
# paleta
PAR=mat('#f1ece2',.85); EXT=mat('#d4543a',.8); LAJE=mat('#c9c5bd',.9); BR=mat('#f6f5f1',.35); PT=mat('#1c1f2a',.35)
INOX=mat('#c9ccd0',.28,1); MAD=mat('#a56a3c',.5); MADE=mat('#6d4427',.5); VID=mat('#e8f4f6',.03,0,1)
P=3.0; W=7.4; D=4.1; H=2.75; E=.14
def y_(v): return v
# terreno e calçada
cx(-2.6,W+1.0,-1.9,P+1.0,-.34,-.14,mat('#8d8b87',.95),.05)
cx(-2.55,W+.95,-1.85,P+.95,-.14,-.08,ladrilho('#b9b4aa','#a9a49b','#7d7a74',.5,.5,.9,.5),.02)
cx(-E,W+E,-.02,P+E,-.08,0,LAJE,.01)
# pisos, lajes
MADP=ladrilho('#b77f4c','#a9713f','#5c3a20',1.1,.16,.4,.45)
cx(0,D,0,P,0,.02,ladrilho('#d9cdb9','#d3c6b0','#b3a68f',.55,.55,.25),0)
cx(D,W,0,P,0,.02,ladrilho('#e8e6e0','#3c5f8a','#cfccc4',.3,.3,.25),0)
cx(-E,W+E,-.02,P+E,H,H+.2,PAR,.01); cx(0,D,0,P,H+.2,H+.22,MADP,0); cx(D,W,0,P,H+.2,H+.22,ladrilho('#dfe7e6','#cfdcdb','#b6c2c1',.3,.3,.2),0)
Z2=H+.22; ZL=Z2+H
cx(-E-.12,W+E+.12,-.14,P+E+.12,ZL,ZL+.2,PAR,.015); cx(-E,W+E,0,P+E,ZL+.2,ZL+.22,ladrilho('#b4573a','#a94f34','#8a7a6c',.24,.24,.7),0)
ZT=ZL+.22
# paredes
for z,h in((0,H),(Z2-.02,H+.02)):
    cx(-E,W+E,P,P+E,z,z+h,PAR,.004); cx(W,W+E,0,P,z,z+h,PAR,.004); cx(D-E/2,D+E/2,0,P,z,z+h,PAR,.004)
    cx(-E+.02,0,0,P,z,z+h,PAR,.004)
# casca externa colorida (esquerda e fundos)
cx(-E-.02,-E+.03,-.02,P+E,-.08,ZL,EXT,.004); cx(-E,W+E,P+E,P+E+.03,-.08,ZL,EXT,.004); cx(W+E,W+E+.03,-.02,P+E,-.08,ZL,EXT,.004)
cx(-E-.03,W+E+.03,-.03,P+E+.03,H+.03,H+.19,BR,.004)
# azulejos
cx(D+E/2,W,P-.012,P,0+.02,1.55,ladrilho('#f4f2ec','#eceae2','#c7c3b8',.2,.1,.15,.5,True),0)
AZ=ladrilho('#3f8f95','#4a9da2','#d8dedd',.15,.15,.12,0,True); cx(D+E/2,W,P-.012,P,Z2,Z2+2.1,AZ,0)
# ---------- SALA
def janela(x0,x1,z0,z1,y=P):
    cx(x0,x1,y-.05,y+.01,z0,z1,BR,.01); cx(x0+.06,x1-.06,y-.06,y-.02,z0+.06,z1-.06,mat('#22355f',.08),0)
    cx((x0+x1)/2-.02,(x0+x1)/2+.02,y-.07,y,z0,z1,BR,.004)
c='sala'
TEC=mat('#2c6e6a',.95); 
cx(1.35,3.45,1.75,2.7,.12,.45,TEC,.06); cx(1.35,3.45,2.5,2.85,.2,.95,TEC,.09)
cx(1.2,1.45,1.75,2.8,.12,.66,TEC,.07); cx(3.35,3.6,1.75,2.8,.12,.66,TEC,.07)
for x in(1.47,2.41): cx(x,x+.92,1.72,2.55,.42,.6,TEC,.06)
cx(1.6,2.0,2.25,2.42,.6,.98,mat('#f0b429',.9),.07,(-.25,.1,.1)); cx(2.85,3.22,2.25,2.42,.6,.95,mat('#e9e2d3',.9),.07,(-.25,-.12,-.1))
cx(.9,3.7,.45,1.9,.02,.04,mat('#e3d6bd',1),.01); cx(1.05,3.55,.6,1.75,.04,.045,mat('#c8553b',1),0); cx(1.2,3.4,.72,1.62,.045,.05,mat('#e3d6bd',1),0)
cil(2.35,1.15,.33,.37,.42,MAD,bev=.01); [cil(2.35+.26*math.cos(a),1.15+.26*math.sin(a),.05,.34,.02,MADE) for a in(0.5,2.6,4.7)]
cil(2.45,1.1,.37,.47,.045,BR); cx(2.1,2.36,1.1,1.3,.37,.4,mat('#2d5fc4',.6),.005,(0,0,.3))
fio([(2.4,1.35,H),(2.4,1.35,2.12)],.008,PT); cil(2.4,1.35,1.88,2.14,.26,mat('#d8b27a',.8),.07); bola(2.4,1.35,1.92,.075,brilho(c,26)); ponto(c,2.4,1.35,1.82,80)
# quadro de luz na parede da sala
cx(3.05,3.62,P-.07,P,1.32,2.02,BR,.015); cx(3.1,3.57,P-.085,P-.06,1.37,1.97,mat('#dfe2e4',.3),.006)
for i in range(7): cx(3.14+i*.058,3.185+i*.058,P-.115,P-.08,1.58,1.76,mat('#fafafa',.3),.004); cx(3.15+i*.058,3.175+i*.058,P-.135,P-.11,1.67,1.72,PT,.003)
# moldura e planta
cx(1.2,1.95,P-.04,P,1.35,2.0,MADE,.008); cx(1.25,1.9,P-.05,P-.03,1.4,1.95,mat('#e8dcc2',.9),0); bola(1.58,P-.045,1.68,.15,mat('#d4543a',.9),(1,.05,1)); cx(1.25,1.9,P-.056,P-.045,1.4,1.55,mat('#2c6e6a',.9),0)
def planta(x,y,z,esc=1,n=11):
    cil(x,y,z,z+.3*esc,.13*esc,mat('#b9562f',.9),.17*esc,bev=.01); V=mat('#3f7d3a',.6)
    for i in range(n):
        a=i*2.4; r=(.18+.2*random.random())*esc; h=(.5+.5*random.random())*esc
        o=bola(x+math.cos(a)*r,y+math.sin(a)*r,z+.3*esc+h*.6,.16*esc,V,(.42,.08,1.25)); o.rotation_euler=(0,.55*math.cos(a)*1.0,a)
        fio([(x,y,z+.28*esc),(x+math.cos(a)*r*.6,y+math.sin(a)*r*.6,z+.3*esc+h*.35),(x+math.cos(a)*r,y+math.sin(a)*r,z+.3*esc+h*.6)],.008*esc,V)
planta(3.75,.45,.02,.75)
# ---------- COZINHA
c='cozinha'; AR=mat('#e7b23c',.45); PIA=mat('#e9e7e2',.25)
x0=5.2
cx(x0,W,P-.62,P,.1,.86,AR,.008); cx(x0,W,P-.66,P,.86,.91,PIA,.008); cx(x0,W,P-.58,P-.02,.02,.1,PT,0)
for i in range(4): cx(x0+.02+i*.55,x0+.53+i*.55,P-.64,P-.6,.13,.83,AR,.012); cx(x0+.2+i*.55,x0+.35+i*.55,P-.665,P-.64,.74,.76,INOX,.003)
cx(5.95,7.3,P-.36,P,1.62,2.3,AR,.01)
for i in range(3): cx(5.97+i*.445,6.395+i*.445,P-.385,P-.35,1.64,2.28,AR,.012)
# geladeira
cx(4.72,5.17,P-.7,P-.05,.05,1.0,mat('#e6e8ea',.22),.04); cx(4.72,5.17,P-.7,P-.05,1.02,1.78,mat('#e6e8ea',.22),.04); cx(4.77,4.8,P-.75,P-.7,.6,.95,INOX,.005); cx(4.77,4.8,P-.75,P-.7,1.08,1.4,INOX,.005)
# fogão, micro-ondas, filtro de barro
cx(5.76,6.29,P-.68,P-.02,.05,.93,mat('#f3f3f1',.25),.012); cx(5.82,6.23,P-.695,P-.67,.2,.62,PT,.01); [cil(5.86+i*.085,P-.7,.76,.78,.022,PT,rot=(math.pi/2,0,0)) for i in range(5)]
for a,b in((5.9,.5),(6.15,.5),(5.9,.22),(6.15,.22)): cil(a,P-b,.93,.95,.08,PT)
cil(5.9,P-.24,.95,1.12,.1,INOX); 
cx(6.75,7.2,P-.42,P-.05,.92,1.2,mat('#23262e',.3),.012); cx(6.78,7.06,P-.43,P-.41,.95,1.17,mat('#0f1118',.1),.004)
cil(6.5,P-.3,.91,1.16,.1,mat('#c4683a',.8),.12); cil(6.5,P-.3,1.16,1.4,.12,mat('#c4683a',.8),.1); cil(6.5,P-.3,1.4,1.44,.12,mat('#c4683a',.8),.05); cil(6.5,P-.42,.97,.99,.02,BR,rot=(math.pi/2,0,0))
# tomadas na bancada
for tx in(6.92,5.35):
    cx(tx-.06,tx+.06,P-.022,P-.008,1.27,1.35 if 0 else 1.45,BR,.006); [cx(tx-.035,tx+.035,P-.027,P-.018,tz-.03,tz+.03,mat('#e4e5e6',.35),.012) for tz in(1.32,1.4)]; [cil(tx+a,P-.029,tz-.001,tz+.001,.0055,PT,rot=(math.pi/2,0,0)) for tz in(1.32,1.4) for a in(-.016,0,.016)]
# mesa
cil(6.05,1.0,.72,.76,.52,MAD,bev=.012); cil(6.05,1.0,.02,.72,.05,MADE); cil(6.05,1.0,.02,.05,.26,MADE)
for a in(.4,2.4,4.4):
    x,y=6.05+.72*math.cos(a),1.0+.62*math.sin(a); cil(x,y,.43,.47,.18,mat('#2d5fc4',.5),bev=.01); [cil(x+.11*math.cos(b),y+.11*math.sin(b),.02,.44,.014,PT) for b in(0,1.57,3.14,4.71)]
cil(6.05,1.0,.76,.81,.12,BR,.19); [bola(6.05+dx,1.0+dy,.86,.055,mat(k,.4)) for dx,dy,k in((-.06,0,'#d8392b'),(.06,.03,'#e98a1f'),(0,-.07,'#6fa53a'))]
fio([(6.05,1.0,H),(6.05,1.0,1.98)],.008,PT); cil(6.05,1.0,1.78,2.0,.21,mat('#d4543a',.35),.05); bola(6.05,1.0,1.8,.07,brilho(c,26)); ponto(c,6.05,1.0,1.7,62)
cx(6.0,7.3,P-.3,P-.26,1.6,1.62,brilho(c,7),0)
# ---------- QUARTO
c='quarto'; z=Z2
cx(1.75,3.75,1.2,2.85,z+.05,z+.3,MADE,.02); cx(1.78,3.72,1.15,2.8,z+.3,z+.52,BR,.07); cx(1.65,3.85,2.84,2.95,z,z+1.15,MADE,.03)
cx(1.74,3.76,1.1,2.2,z+.36,z+.57,mat('#3a5da8',.95),.07); cx(1.72,3.78,1.95,2.25,z+.42,z+.6,mat('#e6d9bf',.95),.06)
for x in(1.9,2.85): cx(x,x+.75,2.38,2.76,z+.52,z+.7,mat('#fbf9f4',.95),.08,(.25,0,0))
cx(1.2,1.6,2.45,2.85,z,z+.5,MAD,.015); cil(1.4,2.63,z+.5,z+.75,.045,BR); cil(1.4,2.63,z+.72,z+.95,.16,brilho(c,5),.1); ponto(c,1.4,2.55,z+.86,10)
janela(2.1,3.35,z+1.35,z+2.2)
for a in(1.95,3.38): cx(a,a+.16,P-.12,P-.06,z+1.1,z+2.35,mat('#e6d9bf',.95),.03)
cx(1.85,3.6,P-.11,P-.09,z+2.35,z+2.38,INOX,0)
# ventilador de teto
fio([(2.3,1.3,ZL),(2.3,1.3,z+2.4)],.018,BR); cil(2.3,1.3,z+2.28,z+2.42,.11,BR,bev=.02); bola(2.3,1.3,z+2.24,.13,brilho(c,12),(1,1,.62)); ponto(c,2.3,1.3,z+2.08,62)
for i in range(3):
    a=i*2.094+.35; o=cx(2.3+math.cos(a)*.44-.33,2.3+math.cos(a)*.44+.33,1.3+math.sin(a)*.44-.075,1.3+math.sin(a)*.44+.075,z+2.345,z+2.36,MAD,.004); o.rotation_euler=(.12,0,a)
cx(.95,3.4,.35,1.05,z+.0,z+.02,mat('#d9cbb0',1),.008)
# ar-condicionado (na divisória, à direita)
cx(D-.32,D-.07,.7,1.65,z+1.95,z+2.27,BR,.05)
# ---------- BANHEIRO
c='banheiro'
cx(4.75,5.4,P-.5,P-.05,z+.55,z+.85,MAD,.012); cx(4.72,5.43,P-.53,P-.03,z+.85,z+.9,PIA,.01); cil(5.07,P-.28,z+.9,z+1.0,.14,BR,.2,bev=.01); fio([(5.07,P-.07,z+.9),(5.07,P-.08,z+1.18),(5.07,P-.22,z+1.18)],.014,INOX)
cx(4.78,5.38,P-.04,P-.01,z+1.2,z+1.95,mat('#dfe9ee',.02,1),.01); cx(4.8,5.36,P-.1,P-.03,z+2.0,z+2.06,brilho(c,16,(1,.86,.68)),.01); ponto(c,5.08,2.4,z+2.0,20,(1,.8,.58))
cx(5.55,5.95,P-.24,P-.03,z+.38,z+.82,BR,.04); cil(5.75,P-.42,z,z+.4,.13,BR,.2,bev=.02); cil(5.75,P-.44,z+.4,z+.44,.21,BR,bev=.015)
# box com chuveiro elétrico
cx(6.13,6.15,1.15,P,z,z+2.0,VID,0); cx(6.12,6.16,1.15,1.18,z,z+2.02,INOX,.004); cx(6.12,6.16,1.15,P,z+2.0,z+2.03,INOX,.004); cx(6.1,W,1.05,1.15,z,z+.06,PIA,.01)
fio([(6.8,P-.0,z+1.95),(6.8,P-.4,z+2.00)],.018,BR); cil(6.8,P-.45,z+1.86,z+2.03,.16,BR,.08,bev=.015); cil(6.8,P-.45,z+1.83,z+1.86,.15,mat('#aeb6bb',.4)); fio([(6.86,P-.35,z+2.01),(6.98,P-.1,z+2.18),(6.98,P-.01,z+2.13)],.01,mat('#2a62d8',.4)); fio([(6.84,P-.35,z+2.02),(6.94,P-.12,z+2.22),(6.95,P-.01,z+2.16)],.01,mat('#d8362a',.4))
cil(6.8,P-.03,z+1.15,z+1.17,.04,INOX,rot=(math.pi/2,0,0)); cx(6.45,6.6,P-.1,P-.01,z+1.2,z+1.23,INOX,.004); cil(6.52,P-.06,z+1.23,z+1.4,.03,mat('#e7b23c',.4))
ponto(c,5.6,1.3,z+2.45,48,(1,.8,.58)); cil(5.6,1.3,ZL-.06,ZL-.0,.16,brilho(c,14,(1,.86,.68)))
cx(5.0,5.9,1.0,1.6,z,z+.025,mat('#f2efe6',1),.01); cx(7.32,7.36,.4,.9,z+1.0,z+1.6,mat('#e9e2d3',1),.015)
# ---------- LAJE
c='laje'; z=ZT
for a in((-E-.1,W+E+.1,P+.02,P+E+.1),(W+.02,W+E+.1,0,P)): cx(*a,z,z+.62,PAR,.015)
cx(-E-.1,0,0,P,z,z+.62,PAR,.015); cx(-E-.13,-E-.09,-.1,P+E+.1,z-.2,z+.62,EXT,.005)
# caixa d'água sobre base
cx(.35,1.65,1.7,2.85,z,z+.75,PAR,.01); AZC=mat('#2b6fc9',.45); cil(1.0,2.27,z+.75,z+1.4,.5,AZC,.6,bev=.02); cil(1.0,2.27,z+1.4,z+1.47,.64,AZC,.62,bev=.02); cil(1.0,2.27,z+1.47,z+1.58,.6,AZC,.2,bev=.02)
for i in range(3): bpy.ops.mesh.primitive_torus_add(location=(1.0,2.27,z+.9+i*.17),major_radius=.525+i*.025,minor_radius=.014); usa(bpy.context.object,AZC)
# churrasqueira
TJ=ladrilho('#b5533a','#a64a33','#d3cabb',.2,.07,.85,.5,True); cx(6.35,7.2,2.2,P,z,z+.85,TJ,.008); cx(6.3,7.25,2.15,P,z+.85,z+.9,PIA,.008)
cx(6.35,6.45,2.25,P,z+.9,z+1.45,TJ,.004); cx(7.1,7.2,2.25,P,z+.9,z+1.45,TJ,.004); cx(6.35,7.2,P-.1,P,z+.9,z+1.45,TJ,.004); cx(6.3,7.25,2.2,P,z+1.45,z+1.55,TJ,.01); cx(6.55,7.0,2.45,P,z+1.55,z+2.35,TJ,.008); cx(6.5,7.05,2.4,P,z+2.35,z+2.42,PIA,.01)
cx(6.45,7.1,2.3,P-.1,z+.93,z+1.0,brilho(c,2.5,(1,.22,.04)),.01); [fio([(6.45,2.3+i*.09,z+1.14),(7.1,2.3+i*.09,z+1.14)],.007,INOX) for i in range(6)]; ponto(c,6.78,2.45,z+1.08,3,(1,.3,.08))
# mesa e cadeiras de plástico
PL=mat('#f4f4f0',.35); cx(3.6,4.7,1.15,2.05,z+.68,z+.72,PL,.02); [cx(a,a+.05,b,b+.05,z,z+.68,PL,.01) for a in(3.66,4.59) for b in(1.2,1.94)]
def cadeira(x,y,a):
    os_=[cx(x-.2,x+.2,y-.2,y+.2,z+.4,z+.43,PL,.02),cx(x-.2,x+.2,y+.17,y+.2,z+.43,z+.82,PL,.02)]+[cx(x+i*.18-.015,x+i*.18+.015,y+j*.18-.015,y+j*.18+.015,z,z+.4,PL,.004) for i in(-1,1) for j in(-1,1)]
    for o in os_:
        v=o.location-Vector((x,y,0)); v.rotate(__import__('mathutils').Euler((0,0,a))); o.location=v+Vector((x,y,0)); o.rotation_euler=(0,0,a)
cadeira(3.3,1.6,1.4); cadeira(5.02,1.55,-1.7); cadeira(4.2,2.4,.1)
cil(4.0,1.5,z+.72,z+.98,.035,mat('#7a4a1c',.2),.03); cil(4.35,1.7,z+.72,z+.76,.16,BR,.18)
planta(5.7,2.65,z,.85); planta(2.2,2.65,z,.8)
# postes e cordão de lâmpadas
for p in((.0,.12),(W,.12),(2.0,P+.05),(5.85,P+.05)): cx(p[0]-.025,p[0]+.025,p[1]-.025,p[1]+.025,z,z+2.35,MADE,.004)
LB=brilho(c,60)
for a,b,n in(((0,.12,z+2.3),(5.85,P+.05,z+2.3),10),((2.0,P+.05,z+2.3),(W,.12,z+2.3),9)):
    ps=catenaria(a,b,.42,n*2+1); fio(ps,.009,PT)
    for i,p in enumerate(ps[1:-1:2]): cil(p[0],p[1],p[2]-.08,p[2],.02,PT); bola(p[0],p[1],p[2]-.12,.05,LB); (i%2==0) and ponto(c,p[0],p[1],p[2]-.2,11)
# ---------- FACHADA E RUA
c='fachada'
cx(-E-.06,-E-.0,.35,1.2,0,2.1,mat('#e9e4d8',.5),.01); cx(-E-.09,-E-.03,.42,1.13,0,2.03,MAD,.012); cil(-E-.12,.52,1.0,1.03,.03,INOX)
cx(-E-.35,-E,.25,1.3,-.08,-.0,LAJE,.01)
cx(-E-.05,-E,1.65,2.6,1.05,1.95,BR,.01); cx(-E-.06,-E-.03,1.71,2.54,1.11,1.89,mat('#22355f',.08),0); cx(-E-.07,-E,2.1,2.14,1.05,1.95,BR,0)
cx(-E-.05,-E,1.1,2.1,Z2+.95,Z2+1.95,BR,.01); cx(-E-.06,-E-.03,1.16,2.04,Z2+1.01,Z2+1.89,mat('#22355f',.08),0); cx(-E-.07,-E,1.58,1.62,Z2+.95,Z2+1.95,BR,0)
cx(-E-.16,-E-.02,.08,.28,1.72,1.98,PT,.01); cx(-E-.15,-E-.03,.1,.26,1.75,1.95,brilho(c,18),.005); ponto(c,-E-.34,.18,1.8,22)
# medidor
cx(-E-.15,-E-.0,2.72,3.0,1.2,1.65,mat('#9aa1a6',.5),.015)
# poste de concreto
px,py=-1.75,2.4
cil(px,py,-.1,8.0,.13,mat('#a9a7a2',.95),.085); cx(px-.7,px+.7,py-.05,py+.05,7.35,7.45,MADE,.01); [cil(px+a,py,7.45,7.58,.035,mat('#7b4a33',.3)) for a in(-.6,-.2,.2,.6)]
fio([(px,py,6.3),(px+.05,py-.5,6.6),(px+.08,py-1.05,6.62)],.03,INOX); cx(px-.04,px+.2,py-1.4,py-.95,6.54,6.63,mat('#c9ccd0',.4),.03); cx(px,px+.16,py-1.36,py-1.0,6.525,6.545,brilho(c,40,(1,.8,.55)),0)
d=ponto(c,px+.08,py-1.2,6.35,170,(1,.76,.48),.12)
fio(catenaria((px,py,7.0),(-E-.05,2.85,ZL-.35),.35),.014,PT); fio(catenaria((px,py,6.9),(-E-.05,2.87,ZL-.42),.4),.011,PT); fio([(-E-.05,2.86,ZL-.4),(-E-.05,2.86,1.65)],.022,mat('#d9d9d6',.5),False)
planta(-.75,.1,-.08,.95); planta(-.8,1.55,-.08,.8)
# ---------- mundo, lua, câmera
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; BG=w.node_tree.nodes['Background']; BG.inputs[0].default_value=(.10,.17,.42,1)
sd=bpy.data.lights.new('lua','SUN'); sd.angle=.06; sd.color=(.55,.7,1); so=bpy.data.objects.new('lua',sd); so.rotation_euler=(math.radians(48),0,math.radians(-38)); C.objects.link(so)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co
alvo=Vector((3.12,1.0,3.75)); dirc=Vector((-.29,-1,.2)).normalized(); co.location=alvo+dirc*34; co.rotation_euler=(-dirc).to_track_quat('-Z','Y').to_euler()
cam.sensor_width=36; S.render.resolution_x=LARG; S.render.resolution_y=int(LARG*1.0); cam.lens=36*34/12.1
S.render.engine='CYCLES'; S.cycles.samples=AM; S.cycles.use_denoising=True; S.cycles.max_bounces=7; S.cycles.sample_clamp_indirect=4; S.render.film_transparent=True
S.view_settings.view_transform='Standard'
def liga(q):
    for k,v in LUZ.items():
        for t,o,f in v:
            f=f if (q=='prova' or q==k) else 0
            if t=='l': o.energy=f
            else: o.default_value=f
    n=q in('noite','prova'); BG.inputs[1].default_value=.30 if n else 0; sd.energy=.55 if n else 0
R={'quarto':((0,D),(Z2,ZL)),'banheiro':((D,W),(Z2,ZL)),'sala':((0,D),(0,H)),'cozinha':((D,W),(0,H)),'laje':((0,W),(ZL+.2,ZL+2.6)),'fachada':((-2.2,-.1),(0,7.4))}
bpy.context.view_layer.update(); J={}
for k,((a,b),(z0,z1)) in R.items():
    v=[world_to_camera_view(S,co,Vector(p)) for p in((a,0,z0),(b,0,z0),(b,0,z1),(a,0,z1))]; J[k]=[[round(p.x,4),round(1-p.y,4)] for p in v]
json.dump(J,open(OUT+'/areas.json','w'))
PERTO={'quadro':((3.3,3,1.62),(.12,-1,.03),1.25),'chuveiro':((6.72,2.7,Z2+1.62),(-.1,-1,-.12),1.55),'ventilador':((2.35,1.6,Z2+1.75),(-.25,-1,-.1),3.6),'tomada':((6.72,2.95,1.22),(-.2,-1,.12),1.35),'laje':((3.9,1.6,ZT+1.35),(-.2,-1,.16),5.6),'ar':((3.2,1.9,Z2+1.55),(-.75,-1,-.02),3.6),'rua':((-.75,1.2,4.6),(-.75,-1,-.12),6.4)}
if QUAL.startswith('perto'):
    liga('prova'); S.view_settings.view_transform='AgX'; S.render.image_settings.file_format='PNG'; S.render.film_transparent=False
    S.render.resolution_y=int(LARG*.8); 
    for k,(a,d,larg) in PERTO.items():
        if ':' in QUAL and QUAL.split(':')[1]!=k: continue
        a=Vector(a); d=Vector(d).normalized(); dist=2.2 if k in('quadro','chuveiro') else 7; co.location=a+d*dist; co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cam.lens=36*dist/larg
        S.render.filepath=f'{OUT}/perto-{k}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
for q in ([QUAL] if QUAL!='todos' else ['noite']+list(R)):
    liga(q)
    if q=='prova': S.view_settings.view_transform='AgX'; S.render.image_settings.file_format='PNG'; S.render.filepath=OUT+'/prova.png'
    else:
        S.view_settings.view_transform='Raw'; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=f'{OUT}/{q}.exr'
    bpy.ops.render.render(write_still=True)
