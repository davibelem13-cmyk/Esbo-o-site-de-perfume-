// Configuração do salão Florê. Troque aqui e o site e o painel acompanham.
// TUDO DE EXEMPLO por enquanto: nome, equipe, serviços, preços, horários e WhatsApp.
window.SALAO = {
  nome: 'Florê',
  // WhatsApp do salão (só números, com 55 + DDD). PROVISÓRIO: trocar pelo número real.
  whatsapp: '5587991704414',
  // Instagram (só o usuário, sem @). Vazio = o botão não aparece.
  instagram: '',
  // Seções que podem ser desligadas: noivas e "experimente o esmalte".
  // Ao desligar noivas, rode também no banco: update flo_servicos set ativo = false where nome = 'Conversa para noivas';
  noivas: true,
  esmaltes: true,
  // Caixa: false = atendimento fechado (valor e pagamento) fica travado, ninguém altera nem apaga.
  // Para liberar, mude para true E rode no banco: update flo_config set valor = 'true' where chave = 'caixa_editavel';
  caixaEditavel: false,
  // Banco da agenda (Supabase, projeto "sites-lojas"). A chave publicável é pública por natureza:
  // ela só deixa o site chamar as funções flo_horarios, flo_agendar, flo_cancelar, flo_meus e flo_folgas_site.
  supabaseUrl: 'https://txwdnzwedtmgbrkkllwz.supabase.co',
  supabaseChave: 'sb_publishable_dXltVGAJVkThz8HwrGDOCA_kZ5Dgtjl',
  // Expediente por dia da semana (0 = domingo ... 6 = sábado): [abre, fecha] em horas cheias. Dia ausente = fechado.
  // Igual à tabela flo_expediente do banco (lá a semana é 1 = segunda ... 7 = domingo).
  expediente: { 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [8, 18] },
  // servicos: o que cada profissional faz (igual à tabela flo_prof_servicos). sigla: aparece no calendário do mês do painel.
  // Modelo do carrossel da equipe: 'baralho' (cartas empilhadas) ou 'tela' (uma pessoa em tela cheia).
  // Para comparar sem trocar aqui: /?carrossel=tela#equipe
  carrossel: 'baralho',
  // fotoGrande, cor e qualidades (até 3 frases curtas) aparecem no carrossel da equipe.
  equipe: [
    { nome: 'Marina', sigla: 'M', especialidade: 'Corte e cor', foto: 'assets/equipe/marina.webp', fotoGrande: 'assets/equipe-2/marina.webp', cor: '#a80c45',
      qualidades: ['Loiros e iluminados naturais', 'Corte que cresce sem perder a forma', 'Explica cada passo antes de começar'],
      servicos: ['Corte', 'Escova', 'Hidratação', 'Coloração', 'Mechas'] },
    { nome: 'Dandara', sigla: 'D', especialidade: 'Cachos e tranças', foto: 'assets/equipe/dandara.webp', fotoGrande: 'assets/equipe-2/dandara.webp', cor: '#0b6b45',
      qualidades: ['Cachos definidos, sem perder volume', 'Tranças leves, que não puxam', 'Ensina a cuidar em casa'],
      servicos: ['Corte', 'Escova', 'Hidratação', 'Corte e finalização de cachos', 'Tranças'] },
    { nome: 'Júlia', sigla: 'J', especialidade: 'Unhas', foto: 'assets/equipe/julia.webp', fotoGrande: 'assets/equipe-2/julia.webp', cor: '#d31257',
      qualidades: ['Cutícula feita com calma', 'Alongamento fino e resistente', 'Desenhos à mão livre'],
      servicos: ['Manicure', 'Pedicure', 'Pé e mão', 'Alongamento em gel'] },
    { nome: 'Helena', sigla: 'H', especialidade: 'Olhar e maquiagem', foto: 'assets/equipe/helena.webp', fotoGrande: 'assets/equipe-2/helena.webp', cor: '#6b0a2a',
      qualidades: ['Sobrancelha no formato do seu rosto', 'Pele leve, que dura a festa toda', 'Paciência com noiva nervosa'],
      servicos: ['Design de sobrancelha', 'Sobrancelha com henna', 'Cílios fio a fio', 'Maquiagem', 'Conversa para noivas'] }
  ],
  categorias: [
    { nome: 'Cabelo', foto: 'assets/servicos/cabelo-2.webp' },
    { nome: 'Unhas', foto: 'assets/servicos/unhas-2.webp' },
    { nome: 'Olhar', foto: 'assets/servicos/olhar-2.webp' },
    { nome: 'Maquiagem', foto: 'assets/servicos/maquiagem-2.webp' }
  ],
  // horas: quanto tempo ocupa na agenda (igual a duracao_min no banco).
  // preco: valor fixo, já entra pronto no caixa. aPartir: preço inicial; no caixa a profissional digita o valor fechado.
  servicos: [
    { nome: 'Corte', cat: 'Cabelo', horas: 1, preco: 70, texto: 'Lavagem, corte e secagem.' },
    { nome: 'Escova', cat: 'Cabelo', horas: 1, preco: 50, texto: 'Lisa ou modelada.' },
    { nome: 'Hidratação', cat: 'Cabelo', horas: 1, preco: 80, texto: 'Máscara escolhida para o seu fio, com escova.' },
    { nome: 'Coloração', cat: 'Cabelo', horas: 2, aPartir: 150, texto: 'Raiz ou cabelo todo.' },
    { nome: 'Mechas', cat: 'Cabelo', horas: 3, aPartir: 280, texto: 'Com matização e finalização.' },
    { nome: 'Corte e finalização de cachos', cat: 'Cabelo', horas: 2, preco: 130, texto: 'Corte pensado para o volume, com definição.' },
    { nome: 'Tranças', cat: 'Cabelo', horas: 3, aPartir: 160, texto: 'Nagô, box braids ou desenho seu.' },
    { nome: 'Manicure', cat: 'Unhas', horas: 1, preco: 30, texto: 'Cutícula, lixa e esmalte.' },
    { nome: 'Pedicure', cat: 'Unhas', horas: 1, preco: 35, texto: 'Com esfoliação leve.' },
    { nome: 'Pé e mão', cat: 'Unhas', horas: 2, preco: 60, texto: 'Os dois na mesma visita.' },
    { nome: 'Alongamento em gel', cat: 'Unhas', horas: 2, preco: 130, texto: 'Formato e comprimento à sua escolha.' },
    { nome: 'Design de sobrancelha', cat: 'Olhar', horas: 1, preco: 35, texto: 'Desenho pelo formato do seu rosto.' },
    { nome: 'Sobrancelha com henna', cat: 'Olhar', horas: 1, preco: 45, texto: 'Design e preenchimento.' },
    { nome: 'Cílios fio a fio', cat: 'Olhar', horas: 2, preco: 140, texto: 'Efeito natural ou mais volume.' },
    { nome: 'Maquiagem', cat: 'Maquiagem', horas: 1, preco: 120, texto: 'Para festa, foto ou formatura.' },
    { nome: 'Conversa para noivas', cat: 'Maquiagem', noivas: true, horas: 1, texto: 'Cabelo, maquiagem e horários do seu dia.' }
  ],
  esmaltesCores: [
    ['Pitaya', '#e8114f'], ['Vermelho', '#e30613'], ['Coral', '#ff5a36'], ['Chiclete', '#ff6fa8'], ['Vinho', '#7a0b2e'],
    ['Nude', '#d99a80'], ['Leite', '#fff1ea'], ['Lavanda', '#8f6bf2'], ['Azul', '#1f4bff'], ['Folha', '#0a9e63']
  ]
};
// Serviços que dependem de uma seção desligada saem do site e do painel.
window.SALAO.servicos = window.SALAO.servicos.filter(s => !s.noivas || window.SALAO.noivas);
