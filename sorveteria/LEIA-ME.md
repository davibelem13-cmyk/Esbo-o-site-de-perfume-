# Qbombom Sorvetes

Cardápio de mesa: o cliente lê o QR Code da mesa, pede pelo celular, o pedido aparece no painel do caixa com o número da mesa e o cliente paga e retira no caixa. Também aceita pedido para entrega em https://qbombom.vercel.app/entrega (nome, telefone, endereço e forma de pagamento; o cliente paga ao receber).

- `site/`: o que vai ao ar (HTML, CSS e JS puros).
  - `config.js`: nome, frases, cores das categorias, `retirada: 'caixa'` ou `'mesa'`.
  - `vitrine.js` e `sorvete.js`: abertura animada e vitrine que desliza.
  - `app.js`: telas (Início, Copinho, Picolés, Shakes, Potes) pelo menu fixo, filtros, ficha do produto, sacola, pedido e acompanhamento.
  - O painel só abre em https://qbombom-caixa.vercel.app (regra em `vercel.json`); no endereço do cardápio, `/painel` volta para o início.
  - `painel/`: Pedidos, Caixa, Cardápio, Mesas (QR Codes e placas para imprimir) e Entrega (ligar/desligar, taxa e link).
  - Entrega: tabela `sorv_loja` (entrega, taxa; taxa vazia = a combinar). A taxa é somada no banco. Migração em `banco/entrega.sql`.
- `banco/sorveteria.sql`: tabelas `sorv_*` no Supabase `sites-lojas`. Preço é sempre calculado no banco.
  - `logo.js` e `assets/logo/`: a logo em vetor, sem fundo (gerada por `fonte/logo.py` a partir das imagens em `fonte/logo/`). Cores: vermelho #fe0000 e amarelo #ffcc01.
  - Adicionais pagos em `sorv_adicionais` (nome, preço e em quais categorias aparecem); a loja muda no painel, aba Cardápio.
  - A apresentação passa de novo no mesmo celular só depois de 2 horas (`apresentacaoHoras` em `config.js`). `?abertura` no fim do link mostra de novo.
- `fonte/`: modelos e fotos dos produtos, feitos no Blender (`pip install bpy`). `cenas.py` e `fotos.py` geram, `shake.py` tem o milkshake, `pecas.py` as outras formas e os materiais, `ruido.py` a textura da massa, `desenhos.py` as fatias de fruta e o papel vermelho do pote com a logo branca e os Qs (igual ao pote real da loja, foto do Instagram @qbombombsf); `guarda.py` converte para WebP (pastas `vitrine-6`, `monte-5` e `fotos-6`).

Exemplos a trocar: preços, sabores, descrições, 12 mesas e o login provisório do painel.
Tirar o `noindex` do `index.html` quando virar cliente. Ao trocar imagem em `/assets`, mudar o nome do arquivo.

## Produtos reais (29/12/2026)
- Picolés e potes: nomes, preços e fotos do cardápio online da unidade Araripe. Milkshakes: cardápio de Ouricuri, com imagem em 3D nossa. A loja de Belém do São Francisco ainda não confirmou.
- `banco/produtos-reais.sql` faz a troca no banco; os de exemplo ficam como esgotados. `fonte/reais.py` recorta as embalagens (`site/assets/reais-1`).
- Voltar a montar o pote por sabor: em `config.js`, pôr `montar: 'pote'` e ligar de novo os três potes no painel.

## Avisos e impressão no computador
- `site/painel/avisos.js`: notificação do Windows a cada pedido e a janela pequena por cima dos outros programas (Document Picture-in-Picture, só Chrome e Edge; precisa de um clique para abrir cada vez que o painel é aberto).
- `site/painel/relogio.js`: relógio em Worker, para o painel continuar buscando pedidos minimizado.
- `site/painel/cupom.js`: no computador, a impressão automática usa a impressora padrão. Sem a tela de impressão só com o atalho do Chrome (`--kiosk-printing`), explicado no próprio painel. Papel de 58 ou 80 mm.
- As escolhas ficam no navegador (`sorv_avisos`, `sorv_imprime`, `sorv_papel`).
