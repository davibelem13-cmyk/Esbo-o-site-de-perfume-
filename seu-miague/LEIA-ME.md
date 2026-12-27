# Seu Miague, restaurante e sushi bar

Site de uma página: abertura (o selo da logo vira a travessa), preparo em tela cheia que avança conforme a pessoa desce, cardápio, combos e pedido pelo WhatsApp.

- `site/config.js`: WhatsApp, pratos, preços, combos, etapas do preparo e pontos da travessa. É o único arquivo que a casa precisa trocar.
- `fonte/imagens.py`: gera as imagens do site a partir das fotos do esboço (`/mnt/project-files/seu-miague`), alinhando a esteira de bambu.
- Ao trocar uma imagem, mude o nome da pasta (`video-3` para `video-4`), porque o navegador guarda por 1 ano.

Provisório: WhatsApp, descrições e modo de preparo dos pratos, preços (vindos da página pública da casa no pede.ai) e `noindex`.
Letras: Potta One e Zen Kaku Gothic New (licença OFL).

## Produtos (zip do David, 26/12/2026)
- `site/produtos.js`: lista do cardápio. `tipo` diz o lado: `frito`, `nao` ou `bebida`. `op` são tamanhos (Executivo e Smart).
- Os 8 pratos em destaque e os combos ficam em `site/config.js`.
- Regra: vai para Fritos o que é frito, empanado ou leva algum ingrediente empanado.
- Fotos quadradas em `site/assets/produtos-1` (`-p` é a menor), feitas por `fonte/fotos_produtos.py`. Ao trocar uma foto, mude o nome da pasta (cache de 1 dia).
- `fonte/produtos.py` gerou a primeira lista; daqui em diante edite `produtos.js` direto, porque rodar de novo apaga os ajustes.
- 215 das 250 fotos do zip vieram da internet: trocar por fotos da casa antes de entregar.

## Efeitos e velocidade
- Os efeitos tocam sempre, mesmo com as animações do Windows desligadas (pedido do David). Quem quer menos movimento usa "Diminuir os efeitos do site", no rodapé.
- As pastas letras, pratos-1, video-3 e produtos-1 ficam guardadas por 1 ano no aparelho: ao trocar uma imagem, mude o nome da pasta.

## Filme do preparo
- Feito inteiro no Blender por código, sem créditos: `fonte/filme/preparo3d.py` (usa `pecas.py`). Uma tomada só: alga, arroz, recheio, esteira enrolando, corte e prato.
- 160 quadros em WebP por formato: `site/assets/video-3/cel` (720x1480) e `pc` (1360x765). A rolagem escolhe o quadro; só os vizinhos ficam abertos na memória.
- Os quadros só baixam no primeiro toque ou rolagem. Baixar junto com a abertura derruba a nota do celular de 100 para 75.
- Etapas (quadro em que cada uma começa) em `config.js`, `preparo`. Altura da rolagem: `.preparo` em estilo.css.
- Desenhar de novo: `python preparo3d.py cel f_cel 8 100 <quadros>` e `python preparo3d.py pc f_pc 8 85 <quadros>`, com os quadros de 0 a 238,5 de 1,5 em 1,5. Quadro que já existe é pulado. Leva mais de uma hora em 4 núcleos.
- Ao trocar os quadros, criar uma pasta nova (`video-4`), mudar o endereço em app.js e a lista do vercel.json.
- O vídeo anterior, feito com IA e sem mãos (`video-2`), está no commit 7a67445. O primeiro, com mãos, no b4638ab.

