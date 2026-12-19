// Catálogo e dados da loja. Edite aqui: nomes, preços, vídeos.
// cena: foto 9:16 do perfume (fundo do site quando ele está selecionado)
// loop: vídeo do Flow com a mesma imagem no começo e no fim (fica rodando)
// pc: { cena, loop } versão 16:9 para o computador (tela inteira). Vazio = usa a versão em pé.
// tema: cores do site naquele perfume
// Perfumes só de catálogo (aparecem em "Perfumes", sem vídeo no topo): use destaque: false e foto: "assets/catalogo/arquivo.webp", ex.:
// { id: "nome-do-perfume", destaque: false, foto: "assets/catalogo/nome.webp", nome: "Nome", familia: "Floral", publico: "Feminino",
//   tipo: "Eau de Parfum", ml: 100, preco: 199.90, notas: { saida: "", coracao: "", fundo: "" }, texto: "" }
window.LOJA = {
  aberturaCel: "assets/intro/abertura-cel-v2.mp4", // versão em pé para o celular
  abertura: "assets/intro/abertura-v2.mp4", // vídeo da logo (tela inteira) antes do site
  nome: "Maison Aura",               // provisório (veio do modelo)
  whatsapp: "5587991704414",          // provisório
  // famílias olfativas na ordem da barra "Explore por família olfativa"
  familias: ["Floral", "Ambarada", "Amadeirada", "Cítrica", "Oriental", "Fresca"],
  // os 4 primeiros têm vídeo (loop + transição); os outros usam a foto com movimento de câmera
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
    },
    {
      id: "fleur-de-soie", nome: "Fleur de Soie", familia: "Floral", publico: "Feminino",
      tipo: "Eau de Parfum", ml: 100, preco: 249.90,
      cena: "assets/cena/fleur-de-soie", loop: "",
      pc: { cena: "assets/cena/pc-fleur-de-soie.webp", loop: "" },
      tema: { fundo: "#e6c9c0", fundo2: "#d2aa9f", tinta: "#3a1f1c", destaque: "#a85a50", escuro: false },
      notas: { saida: "Pera, pétalas de rosa", coracao: "Peônia, flor de cerejeira", fundo: "Almíscar, seda de baunilha" },
      texto: "Leve como seda sobre a pele. Um floral rosado, delicado e luminoso para o dia a dia."
    },
    {
      id: "iris-argente", nome: "Iris Argenté", familia: "Floral", publico: "Feminino",
      tipo: "Eau de Parfum", ml: 100, preco: 279.90,
      cena: "assets/cena/iris-argente", loop: "",
      pc: { cena: "assets/cena/pc-iris-argente.webp", loop: "" },
      tema: { fundo: "#cbc3df", fundo2: "#ada3c8", tinta: "#221e38", destaque: "#5f5398", escuro: false },
      notas: { saida: "Bergamota, violeta", coracao: "Íris, lírio", fundo: "Almíscar branco, cashmere" },
      texto: "Um floral prateado e sofisticado. Íris fresca e macia, com brilho frio de metal."
    },
    {
      id: "vanille-imperiale", nome: "Vanille Impériale", familia: "Oriental", publico: "Feminino",
      tipo: "Eau de Parfum", ml: 100, preco: 269.90,
      cena: "assets/cena/vanille-imperiale", loop: "",
      pc: { cena: "assets/cena/pc-vanille-imperiale.webp", loop: "" },
      tema: { fundo: "#dcc09a", fundo2: "#c4a175", tinta: "#2a1e12", destaque: "#86602c", escuro: false },
      notas: { saida: "Pera, amêndoa", coracao: "Flor de laranjeira, jasmim", fundo: "Baunilha de Madagascar, fava tonka" },
      texto: "Baunilha cremosa e aconchegante, com toque floral. Doce na medida, abraça a pele."
    },
    {
      id: "agrume-solaire", nome: "Agrume Solaire", familia: "Cítrica", publico: "Unissex",
      tipo: "Eau de Parfum", ml: 100, preco: 229.90,
      cena: "assets/cena/agrume-solaire", loop: "",
      pc: { cena: "assets/cena/pc-agrume-solaire.webp", loop: "" },
      tema: { fundo: "#e8d68f", fundo2: "#d3b95f", tinta: "#23200d", destaque: "#8a6c0c", escuro: false },
      notas: { saida: "Limão siciliano, bergamota", coracao: "Neroli, folha de limoeiro", fundo: "Almíscar, madeira clara" },
      texto: "Sol do Mediterrâneo em frasco. Cítrico vibrante e alegre, perfeito para dias quentes."
    },
    {
      id: "mediterranee", nome: "Méditerranée", familia: "Fresca", publico: "Unissex",
      tipo: "Eau de Parfum", ml: 100, preco: 239.90,
      cena: "assets/cena/mediterranee", loop: "",
      pc: { cena: "assets/cena/pc-mediterranee.webp", loop: "" },
      tema: { fundo: "#cfe3dc", fundo2: "#a7cfc5", tinta: "#10302b", destaque: "#187e70", escuro: false },
      notas: { saida: "Toranja, notas marinhas", coracao: "Alecrim, folha de oliveira", fundo: "Âmbar cinza, cedro" },
      texto: "Fresco como um mergulho em água cristalina. Limpo, salgado e cheio de luz."
    },
    {
      id: "cedre-sauvage", nome: "Cèdre Sauvage", familia: "Amadeirada", publico: "Masculino",
      tipo: "Eau de Parfum", ml: 100, preco: 289.90,
      cena: "assets/cena/cedre-sauvage", loop: "",
      pc: { cena: "assets/cena/pc-cedre-sauvage.webp", loop: "" },
      tema: { fundo: "#33271a", fundo2: "#1f170e", tinta: "#efe6d2", destaque: "#a8bf72", escuro: true },
      notas: { saida: "Cipreste, pimenta preta", coracao: "Cedro do Atlas, zimbro", fundo: "Vetiver, musgo de carvalho" },
      texto: "Floresta depois da chuva. Cedro verde e selvagem, intenso e natural."
    },
    {
      id: "santal-mystique", nome: "Santal Mystique", familia: "Amadeirada", publico: "Unissex",
      tipo: "Eau de Parfum", ml: 100, preco: 299.90,
      cena: "assets/cena/santal-mystique", loop: "",
      pc: { cena: "assets/cena/pc-santal-mystique.webp", loop: "" },
      tema: { fundo: "#6a4026", fundo2: "#4a2b17", tinta: "#fbefe2", destaque: "#e8c08a", escuro: true },
      notas: { saida: "Cardamomo, figo", coracao: "Sândalo, íris", fundo: "Couro macio, âmbar" },
      texto: "Sândalo cremoso e misterioso, quente e envolvente. Marca presença sem pesar."
    },
    {
      id: "oud-royal", nome: "Oud Royal", familia: "Oriental", publico: "Masculino",
      tipo: "Eau de Parfum", ml: 100, preco: 339.90,
      cena: "assets/cena/oud-royal", loop: "",
      pc: { cena: "assets/cena/pc-oud-royal.webp", loop: "" },
      tema: { fundo: "#2c170b", fundo2: "#190c05", tinta: "#f6e6cc", destaque: "#d9a04a", escuro: true },
      notas: { saida: "Açafrão, rosa", coracao: "Oud, incenso", fundo: "Âmbar, couro, patchouli" },
      texto: "A nobreza do oud em sua forma mais rica. Fumê, quente e inesquecível."
    },
    {
      id: "orchidee-noire", nome: "Orchidée Noire", familia: "Oriental", publico: "Feminino",
      tipo: "Eau de Parfum", ml: 100, preco: 309.90,
      cena: "assets/cena/orchidee-noire", loop: "",
      pc: { cena: "assets/cena/pc-orchidee-noire.webp", loop: "" },
      tema: { fundo: "#3a1430", fundo2: "#220a1c", tinta: "#f7e6f0", destaque: "#dc9ccb", escuro: true },
      notas: { saida: "Ameixa, trufa negra", coracao: "Orquídea negra, especiarias", fundo: "Patchouli, baunilha, incenso" },
      texto: "Sedutor e noturno. Orquídea escura com fruta madura e um fundo aveludado."
    },
    {
      id: "minuit-absolu", nome: "Minuit Absolu", familia: "Ambarada", publico: "Masculino",
      tipo: "Eau de Parfum", ml: 100, preco: 319.90,
      cena: "assets/cena/minuit-absolu", loop: "",
      pc: { cena: "assets/cena/pc-minuit-absolu.webp", loop: "" },
      tema: { fundo: "#17120d", fundo2: "#0a0806", tinta: "#f1e5cf", destaque: "#d2a75c", escuro: true },
      notas: { saida: "Bergamota negra, pimenta", coracao: "Lavanda, âmbar", fundo: "Fava tonka, madeira de ágar" },
      texto: "A elegância da meia-noite. Ambarado profundo, misterioso e marcante."
    }
  ],
  // Vídeos de transição do Flow (1º quadro = de, último quadro = para).
  // "volta" é o mesmo vídeo invertido (gerado por nós), tocado quando o cliente volta.
  // idaPc / voltaPc: as mesmas em 16:9 para o computador.
  transicoes: [
    { de: "lumiere-blanche", para: "rose-velours", ida: "", volta: "", idaPc: "assets/video/pc-t1.mp4", voltaPc: "assets/video/pc-t1-volta.mp4" },
    { de: "rose-velours", para: "eclat-ambre", ida: "", volta: "", idaPc: "assets/video/pc-t2.mp4", voltaPc: "assets/video/pc-t2-volta.mp4" },
    { de: "eclat-ambre", para: "noir-intense", ida: "", volta: "", idaPc: "assets/video/pc-t3.mp4", voltaPc: "assets/video/pc-t3-volta.mp4" },
    // teste ElevenLabs (Kling 2.5): desliza para o lado
    { de: "iris-argente", para: "vanille-imperiale", ida: "", volta: "", idaPc: "assets/video/pc-iris-vanille.mp4", voltaPc: "assets/video/pc-iris-vanille-volta.mp4" },
    { de: "noir-intense", para: "lumiere-blanche", ida: "", volta: "", idaPc: "assets/video/pc-t4.mp4", voltaPc: "assets/video/pc-t4-volta.mp4" }
  ]
};
