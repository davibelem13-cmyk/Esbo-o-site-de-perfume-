// Tudo o que muda de loja para loja fica aqui: contato, peças, preços e combinações.
export const LOJA = { nome: 'Brim Bravo', whats: '5587991704414' };

export const TECIDOS = {
  indigo: { nome: 'Índigo', cor: '#2f4d74', letra: '#e9eef3', linha: '#d9962f', trama: 1.1, padrao: null, fundo: '#c7d3df' },
  xadrez: { nome: 'Flanela', cor: '#8a2734', letra: '#f6ead2', linha: '#e2b04a', trama: .7, padrao: 'xadrez', fundo: '#e2ccca' },
  sarja: { nome: 'Sarja', cor: '#6d7850', letra: '#eef0dd', linha: '#e3c67c', trama: .7, padrao: null, fundo: '#cdd5bd' },
  risca: { nome: 'Risca de giz', cor: '#3b414d', letra: '#eef1f5', linha: '#c9584a', trama: .5, padrao: 'risca', fundo: '#d0d4da' },
};

const CIMA = ['P', 'M', 'G', 'GG'], BAIXO = ['38', '40', '42', '44', '46', '48'], PE = ['38', '39', '40', '41', '42', '43', '44'];
// tipo: filtro da arara. onde: lugar no look. alt: altura no look (cima e baixo na mesma escala).
export const PECAS = [
  { id: 'jaqueta-jeans', nome: 'Jaqueta jeans', tipo: 'jaquetas', onde: 'cima', preco: 249.9, tams: CIMA, desc: 'Brim índigo, botões de metal e dois bolsos com aba. Vai por cima de quase tudo.', cores: [['indigo', 'Índigo', '#27415f']] },
  { id: 'camisa-xadrez', nome: 'Camisa de flanela', tipo: 'camisas', onde: 'cima', preco: 149.9, tams: CIMA, desc: 'Xadrez vinho e marinho, macia e quentinha. Fechada ou aberta com camiseta por baixo.', cores: [['vinho', 'Vinho', '#7c2331']] },
  { id: 'jeans', nome: 'Calça jeans reta', tipo: 'calcas', onde: 'baixo', preco: 169.9, tams: BAIXO, desc: 'Corte reto, cintura no lugar e barra que assenta no sapato ou no tênis.', cores: [['escuro', 'Índigo escuro', '#24395a'], ['claro', 'Azul lavado', '#7f9dbd']] },
  { id: 'polo', nome: 'Polo piquet', tipo: 'polos', onde: 'cima', preco: 99.9, tams: CIMA, desc: 'Malha piquet, gola firme e manga na medida. Resolve do trabalho ao almoço de domingo.', cores: [['marinho', 'Marinho', '#1f2c4a'], ['mostarda', 'Mostarda', '#d19a2a']] },
  { id: 'derby', nome: 'Sapato derby', tipo: 'calcados', onde: 'pe', preco: 259.9, tams: PE, desc: 'Couro liso com cadarço. Um par que serve para reunião e para festa.', cores: [['marrom', 'Marrom', '#7a4526'], ['preto', 'Preto', '#232226']] },
  { id: 'camisa-linho', nome: 'Camisa de linho', tipo: 'camisas', onde: 'cima', preco: 139.9, tams: CIMA, desc: 'Manga curta e gola aberta, para o calor de verdade. O amassado do linho faz parte.', cores: [['salvia', 'Sálvia', '#7c9f84']] },
  { id: 'sobrecamisa', nome: 'Sobrecamisa cáqui', tipo: 'jaquetas', onde: 'cima', preco: 189.9, tams: CIMA, desc: 'Mais encorpada que camisa, mais leve que jaqueta. Dois bolsos grandes na frente.', cores: [['caqui', 'Cáqui', '#a88a5a']] },
  { id: 'chino', nome: 'Calça de sarja', tipo: 'calcas', onde: 'baixo', preco: 149.9, tams: BAIXO, desc: 'Sarja de algodão com bolso faca. Mais arrumada que o jeans, confortável do mesmo jeito.', cores: [['caqui', 'Cáqui', '#b5966a'], ['oliva', 'Oliva', '#5d6340']] },
  { id: 'camiseta', nome: 'Camiseta encorpada', tipo: 'polos', onde: 'cima', preco: 69.9, tams: CIMA, desc: 'Malha grossa que não marca e gola que não entorta fácil. Compre duas.', cores: [['branca', 'Branca', '#f1f0ec'], ['preta', 'Preta', '#232427']] },
  { id: 'jaqueta-camurca', nome: 'Bomber de camurça', tipo: 'jaquetas', onde: 'cima', preco: 329.9, tams: CIMA, desc: 'Toque de camurça, zíper na frente e punho de ribana.', cores: [['marrom', 'Marrom', '#8a4f26']] },
  { id: 'tenis', nome: 'Tênis branco', tipo: 'calcados', onde: 'pe', preco: 199.9, tams: PE, desc: 'Liso, sem marca aparente. Combina com jeans, sarja e bermuda.', cores: [['branco', 'Branco', '#f0efe9']] },
  { id: 'camisa-oxford', nome: 'Camisa oxford', tipo: 'camisas', onde: 'cima', preco: 139.9, tams: CIMA, desc: 'Algodão oxford branco, colarinho de botão. A camisa que todo guarda-roupa pede.', cores: [['branca', 'Branca', '#f2f3f3']] },
  { id: 'alfaiataria', nome: 'Calça de alfaiataria', tipo: 'calcas', onde: 'baixo', preco: 199.9, tams: BAIXO, desc: 'Cinza com vinco marcado na frente. Pede sapato, mas aceita tênis branco.', cores: [['grafite', 'Grafite', '#53565c']] },
  { id: 'camisa-listrada', nome: 'Camisa listrada', tipo: 'camisas', onde: 'cima', preco: 144.9, tams: CIMA, desc: 'Listra azul fina na vertical. Fica séria com alfaiataria e leve com sarja.', cores: [['azul', 'Azul', '#a9c3dc']] },
  { id: 'bermuda', nome: 'Bermuda de sarja', tipo: 'calcas', onde: 'baixo', preco: 109.9, tams: BAIXO, desc: 'Acima do joelho, com bolso faca. Do churrasco à beira do rio.', cores: [['areia', 'Areia', '#cdb893']] },
  { id: 'bota', nome: 'Bota de camurça', tipo: 'calcados', onde: 'pe', preco: 279.9, tams: PE, desc: 'Cano curto e elástico do lado, calça sem amarrar. Fica boa com qualquer jeans.', cores: [['areia', 'Areia', '#b18a5e']] },
  { id: 'blazer', nome: 'Blazer sem forro', tipo: 'jaquetas', onde: 'cima', preco: 389.9, tams: CIMA, desc: 'Marinho e leve, sem ombreira dura. Arruma a roupa sem parecer terno.', cores: [['marinho', 'Marinho', '#232d47']] },
];
export const FILTROS = [['tudo', 'Tudo'], ['camisas', 'Camisas'], ['polos', 'Polos e camisetas'], ['jaquetas', 'Jaquetas'], ['calcas', 'Calças e bermudas'], ['calcados', 'Calçados']];

// ocasiões do provador: peça de cima, de baixo e calçado (peça:cor)
export const OCASIOES = [
  ['Trabalho', 'camisa-listrada:azul', 'alfaiataria:grafite', 'derby:preto'],
  ['Fim de semana', 'camisa-xadrez:vinho', 'jeans:escuro', 'bota:areia'],
  ['Calor', 'camisa-linho:salvia', 'bermuda:areia', 'tenis:branco'],
  ['Festa', 'blazer:marinho', 'chino:caqui', 'derby:marrom'],
  ['Primeiro encontro', 'jaqueta-camurca:marrom', 'jeans:claro', 'tenis:branco'],
];
