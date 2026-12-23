"""Coleção 2 (oversized): recorta as peças das folhas de fundo salmão e salva em WebP transparente."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from rembg import remove, new_session
AQ = os.path.dirname(os.path.abspath(__file__)); SAI = os.path.join(AQ, '..', 'site', 'assets', 'pecas')
F = {'tops': (3, [0, 712, 1518, 2304], ['camiseta-boxy-cru', 'camiseta-estonada-preta', 'camiseta-estonada-indigo', 'camiseta-boxy-mostarda', 'camiseta-boxy-marrom', 'moletom-capuz-mescla', 'moletom-careca-petroleo', 'jaqueta-jeans-claro', 'camisa-aberta-listras']),
     'bottoms': (4, [0, 960, 2304], ['jorts-medio', 'jorts-indigo', 'short-cargo-oliva', 'short-cargo-areia', 'baggy-vintage', 'baggy-indigo', 'baggy-preta', 'baggy-rasgada-gelo'])}
s = new_session('isnet-general-use')
so = sys.argv[1:]  # nomes de peças, ou nada para todas
for f in F:
    n, ys, nomes = F[f]; im = Image.open(f'{AQ}/fotos/{f}.png').convert('RGB'); W = im.width
    for i, nome in enumerate(nomes):
        if so and nome not in so: continue
        c, l = i % n, i // n; y0 = ys[l]+(14 if l else 0)
        q = im.crop((c*W//n+14, y0, (c+1)*W//n-14, ys[l+1]-14))
        folga = 60; a = np.asarray(q)
        fundo = np.median(np.r_[a[:, :30].reshape(-1, 3), a[:, -30:].reshape(-1, 3)], 0)
        tela = Image.new('RGB', (q.width, q.height+folga), tuple(int(v) for v in fundo)); tela.paste(q, (0, folga)); C = np.asarray(tela).astype(np.float32)
        al = np.clip((np.asarray(remove(tela, session=s, only_mask=True)).astype(np.float32)/255-.12)/.76, 0, 1)
        d = nd.gaussian_filter(np.abs(C-fundo).max(2), .8); claro = nome.endswith(('cru', 'areia', 'listras', 'gelo'))
        if claro: al = np.maximum(al, nd.gaussian_filter(nd.binary_erosion(nd.binary_fill_holes(al > .5), iterations=5).astype(np.float32), 1) if nome.endswith(('cru', 'listras')) else 0)
        else: al = np.maximum(al, np.clip((d-60)/30, 0, 1)*nd.binary_dilation(al > .5, iterations=14))
        if f == 'bottoms': al *= np.clip((d-14)/14, 0, 1)  # vão entre as pernas
        if nome.endswith(('areia', 'listras')):  # tons claros: separa pela diferença vermelho-verde do fundo
            rg = nd.gaussian_filter(C[..., 0]-C[..., 1], .8); al = np.clip(((fundo[0]-fundo[1])-rg-16)/16, 0, 1)
            furo = nd.binary_fill_holes(al > .5) & ~(al > .5); lf, kf = nd.label(furo); tf = nd.sum(furo, lf, range(1, kf+1)) if kf else []
            for j, v in enumerate(tf): al[lf == j+1] = 1 if v < 6000 else al[lf == j+1]
        if nome.endswith('areia'):  # quase da cor do fundo: fecha os buracos e fica só com a silhueta
            m = nd.binary_opening(al > .35, iterations=2); m = nd.binary_erosion(np.pad(nd.binary_dilation(np.pad(m, 12), iterations=9), 0), iterations=9)[12:-12, 12:-12]
            al = np.clip(nd.gaussian_filter(nd.binary_erosion(nd.binary_fill_holes(m), iterations=1).astype(np.float32), 1.4)*1.6-.3, 0, 1)
            h, w = al.shape; al[int(.6*h):, int(.4*w):int(.6*w)] *= (rg < fundo[0]-fundo[1]-14)[int(.6*h):, int(.4*w):int(.6*w)]
        lb, k = nd.label(al > .3); t = nd.sum(al, lb, range(1, k+1)); al *= nd.binary_dilation(lb == 1+int(np.argmax(t)), iterations=3)
        dentro = nd.binary_erosion(al > .97, iterations=3); ix = nd.distance_transform_edt(~dentro, return_distances=False, return_indices=True)
        per = ~dentro; C[per] = C[ix[0][per], ix[1][per]]
        if nome.startswith('jorts'):  # fio desfiado sem o rosa do fundo
            y = np.where((al > .3).any(1))[0]; h = C[int(y[-1]-.16*(y[-1]-y[0])):]; m = h[..., 0] > h[..., 2]+4
            if 'indigo' in nome: m &= h[..., 1] < h[..., 2]+22
            h[m] = np.clip(h[m].mean(1, keepdims=True)*[1.0, 1.02, 1.06], 0, 255)
        r = Image.fromarray(np.dstack([np.clip(C, 0, 255), al*255]).astype(np.uint8), 'RGBA')
        r = r.crop(r.getchannel('A').point(lambda v: 255*(v > 30)).getbbox()); r.thumbnail((760, 940), Image.LANCZOS)
        r.save(f'{SAI}/{nome}.webp', quality=84, method=6); print(nome, r.size)
