# Desfoque de lente (disco, em luz linear): cada lâmpada vira um círculo, como na vista sem óculos.
# python3 desfoque.py rua.png pasta_saida
import sys, numpy as np
from PIL import Image
W, H = 1536, 864
im = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((W, H), 3), np.float32) / 255
lin = im ** 2.2
lum = lin.max(2, keepdims=True)
lin = lin * (1 + 9 * np.clip((lum - .72) / .28, 0, 1) ** 2)  # devolve força às luzes estouradas
P = 48
g = np.pad(lin, ((P, P), (P, P), (0, 0)), 'edge'); h, w = g.shape[:2]
F = [np.fft.rfft2(g[..., c]) for c in range(3)]
yy, xx = np.mgrid[:h, :w]; yy = np.minimum(yy, h - yy); xx = np.minimum(xx, w - xx); d = np.hypot(yy, xx)
for grau in (.5, 1, 1.5, 2, 3, 4, 5, 6):
    r = grau * 5.2; k = np.clip(r + .5 - d, 0, 1) * (.82 + .18 * np.clip(d / r, 0, 1) ** 4); K = np.fft.rfft2(k / k.sum())
    o = np.stack([np.fft.irfft2(f * K, s=(h, w)) for f in F], 2)[P:-P, P:-P]
    o = np.clip(o, 0, None); sobe = lambda v: np.where(v > .7, .7 + .3 * (1 - np.exp(-(v - .7) / .5)), v)
    m = o.max(2, keepdims=True) + 1e-6; o = (.8 * o * sobe(m) / m + .2 * sobe(o)) ** (1 / 2.2)  # segura a cor da lâmpada
    a = Image.fromarray((np.clip(o, 0, 1) * 255).astype('uint8')); a.save(f'{sys.argv[2]}/rua-{str(grau).replace(".", "")}.webp', quality=80)
    if grau == 3: a.resize((1920, 1080), 3).save('/tmp/b/fim.jpg', quality=95)
