/* Tudo o que a casa troca fica aqui.
   preco: null mostra "preço a confirmar". Quando a casa mandar o valor, é só escrever o número (ex.: 12.5). */
window.CASA={
  nome:'Seu Miague',
  whatsapp:'5587991704414', // provisório: trocar pelo WhatsApp da casa
  /* horário de cada dia, de domingo a sábado. null = fechado */
  horario:[['18:00','23:59'],null,['18:00','23:59'],['18:00','23:59'],['18:00','23:59'],['18:00','23:59'],['18:00','23:59']],
  pagamentos:['Pix','Cartão','Dinheiro'],
  /* os 8 pratos em destaque, com foto grande. O resto da lista fica em produtos.js */
  pratos:[
    {id:'3',nome:'Carioca salmão',preco:3.2,un:'cada',tipo:'frito',cat:'Hot rolls',texto:'Empanado, com arroz japonês, salmão, cream cheese, cebolinha e gergelim.',feito:['Enrola o salmão no arroz e na alga','Empana e frita','Corta e finaliza com cebolinha e gergelim']},
    {id:'5',nome:'Carioca kani',preco:3,un:'cada',tipo:'frito',cat:'Hot rolls',texto:'Empanado, com arroz japonês, kani, cream cheese, cebolinha e gergelim.',feito:['Enrola o kani no arroz e na alga','Empana e frita','Corta e finaliza com cebolinha e gergelim']},
    {id:'4',nome:'Carioca skin',preco:null,tipo:'frito',cat:'Hot rolls',texto:'Empanado e frito, com pele de salmão tostada e cebolinha.',feito:['Tosta a pele do salmão','Enrola, empana e frita','Cobre com skin, molho e cebolinha']},
    {id:'6',nome:'Kony salmão philadelphia',preco:30.9,tipo:'nao',cat:'Temakis',texto:'Arroz japonês, salmão em cubo, cream cheese, alga, cebolinha e gergelim.',feito:['Arroz numa ponta da alga','Salmão, cream cheese e cebolinha','Fecha em cone, na hora']},
    {id:'2',nome:'Uramaki salmão',preco:3,un:'cada',tipo:'nao',cat:'Uramakis',texto:'Philadelphia de salmão, com cream cheese, cebolinha e gergelim.',feito:['Arroz aberto sobre a alga','Recheia, vira e enrola','Cobre com salmão e corta']},
    {id:'1',nome:'Uramaki Kani-Sama',preco:2.5,un:'cada',tipo:'nao',cat:'Uramakis',texto:'Manga, pepino, kani, cebolinha e gergelim.',feito:['Arroz aberto sobre a alga','Manga, pepino, kani e cebolinha no meio','Enrola, passa no gergelim e corta']},
    {id:'7',nome:'Jojô',preco:3.8,un:'cada',tipo:'nao',cat:'Especiais da casa',texto:'Bolinho de arroz abraçado pelo salmão, com mais recheio em cima.',feito:['Modela o arroz na mão','Abraça com a fatia de salmão','Coroa com salmão e cream cheese']},
    {id:'9',nome:'Sunomono kani',preco:30,tipo:'nao',cat:'Sunomonos',texto:'Salada de pepino japonês com cubos de kani, cebolinha e gergelim.',feito:['Fatia o pepino bem fininho','Tempera no molho agridoce','Finaliza com kani e gergelim']}
  ],
  /* fotos: números dos pratos que aparecem empilhados na imagem do combo */
  combos:[
    {id:'c30',nome:'30 Hot',preco:35,dia:'Combo de sábado',fotos:['4','5'],vem:['20 carioca skin','10 carioca kani']},
    {id:'c40',nome:'Combo 40',preco:45,dia:'Combo de sábado',fotos:['4','2','1'],vem:['20 carioca skin','10 uramaki salmão','10 uramaki kani']},
    {id:'csa',nome:'Saiyajin',preco:85,dia:'De terça a domingo',fotos:['6','3','7','8'],vem:['1 temaki salmão philadelphia','5 carioca salmão','2 jojô','2 eby jô']},
    {id:'c5',nome:'Combo 5',preco:43,dia:'Combo de sábado',fotos:['6','2'],vem:['1 kony philadelphia','5 uramaki salmão','1 guaraná 200 ml']},
    {id:'c6',nome:'Combo 6',preco:43,dia:'Combo de sábado',fotos:['6','3'],vem:['1 kony salmão philadelphia','5 carioca salmão','1 guaraná']},
    {id:'c7',nome:'Combo 7',preco:58,dia:'Combo de sábado',fotos:['6','9'],vem:['1 kony salmão philadelphia','1 sunomono','1 guaraná']}
  ],
  /* pontos que piscam na travessa da abertura: x e y em % da foto */
  pontos:[
    {prato:'z173',x:62.5,y:57,dica:'Com camarão'},
    {prato:'6',nome:'Kony',x:71,y:29,dica:'Recheado na hora'},
    {prato:'3',x:43,y:22.5,dica:'Empanado e quente'},
    {prato:'7',x:78,y:61,dica:'Salmão por fora'}
  ],
  /* etapas do filme do preparo (assets/video-4, 160 quadros): de = quadro em que a etapa começa, ver = quadro para onde o botão leva */
  preparo:{quadros:160,cap:[
    {t:'A alga',p:'Uma folha de alga na esteira de bambu.',de:0,ver:13},
    {t:'O arroz',p:'O arroz cobre a alga, soltinho.',de:14,ver:42},
    {t:'O recheio',p:'Salmão, cream cheese e cebolinha por cima do arroz.',de:43,ver:61},
    {t:'O rolo',p:'A esteira fecha e o rolo fica firme.',de:63,ver:98},
    {t:'O corte',p:'Oito peças, do mesmo tamanho.',de:110,ver:124},
    {t:'Na mesa',p:'Agora é só escolher o seu.',de:129,ver:159}
  ]}
};
