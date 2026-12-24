# Prepara o vídeo da entrada pelo olho (Kling 3 Pro) para o site: ritmo que acelera e freia, 60 quadros por segundo e final igual à rua nítida do site.
# Precisa de opencv-python-headless e ffmpeg: python3 abertura.py abertura-kling.mp4 ../site/assets/fotos/rua-3.webp ../site/assets
import sys, subprocess, numpy as np, cv2
from multiprocessing import get_context
Pool = get_context('fork').Pool; cv2.setNumThreads(1) # sem isso o OpenCV trava depois do fork
VID, FIM, OUT = sys.argv[1:4]; W, H, FPS = 1920, 1080, 48; RAPIDO, ULTIMO = 40, 114
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VID, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
q = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)[:ULTIMO]
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def meio(a, b, k=.5): # quadro intermediário por fluxo óptico
    p, r = [cv2.cvtColor(cv2.resize(i, (W // 2, H // 2), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for i in (a, b)]
    f, g = [cv2.resize(dis.calc(*x, None), (W, H)) * 2 for x in ((p, r), (r, p))]
    return cv2.addWeighted(cv2.remap(a, gx - f[..., 0] * k, gy - f[..., 1] * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), 1 - k, cv2.remap(b, gx - g[..., 0] * (1 - k), gy - g[..., 1] * (1 - k), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), k, 0)
sai = [q[i] for i in range(RAPIDO)]
for i in range(RAPIDO, len(q) - 1): sai += [q[i], meio(q[i], q[i + 1])]
# Ritmo: começa devagar, dispara ao cruzar a pupila e freia na rua; no fim a rua entra em foco (vira a mesma foto que aparece dentro da lente no site).
PARA, T, FOCO, SAIDA = 146, 114, 24, 60; F = FIM.replace('rua-3', 'rua-%s')
def curva(u): return PARA * u ** 2.4 / (u ** 2.4 + 1.57 * (1 - u) ** 1.6)
niveis = [cv2.resize(cv2.imread(F % n if n else FIM.replace('rua-3', 'rua')), (W, H), interpolation=cv2.INTER_CUBIC) for n in ('3', '2', '1', '05', '')]
def faixa(im, v): # rastro da velocidade a partir do centro; o vermelho escapa para fora e o azul para dentro, como numa lente grossa
    if v < .004: return im
    N = 11; soma = np.zeros((H, W, 3), np.float32); peso = np.zeros(3, np.float32)
    for n in range(N):
        t = n / (N - 1) * 2 - 1; z = 1 + v * (t + 1); p = np.array([1 - .75 * t, 1 - .4 * t * t, 1 + .75 * t], np.float32)
        a = cv2.warpAffine(im, np.float32([[z, 0, W / 2 * (1 - z)], [0, z, H / 2 * (1 - z)]]), (W, H), flags=cv2.INTER_LINEAR)
        cv2.accumulate(cv2.multiply(a, (*map(float, p), 0), dtype=cv2.CV_32F), soma); peso += p
    return np.clip(soma / peso + .5, 0, 255).astype(np.uint8)
def quadro(n):
    cv2.setNumThreads(1)
    if n < T:
        s = curva(n / (T - 1)); v = curva(min(1, (n + .5) / (T - 1))) - curva(max(0, (n - .5) / (T - 1))); i = int(s); k = s - i
        im = sai[i] if k < .08 else sai[i + 1] if k > .92 else meio(sai[i], sai[i + 1], k)
        f = max(0, n - (T - 14)) / 14; im = cv2.addWeighted(im, 1 - f, niveis[0], f, 0)
        return faixa(im, .02 * max(0, v - .9))
    k = min(1, (n - T + 1) / FOCO); k = k * k * (3 - 2 * k) * (len(niveis) - 1); i = min(int(k), len(niveis) - 2); return cv2.addWeighted(niveis[i], 1 - (k - i), niveis[i + 1], k - i, 0)
with Pool(4) as p: sai = p.map(quadro, range(T + FOCO + 3), chunksize=4)
FPS = SAIDA; cor = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
cmd = lambda vf, nome: subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', vf + 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '22', '-preset', 'medium', '-pix_fmt', 'yuv420p', *cor, '-movflags', '+faststart', f'{OUT}/{nome}'], stdin=subprocess.PIPE)
for vf, nome in (('', 'entrada-pc.mp4'), ('crop=648:1080,', 'entrada-cel.mp4')):
    p = cmd(vf, nome); [p.stdin.write(f.tobytes()) for f in sai]; p.stdin.close(); p.wait()
print(len(sai), 'quadros', round(len(sai) / FPS, 2), 's')
