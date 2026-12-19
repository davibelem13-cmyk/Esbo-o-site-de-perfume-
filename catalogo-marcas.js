// Produtos de EXEMPLO de cada marca (nomes, fotos e preços ilustrativos, gerados para o esboço).
// Foto: assets/marcas-exemplos/<pasta>-<tipo>-<n>.webp (perfume usa <pasta>-<n>.webp)
window.CATALOGO_MARCAS = {
  tipos: [
    ["perfume", "Perfumes"], ["maquiagem", "Maquiagem"], ["shampoo", "Shampoo"],
    ["condicionador", "Condicionador"], ["hidratante", "Hidratante"], ["bodysplash", "Body splash"]
  ],
  produtos: {
    "Avon": {
      maquiagem: [["Batom Matte Rubi", "Batom · 3,6 g", "34,90"], ["Base Líquida Pele Leve", "Base · 30 ml", "49,90"], ["Máscara Volume Total", "Rímel · 10 g", "39,90"], ["Paleta Pôr do Sol", "Sombras · 9 cores", "59,90"], ["Blush Rosado", "Blush · 5 g", "32,90"]],
      shampoo: [["Shampoo Brilho Intenso", "300 ml", "19,90"], ["Shampoo Cachos Definidos", "300 ml", "19,90"], ["Shampoo Liso Perfeito", "300 ml", "19,90"], ["Shampoo Antiqueda", "300 ml", "24,90"], ["Shampoo Reparação", "300 ml", "21,90"]],
      condicionador: [["Condicionador Brilho Intenso", "300 ml", "21,90"], ["Condicionador Cachos Definidos", "300 ml", "21,90"], ["Condicionador Liso Perfeito", "300 ml", "21,90"], ["Condicionador Nutrição", "300 ml", "23,90"], ["Condicionador Reparação", "300 ml", "23,90"]],
      hidratante: [["Loção Rosa e Baunilha", "400 ml", "29,90"], ["Creme Mãos Macias", "75 g", "14,90"], ["Loção Frutas Vermelhas", "400 ml", "29,90"], ["Óleo Corporal Seda", "150 ml", "34,90"], ["Hidratante Pés Leves", "90 g", "16,90"]],
      bodysplash: [["Body Splash Morango", "200 ml", "29,90"], ["Body Splash Pêssego", "200 ml", "29,90"], ["Body Splash Coco", "200 ml", "29,90"], ["Body Splash Flor de Cerejeira", "200 ml", "29,90"], ["Body Splash Melancia", "200 ml", "29,90"]]
    },
    "Eudora": {
      maquiagem: [["Batom Cremoso Nude", "Batom · 3,5 g", "49,90"], ["Base Alta Cobertura", "Base · 30 ml", "79,90"], ["Pó Compacto Dourado", "Pó · 10 g", "64,90"], ["Delineador Preto", "Delineador · 3 ml", "44,90"], ["Iluminador Champanhe", "Iluminador · 6 g", "59,90"]],
      shampoo: [["Shampoo Ouro Líquido", "250 ml", "44,90"], ["Shampoo Força e Volume", "250 ml", "44,90"], ["Shampoo Hidratação Profunda", "250 ml", "44,90"], ["Shampoo Matizador", "250 ml", "49,90"], ["Shampoo Detox", "250 ml", "44,90"]],
      condicionador: [["Condicionador Ouro Líquido", "250 ml", "46,90"], ["Condicionador Força e Volume", "250 ml", "46,90"], ["Condicionador Hidratação Profunda", "250 ml", "46,90"], ["Condicionador Matizador", "250 ml", "51,90"], ["Máscara Reconstrução", "250 g", "59,90"]],
      hidratante: [["Creme Corporal Âmbar", "250 g", "69,90"], ["Loção Desodorante Seda", "400 ml", "54,90"], ["Óleo Dourado Corporal", "100 ml", "64,90"], ["Creme de Mãos Champanhe", "50 g", "29,90"], ["Manteiga Corporal Cacau", "200 g", "59,90"]],
      bodysplash: [["Body Splash Ouro Rosé", "200 ml", "54,90"], ["Body Splash Baunilha", "200 ml", "54,90"], ["Body Splash Flor de Lótus", "200 ml", "54,90"], ["Body Splash Frutas Douradas", "200 ml", "54,90"], ["Body Splash Âmbar Doce", "200 ml", "54,90"]]
    },
    "Natura": {
      maquiagem: [["Batom Cor Natural Terra", "Batom · 3,5 g", "44,90"], ["Base Sérum Pele Viva", "Base · 30 ml", "84,90"], ["Máscara de Cílios Vegana", "Rímel · 8 g", "49,90"], ["Corretivo Iluminado", "Corretivo · 8 ml", "46,90"], ["Bronzer Sol Tropical", "Bronzer · 8 g", "54,90"]],
      shampoo: [["Shampoo Murumuru", "300 ml", "34,90"], ["Shampoo Andiroba", "300 ml", "34,90"], ["Shampoo Castanha", "300 ml", "34,90"], ["Shampoo Maracujá", "300 ml", "34,90"], ["Shampoo Cupuaçu", "300 ml", "34,90"]],
      condicionador: [["Condicionador Murumuru", "300 ml", "36,90"], ["Condicionador Andiroba", "300 ml", "36,90"], ["Condicionador Castanha", "300 ml", "36,90"], ["Condicionador Maracujá", "300 ml", "36,90"], ["Condicionador Cupuaçu", "300 ml", "36,90"]],
      hidratante: [["Hidratante Castanha", "400 ml", "59,90"], ["Óleo Trifásico Maracujá", "200 ml", "64,90"], ["Creme Mãos Cupuaçu", "75 g", "29,90"], ["Polpa Hidratante Açaí", "400 ml", "59,90"], ["Manteiga Murumuru", "200 g", "54,90"]],
      bodysplash: [["Body Splash Pitanga", "200 ml", "49,90"], ["Body Splash Maracujá", "200 ml", "49,90"], ["Body Splash Erva-Doce", "200 ml", "49,90"], ["Body Splash Cacau", "200 ml", "49,90"], ["Body Splash Flor de Laranjeira", "200 ml", "49,90"]]
    },
    "O Boticário": {
      maquiagem: [["Batom Líquido Vinho", "Batom · 4 ml", "42,90"], ["Base Matte Longa Duração", "Base · 30 ml", "69,90"], ["Máscara Cílios Postiços", "Rímel · 9 g", "49,90"], ["Paleta Jardim", "Sombras · 12 cores", "79,90"], ["Gloss Labial Rosé", "Gloss · 5 ml", "34,90"]],
      shampoo: [["Shampoo Nutrição Intensa", "250 ml", "39,90"], ["Shampoo Cachos Leves", "250 ml", "39,90"], ["Shampoo Antifrizz", "250 ml", "39,90"], ["Shampoo Homem Mentolado", "250 ml", "36,90"], ["Shampoo Força Raiz", "250 ml", "39,90"]],
      condicionador: [["Condicionador Nutrição Intensa", "250 ml", "41,90"], ["Condicionador Cachos Leves", "250 ml", "41,90"], ["Condicionador Antifrizz", "250 ml", "41,90"], ["Creme de Pentear Cachos", "250 ml", "44,90"], ["Condicionador Força Raiz", "250 ml", "41,90"]],
      hidratante: [["Hidratante Floral Rosas", "400 ml", "64,90"], ["Creme Corporal Bosque", "250 g", "59,90"], ["Loção Mar Aberto", "400 ml", "59,90"], ["Creme de Mãos Lavanda", "50 g", "27,90"], ["Óleo Corporal Jardim", "150 ml", "54,90"]],
      bodysplash: [["Body Splash Jardim Secreto", "200 ml", "59,90"], ["Body Splash Lichia", "200 ml", "59,90"], ["Body Splash Brisa do Mar", "200 ml", "59,90"], ["Body Splash Morango Doce", "200 ml", "59,90"], ["Body Splash Lavanda", "200 ml", "59,90"]]
    }
  }
};
