# Casa Acesa (eletricista)

Site estático em `site/`. Nome, WhatsApp, cômodos, problemas e aparelhos: `site/config.js` (nome e área atendida também em `site/index.html`).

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
- `fonte/passeio.py` junta tudo em `site/assets/video/casa-pc` e `casa-cel` (mp4 e webm, 60 quadros por segundo): a ida, da sala até a laje, e depois a volta. 2,4 s por passagem; os mesmos tempos estão em `site/app.js` (PARA e CAMINHA).
- Descer a página só escolhe o cômodo; o vídeo toca a passagem até lá em velocidade normal (mais rápido se a pessoa pular vários). Não voltar a prender cada quadro à rolagem: travava no celular.
- Com vídeo bloqueado, internet lenta, economia de dados ou movimento reduzido, troca direto para a foto do cômodo.
- Ao refazer o vídeo, usar outro nome de arquivo (cache de 1 dia).

- Luz de cada cômodo: o interruptor do passeio (`#luz`) e a tecla do cômodo atual apagam e acendem. As fotos escuras `apagada-*.webp` saem de `fonte/apagada.py`; rode de novo se trocar uma foto.
