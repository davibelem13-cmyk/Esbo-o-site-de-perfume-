// Catálogo e dados da loja. Edite aqui: nomes, preços, vídeos.
// cena: foto 9:16 do perfume (fundo do site quando ele está selecionado)
// loop: vídeo do Flow com a mesma imagem no começo e no fim (fica rodando)
// pc: { cena, loop } versão 16:9 para o computador (tela inteira). Vazio = usa a versão em pé.
// tema: cores do site naquele perfume
// Perfumes só de catálogo (aparecem em "Perfumes", sem vídeo no topo): use destaque: false e foto: "assets/catalogo/arquivo.webp", ex.:
// { id: "nome-do-perfume", destaque: false, foto: "assets/catalogo/nome.webp", nome: "Nome", familia: "Floral", publico: "Feminino",
//   tipo: "Eau de Parfum", ml: 100, preco: 199.90, notas: { saida: "", coracao: "", fundo: "" }, texto: "" }
window.LOJA = {
  nome: "Maison Aura",               // provisório (veio do modelo)
  whatsapp: "5587991704414",          // provisório
  // famílias olfativas na ordem da barra "Explore por família olfativa"
  familias: ["Floral", "Ambarada", "Amadeirada", "Cítrica", "Oriental", "Fresca"],
  perfumes: [
    {
      id: "lumiere-blanche", nome: "Lumière Blanche", familia: "Floral", publico: "Feminino",
      tipo: "Eau de Parfum", ml: 100, preco: 279.90,
      cena: "assets/cena/lumiere-blanche", loop: "",
      pc: { cena: "assets/cena/pc-lumiere-blanche.webp", loop: "assets/video/pc-lumiere-blanche-loop.mp4" },
      tema: { fundo: "#d9bf9f", fundo2: "#c49e7a", tinta: "#241a12", destaque: "#8a5a2b", escuro: false },
      notas: { saida: "Bergamota, pera branca", coracao: "Jasmim, flor de laranjeira", fundo: "Almíscar branco, sândalo" },
      texto: "Luz dourada em forma de perfume. Limpo, macio e elegante, para usar a qualquer hora."
    },
    {
      id: "rose-velours", nome: "Rose Velours", familia: "Floral", publico: "Feminino",
      tipo: "Eau de Parfum", ml: 100, preco: 269.90,
      cena: "assets/cena/rose-velours", loop: "assets/video/rose-velours-loop.mp4",
      pc: { cena: "assets/cena/pc-rose-velours.webp", loop: "assets/video/pc-rose-velours-loop.mp4" },
      tema: { fundo: "#b8786a", fundo2: "#9c5d52", tinta: "#fff4ef", destaque: "#ffd2c4", escuro: true },
      notas: { saida: "Lichia, pera", coracao: "Rosa damascena, peônia", fundo: "Almíscar, cedro" },
      texto: "Uma rosa aveludada, delicada e marcante ao mesmo tempo. Para o dia e para a noite."
    },
    {
      id: "eclat-ambre", nome: "Éclat Ambré", familia: "Ambarada", publico: "Unissex",
      tipo: "Eau de Parfum", ml: 100, preco: 289.90,
      cena: "assets/cena/eclat-ambre", loop: "",
      pc: { cena: "assets/cena/pc-eclat-ambre.webp", loop: "assets/video/pc-eclat-ambre-loop.mp4" },
      tema: { fundo: "#9f6539", fundo2: "#7a4a26", tinta: "#fff6ea", destaque: "#ffd08a", escuro: true },
      notas: { saida: "Bergamota, pimenta rosa", coracao: "Âmbar, flor de laranjeira", fundo: "Baunilha, benjoim, almíscar" },
      texto: "Quente e luminoso, como o sol do fim de tarde atravessando o vidro. Fica na pele por horas."
    },
    {
      id: "noir-intense", nome: "Noir Intense", familia: "Amadeirada", publico: "Masculino",
      tipo: "Eau de Parfum", ml: 100, preco: 299.90,
      cena: "assets/cena/noir-intense", loop: "",
      pc: { cena: "assets/cena/pc-noir-intense.webp", loop: "assets/video/pc-noir-intense-loop.mp4" },
      tema: { fundo: "#14161d", fundo2: "#0b0c10", tinta: "#f3ead8", destaque: "#d9a85b", escuro: true },
      notas: { saida: "Cardamomo, lavanda", coracao: "Cedro, vetiver", fundo: "Couro, fava tonka, madeira defumada" },
      texto: "Profundo e elegante, com madeiras defumadas e um toque de couro. Presença sem exagero."
    }
  ],
  // Vídeos de transição do Flow (1º quadro = de, último quadro = para).
  // "volta" é o mesmo vídeo invertido (gerado por nós), tocado quando o cliente volta.
  // idaPc / voltaPc: as mesmas em 16:9 para o computador.
  transicoes: [
    { de: "lumiere-blanche", para: "rose-velours", ida: "", volta: "", idaPc: "assets/video/pc-t1.mp4", voltaPc: "assets/video/pc-t1-volta.mp4" },
    { de: "rose-velours", para: "eclat-ambre", ida: "", volta: "", idaPc: "assets/video/pc-t2.mp4", voltaPc: "assets/video/pc-t2-volta.mp4" },
    { de: "eclat-ambre", para: "noir-intense", ida: "", volta: "", idaPc: "assets/video/pc-t3.mp4", voltaPc: "assets/video/pc-t3-volta.mp4" },
    { de: "noir-intense", para: "lumiere-blanche", ida: "", volta: "", idaPc: "assets/video/pc-t4.mp4", voltaPc: "assets/video/pc-t4-volta.mp4" }
  ]
};
