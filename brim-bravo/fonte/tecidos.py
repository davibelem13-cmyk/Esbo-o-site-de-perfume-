"""Gera a amostra ampliada de cada tecido (fios de verdade, com volume e fibra), repetível nos quatro lados.
Saída site/assets/tecidos/<nome>.webp: vermelho e verde = inclinação da superfície; azul = sombra entre os fios (0 a 0,44) ou, de 0,6 a 1, o fio branco do jeans.
uso: python3 fonte/tecidos.py [nome ...]"""
import os, sys
import numpy as np
from PIL import Image
N = 1024; Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N; FY, FX = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.rfftfreq(N) * N, indexing='ij')
def ruido(sem, ao_longo, atraves, graus=90):
    """ruído contínuo e repetível, esticado na direção dada (tamanhos em ciclos por amostra)"""
    a = np.radians(graus); l = FX * np.cos(a) + FY * np.sin(a); t = -FX * np.sin(a) + FY * np.cos(a)
    f = np.fft.rfft2(np.random.default_rng(sem).standard_normal((N, N))) * np.exp(-(l / ao_longo) ** 2 - (t / atraves) ** 2); f[0, 0] = 0
    r = np.fft.irfft2(f, s=(N, N)); return (r / r.std()).astype(np.float32)
def borra(h, s): return np.fft.irfft2(np.fft.rfft2(h) * np.exp(-2 * (np.pi * s / N) ** 2 * (FX ** 2 + FY ** 2)), s=(N, N)).astype(np.float32)
def fio(d, larg): return np.sqrt(np.clip(1 - (d / larg) ** 2, 0, 1))

def tecido(n, m, cima, larg=(.56, .5), onda=.55, torto=.05, fibra=.028, grosso=.0, sem=1):
    """n fios em pé e m deitados; cima(i, j) diz se o fio em pé passa por cima naquele cruzamento"""
    u = X * n + torto * ruido(sem, 5, 9) ; v = Y * m + torto * ruido(sem + 1, 5, 9, 0); i, j = np.floor(u), np.floor(v)
    def passa(i, j): return np.where(cima(np.mod(i, n), np.mod(j, m)), 1., -1.)
    def curva(c, viz, f): s = np.where(f > 0, 1, -1); k = np.abs(f); k = (1 - np.cos(np.pi * k)) / 2; return c * (1 - k) + viz(s) * k
    du, dv = u - i - .5, v - j - .5; c = passa(i, j)
    su = curva(c, lambda s: passa(i, j + s), dv); sv = curva(c, lambda s: passa(i + s, j), du)
    ga, gb = 1 + grosso * ruido(sem + 2, 3, n / 2), 1 + grosso * ruido(sem + 3, 3, m / 2, 0)
    a = fio(du, larg[0] * ga) * .8 + onda * su + fibra * ruido(sem + 4, 26, 190, 68); b = fio(dv, larg[1] * gb) * .8 - onda * sv + fibra * ruido(sem + 5, 26, 190, 22)
    a[np.abs(du) > larg[0] * ga] = -1; b[np.abs(dv) > larg[1] * gb] = -1
    return np.maximum(np.maximum(a, b), -.6), a > b
def malha(n, m, fibra=.026, torto=.04, sem=20):
    """ponto de malha: cada laço são duas pernas inclinadas, uma fileira prendendo a outra"""
    u = X * n + torto * ruido(sem, 6, 6); v = Y * m + torto * ruido(sem + 1, 6, 6); h = np.full((N, N), -.55, np.float32); i, j = np.floor(u), np.floor(v)
    fa, fb = ruido(sem + 2, 28, 280, 62), ruido(sem + 3, 28, 280, 118)
    for lado, f in ((-1, fa), (1, fb)):
        for dj in (-1, 0, 1):
            for di in (-1, 0, 1):
                x = u - i - di - .5 - lado * .235; y = v - j - dj - .5; t = y / .86; x = x - lado * -.17 * np.sin(np.clip(t, -1, 1) * 1.5)
                d = (x / .27) ** 2 + np.abs(t) ** 2.6; z = np.sqrt(np.clip(1 - d, 0, 1)) * .85 - .42 * t + fibra * f; h = np.where((d < 1) & (z > h), z, h)
    return h
