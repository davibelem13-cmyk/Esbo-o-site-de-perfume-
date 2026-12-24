# Óticas Campo Visual (Belém-PE)
- `site/`: o que vai ao ar. Dados da loja (WhatsApp, horário, endereço) em `site/config.js`.
- `fonte/`: código. `cena.js` desenha a rua, `modelos.js` tem as formas e cores das armações, `oculos3d.js` monta os óculos em 3D, `app.js` é a página, `visor.js` o giro em 3D.
- Montar: `npm i three polygon-clipping esbuild` nesta pasta e `sh fonte/monta.sh`.
- Mudou forma ou cor de armação: empacotar `fonte/foto.js` com esbuild e rodar `fonte/fotografa.cjs` para refazer `site/assets/armacoes`.
