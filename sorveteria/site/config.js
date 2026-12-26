// Dados da sorveteria (edite aqui). Produtos, preços e sabores ficam no painel, em /painel.
window.CONFIG = {
  nome: 'Friozim',                    // provisório, até o nome de verdade
  supabaseUrl: 'https://txwdnzwedtmgbrkkllwz.supabase.co',
  supabaseKey: 'sb_publishable_dXltVGAJVkThz8HwrGDOCA_kZ5Dgtjl',
  loginDominio: 'painel.local',       // usuário "admin" vira admin@painel.local
  retirada: 'caixa',                  // 'caixa' = o cliente busca no caixa | 'mesa' = levam até a mesa
  // vitrine de abertura: cada sorvete, na ordem em que aparece
  vitrine: [
    { id: 'taca', titulo: 'Três bolas', cor: '#1746d1', tinta: '#ffffff', texto: 'Morango, creme e céu azul. Ou a mistura que você inventar.', botao: 'Montar o meu', alvo: 'monte' },
    { id: 'shake', titulo: 'Milkshake', cor: '#e3182d', tinta: '#ffffff', texto: 'Grosso de dar trabalho pro canudo. Tem gourmet e tem premium.', botao: 'Ver os milkshakes', alvo: 'cat-milkshakes' },
    { id: 'picoles', titulo: 'Picolé', cor: '#ffffff', tinta: '#1746d1', texto: 'De fruta, cremoso ou com casca que estala. Leva um pra cada mão.', botao: 'Ver os picolés', alvo: 'cat-picoles' },
    { id: 'pote', titulo: 'De pote', cor: '#a9d4ff', tinta: '#0b2a94', texto: 'Pra levar pra casa e esconder no fundo do freezer.', botao: 'Escolher o pote', alvo: 'pote' }
  ],
  // cada parte do cardápio, na ordem do menu. aba = nome curto no menu; montar = o cliente escolhe os sabores vendo o pote encher
  categorias: {
    'Sorvete na bola': { montar: 'monte', tema: 'azul', aba: 'Copinho', icone: 'copinho', titulo: 'Vai empilhando', chamada: 'Monte o seu' },
    'Picolés': { tema: 'branco', aba: 'Picolés', icone: 'picole', titulo: 'Picolé não espera', texto: 'Escolhe rápido que ele derrete.', um: 'Picolé' },
    'Milkshakes': { tema: 'vermelho', aba: 'Shakes', icone: 'shake', titulo: 'Segura com as duas mãos', texto: 'Gourmet mata a vontade. Premium exagera.', um: 'Milkshake' },
    'Sorvete de pote': { montar: 'pote', tema: 'ceu', aba: 'Potes', icone: 'pote', titulo: 'Encha o pote', chamada: 'Pra levar pra casa' }
  }
};
