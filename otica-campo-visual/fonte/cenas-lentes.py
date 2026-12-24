# Versões "sem a lente" das fotos: python3 cenas-lentes.py pasta_fotos pasta_saida
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1:3]; W, H = 1600, 900
abre = lambda n: np.asarray(Image.open(f'{src}/{n}.png').convert('RGB').resize((W, H), 3), np.float32) / 255
def disco(im, r):
    P = 40; g = np.pad(im ** 2.2, ((P, P), (P, P), (0, 0)), 'edge'); h, w = g.shape[:2]
    yy, xx = np.mgrid[:h, :w]; d = np.hypot(np.minimum(yy, h - yy), np.minimum(xx, w - xx)); k = np.clip(r + .5 - d, 0, 1); K = np.fft.rfft2(k / k.sum())
    return np.clip(np.stack([np.fft.irfft2(np.fft.rfft2(g[..., c]) * K, s=(h, w)) for c in range(3)], 2)[P:-P, P:-P], 0, 1) ** (1 / 2.2)
def masc(pol, f):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pol, fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(f)), np.float32)[..., None] / 255
salva = lambda n, a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{out}/{n}.webp', quality=80, method=6)
# multifocal: quem usa só o grau de longe perde o computador um pouco e o livro bastante
m = abre('mesa'); a = m
perto = masc([(0, 480), (612, 480), (622, 355), (966, 355), (972, 480), (1600, 480), (1600, 900), (0, 900)], 3); a = a * (1 - perto) + disco(m, 6) * perto
livro = masc([(0, 700), (1600, 700), (1600, 900), (0, 900)], 26); salva('mesa-sem', a * (1 - livro) + disco(m, 15) * livro)
# polarizada: brilho do sol na água
r = abre('rio'); rng = np.random.default_rng(3); yy, xx = np.mgrid[:H, :W]
prof = np.clip((yy - 395) / 430, 0, 1); agua = np.clip((yy - 396) / 6, 0, 1) * np.clip((835 - yy) / 90, 0, 1)
faixa = np.exp(-((xx - 860) / (300 + 420 * prof)) ** 2)
def ruido(sx, sy):
    n = Image.fromarray((rng.random((H // sy + 2, W // sx + 2)) * 255).astype('uint8')).resize((W, H), 3); return np.asarray(n, np.float32) / 255
n = np.where(prof < .25, ruido(6, 1), np.where(prof < .55, ruido(10, 2), ruido(18, 3)))
g = np.clip((n - (.86 - .42 * faixa)) * 5, 0, 1) * agua
g = np.asarray(Image.fromarray((g * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1)), np.float32) / 255; halo = np.asarray(Image.fromarray((g * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(16)), np.float32) / 255
veu = (.30 * agua + .34 * agua * faixa + .07)[..., None]; b = r * (1 - veu) + np.array([.93, .97, 1.]) * veu
salva('rio-sem', b + (1 - b) * np.clip(g + .6 * halo, 0, 1)[..., None])
