# Entrada no olho: mergulho feito da foto (sem a piscada do vídeo gerado) + chegada do vídeo gerado.
# python3 abertura.py olho.png abertura.mp4 saida.mp4
import sys, subprocess, numpy as np
from PIL import Image
W, H, N, SUB = 1920, 1080, 40, 6
cx, cy, w0 = 1423.4, 916.6, 2846.8; h0 = w0 * 9 / 16
olho = Image.open(sys.argv[1]).convert('RGB')
def quadro(z):
    w, h = w0 / z, h0 / z; return np.asarray(olho.transform((W, H), Image.EXTENT, (cx - w / 2, cy - h / 2 * 1.0, cx + w / 2, cy + h / 2), Image.BICUBIC), np.uint16)
ini = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[2], '-vf', 'trim=start_frame=49,setpts=PTS-STARTPTS', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
fim = np.frombuffer(ini, np.uint8).reshape(-1, H, W, 3)
out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '21', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[3]], stdin=subprocess.PIPE)
zoom = lambda t: np.exp(np.log(15) * (t / N) ** 2.3)
for i in range(N):
    n = SUB if i > 8 else 1
    a = sum(quadro(zoom(i + k / n * .6)) for k in range(n)) // n
    esc = max(0, 1 - max(0, (i - N + 7) / 7) ** 1.5); out.stdin.write((a * esc).astype(np.uint8).tobytes())
for f in fim: out.stdin.write(f.tobytes())
out.stdin.close(); out.wait(); print(len(fim) + N, 'quadros')
