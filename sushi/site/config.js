/* Tudo o que a loja troca fica aqui. Nome, preços e itens são de exemplo. */
window.LOJA={
  nome:'Volta e Meia',
  whatsapp:'5587991704414',
  pagamentos:['Pix','Cartão','Dinheiro'],
  /* a cor do prato é o preço */
  pratos:{
    azul:{nome:'Prato azul',preco:12,cor:'#ffffff',borda:'#1d3fa8',traco:'#1d3fa8'},
    wasabi:{nome:'Prato verde',preco:16,cor:'#9fbe33',borda:'#f4f7dc'},
    gema:{nome:'Prato amarelo',preco:22,cor:'#f7b52c',borda:'#fff3cf'},
    laca:{nome:'Prato vermelho',preco:29,cor:'#d3222f',borda:'#ffd9c9'}
  },
  /* tem: usado nos filtros (salmao, quente = frito ou grelhado, semcru, veg) */
  itens:[
    {id:'pepino',prato:'azul',nome:'Hossomaki de pepino',un:6,texto:'Fininho, crocante e leve.',tem:['semcru','veg']},
    {id:'hossosalmao',prato:'azul',nome:'Hossomaki de salmão',un:6,texto:'Alga por fora, salmão no meio.',tem:['salmao']},
    {id:'tamago',prato:'azul',nome:'Niguiri de tamagô',un:2,texto:'Omelete japonesa levemente doce, presa com alga.',tem:['semcru','veg']},
    {id:'nigirisalmao',prato:'wasabi',nome:'Niguiri de salmão',un:2,texto:'Uma fatia de salmão sobre o arroz. Só isso.',tem:['salmao']},
    {id:'california',prato:'wasabi',nome:'Califórnia',un:4,texto:'Kani, manga e pepino, com ovinhas por fora.',tem:[]},
    {id:'skin',prato:'wasabi',nome:'Skin',un:4,texto:'Pele de salmão grelhada, cream cheese e molho tarê.',tem:['salmao','quente','semcru']},
    {id:'filadelfia',prato:'gema',nome:'Filadélfia',un:4,texto:'Salmão, cream cheese e pepino, com gergelim.',tem:['salmao']},
    {id:'hot',prato:'gema',nome:'Hot roll',un:4,texto:'Empanado na hora, com salmão, cream cheese e tarê.',tem:['salmao','quente']},
    {id:'camarao',prato:'gema',nome:'Niguiri de camarão',un:2,texto:'Camarão cozido, macio, com a cauda.',tem:['semcru']},
    {id:'atum',prato:'gema',nome:'Niguiri de atum',un:2,texto:'Atum vermelho, de sabor mais forte que o salmão.',tem:[]},
    {id:'joy',prato:'laca',nome:'Joy de salmão',un:2,texto:'Salmão enrolado no arroz, com mais salmão em cima.',tem:['salmao']},
    {id:'flambado',prato:'laca',nome:'Niguiri maçaricado',un:2,texto:'Salmão tostado no maçarico, com tarê.',tem:['salmao','quente']},
    {id:'sashimi',prato:'laca',nome:'Sashimi de salmão',un:5,texto:'Cinco fatias, sem arroz. Vai com gengibre.',tem:['salmao']},
    {id:'temaki',prato:'laca',nome:'Temaki de salmão',un:1,texto:'Cone de alga recheado de salmão, cream cheese e cebolinha.',tem:['salmao']}
  ],
  combinados:[
    {id:'meia',nome:'Meia volta',un:12,preco:49,texto:'Para uma pessoa com fome.',vem:['5 filadélfias','4 hot rolls','2 hossomakis de salmão','1 hossomaki de pepino']},
    {id:'inteira',nome:'Volta inteira',un:24,preco:119,texto:'Para dividir em dois.',vem:['8 niguiris de salmão','4 niguiris de camarão','4 niguiris de atum','4 filadélfias','4 hot rolls']},
    {id:'voltaemeia',nome:'Volta e meia',un:36,preco:189,texto:'Para três, ou dois sem pressa.',vem:['8 niguiris de salmão','8 niguiris de camarão','4 niguiris de atum','4 niguiris maçaricados','3 filadélfias','3 hot rolls','2 califórnias','2 skins','2 joys de salmão']}
  ],
  bebidas:[
    {id:'cha',nome:'Chá verde gelado',un:'300 ml',preco:9},
    {id:'refri',nome:'Refrigerante em lata',un:'350 ml',preco:7},
    {id:'suco',nome:'Suco de maracujá',un:'400 ml',preco:10},
    {id:'agua',nome:'Água com ou sem gás',un:'500 ml',preco:4}
  ]
};
