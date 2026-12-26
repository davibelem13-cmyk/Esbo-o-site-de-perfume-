"""uso: python3 cenas.py PASTA LARGURA nome [nome...]   (sem nome = todas)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from pecas import *
def quatro(f,d=2.35,g=.3):
    for i,(x,y) in enumerate(((-1,1),(1,1),(-1,-1),(1,-1))): poe(f(i+1),d*x+(.25 if y>0 else -.25),d*.93*y,.06,g*(i-1.5))
def dois(f,d=2.05,k=1.32): poe(f(1),-.3,d,1.1,.22,k=k); poe(f(2),.3,-d,1.1,.22,k=k)
R1=lambda s: rolo([(SAL(),(1.05,.85),-.45,.35,.2),(CRE(),(.95,.8),.45,.35,-.1),(PEP(),(1.0,.55),0,-.5,.1)],fora='gergelim',sem=s)
R2=lambda s: rolo([(KAN(),(1.0,.8),-.42,.35,.3),(MAN(),(.9,.8),.48,.3,0),(PEP(),(1.0,.55),0,-.5,.1)],fora='tobiko',sem=s)
def R3(s):
    def topo(H): return riscos([(-1.7,-.5),(-.9,.8),(-.2,-.8),(.6,.8),(1.2,-.6),(1.7,.4)],lambda x,y:H+.24,m_tare(),.13)+cebolinha([(.4,.2,H+.3),(-.6,-.3,H+.3),(-.1,.7,H+.3)],s)
    return rolo([(PELE(),(1.2,.8),-.25,.35,.2),(CRE(),(.9,.7),.45,-.3,.4),(PELE(),(.7,.5),-.4,-.45,0)],fora='gergelim',sem=s,topo=topo)
def R4(s):
    def topo(H): return riscos([(-1.8,-.4),(-1,.8),(-.2,-.8),(.6,.8),(1.3,-.6),(1.9,.3)],lambda x,y:H+.26,m_tare(),.16)+cebolinha([(.5,.3,H+.32),(-.5,-.2,H+.32),(0,-.8,H+.3)],s)
    return rolo([(SAL(),(1.15,.95),-.4,.2,.2),(CRE(),(.95,.9),.45,-.1,-.1)],R=2.0,H=2.4,fora='panko',sem=s,topo=topo)
def hosso(m): return lambda s: rolo([(m(),(1.05,.95),0,0,.3*s)],R=1.45,H=2.3,fora='nori',sem=s)
def seis(f):
    for i,(x,y) in enumerate(((-3.1,1.4),(0,1.85),(3.1,1.4),(-3.1,-1.7),(0,-1.35),(3.1,-1.7))): poe(f(i+1),x,y,.06,i*.8)
def sashimi():
    for i in range(5): poe(fatia(i+1),-3.5+1.62*i,.3-.1*i,1.05+.05*i,1.3,0,-.5,k=1.12)
    gengibre(4.3,-2.5,.1,2,6)
def tem(): poe(temaki(3),-3.0,-2.3,3.0,.62,0,.24,1.08)
PRODUTOS={
 'pepino':('azul',lambda:seis(hosso(PEP))),'hossosalmao':('azul',lambda:seis(hosso(SAL))),'tamago':('azul',lambda:dois(lambda s:nigiri('tamago',s))),
 'nigirisalmao':('wasabi',lambda:dois(lambda s:nigiri('salmao',s))),'california':('wasabi',lambda:quatro(R2)),'skin':('wasabi',lambda:quatro(R3)),
 'filadelfia':('gema',lambda:quatro(R1)),'hot':('gema',lambda:quatro(R4)),'camarao':('gema',lambda:dois(lambda s:nigiri('camarao',s))),'atum':('gema',lambda:dois(lambda s:nigiri('atum',s))),
 'joy':('laca',lambda:(poe(joy(1),-2.5,.9,.05,.5,k=1.1),poe(joy(2),2.4,-1.0,.05,.5,k=1.1))),'flambado':('laca',lambda:dois(lambda s:nigiri('flambado',s))),'sashimi':('laca',sashimi),'temaki':('laca',tem)}
# ---------- combinados: tábua redonda de madeira ----------
def tabua(R):
    k=No('mad','#c98f4e',.5,0,.1,.12); k.pinta(k.faixa(k.ruido(2.2,8,k.mapa((.28,3.2,1))),.42,.62),'#a5682f'); k.relevo(k.ruido(3,8,k.mapa((.3,4,1))),.2)
    return torno('tab',[(0,0),(R-.2,0),(R-.05,-.05),(R,-.2),(R,-1),(R-.15,-1.15),(0,-1.15)],k.m,180)
def combo(aneis,centro,R):
    """aneis: [(raio,[fábricas em volta])]"""
    def f():
        tabua(R); s=1
        for r,L in aneis:
            n=len(L)
            for i,(q,ry) in enumerate(L): a=2*math.pi*i/n+math.pi/2+.1; s+=1; poe(q(s),r*math.cos(a),r*math.sin(a),1.0 if ry else .05,a if ry else a*1.3)
        centro()
    return f
nS,nC,nA,nF=[(lambda t:(lambda s:nigiri(t,s),1))(t) for t in('salmao','camarao','atum','flambado')]
u1,u2,u3,u4=(R1,0),(R2,0),(R3,0),(R4,0); hs,hp=(hosso(SAL),0),(hosso(PEP),0)
def meio(): gengibre(-.9,.4,0,1); pasta(1.2,-.3,0)
def meioj(): poe(joy(4),-1.2,1.4,.05,.2); poe(joy(5),1.4,-1.0,.05,.2); gengibre(-1.6,-1.7,0,1,6); pasta(2.2,1.9,0)
COMBOS={'meia':(combo([(2.0,[hs,hp,hs]),(6.3,[u1,u4,u1,u4,u1,u4,u1,u4,u1])],lambda:0,9.3),20.8),
 'inteira':(combo([(5.0,[u1,u4]*4),(10.6,[nS,nC,nS,nA]*4)],meio,14.3),31.8),
 'voltaemeia':(combo([(6.3,[u1,u4,u2,u3,u1,u4,u2,u1,u4,u3]),(12.6,[nS,nF,nC,nS,nA,nC]*4)],meioj,16.4),36.6)}
if __name__=='__main__':
    pasta_,L=sys.argv[1],int(sys.argv[2]); os.makedirs(pasta_,exist_ok=True); bpy.context
    for n in sys.argv[3:] or [*PRODUTOS,*COMBOS]:
        if n in PRODUTOS:
            cena(L,L*7//8,32); c,f=PRODUTOS[n]; camera(15.4,(0,0,.9)); prato(c); f()
        else:
            f,w=COMBOS[n]; cena(L,L*7//8,32); camera(w,(0,0,.6)); 
            for o in bpy.data.objects:
                if o.type=='LIGHT': k=w/20; o.location*=k; o.data.energy*=k*k; o.data.size*=k; o.data.size_y*=k
            f()
        bpy.context.scene.render.filepath=f'{pasta_}/{n}.png'; bpy.ops.render.render(write_still=True); print('OK',n,flush=True)
