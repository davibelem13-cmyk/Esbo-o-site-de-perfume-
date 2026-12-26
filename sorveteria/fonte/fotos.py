"""Fotos do cardápio (quadradas) e bolas do 'Monte o seu'. uso: python3 fotos.py PASTA [grupo]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from cenas import *
SAB={'creme':('#ffe9c6',('#5a3a1a',7,.05)),'chocolate':('#6b3420',None),'morango':('#e8415a',('#b01028',3.4,.4)),'ceu-azul':('#45b1f0',None),
'flocos':('#fff8ea',('#3a1a0e',3.4,.32)),'coco':('#fffdf8',('#e6d8bd',4,.5)),'acai':('#4d1a4f',None),'maracuja':('#ffbf2e',('#2b1a10',3,.12)),
'limao':('#cfe57a',('#8fb02f',5,.15)),'doce-de-leite':('#d08a3f',None),'romeu-e-julieta':('#fff3df',('#b3142b',1.7,.33)),'avela':('#c39a70',('#4a2412',2.2,.3))}
SHA={'morango':('#ff8fb0','#d3132f'),'chocolate':('#8a4a2c',None),'maracuja':('#ffcf52','#f08a00'),'malte':('#c98f58',None),
'avela':('#e9cfa8',None),'pistache':('#bcd488','#7f9e3c'),'biscoito':('#d9d3cf',None),'ceu-azul':('#7cc8f7','#1a6fd6')}
pasta=sys.argv[1]; g=sys.argv[2:] or ['picoles','shakes','potes','bolas','pote4']
def limpa():
    for o in list(bpy.data.objects):
        if o.type!='LIGHT': bpy.data.objects.remove(o)
def furo(o):
    for x in todos(o): x.is_holdout=True
def quad(L=1000): r=bpy.context.scene.render; r.resolution_x=r.resolution_y=L
def sabores(pre,lug):
    # as bolas são modeladas uma vez; por sabor só muda a massa
    bs=[]
    for q,loc,s,R in lug: b=bola(q,R,massa('#ffffff'),s); b.location=loc; b.hide_render=True; bs.append(b)
    for n,(c,p) in SAB.items():
        m=massa(c,p)
        for b in bs: b.data.materials[0]=m; b.hide_render=False; render(f'{pasta}/{pre}-{n}-{b.name[0]}.png'); b.hide_render=True
os.makedirs(pasta,exist_ok=True); cena(1000,1000,24)
if 'picoles' in g:
    for n in (['foguete'] if 'so-foguete' in g else PICOLES):
        limpa(); quad(); camera((0,0,2.2),62,10,150); picole(n,0,.2); render(f'{pasta}/picole-{n}.png')
if 'shakes' in g:
    for i,(n,(c,k)) in enumerate(SHA.items()):
        limpa(); shake(c,k,canu=[(AM,BR),(VM,BR)][i%2],conf_=i%3==0); quad(); camera((0,0,9.8),66,17,98); render(f'{pasta}/shake-{n}.png')
if 'potes' in g:
    for n,k in (('p',.72),('m',.88),('g',1.04)):
        limpa(); quad(); camera((0,0,4.6),62,20,118); pote_vazio(k)
        for x,y,s,c in ((-1.85,-.6,11,'morango'),(1.85,-.5,13,'creme'),(0,.9,12,'chocolate')):
            o=bola('b',2.8*k,massa(*SAB[c]),s); o.location=(x*k,y*k,(6.65+(.7 if x==0 else 0))*k)
        render(f'{pasta}/pote-{n}.png')
if 'bolas' in g:
    r=bpy.context.scene.render; r.resolution_x,r.resolution_y=780,1040
    limpa(); camera((0,0,7.6),62,19,98); co=copo(); render(f'{pasta}/copo.png'); furo(co)
    if 'so-vasilha' not in g: sabores('bola',(('a',(-1.5,-.6,7.55),1,2.7),('b',(1.6,-.35,7.6),2,2.7),('c',(0,.15,10.85),3,2.8),('d',(0,-.3,7.9),4,3.15)))
if 'pote4' in g:   # pote que o cliente enche: um lugar por sabor, empilhando
    r=bpy.context.scene.render; r.resolution_x,r.resolution_y=780,1040
    limpa(); camera((0,0,7.3),64,19,92); po=pote_vazio(.92); render(f'{pasta}/pote-vazio.png'); furo(po)
    if 'so-vasilha' not in g: sabores('cheio',(('a',(-1.75,-.7,6.75),1,2.7),('b',(1.8,-.5,6.8),2,2.7),('c',(0,.1,10),3,2.75),('d',(.1,0,13),4,2.3)))
print('PRONTO')
