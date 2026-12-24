"""Transforma os 4 vídeos do passeio (w1..w4.mp4) nos quadros que a rolagem mostra.
Uso: python passeio.py <pasta dos vídeos> <site/assets/passeio> <foto-sala.webp>
- O começo do vídeo 1 era uma fusão: vira uma panorâmica da foto da sala até a porta.
- Os quadros são redistribuídos para a câmera andar em velocidade parecida o tempo todo; os
  intermediários são calculados pelo movimento da imagem (OpenCV), não por fusão simples."""
import subprocess, sys
from multiprocessing import Pool
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

VID, SAIDA, SALA = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
W, H, CW, CH = 1280, 720, 528, 900
Q = 72 # quadros por trecho; o mesmo número de app.js
# (momento 0..1, enquadramento em %) de cada trecho; o mesmo quadro de FOCO em app.js
FOCO = [[(0, 54), (.6, 54), (1, 3)], [(0, 3), (.45, 66), (1, 38)], [(0, 38), (.35, 78), (1, 70)], [(0, 70), (.3, 78), (1, 56)]]
PULA, PAN, SOBRE = 28, 44, .3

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

pequeno = lambda f: cv2.cvtColor(cv2.resize(f, (480, 270), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY)

def entre(a, b, t):
    """Quadro no momento t (0..1) entre a e b, levando cada ponto pelo caminho que ele fez."""
    if t < .04: return a
    if t > .96: return b
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); ga, gb = pequeno(a), pequeno(b)
    y, x = np.mgrid[0:1080, 0:1920].astype(np.float32)
    ida, volta = (cv2.resize(d.calc(p, q, None), (1920, 1080)) * 4 for p, q in ((ga, gb), (gb, ga)))
    A = cv2.remap(a, x - ida[..., 0] * t, y - ida[..., 1] * t, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    B = cv2.remap(b, x - volta[..., 0] * (1 - t), y - volta[..., 1] * (1 - t), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(A, 1 - t, B, t, 0)

def trecho(k):
    cv2.setNumThreads(1); v = quadros(k)
    if k == 0: v = panoramica(v[PULA]) + list(v[PULA:])
    g = [pequeno(f) for f in v]
    passo = np.array([cv2.absdiff(p, q).mean() for p, q in zip(g, g[1:])]) # quanto a imagem muda em cada quadro
    passo = np.convolve(np.pad(passo, 4, 'edge'), np.ones(9) / 9, 'valid') ** .8 + .25 * passo.mean()
    onde = np.concatenate([[0], np.cumsum(passo)]); onde /= onde[-1]
    for j in range(Q):
        t = j / (Q - 1); e = t * .75 + .25 * t * t * (3 - 2 * t) # sai e chega um pouco mais devagar
        s = np.interp(e, onde, np.arange(len(v))); i = min(int(s), len(v) - 2)
        im = Image.fromarray(entre(v[i], v[i + 1], float(s - i)))
        im.resize((W, H), Image.LANCZOS).save(SAIDA / 'pc' / f'{k+1}-{j:02d}.webp', quality=62, method=4)
        w = 1080 * CW / CH; x = (1920 - w) * foco(k, t) / 100
        im.resize((CW, CH), Image.LANCZOS, (x, 0, x + w, 1080)).save(SAIDA / 'cel' / f'{k+1}-{j:02d}.webp', quality=62, method=4)

if __name__ == '__main__':
    for d in ('pc', 'cel'): (SAIDA / d).mkdir(parents=True, exist_ok=True)
    with Pool(4) as p: p.map(trecho, range(4))
