// Tudo o que muda de loja para loja fica aqui: contato, peças, preços e combinações.
export const LOJA = { nome: 'Brim Bravo', whats: '5587991704414' };

export const TECIDOS = {
  indigo: { nome: 'Índigo', cor: '#2f4d74', letra: '#e9eef3', linha: '#d9962f', trama: 1.1, padrao: null, fundo: '#b9d2ea' },
  xadrez: { nome: 'Flanela', cor: '#8a2734', letra: '#f6ead2', linha: '#e2b04a', trama: .7, padrao: 'xadrez', fundo: '#f3b8ad' },
  sarja: { nome: 'Sarja', cor: '#6d7850', letra: '#eef0dd', linha: '#e3c67c', trama: .7, padrao: null, fundo: '#cbd8a6' },
  risca: { nome: 'Risca', cor: '#3b414d', letra: '#eef1f5', linha: '#c9584a', trama: .5, padrao: 'risca', fundo: '#d3cbe6' },
};

const CIMA = ['P', 'M', 'G', 'GG'], BAIXO = ['38', '40', '42', '44', '46', '48'], PE = ['38', '39', '40', '41', '42', '43', '44'];
// tipo: filtro da arara. onde: lugar no look. alt: altura no look em % do espelho (peças na mesma escala). curta: short, sobe o calçado.
export const PECAS = [
  { id: 'camiseta-boxy', nome: 'Camiseta boxy', tipo: 'camisetas', onde: 'cima', alt: 37, preco: 89.9, tams: CIMA, desc: 'Curta, larga e de malha grossa. O ombro cai no braço e a manga chega no cotovelo.', cores: [['cru', 'Cru', '#efe6d8'], ['mostarda', 'Mostarda', '#d18a1f'], ['marrom', 'Marrom', '#54322a']] },
  { id: 'baggy', nome: 'Jeans baggy', tipo: 'calcas', onde: 'baixo', alt: 55, preco: 199.9, tams: BAIXO, desc: 'Perna larga do quadril até o pé, com sobra na barra para dobrar em cima do tênis.', cores: [['vintage', 'Azul vintage', '#4f77a3'], ['indigo', 'Índigo bruto', '#1b2b47'], ['preta', 'Preto lavado', '#37343a']] },
  { id: 'moletom-capuz', nome: 'Moletom com capuz', tipo: 'moletons', onde: 'cima', alt: 43, preco: 189.9, tams: CIMA, desc: 'Encorpado, com bolso canguru e capuz que fica em pé. Largo no corpo, justo no punho.', cores: [['mescla', 'Mescla', '#a9aaae']] },
  { id: 'short-cargo', nome: 'Short cargo', tipo: 'shorts', onde: 'baixo', alt: 32, curta: true, preco: 139.9, tams: BAIXO, desc: 'Abaixo do joelho, com um bolso grande de cada lado. Cabe celular, carteira e chave.', cores: [['oliva', 'Oliva', '#5c603a'], ['areia', 'Areia', '#cda888']] },
  { id: 'camiseta-estonada', nome: 'Camiseta estonada', tipo: 'camisetas', onde: 'cima', alt: 37, preco: 99.9, tams: CIMA, desc: 'Lavada para já chegar com cara de usada. Costura marcada e barra dupla.', cores: [['preta', 'Preto lavado', '#403d3d'], ['indigo', 'Índigo lavado', '#41608b']] },
  { id: 'jorts', nome: 'Jorts', tipo: 'shorts', onde: 'baixo', alt: 32, curta: true, preco: 129.9, tams: BAIXO, desc: 'O short jeans largo, na altura do joelho e com a barra desfiada.', cores: [['medio', 'Azul médio', '#5a86b3'], ['indigo', 'Índigo com pesponto', '#1f2b45']] },
  { id: 'jaqueta-jeans', nome: 'Jaqueta jeans', tipo: 'jaquetas', onde: 'cima', alt: 38, preco: 249.9, tams: CIMA, desc: 'Na lavagem clara ela é oversized. Em índigo, o corte é reto. As duas têm botão de metal.', cores: [['claro', 'Clara', '#7fa6cc'], ['indigo', 'Índigo', '#27415f']] },
  { id: 'tenis', nome: 'Tênis branco', tipo: 'calcados', onde: 'pe', preco: 199.9, tams: PE, desc: 'Liso, sem marca aparente. Vai com qualquer coisa desta arara.', cores: [['branco', 'Branco', '#f0efe9']] },
  { id: 'moletom-careca', nome: 'Moletom careca', tipo: 'moletons', onde: 'cima', alt: 37, preco: 169.9, tams: CIMA, desc: 'Sem capuz e sem estampa, com a manga cheia e a barra de ribana.', cores: [['petroleo', 'Petróleo', '#33626f']] },
  { id: 'baggy-rasgada', nome: 'Baggy rasgada', tipo: 'calcas', onde: 'baixo', alt: 55, preco: 219.9, tams: BAIXO, desc: 'Azul gelo com desgaste de propósito e um rasgo em cada joelho.', cores: [['gelo', 'Azul gelo', '#9dbad3']] },
  { id: 'camisa-aberta', nome: 'Camisa listrada larga', tipo: 'camisas', onde: 'cima', alt: 37, preco: 149.9, tams: CIMA, desc: 'Gola aberta, manga curta e listra marinho. Fechada ou solta por cima da camiseta.', cores: [['listras', 'Cru e marinho', '#e6dccb']] },
  { id: 'camisa-xadrez', nome: 'Flanela xadrez', tipo: 'camisas', onde: 'cima', alt: 41, preco: 149.9, tams: CIMA, desc: 'Vinho e marinho, macia. Pegue um número maior e use como jaqueta.', cores: [['vinho', 'Vinho', '#7c2331']] },
  { id: 'bota', nome: 'Bota de camurça', tipo: 'calcados', onde: 'pe', preco: 279.9, tams: PE, desc: 'Cano curto com elástico do lado. Aparece bem embaixo do cargo.', cores: [['areia', 'Areia', '#b18a5e']] },
  { id: 'jaqueta-camurca', nome: 'Bomber de camurça', tipo: 'jaquetas', onde: 'cima', alt: 40, preco: 329.9, tams: CIMA, desc: 'Toque de camurça, zíper na frente e punho de ribana.', cores: [['marrom', 'Marrom', '#8a4f26']] },
  { id: 'derby', nome: 'Derby pesado', tipo: 'calcados', onde: 'pe', preco: 259.9, tams: PE, desc: 'Sapato de couro para quebrar a baggy. Fica melhor com a barra caindo em cima.', cores: [['preto', 'Preto', '#232226']] },
];
export const FILTROS = [['tudo', 'Tudo'], ['camisetas', 'Camisetas'], ['shorts', 'Cargo e jorts'], ['calcas', 'Baggy'], ['moletons', 'Moletons'], ['jaquetas', 'Jaquetas'], ['camisas', 'Camisas'], ['calcados', 'Calçados']];

