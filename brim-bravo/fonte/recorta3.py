"""Coleção 3 (básicos premium): folhas de fundo menta e o modelo do banner."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from rembg import remove, new_session
AQ = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(AQ, '..', 'site', 'assets')
F = {'cima3': ['camiseta-over-preta', 'camiseta-over-branca', 'camiseta-over-mescla', 'camiseta-over-marinho', 'camiseta-over-militar', 'manga-longa-preta', 'polo-longa-preta', 'camisa-larga-branca', 'overshirt-preta', 'corta-vento-preto', 'moletom-ziper-grafite', 'camisa-aberta-preta'],
     'baixo3': ['jeans-reto-preto', 'jeans-reto-azul', 'calca-cargo-preta', 'calca-cargo-pedra', 'jogger-preta', 'jogger-mescla', 'alfaiataria-preta', 'chino-marinho', 'short-cargo-preto', 'short-cargo-caqui', 'short-jeans-azul', 'short-moletom-mescla'],
     'novas1': ['polo-branca', 'polo-preta', 'polo-mescla', 'polo-vinho', 'blazer-preto', 'blazer-cinza', 'blazer-bege', 'jaqueta-couro-preta', 'jaqueta-bomber-preta', 'jaqueta-puffer-marinho', 'corta-vento-cinza', 'corta-vento-marinho'],
     'novas2': ['camisa-oxford-azul', 'camisa-social-preta', 'camisa-listrada-marinho', 'camisa-jeans-escura', 'moletom-capuz-preto', 'moletom-capuz-marinho', 'moletom-careca-bege', 'moletom-careca-preto', 'overshirt-bege', 'overshirt-grafite', 'manga-longa-branca', 'camiseta-marinho'],
     'novas3': ['jeans-reto-cinza', 'alfaiataria-bege', 'jogger-marinho', 'chino-grafite', 'bermuda-preta', 'bermuda-marinho', 'short-moletom-preto', 'short-jeans-preto', 'tenis-preto', 'tenis-cinza', 'mocassim-marrom', 'bota-preta']}
def sangra(C, al):  # a borda pega a cor de dentro, sem o fundo
    dentro = nd.binary_erosion(al > .97, iterations=3); ix = nd.distance_transform_edt(~dentro, return_distances=False, return_indices=True); per = ~dentro; C[per] = C[ix[0][per], ix[1][per]]
def salva(C, al, f, tam, q=86):
    r = Image.fromarray(np.dstack([np.clip(C, 0, 255), al*255]).astype(np.uint8), 'RGBA'); r = r.crop(r.getchannel('A').point(lambda v: 255*(v > 30)).getbbox()); r.thumbnail(tam, Image.LANCZOS); r.save(f, quality=q, method=6); print(os.path.basename(f), r.size)
def dist(a, fundo):  # longe do fundo em valor OU no tom de verde dele (peças brancas, cinza e azul claro)
    d = np.abs(a-fundo).max(2); v, w = a[..., 1]-a[..., 0], a[..., 1]-a[..., 2]; V, W = fundo[1]-fundo[0], fundo[1]-fundo[2]
    return np.maximum(d, np.hypot(v-V, w-W)/np.hypot(V, W)*110)
for f in sys.argv[1:]:
    im = Image.open(f'{AQ}/fotos/{f}.png').convert('RGB'); W, H = im.size
    if f == 'modelo':
        C = np.asarray(im).astype(np.float32); al = np.asarray(remove(im, session=new_session('isnet-general-use'), only_mask=True)).astype(np.float32)/255; al = np.clip((al-.1)/.8, 0, 1)
        b = (al > .03) & (al < .97); fundo = np.median(C[:60], (0, 1)); C[b] = np.clip((C[b]-fundo*(1-al[b])[:, None])/np.maximum(al[b], .25)[:, None], 0, 255); salva(C, al, f'{A}/modelo.webp', (1500, 1700), 84); continue
    a = np.asarray(im).astype(np.float32); fundo = np.median(a[:30].reshape(-1, 3), 0)
    d = nd.gaussian_filter(dist(a, fundo), 1); lb, k = nd.label(nd.binary_opening(d > 45, iterations=3)); ids = range(1, k+1); cx = nd.center_of_mass(np.ones_like(d), lb, ids); tam = nd.sum(np.ones_like(d), lb, ids); ob = nd.find_objects(lb)
    so = os.environ.get('SO', '').split()  # SO="nome nome": recorta só essas
    for c, nome in enumerate(F[f]):  # cada peça (ou par de calçados) é a soma das partes que caem na célula dela
        if so and nome not in so: continue
        g = [i for i in range(k) if tam[i] > 20000 and int(cx[i][0]*3/H) == c//4 and int(cx[i][1]*4/W) == c % 4]; assert g, nome
        y = slice(min(ob[i][0].start for i in g), max(ob[i][0].stop for i in g)); x = slice(min(ob[i][1].start for i in g), max(ob[i][1].stop for i in g))
        s = np.s_[max(0, y.start-10):y.stop+10, max(0, x.start-10):x.stop+10]; C = a[s].copy(); dd = dist(C, fundo)
        al = np.clip((dd-28)/50, 0, 1); solido = nd.binary_opening(al > .5, iterations=2); l2, n2 = nd.label(solido); ar = nd.sum(solido, l2, range(1, n2+1)); solido = np.isin(l2, 1+np.flatnonzero(ar > ar.max()*.3))
        if np.median(C[solido].mean(1)) < 200:  # halo claro esverdeado nos vãos entre braço e corpo: é fundo
            halo = (C[..., 1] > C[..., 0]+10) & (C[..., 1] > C[..., 2]+4) & (C.mean(2) > 165); al[halo] = 0; solido &= ~halo
        if np.median(C[solido].mean(1)) < 110:  # risco branco colado na borda de peça escura também é halo
            cl, nc = nd.label(C.mean(2) > 185); fora = nd.binary_dilation(~solido, iterations=3); toca = np.setdiff1d(np.unique(cl[fora]), 0); risco = nd.binary_dilation(np.isin(cl, toca), iterations=2); al[risco] = 0; solido &= ~risco
        if nome.split('-')[0] in ('tenis', 'mocassim', 'bota'):  # sombra do chão: mesmo tom do fundo, só mais escura
            soma = C.sum(2)+1; tb = (fundo[1]-fundo[0])/fundo.sum(); sombra = ((C[..., 1]-C[..., 0])/soma > tb*.45) & (soma > 130); sombra = nd.binary_dilation(nd.binary_opening(sombra, iterations=1), iterations=2); al[sombra] = 0; solido &= ~sombra; solido = nd.binary_opening(solido, iterations=3)
        if nome == 'camisa-listrada-marinho':  # listra branca some no fundo claro: silhueta pela rede
            al = np.clip((np.asarray(remove(Image.fromarray(C.astype(np.uint8)), session=new_session('isnet-general-use'), only_mask=True)).astype(np.float32)/255-.15)/.7, 0, 1); solido = al > .5
        cheio = nd.binary_fill_holes(solido); furo, nf = nd.label(cheio & ~solido)
        for j in range(1, nf+1):
            if (furo == j).sum() < 60: solido |= furo == j
        al = np.where(nd.binary_erosion(solido, iterations=3), 1, al*nd.binary_dilation(solido, iterations=3)); al = nd.gaussian_filter(al, .6)
        if nome.split('-')[0] in ('tenis', 'mocassim', 'bota'): al = np.clip((nd.gaussian_filter(solido.astype(np.float32), 5)-.5)*6+.5, 0, 1)  # contorno liso
        sangra(C, al)
        if nome == 'chino-grafite': C = C.mean(2, keepdims=True)*np.float32([1.02, 1, 1.02])  # tira o verde que o fundo refletiu
        salva(C, al, f'{A}/pecas/{nome}.webp', (760, 900))
