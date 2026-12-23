# Fotos da campanha (campanha.png e servicos-2.png). Rodar dentro de fonte/.
import os
import numpy as np
from PIL import Image
S = '../site/assets/'; os.makedirs(S + 'campanha', exist_ok=True)
def pitaya(im):
    """Leva o fundo rosa do estúdio para a cor da marca (#d31257) sem mexer em pele e cabelo."""
    a = np.asarray(im).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    w = np.clip((.34 - g / np.maximum(r, 1)) / .14, 0, 1) * np.clip((r - 70) / 110, 0, 1)
    alvo = np.stack([r * 211 / 250, g * 18 / 38, b * 87 / 90], -1)
    return Image.fromarray((a + (alvo - a) * w[..., None]).clip(0, 255).astype(np.uint8))
c = pitaya(Image.open('campanha.png').convert('RGB'))
c.resize((2000, 1500), Image.LANCZOS).save(S + 'campanha/pc.webp', quality=84, method=6)
c.crop((1010, 0, 3072, 2304)).resize((1074, 1200), Image.LANCZOS).save(S + 'campanha/cel.webp', quality=82, method=6)
s = Image.open('servicos-2.png').convert('RGB')
def corta(x, y, l, a, tam, nome): s.crop((x, y, x + l, y + a)).resize(tam, Image.LANCZOS).save(S + nome, quality=82, method=6)
corta(0, 60, 1000, 1000, (800, 800), 'servicos/cabelo-2.webp')
corta(2060, 60, 1000, 1000, (800, 800), 'servicos/olhar-2.webp')
corta(0, 1190, 1000, 1000, (800, 800), 'servicos/maquiagem-2.webp')
corta(1042, 1192, 978, 1112, (978, 1112), 'servicos/noiva-2.webp')
corta(2064, 1192, 1008, 1112, (1008, 1112), 'campanha/cachos.webp')
u = Image.open('servicos.png').convert('RGB'); u.crop((1090, 190, 1990, 1090)).resize((800, 800), Image.LANCZOS).save(S + 'servicos/unhas-2.webp', quality=82, method=6)
