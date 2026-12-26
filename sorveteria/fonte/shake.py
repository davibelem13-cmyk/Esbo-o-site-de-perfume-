"""Milkshake: taça canelada, bebida com calda na parede, chantilly de bico, fio de calda, crocante e fruta."""
from pecas import *
from mathutils.bvhtree import BVHTree
from PIL import Image,ImageFilter
import os

# ---------- materiais ----------
def vidro(nome='vidro',borda=.8):
    """vidro fino: deixa ver o fundo do site e só mostra os reflexos e a quina"""
    m=bpy.data.materials.new(nome); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    sai=n.new('ShaderNodeOutputMaterial'); tr=n.new('ShaderNodeBsdfTransparent'); gl=n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.045
    em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=(.8,.88,.93,1); em.inputs[1].default_value=.85
    lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5   # vale igual para a face de dentro e a de fora
    rp=n.new('ShaderNodeMapRange'); rp.inputs[1].default_value=.86; rp.inputs[2].default_value=1; rp.inputs[4].default_value=borda; l.new(lw.outputs['Facing'],rp.inputs[0])
    pw=n.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=4.5; l.new(lw.outputs['Facing'],pw.inputs[0]); fr=n.new('ShaderNodeMath'); fr.operation='MULTIPLY_ADD'; fr.inputs[1].default_value=.55; fr.inputs[2].default_value=.085; l.new(pw.outputs[0],fr.inputs[0])
    a=n.new('ShaderNodeMixShader'); l.new(rp.outputs[0],a.inputs[0]); l.new(tr.outputs[0],a.inputs[1]); l.new(em.outputs[0],a.inputs[2])
    # faixa escura antes da quina: é ela que desenha o contorno do vidro no fundo claro
    es=n.new('ShaderNodeEmission'); es.inputs[0].default_value=(.16,.19,.23,1); cr=n.new('ShaderNodeFloatCurve'); C=cr.mapping.curves[0]; C.points[0].location=(0,0); C.points[1].location=(1,.0)
    for x,y in ((.45,.0),(.72,.12),(.88,.5),(.95,.3)): C.points.new(x,y)
    cr.mapping.update(); l.new(lw.outputs['Facing'],cr.inputs['Value']); d=n.new('ShaderNodeMixShader'); l.new(cr.outputs[0],d.inputs[0]); l.new(a.outputs[0],d.inputs[1]); l.new(es.outputs[0],d.inputs[2]); a=d
    b=n.new('ShaderNodeMixShader'); l.new(fr.outputs[0],b.inputs[0]); l.new(a.outputs[0],b.inputs[1]); l.new(gl.outputs[0],b.inputs[2]); l.new(b.outputs[0],sai.inputs[0]); return m

# ---------- taça e bebida ----------
FORA=[(0,0),(2.35,0),(2.5,.1),(2.42,.24),(1.7,.42),(.72,.78),(.55,1.15),(.62,1.5),(1.15,1.95),(1.72,2.75),(2.02,4),(2.3,6),(2.62,8.4),(2.95,10.1),(3.12,10.7)]
DENTRO=[(3.12,10.7),(3.07,10.78),(2.99,10.7),(2.83,10.1),(2.5,8.4),(2.17,6),(1.88,4),(1.55,2.9),(.95,2.3),(0,2.1)]
def gira(nome,perfil,m,nu=480,gomos=0,fundo=0):
    P=np.array(suave(perfil,14)); z=np.repeat(P[:,1],nu); r=np.repeat(P[:,0],nu); t=np.tile(np.arange(nu)*2*math.pi/nu,len(P))
    if gomos: r=r-fundo*liso(2.3,3.4,z)*liso(9.1,8.1,z)*(1-np.abs(np.cos(gomos*t/2)))**1.0*1.0
    return malha(nome,np.stack([r*np.cos(t),r*np.sin(t),z],1),nu,len(P),m,False)
def copo_vidro():
    g=vidro(); a=gira('fora',FORA,g,gomos=14,fundo=.24); b=gira('dentro',DENTRO,g); b.parent=a; a.visible_shadow=b.visible_shadow=False; return a
