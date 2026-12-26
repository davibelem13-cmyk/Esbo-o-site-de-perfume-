# Óticas Campo Visual (Belém-PE)
- `site/`: o que vai ao ar. Dados da loja (WhatsApp, horário, endereço) em `site/config.js`.
- `fonte/`: código. `modelos.js` tem as formas e cores das armações, `oculos3d.js` monta os óculos em 3D, `app.js` é a página, `visor.js` o giro em 3D.
- Fotos e vídeo gerados por IA (originais em `/mnt/project-files/otica-campo-visual/fotos-ia`). `desfoque.py` faz a rua borrada por grau, `cenas-lentes.py` faz os lados "lente comum", `abertura.py` prepara o vídeo da entrada pelo olho (Kling 3 Pro, `abertura-kling.mp4`): ritmo que acelera ao cruzar a pupila e termina na rua nítida; daí os óculos recuam até o lugar (`entra()` em `app.js`) e a rua em volta perde o foco.
- A abertura toca toda vez que o site é aberto ou recarregado; só não toca em link direto para outra parte (`#provador` etc.). Com animações reduzidas no aparelho, a logo aparece parada e o site entra sem o mergulho. Para pular em testes: `sessionStorage.semAbertura = 1`.
- Montar: `npm i three polygon-clipping esbuild` nesta pasta e `sh fonte/monta.sh`.
- Mudou forma ou cor de armação: `chapa.js` faz a frente abaulada. Para refazer as fotos: empacotar `exporta.js` com esbuild, rodar `exporta.cjs` (gera o JSON da geometria) e `estudio.py` (Blender, `pip install bpy`), que fotografa com luz de estúdio; depois `python3 fonte/guarda.py pasta_png site/assets/armacao`. `
- 3D (`oculos3d.js`, `visor.js`): lentes curvas com reflexo próprio (`vidro`), estúdio que leva a cor do fundo da seção (`estudio`), dobradiças com hastes que abrem ao trocar de modelo e sombra de contato real no chão (`chao`).

## Mudanças de 24/12 à noite
- O site abre direto nas armações. A rua com o caça ao gato vem depois delas (`#jogo`).
- Abertura (desde 25/12): o olho da logo abre, a logo se completa e a câmera entra pela pupila, onde o site já está. Tudo em código (`comecaIntro` em `fonte/app.js`), sem vídeo. A logo foi redesenhada em vetor a partir do print por `python3 fonte/logo.py <pasta com @fontsource>` (precisa de fonttools e brotli); trocar pela original quando a loja mandar.
- As aberturas em vídeo (olho realista) ficaram no histórico: commit 977c561. `fonte/abertura.py` só serve para elas.
- `site/app.js` não pode conter o 3D (senão o início pesa 15 vezes mais); `monta.sh` recusa se passar de 150 KB.
- Formas das 8 armações: `fonte/modelos.js`. Perfil do acetato: `fonte/chapa.js`. Mudou a forma, refaça as fotos (`exporta.js`, `estudio.py`, `guarda.py`).

## 25/12: armações reais, por marca
- O site mostra modelos reais de Ana Hickmann, Linea Roma e Jean Marcell. Dados em `fonte/marcas-dados.js` (gerado), fotos em `site/assets/marcas-v1` (frente, `mini/` e `lado/`). O código da foto é o modelo e a cor da marca.
- Fontes das fotos: anahickmanneyewear.com.br e oticasdiniz.com.br (Ana Hickmann), oculosshop.com.br (Jean Marcell), oticaannasantana.com.br (Linea Roma). As fotos são das marcas e lojas: antes de lançar, a ótica deve confirmar os modelos que vende e usar fotos do fornecedor ou próprias.
- Recorte: `fonte/marcas/` (`seg.py` acha lentes com SAM em ONNX, `corte.py` guarda as bordas marcadas à mão, `corta.py` recorta na escala de 156 mm, `lado.py` prepara a foto de lado, `exporta.py` grava tudo). Originais em `/mnt/project-files/otica-campo-visual/fotos-marcas`. A largura das Ana Hickmann é aproximada.
- O giro em 3D das armações genéricas saiu do ar; `visor.js`, `oculos3d.js`, `chapa.js`, `modelos.js`, `estudio.py` ficaram só como referência (última versão no ar: commit ac7014a).

## 25/12 (madrugada): 3D das armações reais
- `fonte/marcas/tresd.py` lê os recortes e gera `site/assets/marcas-3d-v1/{cor}.json` (contorno em mm) e `.webp` (foto da frente e haste desentortada da foto de lado). As hastes estão marcadas à mão em `H`.
- No site: `forma.js` (worker, `fonte/forma.js` e `fonte/placa.js`) dá volume ao contorno; `visor3d.js` (`fonte/visor3d.js` e `fonte/real3d.js`, three) mostra e gira. O código e o molde da primeira armação são baixados durante a abertura (`molde` e `modulepreload` em `fonte/app.js`); montar e desenhar só depois dela, para não travar. As outras armações da marca ficam prontas em seguida, aos poucos. Sem WebGL, ficam as fotos de frente e de lado.
- O que não aparece nas fotos (parte de dentro, espessura, curva atrás da orelha) é aproximado.
- Armação nova: recortar, marcar a haste em `H`, rodar `tresd.py`, `exporta.py` e `monta.sh`. Trocar foto = trocar o nome da pasta (cache de 1 dia).

## 25/12 (tarde): 3D refeito
- A foto não é mais colada na peça. `fonte/marcas/tresd2.py` limpa o contorno (`fonte/marcas/3d-v1` -> `site/assets/marcas-3d-v2`) e `fonte/pecas3d.js` descreve cada armação: cores, metal, ponte, plaquetas, cristais, anéis e nome na haste. `fonte/real3d.js` faz as peças e os materiais. Para acertar uma cor ou medida, mexer só em `pecas3d.js`.
- Aproximado: grossura, parte de dentro e curva da orelha. A ponteira da AH 10028 é tartaruga na peça real; aqui ficou marrom escura, porque o David não quer essa estampa.
