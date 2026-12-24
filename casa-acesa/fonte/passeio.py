"""Transforma os 4 vídeos do passeio (w1..w4.mp4) nos quadros que a rolagem mostra.
Uso: python passeio.py <pasta dos vídeos> <site/assets/passeio> <foto-sala.webp>
O começo do vídeo 1 era uma fusão: vira uma panorâmica da foto da sala até a porta."""
import subprocess, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image

VID, SAIDA, SALA = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
W, H, CW, CH = 1280, 720, 528, 900
Q_PC, Q_CEL = 48, 40
# (momento 0..1, enquadramento em %) de cada trecho; o mesmo quadro de FOCO em app.js
FOCO = [[(0, 54), (.6, 54), (1, 3)], [(0, 3), (.45, 66), (1, 38)], [(0, 38), (.35, 78), (1, 70)], [(0, 70), (.3, 78), (1, 56)]]
PULA, PAN, SOBRE = 28, 22, .3

def foco(k, t):
    for (a, x), (b, y) in zip(FOCO[k], FOCO[k][1:]):
        if t <= b:
            e = (t - a) / (b - a); return x + (y - x) * e * e * (3 - 2 * e)
    return FOCO[k][-1][1]

def quadros(k):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', VID / f'w{k+1}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, 1080, 1920, 3)

def panoramica(porta):
    sala = np.asarray(Image.open(SALA).convert('RGB').resize((1920, 1080)))
    n = int(1920 * SOBRE); m = np.linspace(0, 1, n)[None, :, None]; m = m * m * (3 - 2 * m)
    meio = (sala[:, -n:] * (1 - m) + porta[:, :n] * m).astype(np.uint8)
    faixa = np.concatenate([sala[:, :-n], meio, porta[:, n:]], 1); fim = faixa.shape[1] - 1920
    out = []
    for i in range(PAN):
        t = i / PAN; x = int(fim * (t * t * (3 - 2 * t))); out.append(faixa[:, x:x + 1920])
    return out

for d in ('pc', 'cel'): (SAIDA / d).mkdir(parents=True, exist_ok=True)
def trecho(k):
    v = quadros(k)
    if k == 0: v = panoramica(v[PULA]) + list(v[PULA:])
    for d, q in (('pc', Q_PC), ('cel', Q_CEL)):
        for j in range(q):
            t = j / (q - 1); im = Image.fromarray(v[round(t * (len(v) - 1))])
            if d == 'pc': im = im.resize((W, H), Image.LANCZOS)
            else:
                w = 1080 * CW / CH; x = (1920 - w) * foco(k, t) / 100; im = im.resize((CW, CH), Image.LANCZOS, (x, 0, x + w, 1080))
            im.save(SAIDA / d / f'{k+1}-{j:02d}.webp', quality=66, method=4)

if __name__ == '__main__':
    with Pool(4) as p: p.map(trecho, range(4))