def rgbf(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],'f4')
def bebida_img(nome,cor,cald,grao=None,sem=3):
    """parede da bebida: creme batido com veios, espuma no alto e calda que desceu em espiral"""
    W,H=1536,768; u,v=np.meshgrid(np.arange(W)/W,np.arange(H)/H); a=u*2*math.pi; h=1-v   # h=1 no alto
    q=np.stack([np.cos(a).ravel()*2.2,np.sin(a).ravel()*2.2,(h*7).ravel()],1).astype('f4')
    w=np.stack([fb(q*.5+7,3),fb(q*.5+19,3),fb(q*.5+41,3)],1); veio=fb(q*np.array([.55,.55,.9])+w*1.3+sem,4).reshape(H,W); fino=fb(q*2.2+w+5,3).reshape(H,W)
    c=rgbf(cor); claro=c+(255-c)*.34; esc=c*.93; k=liso(-.45,.55,veio)[...,None]; im=(esc*(1-k)+claro*k)*(1+.03*fino[...,None])
    esp=liso(.8,.97,h+.05*veio)[...,None]; im=im*(1-esp*.4)+(c+(255-c)*.6)*esp*.4
    # calda: três fios em espiral, cada um engrossa, afina e pinga
    m=np.zeros((H,W),'f4'); rnd=np.random.default_rng(sem); wob=.05*fb(np.stack([np.cos(a[0])*1.5,np.sin(a[0])*1.5,a[0]*0+sem],1),3)
    for i,(h0,sub,lg) in enumerate(((.98,.34,.05),(.62,.36,.042),(.3,.24,.03))):
        for volta in (0,1):
            uu=u[0]+volta; ce=h0-sub*uu+wob*(1+i*.4)+.02*np.sin(uu*11+i); la=lg*(1-.33*uu)*(.62+.55*np.abs(n3(np.stack([np.cos(uu*6.28)*2+i*3,np.sin(uu*6.28)*2,uu*2],1))*1.4))
            m=np.maximum(m,liso(1.0,.72,np.abs(h-ce)/np.maximum(la,.004)))
            for _ in range(5):   # pingos que descem do fio
                x=rnd.uniform(0,1); j=int(x*W)%W; topo=ce[j]; L=rnd.uniform(.06,.24); lw_=rnd.uniform(.0045,.009); d=np.abs((u-x+.5)%1-.5); s=np.clip((topo-h)/L,0,1.2)
                corpo=liso(1,.6,d/(lw_*(1.5-.7*np.minimum(s,1))))*(h<topo)*(s<1); bola_=liso(1,.75,np.sqrt((d/(lw_*1.35))**2+((h-(topo-L))/(lw_*2.9))**2)); m=np.maximum(m,np.maximum(corpo,bola_))
    m=np.asarray(Image.fromarray((m*255).astype('u1')).filter(ImageFilter.GaussianBlur(1.6)),'f4')/255
    cc=rgbf(cald); beira=np.clip(m*(1-m)*4,0,1)[...,None]; k=(m*(.86+.14*liso(-.3,.4,fino)))[...,None]; im=im*(1-k)+cc*k; im=im*(1-.1*beira)
    im=np.clip(im,0,255).astype('u1'); I=Image.fromarray(im)
    from PIL import ImageDraw
    d=ImageDraw.Draw(I,'RGBA')   # bolhinhas de ar, mais no alto, e farelo do sabor
    for _ in range(520):
        x=rnd.uniform(0,W); y=H*rnd.beta(1,2.6); r=rnd.choice([1.2,1.6,2.2,3.2],p=[.4,.3,.2,.1]); d.ellipse((x-r,y-r*.95,x+r,y+r*.95),fill=(*[int(z) for z in c*.8],70)); d.ellipse((x-r*.7,y-r*.8,x+r*.4,y+r*.2),fill=(255,255,255,95))
    if grao:
        for _ in range(420):
            x=rnd.uniform(0,W); y=rnd.uniform(0,H); r=rnd.choice([2,3,4.5,7],p=[.4,.3,.2,.1]); t=rnd.uniform(0,6.28); d.polygon([(x+r*rnd.uniform(.6,1.2)*math.cos(t+k*1.05),y+r*rnd.uniform(.6,1.2)*math.sin(t+k*1.05)) for k in range(6)],fill=(*[int(z) for z in rgbf(grao)],225))
    # o vidro canelado funciona como lente: cada gomo encolhe e quebra o desenho de trás
    A=np.asarray(I); hh=(H-1-np.arange(H))/H; f=(liso(.05,.2,hh)*liso(.86,.74,hh))[:,None]; g=(u[:1]*14)%1-.5; cen=np.floor(u[:1]*14)+.5
    j=(((cen+g*(1+.45*f))/14)*W).astype(int)%W; A=A[np.arange(H)[:,None],j].astype('f4'); s_=1+f*(.13*np.cos(g*math.pi*2)-.02+.2*np.exp(-((np.abs(g)-.44)/.025)**2)-.16*np.exp(-((np.abs(g)-.5)/.02)**2)); I=Image.fromarray(np.clip(A*s_[...,None],0,255).astype('u1'))
    os.makedirs('/tmp/desenhos',exist_ok=True); p=f'/tmp/desenhos/bebida-{nome}.png'; I.save(p); return p
