# Vídeo de abertura montado com as fotos: a porta corre, a câmera entra na sala, passa pela cozinha e para no nome.
# python abertura.py cel|pc saida.mp4 letreiro.png [so-quadros: 0.5,1.2]
import sys, os, subprocess, numpy as np, cv2
D = os.path.dirname(os.path.abspath(__file__)) + '/quadros/'; modo, sai, let = sys.argv[1:4]; ver = [float(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
W, H = (864, 1296) if modo == 'cel' else (1600, 900); FPS, DUR, SUB = 30, 6.8, 5; pc = modo == 'pc'
le = lambda n: cv2.imread(D + n + '.jpg'); q1, q2, q3, q4, q6 = [le(n) for n in ('q1', 'q2', 'q3', 'q4', 'q6')]
X0, X1, Y0, Y1 = 446, 652, 674, 1099; w2 = (X1 - X0) // 2
folha = cv2.resize(q2[490:1138, 365:583], (w2 * 3, (Y1 - Y0) * 3), interpolation=cv2.INTER_AREA); folha2 = folha[:, ::-1]
sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
def suave(t): t = np.clip(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10)
def poe(im, ax, ay, ox, oy, s, borda=cv2.BORDER_REPLICATE, base=None):
    """ponto (ax, ay) da foto fica em (ox, oy) da tela, com escala s"""
    M = np.float32([[s, 0, ox - ax * s], [0, s, oy - ay * s]]); return cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_AREA if s < .7 else cv2.INTER_CUBIC, borderMode=borda)
K = W / 1000
def cena(t):
    # câmera: z anda até a porta (1) e continua sala adentro
    p = suave((t - .25) / 3.5); fim = 2.35 if pc else 1.75; z = p * fim + .05 * min(t, 3) ; Dp = 3. if pc else 1.2; zp = .796
    ax, ay = (X0 + X1) / 2, 905; ox = W * (.549 + (.5 - .549) * sm(z / .6)); oy = H * (.6 if not pc else .62)
    ay1 = 905 if not pc else 940
    im = None
    if t < 3.95:
        si = (Dp + 1 - zp) / (Dp + 1 - z) * K * (1.0 if not pc else 1.02); dentro = poe(q3, 540, 905, ox, oy, si)
        if z < .93:
            se = K / (1 - z); fora = poe(q1, ax, ay1, ox, oy, se); x0, x1 = ox + (X0 - ax) * se, ox + (X1 - ax) * se; y0, y1 = oy + (Y0 - ay1) * se, oy + (Y1 - ay1) * se
            ab = suave((t - .45) / 1.25); vao = w2 * ab * .97; m = np.zeros((H, W), np.uint8); S = 16
            cv2.rectangle(m, (int((ox - vao * se) * S), int(y0 * S)), (int((ox + vao * se) * S), int(y1 * S)), 255, -1, cv2.LINE_AA, 4)
            porta = fora.copy()
            for f, lado in ((folha, -1), (folha2, 1)):
                e = se / 3; dx = ox + lado * vao * se + (-w2 * se if lado < 0 else 0); M = np.float32([[e, 0, dx], [0, e, y0]]); lf = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_AREA if e < .7 else cv2.INTER_LINEAR); mk = np.zeros((H, W), np.uint8); a, b = (max(x0, dx), dx + w2 * se) if lado < 0 else (dx, min(x1, dx + w2 * se))
                cv2.rectangle(mk, (int(a * S), int(y0 * S)), (int(b * S), int(y1 * S)), 255, -1, cv2.LINE_AA, 4); porta = np.where(mk[..., None] > 127, lf, porta)
            fr = cv2.line(porta, (int(ox), int(y0)), (int(ox), int(y1)), (8, 12, 20), max(1, int(se * 1.4))) if ab < .003 else porta
            # luz da casa que escapa pela fresta e cai no caminho
            if ab > 0:
                g = np.zeros((H // 8, W // 8), np.float32); c = lambda x, y: (int(x / 8), int(y / 8)); cv2.fillPoly(g, [np.int32([c(ox - vao * se, y1), c(ox + vao * se, y1), c(ox + vao * se * 2.6 + 20, H), c(ox - vao * se * 2.6 - 20, H)])], .32); cv2.rectangle(g, c(ox - vao * se, y0), c(ox + vao * se, y1), .5, -1); g = cv2.resize(cv2.GaussianBlur(g, (0, 0), 7), (W, H)); fr = np.clip(fr.astype(np.float32) + g[..., None] * np.float32([70, 140, 205]) * .55, 0, 255).astype(np.uint8)
            a = m[..., None].astype(np.float32) / 255; som = 1 - .25 * (1 - sm(z / .5)); im = (fr * (1 - a) + dentro * a * som)
        else: im = dentro.astype(np.float32)
    if t > 3.4:
        p4 = (t - 3.4) / 2.0; s4 = K * (1.02 + .5 * p4 ** 1.25); b = poe(q4, 640, 870 if not pc else 905, W * (.62 - .06 * p4), H * (.565 if not pc else .55), s4).astype(np.float32); im = b if im is None else im + (b - im) * sm((t - 3.56) / .26)
    if t > 4.75:
        p6 = 1 - (1 - np.clip((t - 4.75) / 1.95, 0, 1)) ** 3; s6 = K * (1.0 + .06 * p6); b = poe(parede(t), 500, 800, W * .5, H * (.52 if not pc else .43), s6).astype(np.float32); im = im + (b - im) * sm((t - 4.86) / .28)
    return im
L = cv2.imread(let, cv2.IMREAD_UNCHANGED); G = 2; q6g = cv2.resize(q6, None, fx=G, fy=G, interpolation=cv2.INTER_CUBIC)
def parede(t):
    b = q6.copy() if not pc else q6; a = L[..., 3:].astype(np.float32) / 255; h = L.shape[0] // 2; y = (560 if not pc else 600); luz = sm((t - 5.45) / .75)
    l = cv2.resize(L, (1000, h), interpolation=cv2.INTER_AREA).astype(np.float32); a = l[..., 3:] / 255; r = b[y:y + h, :1000].astype(np.float32); n = l.shape[1]
    cor = l[..., :3] * (.16 + .84 * luz); b = b.copy(); b[y:y + h, :1000] = r + (cor - r) * a * (.55 + .45 * luz) * sm((t - 5.0) / .5); return b
def quadro(t):
    q = np.clip(sum(cena(t + k / SUB * .55 / FPS) for k in range(SUB)) / SUB, 0, 255).astype(np.uint8)
    f = max(np.exp(-((t - c) / .13) ** 2) for c in (3.69, 5.0)) * .16  # o borrão de avanço esconde a troca de cômodo
    if f > .004:
        c = (W / 2, H * .56); q = np.clip(sum(poe(q, *c, *c, 1 + f * k / 13).astype(np.float32) for k in range(14)) / 14, 0, 255).astype(np.uint8)
    return q
if __name__ == '__main__':
    if ver:
        for t in ver: cv2.imwrite(f'{sai}-{t:.2f}.jpg', quadro(t))
    else:
        n = int(DUR * FPS); f = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '24', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', sai], stdin=subprocess.PIPE)
        from concurrent.futures import ThreadPoolExecutor; cv2.setNumThreads(1)
        with ThreadPoolExecutor(3) as ex:
            for q in ex.map(quadro, [i / FPS for i in range(n)]): f.stdin.write(cv2.cvtColor(q, cv2.COLOR_BGR2RGB).tobytes()); u = q
        f.stdin.close(); f.wait(); cv2.imwrite(sai.replace('.mp4', '-fim.png'), u)
