# Óticas Campo Visual (Belém-PE)
- `site/`: o que vai ao ar. Dados da loja (WhatsApp, horário, endereço) em `site/config.js`.
- `fonte/`: código. `modelos.js` tem as formas e cores das armações, `oculos3d.js` monta os óculos em 3D, `app.js` é a página, `visor.js` o giro em 3D.
- Fotos e vídeo gerados por IA (originais em `/mnt/project-files/otica-campo-visual/fotos-ia`). `desfoque.py` faz a rua borrada por grau, `cenas-lentes.py` faz os lados "lente comum", `abertura.py` monta a entrada pelo olho (só com as fotos; o último quadro é igual ao fundo do site).
- A abertura toca uma vez por visita; `?abertura` no endereço mostra de novo.
- Montar: `npm i three polygon-clipping esbuild` nesta pasta e `sh fonte/monta.sh`.
- Mudou forma ou cor de armação: empacotar `fonte/foto.js` com esbuild e rodar `fonte/fotografa.cjs` para refazer `site/assets/armacoes`.
