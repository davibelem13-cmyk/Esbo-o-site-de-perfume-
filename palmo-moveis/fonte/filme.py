# Junta as etapas da sala num filme curto em que cada móvel cai no lugar. python filme.py pasta modo saida.mp4
import sys, math, subprocess, numpy as np
from PIL import Image
p, m, out = sys.argv[1:4]; n = 8 if m == 'pc' else 7; abre = lambda f: np.asarray(Image.open(f))
E = [abre(f'{p}/{m}-e{i}.png')[..., :3].astype(np.uint16) for i in range(n + 1)]; A = [None] + [abre(f'{p}/{m}-m{i}.png')[..., 3].astype(np.uint16)[..., None] for i in range(1, n + 1)]
from PIL import ImageFilter
for k in range(1, n + 1):  # tira do recorte o que fica escondido (pé dentro do tapete, vaso atrás do sofá)
    d = np.abs(E[k].astype(np.int32) - E[k - 1]).max(2); v = Image.fromarray(((d > 7) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.7)); A[k] = np.minimum(A[k], np.asarray(v).astype(np.uint16)[..., None])
def borra(a, r):  # desfoque em ponto flutuante (duas passadas de média)
    for _ in range(2):
        for e in (0, 1): c = np.cumsum(np.pad(a, [(r + 1, r) if i == e else (0, 0) for i in (0, 1)], mode='edge'), axis=e, dtype=np.float64); N = a.shape[e]; a = ((np.take(c, range(2 * r + 1, 2 * r + 1 + N), e) - np.take(c, range(N), e)) / (2 * r + 1)).astype(np.float32)
    return a
def sombra(k):  # quanto o móvel escurece o que está em volta; debaixo dele, continua a sombra dos vizinhos
    r = ((E[k].sum(2) + 6) / (E[k - 1].sum(2) + 6)).astype(np.float32); m = (np.asarray(Image.fromarray(A[k][..., 0].astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) < 8).astype(np.float32); t = (E[0].shape[1], E[0].shape[0]); p = (t[0] // 4, t[1] // 4)
    f = lambda a: Image.fromarray(a).resize(p, Image.BOX); a, b, cheio = np.asarray(f(r * m)), np.asarray(f(m)), None
    for raio in (2, 5, 12, 30, 80):
        x, y = [borra(v, raio) for v in (a, b)]; z = np.where(y > .04, x / np.maximum(y, 1e-4), np.nan); cheio = z if cheio is None else np.where(np.isnan(cheio), z, cheio)
    c = np.asarray(Image.fromarray(borra(np.nan_to_num(cheio, nan=1.).astype(np.float32), 2)).resize(t, Image.BICUBIC)); return (np.clip(np.where(m > 0, r, c), .2, 1.6) * 256).astype(np.int32)[..., None]
R = [None] + [sombra(k) for k in range(1, n + 1)]
h, w = E[0].shape[:2]; h2, w2 = h // 2 * 2, w // 2 * 2; fps = 30; passo, dur = .27, .5; total = .35 + passo * (n - 1) + dur + .25
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w2}x{h2}', '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-crf', '21', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
for f in range(round(total * fps)):
    t = f / fps; q = E[0]
    for k in range(1, n + 1):
        u = (t - .35 - passo * (k - 1)) / dur
        if u >= 1: q = E[k] if q is E[k - 1] else (q.astype(np.int32) + E[k] - E[k - 1]).clip(0, 255).astype(np.uint16); continue
        if u <= 0: break
        c = (u / .74) ** 2 if u < .74 else 1 - .03 * math.sin((u - .74) / .26 * math.pi); s = round((1 - c) * h * (.55 if k > 1 else .08)); g = round(256 * max(0, min(1, (c - .55) / .45)) ** 2)
        b = (q.astype(np.int32) * (256 + (R[k] - 256) * g // 256) // 256).clip(0, 255).astype(np.uint16)  # sombra chega junto
        a = A[k]; cor = E[k]
        if s: a = np.concatenate([a[s:], np.zeros_like(a[:s])]); cor = np.concatenate([cor[s:], cor[:s]])
        if k == 1: a = a * min(256, int(u * 512)) // 256
        q = ((b * (255 - a) + cor * a) // 255).astype(np.uint16)
    ff.stdin.write(q[:h2, :w2].astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait(); print(out, round(total, 2), 's')