// looks prontos: nome, frase, cor do fundo, peça de cima, de baixo e calçado (peça:cor)
export const LOOKS = [
  ['Concreto', 'Camiseta crua e jorts. O básico do calor.', '#e3a93c', 'camiseta-boxy:cru', 'jorts:medio', 'tenis:branco'],
  ['Asfalto', 'Preto lavado em cima, índigo bruto embaixo.', '#9dbfe0', 'camiseta-estonada:preta', 'baggy:indigo', 'derby:preto'],
  ['Sem rota', 'Bolso para tudo e hora para nada.', '#b9c795', 'camiseta-boxy:mostarda', 'short-cargo:oliva', 'bota:areia'],
  ['Bravo', 'Jeans com jeans, os dois largos.', '#f3a294', 'jaqueta-jeans:claro', 'baggy:vintage', 'tenis:branco'],
  ['Subsolo', 'Moletom petróleo e joelho rasgado.', '#cdbbe2', 'moletom-careca:petroleo', 'baggy-rasgada:gelo', 'tenis:branco'],
];

// peças soltas da abertura: peça:cor, posição do centro (% da área), altura (% da área), giro
export const SOLTAS = [['baggy:vintage', 80, 57, 88, 9], ['short-cargo:oliva', 21, 66, 62, -11], ['moletom-capuz:mescla', 50, 47, 88, -4]];
