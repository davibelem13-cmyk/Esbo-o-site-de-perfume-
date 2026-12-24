"""Corta as folhas geradas no ElevenLabs e grava os WebP do site.
Uso: python fotos_ia.py <pasta_das_folhas> <site/assets/img>
Folhas: casa.png, c1.png e c2.png (antes e depois), int.png (cômodos), quadro.png (sala)."""
import sys, numpy as np
from PIL import Image, ImageFilter
import os; BASE = os.path.dirname(os.path.abspath(__file__))+'/base'
A, B = sys.argv[1:3]
abre = lambda n: Image.open(f'{A}/{n}.png').convert('RGB')
def corta(im, cx, tam, nome, q=82):
    """corta a caixa (x0,y0,x1,y1 em fração) no formato pedido, centralizado"""
    W, H = im.size; x0, y0, x1, y1 = [round(v*s) for v, s in zip(cx, (W, H, W, H))]
    im = im.crop((x0, y0, x1, y1)); w, h = im.size; r = tam[0]/tam[1]
    if w/h > r: n = round(h*r); im = im.crop(((w-n)//2, 0, (w-n)//2+n, h))
    else: n = round(w/r); im = im.crop((0, (h-n)//2, w, (h-n)//2+n))
    im.resize(tam, Image.LANCZOS).save(f'{B}/{nome}.webp', quality=q, method=6)
c1, c2 = abre('c1'), abre('c2')
for f, a, b, m in ((c1, 'tomada', 'chuveiro', .4988), (c2, 'quadro', 'tv', .4955)):
    e = .003
    for n, y0, y1 in ((a, 0, m-e), (b, m+e, 1)):
        corta(f, (0, y0, .4985-e, y1), (1200, 900), f'foto-{n}-antes'); corta(f, (.4985+e, y0, 1, y1), (1200, 900), f'foto-{n}-depois')
i = abre('int')
corta(i, (0, 0, .496, .493), (1520, 855), 'foto-cozinha'); corta(i, (.505, 0, 1, .493), (1520, 855), 'foto-banheiro')
corta(i, (0, .512, .496, 1), (1520, 855), 'foto-quarto')
# a laje vem com um pedaço dos cômodos embaixo: fica só até o piso
corta(i, (.505, .512, 1, .845), (1520, 855), 'foto-laje')

# 1) alinha a foto com o 3D (a luz de cada circuito vem do 3D): acha o desvio em blocos e ajusta uma transformação afim
N = 1400
ref = Image.open(f'{BASE}/casa-3d.jpg').convert('L').resize((N, N), Image.LANCZOS)
foto = abre('casa').resize((N, N), Image.LANCZOS)
def bordas(x):
    x = np.asarray(x, np.float32); gy, gx = np.gradient(x); return np.hypot(gx, gy)
r, f = bordas(ref), bordas(foto.convert('L')); P, D, peso = [], [], []
S = 200; jan = np.hanning(S)[:, None]*np.hanning(S)[None]
for y in range(0, N-S+1, 100):
    for x in range(0, N-S+1, 100):
        a, b = r[y:y+S, x:x+S]*jan, f[y:y+S, x:x+S]*jan
        if a.std() < 2: continue
        c = np.fft.fft2(a)*np.conj(np.fft.fft2(b)); c = np.fft.ifft2(c/(np.abs(c)+1e-3)**.7).real
        k = np.unravel_index(c.argmax(), c.shape); dy, dx = [(v+S//2) % S - S//2 for v in k]
        if abs(dx) < 14 and abs(dy) < 14: P.append((x+S/2, y+S/2, 1)); D.append((dx, dy))
P, D = np.array(P), np.array(D, float); ok = np.ones(len(P), bool)
for _ in range(5):
    T = np.linalg.lstsq(P[ok], D[ok], rcond=None)[0]; e = np.hypot(*(P@T-D).T); ok = e < 2
print('blocos', len(P), 'usados', ok.sum(), 'desvio medio px', D[ok].mean(0).round(2))
# saída(p) = foto(p - desvio)
M = np.array([[1-T[0, 0], -T[1, 0], -T[2, 0]], [-T[0, 1], 1-T[1, 1], -T[2, 1]]])
Q = 1600; e = Q/N; W = abre('casa').resize((Q, Q), Image.LANCZOS)
W = W.transform((Q, Q), Image.AFFINE, (M[0, 0], M[0, 1], M[0, 2]*e, M[1, 0], M[1, 1], M[1, 2]*e), Image.BICUBIC, fillcolor=(247, 200, 38))
# 2) recorte: miolo vem do 3D, a beirada (fios, lâmpadas, plantas) vem da distância até o amarelo do fundo
m = Image.open(f'{BASE}/recorte-3d.webp').convert('L').resize((Q, Q), Image.LANCZOS)
miolo = np.asarray(m.filter(ImageFilter.MinFilter(9)), np.float32)/255; volta = np.asarray(m.filter(ImageFilter.MaxFilter(9)), np.float32)/255
p = np.asarray(W, np.float32); fundo = np.median(p[:60].reshape(-1, 3), 0)
d = np.clip((np.abs(p-fundo).max(2)-26)/70, 0, 1)
al = np.where(miolo > .5, 1, np.where(volta > .1, d, 0)).astype(np.float32)
cor = np.clip((p-(1-al[..., None])*fundo)/np.maximum(al, .15)[..., None], 0, 255)
cor = np.where(al[..., None] > .02, cor, 0).astype(np.uint8); A8 = (al*255).astype(np.uint8)
Image.fromarray(cor).save(f'{B}/casa-foto.webp', quality=86, method=6)
Image.fromarray(A8).save(f'{B}/recorte-foto.webp', quality=90, method=6)
Image.fromarray(np.dstack([cor, A8])).resize((1400, 1400), Image.LANCZOS).save(f'{B}/casa-inteira.webp', quality=84, method=6)

# 3) a tomada da cozinha saiu de padrão europeu: vira o padrão brasileiro (sextavada, três furos)
from PIL import ImageDraw
i = abre('int'); X, Y, K = 60, 360, 20; w, h = 220, 140
lisa = i.crop((X, Y, X+w, Y+h)).resize((w*K//4, h*K//4), Image.BICUBIC); z = 5; d = ImageDraw.Draw(lisa)
# coordenadas na lupa de 1100x700, com a leve subida da placa para a direita
d.polygon([(268, 272), (826, 240), (832, 484), (274, 512)], fill=(219, 200, 182))
for cx, cy in ((408, 388), (692, 372)):
    hexa = lambda r, ox=0, oy=0: [(cx+ox+x*r, cy+oy+y*r) for x, y in ((-1.12, -.42), (0, -.86), (1.12, -.47), (1.12, .4), (0, .86), (-1.12, .46))]
    d.polygon(hexa(106, 0, 3), fill=(158, 134, 114)); d.polygon(hexa(104, 0, -3), fill=(240, 226, 210)); d.polygon(hexa(99), fill=(205, 184, 165))
    for ox, oy in ((-48, -2), (0, 13), (48, -7)): d.ellipse((cx+ox-14, cy+oy-14, cx+ox+14, cy+oy+14), fill=(44, 34, 30))
lisa = lisa.filter(ImageFilter.GaussianBlur(3)).resize((w, h), Image.LANCZOS); i.paste(lisa.crop((20, 20, 190, 125)), (X+20, Y+20))
corta(i, (0, 0, .496, .493), (1520, 855), 'foto-cozinha')
corta(abre('quadro'), (0, 0, 1, 1), (1920, 1080), 'foto-sala')

# 4) "casa ou rua?": o poste e a fachada da mesma foto, em tamanho cheio, sobre céu de noite
Q = 3072; e = Q/N; W = abre('casa').transform((Q, Q), Image.AFFINE, (M[0, 0], M[0, 1], M[0, 2]*e, M[1, 0], M[1, 1], M[1, 2]*e), Image.BICUBIC, fillcolor=(247, 200, 38))
cx = (0, 330, 1300, 1370); W = W.crop(cx); m = m.resize((Q, Q), Image.LANCZOS).crop(cx)
miolo = np.asarray(m.filter(ImageFilter.MinFilter(17)), np.float32)/255; volta = np.asarray(m.filter(ImageFilter.MaxFilter(17)), np.float32)/255
p = np.asarray(W, np.float32); d = np.clip((np.abs(p-fundo).max(2)-26)/70, 0, 1)
al = np.where(miolo > .5, 1, np.where(volta > .1, d, 0))[..., None].astype(np.float32)
cor = np.clip((p-(1-al)*fundo)/np.maximum(al, .15), 0, 255)
h, w = al.shape[:2]; t = np.linspace(0, 1, h)[:, None, None]
ceu = (1-t)*np.array([9, 16, 44])+t*np.array([34, 52, 104])
yy, xx = np.mgrid[:h, :w]; lx, ly = 300, 520  # brilho em volta da luminária do poste
ceu = ceu+np.exp(-np.hypot(xx-lx, yy-ly)/230)[..., None]*np.array([120, 96, 58])
ceu = ceu+np.random.default_rng(1).normal(0, 2.2, (h, w, 1))
o = np.clip(cor*.86*al+ceu*(1-al), 0, 255).astype(np.uint8)
Image.fromarray(o).save(f'{B}/foto-rua.webp', quality=82, method=6); print(o.shape)
