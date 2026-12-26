"""Vitrine: cada produto em partes. Gera, por parte k: etapa-k.png (tudo até k) e peca-k.png (só k, para cair).
uso: python3 cenas.py PASTA [produto] [largura]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from pecas import *; import desenhos, shake as S
VM,BR,AM='#ea0c10','#ffffff','#ffc800'   # vermelho e amarelo da logo
def conf(): return [plast(VM),plast(BR),plast(AM)]
CHOC=lambda: mat('choc','#4a190a',.22,.08,verniz=.9,gran=.12,esc=1.3)
desenhos.logo()
def papel(n,*a,**k): return mat('papel'+n,'#ffffff',.42,verniz=.25,img=desenhos.rotulo(n,*a,**k),gran=.05,esc=14)
def copo(r1=3.7,r2=4.75,h=4.4,n='copo',logo=6.4,lz=2.2,k=1,sem=2):
    """pote de papel da loja: corpo vermelho com a logo, borda enrolada e fundo recuado"""
    L=math.hypot(r2-r1,h); g=2*math.pi*(r1+r2)/2
    e=torno('copo',[(r1*k,0),(r2*k,h*k)],papel(n,g,L,logo,lz,sem=sem),200,mapa=[0,1])
    br=mat('borda','#fffaf0',.4,verniz=.3,gran=.05,esc=10); q=.17*k; c=(r2*k+.02,h*k+.02)
    b=torno('aro',[(c[0]+q*math.cos(a),c[1]+q*math.sin(a)) for a in np.linspace(-math.pi*.5,math.pi*1.5,20)],br,160); b.parent=e
    d=torno('dentro',[(r2*k-.06,h*k+.1),(r1*k-.06,.3*k),(0,.3*k)],br,160); d.parent=e
    p=torno('pe',[(r1*k-.12,.06),(r1*k-.02,-.02),(r1*k+.03,.05),(r1*k+.02,.16*k)],br,160); p.parent=e; return e
def canudinhos():
    """os dois canudinhos de biscoito da loja: claros, com um fio de caramelo enrolado"""
    a=mat('bis','#f1dfbb',.6,.2,gran=.3,esc=7,var=.12); b=mat('fio','#b9762c',.5,.1); o=[]
    for loc,rot,s in (((2.35,1.0,3.6),(-.08,.1,0),0),((3.2,.35,3.3),(-.05,.33,0),2)):
        w=biscoito('w',.5,7.4,a); w.data.materials.append(b); k=np.arange(len(w.data.polygons)); f=((k%200)/200*(-1)+(k//200)/419*(6.5 if s==0 else 5.5))%1
        w.data.polygons.foreach_set('material_index',(f<.11).astype('i4')); w.location=loc; w.rotation_euler=rot; o.append(w)
    return o
def colher():
    """cabo da colher roxa, espetada atrás"""
    m=mat('roxo','#5a2a8c',.32,verniz=.5); vs=[]; nu,nv=40,70; L=6.6
    for j in range(nv):
        u=j/(nv-1); w=.3+.26*u**1.5; e=.17; k=1 if u<.95 else math.sqrt(max(.0004,1-((u-.95)/.05)**2)); y=.5*math.sin(u*2.6)
        for i in range(nu): t=6.2832*i/nu; c,s=math.cos(t),math.sin(t); vs.append((w*k*math.copysign(abs(c)**.5,c),y+e*k*math.copysign(abs(s)**.7,s),L*u))
    o=obj('colher',vs,grade(nu,nv)+[tuple((nv-1)*nu+i for i in range(nu))],m); o.location=(-1.5,1.7,6.4); o.rotation_euler=(-.1,-.42,.25); return o
def bolinhas(bs,n=150,sem=7,r0=.19):
    """bolinhas de chocolate branco e preto, em montinhos sobre as bolas"""
    r=random.Random(sem); M=[mat('bp','#f7ead2',.3,.2,verniz=.5),mat('bb','#3a170c',.28,verniz=.6)]; C=[]; d0,_,_=esfera(16,10); Vs=[]; mi=[]
    mont=[(b,math.acos(1-r.random()*.42),r.uniform(0,6.283)) for b in bs for _ in range(6)]; t=0
    while len(C)<n*len(bs) and t<60000:
        t+=1; b,ph,a=r.choice(mont); d=np.array([math.sin(ph)*math.cos(a),math.sin(ph)*math.sin(a),math.cos(ph)])+np.array([r.gauss(0,.3) for _ in range(3)]); d/=np.linalg.norm(d)
        if d[2]<.12: continue
        R=b['R']; q=r0*r.uniform(.85,1.12); p=np.array(b.location)+d*(R*float(bola_r(d[None],b['sem'],1)[0])+q*.75+(.06 if r.random()<.5 else 0))
        if any(np.linalg.norm(p-np.array(x.location))<x['R']*.99 for x in bs if x is not b) or any((p-c)@(p-c)<(q+e)**2*.92 for c,e in C): continue
        C.append((p,q)); Vs.append(d0*q+p); mi+=[r.choice((0,0,1,1,1))]*(16*9)
    f=grade(16,10); F=[tuple(x+k*160 for x in y)[::-1] for k in range(len(C)) for y in f]; o=obj('bol',np.concatenate(Vs),F,M); o.data.polygons.foreach_set('material_index',mi); return o
CAM=lambda: camera((0,0,6.5),62,20,128)
CAMQ=lambda: camera((0,0,6.1),62,20,122)
def taca():
    """o pote montado como na loja: três bolas, calda, bolinhas, dois canudinhos e a colher roxa"""
    CAM(); P=[[copo()]]
    B=bola('b',2.75,massa('#fff0cf',('#6b4a22',7,.04)),2); B.location=(-1.85,-.5,5.75); P.append([B])
    C=bola('c',2.95,massa('#7a4024'),3); C.location=(.55,1.05,7.9); P.append([C])
    A=bola('a',2.5,massa('#f08a9c',('#c22a42',2.6,.3)),1); A.location=(1.35,-1.35,5.45); P.append([A])
    P.append([calda('c%d'%k,b,CHOC(),l,g,s) for k,(b,l,g,s) in enumerate(((B,.72,7,3),(C,.85,8,5),(A,.8,7,8)))])
    P.append([bolinhas([B,C,A],70)]); P.append(canudinhos()); P.append([colher()]); return P
def shake(cor='#ff8fb0',cald=None,canu=(AM,BR),cobre=None,fruta='cereja',grao=None):
    """partes: copo, bebida, chantilly, canudo, calda, crocante (cobre=cor; sem cor, confeitos) e fruta"""
    camera((0,0,9.3),66,17,92); q=cald or '#4a1c0d'
    v=S.copo_vidro(); g=S.suor(); g.parent=v; P=[[v],[S.bebida(cor[1:]+q[1:],cor,q,grao)]]
    n=S.corda('nata',mat('nata','#fffaf1',.42,.6,gran=.1,esc=6,fino=.18,verniz=.1,raio=.35)); P.append([n])
    r=S.canudo_papel(*canu); r.location=(1.25,.9,8.4); r.rotation_euler=(-.05,.2,0); P.append([r])
    P.append([S.fio('fio',n,CHOC() if cald is None else mat('cald'+cald,cald,.12,.2,verniz=1,raio=.2))])
    P.append([S.crocante('cr',n,mat('croc',cobre,.5,.1,var=.4,verniz=.15),95) if cobre else S.crocante('cf',n,conf(),75,conf=True)])
    P.append([S.morango_fruta((.15,-.25,14.75)) if fruta=='morango' else S.cereja_calda((.1,-.15,14.75))]); return P
def picole(tipo,x=0,rot=0,z=0,y=0):
    """devolve um pivô com o picolé pronto"""
    e=bpy.data.objects.new('pv',None); bpy.context.scene.collection.objects.link(e); os_=PICOLES[tipo]()
    for o in os_: o.parent=e
    e.location=(x,y,z); e.rotation_euler=(0,rot,0); return [e]
AGUA=lambda: mat('agua','#ffffff',.02,trans=1,ior=1.33)
def F(n): return desenhos.fruta(n)
def gelo(c,fr=None): return mat('gelo'+c,c,.2,.75,var=.2,gran=.22,esc=2.4,fruta=fr and F(fr),verniz=.45,geada=.6,fino=.22,raio=.7)
def creme(c,fr=None): return mat('cr'+c,c,.42,.6,var=.08,gran=.35,esc=5,fruta=fr and F(fr),geada=.25,fino=.35,verniz=.12,raio=.4)
def pal(): return palito('p',mat('pal','#e2b67c',.6,veio=1,gran=.15,esc=6))
def simples(m,gotas=0): return lambda: [pal(),pic_corpo('pc',m())]+([orvalho('or',AGUA(),gotas)] if gotas else [])
def banho(m,cob,z0=2.6,cast=None,inf=.17):
    def f():
        a,b=pic_corpo('pc',m()),pic_corpo('ch',cob(),z0,PH,inf,.8); q=a.data.materials[0]; e=mat('miolo','#ffffff',.6,.12,var=.08,gran=.7,esc=4,fino=.5,raio=.15); pinta(e,cor_de(q)); morde([a,b],e); r=[pal(),a,b]
        if cast:
            k=castanhas_pic('cs',cast(),130,z0+.8,inf=inf); r.append(k)
            for o in [k]+list(k.children): tira(o)
        return r
    return f
def cor_de(m): return m['cor']
def pinta(m,h):
    for n in m.node_tree.nodes:
        if n.type=='MIX' and n.data_type=='RGBA': n.inputs[6].default_value=tuple(x*.93 for x in lin(h)[:3])+(1,); n.inputs[7].default_value=tuple(min(1,x*1.05) for x in lin(h)[:3])+(1,)
def tira(o,c=(1.75,0,PH-.55),R=2.12):
    """apaga os pedaços que cairiam dentro da mordida"""
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); visto=set(); fora=[]
    for v in bm.verts:
        if v in visto: continue
        ilha=[]; p=[v]
        while p:
            x=p.pop()
            if x in visto: continue
            visto.add(x); ilha.append(x); p+=[e.other_vert(x) for e in x.link_edges]
        m=sum((x.co for x in ilha),Vector())/len(ilha)
        if math.hypot(m.x-c[0],m.z-c[2])<R: fora+=ilha
    bmesh.ops.delete(bm,geom=fora,context='VERTS'); bm.to_mesh(o.data); bm.free()
def foguete(): return [pal(),pic_corpo('p1',gelo(AM),0,3),pic_corpo('p2',gelo('#f4f8ff'),2.98,5.75),pic_corpo('p3',gelo(VM),5.73,PH),orvalho('or',AGUA(),90)]
CAS=lambda: mat('cst','#cf924a',.5,.2,var=.45,verniz=.2); CB=lambda: mat('cbr','#fff0d2',.26,.3,verniz=.7,gran=.1,esc=1.4)
PICOLES={'foguete':foguete,
 'morango':simples(lambda:gelo('#fb6a7c','morango'),80),'limao':simples(lambda:gelo('#c9de7c','limao'),80),'uva':simples(lambda:gelo('#7a34ab','uva'),80),
 'abacaxi':simples(lambda:gelo('#ffe88c','abacaxi'),80),'maracuja':simples(lambda:gelo('#ffb41c','maracuja'),80),'manga':simples(lambda:gelo('#ffa42c','manga'),80),
 'coco':simples(lambda:creme('#fbf1e0','coco')),'chocolate':simples(lambda:creme('#6a3420','chocolate')),'milho':simples(lambda:creme('#ffdf7a','milho')),
 'castanhas':banho(lambda:creme('#ffe3b8'),CHOC,2.6,CAS),'brigadeiro':banho(lambda:creme('#7a3d24'),CHOC,2.2,lambda:mat('gran','#2a0d05',.3,verniz=.5)),
 'ninho':banho(lambda:creme('#ffd99c'),CB,2.9),'morangochoc':banho(lambda:creme('#ff9db3'),CHOC,3.2),
 'acai':banho(lambda:creme('#5a1f60'),CB,4.2,lambda:mat('gra','#d99b45',.5,var=.4)),'pistache':banho(lambda:creme('#b9cf7e'),lambda:mat('cp','#8fae4e',.22,.2,verniz=.8),3,lambda:mat('pi','#6f8a35',.5,var=.4))}
def picoles():
    camera((0,0,2.4),66,8,88)
    return [picole('castanhas',-4.3,-.52,-1.3,2.4),picole('abacaxi',4.3,.52,-1.3,2.2),picole('uva',-2.45,-.27,.1,1.1),picole('coco',2.45,.27,.1,1.0),picole('foguete',0,0,.9,-.6)]
def pote_vazio(k=1): return copo(3.9,4.62,5.4,'pote',6.9,2.6,k,5)
def pote():
    camera((0,0,5.7),64,24,94); P=[]
    tampa=torno('tp',[(0,.5),(4.6,.5),(4.85,.42),(4.9,.2),(4.9,-.35),(4.75,-.4),(4.7,.2),(0,.3)],mat('tpm',AM,.35,verniz=.3),128); tampa.location=(3.6,3.9,4.7); tampa.rotation_euler=(1.2,-.3,0)
    P.append([tampa]); P.append([pote_vazio()])
    for k,(c,p,x,y,z,s) in enumerate([('#6b3420',None,0,1.5,7.2,12),('#ffbf2e',('#2b1a10',3,.12),-1.9,-.9,6.5,11),('#ffe9c6',('#5a3a1a',7,.05),1.95,-.8,6.55,13)]):
        o=bola('m%d'%k,3.0,massa(c,p),s); o.location=(x,y,z); P.append([o])
    o=bola('top',2.5,massa('#e8415a',('#a30d22',2.6,.35)),17); o.location=(0,-.3,9.6); P.append([o])
    w=canudinhos()
    for x in w: x.location=(x.location[0]-.1,x.location[1]+.9,x.location[2]+3)
    P.append(w); return P
CENAS={'taca':taca,'shake':shake,'picoles':picoles,'pote':pote}
def todos(o): return [o]+list(o.children_recursive)
if __name__=='__main__':
    pasta=sys.argv[1]; L=int(sys.argv[3]) if len(sys.argv)>3 else 720
    for n in ([sys.argv[2]] if len(sys.argv)>2 and sys.argv[2]!='-' else CENAS):
        cena(L,L*4//3,80 if n=='shake' else 24); P=CENAS[n](); os.makedirs(f'{pasta}/{n}',exist_ok=True)
        if '--fim' in sys.argv: render(f'{pasta}/{n}/fim.png'); continue
        def so(ks):
            for k,g in enumerate(P):
                for o in g:
                    for x in todos(o): x.hide_render=k not in ks
        for k in range(len(P)):
            so(range(k+1)); render(f'{pasta}/{n}/etapa-{k}.png')
            if k: so([k]); render(f'{pasta}/{n}/peca-{k}.png')
        print('OK',n,len(P))