def celulas(n, sem):
    r = np.random.default_rng(sem); p = (np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing='ij'), -1) + r.uniform(.08, .92, (n, n, 2))).astype(np.float32); u, v = X * n + .1 * ruido(sem, 14, 14), Y * n + .1 * ruido(sem + 1, 14, 14); i, j = np.floor(v).astype(int), np.floor(u).astype(int); d1 = np.full((N, N), 9., np.float32); d2 = d1.copy()
    for a in range(-2, 3):
        for b in range(-2, 3):
            q = p[(i + a) % n, (j + b) % n]; d = np.hypot(v - q[..., 0] - np.floor((i + a) / n) * n, u - q[..., 1] - np.floor((j + b) / n) * n); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return d2 - d1

def salva(nome, h, forca, tom=None, claro=None, fundo=.75):
    h = borra(h, 1.1); g = lambda e: (np.roll(h, -1, e) - np.roll(h, 1, e)) * forca; nx, ny = -g(1), -g(0); k = 1 / np.sqrt(nx * nx + ny * ny + 1)
    vao = np.clip(.5 + (h - borra(h, 14)) * .55, 0, 1); lum = (1 - fundo) + fundo * np.clip(vao * 1.45, 0, 1); lum = lum * (1 + .05 * ruido(90, 60, 200, 80)) if tom is None else lum * tom
    b = np.clip(lum, 0, 1) * .44
    if claro is not None: b = np.where(claro > 0, .6 + .4 * np.clip(lum * claro, 0, 1), b)
    im = Image.fromarray((np.clip(np.stack([nx * k * .5 + .5, ny * k * .5 + .5, b], -1), 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
    os.makedirs('site/assets/tecidos', exist_ok=True); im.save(f'site/assets/tecidos/{nome}.webp', quality=88, method=6)

def jeans():
    h, w = tecido(24, 24, lambda i, j: np.mod(i + j, 3) != 0, larg=(.55, .44), torto=.07, fibra=.034, grosso=.09, sem=40); salva('jeans', h, 10, tom=1 + .13 * ruido(47, 4, 14), claro=np.where(w, 0, .8))
F = {
 'malha': lambda: salva('malha', malha(20, 26), 9),
 'moletom': lambda: salva('moletom', malha(26, 34, fibra=.035, torto=.09, sem=60) * .75 + .05 * ruido(66, 60, 60), 8),
 'sarja': lambda: salva('sarja', tecido(36, 28, lambda i, j: np.mod(i + j, 4) != 0, larg=(.56, .46), grosso=.05, sem=2)[0], 9),
 'sarja-fina': lambda: salva('sarja-fina', tecido(40, 40, lambda i, j: np.mod(i + j, 4) > 1, torto=.05, fibra=.025, sem=10)[0], 8),
 'jeans': jeans,
 'algodao': lambda: salva('algodao', tecido(36, 34, lambda i, j: np.mod(i + j, 2) == 0, larg=(.5, .48), onda=.4, torto=.07, sem=30)[0], 7),
 'oxford': lambda: salva('oxford', tecido(40, 20, lambda i, j: np.mod(np.floor(i / 2) + j, 2) == 0, larg=(.5, .5), onda=.45, torto=.05, sem=35)[0], 7),
 'linho': lambda: salva('linho', tecido(26, 24, lambda i, j: np.mod(i + j, 2) == 0, larg=(.45, .44), onda=.4, torto=.13, fibra=.038, grosso=.17, sem=70)[0], 9),
 'tecnico': lambda: salva('tecnico', tecido(60, 60, lambda i, j: np.mod(i + j, 2) == 0, larg=(.52, .52), onda=.35, torto=.03, fibra=.015, sem=75)[0], 6),
 'couro': lambda: salva('couro', borra(np.tanh(celulas(46, 80) * 3), 4) * .5 + .12 * ruido(82, 14, 14) + .005 * ruido(83, 160, 160), 5, fundo=.42),
 'camurca': lambda: salva('camurca', borra(.16 * ruido(85, 26, 110, 70) + .07 * ruido(86, 60, 120, 50) + .25 * ruido(87, 7, 9), 1.5), 5, fundo=.45),
}
if __name__ == '__main__':
    for n in sys.argv[1:] or F: F[n]()
