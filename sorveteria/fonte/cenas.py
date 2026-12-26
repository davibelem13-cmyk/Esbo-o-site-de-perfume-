"""Vitrine: cada produto em partes. Gera, por parte k: etapa-k.png (tudo até k) e peca-k.png (só k, para cair).
uso: python3 cenas.py PASTA [produto] [largura]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from pecas import *; import desenhos
VM,BR,AM='#ea0c10','#ffffff','#ffc800'   # vermelho e amarelo da logo
def conf(): return [plast(VM),plast(BR),plast(AM)]
CHOC=lambda: mat('choc','#4a190a',.22,.08,verniz=.9,gran=.12,esc=1.3)
desenhos.logo()
def papel(n,*a,**k): return mat('papel'+n,'#ffffff',.42,verniz=.25,img=desenhos.rotulo(n,*a,**k),gran=.05,esc=14)
def copo(r1=2.6,r2=3.95,h=6,n='copo',logo=5.6,lz=3.05,k=1,sem=2):
    """copo de papel impresso: corpo com a logo, borda enrolada e fundo recuado"""
    L=math.hypot(r2-r1,h); g=2*math.pi*(r1+r2)/2
    e=torno('copo',[(r1*k,0),(r2*k,h*k)],papel(n,g,L,logo,lz,sem=sem),160,mapa=[0,1])
    br=mat('borda','#fffaf0',.4,verniz=.3,gran=.05,esc=10); q=.17*k; c=(r2*k+.02,h*k+.02)
    b=torno('aro',[(c[0]+q*math.cos(a),c[1]+q*math.sin(a)) for a in np.linspace(-math.pi*.5,math.pi*1.5,20)],br,160); b.parent=e
    d=torno('dentro',[(r2*k-.06,h*k+.1),(r1*k-.06,.3*k),(0,.3*k)],br,160); d.parent=e
    p=torno('pe',[(r1*k-.12,.06),(r1*k-.02,-.02),(r1*k+.03,.05),(r1*k+.02,.16*k)],br,160); p.parent=e; return e
def taca():
    camera((0,0,7.6),62,19,98)
    P=[]
    P.append([copo()])
    A=bola('a',2.7,massa('#e8415a',('#a30d22',2.6,.35)),1); A.location=(-1.5,-.6,7.55); P.append([A])
    B=bola('b',2.7,massa('#ffe9c6',('#5a3a1a',7,.05)),2); B.location=(1.6,-.35,7.6); P.append([B])
    C=bola('c',2.8,massa('#7a4024'),3); C.location=(0,.15,10.85); P.append([C])
    P.append([calda('cal',C,CHOC(),1.02)])
    P.append([confeitos('cf',C,conf(),70,phmax=.95,desl=1.085)])
    w=biscoito('w',.55,8.4,mat('bis','#d08a35',.55,.15,gran=.35,esc=6,var=.45)); w.location=(2.2,1.7,7.5); w.rotation_euler=(-.12,.42,0)
    c=cereja('ce',1,mat('cer','#c00018',.12,.35,var=.3,verniz=1,raio=.5),mat('cabo','#6d8a2a',.5)); c.location=(0,0,14.05)
    P.append([w]); P.append([c]); return P
def shake(cor='#ff8fb0',cald=None,topo=True,canu=(AM,BR),conf_=True,extra=None):
    camera((0,0,9.6),66,17,92)
    P=[]; vid=mat('vidro','#ffffff',.02,trans=1,ior=1.2)
    perf=[(0,0),(2.5,0),(2.55,.2),(2.2,.5),(.75,.95),(.7,1.5),(1.5,2.3),(2.15,3.6),(2.55,6),(2.95,9.4),(3.1,10.6),(3.02,10.72),(2.9,10.6),(2.75,9.4),(2.35,6),(1.95,3.7),(1.3,2.55),(0,2.2)]
    P.append([torno('vidro',suave(perf),vid,192)])
    li=[(0,2.35),(1.2,2.62),(1.88,3.75),(2.28,6),(2.67,9.4),(2.76,10.2),(2.3,10.42),(0,10.5)]
    li=suave(li); zz=[max(0,min(1,(z-2.35)/8.1)) for _,z in li]; P.append([torno('liq',li,mat('shake',cor,.35,.35,img=desenhos.pingado(cor[1:]+(cald or 'x')[1:],cor,cald or '#4a1c0d'),gran=.12,esc=5),192,mapa=zz)])
    ch=chantilly('ch',3.05,5.0,mat('nata','#fff8ea',.38,.6,gran=.12,esc=5,fino=.12,verniz=.15,raio=.4)); ch.location=(0,0,10.0); P.append([ch])
    r=canudo('can',.36,12.5,plast(canu[0]),plast(canu[1])); r.location=(1.1,.7,8); r.rotation_euler=(-.05,.2,0); P.append([r])
    # calda sobre a nata
    m=CHOC() if cald is None else mat('cald'+cald,cald,.12,.15,verniz=1)
    f=calda_nata('fio',3.05,5.0,m); f.location=ch.location; P.append([f])
    if conf_:
        rnd=random.Random(3); base=[]
        fake=bola('tmp',1,m,sub=(4,4)); fake['R']=1; vs=[]
        cf=confeitos('cf',fake,conf(),46,phmax=1.3,tam=(.11,.5),desl=3.0); bpy.data.objects.remove(fake)
        cf.scale=(.72,.72,.95); cf.location=(0,0,11.7); P.append([cf])
    c=cereja('ce',.98,mat('cer','#c00018',.12,.35,var=.3,verniz=1,raio=.5),mat('cabo','#6d8a2a',.5)); c.location=(.3,-.1,15.5); P.append([c]); return P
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
def pote_vazio(k=1): return copo(3.9,4.62,5.4,'pote',6.6,2.75,k,5)
def pote():
    camera((0,0,5.7),64,24,94); P=[]
    tampa=torno('tp',[(0,.5),(4.6,.5),(4.85,.42),(4.9,.2),(4.9,-.35),(4.75,-.4),(4.7,.2),(0,.3)],mat('tpm',AM,.35,verniz=.3),128); tampa.location=(3.6,3.9,4.7); tampa.rotation_euler=(1.2,-.3,0)
    P.append([tampa]); P.append([pote_vazio()])
    for k,(c,p,x,y,z,s) in enumerate([('#6b3420',None,0,1.5,7.2,12),('#ffbf2e',('#2b1a10',3,.12),-1.9,-.9,6.5,11),('#ffe9c6',('#5a3a1a',7,.05),1.95,-.8,6.55,13)]):
        o=bola('m%d'%k,3.0,massa(c,p),s); o.location=(x,y,z); P.append([o])
    o=bola('top',2.5,massa('#e8415a',('#a30d22',2.6,.35)),17); o.location=(0,-.3,9.6); P.append([o])
    # casquinha espetada
    seg=240; vs=[]; nv=160
    for j in range(nv):
        for i in range(seg):
            h=4.9*j/(nv-1); t=6.2832*i/seg; g=.07*(math.cos(12*t+h*4.2)**8+math.cos(12*t-h*4.2)**8); r=.12+1.32*j/(nv-1)+g; vs.append((r*math.cos(t),r*math.sin(t),h))
    c=obj('cone',vs,grade(seg,nv),mat('bis','#d6903f',.55,.15,gran=.35,esc=6,var=.4)); c.location=(.7,-.2,15.2); c.rotation_euler=(math.pi-.05,.3,0); c.location=(1.0,-.2,15.9)
    P.append([c]); return P
CENAS={'taca':taca,'shake':shake,'picoles':picoles,'pote':pote}
def todos(o): return [o]+list(o.children_recursive)
if __name__=='__main__':
    pasta=sys.argv[1]; L=int(sys.argv[3]) if len(sys.argv)>3 else 720
    for n in ([sys.argv[2]] if len(sys.argv)>2 and sys.argv[2]!='-' else CENAS):
        cena(L,L*4//3,24); P=CENAS[n](); os.makedirs(f'{pasta}/{n}',exist_ok=True)
        if '--fim' in sys.argv: render(f'{pasta}/{n}/fim.png'); continue
        def so(ks):
            for k,g in enumerate(P):
                for o in g:
                    for x in todos(o): x.hide_render=k not in ks
        for k in range(len(P)):
            so(range(k+1)); render(f'{pasta}/{n}/etapa-{k}.png')
            if k: so([k]); render(f'{pasta}/{n}/peca-{k}.png')
        print('OK',n,len(P))