def bebida(nome,cor,cald,grao=None):
    li=[(0,2.12),(.95,2.32),(1.58,2.9),(1.92,4),(2.22,6),(2.55,8.4),(2.86,10.05),(2.9,10.3),(2.2,10.45),(0,10.5)]; s=suave(li,10); z=[max(.001,min(.999,(p[1]-2.12)/8.25)) for p in s]
    return torno('liq',s,mat('bebida',cor,.3,.3,img=bebida_img(nome,cor,cald,grao),verniz=.35,raio=.25),256,mapa=z)

# ---------- chantilly de bico ----------
def corda(nome,m,R=2.05,z0=10.55,alt=3.7,voltas=3.05,r0=1.12,r1=.42,gomos=7):
    """cordão de bico estrela enrolado em espiral, com a pontinha puxada"""
    nv,nu=1100,168; s=np.linspace(0,1,nv); a=s*voltas*2*math.pi+1.5; raio=R*(1-s)**.8; z=z0+alt*s**.93
    C=np.stack([raio*np.cos(a),raio*np.sin(a),z],1); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    N=np.stack([np.cos(a),np.sin(a),a*0],1); N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; B=np.cross(T,N)
    rr=(r0+(r1-r0)*s)*liso(-.03,.05,s)**.5*(1-liso(.9,1,s)*.93); fi=np.arange(nu)*2*math.pi/nu; S,F=np.meshgrid(np.arange(nv),fi,indexing='ij'); S=S.ravel(); F=F.ravel()
    g=np.abs(np.cos(gomos*.5*(F+s[S]*voltas*2*math.pi*.75))); e=.74+.32*g**.75
    pul=1+.045*np.sin(s[S]*voltas*2*math.pi*6.3+1.2*np.sin(s[S]*40))
    V=C[S]+(N[S]*np.cos(F)[:,None]+B[S]*np.sin(F)[:,None])*(rr[S]*e*pul)[:,None]
    V=V+(np.stack([n3(V*2.1),n3(V*2.1+9),n3(V*2.1+21)],1)*.045+np.stack([n3(V*7),n3(V*7+9),n3(V*7+21)],1)*.012)*np.minimum(1,rr[S]*2)[:,None]
    V[-nu:]=C[-1]; o=malha(nome,V,nu,nv,m,False)
    k=torno('miolo',[(0,z0-.45),(2.75,z0-.4),(2.5,z0+.3),(1.5,z0+1.5),(.7,z0+2.6),(0,z0+3.2)],m); k.parent=o; return o
def pousa(o,xy,alto=30):
    """altura e normal da superfície vista de cima"""
    dg=bpy.context.evaluated_depsgraph_get(); b=BVHTree.FromObject(o,dg); r=[]
    for x,y in xy: h=b.ray_cast(Vector((x,y,alto)),Vector((0,0,-1))); r.append((h[0],h[1]) if h[0] else (None,None))
    return r
def fio(nome,o,m,sem=2):
    """calda despejada em zigue-zague de cima, assentada nas ondas do chantilly, com pontas que escorrem"""
    rnd=random.Random(sem); obs=[]
    def curva(P,raios):
        cu=bpy.data.curves.new(nome,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=6; cu.use_fill_caps=True; sp=cu.splines.new('POLY'); sp.points.add(len(P)-1)
        for q,p,r in zip(sp.points,P,raios): q.co=(*p,1); q.radius=r
        c=bpy.data.objects.new(nome,cu); cu.materials.append(m); bpy.context.scene.collection.objects.link(c); obs.append(c)
    for giro,n,ab in ((.35,9,2.75),(-.75,7,2.5)):
        xy=[]; N=900
        for k in range(N):
            t=k/(N-1); x=ab*math.sin(t*n*math.pi+.4)*(1-.15*math.sin(t*9)); y=-2.6+5.0*t+.18*math.sin(t*23); d=math.hypot(x,y); f=min(1,2.72/max(d,.01)); x*=f; y*=f
            xy.append((x*math.cos(giro)-y*math.sin(giro),x*math.sin(giro)+y*math.cos(giro)))
        H=pousa(o,xy); z=np.array([h[0].z if h[0] else 10.6 for h in H]); K=np.hanning(23); K/=K.sum(); s=np.convolve(np.pad(z,11,'edge'),K,'valid'); z=np.maximum(s,z-.05)
        curva([(x,y,h+.03) for (x,y),h in zip(xy,z)],[.115+.05*n3(np.array([[k*.02,giro,0]]))[0] for k in range(N)])
    # poça no alto e gotas que descem pela frente
    b=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get())
    for k in range(9):
        a=2*math.pi*(k+rnd.uniform(-.3,.3))/9; L=rnd.uniform(1.3,3.6); P=[]; ult=None
        for j in range(90):
            z=14.15-L*j/89; h=b.ray_cast(Vector((6*math.cos(a),6*math.sin(a),z)),Vector((-math.cos(a),-math.sin(a),0)))
            if h[0]: P.append(h[0])
        if len(P)<20: continue
        A=np.array(P); K=np.ones(9)/9; A=np.stack([np.convolve(np.pad(A[:,i],4,'edge'),K,'valid') for i in range(3)],1); n=len(A); A[:,0]+=.05*math.cos(a); A[:,1]+=.05*math.sin(a)
        curva(A,[(.2-.09*j/n)+(.09*math.exp(-((j/n-.95)/.05)**2)) for j in range(n)])
    for c in obs[1:]: c.parent=obs[0]
    return obs[0]
