"""Retoques finais nos recortes e divisão da jaqueta em partes para a apresentação."""
import os, json, numpy as np, cv2
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'assets'); P = A+'/pecas/'
def abre(n): return np.asarray(Image.open(P+n+'.webp').convert('RGBA')).copy()
def grava(a, f, q=84): Image.fromarray(a.astype(np.uint8), 'RGBA').save(f, quality=q, method=6)
def limpa(n, cx0, cx1, cy0, cy1, regra):
    a = abre(n); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; r = a[..., :3].astype(float); mx, mn = r.max(2), r.min(2)
    k = (x > cx0*w) & (x < cx1*w) & (y > cy0*h) & (y < cy1*h) & regra(mx, mx-mn)
    k = cv2.dilate(cv2.morphologyEx(k.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))), np.ones((5, 5)))
    cx = (x > cx0*w) & (x < cx1*w) & (y > cy0*h) & (y < cy1*h); al = a[..., 3]/255; al = np.where(cx, np.clip((al-.8)/.2, 0, 1), al); a[..., 3] = al*255
    a[..., 3] = a[..., 3]*(1-cv2.GaussianBlur(k.astype(np.float32), (0, 0), 1.2)); grava(a, P+n+'.webp')
limpa('derby-preto', .44, .56, .25, .85, lambda v, s: v > 62)
limpa('derby-marrom', .44, .56, .25, .95, lambda v, s: s < 26)
limpa('bota-areia', .42, .58, .25, .85, lambda v, s: s < 62)
limpa('blazer-marinho', .36, .64, .70, 1, lambda v, s: v > 88)
a = abre('jaqueta-jeans-indigo')  # canto da barra que veio com uma falha clara: copia o brim do lado
a[736:792, 150:176] = a[736:792, 178:204]; grava(a, P+'jaqueta-jeans-indigo.webp', 88)

J = abre('jaqueta-jeans-indigo'); H, W = J.shape[:2]
be = [(142, 298), (298, 278), (298, 330), (291, 446), (232, 486), (171, 451), (164, 345), (150, 326)]
bd = [(420, 278), (586, 290), (568, 336), (554, 446), (493, 476), (432, 446), (420, 326)]
D = {'frente-e': [(142, 298), (338, 270), (338, 764), (148, 740), (156, 345)], 'frente-d': [(387, 270), (586, 288), (573, 345), (564, 738), (387, 758)],
 'manga-e': [(0, 90), (93, 126), (110, 186), (142, 298), (157, 345), (156, 560), (130, 760), (125, 843), (0, 836)], 'manga-d': [(714, 90), (622, 128), (601, 196), (586, 288), (573, 345), (573, 560), (588, 760), (595, 842), (714, 838)],
 'punho-e': [(0, 836), (125, 843), (125, 900), (0, 900)], 'punho-d': [(714, 838), (595, 842), (595, 900), (714, 900)],
 'pala-e': [(93, 126), (246, 60), (290, 160), (338, 124), (338, 272), (142, 300), (110, 186)], 'pala-d': [(622, 128), (468, 56), (442, 168), (387, 128), (387, 272), (586, 290), (601, 196)],
 'cos': [(140, 740), (338, 764), (387, 758), (570, 738), (570, 835), (140, 835)], 'carcela': [(337, 118), (388, 124), (388, 758), (337, 764)],
 'bolso-e': be, 'bolso-d': bd, 'gola': [(270, 0), (450, 0), (474, 60), (442, 174), (372, 122), (344, 124), (287, 168), (243, 68)]}
lisa = J[..., :3].copy()  # debaixo do bolso: brim liso copiado da pala
tr = J[150:262, 185:325, :3]; tr = np.vstack([tr, tr[::-1]]); tr = np.hstack([tr, tr[:, ::-1]]); tr = np.tile(tr, (3, 3, 1))[:240, :200]
for q in (be, bd):
    x0, y0 = min(p[0] for p in q)-8, 276; m = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(q)], 255); m = cv2.dilate(m, np.ones((13, 13)))[y0:y0+240, x0:x0+200, None]/255.
    lisa[y0:y0+240, x0:x0+200] = lisa[y0:y0+240, x0:x0+200]*(1-m)+tr*m
o = {}
os.system(f'rm -f {A}/montagem/*')
for n, q in D.items():
    m = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(q)], 255, cv2.LINE_AA); m = cv2.dilate(m, np.ones((3, 3)))
    a = np.dstack([lisa if n.startswith('frente') else J[..., :3], np.minimum(m, J[..., 3])])
    y, x = np.where(a[..., 3] > 20); b = [int(x.min()), int(y.min()), int(x.max())+1, int(y.max())+1]
    grava(a[b[1]:b[3], b[0]:b[2]], f'{A}/montagem/{n}.webp', 86); o[n] = [round(b[0]/W*100, 3), round(b[1]/H*100, 3), round((b[2]-b[0])/W*100, 3), round((b[3]-b[1])/H*100, 3)]
print(json.dumps(o))
t = {f[:-5]: Image.open(P+f).size for f in sorted(os.listdir(P))}; print(json.dumps(t))
