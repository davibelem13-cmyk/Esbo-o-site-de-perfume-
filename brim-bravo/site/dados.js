// Tudo o que muda de loja para loja fica aqui: contato, peças, preços e combinações.
export const LOJA = { nome: 'Brim Bravo', whats: '5587991704414' };

const CIMA = ['P', 'M', 'G', 'GG'], BAIXO = ['38', '40', '42', '44', '46', '48'], PE = ['38', '39', '40', '41', '42', '43', '44'], ELASTICO = CIMA;
// tipo: filtro. onde: lugar no look. alt: altura no look em % do espelho (peças na mesma escala). curta: short, sobe o calçado. trama: tecido mostrado na lupa.
export const PECAS = [
  { id: 'camiseta-over', nome: 'Camiseta oversized', tipo: 'camisetas', onde: 'cima', alt: 34, trama: 'malha de algodão', preco: 89.9, tams: CIMA, desc: 'Larga na medida, com ombro caído e gola fina. Lisa, para usar com tudo.', cores: [['preta', 'Preta', '#1c1c1e'], ['branca', 'Branca', '#f2f2f0'], ['mescla', 'Mescla', '#b9bbbf'], ['marinho', 'Marinho', '#232c42'], ['militar', 'Verde militar', '#4d5340']] },
  { id: 'jeans-reto', nome: 'Jeans reto', tipo: 'calcas', onde: 'baixo', alt: 50, trama: 'jeans', preco: 169.9, tams: BAIXO, desc: 'Corte reto e barra na altura do tornozelo. Sem rasgo e sem sobra de tecido.', cores: [['azul', 'Azul médio', '#4a6c94'], ['preto', 'Preto', '#202124'], ['escuro', 'Azul escuro', '#24395a'], ['claro', 'Azul claro', '#8fb0d0']] },
  { id: 'overshirt', nome: 'Overshirt preta', tipo: 'jaquetas', onde: 'cima', alt: 37, trama: 'sarja', preco: 219.9, tams: CIMA, desc: 'Meio camisa, meio jaqueta. Botão escondido e dois bolsos retos no peito.', cores: [['preta', 'Preta', '#1d1e20']] },
  { id: 'calca-cargo', nome: 'Calça cargo reta', tipo: 'calcas', onde: 'baixo', alt: 50, trama: 'sarja', preco: 179.9, tams: BAIXO, desc: 'Cargo discreta, com um bolso reto de cada lado e perna que não sobra.', cores: [['pedra', 'Pedra', '#c4b8a4'], ['preta', 'Preta', '#222326']] },
  { id: 'polo', nome: 'Polo', tipo: 'camisetas', onde: 'cima', alt: 34, trama: 'malha', preco: 119.9, tams: CIMA, desc: 'Gola firme e manga na medida. Arruma sem apertar.', cores: [['marinho', 'Marinho', '#1f2c4a']] },
  { id: 'polo-longa', nome: 'Polo manga longa', tipo: 'camisetas', onde: 'cima', alt: 37, trama: 'malha', preco: 149.9, tams: CIMA, desc: 'Malha preta, gola de camisa e punho justo. Vai do trabalho ao jantar.', cores: [['preta', 'Preta', '#1c1c1e']] },
  { id: 'short-cargo', nome: 'Short cargo', tipo: 'shorts', onde: 'baixo', alt: 26, curta: true, trama: 'sarja', preco: 129.9, tams: BAIXO, desc: 'O cargo básico: acima do joelho, bolso reto e nenhum detalhe sobrando.', cores: [['preto', 'Preto', '#222326'], ['caqui', 'Cáqui', '#a8977a']] },
  { id: 'tenis', nome: 'Tênis branco', tipo: 'calcados', onde: 'pe', trama: 'couro liso', preco: 199.9, tams: PE, desc: 'Liso, sem marca aparente. Fecha qualquer look desta página.', cores: [['branco', 'Branco', '#f0efe9']] },
  { id: 'corta-vento', nome: 'Corta-vento', tipo: 'jaquetas', onde: 'cima', alt: 37, trama: 'tecido técnico', preco: 239.9, tams: CIMA, desc: 'Leve, com zíper e gola alta. Dobra pequeno e cabe na mochila.', cores: [['preto', 'Preto', '#1b1c1f']] },
  { id: 'alfaiataria', nome: 'Calça de alfaiataria', tipo: 'calcas', onde: 'baixo', alt: 50, trama: 'sarja fina', preco: 199.9, tams: BAIXO, desc: 'Vinco na frente e caimento limpo. Pede sapato, mas aceita tênis branco.', cores: [['preta', 'Preta', '#1e1f22'], ['grafite', 'Grafite', '#53565c']] },
  { id: 'camisa-larga', nome: 'Camisa branca ampla', tipo: 'camisas', onde: 'cima', alt: 38, trama: 'algodão', preco: 159.9, tams: CIMA, desc: 'Camisa de botão com corte solto. Fechada fica séria, aberta fica leve.', cores: [['branca', 'Branca', '#f3f3f2']] },
  { id: 'moletom-capuz', nome: 'Moletom com capuz', tipo: 'moletons', onde: 'cima', alt: 42, trama: 'moletom', preco: 189.9, tams: CIMA, desc: 'Encorpado, com bolso canguru e capuz que fica em pé.', cores: [['mescla', 'Mescla', '#a9aaae']] },
  { id: 'jogger', nome: 'Calça jogger', tipo: 'calcas', onde: 'baixo', alt: 49, trama: 'moletom', preco: 139.9, tams: ELASTICO, desc: 'Cintura com cordão e punho no tornozelo. Conforto sem cara de pijama.', cores: [['preta', 'Preta', '#202124'], ['mescla', 'Mescla', '#a7a9ad']] },
  { id: 'camiseta', nome: 'Camiseta clássica', tipo: 'camisetas', onde: 'cima', alt: 35, trama: 'malha de algodão', preco: 69.9, tams: CIMA, desc: 'O corte de sempre, mais perto do corpo. Malha grossa que não marca.', cores: [['branca', 'Branca', '#f1f0ec'], ['preta', 'Preta', '#1f2022']] },
  { id: 'chino', nome: 'Calça chino', tipo: 'calcas', onde: 'baixo', alt: 50, trama: 'sarja', preco: 149.9, tams: BAIXO, desc: 'Sarja de algodão com bolso faca. Mais arrumada que o jeans, confortável do mesmo jeito.', cores: [['marinho', 'Marinho', '#26304a'], ['caqui', 'Cáqui', '#b5966a'], ['oliva', 'Oliva', '#5d6340']] },
  { id: 'moletom-ziper', nome: 'Moletom com zíper', tipo: 'moletons', onde: 'cima', alt: 42, trama: 'moletom', preco: 199.9, tams: CIMA, desc: 'Zíper inteiro e capuz. Aberto, vira jaqueta por cima da camiseta.', cores: [['grafite', 'Grafite', '#3f4146']] },
  { id: 'short-jeans', nome: 'Short jeans', tipo: 'shorts', onde: 'baixo', alt: 26, curta: true, trama: 'jeans', preco: 119.9, tams: BAIXO, desc: 'Reto, acima do joelho e com barra feita. Azul médio, sem lavagem marcada.', cores: [['azul', 'Azul médio', '#56789f']] },
  { id: 'camisa-aberta', nome: 'Camisa manga curta', tipo: 'camisas', onde: 'cima', alt: 35, trama: 'viscose', preco: 149.9, tams: CIMA, desc: 'Gola aberta e corte solto. Fechada ou por cima da camiseta.', cores: [['preta', 'Preta', '#1c1d1f'], ['listras', 'Listrada', '#e6dccb']] },
  { id: 'short-moletom', nome: 'Short de moletom', tipo: 'shorts', onde: 'baixo', alt: 26, curta: true, trama: 'moletom', preco: 99.9, tams: ELASTICO, desc: 'Cordão na cintura e bolso fundo. Para o treino e para o domingo.', cores: [['mescla', 'Mescla', '#a7a9ad']] },
  { id: 'manga-longa', nome: 'Camiseta manga longa', tipo: 'camisetas', onde: 'cima', alt: 36, trama: 'malha de algodão', preco: 99.9, tams: CIMA, desc: 'Lisa e encorpada, para usar sozinha ou por baixo da overshirt.', cores: [['preta', 'Preta', '#1c1c1e']] },
  { id: 'derby', nome: 'Sapato derby', tipo: 'calcados', onde: 'pe', trama: 'couro liso', preco: 259.9, tams: PE, desc: 'Couro preto com cadarço. Arruma até o jeans.', cores: [['preto', 'Preto', '#232226']] },
  { id: 'moletom-careca', nome: 'Moletom careca', tipo: 'moletons', onde: 'cima', alt: 36, trama: 'moletom', preco: 169.9, tams: CIMA, desc: 'Sem capuz e sem estampa, com barra e punho de ribana.', cores: [['petroleo', 'Petróleo', '#33626f']] },
  { id: 'bermuda', nome: 'Bermuda chino', tipo: 'shorts', onde: 'baixo', alt: 25, curta: true, trama: 'sarja', preco: 109.9, tams: BAIXO, desc: 'Acima do joelho, com bolso faca. A versão curta da calça chino.', cores: [['areia', 'Areia', '#cdb893']] },
  { id: 'camisa-linho', nome: 'Camisa de linho', tipo: 'camisas', onde: 'cima', alt: 35, trama: 'linho', preco: 139.9, tams: CIMA, desc: 'Manga curta e gola aberta, para o calor de verdade.', cores: [['salvia', 'Sálvia', '#7c9f84']] },
  { id: 'blazer', nome: 'Blazer sem forro', tipo: 'jaquetas', onde: 'cima', alt: 39, trama: 'sarja fina', preco: 389.9, tams: CIMA, desc: 'Marinho e leve, sem ombreira dura. Funciona até com camiseta.', cores: [['marinho', 'Marinho', '#232d47']] },
  { id: 'bota', nome: 'Bota chelsea', tipo: 'calcados', onde: 'pe', trama: 'camurça', preco: 279.9, tams: PE, desc: 'Cano curto com elástico do lado. Calça sem amarrar.', cores: [['areia', 'Areia', '#b18a5e']] },
  { id: 'camisa-oxford', nome: 'Camisa oxford', tipo: 'camisas', onde: 'cima', alt: 39, trama: 'algodão oxford', preco: 139.9, tams: CIMA, desc: 'Branca, com colarinho de botão e corte mais justo.', cores: [['branca', 'Branca', '#f2f3f3']] },
  { id: 'jaqueta-jeans', nome: 'Jaqueta jeans clara', tipo: 'jaquetas', onde: 'cima', alt: 36, trama: 'jeans', preco: 249.9, tams: CIMA, desc: 'Lavagem clara, corte solto e botão de metal.', cores: [['claro', 'Azul claro', '#8fb0d0']] },
];
export const FILTROS = [['tudo', 'Tudo'], ['calcas', 'Calças'], ['shorts', 'Shorts'], ['camisetas', 'Camisetas e polos'], ['camisas', 'Camisas'], ['jaquetas', 'Jaquetas'], ['moletons', 'Moletons'], ['calcados', 'Calçados']];

// looks prontos: nome, frase, cor do fundo, peça de cima, de baixo e calçado (peça:cor)
export const LOOKS = [
  ['Grafite', 'Tudo escuro, tudo reto. Funciona a qualquer hora.', '#c9cdd2', 'overshirt:preta', 'alfaiataria:grafite', 'derby:preto'],
  ['Neutro', 'Camiseta branca e cargo preta. Não tem erro.', '#d9d6d0', 'camiseta-over:branca', 'calca-cargo:preta', 'tenis:branco'],
  ['Calor', 'Curto embaixo, solto em cima.', '#c5d0d3', 'camisa-aberta:preta', 'short-cargo:caqui', 'tenis:branco'],
  ['Noite', 'Polo preta com vinco marcado.', '#b9bfca', 'polo-longa:preta', 'alfaiataria:preta', 'derby:preto'],
  ['Folga', 'Moletom e jeans, sem pensar muito.', '#cfd3d6', 'moletom-ziper:grafite', 'jeans-reto:claro', 'tenis:branco'],
];
