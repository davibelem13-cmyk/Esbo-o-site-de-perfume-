# Center Móveis

Loja de móveis e eletrodomésticos. Site estático em `site/`.

- **Trocar dados**: `site/dados.js` (WhatsApp, produtos, preços, medidas, cores). Tudo é de exemplo; `exemplo: false` tira o aviso do rodapé. Ao virar cliente, tirar o `noindex` do `site/index.html`.
- **Abertura** (`site/assets/video`): montada por código com as fotos de `fonte/quadros` (`fonte/abertura.py`; letreiro em `fonte/letreiro.js`). Toca toda vez que o site abre e termina no nome aceso.
- **Experimente** (`site/assets/palco`): geladeira em 21 quadros (arrastar abre), fogão com uma camada de luz por boca (`b0` a `b5`, `b5` é o forno), TV em 5 tamanhos reais, sofá em 4 cores. Tudo feito no Blender: `fonte/palco.py` + `fonte/eletros.py` + `fonte/pecas.py` (`pip install bpy`).
- **Fotos da loja**: `fonte/fotos_eletros.py` (eletros); as dos móveis vêm de `../palmo-moveis/fonte/fotos.py`. `fonte/guarda.py` converte para o site.
- Ao trocar uma imagem mantendo o nome, o navegador pode guardar a antiga por até 1 dia.
