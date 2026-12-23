"""Coleção 3 (básicos premium): folhas de fundo menta e o modelo do banner."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from rembg import remove, new_session
AQ = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(AQ, '..', 'site', 'assets')
F = {'cima3': ['camiseta-over-preta', 'camiseta-over-branca', 'camiseta-over-mescla', 'camiseta-over-marinho', 'camiseta-over-militar', 'manga-longa-preta', 'polo-longa-preta', 'camisa-larga-branca', 'overshirt-preta', 'corta-vento-preto', 'moletom-ziper-grafite', 'camisa-aberta-preta'],
     'baixo3': ['jeans-reto-preto', 'jeans-reto-azul', 'calca-cargo-preta', 'calca-cargo-pedra', 'jogger-preta', 'jogger-mescla', 'alfaiataria-preta', 'chino-marinho', 'short-cargo-preto', 'short-cargo-caqui', 'short-jeans-azul', 'short-moletom-mescla']}
def sangra(C, al):  # a borda pega a cor de dentro, sem o fundo
    dentro = nd.binary_erosion(al > .97, iterations=3); ix = nd.distance_transform_edt(~dentro, return_distances=False, return_indices=True); per = ~dentro; C[per] = C[ix[0][per], ix[1][per]]
def salva(C, al, f, tam, q=86):
    r = Image.fromarray(np.dstack([np.clip(C, 0, 255), al*255]).astype(np.uint8), 'RGBA'); r = r.crop(r.getchannel('A').point(lambda v: 255*(v > 30)).getbbox()); r.thumbnail(tam, Image.LANCZOS); r.save(f, quality=q, method=6); print(os.path.basename(f), r.size)
def dist(a, fundo):  # longe do fundo em cor OU sem o tom de verde dele (peças brancas e cinza)
    d = np.abs(a-fundo).max(2); tom = 1-(a[..., 1]-a[..., 0])/(fundo[1]-fundo[0]); return np.maximum(d, np.clip(tom, 0, 1)*110)
for f in sys.argv[1:]:
    im = Image.open(f'{AQ}/fotos/{f}.png').convert('RGB'); W, H = im.size
    if f == 'modelo':
        C = np.asarray(im).astype(np.float32); al = np.asarray(remove(im, session=new_session('isnet-general-use'), only_mask=True)).astype(np.float32)/255; al = np.clip((al-.1)/.8, 0, 1)
        b = (al > .03) & (al < .97); fundo = np.median(C[:60], (0, 1)); C[b] = np.clip((C[b]-fundo*(1-al[b])[:, None])/np.maximum(al[b], .25)[:, None], 0, 255); salva(C, al, f'{A}/modelo.webp', (1500, 1700), 84); continue
    a = np.asarray(im).astype(np.float32); fundo = np.median(a[:30].reshape(-1, 3), 0)
    d = nd.gaussian_filter(dist(a, fundo), 1); lb, k = nd.label(nd.binary_opening(d > 45, iterations=3)); cx = nd.center_of_mass(np.ones_like(d), lb, range(1, k+1)); tam = nd.sum(np.ones_like(d), lb, range(1, k+1)); ob = nd.find_objects(lb)
    g = sorted(sorted([i for i in range(k) if tam[i] > 60000], key=lambda i: -tam[i])[:12], key=lambda i: cx[i][0]); assert len(g) == 12, len(g)
    ordem = [i for l in range(3) for i in sorted(g[l*4:l*4+4], key=lambda i: cx[i][1])]
    for nome, i in zip(F[f], ordem):
        y, x = ob[i]; s = np.s_[max(0, y.start-10):y.stop+10, max(0, x.start-10):x.stop+10]; C = a[s].copy(); dd = dist(C, fundo)
        al = np.clip((dd-28)/50, 0, 1); solido = nd.binary_opening(al > .5, iterations=2); l2, n2 = nd.label(solido); solido = l2 == 1+int(np.argmax(nd.sum(solido, l2, range(1, n2+1))))
        cheio = nd.binary_fill_holes(solido); furo, nf = nd.label(cheio & ~solido)
        for j in range(1, nf+1):
            if (furo == j).sum() < 60: solido |= furo == j
        al = np.where(nd.binary_erosion(solido, iterations=3), 1, al*nd.binary_dilation(solido, iterations=3)); al = nd.gaussian_filter(al, .6); sangra(C, al); salva(C, al, f'{A}/pecas/{nome}.webp', (760, 900))
