"""Disjuntor de perto, ligado e desligado. Uso: python disjuntor.py <saida> [largura] [amostras]"""
import sys,bpy,math
OUT=sys.argv[1]; L=int(sys.argv[2]); A=int(sys.argv[3])
src=open(__file__.replace('disjuntor','casa')).read().split('# --- luz por circuito')[0]
sys.argv=['x',OUT,str(L),str(A)]; exec(src)
from mathutils import Vector
INOX=mat('#c9ccd0',.28,1); BC=mat('#f4f4f1',.32); CZ=mat('#d5d9dc',.35); AZ=mat('#2a62d8',.35); ESC=mat('#20263a',.4); VM=mat('#d8362a',.35)
def txt(t,x,z,tam,m,y=-1.262):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=tam; c.align_x='CENTER'; c.extrude=.001; o=bpy.data.objects.new('t',c); o.location=(x,y,z); o.rotation_euler=(math.pi/2,0,0); C.objects.link(o); c.materials.append(m); return o
cx(-9,9,.35,.5,-7,7,mat('#ffc021',.9),0)
cx(-9,9,.1,.2,-.55,.55,INOX,.01); cx(-9,9,-.02,.2,.48,.55,INOX,.01); cx(-9,9,-.02,.2,-.55,-.48,INOX,.01)
AL=[]
for i in(-1,0,1):
    x=i*1.09
    cx(x-.525,x+.525,-.75,.1,-2.1,2.1,BC,.05); cx(x-.525,x+.525,-1.25,-.6,-1.0,1.0,BC,.05)
    cx(x-.24,x+.24,-1.27,-1.2,-.5,.42,ESC,.03)
    for z in(1.62,-1.62): cil(x,-.76,z-.02,z+.02,.2,ESC,rot=(math.pi/2,0,0)); cil(x,-.775,z-.02,z+.02,.17,INOX,rot=(math.pi/2,0,0)); cx(x-.15,x+.15,-.805,-.79,z-.02,z+.02,ESC,0,(0,.5+i,0))
    txt('C20' if i==0 else('C40' if i<0 else 'C16'),x,.68,.24,ESC); txt('220 V',x,-.82,.12,ESC)
    piv=bpy.data.objects.new('p',None); C.objects.link(piv); piv.location=(x,-1.15,-.04)
    a=cx(x-.2,x+.2,-1.62,-1.1,-.14,.06,AZ if i==0 else ESC,.04); b=cx(x-.2,x+.2,-1.7,-1.56,-.2,.12,AZ if i==0 else ESC,.05)
    bpy.context.view_layer.update()
    for o in(a,b): o.parent=piv; o.matrix_parent_inverse=piv.matrix_world.inverted()
    piv.rotation_euler=(-.55,0,0)
    if i==0: AL=piv
cor=[mat('#d8362a',.4),mat('#20263a',.4),mat('#2a62d8',.4)]
for i in(-1,0,1):
    for s_ in(1,-1): fio([(i*1.09,-.45,s_*2.0),(i*1.09,-.42,s_*2.6),(i*1.09+.12*i,-.2,s_*3.6),(i*1.09+.1*i,-.1,s_*5)],.13,cor[i+1] if s_>0 else cor[(i+2)%3])
def area(l,e,t,c,p):
    d=bpy.data.lights.new('a','AREA'); d.energy=e; d.size=t; d.color=c; o=bpy.data.objects.new('a',d); o.location=l; o.rotation_euler=(Vector(p)-Vector(l)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o)
area((-4,-6,5),620,3,(1,.95,.88),(0,0,0)); area((6,-5,-1),160,5,(.75,.85,1),(0,0,0))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co
d=Vector((-.5,-1,.22)).normalized(); al=Vector((0,-.7,0)); co.location=al+d*16; co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cam.lens=36*16/5.6
S.render.engine='CYCLES'; S.cycles.samples=A; S.cycles.use_denoising=True; S.render.resolution_x=L; S.render.resolution_y=L; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
for n,r in(('ligado',-.55),('desligado',.6)):
    AL.rotation_euler=(r,0,0); S.render.filepath=f'{OUT}/disj-{n}.png'; bpy.ops.render.render(write_still=True)
