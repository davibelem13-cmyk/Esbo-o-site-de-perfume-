"""Vitrine: cada produto em partes. Gera, por parte k: etapa-k.png (tudo até k) e peca-k.png (só k, para cair).
uso: python3 cenas.py PASTA [produto] [largura]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from pecas import *
VM,BR,AM='#ea0c10','#ffffff','#ffc800'   # vermelho e amarelo da logo
def conf(): return [plast(VM),plast(BR),plast(AM)]
CHOC=lambda: mat('choc','#4a1c0d',.2,verniz=.75,gran=.18,esc=1.6)
def listrado(r1,r2,h,a,b,n=12,seg=96):
    return torno('copo',[(r1-.2,0),(r1,.06),(r2,h),(r2+.2,h+.05),(r2+.26,h+.24),(r2+.05,h+.34),(r2-.16,h+.2),(r1,.4)],a,seg,(n,b))

def taca():
    camera((0,0,7.6),62,19,98)
    P=[]
    P.append([listrado(2.6,3.95,6,plast(VM),plast(BR))])
    A=bola('a',2.8,massa('#e8415a',('#a30d22',2.6,.35)),1); A.location=(-1.65,-.6,7.15); P.append([A])
    B=bola('b',2.8,massa('#fff0cf',('#5a3a1a',7,.04)),2); B.location=(1.75,-.35,7.25); P.append([B])
    C=bola('c',2.8,massa('#7a4024'),3); C.location=(0,.15,10.55); P.append([C])
    P.append([calda('cal',C,CHOC(),1.02)])
    P.append([confeitos('cf',C,conf(),70,phmax=.95,desl=1.085)])
    w=biscoito('w',.55,8.4,mat('bis','#d9953f',.6,gran=.5,esc=5,var=.2)); w.location=(2.3,1.7,7.2); w.rotation_euler=(-.12,.42,0)
    c=cereja('ce',1,mat('cer','#d3051f',.1,.15,verniz=1),mat('cabo','#6d8a2a',.5)); c.location=(0,0,13.75)
    P.append([w]); P.append([c]); return P
def shake(cor='#ff8fb0',cald=None,topo=True,canu=(AM,BR),conf_=True,extra=None):
    camera((0,0,9.6),66,17,92)
    P=[]; vid=mat('vidro','#ffffff',.02,trans=1,ior=1.2)
    perf=[(0,0),(2.5,0),(2.55,.2),(2.2,.5),(.75,.95),(.7,1.5),(1.5,2.3),(2.15,3.6),(2.55,6),(2.95,9.4),(3.1,10.6),(3.02,10.72),(2.9,10.6),(2.75,9.4),(2.35,6),(1.95,3.7),(1.3,2.55),(0,2.2)]
    P.append([torno('vidro',perf,vid,128)])
    li=[(0,2.35),(1.2,2.62),(1.88,3.75),(2.28,6),(2.67,9.4),(2.76,10.2),(2.3,10.42),(0,10.5)]
    P.append([torno('liq',li,mat('shake',cor,.4,.3,var=.1),128)])
    ch=chantilly('ch',3.05,5.6,mat('nata','#fffaf2',.42,.45,gran=.25,esc=3,fino=.25)); ch.location=(0,0,10.0); P.append([ch])
    r=canudo('can',.36,12.5,plast(canu[0]),plast(canu[1])); r.location=(1.1,.7,8); r.rotation_euler=(-.05,.2,0); P.append([r])
    # fios de calda sobre a nata
    fio=[]
    m=CHOC() if cald is None else mat('cald'+cald,cald,.14,verniz=.8)
    nu=220; pts=[]
    for k in range(nu):
        u=k/(nu-1); a=u*2*math.pi*4.3; z=.62*(1-u)+.0; h=1-u
        rr=3.05*(u**.72)*1.0*(1-.12*(1-u)); pts.append((rr*math.cos(a)+.3*(1-u)**2,rr*math.sin(a),10.15+5.6*(1-u)*.98))
    cu=bpy.data.curves.new('fio','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.24; cu.bevel_resolution=4; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for q,p in zip(sp.points,pts): q.co=(*p,1); 
    fo=bpy.data.objects.new('fio',cu); cu.materials.append(m); bpy.context.scene.collection.objects.link(fo); P.append([fo])
    if conf_:
        rnd=random.Random(3); base=[]
        fake=bola('tmp',1,m,sub=(4,4)); fake['R']=1; vs=[]
        cf=confeitos('cf',fake,conf(),46,phmax=1.3,tam=(.11,.5),desl=3.0); bpy.data.objects.remove(fake)
        cf.scale=(.72,.72,.95); cf.location=(0,0,11.7); P.append([cf])
    c=cereja('ce',.98,mat('cer','#d3051f',.1,.15,verniz=1),mat('cabo','#6d8a2a',.5)); c.location=(.3,-.1,16.05); P.append([c]); return P
def picole(tipo,x=0,rot=0,z=0,y=0):
    """devolve um pivô com o picolé pronto"""
    e=bpy.data.objects.new('pv',None); bpy.context.scene.collection.objects.link(e); os_=PICOLES[tipo]()
    for o in os_: o.parent=e
    e.location=(x,y,z); e.rotation_euler=(0,rot,0); return [e]
def gelo(c,pont=None): return mat('gelo'+c,c,.24,.5,var=.28,gran=.4,esc=2.2,pont=pont,verniz=.3,geada=.75,fino=.35)
def creme(c,pont=None): return mat('cr'+c,c,.45,.35,var=.1,gran=.5,esc=2.5,pont=pont,geada=.35,fino=.5)
def pal(): return palito('p',mat('pal','#e6bd85',.6,veio=1,gran=.15,esc=6))
def simples(m): return lambda: [pal(),pic_corpo('pc',m())]
def banho(m,cob,z0=2.6,cast=None,inf=.16):
    def f():
        r=[pal(),pic_corpo('pc',m()),pic_corpo('ch',cob(),z0,PH,inf,.8)]
        if cast: r.append(castanhas_pic('cs',cast(),95,z0+.9,inf=inf+.05))
        return r
    return f
def foguete(): return [pal(),pic_corpo('p1',gelo(AM),0,3),pic_corpo('p2',gelo('#f4f8ff'),2.98,5.75),pic_corpo('p3',gelo(VM),5.73,PH)]
CAS=lambda: mat('cst','#e0a95c',.6); CB=lambda: mat('cbr','#fff3dd',.22,.2,verniz=.6,gran=.15,esc=1.6)
PICOLES={'foguete':foguete,
 'morango':simples(lambda:gelo('#ee2b48',('#8d0a1e',3.2,.3))),'limao':simples(lambda:gelo('#b8e04a')),'uva':simples(lambda:gelo('#6b2a9c')),
 'abacaxi':simples(lambda:gelo('#ffd83a',('#e8a800',2.5,.3))),'maracuja':simples(lambda:gelo('#ffb21a',('#2b1a10',2.6,.16))),'manga':simples(lambda:gelo('#ff9a1f')),
 'coco':simples(lambda:creme('#fffaf0',('#e9dcc4',3,.5))),'chocolate':simples(lambda:creme('#6a3420')),'milho':simples(lambda:creme('#ffdf7a',('#f0b429',2.4,.25))),
 'castanhas':banho(lambda:creme('#fff0cf'),CHOC,2.6,CAS),'brigadeiro':banho(lambda:creme('#7a3d24'),CHOC,2.2,lambda:mat('gran','#2a0d05',.4)),
 'ninho':banho(lambda:creme('#fff6dc'),CB,2.9),'morangochoc':banho(lambda:creme('#ff9db3',('#d11f3f',2.6,.25)),CHOC,3.2),
 'acai':banho(lambda:creme('#4a1a4e'),CB,4.2,lambda:mat('gra','#d99b45',.6)),'pistache':banho(lambda:creme('#b9cf7e'),lambda:mat('cp','#8fae4e',.2,verniz=.6),3,lambda:mat('pi','#6f8a35',.6))}
def picoles():
    camera((0,0,2.4),66,8,88)
    return [picole('castanhas',-4.3,-.52,-1.3,2.4),picole('abacaxi',4.3,.52,-1.3,2.2),picole('uva',-2.45,-.27,.1,1.1),picole('coco',2.45,.27,.1,1.0),picole('foguete',0,0,.9,-.6)]
def rotulo(txt,tam,m,loc,rot=(math.pi/2,0,0)):
    pass
def pote_vazio(k=1,a=None,b=None):
    return torno('pt',[(3.7*k,0),(3.95*k,.08),(4.02*k,1.2*k),(4.55*k,5.4*k),(4.73*k,5.45*k),(4.78*k,5.75*k),(4.63*k,5.85*k),(4.48*k,5.7*k),(3.8*k,.4)],a or plast(VM),144,(12,b or plast(AM)))
def pote():
    camera((0,0,5.7),64,24,94); P=[]
    tampa=torno('tp',[(0,.5),(4.6,.5),(4.85,.42),(4.9,.2),(4.9,-.35),(4.75,-.4),(4.7,.2),(0,.3)],mat('tpm',AM,.35,verniz=.3),128); tampa.location=(3.6,3.9,4.7); tampa.rotation_euler=(1.2,-.3,0)
    P.append([tampa]); P.append([pote_vazio()])
    for k,(c,p,x,y,z,s) in enumerate([('#6b3420',None,0,1.5,6.7,12),('#ffbf2e',('#2b1a10',3,.12),-2.15,-.9,5.8,11),('#fff0cf',('#5a3a1a',7,.04),2.2,-.8,5.85,13)]):
        o=bola('m%d'%k,3.0,massa(c,p),s); o.location=(x,y,z); P.append([o])
    o=bola('top',2.5,massa('#e8415a',('#a30d22',2.6,.35)),17); o.location=(0,-.3,9.0); P.append([o])
    # casquinha espetada
    seg=72; vs=[]; nv=50
    for j in range(nv):
        for i in range(seg):
            h=4.9*j/(nv-1); t=6.2832*i/seg; g=.05*(math.cos(12*t+h*4.2)**8+math.cos(12*t-h*4.2)**8); r=.12+1.32*j/(nv-1)+g; vs.append((r*math.cos(t),r*math.sin(t),h))
    c=obj('cone',vs,grade(seg,nv),mat('bis','#e0a050',.6,gran=.4,esc=6,var=.15)); c.location=(.7,-.2,15.2); c.rotation_euler=(math.pi-.05,.3,0); c.location=(1.0,-.2,15.3)
    P.append([c]); return P
CENAS={'taca':taca,'shake':shake,'picoles':picoles,'pote':pote}
def todos(o): return [o]+list(o.children_recursive)
if __name__=='__main__':
    pasta=sys.argv[1]; L=int(sys.argv[3]) if len(sys.argv)>3 else 720
    for n in ([sys.argv[2]] if len(sys.argv)>2 and sys.argv[2]!='-' else CENAS):
        cena(L,L*4//3,36); P=CENAS[n](); os.makedirs(f'{pasta}/{n}',exist_ok=True)
        if '--fim' in sys.argv: render(f'{pasta}/{n}/fim.png'); continue
        def so(ks):
            for k,g in enumerate(P):
                for o in g:
                    for x in todos(o): x.hide_render=k not in ks
        for k in range(len(P)):
            so(range(k+1)); render(f'{pasta}/{n}/etapa-{k}.png')
            if k: so([k]); render(f'{pasta}/{n}/peca-{k}.png')
        print('OK',n,len(P))
