# Óticas Campo Visual (Belém-PE)
- `site/`: o que vai ao ar. Dados da loja (WhatsApp, horário, endereço) em `site/config.js`.
- `fonte/`: código. `modelos.js` tem as formas e cores das armações, `oculos3d.js` monta os óculos em 3D, `app.js` é a página, `visor.js` o giro em 3D.
- Fotos e vídeo gerados por IA (originais em `/mnt/project-files/otica-campo-visual/fotos-ia`). `desfoque.py` faz a rua borrada por grau, `cenas-lentes.py` faz os lados "lente comum", `abertura.py` prepara o vídeo da entrada pelo olho (Kling 3 Pro, `abertura-kling.mp4`): ritmo que acelera ao cruzar a pupila e termina na rua nítida; daí os óculos recuam até o lugar (`entra()` em `app.js`) e a rua em volta perde o foco.
- A abertura toca uma vez por visita; `?abertura` no endereço mostra de novo.
- Montar: `npm i three polygon-clipping esbuild` nesta pasta e `sh fonte/monta.sh`.
- Mudou forma ou cor de armação: `chapa.js` faz a frente abaulada. Para refazer as fotos: empacotar `exporta.js` com esbuild, rodar `exporta.cjs` (gera o JSON da geometria) e `estudio.py` (Blender, `pip install bpy`), que fotografa com luz de estúdio; depois `python3 fonte/guarda.py pasta_png site/assets/armacao`. `
- 3D (`oculos3d.js`, `visor.js`): lentes curvas com reflexo próprio (`vidro`), estúdio que leva a cor do fundo da seção (`estudio`), dobradiças com hastes que abrem ao trocar de modelo e sombra de contato real no chão (`chao`).

## Mudanças de 24/12 à noite
- O site abre direto nas armações. A rua com o caça ao gato vem depois delas (`#jogo`).
- Abertura: o vídeo entra pela pupila e o próprio site aparece dentro dela. O recorte segue a tabela `PUPILA` de `fonte/app.js`, medida com `python3 fonte/pupila.py`.
- `assets/pupila-cel.mp4` e `pupila-pc.mp4` são os 97 primeiros quadros do que `fonte/abertura.py` gera (`entrada-*.mp4`).
- Formas das 8 armações: `fonte/modelos.js`. Perfil do acetato: `fonte/chapa.js`. Mudou a forma, refaça as fotos (`exporta.js`, `estudio.py`, `guarda.py`).

## 25/12: armações reais, por marca
- O site mostra modelos reais de Ana Hickmann, Linea Roma e Jean Marcell. Dados em `fonte/marcas-dados.js` (gerado), fotos em `site/assets/marcas-v1` (frente, `mini/` e `lado/`). O código da foto é o modelo e a cor da marca.
- Fontes das fotos: anahickmanneyewear.com.br e oticasdiniz.com.br (Ana Hickmann), oculosshop.com.br (Jean Marcell), oticaannasantana.com.br (Linea Roma). As fotos são das marcas e lojas: antes de lançar, a ótica deve confirmar os modelos que vende e usar fotos do fornecedor ou próprias.
- Recorte: `fonte/marcas/` (`seg.py` acha lentes com SAM em ONNX, `corte.py` guarda as bordas marcadas à mão, `corta.py` recorta na escala de 156 mm, `lado.py` prepara a foto de lado, `exporta.py` grava tudo). Originais em `/mnt/project-files/otica-campo-visual/fotos-marcas`. A largura das Ana Hickmann é aproximada.
- O giro em 3D das armações genéricas saiu do ar; `visor.js`, `oculos3d.js`, `chapa.js`, `modelos.js`, `estudio.py` ficaram só como referência (última versão no ar: commit ac7014a).
