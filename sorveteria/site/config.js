// Dados da sorveteria (edite aqui). Produtos, preços e sabores são trocados no sistema da loja.
window.CONFIG = {
  nome: 'Qbombom',
  supabaseUrl: 'https://txwdnzwedtmgbrkkllwz.supabase.co',
  supabaseKey: 'sb_publishable_dXltVGAJVkThz8HwrGDOCA_kZ5Dgtjl',
  endereco: 'https://qbombom.vercel.app',   // endereço do cardápio: é para onde os QR Codes das mesas levam
  apresentacaoHoras: 2,               // depois de quantas horas a apresentação passa de novo no mesmo celular
  retirada: 'caixa',                  // 'caixa' = o cliente busca no caixa | 'mesa' = levam até a mesa
  // vitrine de abertura: cada sorvete, na ordem em que aparece
  // cor = fundo | tinta = frase | letra = nome gigante | bt = botão e letra do botão
  vitrine: [
    { id: 'taca', titulo: 'Três bolas', cor: '#ffcc01', tinta: '#4a0509', letra: '#e60a0e', bt: ['#e60a0e', '#ffffff'], texto: 'Morango, creme e chocolate. Ou a mistura que você inventar.', botao: 'Montar o meu', alvo: 'monte' },
    { id: 'shake', titulo: 'Milkshake', cor: '#e60a0e', tinta: '#ffffff', letra: '#ffcc01', bt: ['#ffffff', '#c80509'], texto: 'Grosso de dar trabalho pro canudo. Tem gourmet e tem premium.', botao: 'Ver os milkshakes', alvo: 'cat-milkshakes' },
    { id: 'picoles', titulo: 'Picolé', cor: '#ffffff', tinta: '#4a0509', letra: '#e60a0e', bt: ['#e60a0e', '#ffffff'], texto: 'De fruta, cremoso ou com casca que estala. Leva um pra cada mão.', botao: 'Ver os picolés', alvo: 'cat-picoles' },
    { id: 'pote', titulo: 'De pote', cor: '#ffe89a', tinta: '#4a0509', letra: '#e60a0e', bt: ['#e60a0e', '#ffffff'], texto: 'Pra levar pra casa e esconder no fundo do freezer.', botao: 'Escolher o pote', alvo: 'pote' }
  ],
  // cada parte do cardápio, na ordem do menu. aba = nome curto no menu; montar = o cliente escolhe os sabores vendo o pote encher
  categorias: {
    'Sorvete na bola': { montar: 'monte', tema: 'sol', aba: 'Copinho', icone: 'copinho', titulo: 'Vai empilhando', chamada: 'Monte o seu' },
    'Picolés': { tema: 'branco', aba: 'Picolés', icone: 'picole', titulo: 'Picolé não espera', texto: 'Escolhe rápido que ele derrete.', um: 'Picolé' },
    'Milkshakes': { tema: 'vermelho', aba: 'Shakes', icone: 'shake', titulo: 'Segura com as duas mãos', texto: 'Gourmet mata a vontade. Premium exagera.', um: 'Milkshake' },
    'Sorvete de pote': { montar: 'pote', tema: 'creme', aba: 'Potes', icone: 'pote', titulo: 'Encha o pote', chamada: 'Pra levar pra casa' }
  }
};
