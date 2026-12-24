"""Antes e depois de 4 problemas. Uso: python casos.py <saida> [largura] [amostras] [caso|todos]"""
import sys,bpy,math,random
OUT=sys.argv[1]; L=int(sys.argv[2]); A=int(sys.argv[3]); QUEM=sys.argv[4] if len(sys.argv)>4 else 'todos'
BASE=open(__file__.replace('casos','casa')).read().split('# --- luz por circuito')[0]
def cena(caso,ok):
    sys.argv=['x',OUT,str(L),str(A)]; G=dict(globals()); exec(BASE,G); g=G
    cx,cil,bola,fio,mat,ladr,C,S,Vector=[g[k] for k in('cx','cil','bola','fio','mat','ladrilho','C','S','Vector')]
    random.seed(7)
    BC=mat('#f4f4f1',.32); PT=mat('#1b1f2c',.4); INOX=mat('#c9ccd0',.28,1); COB=mat('#c8763a',.3,1); AZ=mat('#2a62d8',.4); VM=mat('#d8362a',.4); VD=mat('#2f9e4f',.4); FITA=mat('#15161a',.55)
    def suja(cor,centro,raio,rug=.7,forte=.95):
        m=bpy.data.materials.new('suja'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rug
        p=n.new('ShaderNodeNewGeometry'); d=n.new('ShaderNodeVectorMath'); d.operation='SUBTRACT'; d.inputs[1].default_value=centro; l.new(p.outputs['Position'],d.inputs[0])
        e=n.new('ShaderNodeVectorMath'); e.operation='MULTIPLY'; e.inputs[1].default_value=(1.25,.6,.72); l.new(d.outputs[0],e.inputs[0]); c=n.new('ShaderNodeVectorMath'); c.operation='LENGTH'; l.new(e.outputs[0],c.inputs[0])
        z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=2.3; z.inputs['Detail'].default_value=6; l.new(p.outputs['Position'],z.inputs['Vector'])
        s=n.new('ShaderNodeMath'); s.operation='MULTIPLY_ADD'; s.inputs[1].default_value=raio*1.1; l.new(z.outputs[0],s.inputs[0]); l.new(c.outputs['Value'],s.inputs[2])
        r=n.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs['From Min'].default_value=raio*.55; r.inputs['From Max'].default_value=raio*1.7; r.inputs['To Min'].default_value=forte; r.inputs['To Max'].default_value=0; l.new(s.outputs[0],r.inputs['Value'])
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=g['hexc'](cor); x.inputs[7].default_value=g['hexc']('#17110d'); l.new(r.outputs[0],x.inputs[0]); l.new(x.outputs[2],b.inputs['Base Color']); return m
    def brilho(cor,f):
        m=bpy.data.materials.new('e'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=g['hexc'](cor); b.inputs['Emission Strength'].default_value=f; b.inputs['Base Color'].default_value=g['hexc'](cor); return m
    def tomada(x,z,m,recuo):
        cx(x-.62,x+.62,-.07,0,z-.95,z+.95,m,.05)
        for dz in(-.42,.42):
            o=cil(x,-.075,z+dz-.02,z+dz+.02,.36,recuo,rot=(math.pi/2,0,0),v=6); o.scale=(1.12,.74,1)
            for a in(-.16,0,.16): cil(x+a,-.1,z+dz-.01-(.05 if a==0 else 0),z+dz+.01-(.05 if a==0 else 0),.042,PT,rot=(math.pi/2,0,0))
    def plugue(x,y,z,m,pts):
        o=cil(x,y-.25,z-.25,z+.25,.27,m,.2,rot=(math.pi/2,0,0),v=6,bev=.04); o.scale=(1.1,.75,1); fio([(x,y-.42,z),(x,y-.72,z-.04)]+pts,.055,m)
    larg,alvo,dirc=4.6,(0,-.3,0),(-.42,-1,.16); luz=(1,.95,.88); forca=620
    if caso=='tomada':
        cz=(0,0,.35)
        parede=mat('#ffc021',.9) if ok else suja('#ffc021',(0,0,.75),1.15,.9,.97)
        cx(-9,9,0,.2,-7,7,parede,0); cx(-9,9,-.09,0,-3.4,-2.25,BC,.02)
        if ok:
            tomada(-.75,.1,BC,mat('#e2e5e6',.3)); tomada(.75,.1,BC,mat('#e2e5e6',.3))
            plugue(-.75,-.08,.52,PT,[(-.8,-.8,-.9),(-1.0,-.55,-2.4),(-1.3,-.5,-4)]); plugue(.75,-.08,-.32,BC,[(.8,-.8,-1.2),(1.0,-.55,-2.5),(1.3,-.5,-4)])
        else:
            tomada(0,.1,suja('#e8dcb8',(0,0,.5),.75,.45),suja('#cfc09a',(0,0,.5),.8,.5))
            BJ=suja('#efe7cf',(-.1,-.3,.75),.55,.4); cx(-.42,.42,-.75,-.1,.2,.86,BJ,.07); cx(-.82,-.4,-.62,-.2,.3,.76,BJ,.06); cx(.4,.82,-.62,-.2,.3,.76,BJ,.06)
            plugue(0,-.72,.53,PT,[(.1,-1.5,-.3),(-.3,-1.1,-1.8),(-.1,-.9,-4)])
            for s_,m,f in((-1,mat('#d9d5c8',.5),-1.9),(1,mat('#5b4a3f',.5),1.5)):
                o=cil(s_*1.02,-.41,.32,.74,.22,m,.16,rot=(0,s_*math.pi/2,0),v=6,bev=.03); fio([(s_*1.2,-.41,.53),(s_*1.55,-.5,.4),(s_*1.5,-.7,-.9),(f*.6,-.8,-2.1),(f,-.7,-4)],.055,m)
            # segundo benjamim pendurado no primeiro
            cx(-.3,.3,-1.0,-.72,-.02,.2,mat('#c9bd9c',.5),.05)
    elif caso=='chuveiro':
        cx(-9,9,0,.2,-7,7,ladr('#3f8f95','#4a9da2','#d8dedd',.62,.62,.12,0,True),0); larg,alvo,dirc=5.0,(.1,-.8,.35),(-.45,-1,-.1)
        fio([(0,0,.75),(0,-1.25,.85)],.12,BC); cil(0,-1.4,.15,.95,.85,BC,.42,bev=.05); cil(0,-1.4,.02,.15,.8,mat('#aeb6bb',.35),bev=.02)
        for r in(.2,.42,.62):
            for i in range(int(r*26)): a=i*math.tau/int(r*26); cil(r*math.cos(a),-1.4+r*math.sin(a),.0,.03,.022,PT,v=10)
        cil(0,-1.4,.93,1.02,.18,mat('#dfe2e4',.3),bev=.02)
        if ok:
            cx(.75,1.65,-.12,0,1.25,2.15,BC,.05); cil(1.2,-.13,1.67,1.73,.1,mat('#dfe2e4',.3),rot=(math.pi/2,0,0))
            fio([(1.2,-.1,1.7),(1.15,-.55,1.72),(.85,-1.0,1.5),(.25,-1.25,1.05)],.09,BC)
            for i,m in enumerate((VM,AZ,VD)): pass
            cx(-1.75,-.85,-.3,0,1.3,2.1,BC,.06); [cx(-1.6+i*.24,-1.42+i*.24,-.34,-.28,1.42,1.62,m,.02) for i,m in enumerate((VM,AZ,VD))]
        else:
            cil(1.2,-.01,1.67,1.73,.2,PT,rot=(math.pi/2,0,0))
            P=[(1.2,0,1.72),(1.45,-.45,1.95),(1.15,-.7,2.05),(.8,-.8,1.75)]
            fio(P,.05,VM); fio([(1.2,0,1.66),(1.7,-.4,1.4),(1.35,-.75,1.25),(.95,-.85,1.42)],.05,AZ)
            for (x,y,z),(x2,y2,z2) in (((.8,-.8,1.75),(.45,-.98,1.5)),((.95,-.85,1.42),(.55,-1.05,1.22))):
                n=22; [fio([(x+(x2-x)*t/n+.035*math.cos(t*1.2+f),y+(y2-y)*t/n+.035*math.sin(t*1.2+f),z+(z2-z)*t/n+.02*math.sin(t*1.2+f)) for t in range(n+1)],.022,COB) for f in(0,2.1,4.2)]
            cil(.36,-1.02,1.32,1.6,.1,FITA,.085,rot=(.5,.9,0)); fio([(.4,-1.0,1.48),(.2,-1.2,1.25),(.1,-1.3,1.0)],.05,VM); fio([(.55,-1.05,1.22),(.35,-1.3,1.12),(.12,-1.4,1.0)],.05,AZ)
            fio([(-.02,0,1.2),(.02,-.02,-.1),(-.03,-.02,-1.6)],.035,mat('#9b6a3c',.4))
            for i in range(26): x,z=random.uniform(-2.2,2.2),random.uniform(-2,2.2); bola(x,-.01,z,random.uniform(.02,.05),mat('#cfeaf0',.02,0,.9),(1,.7,1.3))
    elif caso=='quadro':
        cx(-9,9,.6,.8,-7,7,mat('#dfe5ec',.9),0); larg,alvo,dirc=5.4,(0,0,0),(-.34,-1,.16)
        for a in((-2.3,-2.05,-2.5,2.5),(2.05,2.3,-2.5,2.5),(-2.3,2.3,2.25,2.5),(-2.3,2.3,-2.5,-2.25)): cx(a[0],a[1],-.35,.6,a[2],a[3],BC if ok else mat('#8f9299',.6),.04)
        cx(-2.1,2.1,.45,.6,-2.3,2.3,mat('#c6ccd4',.6) if ok else mat('#6e6a62',.9),0)
        if ok:
            for z in(.95,-.95):
                cx(-1.95,1.95,.2,.3,z-.12,z+.12,INOX,.01)
                x=-1.9
                for i in range(6):
                    dr=(z>0 and i==0); w_=1.05 if dr else .5
                    if x+w_>1.95: break
                    cx(x,x+w_-.03,-.15,.25,z-.55,z+.55,BC,.03); cx(x,x+w_-.03,-.32,-.1,z-.28,z+.28,BC,.03)
                    cx(x+.13,x+.34,-.42,-.3,z-.02,z+.16,AZ if dr else PT,.03)
                    if dr: cx(x+.62,x+.86,-.36,-.3,z-.08,z+.12,mat('#ffb81c',.35),.03)
                    for s_ in(1,-1): fio([(x+w_/2,.05,z+s_*.5),(x+w_/2,.05,z+s_*.72),(x+w_/2,.2,z+s_*.95 if abs(z+s_*.95)<2.2 else z+s_*1.2)],.05,[VM,AZ,PT][i%3] if s_>0 else [AZ,PT,VM][i%3],False)
                    x+=w_
            for z,m in((2.02,AZ),(0,VD)): cx(-1.8,1.8,.0,.25,z-.07,z+.07,mat('#c9a14a',.3,1),.02)
        else:
            for i,(x,z,r) in enumerate(((-1.2,.5,.06),(-.3,.42,-.09),(.75,.55,.12))):
                cx(x-.36,x+.36,-.1,.4,z-.65,z+.65,PT,.04,(0,r,0)); cx(x-.14,x+.14,-.3,-.05,z-.1,z+.14,mat('#3a3d47',.4),.03,(0,r,0))
            cx(-.36,.3,-.13,.0,.0,.5,suja('#22252e',(0,0,.2),.5),.02)
            cs=[VM,AZ,PT,mat('#e7b23c',.45),mat('#e8e6df',.5),VM,PT,AZ,mat('#7a5536',.5),VD]
            for i in range(17):
                a=(random.uniform(-1.9,1.9),.3,random.choice((2.3,-2.3))); b=(random.choice((-1.2,-.3,.75))+random.uniform(-.2,.2),.0,random.choice((1.1,-.1)))
                pts=[a]+[(random.uniform(-1.75,1.75),random.uniform(-.55,.15),random.uniform(-1.9,1.5)) for _ in range(3)]+[b]; fio(pts,random.choice((.04,.05,.06)),cs[i%10])
            for x,z in((-.9,-1.2),(1.2,-.7),(.2,-1.6)): cil(x,-.45,z-.2,z+.2,.12,FITA,.1,rot=(.4,1.1+x,0)); fio([(x+.16,-.46,z+.08),(x+.36,-.5,z+.2)],.03,COB)
    else:
        cx(-9,9,0,.2,-7,7,suja('#3d66c4',(-1.55,0,1.75),.95,.92,.93) if not ok else mat('#3d66c4',.9),0); larg,alvo,dirc=6.4,(.1,-.3,.1),(-.32,-1,.12)
        cx(-3.4,3.4,-1.4,-.1,-2.6,-1.55,mat('#a56a3c',.5),.04); [cx(a,a+2.1,-1.44,-1.38,-2.5,-1.65,mat('#b87a48',.5),.03) for a in(-3.3,-1.05,1.2)]
        cx(-.5,.5,-.9,-.5,-1.55,-1.5,PT,.02); cx(-.09,.09,-.76,-.66,-1.5,-1.1,PT,.01); cx(-2.15,2.15,-.8,-.62,-1.2,1.35,PT,.05)
        if ok:
            tela=bpy.data.materials.new('tela'); tela.use_nodes=True; n=tela.node_tree.nodes; l=tela.node_tree.links; b=n['Principled BSDF']; p=n.new('ShaderNodeNewGeometry'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(p.outputs['Position'],sp.inputs[0]); r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=-1.1; r.inputs[2].default_value=1.25; l.new(sp.outputs['Z'],r.inputs[0]); cr=n.new('ShaderNodeValToRGB'); l.new(r.outputs[0],cr.inputs[0])
            e=cr.color_ramp.elements; e[0].color=g['hexc']('#1c4a86'); e[1].color=g['hexc']('#3a6fd0'); [setattr(e.new(q),'color',g['hexc'](h)) for q,h in((.34,'#2f7fb8'),(.36,'#ffd24a'),(.6,'#ff8a4a'))]
            l.new(cr.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1.5; cx(-2.05,2.05,-.83,-.78,-1.1,1.25,tela,0)
            cil(.5,-.835,-.27,-.25,.42,brilho('#fff0b8',3),rot=(math.pi/2,0,0)).location.z=-.05; cx(-2.05,2.05,-.85,-.82,-1.1,-.28,brilho('#1c4a86',1.2),0)
            for i,(x,h) in enumerate(((-1.7,.5),(-1.2,.34),(1.5,.44))): cil(x,-.86,-.3,-.3+h,.4,mat('#12264a',.9),.0,v=4)
        else:
            cx(-2.05,2.05,-.83,-.78,-1.1,1.25,mat('#0b0d14',.16),0)
            forca=230; luz=(.62,.76,1)
        # roteador e abajur
        cx(1.7,2.7,-.95,-.45,-1.55,-1.38,BC if ok else suja('#d9d9d6',(2.2,-.7,-1.4),.5),.04); [cil(x,-.5,-1.4,-.75,.03,BC) for x in(1.85,2.55)]
        [cil(1.95+i*.15,-.96,-1.48,-1.45,.02,brilho('#48e07a',8) if ok else PT,rot=(math.pi/2,0,0)) for i in range(4)]
        cil(-2.75,-.75,-1.55,-1.5,.28,BC); cil(-2.75,-.75,-1.5,-.7,.04,BC); cil(-2.75,-.75,-.75,-.15,.42,brilho('#ffcf8a',2.4) if ok else mat('#bdb8aa',.9),.28)
        if ok:
            d=bpy.data.lights.new('a','POINT'); d.energy=60; d.color=(1,.72,.4); o=bpy.data.objects.new('a',d); o.location=(-2.75,-1.3,-.4); C.objects.link(o)
    def area(l,e,t,c,p):
        d=bpy.data.lights.new('a','AREA'); d.energy=e; d.size=t; d.color=c; o=bpy.data.objects.new('a',d); o.location=l; o.rotation_euler=(Vector(p)-Vector(l)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o)
    area((-4,-6,5),forca if ok or caso=='tv' else 430,3 if ok else 1.6,luz,(0,0,0)); area((6,-5,-1),160 if ok else 70,5,(.75,.85,1),(0,0,0))
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35 if ok else .2
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co
    d=Vector(dirc).normalized(); co.location=Vector(alvo)+d*15; co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cam.lens=36*15/larg
    S.render.engine='CYCLES'; S.cycles.samples=A; S.cycles.use_denoising=True; S.render.resolution_x=L; S.render.resolution_y=int(L*.8); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
    S.render.filepath=f"{OUT}/caso-{caso}-{'depois' if ok else 'antes'}.png"; bpy.ops.render.render(write_still=True)
for c in(['tomada','chuveiro','quadro','tv'] if QUEM=='todos' else [QUEM]):
    for ok in(False,True): cena(c,ok)
