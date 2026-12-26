import json,re,os,collections
J=json.load(open('/home/user/b/itens.json'));SITE='/home/user/esbo-o-site-de-perfume-/seu-miague/site/'
P={x['k']:x for x in J}
FORA={0,5,6,9,11,12,13,14}|set(range(15,26))           # uso interno e combos (ficam em config.js)
PRATO={193:'1',122:'2',184:'3',183:'5',131:'6',170:'7',87:'9'} # já estão em config.js com o prato do esboço
MESMO={56,60,47+1000,246,181-0,180,3,8,51}             # repetidos: fica um só
MESMO={56,60,246,162,180,3,8,51}
FR=set([27,28,29,31,32]+list(range(33,40))+[47,115,116,117,118,123,125,126,136,137,140,141,142,143,151,152,153,154,157,158,164,167,178,179,183,184,185,186,187,192,197,198,199,200,201,202,205,206,216,225,227,233,235,238,245,249])
NOME={186:'Hot holl',127:'Kony kani cheese',140:'Kony salmão ebyhot',57:'Refri pitchulinha',1:'Gergelim',2:'Wasabi',4:'Kani extra',7:'Salmão extra',10:'Cream cheese',26:'Caranguejo no leite de coco',28:'Camarão alho e óleo',31:'Filé com fritas',32:'Calabresa com fritas',38:'Camarão recheado 4 queijos',47:'Porção de batata frita',40:'Porção de bode',41:'Porção de carne',43:'Porção de frango',42:'Arroz chinês',44:'Arroz branco',46:'Espaguete',
52:'Água sem gás',66:'Água com gás',54:'Coca-Cola 1 L',55:'Coca-Cola zero 2 L',57:'Refri pitchulinha',58:'Fanta zero lata',59:'Red Bull',61:'Fys lata',62:'Guaraná zero 2 L',63:'Fanta 1 L',64:'Fanta 1,5 L',65:'Fanta 2 L',67:'Del Valle Kapo caixinha',69:'Guaraná zero lata',71:'Guaraná 1 L',72:'Guaraná 2 L',73:'Guaraná zero 1 L',74:'TNT',75:'Coca-Cola lata',76:'Coca-Cola zero lata',77:'H2OH!',79:'Del Valle lata',81:'Coca-Cola zero 1 L',82:'Coca-Cola zero 1,5 L',83:'Coca-Cola 2 L',84:'Monster',
92:'Suco de abacaxi',96:'Hossomaki pepino',98:'Lâmina de salmão grelhado',101:'Heineken long neck',102:'Heineken zero long neck',107:'Heineken 600 ml',110:'Black & White',111:'Montilla',112:'Campari',113:'Pitú lata',114:'Pitú dose',
125:'Kony salmão e camarão ebyhot especial',126:'Kony My House sem arroz',128:'Kony Seu Miague',142:'Kony House',143:'Kony Akira',150:'Niguiri de salmão selado',151:'Baby House 250 g',152:'Kony Fire 500 g',153:'Big Love 600 g',154:'Big House 900 g',156:'Dinamite de camarão, dupla',166:'Romeu e Julieta',168:'Jô Fire',173:'Eby jô',178:'Orochi',182:'Son Gohan',201:'Rolinho Romeu e Julieta',223:'Teppanyaki',225:'Parmegiana de carne',245:'Parmegiana de frango',109:'Red Label',116:'Sushiburguer Croc',115:'Sushiburguer Natura'}
SEMTXT={120,126,123,124,170}                             # descrição da lista é de outro prato
OP={28:[(28,'Com cabeça, 300 g'),(29,'Sem cabeça, 300 g')],92:[(92,'Copo'),(93,'Jarra')],223:[(223,'Porção de R$ 17,90'),(244,'Porção de R$ 31,90')]}
CAT={'HOT HOLL':'Hot rolls','CRUSH DA CASA':'Crush da casa','TEMAKI DO CHEF':'Temakis','TEMAKIS FRIOS':'Temakis','TEMAKIS QUENTES':'Temakis','SUSHI BURGUER':'Sushiburguer','URAMAKI':'Uramakis','NIGUIRI':'Niguiris','SASHIMI':'Sashimis','HOSSOMAKI':'Hossomakis','ESPECIAL DA CASA':'Especiais da casa','QUERIDINHOS DA CASA':'Especiais da casa','CEVICHE':'Ceviches','SUNOMONO':'Sunomonos','VEGETARIANOS':'Vegetarianos','ENTRADA':'Entradas','ENTRADA DAS REFEIÇÕES':'Rolinhos','PETISCOS':'Petiscos','REFEIÇÃO':'Refeições','PORÇÕES':'Porções','SOBREMESA':'Sobremesas','Adicionais':'Molhos e extras','SUCOS':'Águas e sucos','CERVEJA 600ML':'Cervejas e ice','BEBIDAS QUENTES':'Doses e garrafas'}
ORD=['Hot rolls','Temakis','Uramakis','Niguiris','Sashimis','Hossomakis','Especiais da casa','Crush da casa','Sushiburguer','Ceviches','Sunomonos','Vegetarianos','Entradas','Rolinhos','Petiscos','Refeições','Porções','Sobremesas','Molhos e extras','Refrigerantes','Águas e sucos','Energéticos','Cervejas e ice','Doses e garrafas']
def cat(k):
    if k in(52,66,67,79,78):return 'Águas e sucos'
    if k in(59,74,84):return 'Energéticos'
    if k in range(52,85):return 'Refrigerantes'
    if k in(48,49,50):return 'Molhos e extras'
    if k in(157,158):return 'Hot rolls'
    return CAT[P[k]['cat']]
