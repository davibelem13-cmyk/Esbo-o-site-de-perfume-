# Casa Acesa (eletricista)

Site estático em `site/`. Nome, cidade, WhatsApp, cômodos, problemas e aparelhos: `site/config.js` (nome e cidade também em `site/index.html`).

- `site/casa.js`: soma na placa de vídeo uma imagem por circuito de luz (`assets/img/luz-*.webp`). Sem WebGL aparece a foto `casa-acesa.webp`.
- `site/app.js`: quadro de disjuntores, problemas por cômodo, serviços, disjuntor, casa ou rua e mensagem do WhatsApp.
- Antes e depois: `fonte/casos.py` gera as cenas `caso-*`; textos no `index.html`; sinais de risco em `config.js`.
- `fonte/`: cena 3D em Python (`pip install bpy pillow numpy`, Python 3.13).
  - `python casa.py saida 1400 48 todos` gera as luzes; `python monta.py saida ../site/assets/img` converte; copiar `saida/areas.json` para `site/assets/`.
  - `python casa.py fotos 900 40 perto` e `python disjuntor.py fotos 1000 40`, depois `python fotos.py fotos ../site/assets/img`.
- Ao virar cliente real: tirar o `noindex` do `index.html`.
