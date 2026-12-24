# Entrada pelo olho, num movimento só: a rua já aparece dentro da pupila e cresce até virar o fundo do site.
# O último quadro é igual ao que o site desenha (rua-3), por isso não há corte. Precisa de opencv-python-headless e ffmpeg.
# python3 abertura.py olho.png ../site/assets/fotos largura altura saida.mp4 [quadros soltos: 0,40,80 pasta]
import sys, subprocess, numpy as np, cv2
from multiprocessing import Pool
cv2.setNumThreads(1)
OLHO, FOTOS, W, H, SAIDA = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
FPS, DUR = 60, 3.4; N = int(FPS * DUR)
CX, CY, ALT0, PUP = 1423.4, 916.6, 1601.3, 195  # centro, altura do enquadramento e raio da pupila na foto original
olho = cv2.imread(OLHO); niveis = [6, 5, 4, 3]; ruas = []
for n in niveis:
    a = cv2.imread(f'{FOTOS}/rua-{n}.webp'); h, w = a.shape[:2]; ruas.append(cv2.copyMakeBorder(a, h // 2, h // 2, w // 2, w // 2, cv2.BORDER_REFLECT))
rh, rw = h, w
liso = lambda t, a, b: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
yy, xx = np.mgrid[:H, :W].astype(np.float32); raio = np.hypot(xx - (W - 1) / 2, yy - (H - 1) / 2)
def rua(t):
    u = min(1, max(0, t / (DUR - .08))); s = 1 - .46 * (1 - u) ** 2.6; k = H / rh * s
    f = 3 * liso(t, 1.15, DUR - .15); i = min(2, int(f)); m = np.float32([[k, 0, W / 2 - k * rw], [0, k, H / 2 - k * rh]])
    a = cv2.warpAffine(ruas[i], m, (W, H), flags=cv2.INTER_LINEAR)
    return a if f - i < .004 else cv2.addWeighted(a, 1 - (f - i), cv2.warpAffine(ruas[i + 1], m, (W, H), flags=cv2.INTER_LINEAR), f - i, 0)
def quadro(n):
    t = n / FPS; fundo = rua(t); zoom = lambda t: np.exp(np.log(12) * min(1.3, t / 1.95) ** 2.5)
    if PUP * H / ALT0 * zoom(t) * .8 > np.hypot(W, H) / 2: return fundo.tobytes()
    soma = np.zeros((H, W, 3), np.uint16); mas = np.zeros((H, W), np.float32); S = 1 if t < .5 else 5
    for j in range(S):
        z = zoom(t + j / S * .6 / FPS); k = H / ALT0 * z
        soma += cv2.warpAffine(olho, np.float32([[k, 0, W / 2 - k * CX], [0, k, H / 2 - k * CY]]), (W, H), flags=cv2.INTER_LINEAR if z > 1.3 else cv2.INTER_CUBIC)
        r = PUP * k; u = np.clip((r * .985 - raio) / (r * .2), 0, 1); mas += u * u * (3 - 2 * u)
    luz = (mas / S * liso(t, .3, 1.35))[..., None]; o = soma.astype(np.float32) / S
    return (o * (1 - luz) + fundo * luz + .5).clip(0, 255).astype(np.uint8).tobytes()
if __name__ == '__main__':
    if len(sys.argv) > 6:
        for n in map(int, sys.argv[6].split(',')): cv2.imwrite(f'{sys.argv[7]}/q{n:03d}.jpg', np.frombuffer(quadro(min(n, N - 1)), np.uint8).reshape(H, W, 3))
        sys.exit()
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', SAIDA], stdin=subprocess.PIPE)
    with Pool(4) as p:
        for q in p.imap(quadro, range(N), 2): ff.stdin.write(q)
    ff.stdin.close(); ff.wait()
