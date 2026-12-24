"""Transforma os 4 vídeos do passeio (w1..w4.mp4) num vídeo só. A descida da página escolhe o cômodo e o site toca a passagem até lá.
Uso: python passeio.py <pasta dos vídeos> <pasta de saída> <foto-sala.webp> <nome>
- O começo do vídeo 1 era uma fusão: vira uma panorâmica da foto da sala até a porta.
- O ritmo é nivelado pelo deslocamento real na tela, medido em cada formato: no celular o recorte
  também anda, e sem isso as viradas passavam rápido demais e pareciam piscar.
- O arquivo tem a ida (sala até laje) e depois a volta (laje até sala), porque navegador não toca vídeo ao contrário.
- Quadros-chave só no começo de cada parada, que é para onde o site salta."""
import subprocess, sys, tempfile
from multiprocessing import Pool
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

VID, SAIDA, SALA, NOME = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4]
TAM = {'pc': (1600, 900), 'cel': (634, 1080)}
FPS, PARA, CAMINHA = 60, .25, 2.4 # segundos parado em cada cômodo e andando; os mesmos números de app.js
Q = round(CAMINHA * FPS)
# (momento 0..1 do vídeo original, enquadramento em %) do recorte para celular
FOCO = [[(0, 54), (.6, 54), (1, 3)], [(0, 3), (.45, 66), (1, 38)], [(0, 38), (.35, 78), (1, 70)], [(0, 70), (.3, 78), (1, 56)]]
PULA, PAN, SOBRE = 28, 44, .3
suaviza = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))

def foco(k, t):
    a, x = zip(*FOCO[k]); i = min(np.searchsorted(a, t, 'right') - 1, len(a) - 2)
    return x[i] + (x[i + 1] - x[i]) * suaviza((t - a[i]) / (a[i + 1] - a[i]))

def quadros(k):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', VID / f'w{k+1}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, 1080, 1920, 3)

def panoramica(porta):
    sala = np.asarray(Image.open(SALA).convert('RGB').resize((1920, 1080)))
    n = int(1920 * SOBRE); m = np.linspace(0, 1, n)[None, :, None]; m = m * m * (3 - 2 * m)
    meio = (sala[:, -n:] * (1 - m) + porta[:, :n] * m).astype(np.uint8)
    faixa = np.concatenate([sala[:, :-n], meio, porta[:, n:]], 1); fim = faixa.shape[1] - 1920
    return [faixa[:, int(fim * suaviza(i / PAN)):][:, :1920] for i in range(PAN)]

def codifica(tam, *fim):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % tam, '-r', str(FPS), '-i', '-', '-an', *fim], stdin=subprocess.PIPE)