def crocante(nome,o,m,n=60,tam=.15,sem=7,conf=False):
    """pedacinhos pousados de verdade em cima do chantilly"""
    r=random.Random(sem); xy=[(2.85*math.sqrt(r.random())*math.cos(a),2.85*math.sqrt(r.random())*math.sin(a)) for a in [r.uniform(0,6.283) for _ in range(n)]]
    P=[(p+q*tam*.35,q) for p,q in pousa(o,xy) if p]
    if not conf:
        G=[P[i::3] for i in range(3)]; k=[pedacos(nome+str(i),g,m,tam*f,sem+i) for i,(g,f) in enumerate(zip(G,(1.25,.85,.55)))]
        for x in k[1:]: x.parent=k[0]
        return k[0]
    vs=[];fs=[];mi=[]
    for i,(p,q) in enumerate(P):
        u=q.orthogonal().normalized(); u.rotate(__import__('mathutils').Quaternion(q,r.uniform(0,6.28))); w=q.cross(u); b0=len(vs); per=[(0,-.5),(.7,-.46),(1,-.36),(1,.36),(.7,.46),(0,.5)]
        for rr,z in per:
            for k in range(10): a=6.283*k/10; vs.append(p+u*(z*.42)+(w*math.cos(a)+q*math.sin(a))*rr*.055)
        for f in grade(10,6): fs.append(tuple(x+b0 for x in f)); mi.append(i%len(m))
    c=obj(nome,vs,fs,m); c.data.polygons.foreach_set('material_index',mi); return c

# ---------- fruta, canudo e gotas ----------
def cereja_calda(loc,R=.92):
    m=mat('cer','#a30014',.1,.3,var=.45,verniz=1,raio=.35,gran=.06,esc=2); nu,nv=160,120; d,P,T=esfera(nu,nv); r=1-.3*np.exp(-(P/.34)**2)+.012*fb(d*1.6,2)+.02*np.cos(T-1.2)*np.exp(-((P-1.4)/.5)**2)*0-.035*np.exp(-(np.arctan2(np.sin(T+1.9),np.cos(T+1.9))/.16)**2)*np.sin(P)
    o=malha('cereja',d*(R*r)[:,None]*np.array([1.03,1,.95]),nu,nv,m); c=tubo('cabo',[(0,0,R*.62),(.05*R,0,R*1.5),(.35*R,.1,R*2.3),(1.0*R,.1,R*2.95)],.05,mat('cabo','#7d7a2c',.5,var=.4,gran=.3,esc=5),20,90); c.parent=o
    n=tubo('no',[(1.0*R,.1,R*2.93),(1.06*R,.1,R*3.02)],.09,c.data.materials[0],16,8); n.parent=o; o.location=loc; o.rotation_euler=(.12,-.1,0); return o
