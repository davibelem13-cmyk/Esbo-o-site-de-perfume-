# Prepara o vídeo da entrada pelo olho (Kling 3 Pro) para o site: começo mais rápido, 48 quadros por segundo e final igual ao fundo do site.
# Precisa de opencv-python-headless e ffmpeg: python3 abertura.py abertura-kling.mp4 ../site/assets/fotos/rua-3.webp ../site/assets
import sys, subprocess, numpy as np, cv2
VID, FIM, OUT = sys.argv[1:4]; W, H, FPS = 1920, 1080, 48; RAPIDO, ULTIMO, FUSAO = 40, 114, 22
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VID, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
q = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)[:ULTIMO]; fim = cv2.resize(cv2.imread(FIM), (W, H), interpolation=cv2.INTER_CUBIC)
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def meio(a, b): # quadro intermediário por fluxo óptico, metade do caminho de cada lado
    p, r = [cv2.cvtColor(cv2.resize(i, (W // 2, H // 2), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for i in (a, b)]
    f, g = [cv2.resize(dis.calc(*x, None), (W, H)) * 2 for x in ((p, r), (r, p))]
    return cv2.addWeighted(cv2.remap(a, gx - f[..., 0] / 2, gy - f[..., 1] / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), .5, cv2.remap(b, gx - g[..., 0] / 2, gy - g[..., 1] / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), .5, 0)
sai = [q[i] for i in range(RAPIDO)]
for i in range(RAPIDO, len(q) - 1): sai += [q[i], meio(q[i], q[i + 1])]
for i in range(FUSAO): k = (i + 1) / FUSAO; k = k * k * (3 - 2 * k); j = len(sai) - FUSAO + i; sai[j] = cv2.addWeighted(sai[j], 1 - k, fim, k, 0)
sai += [fim] * 3; cor = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
cmd = lambda vf, nome: subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', vf + 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '22', '-preset', 'medium', '-pix_fmt', 'yuv420p', *cor, '-movflags', '+faststart', f'{OUT}/{nome}'], stdin=subprocess.PIPE)
for vf, nome in (('', 'mergulho-pc.mp4'), ('crop=648:1080,', 'mergulho-cel.mp4')):
    p = cmd(vf, nome); [p.stdin.write(f.tobytes()) for f in sai]; p.stdin.close(); p.wait()
print(len(sai), 'quadros', round(len(sai) / FPS, 2), 's')
