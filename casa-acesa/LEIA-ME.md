# Casa Acesa (eletricista)

Site estático em `site/`. Nome, cidade, WhatsApp, cômodos, problemas e aparelhos: `site/config.js` (nome e cidade também em `site/index.html`).

- `site/casa.js`: soma na placa de vídeo uma imagem por circuito de luz (`assets/img/luz-*.webp`). Sem WebGL aparece a foto `casa-acesa.webp`.
- `site/app.js`: quadro de disjuntores, problemas por cômodo, serviços, disjuntor, casa ou rua e mensagem do WhatsApp.
- Antes e depois: `fonte/casos.py` gera as cenas `caso-*`; textos no `index.html`; sinais de risco em `config.js`.
- `fonte/`: cena 3D em Python (`pip install bpy pillow numpy`, Python 3.13).
  - `python casa.py saida 1400 48 todos` gera as luzes; `python monta.py saida ../site/assets/img` converte; copiar `saida/areas.json` para `site/assets/`.
  - `python casa.py fotos 900 40 perto` e `python disjuntor.py fotos 1000 40`, depois `python fotos.py fotos ../site/assets/img`.
- Ao virar cliente real: tirar o `noindex` do `index.html`.

## Fotos realistas e visita (23/12/2026)
- `fonte/fotos_ia.py <folhas> site/assets/img`: corta as folhas geradas no ElevenLabs (seedream-5-lite e 5.5, 969 créditos), alinha a foto da casa com o 3D (`fonte/base/`), faz o recorte e conserta a tomada da cozinha. As folhas originais estão em `/mnt/project-files/casa-acesa/folhas-ia/`.
- `site/casa.js` ilumina a foto: foto x (noite + circuitos ligados) / (noite + todos). As `luz-*.webp` ainda vêm do Blender.
- `#servicos` é a visita: a porta abre com a rolagem, cada cômodo começa escuro (o dedo ou o mouse é a lanterna) e acende. Som desligado por padrão.
- O disjuntor de "Por que o disjuntor cai?" continua em 3D.

## Abertura noite e dia (23/12/2026, 22h)
`body.noite` deixa a página de noite. Filme de ~4 s em `app.js` (seção "casa"): a sala pisca e acende, a câmera recua, os cômodos acendem e a geral liga o dia. Toca no máximo uma vez por hora (localStorage `abertura`), qualquer toque pula, e não roda com movimento reduzido. Desligar a geral volta para a noite.

## Passeio por dentro da casa (seção Serviços)
- 4 vídeos de 4 s do ElevenLabs (veo-3.1-lite, foto do cômodo atual como primeiro quadro e a do próximo como último; 606 créditos cada). Originais em /mnt/project-files/casa-acesa/videos/.
- `fonte/passeio.py` vira os vídeos em quadros: `site/assets/passeio2/pc` e `cel` (72 por trecho, `cel` já recortado em pé), com velocidade nivelada e quadros intermediários calculados (OpenCV). O início do vídeo 1 era uma fusão e foi trocado por uma panorâmica.
- `site/passeio.js` desenha os quadros conforme a rolagem; a linha do tempo (porta, paradas, caminhadas) fica em `site/app.js`. Sem quadros, com economia de dados ou movimento reduzido, ficam as fotos. Os números de FOCO existem nos dois arquivos: mudar juntos.
- Ao refazer quadros, usar outra pasta (cache de 1 dia).