def morango_fruta(loc,R=1.05):
    nu,nv=300,240; d,P,T=esfera(nu,nv); z=d[:,2]; larg=(.98-.36*liso(.35,-1,z))*(1-.1*np.exp(-(P/.5)**2)); V=np.stack([d[:,0]*larg,d[:,1]*larg,z*1.22],1); V*=(1+.03*fb(d*1.4+3,2))[:,None]
    S=[]; k=0   # sementes em espiral
    for i in range(130):
        zz=1-2*(i+.5)/130; f=i*2.39996; S.append((math.sqrt(1-zz*zz)*math.cos(f),math.sqrt(1-zz*zz)*math.sin(f),zz))
    S=np.array(S); dd=np.min(np.linalg.norm(d[:,None,:].astype('f4')-S[None].astype('f4'),axis=2),1); V*=(1-.05*np.exp(-(dd/.075)**2))[:,None]
    o=malha('morango',V*R,nu,nv,mat('mor','#d20a1e',.24,.35,var=.25,verniz=.7,raio=.35,gran=.08,esc=6))
    sm=mat('sem','#e8b24a',.4); vs=[];fs=[]
    for s in S:
        n=Vector(s); i=int(np.argmin(((d-s)**2).sum(1))); c=Vector(V[i]*R)+n*.012; u=Vector((0,0,1))-n*n.z; u=u.normalized() if u.length>.1 else n.orthogonal().normalized(); w=n.cross(u); b=len(vs)
        for j in range(6):
            f=math.pi*j/5
            for q in range(8): a=6.283*q/8; vs.append(c+u*(.055*math.cos(f))+(w*math.cos(a)*.032+n*math.sin(a)*.02)*math.sin(f))
        fs+=[tuple(x+b for x in f) for f in grade(8,6)]
    e=obj('sementes',vs,fs,sm); e.parent=o; g=mat('folha','#4f8f1f',.5,.2,var=.4,gran=.3,esc=5); r=random.Random(4)
    for k in range(9):
        a=k*.698+r.uniform(-.12,.12); vs=[]; L=r.uniform(.75,1.0)*R; n=26
        for j in range(n):
            t=j/(n-1); w=.2*R*math.sin(math.pi*min(1,t*.93+.07))**.8*(1-t*.35); x=L*t; h=R*1.13+.16*R*math.sin(t*2.6)-.34*R*t*t+.1*r.random()*0
            for q in (-1,-.5,0,.5,1): vs.append((x*math.cos(a)-q*w*math.sin(a),x*math.sin(a)+q*w*math.cos(a),h+.05*abs(q)*R))
        f=obj('folha',vs,grade(5,n,False),g); s=f.modifiers.new('s','SOLIDIFY'); s.thickness=.03; f.parent=o
    c=tubo('talo',[(0,0,R*1.1),(.05,0,R*1.45),(.2,0,R*1.7)],.07,g); c.parent=o; o.location=loc; o.rotation_euler=(.22,.3,.4); return o
def canudo_papel(c1,c2,r=.36,L=11.6,voltas=6.5):
    """listras lisas, com a emenda do papel"""
    nu,nv=240,1400; m=plast(c1,.45),plast(c2,.45); t=np.tile(np.arange(nu)*2*math.pi/nu,nv); z=np.repeat(np.linspace(0,L,nv),nu); f=(t/(2*math.pi)+z/L*voltas)*2%1; rr=r*(1+.012*np.exp(-(np.minimum(f,1-f)/.03)**2))
    o=malha('can',np.stack([rr*np.cos(t),rr*np.sin(t),z],1),nu,nv,m[0],False); o.data.materials.append(m[1]); F=np.arange(len(o.data.polygons)); o.data.polygons.foreach_set('material_index',(((F%nu)/nu+(F//nu)/(nv-1)*voltas)*2).astype('i4')%2); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.05; return o
def suor(n=230,sem=8):
    """gotinhas de gelado por fora do vidro"""
    r=random.Random(sem); P=np.array(suave(FORA,14)); vs=[];fs=[]; nu,nv=14,8
    for _ in range(n):
        z=r.uniform(3,9.9); a=r.uniform(math.pi*.98,math.pi*2.02); R0=float(np.interp(z,P[60:,1],P[60:,0])); R0-=.24*float(liso(2.3,3.4,z)*liso(9.1,8.1,z))*(1-abs(math.cos(7*a))); c=Vector((R0*math.cos(a),R0*math.sin(a),z)); q=Vector((math.cos(a),math.sin(a),-.12)).normalized(); w=Vector((-math.sin(a),math.cos(a),0)); u=q.cross(w); R=r.choice((.03,.04,.05,.07,.1))*r.uniform(.8,1.2); b=len(vs)
        for j in range(nv):
            f=math.pi/2*j/(nv-1)
            for i in range(nu): g=6.2832*i/nu; s=math.sin(g); vs.append(c+w*(R*math.cos(f)*math.cos(g))+Vector((0,0,1))*(R*math.cos(f)*s*(1.35 if s<0 else 1))+q*(R*.6*math.sin(f)))
        fs+=[tuple(x+b for x in f) for f in grade(nu,nv)]
    o=obj('suor',vs,fs,vidro('gota',.75)); o.visible_shadow=False; return o
