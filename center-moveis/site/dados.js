// Tudo que a loja precisa trocar está aqui. Preços, medidas e contato são DE EXEMPLO.
window.LOJA = {
  nome: 'Center Móveis',
  whatsapp: '5587991704414',
  recado: 'Olá! Vim pelo site da Center Móveis e queria uma ajuda.',
  exemplo: true // mostra o aviso de exemplo no rodapé
};
window.CORES = {
  vinho: ['Vinho', '#561420'], noite: ['Azul-noite', '#26384c'], areia: ['Areia', '#c9bda9'], oliva: ['Verde-oliva', '#5b6040'], caramelo: ['Caramelo', '#7a4a2b'], nogueira: ['Nogueira', '#6e4329'], freijo: ['Freijó', '#c39a68'],
  inox: ['Inox', '#aeb2b5'], preto: ['Preto', '#17181a'], branco: ['Branco', '#f4f5f5'], grafite: ['Grafite', '#4a4d51'],
  offwhite: ['Off-white e carvalho', '#ece7dd'], bege: ['Bege', '#c4b196'], carvalho: ['Carvalho', '#c48a4a'], musgo: ['Verde-musgo', '#52692c'],
  43: ['43 polegadas'], 50: ['50 polegadas'], 55: ['55 polegadas'], 65: ['65 polegadas'], 75: ['75 polegadas']
};
// medidas em metros: l = largura, p = profundidade, a = altura. pes = pés que saem. desmonta = vai desmontado. ele = eletro. palco = dá para mexer em "Experimente".
// vistas = nomes das fotos (a 1ª é id-cor.webp, as outras id-cor-2, id-cor-3). Sem preco: mostra "Consultar preço". Sem l, p, a: não mostra medidas.
window.PRODUTOS = [
  // produtos enviados pela loja em 26/12: faltam preço e medidas
  { id: 'sofaverde', nome: 'Sofá 3 lugares com pés de madeira', amb: 'sala', cores: ['musgo'], vistas: ['Frente', 'Lado', 'De cima'], texto: 'Três almofadas no assento e três no encosto, em tecido verde, com pés de madeira.' },
  { id: 'geladeira2', nome: 'Geladeira 2 portas', amb: 'cozinha', ele: 1, cores: ['inox'], vistas: ['Frente', 'Lado', 'Por dentro'], texto: 'Freezer em cima, prateleiras de vidro, gavetão embaixo e porta-garrafas nas duas portas.' },
  { id: 'fogao4', nome: 'Fogão 4 bocas', amb: 'cozinha', ele: 1, cores: ['inox'], vistas: ['Frente', 'Lado', 'Forno aberto'], texto: 'Mesa e painel de inox, grades firmes e forno com visor de vidro.' },
  { id: 'roupeiro4', nome: 'Guarda-roupa 4 portas claro', amb: 'quarto', cores: ['offwhite'], vistas: ['Frente', 'Lado', 'Por dentro'], texto: 'Dois cabideiros no meio, prateleiras dos dois lados e puxadores de madeira.' },
  { id: 'cama2', nome: 'Cama estofada', amb: 'quarto', cores: ['bege'], vistas: ['Frente', 'Lado', 'De cima'], texto: 'Cabeceira alta em gomos e base estofada no mesmo tecido.' },
  { id: 'jantar2', nome: 'Mesa redonda com 4 cadeiras', amb: 'cozinha', cores: ['carvalho'], vistas: ['Frente', 'Lado', 'De cima'], texto: 'Tampo redondo sobre base ripada e quatro cadeiras de madeira com assento e encosto estofados.' },
  { id: 'lavadora2', nome: 'Lavadora com porta frontal', amb: 'cozinha', ele: 1, cores: ['branco'], vistas: ['Frente', 'Lado'], texto: 'Porta grande de vidro, botão giratório e painel escuro.' },
  // produtos de exemplo
  { id: 'sofa3', nome: 'Sofá 3 lugares', amb: 'sala', palco: 1, preco: 3490, l: 2.20, p: .94, a: .84, pes: .16, cores: ['vinho', 'noite', 'areia', 'oliva'], texto: 'Assento firme, encosto macio e braço fino, para sobrar lugar onde importa.' },
  { id: 'geladeira', nome: 'Geladeira 3 portas', amb: 'cozinha', ele: 1, palco: 1, preco: 6990, l: .84, p: .68, a: 1.83, cores: ['inox', 'preto', 'branco'], texto: 'Duas portas em cima, na altura dos olhos, e o gavetão do freezer embaixo.' },
  { id: 'fogao', nome: 'Fogão 5 bocas', amb: 'cozinha', ele: 1, palco: 1, preco: 2190, l: .76, p: .62, a: .90, cores: ['inox', 'preto', 'branco'], texto: 'Mesa de vidro, boca central maior para a panela grande e forno com visor largo.' },
  { id: 'tv', nome: 'TV 4K', amb: 'sala', ele: 1, palco: 1, preco: 2990, cores: ['55', '43', '50', '65', '75'], precos: { 43: 1990, 50: 2490, 55: 2990, 65: 4190, 75: 6490 }, texto: 'Borda fina, para mesa ou parede. Escolha o tamanho pela distância do sofá.' },
  { id: 'sofa2', nome: 'Sofá 2 lugares', amb: 'sala', preco: 2690, l: 1.60, p: .94, a: .84, pes: .16, cores: ['oliva', 'vinho', 'noite', 'areia'], texto: 'O mesmo conforto do de 3 lugares para uma sala menor.' },
  { id: 'poltrona', nome: 'Poltrona de madeira', amb: 'sala', preco: 1390, l: .76, p: .84, a: .96, cores: ['caramelo', 'vinho', 'noite', 'areia'], texto: 'Estrutura de madeira aparente e almofadas soltas.' },
  { id: 'rack', nome: 'Rack ripado', amb: 'sala', preco: 1290, l: 1.80, p: .40, a: .54, cores: ['nogueira', 'freijo'], texto: 'Portas ripadas dos lados e vão aberto no meio para os aparelhos.' },
  { id: 'centro', nome: 'Mesa de centro', amb: 'sala', preco: 690, l: .90, p: .90, a: .35, cores: ['nogueira', 'freijo'], texto: 'Redonda, sem quina no caminho, com prateleira embaixo.' },
  { id: 'estante', nome: 'Estante', amb: 'sala', preco: 1190, l: .90, p: .32, a: 1.80, desmonta: true, cores: ['nogueira', 'freijo'], texto: 'Cinco prateleiras de madeira em estrutura de metal preto.' },
  { id: 'microondas', nome: 'Micro-ondas', amb: 'cozinha', ele: 1, preco: 690, l: .50, p: .38, a: .30, cores: ['inox', 'preto'], texto: 'Painel com teclas e botão giratório, porta com puxador firme.' },
  { id: 'jantar', nome: 'Mesa de jantar', amb: 'cozinha', preco: 2190, l: 1.60, p: .90, a: .76, desmonta: true, cores: ['nogueira', 'freijo'], texto: 'Seis pessoas sentadas, com os pés afastados das cadeiras.' },
  { id: 'cadeira', nome: 'Cadeira estofada', amb: 'cozinha', preco: 490, l: .48, p: .54, a: .82, cores: ['areia', 'vinho', 'noite', 'oliva'], texto: 'Encosto curvo de madeira e assento estofado. Preço de cada uma.' },
  { id: 'lavadora', nome: 'Lavadora de roupas', amb: 'cozinha', ele: 1, preco: 2890, l: .60, p: .60, a: .85, cores: ['branco', 'grafite'], texto: 'Abertura frontal, cabe embaixo da bancada.' },
  { id: 'cama', nome: 'Cama de casal', amb: 'quarto', preco: 2890, l: 1.60, p: 2.10, a: 1.10, desmonta: true, cores: ['noite', 'vinho', 'areia', 'oliva'], texto: 'Cabeceira estofada em gomos, para colchão de 1,38 x 1,88 m.' },
  { id: 'guardaroupa', nome: 'Guarda-roupa 4 portas', amb: 'quarto', preco: 3990, l: 1.80, p: .60, a: 2.20, desmonta: true, cores: ['nogueira', 'freijo'], texto: 'Quatro portas, duas delas ripadas, com puxador comprido.' },
  { id: 'criado', nome: 'Criado-mudo', amb: 'quarto', preco: 490, l: .48, p: .38, a: .54, cores: ['nogueira', 'freijo'], texto: 'Uma gaveta e um vão para o livro da vez.' },
  { id: 'escrivaninha', nome: 'Escrivaninha', amb: 'quarto', preco: 1090, l: 1.20, p: .60, a: .75, desmonta: true, cores: ['nogueira', 'freijo'], texto: 'Duas gavetas rasas para o tampo ficar livre.' },
  { id: 'ar', nome: 'Ar-condicionado', amb: 'quarto', ele: 1, preco: 2290, l: .85, p: .20, a: .29, cores: ['branco'], texto: 'Modelo de parede. A loja ajuda a escolher a potência pelo tamanho do quarto.' }
];
window.AMBIENTES = { sala: 'Sala', cozinha: 'Cozinha e lavanderia', quarto: 'Quarto' };
