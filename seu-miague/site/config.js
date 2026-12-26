/* Tudo o que a casa troca fica aqui.
   preco: null mostra "preço a confirmar". Quando a casa mandar o valor, é só escrever o número (ex.: 12.5). */
window.CASA={
  nome:'Seu Miague',
  whatsapp:'5587991704414', // provisório: trocar pelo WhatsApp da casa
  pagamentos:['Pix','Cartão','Dinheiro'],
  pratos:[
    {id:'1',nome:'Uramaki Kani-Sama',preco:2.5,un:'a unidade',texto:'Manga, pepino, kani e cebolinha, com gergelim por fora.',feito:['Arroz aberto sobre a alga','Manga, pepino, kani e cebolinha no meio','Enrola, passa no gergelim e corta']},
    {id:'2',nome:'Uramaki salmão',preco:null,texto:'Arroz por fora e uma fatia de salmão em cima de cada peça.',feito:['Arroz aberto sobre a alga','Recheia, vira e enrola','Cobre com salmão e corta']},
    {id:'3',nome:'Carioca salmão',preco:null,texto:'Empanado, frito e quentinho, com salmão dentro e molho por cima.',feito:['Enrola o salmão no arroz e na alga','Empana e frita','Corta e finaliza com o molho']},
    {id:'4',nome:'Carioca skin',preco:null,texto:'Empanado e frito, com pele de salmão tostada e cebolinha.',feito:['Tosta a pele do salmão','Enrola, empana e frita','Cobre com skin, molho e cebolinha']},
    {id:'5',nome:'Carioca kani',preco:null,texto:'Empanado e frito, coberto com kani.',feito:['Enrola com arroz e alga','Empana e frita','Corta e cobre com kani']},
    {id:'6',nome:'Kony salmão philadelphia',preco:null,texto:'Cone de alga recheado de salmão, cream cheese e cebolinha.',feito:['Arroz numa ponta da alga','Salmão, cream cheese e cebolinha','Fecha em cone, na hora']},
    {id:'7',nome:'Jojô',preco:null,texto:'Bolinho de arroz abraçado pelo salmão, com mais recheio em cima.',feito:['Modela o arroz na mão','Abraça com a fatia de salmão','Coroa com salmão e cream cheese']},
    {id:'8',nome:'Eby jô',preco:null,texto:'Camarão sobre o arroz modelado na mão.',feito:['Cozinha e abre o camarão','Modela o arroz na mão','Assenta o camarão por cima']},
    {id:'9',nome:'Sunomono',preco:null,texto:'Salada de pepino agridoce, com kani e gergelim. Boa para começar.',feito:['Fatia o pepino bem fininho','Tempera no molho agridoce','Finaliza com kani e gergelim']}
  ],
  /* fotos: números dos pratos que aparecem empilhados na imagem do combo */
  combos:[
    {id:'c30',nome:'30 Hot',preco:35,fotos:['4','5'],vem:['20 carioca skin','10 carioca kani']},
    {id:'c40',nome:'Combo 40',preco:45,fotos:['4','2','1'],vem:['20 carioca skin','10 uramaki salmão','10 uramaki kani']},
    {id:'csa',nome:'Saiyajin',preco:65,fotos:['6','3','7','8'],vem:['1 temaki salmão philadelphia','5 carioca salmão','2 jojô','2 eby jô']},
    {id:'c5',nome:'Combo 5',preco:41,fotos:['6','2'],vem:['1 kony philadelphia','5 uramaki salmão','1 guaraná 200 ml']},
    {id:'c6',nome:'Combo 6',preco:41,fotos:['6','3'],vem:['1 kony salmão philadelphia','5 carioca salmão','1 guaraná']},
    {id:'c7',nome:'Combo 7',preco:54,fotos:['6','9'],vem:['1 kony salmão philadelphia','1 sunomono','1 guaraná']}
  ],
  /* pontos que piscam na travessa da abertura: x e y em % da foto */
  pontos:[
    {prato:'8',x:62.5,y:57,dica:'Com camarão'},
    {prato:'6',nome:'Kony',x:71,y:29,dica:'Recheado na hora'},
    {prato:'3',x:43,y:22.5,dica:'Empanado e quente'},
    {prato:'7',x:78,y:61,dica:'Salmão por fora'}
  ],
  /* capítulos do preparo: q = quadros da pasta preparo-1 */
  preparo:[
    {t:'A alga',p:'Primeiro a esteira de bambu. Depois, a folha de alga.',q:[1,2],m:2},
    {t:'O arroz',p:'Você vê tudo de cima, como se as mãos fossem suas.',q:[3,4],m:3},
    {t:'O recheio',p:'Salmão primeiro. Cream cheese e cebolinha em seguida.',q:[5,6],m:6},
    {t:'O rolo',p:'A esteira enrola e a mão aperta, até ficar firme.',q:[7,8,9],m:8},
    {t:'O corte',p:'Faca afiada e um puxão só.',q:[10,11,12],m:10}
  ]
};
