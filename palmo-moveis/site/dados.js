// Tudo que a loja precisa trocar está aqui. Nome, preços, medidas e contato são DE EXEMPLO.
window.LOJA = {
  nome: 'Palmo Móveis',
  whatsapp: '5587991704414',
  recado: 'Olá! Vim pelo site da Palmo Móveis e queria tirar uma dúvida.',
  exemplo: true // mostra o aviso de "preços de exemplo" no rodapé
};
window.CORES = { vinho: ['Vinho', '#561420'], noite: ['Azul-noite', '#26384c'], areia: ['Areia', '#c9bda9'], oliva: ['Verde-oliva', '#5b6040'], caramelo: ['Caramelo', '#7a4a2b'], nogueira: ['Nogueira', '#6e4329'], freijo: ['Freijó', '#c39a68'] };
// medidas em metros: l = largura, p = profundidade, a = altura. pes = altura dos pés que saem para passar na porta. desmonta = entregue desmontado.
window.MOVEIS = [
  { id: 'sofa3', nome: 'Sofá Ingá, 3 lugares', curto: 'Sofá 3 lugares', amb: 'sala', preco: 3490, l: 2.20, p: .94, a: .84, pes: .16, cores: ['vinho', 'noite', 'areia', 'oliva'], texto: 'Assento firme, encosto macio e braço fino, para sobrar lugar onde importa.' },
  { id: 'sofa2', nome: 'Sofá Ingá, 2 lugares', curto: 'Sofá 2 lugares', amb: 'sala', preco: 2690, l: 1.60, p: .94, a: .84, pes: .16, cores: ['oliva', 'vinho', 'noite', 'areia'], texto: 'O mesmo conforto do de 3 lugares para uma sala menor.' },
  { id: 'poltrona', nome: 'Poltrona Juá', curto: 'Poltrona', amb: 'sala', preco: 1390, l: .76, p: .84, a: .96, cores: ['caramelo', 'vinho', 'noite', 'areia'], texto: 'Estrutura de madeira aparente e almofadas soltas.' },
  { id: 'centro', nome: 'Mesa de centro Umbu', curto: 'Mesa de centro', amb: 'sala', preco: 690, l: .90, p: .90, a: .35, cores: ['nogueira', 'freijo'], texto: 'Redonda, sem quina no caminho, com prateleira embaixo.' },
  { id: 'rack', nome: 'Rack Licuri', curto: 'Rack', amb: 'sala', preco: 1290, l: 1.80, p: .40, a: .54, cores: ['freijo', 'nogueira'], texto: 'Portas ripadas dos lados e vão aberto no meio para os aparelhos.' },
  { id: 'estante', nome: 'Estante Mandacaru', curto: 'Estante', amb: 'sala', preco: 1190, l: .90, p: .32, a: 1.80, desmonta: true, cores: ['nogueira', 'freijo'], texto: 'Cinco prateleiras de madeira em estrutura de metal preto.' },
  { id: 'cama', nome: 'Cama de casal Cajá', curto: 'Cama de casal', amb: 'quarto', preco: 2890, l: 1.60, p: 2.10, a: 1.10, desmonta: true, cores: ['noite', 'vinho', 'areia', 'oliva'], texto: 'Cabeceira estofada em gomos, para colchão de 1,38 x 1,88 m.' },
  { id: 'criado', nome: 'Criado-mudo Pitomba', curto: 'Criado-mudo', amb: 'quarto', preco: 490, l: .48, p: .38, a: .54, cores: ['freijo', 'nogueira'], texto: 'Uma gaveta e um vão para o livro da vez.' },
  { id: 'guardaroupa', nome: 'Guarda-roupa Aroeira', curto: 'Guarda-roupa', amb: 'quarto', preco: 3990, l: 1.80, p: .60, a: 2.20, desmonta: true, cores: ['freijo', 'nogueira'], texto: 'Quatro portas, duas delas ripadas, com puxador comprido.' },
  { id: 'jantar', nome: 'Mesa de jantar Jatobá', curto: 'Mesa de jantar', amb: 'jantar', preco: 2190, l: 1.60, p: .90, a: .76, desmonta: true, cores: ['nogueira', 'freijo'], texto: 'Seis pessoas sentadas, com os pés afastados das cadeiras.' },
  { id: 'cadeira', nome: 'Cadeira Seriguela', curto: 'Cadeira', amb: 'jantar', preco: 490, l: .48, p: .54, a: .82, cores: ['areia', 'vinho', 'noite', 'oliva'], texto: 'Encosto curvo de madeira e assento estofado. Preço de cada uma.' },
  { id: 'escrivaninha', nome: 'Escrivaninha Umburana', curto: 'Escrivaninha', amb: 'trabalho', preco: 1090, l: 1.20, p: .60, a: .75, desmonta: true, cores: ['freijo', 'nogueira'], texto: 'Duas gavetas rasas para o tampo ficar livre.' }
];
window.AMBIENTES = { sala: 'Sala', quarto: 'Quarto', jantar: 'Jantar', trabalho: 'Trabalho' };
