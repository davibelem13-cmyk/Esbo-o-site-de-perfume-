# Passa as fotos prontas para o site. python guarda.py pasta-palco pasta-fotos site/assets
import sys, glob, os, numpy as np
from PIL import Image
P, F, O = sys.argv[1:4]
for f in glob.glob(P + '/[gt]*.png') + glob.glob(P + '/s-*.png'): Image.open(f).convert('RGB').save(f'{O}/palco/{os.path.basename(f)[:-4]}.webp', quality=82)
if os.path.exists(P + '/f6.png'):
    b = Image.open(P + '/f0.png').convert('RGB'); b.save(O + '/palco/f0.webp', quality=86); b = np.asarray(b).astype(int)
    for i in range(6): d = np.asarray(Image.open(f'{P}/f{i + 1}.png').convert('RGB')).astype(int) - b; d = np.clip(d - 3, 0, 255); Image.fromarray(d.astype('uint8')).save(f'{O}/palco/b{i}.webp', quality=88)
for f in glob.glob(F + '/*.png'):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB'); im.resize((900, 900), 1).save(f'{O}/fotos/{n}.webp', quality=82); im.resize((160, 160), 1).save(f'{O}/fotos/{n}-m.webp', quality=80)
# luz do forno: brilho quente atrás do vidro, com as grades em sombra, encaixado na perspectiva do visor
import cv2
w, h = 480, 300; y, x = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1); g = np.exp(-((x - .5) / .52) ** 2 - ((y - .16) / .62) ** 2)
for k in (.42, .74): g *= 1 - .6 * np.exp(-((y - k) / .012) ** 2) - .3 * np.exp(-((y - k - .03) / .03) ** 2)
g *= np.clip(np.minimum(np.minimum(x, 1 - x) / .05, np.minimum(y, 1 - y) / .07), 0, 1); im = (np.stack([g * 236, g ** 1.35 * 140, g ** 2 * 52], 2)).clip(0, 255).astype('uint8')
q = np.float32([(289, 743), (753, 686), (735, 879), (302, 941)]); Mx = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), q)
Image.fromarray(cv2.warpPerspective(im, Mx, (960, 1160))).save(f'{O}/palco/b5.webp', quality=88)
