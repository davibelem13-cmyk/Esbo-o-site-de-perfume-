# Qbombom Sorvetes

Cardápio de mesa: o cliente lê o QR Code da mesa, pede pelo celular, o pedido aparece no painel do caixa com o número da mesa e o cliente paga e retira no caixa. Sem entrega e sem endereço.

- `site/`: o que vai ao ar (HTML, CSS e JS puros).
  - `config.js`: nome, frases, cores das categorias, `retirada: 'caixa'` ou `'mesa'`.
  - `vitrine.js` e `sorvete.js`: abertura animada e vitrine que desliza.
  - `app.js`: telas (Início, Copinho, Picolés, Shakes, Potes) pelo menu fixo, filtros, ficha do produto, sacola, pedido e acompanhamento.
  - O painel só abre em https://qbombom-caixa.vercel.app (regra em `vercel.json`); no endereço do cardápio, `/painel` volta para o início.
  - `painel/`: Pedidos, Caixa, Cardápio e Mesas (QR Codes e placas para imprimir).
- `banco/sorveteria.sql`: tabelas `sorv_*` no Supabase `sites-lojas`. Preço é sempre calculado no banco.
  - `logo.js` e `assets/logo/`: a logo em vetor, sem fundo (gerada por `fonte/logo.py` a partir das imagens em `fonte/logo/`). Cores: vermelho #fe0000 e amarelo #ffcc01.
  - Adicionais pagos em `sorv_adicionais` (nome, preço e em quais categorias aparecem); a loja muda no painel, aba Cardápio.
  - A apresentação passa de novo no mesmo celular só depois de 2 horas (`apresentacaoHoras` em `config.js`). `?abertura` no fim do link mostra de novo.
- `fonte/`: modelos e fotos dos produtos, feitos no Blender (`pip install bpy`). `cenas.py` e `fotos.py` geram, `shake.py` tem o milkshake, `pecas.py` as outras formas e os materiais, `ruido.py` a textura da massa, `desenhos.py` as fatias de fruta e o papel vermelho do pote com a logo branca e os Qs (igual ao pote real da loja, foto do Instagram @qbombombsf); `guarda.py` converte para WebP (pastas `vitrine-6`, `monte-5` e `fotos-6`).

Exemplos a trocar: preços, sabores, descrições, 12 mesas e o login provisório do painel.
Tirar o `noindex` do `index.html` quando virar cliente. Ao trocar imagem em `/assets`, mudar o nome do arquivo.
