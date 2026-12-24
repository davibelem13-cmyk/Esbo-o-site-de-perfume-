# Desenho do acetato tartaruga, sem emenda (serve para o Blender e para o 3D do site): python3 tartaruga.py saida.png
import sys, numpy as np
from PIL import Image
N = 1024; rng = np.random.default_rng(11); f = np.hypot(np.fft.fftfreq(N)[:, None] * N * 1.25, np.fft.fftfreq(N)[None] * N)
def ruido(c, l):
    a = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * np.exp(-((f - c) / l) ** 2)).real; return a / a.std()
s = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))[..., None]
cor = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
base = cor('8a3f0e') + (cor('dd8f2f') - cor('8a3f0e')) * s(ruido(3, 3), -1, 1.5); m = ruido(3.6, 2.6) + .2 * ruido(11, 6)
a = base + (cor('4d1c07') - base) * s(m, -.35, .8) * .92; a = a + (cor('150803') - a) * s(m, .3, 1.25) * .95; a *= 1 + .02 * ruido(110, 50)[..., None]
Image.fromarray(a.clip(0, 255).astype('uint8')).save(sys.argv[1])
