"""Recorta cada peça das folhas de fotos (fundo azul liso) e salva em WebP transparente."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from rembg import remove, new_session
AQ = os.path.dirname(os.path.abspath(__file__)); SAI = os.path.join(AQ, '..', 'site', 'assets', 'pecas')
F = {'cima1': ['jaqueta-jeans-indigo', 'sobrecamisa-caqui', 'camisa-oxford-branca', 'camisa-xadrez-vinho', 'polo-marinho', 'camisa-linho-salvia'],
     'cima2': ['camiseta-branca', 'camiseta-preta', 'camisa-listrada-azul', 'jaqueta-camurca-marrom', 'polo-mostarda', 'blazer-marinho'],
     'baixo': ['jeans-escuro', 'jeans-claro', 'alfaiataria-grafite', 'chino-caqui', 'chino-oliva', 'bermuda-areia'],
     'pes': ['derby-marrom', 'derby-preto', 'tenis-branco', 'bota-areia']}
s = new_session('isnet-general-use')
for f in sys.argv[1:] or F:
    im = Image.open(f'{AQ}/fotos/{f}.png').convert('RGB'); a = np.asarray(im).astype(np.int16)
    W, H = im.size; fundo = np.median(np.r_[a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)], 0)
    if f == 'baixo': cel = [(x0*W//1600, 0, x1*W//1600, H) for x0, x1 in zip((40, 315, 552, 790, 1035, 1282), (315, 552, 790, 1035, 1282, 1560))]
    else:
        n = 2 if f == 'pes' else 3; cel = [(i*W//n+12, j*H//2+12, (i+1)*W//n-12, (j+1)*H//2-12) for j in (0, 1) for i in range(n)]
    for nome, b in zip(F[f], cel):
        c = im.crop(b)
        al = np.asarray(remove(c, session=s, only_mask=True)).astype(np.float32)/255
        al = np.clip((al-.12)/.76, 0, 1); C = np.asarray(c).astype(np.float32)
        al = np.maximum(al, nd.gaussian_filter(nd.binary_erosion(nd.binary_fill_holes(nd.binary_closing(al > .5, iterations=12)), iterations=6).astype(np.float32), 1) if 'listrada' in nome else 0)
        
        if nome == 'blazer-marinho':  # vão entre as partes: some com o fundo que sobrou
            fl = nd.gaussian_filter(np.abs(C-fundo).max(2), 1); al *= np.clip((fl-22)/22, 0, 1)
        # borda pega a cor de dentro, sem o azul do fundo
        dentro = nd.binary_erosion(al > .97, iterations=3); ix = nd.distance_transform_edt(~dentro, return_distances=False, return_indices=True)
        per = ~dentro; C[per] = C[ix[0][per], ix[1][per]]
        r = Image.fromarray(np.dstack([np.clip(C, 0, 255), al*255]).astype(np.uint8), 'RGBA')
        r = r.crop(r.getchannel('A').point(lambda v: 255*(v > 30)).getbbox()); r.thumbnail((760, 900), Image.LANCZOS)
        r.save(f'{SAI}/{nome}.webp', quality=84, method=6); print(nome, r.size)
