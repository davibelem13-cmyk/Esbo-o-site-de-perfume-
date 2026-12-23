# Tira o fundo da foto da campanha (fundo liso) para as pétalas passarem por trás da modelo. Rodar dentro de fonte/ depois do recorta2.py.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
exec(open('recorta2.py').read().split("c = pitaya")[0])   # usa a mesma função pitaya()
S = '../site/assets/campanha/'
im = Image.open('campanha.png').convert('RGB'); L, A = im.size
a = np.asarray(im).astype(np.float32)
fundo = np.asarray(im.resize((96, 72), Image.BOX)).astype(np.float32)
d = np.sqrt((((a - np.array([250, 37, 90])) * np.array([1, 1.3, .9])) ** 2).sum(-1))
b = Image.fromarray(((d < 42) * 255).astype(np.uint8)).resize((L // 4, A // 4), Image.BOX).point(lambda v: 255 if v > 200 else 0)
for p in ((2, 2), (L // 4 - 3, 2), (2, A // 4 - 3)): ImageDraw.floodfill(b, p, 128)
f = b.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(3)).resize((L, A), Image.BILINEAR)
livre = np.clip(1 - (d - 24) / 60, 0, 1) * np.asarray(f).astype(np.float32) / 255   # quanto é fundo
r = pitaya(im).convert('RGBA'); r.putalpha(Image.fromarray(((1 - livre) * 255).astype(np.uint8)))
r.resize((2000, 1500), Image.LANCZOS).save(S + 'pc-2.webp', quality=84, alpha_quality=90, method=6)
r.crop((1010, 0, 3072, 2304)).resize((1074, 1200), Image.LANCZOS).save(S + 'cel-2.webp', quality=82, alpha_quality=90, method=6)
