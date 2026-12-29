s=open('perto.py').read()
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
def corpo(nome,novo):
    global s; i=s.index('def '+nome+'('); j=s.index('\ndef ',i+5); s=s[:i]+novo.strip('\n')+s[j:]
r("def m_nori():","""def fotouv(k,arq,attr='guv',ext='EXTEND'):
    a=k.n('ShaderNodeAttribute',attribute_name=attr); t=k.n('ShaderNodeTexImage',extension=ext,interpolation='Cubic')
    t.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex','david',arq),check_existing=True); k.liga(a.outputs['Vector'],t.inputs[0]); return t.outputs[0]
def m_foto(nome,arq,rug,sss,raio,verniz,ganho,sat,rel,cor=(1,.5,.35)):
    \"\"\"foto do David colada na peca, com relevo tirado dela mesma\"\"\"
    k=No(nome,'#ffffff',rug,sss,raio,verniz); t=fotouv(k,arq); cor_foto(k,t,ganho,sat); k.p.inputs['Subsurface Radius'].default_value=cor; k.p.inputs['Coat Roughness'].default_value=.18; return k.relevo(t,rel,.05).m
def m_nori():""")
corpo('m_nori',"""
def m_nori():
    k=rest(No('nori','#0b1a0d',.42,0,.1,.22)); t=foto(k,'david/nori.png',(1/8.4,.02,0),(-.02,1/8.4,0),.37); cor_foto(k,t,1.12,.95)
    return k.relevo(t,1,.13).relevo(k.ruido(1.1,4),.4,.12).m""")
corpo('m_arroz',"""
def m_arroz():
    \"\"\"cada grao recebe a foto de um grao de verdade (16 recortes da foto do David)\"\"\"
    k=rest(No('arroz','#fffaf0',.34,.6,.22,.5)); I=k.p.inputs; I['Subsurface Radius'].default_value=(1,.88,.72); I['Coat Roughness'].default_value=.16
    t=fotouv(k,'p_graos.png'); cor_foto(k,t,1.22,.75)
    I['Emission Color'].default_value=lin('#fff1dc'); I['Emission Strength'].default_value=.03
    return k.relevo(t,.6,.035).relevo(k.ruido(9,4),.25,.015).m""")
corpo('m_salmao',"""
def m_salmao(esc=6.2,desl=(.13,.42,.31)):
    \"\"\"foto do salmao por cima e a foto das fibras do corte nos lados\"\"\"
    k=rest(No('salmao','#f2561a',.3,.4,.3,.7)); c=caixa(k,'david/salmao-cima.png',esc,desl); l=caixa(k,'david/salmao-lado.png',esc*.8,desl)
    a=k.n('ShaderNodeAttribute',attribute_name='topo'); m=k.n('ShaderNodeMix',data_type='RGBA'); k.liga(a.outputs['Fac'],m.inputs[0]); k.liga(l,m.inputs[6]); k.liga(c,m.inputs[7]); t=m.outputs[2]; cor_foto(k,t,1.08,.92,.503)
    k.p.inputs['Subsurface Radius'].default_value=(1,.36,.16); k.p.inputs['Coat Roughness'].default_value=.15
    k.liga(k.faixa(k.ruido(1.1,4),.35,.7,.2,.42),k.p.inputs['Roughness'])
    return k.relevo(t,.6,.05).relevo(k.ruido(.9,3),.4,.12).m""")
corpo('m_creme',"""
def m_creme():
    k=rest(No('creme','#fdf5e2',.36,.4,.3,.3)); t=caixa(k,'david/cream.png',4.2); cor_foto(k,t,1.09,.9); return k.relevo(t,1,.10).relevo(k.ruido(1.6,4),.25,.08).m""")
corpo('m_bambu',"""
def m_bambu():
    k=No('bambu','#dcb478',.46,.0,.1,.12); t=fotouv(k,'p_varas.png',ext='MIRROR'); cor_foto(k,t,1.0,.95); return k.relevo(t,.35,.03).m""")
