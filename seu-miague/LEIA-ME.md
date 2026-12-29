# Seu Miague, restaurante e sushi bar

Site de uma página: abertura (o selo da logo vira a travessa), preparo em tela cheia com o filme tocando sozinho, cardápio, combos e pedido pelo WhatsApp.

- `site/config.js`: WhatsApp, pratos, preços, combos, etapas do preparo e pontos da travessa. É o único arquivo que a casa precisa trocar.
- `fonte/imagens.py`: gera as imagens do site a partir das fotos do esboço (`/mnt/project-files/seu-miague`), alinhando a esteira de bambu.
- Ao trocar uma imagem, mude o nome da pasta (`abertura-1` para `abertura-2`), porque o navegador guarda por 1 ano.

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
- As pastas letras, pratos-1, abertura-1 e produtos-1 ficam guardadas por 1 ano no aparelho: ao trocar uma imagem, mude o nome da pasta.

## Filme do preparo
- Feito no Blender por código: `fonte/filme/foto9.py` (usa `pecas.py`), câmera perto da comida. Uma tomada só: alga, arroz, recheio, esteira enrolando, corte e prato. As texturas em `fonte/filme/tex` são fotos geradas no ElevenLabs (424 créditos no total) e, em `tex/david`, as 9 fotos que o David mandou em 28/12. A foto do corte é a face das peças. `prep9.py` prepara as fotos e `faz9.py` monta o `foto9.py` a partir do `perto.py`, que é a versão de 27/12. `preparo3d.py` é a versão anterior, com a câmera longe.
- Bloom, contraste e vinheta entram depois do desenho, em `acaba.py`; `poe.py` aplica e grava os WebP.
- Shader ao vivo em `site/luz.js` (WebGL): mistura quadros vizinhos, raios de luz, uma luz que passeia sozinha pela comida e segue o mouse no computador. Tocar ou clicar não faz efeito (o David mandou tirar em 27/12). Sem WebGL, ou com "Diminuir os efeitos", o app.js desenha o quadro puro. Em aparelho lento, a luz só anda junto com a rolagem e a tela do shader diminui enquanto rola; quando para, volta à nitidez total.
- 160 quadros em WebP por formato: `site/assets/abertura-1/cel` (1080x2220) e `pc` (2240x1260). A rolagem escolhe o quadro; só os vizinhos ficam abertos na memória.
- Os quadros só baixam no primeiro toque ou rolagem. Baixar junto com a abertura derruba a nota do celular de 100 para 75.
- Etapas (quadro em que cada uma começa) em `config.js`, `preparo`. Altura da rolagem: `.preparo` em estilo.css.
- Desenhar de novo: `final10.sh` (3 amostras; quadro que já existe é pulado; cerca de 1 hora em 4 núcleos).
- Ao trocar os quadros, criar uma pasta nova (`video-7`), mudar o endereço em app.js e a lista do vercel.json.
- Em 28/12 o David pediu mais nitidez: quadros maiores, desfoque de lente bem menor (`2*.17` em `foto9.py`) e `nitidez=60` em `acaba.py`. A versão antes disso (`video-5`) está no commit c269e22.
- O filme de 27/12 (`video-4`, texturas do ElevenLabs) está no commit 3d2b789.
- O primeiro filme do Blender (`video-3`, câmera longe) está no commit b547481. O vídeo feito com IA e sem mãos (`video-2`), está no commit 7a67445. O primeiro, com mãos, no b4638ab.

## Filme toca sozinho no meio da página (29/12/2026, pedido do David)
- O filme fica na seção `#preparo`, logo depois da abertura. Começa sozinho quando metade da seção aparece, pausa se a pessoa sai, para no prato pronto e mostra "Ver de novo". Lógica em `app.js`; etapas em `config.js` (`preparo.cap`, em segundos).
- Só baixa no primeiro toque ou rolagem, para a abertura ficar leve. Com "Diminuir os efeitos", ou se o aparelho recusar, aparece o botão "Ver o vídeo".
- Vídeos em `site/assets/abertura-1`: `cel` e `pc`, mais `-leve` para internet fraca. Feitos por `fonte/filme/abre_video.py` (raios de luz já dentro do vídeo) e ffmpeg.
- Outras versões: ef4ae8e (a rolagem passa o filme, com shader) e 5efc29a (filme como abertura do site; o David não quis).
