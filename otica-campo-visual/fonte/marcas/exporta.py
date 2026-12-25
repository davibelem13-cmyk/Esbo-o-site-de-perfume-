import json,os,sys
from PIL import Image
D='/home/user/esbo-o-site-de-perfume-/otica-campo-visual/'; A=D+'site/assets/marcas-v1/'; os.makedirs(A+'mini',exist_ok=True); os.makedirs(A+'lado',exist_ok=True)
L=json.load(open('/tmp/m/seg/lentes.json'))
c=lambda i,nome,hex,palco:dict(id=i,nome=nome,hex=hex,palco=palco)
M=[('ana','ah6379','AH 6379',[c('ah6379-a01','Preto','#15181b','#c9d3e6'),c('ah6379-t05','Rosé','#e9b9a4','#c4d2e4')]),
('ana','ah60003','AH 60003',[c('ah60003-n01','Lilás e cinza','#8d7583','#d9d0e8')]),
('ana','ah10028','AH 10028',[c('ah10028-04a','Preto e dourado','#c9a95e','#e8dcc0')]),
('ana','ah6378','AH 6378',[c('ah6378-a01','Preto','#15181b','#c6dbd8')]),
('ana','ah60002','AH 60002',[c('ah60002-h01','Cinza lilás','#585677','#cfcdee')]),
('ana','ah6348','AH 6348',[c('ah6348-h04','Caramelo','#cf9063','#cfe0e6')]),
('roma','aura','Aura',[c('aura-c2','Ouro rosé','#e0a48c','#f0d9d4')]),
('roma','eva','Eva',[c('eva-c1','Preto e dourado','#c9a95e','#d5dcec')]),
('roma','or119','OR 119',[c('or119-c1','Dourado','#d9b16a','#ecdfc2')]),
('roma','or120','OR 120',[c('or120-c2','Prata','#b9c1c6','#c6d3e6')]),
('roma','floria','Floria',[c('floria-c1','Dourado, sem aro','#d9b16a','#cfe3dc')]),
('jean','jm6073','JM 6073',[c('jm6073-c02','Vermelho','#b3121c','#f1cbc8'),c('jm6073-a01','Preto','#15181b','#c9d3e6')]),
('jean','jm6092','JM 6092',[c('jm6092-d02','Azul','#1274bd','#c3dcf2')]),
('jean','jm6126','JM 6126',[c('jm6126-c01','Vinho','#8a2136','#ecccd2'),c('jm6126-a02','Preto translúcido','#35343c','#d3d4e2')]),
('jean','jm6130','JM 6130',[c('jm6130-a01','Preto','#15181b','#cfdccf')]),
('jean','jm4003','JM 4003',[c('jm4003-a02','Preto e cinza','#3a3a40','#dcd8e4')])]
for m in M:
    for v in m[3]:
        k=v['id']; a=Image.open(f'/tmp/m/seg/{k}.png'); a.save(A+k+'.webp',quality=88,method=6); mn=a.resize((468,198),Image.LANCZOS)
        if m[0]=='roma' or 'ah10028' in k: r_,g_,b_,al_=mn.split(); mn=Image.merge('RGBA',[q.point(lambda v:int(v*.8)) for q in (r_,g_,b_)]+[al_.point(lambda v:int(255*(v/255)**.6))])
        mn.save(A+f'mini/{k}.webp',quality=82,method=6)
        b=Image.open(f'/tmp/m/seg/{k}-lado.png'); b.save(A+f'lado/{k}.webp',quality=86,method=6); v['lado']=[b.width,b.height]; v['lentes']=L[k]['lentes']
js='// Gerado a partir das fotos das marcas (ver LEIA-ME.md). lentes: contorno de cada lente em mm, na foto de frente.\nexport const VISTA = { w: 156, h: 66 }; // mm cobertos por cada foto de frente\n'
js+="export const MARCAS = [{ id: 'ana', nome: 'Ana Hickmann' }, { id: 'roma', nome: 'Linea Roma' }, { id: 'jean', nome: 'Jean Marcell' }];\n"
js+='export const MODELOS = [\n'+''.join('  '+json.dumps(dict(id=i,marca=b,nome=n,cores=v),ensure_ascii=False,separators=(',',':'))+',\n' for b,i,n,v in M)+'];\n'
js+="export const acha = (id) => MODELOS.find((m) => m.id === id), daMarca = (b) => MODELOS.filter((m) => m.marca === b), marcaDe = (m) => MARCAS.find((b) => b.id === m.marca);\n"
open(D+'fonte/marcas-dados.js','w').write(js)
