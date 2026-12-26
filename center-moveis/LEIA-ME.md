# Center Móveis

Loja de móveis e eletrodomésticos. Site estático em `site/`.

- **Trocar dados**: `site/dados.js` (WhatsApp, produtos, preços, medidas, cores). Tudo é de exemplo; `exemplo: false` tira o aviso do rodapé. Ao virar cliente, tirar o `noindex` do `site/index.html`.
- **Abertura** (`site/assets/estudio`): 6 fotos do estúdio que se trocam e param no símbolo da logo, sem o nome. Depois de `PAUSA` ele sobe girando (`VOLTAS`) para o topo e a loja entra por baixo em `SUBIDA` ms (app.js); aí a abertura sai da página e não dá para voltar a ela (só recarregando). O nome sai de trás do símbolo no topo (`@keyframes nome`). A última foto é a `*-8`, sem logo (`fim_vazio.py`); `cel-*` em pé, `pc-*` deitadas. Ainda sem vídeo. A abertura antiga, em vídeo, está no commit 62b5a5e.
- **Barra do topo**: cápsula vinho solta por cima da página (`#topo`); no celular a busca é outra cápsula, branca, logo abaixo, e a barra de atalhos também flutua.
- **Textos**: tom de balcão, frase curta, "a gente" e "você"; sem prometer prazo, desconto ou parcela. Frases do carrossel em `G` (`app.js`), textos dos produtos em `dados.js`.
- **Organização**: topo com busca e departamentos, carrossel automático (`site/assets/carrossel`, recortes de `fonte/recorta.py` e `recorta2.py`; cores dos fundos em `app.js`), categorias (`TIPOS` em `app.js`), prateleira de eletros, Experimente, todos os produtos com filtro e ordem, como comprar, rodapé. No celular há uma barra de atalhos embaixo. Versão anterior: commit 0cb45ce.
- **Cores**: vinho #780812, vermelho #E31829, amarelo #FFCC10, da logo (`fonte/logo/*.svg`). O fundo das fotos foi repintado com `fonte/mascaras.py` (recorte) + `fonte/cores_da_logo.py`.
- **Experimente** (`site/assets/palco2`): geladeira em 21 quadros (arrastar abre), fogão com uma camada de luz por boca (`b0` a `b5`, `b5` é o forno), TV em 5 tamanhos reais, sofá em 4 cores. Tudo feito no Blender: `fonte/palco.py` + `fonte/eletros.py` + `fonte/pecas.py` (`pip install bpy`).
- **Fotos da loja**: `fonte/fotos_eletros.py` (eletros); as dos móveis vêm de `../palmo-moveis/fonte/fotos.py`. `fonte/guarda.py` converte para o site.
- Ao trocar uma imagem mantendo o nome, o navegador pode guardar a antiga por até 1 dia.
- **Produtos enviados pelo David (26/12)**: os 7 primeiros de `dados.js`. Fotos originais em `fonte/produtos-david`, fundo da loja feito por `fonte/produtos_david.py`. Faltam preço e medidas: basta pôr `preco`, `l`, `p`, `a` em cada um.
