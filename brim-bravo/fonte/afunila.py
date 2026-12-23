"""Deixa a calça mais ajustada: perna afina do joelho para a barra e o quadril fica arredondado. Lê fonte/pecas-antes/, grava em site/assets/pecas/."""
import os, sys, shutil, numpy as np
from PIL import Image
AQ = os.path.dirname(os.path.abspath(__file__)); P = f'{AQ}/../site/assets/pecas'; O = f'{AQ}/pecas-antes'; os.makedirs(O, exist_ok=True)
def suave(v): v = np.clip(v, 0, 1); return v*v*(3-2*v)
for arg in sys.argv[1:]:
    nome, forca = arg.split(':'); forca = float(forca)
    if not os.path.exists(f'{O}/{nome}.webp'): shutil.copy(f'{P}/{nome}.webp', O)
    a = np.asarray(Image.open(f'{O}/{nome}.webp').convert('RGBA')).astype(np.float32); H, W = a.shape[:2]; al = a[..., 3] > 128; a[..., :3] *= a[..., 3:]/255
    def trechos(y):
        d = np.flatnonzero(np.diff(np.r_[0, al[y].astype(int), 0])); return [(l, r) for l, r in zip(d[::2], d[1::2]) if r-l > W*.08]
    gancho = next(y for y in range(int(H*.2), H) if len(trechos(y)) >= 2); cinta = trechos(int(H*.03)); meio = (cinta[0][0]+cinta[-1][1])/2
    out = np.zeros_like(a); xs = np.arange(W)
    for y in range(H):
        t = trechos(min(y, int(H*.93))) or [(0, W)]; k = suave((y-gancho*.35)/(H*.8-gancho*.35)); partes = [(t[0][0], t[0][1]), (t[-1][0], t[-1][1])] if len(t) > 1 else [(t[0][0], t[0][1])]
        for l, r in partes:
            c = (l+r)/2; esc = 1-forca*k*(1 if len(partes) > 1 else .75); alvo = c+(meio-c)*forca*.55*k if len(partes) > 1 else c
            fx = (xs-alvo)/esc+c; dentro = (fx > l-4) & (fx < r+4) & (fx >= 0) & (fx < W-1)
            for ch in range(4): out[y, dentro, ch] = np.maximum(out[y, dentro, ch], np.interp(fx[dentro], xs, a[y, :, ch]))
    A = np.maximum(out[..., 3:], 1); out[..., :3] = out[..., :3]*255/A
    r = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA'); r = r.crop(r.getchannel('A').point(lambda v: 255*(v > 30)).getbbox()); r.save(f'{P}/{nome}.webp', quality=88, method=6); print(nome, r.size)
