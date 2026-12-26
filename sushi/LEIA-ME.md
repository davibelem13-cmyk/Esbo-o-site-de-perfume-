# Volta e Meia (sushi)

Primeiro esboço, com nome, pratos e preços de exemplo. A abertura é a esteira de um restaurante japonês: os pratos giram, a pessoa toca e o prato vai para a bandeja. A cor do prato é o preço. O pedido sai pronto no WhatsApp.

- `site/`: o que vai ao ar (HTML, CSS e JS puros, sem banco e sem painel).
  - `config.js`: nome, WhatsApp, preços por cor de prato, itens, combinados e bebidas.
  - `app.js`: esteira (canvas + botões), filtros, bandeja e mensagem do pedido.
- `fonte/`: sushis modelados no Blender por código (`pip install bpy pillow`), sem créditos.
  - `pecas.py` tem as formas e os materiais, `cenas.py` monta os pratos e as tábuas, `guarda.py` converte para WebP.
  - `python3 cenas.py PASTA 720` gera os pratos; os pratos no ar foram feitos com 600 e os combinados com 1040.

Ao trocar imagem em `/assets`, mudar o nome da pasta (`pratos-1`). Tirar o `noindex` e a nota do rodapé quando virar cliente.
