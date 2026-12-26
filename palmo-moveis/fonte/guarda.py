# Converte o que o Blender gerou nas imagens do site. python guarda.py pasta_sala pasta_fotos pasta_assets
import sys, os, glob, numpy as np
from PIL import Image, ImageFilter
s, f, a = sys.argv[1:4]
clara = lambda i, h: i.point([round(255 * (v / 255) ** .72) for v in range(256)] * 3) if h == 'noite' else i  # a noite sobe um pouco para a cor do sofá aparecer
for m in ('cel', 'pc'):
    if os.path.exists(f'{s}/{m}-e0.png'): Image.open(f'{s}/{m}-e0.png').convert('RGB').save(f'{a}/sala/{m}-vazia.webp', quality=78, method=6)
    for h in ('dia', 'noite'):
        b = f'{s}/{m}-vinho-{h}.png'
        if not os.path.exists(b): continue
        base = clara(Image.open(b).convert('RGB'), h); base.save(f'{a}/sala/{m}-vinho-{h}.webp', quality=80, method=6)
        for c in ('noite', 'areia', 'oliva'):
            g = f'{s}/{m}-{c}-{h}.png'
            if not os.path.exists(g): continue
            i = Image.open(g).convert('RGBA'); al = i.getchannel('A').point(lambda v: 255 if v > 250 else 0); W, H = i.size; al = al.filter(ImageFilter.MinFilter(41)).filter(ImageFilter.GaussianBlur(14)); o = base.copy(); o.paste(clara(i.convert('RGB'), h), (0, 0), al); o.save(f'{a}/sala/{m}-{c}-{h}.webp', quality=80, method=6)
for g in glob.glob(f'{f}/*.png'):
    n = os.path.basename(g)[:-4]; i = Image.open(g).convert('RGB')
    if i.width < 700: continue
    i.save(f'{a}/fotos/{n}.webp', quality=80, method=6); i.resize((240, 240), Image.LANCZOS).save(f'{a}/fotos/{n}-m.webp', quality=78, method=6)
