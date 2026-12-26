# Pinta o fundo das fotos com as cores da logo, usando o recorte de mascaras.py. O produto não muda.
# python cores_da_logo.py fotos-prontas mascaras saida claro|escuro
import sys, glob, os, numpy as np
from PIL import Image
F, M, O, modo = sys.argv[1:5]; os.makedirs(O, exist_ok=True)
X = np.array([0, .10, .20, .33, .55, .8, 1]); ESC = np.array([(6, 1, 2), (27, 3, 6), (52, 5, 10), (92, 9, 18), (150, 52, 52), (214, 150, 140), (255, 226, 214)])
achou = {}
for f in sorted(glob.glob(M + '/*.png')): achou.setdefault(os.path.basename(f)[:-4].split('-')[0], f)
for g in sorted(glob.glob(F + '/*.png')):  # as cores de um mesmo móvel têm o mesmo recorte
    n = os.path.basename(g)[:-4]; f = f'{M}/{n}.png'; f = f if os.path.exists(f) else achou.get(n.split('-')[0])
    if not f or n.startswith('s-') and not os.path.exists(f'{M}/{n}.png') and modo == 'claro': continue
    if n in ('f1', 'f2', 'f3', 'f4', 'f5', 'f6'): continue
    im = np.asarray(Image.open(g).convert('RGB')).astype(np.float32); h, w = im.shape[:2]
    a = np.asarray(Image.open(f).getchannel('A').resize((w, h), 1)).astype(np.float32)[..., None] / 255; L = im @ np.float32([.299, .587, .114])
    if n[0] in 'gflm' or n.startswith('ar'):  # inox e branco sem o azulado do estúdio antigo
        mx, mn = im.max(2, keepdims=True), im.min(2, keepdims=True); k = np.clip(1.6 - (mx - mn) / np.maximum(mx, 1) * 4, 0, 1) * .85; im = im * (1 - k) + L[..., None] * np.float32([1.01, 1, .985]) * k
    if modo == 'escuro': fundo = np.stack([np.interp(L / 255, X, ESC[:, k]) for k in range(3)], 2)
    else: fundo = np.float32([246, 236, 231]) * (L / 206)[..., None] ** np.float32([.92, 1, 1.03])
    r = Image.fromarray(np.clip(im * a + fundo * (1 - a), 0, 255).astype('uint8'))
    if modo == 'escuro': r.save(f'{O}/{n}.webp', quality=84)
    else: r.resize((900, 900), 1).save(f'{O}/{n}.webp', quality=82); r.resize((160, 160), 1).save(f'{O}/{n}-m.webp', quality=80)
