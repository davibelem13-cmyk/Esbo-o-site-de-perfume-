# Seu Miague, restaurante e sushi bar

Site de uma página: abertura (o selo da logo vira a travessa), preparo que toca sozinho e que o cliente corta com o dedo, cardápio, combos e pedido pelo WhatsApp.

- `site/config.js`: WhatsApp, pratos, preços, combos, etapas do preparo e pontos da travessa. É o único arquivo que a casa precisa trocar.
- `site/app.js`: o preparo é uma sequência de 12 fotos (`assets/preparo-1`). `ENTRA` define como cada foto aparece e `FICA` por quanto tempo.
- `fonte/imagens.py`: gera as imagens do site a partir das fotos do esboço (`/mnt/project-files/seu-miague`), alinhando a esteira de bambu.
- Ao trocar uma imagem, mude o nome da pasta (`preparo-1` para `preparo-2`), porque o navegador guarda por 1 dia.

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
- As pastas letras, pratos-1, preparo-1 e produtos-1 ficam guardadas por 1 ano no aparelho: ao trocar uma imagem, mude o nome da pasta.
- As fotos do preparo só baixam depois que a abertura carregou, ou assim que a pessoa rola.

## Vídeo do preparo
- `site/assets/video-2/preparo.mp4` (720x900, 21 s, sem som, sem mãos, um ângulo por cena). Ao trocar o arquivo, criar uma pasta nova (`video-3`), mudar `PV` em app.js e a lista do vercel.json, porque o cache é de 1 ano.
- Os capítulos (segundo em que cada parte começa) ficam em `config.js`, `preparo`. O vídeo para em `corte` e espera o cliente cortar; sem corte, segue sozinho em 5 s.
- Fonte em `fonte/video-2`: alga.py, cai3.py e corte.py consertam as cenas (o que aparecia transparente passa a cair inteiro); monta2.py junta tudo. Trechos originais em /mnt/project-files/seu-miague/video-2/.
- O vídeo anterior, com mãos (`video-1`), está no commit b4638ab.
