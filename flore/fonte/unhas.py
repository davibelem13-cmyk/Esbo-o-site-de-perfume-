# Separa o esmalte da foto das mãos: máscara (onde pintar) + luz (sombra e brilho por cima da cor).
# Uso, dentro de fonte/: python3 unhas.py   (gera ../site/assets/maos-1/{foto,mascara,luz}.webp)
import os
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
D = '../site/assets/maos-1/'; os.makedirs(D, exist_ok=True)
im = Image.open('servicos.png').convert('RGB').crop((1101, 226, 2008, 948)).resize((1360, 1083), Image.LANCZOS)
im = ImageEnhance.Color(im).enhance(1.06)
a = np.asarray(im).astype(np.int16); r, g, b = a[..., 0], a[..., 1], a[..., 2]
cor = ((r - g > 55) & (g < 95) & (b - g > 8)).astype(np.uint8) * 255
m = Image.fromarray(cor).filter(ImageFilter.MedianFilter(7))
for _ in range(3): m = m.filter(ImageFilter.MaxFilter(9))   # fecha os brilhos dentro da unha
for _ in range(3): m = m.filter(ImageFilter.MinFilter(9))
m = m.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.3))
fora = np.asarray(m).copy(); fora[690:790, :100] = 0        # sombra entre dedos que tem a mesma cor do esmalte
m = Image.fromarray(fora); M = fora
dentro = m
dentro = dentro.filter(ImageFilter.MinFilter(9))
D1 = np.asarray(dentro.filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32) / 255   # miolo da unha: o brilho só vale aqui
L = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)
Ls = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
ref = np.percentile(L[D1 > .9], 62)
borda = (1 - D1) * .16                                   # a borda escurece de leve e dá volume
sombra = np.maximum(np.clip((ref - Ls) / ref, 0, 1) * .42, borda)
brilho = np.clip((L - ref * 1.15) / (215 - ref * 1.15), 0, 1) ** .9 * D1
luz = np.zeros((*L.shape, 4), np.uint8)
luz[..., :3] = np.where((brilho > sombra)[..., None], 255, 30)
luz[..., 3] = np.clip(np.maximum(sombra, brilho) * M, 0, 255)
mask = np.zeros((*L.shape, 4), np.uint8); mask[..., 3] = M
im.save(D + 'foto.webp', quality=86, method=6)
Image.fromarray(mask).save(D + 'mascara.webp', quality=90, method=6)
Image.fromarray(luz).save(D + 'luz.webp', quality=88, method=6)
print('ref', ref, 'área pintada', round((M > 128).mean() * 100, 2), '%')
