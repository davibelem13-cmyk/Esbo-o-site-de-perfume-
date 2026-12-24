"""Versão com a luz apagada das fotos dos cômodos. Uso: python apagada.py (dentro de fonte/).
Divide a foto pela própria luz (desfocada): some o brilho das lâmpadas e sobra o cômodo com luz fraca e azulada."""
import cv2, numpy as np
for n in ('sala', 'cozinha', 'banheiro', 'quarto', 'laje'):
    p = f'../site/assets/img/foto-{n}.webp'
    im = cv2.imread(p); h, w = im.shape[:2]
    q = cv2.resize(im, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    luz = cv2.GaussianBlur(q.max(2).astype(np.float32), (0, 0), w / 4 / 38)
    luz = cv2.resize(luz, (w, h), interpolation=cv2.INTER_LINEAR)[..., None] / 255
    f = im.astype(np.float32) / 255
    f = np.minimum(f, .86) / np.maximum(luz, .16) ** .72          # tira a poça de luz de cada lâmpada
    f = f / (1 + .55 * f)                                          # segura o que ainda brilha
    c = f.mean(2, keepdims=True); f = c + (f - c) * .55            # à noite se vê menos cor
    f *= np.float32([.74, .60, .50])                               # luar (B, G, R)
    cv2.imwrite(f'../site/assets/img/apagada-{n}.webp', np.clip(f * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 78])