# coordenadas: grao, vara, topo do salmao
r("def repouso(o,n,g):\n","""def repouso(o,n,g):
    V=_G[0]; c=g.integers(0,16,n); fu=g.choice([-1,1],n)[:,None]; fv=g.choice([-1,1],n)[:,None]
    u=(.5+.43*fu*np.clip(V[None,:,2]/.298,-1,1)+c[:,None]%4)/4; v=1-(.5+.41*fv*np.clip(V[None,:,0]/.18,-1,1)+c[:,None]//4)/4
    o.data.attributes.new('guv','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.stack([u,v,0*u],2).astype(np.float32).ravel())
""")
r("s.bm.append(m);","s.bm.append(m); GV.append(((xx+i*5.77)/9.5,1-((i*13)%32+.5-.47*math.cos(q))/32,0));")
r("na,nx=9,12;","na,nx=14,12; GV=[];"); r("grava(s.oB,'vara',Va,'FLOAT')","grava(s.oB,'guv',GV)")
r("fim[0]*5])); s.B.append(","fim[0]*5])); grava(o,'topo',sua(.55,.9,np.abs(np.tile(sec[:,1],nx))/(h/2)),'FLOAT'); s.B.append(")
# faces do corte: a foto do maki com relevo de verdade
i=s.index("            for lado,x in ((-1,x0),(1,x1)):"); j=s.index("            pv=bpy.data.objects.new('fatia%d'%i,None)")
s=s[:i]+"""            for lado,x in ((-1,x0),(1,x1)):
                kk=(i*2+(lado>0))%4; nr,nt=80,230; ra=np.linspace(.004,1,nr); ta=np.arange(nt)*2*math.pi/nt; RA,TA=np.meshgrid(ra,ta,indexing='ij'); u,w=(RA*np.cos(TA)).ravel(),(RA*np.sin(TA)).ravel()
                from scipy.ndimage import map_coordinates
                h=map_coordinates(CORTE[kk],[(1-w*.995)*599.5,(1+u*.995)*599.5],order=1); rr=RA.ravel(); q=sua(1,.93,rr); xo=x+lado*(.012+.105*(h+.35)*q-.03*sua(.96,1,rr))
                y,z=-u*(R-.015),w*(R-.015); g=obj('face',np.c_[xo,y,z],[f if lado<0 else f[::-1] for f in grade(nt,nr)],MF[kk]); grava(g,'guv',np.c_[.5+u*.4975,.5+w*.4975,0*u]); g['interno']=int((lado<0 and i>0) or (lado>0 and i<NS-1)); os.append(g)
"""+s[j:]
# wasabi e gengibre: relevo tirado da foto
i=s.index("        w=No('wasabi'"); j=s.index("        s.P=os; s.P0=")
s=s[:i]+"""        os=[a]; az,el=math.radians(-20),math.radians(20); T3=np.array([math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)]); Rr=np.array([math.cos(az),math.sin(az),0]); Up=np.cross(T3,Rr)
        for nome,loc,larg,alt,fundo,amp,mt in (('wasabi',(-7.2,-1.6,.25),3.3,.62,1.35,.17,m_foto('wasabi','p_wasabi.png',.5,.35,.2,.2,.86,1.02,.8,(.8,1,.3))),('gengibre',(-3.1,-5.6,.25),3.9,.60,1.3,.30,m_foto('gengibre','p_gengibre.png',.24,.5,.3,.7,1.0,1.0,.6,(1,.5,.4)))):
            d=np.load(os_.path.join(os_.path.dirname(os_.path.abspath(__file__)),'tex','david',f'p_{nome}.npz')); n=230; from scipy.ndimage import map_coordinates
            iy,ix=np.mgrid[70:1184:n*1j,70:1184:n*1j]; g=lambda k:map_coordinates(d[k].astype('f4'),[iy,ix],order=1).ravel(); M,cup,h=g('m')>.5,g('cup'),g('h'); px=(ix.ravel()-627)/1110*larg; py=-(iy.ravel()-627)/1110*larg*alt
            V=px[:,None]*Rr+py[:,None]*Up+(cup*fundo+h*amp)[:,None]*T3+np.array([0,0,larg*alt*.27]); ok=M&(V[:,2]>-.12)
            F=[(b+c+n,b+c+n+1,b+c+1,b+c) for b in range(0,n*(n-1),n) for c in range(n-1) if ok[b+c] and ok[b+c+1] and ok[b+c+n] and ok[b+c+n+1]]
            o=obj(nome,V,F,mt); grava(o,'guv',np.c_[(ix.ravel()+.5)/1254,1-(iy.ravel()+.5)/1254,0*px]); o.location=loc; os.append(o)
"""+s[j:]
r("import bpy, math, sys, os\n","import bpy, math, sys, os\nos_=os\n"); r("    global MN,MA,MA2,MS,MS2,MC,MV\n","    global MN,MA,MA2,MS,MS2,MC,MV,MF,CORTE\n    CORTE=[np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex','david',f'p_corte{i}.npy')) for i in range(4)]\n")
r("MS2=m_salmao('peixe3.png',9.8);","MS2=m_salmao(6.6,(.61,.17,.05)); MF=[m_foto('corte%d'%i,'p_corte%d.png'%i,.34,.3,.14,.4,1.07,.98,.6) for i in range(4)];")
open('foto9.py','w').write(s)
s=open('foto9.py').read()
# arroz: grao mais comprido e pontudo, mais umido, menos estourado
r("rr=(1-abs(w)**2.3)**.56*(1-.13*w)","rr=(1-abs(w)**1.9)**.62*(1-.13*w)"); r("V.append((.166*rr*math.cos(a)+.022*w*w,.142*rr*math.sin(a),.298*w))","V.append((.158*rr*math.cos(a)+.026*w*w,.136*rr*math.sin(a),.298*w*1.17))"); r("w=V[:,2]/.298;","w=V[:,2]/.3487;"); r("V[None,:,2]/.298","V[None,:,2]/.3487")
r("No('arroz','#fffaf0',.34,.6,.22,.5)","No('arroz','#fffaf0',.27,.5,.2,.85)"); r("cor_foto(k,t,1.22,.75)","cor_foto(k,t,1.03,.9)"); r("default_value=.03\n","default_value=.0\n"); r("k.relevo(t,.6,.035).relevo(k.ruido(9,4),.25,.015)","k.relevo(t,1,.05).relevo(k.ruido(9,4),.35,.02)")
# salmao: mais listras de gordura, laranja mais vivo
r("def m_salmao(esc=6.2,","def m_salmao(esc=4.3,"); r("m_salmao(6.6,","m_salmao(4.6,"); r("cor_foto(k,t,1.08,.92,.503)","cor_foto(k,t,1.12,1.06,.506)"); r("sua(.55,.9,np.abs(","sua(.05,.6,(")
r("(1/8.4,.02,0),(-.02,1/8.4,0)","(1/6.8,.02,0),(-.02,1/6.8,0)"); r(".5,.35,.2,.2,.86,1.02,.8,(.8,1,.3)",".55,.3,.2,.12,.74,.86,.8,(.8,1,.3)")
open('foto9.py','w').write(s)
s=open('foto9.py').read()
r("rr=(1-abs(w)**1.9)**.62*(1-.13*w)","rr=(1-abs(w)**2.2)**.57*(1-.12*w)"); r(".298*w*1.17))",".298*w*1.17+0))")
r("No('arroz','#fffaf0',.27,.5,.2,.85)","No('arroz','#fffaf0',.27,.85,.3,.8)"); r("cor_foto(k,t,1.03,.9)","cor_foto(k,t,1.17,1.0)"); r("default_value=.0\n","default_value=.05\n"); r("k.relevo(t,1,.05).relevo(k.ruido(9,4),.35,.02)","k.relevo(t,.55,.03).relevo(k.ruido(9,4),.25,.015)")
r("P.luz('rosto',(-20,-26,10),8,1900,","P.luz('rosto',(-20,-26,10),8,2900,")
open('foto9.py','w').write(s)
s=open('foto9.py').read()
r("(239, -.5, -2.5, 2.0,-22, 19, 20.5,  13.5)","(239, .35, -4.4, 2.2,-16, 17, 15,  9.2)")   # termina de perto, no corte de verdade
open('foto9.py','w').write(s)
s=open('foto9.py').read(); r("larg*alt*.27","larg*alt*.17"); open('foto9.py','w').write(s)
s=open('foto9.py').read()
r("cor_foto(k,t,1.17,1.0)","cor_foto(k,t,1.0,1.0)"); r("No('arroz','#fffaf0',.27,.85,.3,.8)","No('arroz','#fffaf0',.27,.6,.2,.8)"); r("Emission Strength'].default_value=.05\n","Emission Strength'].default_value=.01\n")
r("    s,co=monta(fmt,am,esc); C=Cena();","    s,co=monta(fmt,am,esc); C=Cena()\n    for m in bpy.data.materials:   # espalhamento mais rapido, metade do tempo\n        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes: m.node_tree.nodes['Principled BSDF'].subsurface_method='BURLEY'\n   ")
open('foto9.py','w').write(s)
s=open('foto9.py').read()
r("c.use_denoising=True\n","c.use_denoising=True; c.use_light_tree=False\n")
open('foto9.py','w').write(s)
# 28/12, mais nitido: quadros maiores, bem menos desfoque de lente
s=open('foto9.py').read()
r("(810,1665) if fmt=='cel' else (1760,990)","(1080,2220) if fmt=='cel' else (2240,1260)"); r("(2*.55)","(2*.17)")
r("c.denoising_quality='FAST'; c.denoising_prefilter='FAST'","c.denoising_quality='HIGH'; c.denoising_prefilter='ACCURATE'")
open('foto9.py','w').write(s)
