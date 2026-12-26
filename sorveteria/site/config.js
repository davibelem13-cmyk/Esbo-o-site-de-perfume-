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
    { id: 'pote', titulo: 'De pote', cor: '#a9d4ff', tinta: '#0b2a94', texto: 'Pra levar pra casa e esconder no fundo do freezer.', botao: 'Escolher o pote', alvo: 'cat-sorvete-de-pote' }
  ],
  // como cada categoria aparece no cardápio (as que não estiverem aqui vão no fim, com fundo branco)
  categorias: {
    'Picolés': { tema: 'branco', titulo: 'Picolé não espera', texto: 'Escolhe rápido que ele derrete.' },
    'Milkshakes': { tema: 'vermelho', titulo: 'Segura com as duas mãos', texto: 'Gourmet pra matar a vontade. Premium pra exagerar de vez.' },
    'Sorvete de pote': { tema: 'ceu', titulo: 'O freezer de casa agradece', texto: 'Você escolhe os sabores, a gente enche o pote.' }
  }
};
