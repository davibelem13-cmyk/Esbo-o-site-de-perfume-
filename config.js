// Catálogo da loja. Edite aqui: nomes, preços, fotos, categorias.
// categorias: "masculino", "feminino", "arabe" (um perfume pode estar em mais de uma)
// destaque: true = aparece em "Escolha sua fragrância"
// cena: foto 16:9 do perfume no topo do site (x, y = ponto do frasco em %, zoom 1 = foto inteira)
// Preços, notas e textos são PROVISÓRIOS.
const cena = id => ({ foto: `img/cena-${id}.webp`, x: 50, y: 50, zoom: 1 });
const perfume = (id, nome, preco, categorias, destaque, resumo, saida, coracao, fundo) => ({
  id, nome, foto: `img/${id}.webp`, cena: cena(id), preco, ml: 100, tipo: "Eau de Parfum",
  categorias, destaque, resumo, notas: { saida, coracao, fundo }
});

window.LOJA = {
  nome: "Maison Aura",
  whatsapp: "5587991704414",     // provisório
  // ordem dos perfumes no topo e com qual começa
  topo: ["zayn-noir", "atlas-oud", "qamar-blanc", "layl-al-oud", "oud-al-malik", "sultan-noir", "misk-al-bahar",
         "khalid-royal", "rafiq-intense", "sahar-ambre", "amber-al-sharq", "saif-al-sahra", "nur-al-layl", "azhar-velvet"],
  comecaEm: "sultan-noir",
  perfumes: [
    perfume("zayn-noir", "Zayn Noir", 599.90, ["masculino", "arabe"], false,
      "Preto e prata, elegante e misterioso, para a noite.", "Pimenta preta, bergamota", "Couro, íris", "Oud, vetiver, almíscar"),
    perfume("atlas-oud", "Atlas Oud", 619.90, ["masculino", "arabe"], false,
      "Oud amadeirado com toque de madeira nobre e especiarias.", "Cardamomo, noz-moscada", "Oud, cedro", "Sândalo, couro, âmbar"),
    perfume("qamar-blanc", "Qamar Blanc", 579.90, ["feminino", "arabe"], true,
      "Branco e luminoso, macio como a luz da lua.", "Flor de laranjeira, pera", "Jasmim, rosa branca", "Almíscar branco, baunilha"),
    perfume("layl-al-oud", "Layl Al Oud", 639.90, ["masculino", "arabe"], true,
      "A noite árabe em um frasco: oud profundo e incenso.", "Açafrão, cardamomo", "Oud, incenso", "Âmbar, patchouli"),
    perfume("oud-al-malik", "Oud Al Malik", 649.90, ["masculino", "arabe"], true,
      "Oud majestoso e amadeirado, com profundidade e poder.", "Açafrão, pimenta rosa", "Oud, rosa de Taif", "Couro, sândalo, âmbar"),
    perfume("sultan-noir", "Sultan Noir", 629.90, ["masculino", "arabe"], true,
      "Oud especiado e intenso, com sofisticação envolvente.", "Cardamomo, canela", "Oud, incenso", "Baunilha negra, fava tonka"),
    perfume("misk-al-bahar", "Misk Al Bahar", 569.90, ["masculino", "feminino", "arabe"], false,
      "Almíscar fresco com brisa do mar, leve para o dia.", "Bergamota, notas marinhas", "Almíscar, lavanda", "Âmbar cinza, cedro"),
    perfume("khalid-royal", "Khalid Royal", 689.90, ["masculino", "arabe"], true,
      "Ouro e âmbar em um perfume de presença real.", "Açafrão, mandarina", "Âmbar, oud", "Benjoim, baunilha, sândalo"),
    perfume("rafiq-intense", "Rafiq Intense", 609.90, ["masculino", "arabe"], false,
      "Intenso e quente, com frutas vermelhas e especiarias.", "Ameixa, pimenta rosa", "Rosa, canela", "Oud, couro, baunilha"),
    perfume("sahar-ambre", "Sahar Ambre", 589.90, ["masculino", "feminino", "arabe"], false,
      "Âmbar dourado como o amanhecer no deserto.", "Bergamota, açafrão", "Âmbar, mel", "Baunilha, benjoim, almíscar"),
    perfume("amber-al-sharq", "Amber Al Sharq", 589.90, ["masculino", "feminino", "arabe"], true,
      "Oud oriental com âmbar nobre, quente e marcante.", "Bergamota, açafrão", "Âmbar, oud", "Benjoim, almíscar, baunilha"),
    perfume("saif-al-sahra", "Saif Al Sahra", 599.90, ["masculino", "arabe"], false,
      "Forte como o sol do deserto, seco e amadeirado.", "Gengibre, toranja", "Cedro, vetiver", "Oud, couro, âmbar"),
    perfume("nur-al-layl", "Nur Al Layl", 629.90, ["masculino", "arabe"], false,
      "Azul profundo e dourado, a luz da noite.", "Lavanda, bergamota", "Íris, oud", "Âmbar, fava tonka, almíscar"),
    perfume("azhar-velvet", "Azhar Velvet", 609.90, ["feminino", "arabe"], false,
      "Floral aveludado com rosa e frutas escuras.", "Framboesa, açafrão", "Rosa, peônia", "Oud, baunilha, patchouli")
  ]
};