def trecho(k):
    cv2.setNumThreads(1); v = quadros(k)
    if k == 0: v = panoramica(v[PULA]) + list(v[PULA:])
    n = len(v); g = [cv2.cvtColor(cv2.resize(f, (480, 270), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY) for f in v]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    ida = [dis.calc(a, b, None) * 4 for a, b in zip(g, g[1:])]; volta = [dis.calc(b, a, None) * 4 for a, b in zip(g, g[1:])]
    for d, (W, H) in TAM.items():
        larg = 1080 * W / H; esq = lambda s: (1920 - larg) * foco(k, s / (n - 1)) / 100 # canto esquerdo do recorte
        anda = []
        for i, f in enumerate(ida): # quanto a imagem anda na tela a cada quadro original
            x0 = esq(i); c = f[:, int(x0 / 4):int((x0 + larg) / 4)]; anda.append(np.hypot(c[..., 0] - (esq(i + 1) - x0), c[..., 1]).mean())
        anda = np.convolve(np.pad(anda, 3, 'edge'), np.ones(7) / 7, 'valid'); anda = anda + .25 * anda.mean()
        onde = np.concatenate([[0], np.cumsum(anda)]); onde /= onde[-1]
        t = np.linspace(0, 1, Q); vel = suaviza(t / .22) * suaviza((1 - t) / .28); e = np.concatenate([[0], np.cumsum((vel[1:] + vel[:-1]) / 2)]); e /= e[-1]
        s = np.interp(e, onde, np.arange(n)); by, bx = np.mgrid[0:H, 0:W].astype(np.float32); by = (by + .5) * 1080 / H - .5
        def pega(p):
            i = min(int(p), n - 2); f = float(p - i); x = (bx + .5) * (larg / W) - .5 + np.float32(esq(p))
            fx, fy = x / 4, by / 4; saida = []
            for img, fl, q in ((v[i], ida[i], f), (v[i + 1], volta[i], 1 - f)):
                m = cv2.remap(fl, fx, fy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                saida.append(cv2.remap(img, x - m[..., 0] * q, by - m[..., 1] * q, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))
            return cv2.addWeighted(saida[0], 1 - f, saida[1], f, 0)
        p = codifica((W, H), '-c:v', 'libx264rgb', '-preset', 'ultrafast', '-crf', '6', TMP / f'{d}{k}.mkv')
        for j in range(Q):
            ds = (s[min(j + 1, Q - 1)] - s[max(j - 1, 0)]) / 2 # rastro leve, igual em todos os quadros, no lugar de nitidez que oscila
            a, b = (pega(float(np.clip(s[j] + z * ds, 0, n - 1))) for z in (-.3, .3)); p.stdin.write(cv2.addWeighted(a, .5, b, .5, 0).tobytes())
        p.stdin.close(); assert p.wait() == 0
        print(k, d, 'maior passo por quadro: %.1f%% da largura' % (100 * np.max(np.interp((s[1:] + s[:-1]) / 2, np.arange(n - 1) + .5, anda) * np.diff(s)) / larg), flush=True)

def monta(d):
    tam = TAM[d]; W, H = tam; passo = PARA + CAMINHA; n = int(PARA * FPS); ida_ = 4 * passo + PARA
    chaves = [i * passo for i in range(5)] + [ida_ + i * passo for i in range(5)]
    cor = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '9999', '-force_key_frames', ','.join(map(str, chaves))]
    ps = [codifica(tam, *cor, '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-profile:v', 'high', '-sc_threshold', '0', '-movflags', '+faststart', SAIDA / f'{NOME}-{d}.mp4'),
          codifica(tam, *cor, '-c:v', 'libvpx-vp9', '-crf', '35', '-b:v', '0', '-cpu-used', '8', '-deadline', 'realtime', '-row-mt', '1', SAIDA / f'{NOME}-{d}.webm')]
    def manda(f):
        b = f.tobytes()
        for p in ps: p.stdin.write(b)
    cam = []
    for k in range(4):
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', TMP / f'{d}{k}.mkv', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
        cam.append(np.frombuffer(b, np.uint8).reshape(-1, H, W, 3))
    # a foto de cada parada, igual na chegada, na saída e na volta: os últimos quadros de cada passagem fundem com ela
    foto = [c[0] for c in cam] + [cam[3][-1]]
    def passagem(k):
        for j, f in enumerate(cam[k]):
            a = float(suaviza((j - Q + 21) / 20)); yield cv2.addWeighted(f, 1 - a, foto[k + 1], a, 0) if a > 0 else f
    for k in range(5):
        for _ in range(n): manda(foto[k])
        if k < 4:
            for f in passagem(k): manda(f)
    for k in range(4, -1, -1):
        for _ in range(n): manda(foto[k])
        if k:
            for f in reversed(list(passagem(k - 1))): manda(f)
    for p in ps: p.stdin.close()
    for p in ps: assert p.wait() == 0

if __name__ == '__main__':
    SAIDA.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        TMP = Path(tmp)
        with Pool(4) as p: p.map(trecho, range(4))
        for d in TAM: monta(d)