def nome(k,n=None):
    if k in NOME:return NOME[k]
    n=re.sub(r'\s+',' ',n or P[k]['nome']).strip()
    fixos={'Dragon','Bifum','House','Akira','Fire','Croc','Red','Label','Philadelphia','Imperial','Smirnoff','Ice','Kovak','Amstel','Brahma','Cabaré','Sprite','Fanta','Guaraná','Aquarius','Schweppes','Holl','Shop','Suy','Mallet','Teppanyaki','Vegeta','Kaioken','Ebyhot','Cheese'}
    w=n.split(' ');w=[w[0][:1].upper()+w[0][1:]]+[a if a in fixos-{'Philadelphia','Croc'} else a.lower() for a in w[1:]]
    return ' '.join(w).replace('À moda','à moda').replace(' a moda sem',' à moda sem')
def texto(k):
    if k in SEMTXT:return ''
    t=P[k]['desc'].strip()
    for a,b in(('cocô','coco'),('cebolinho','cebolinha'),('morando','morango'),('pepino japonês servidos','pepino japonês servida'),('Com leite de coco acréscimo R$ 2,00','Com leite de coco, mais R$ 2,00'),('salmão empanado, creme cheese','salmão empanado, cream cheese'),('salmão grelhado, creme cheese','salmão grelhado, cream cheese'),('00g de','00 g de'),('Lamina ','Lâmina '),('lamina ','lâmina '),('File','Filé'),('4 filé de peixe, 4 filé de camarão e 4 filé','4 filés de peixe, 4 de camarão e 4'),('Laminas','Lâminas'),('legumes desfiado','legumes desfiados'),('2 UNIDADES - Carne e Legumes','2 unidades, de carne e legumes.'),('2 UNIDADES - Queijo e Goiabada','2 unidades, de queijo e goiabada.'),('2 UNIDADES - Queijo e Banana','2 unidades, de queijo e banana.'),('2 UNIDADES - Queijo','2 unidades, de queijo.'),('Vai duas unidades','Vêm 2 unidades.'),('Vai três unidades','Vêm 3 unidades.'),('presunto, verduras camarão','presunto, verduras, camarão'),('R$ 2,00','R$ 2,00.')):t=t.replace(a,b)
    if k==28:return ''
    return t if not t or t[-1]=='.' else t+'.'
PECA={'Hot rolls','Uramakis','Niguiris','Sashimis','Hossomakis','Especiais da casa','Vegetarianos','Sobremesas'}
out=[];feito=set(FORA)|set(PRATO)|MESMO|{29,93,244}
base=lambda n:re.sub(r' - (Smart|Executivo)$','',n).strip()
ref=collections.defaultdict(dict)
for k,x in P.items():
    m=re.search(r' - (Smart|Executivo)$',x['nome'])
    if m:ref[base(x['nome'])][m[1]]=k
for k,x in P.items():
    if k in feito:continue
    b=base(x['nome']);c=cat(k);it={'id':f'z{k}'}
    if b in ref:
        o=ref[b];e=o.get('Executivo',o.get('Smart'));feito|=set(o.values())
        it.update(id=f'z{e}',nome=nome(e,b),foto=f'{e}',op=[{'id':f'z{o[t]}','rot':t,'preco':P[o[t]]['preco']} for t in('Executivo','Smart') if t in o]);k=e;t=texto(e) or texto(o.get('Smart',e))
    else:
        it.update(nome=nome(k),foto=f'{k}');t=texto(k)
        if k in OP:it['op']=[{'id':f'z{a}' if a!=k else f'z{k}','rot':r,'preco':P[a]['preco']} for a,r in OP[k]]
        else:it['preco']=x['preco']
        if c in PECA and x['preco']<=4.5:it['un']='cada'
    if 'op' in it: it['id']='g'+it['id'][1:]
    it['tipo']='bebida' if c in ORD[19:] else 'frito' if k in FR else 'nao';it['cat']=c
    if t:it['texto']=t
    out.append((ORD.index(c),it))
out.sort(key=lambda a:a[0]);out=[i for _,i in out]
q=lambda v:json.dumps(v,ensure_ascii=False)
L=['/* Lista do cardápio (veio do zip de produtos do David, 26/12/2026).','   tipo: frito, nao ou bebida. Para mudar um prato de lado, troque só o tipo.','   op: tamanhos ou versões do mesmo prato. Os 8 pratos em destaque ficam em config.js.','   foto: número do arquivo em assets/produtos-1. */','window.PRODUTOS=[']
f=lambda o:'{'+','.join(f'{k}:'+(('['+','.join(f(a) for a in v)+']') if isinstance(v,list) else q(v)) for k,v in o.items())+'}'
L+=[' '+f(i)+',' for i in out];L[-1]=L[-1][:-1];L.append('];')
open(SITE+'produtos.js','w').write('\n'.join(L)+'\n')
us={i['foto'] for i in out}
D=SITE+'assets/produtos-1/'
for a in os.listdir(D):
    if a.replace('-p','')[:-5] not in us:os.remove(D+a)
C=collections.Counter((i['tipo'],i['cat']) for i in out);print(len(out),collections.Counter(i['tipo'] for i in out));print(dict(C))
for i in out:print(i['id'],i['tipo'][0],i['nome'],i.get('preco',[o['preco'] for o in i.get('op',[])]),i.get('un',''),'|',i.get('texto','-')[:60])
