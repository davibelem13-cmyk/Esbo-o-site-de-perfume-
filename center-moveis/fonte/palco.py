# Fotos do palco interativo, em estúdio escuro. python palco.py pasta geladeira|fogao|tv [amostras] [escala] [quadros: 0,5,10]
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pecas as P, eletros as E, bpy
import numpy as np
out, q = sys.argv[1:3]; am = int(sys.argv[3]) if len(sys.argv) > 3 else 64; esc = float(sys.argv[4]) if len(sys.argv) > 4 else 1; so = [int(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
N = 20; TV = (43, 50, 55, 65, 75)
def estudio(prof=1.5):
    ch = P.liso('chao', '#20282a', .24, 0); pa = P.liso('parede', '#3b4648', .85); P.caixa((14, 14, .02), (0, 0, -.01), ch, 0); P.caixa((14, .05, 7), (0, prof, 3.5), pa, 0); P.mundo('#8fa3ab', .12)
def foto(n):
    S = P.S; P.cycles(am, .04); S.render.filepath = f'{out}/{n}.png'; bpy.ops.render.render(write_still=True); print('FOTO', n, flush=True)
def tela(arq):
    """imagem da TV: dunas ao anoitecer, desenhadas por conta"""
    h, w = 540, 960; y, x = np.mgrid[0:h, 0:w]; u = x / w; v = y / h; f = lambda a, b, t: np.array(a)[None, None] * (1 - t[..., None]) + np.array(b)[None, None] * t[..., None]
    im = f((.05, .09, .22), (.98, .52, .28), np.clip(v / .62, 0, 1) ** 1.7); r = np.hypot((u - .66) * 16 / 9, v - .43); im += np.exp(-(r / .2) ** 2)[..., None] * np.array((.5, .28, .12)); im = np.where((r < .062)[..., None], np.array((1., .9, .7)), im)
    for b, a, k, p, c1, c2 in ((.52, .05, 3.1, .4, (.55, .2, .24), (.3, .1, .2)), (.62, .07, 2.2, 2.1, (.62, .24, .16), (.2, .06, .13)), (.75, .1, 1.5, 4.2, (.7, .3, .14), (.1, .03, .08))):
        l = b + a * np.sin(u * k * 2.2 + p) + a * .35 * np.sin(u * k * 5.3 + p * 2); s = np.clip((v - l) / .28, 0, 1); luz = .5 + .5 * np.cos(u * k * 2.2 + p); m = v > l; im = np.where(m[..., None], f(c1, c2, np.clip(s + .55 * (1 - luz), 0, 1)), im)
    from PIL import Image; Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(arq)
if q == 'geladeira':
    for i in so or range(N + 1):
        t = i / N; P.inicia(); E.geladeira('inox', t); estudio()
        P.luz((-2.6, -1.6, 2.6), (0, 0, 1), (.7, 2.4), 120, (.9, .96, 1)); P.luz((2.8, -.6, 1.8), (0, 0, 1), (.4, 2.6), 90, (1, .93, .84)); P.luz((0, .9, 3.2), (0, 0, 1.6), (2.4, .4), 60); P.luz((.4, -4.4, 2.4), (0, 0, .9), (2.6, 1.6), 34)
        l = P.luz((0, -.05, 1.76), (0, .05, .7), (.5, .3), 9 * min(1, t * 3), (1, .93, .82)) if t else None
        P.camera((-.75, -5.2, 1.42), (0, 0, .93), 62, int(960 * esc), int(1160 * esc)); foto(f'g{i:02d}')
elif q == 'fogao':
    for i in so or range(-1, 6):
        P.inicia(); E.fogao('inox', (i,) if 0 <= i < 5 else (), i == 5); estudio(.9); k = .45
        P.luz((-1.5, -.4, 2.1), (0, 0, .9), (.5, 1.6), 70 * k, (.9, .96, 1)); P.luz((1.6, -.2, 1.7), (0, 0, .8), (.4, 1.8), 64 * k, (1, .93, .84)); P.luz((0, .6, 2.3), (0, 0, .9), (1.6, .3), 26 * k); P.luz((0, -2.6, 1.6), (0, 0, .6), (1.6, 1), 44 * k)
        P.camera((-.42, -1.95, 1.78), (0, -.04, .66), 50, int(960 * esc), int(1160 * esc)); foto(f'f{i + 1}')
elif q == 'tv':
    tela('/tmp/tela.png')
    for i in so or range(len(TV)):
        P.inicia(); r = P.peca('rack', 'vinho', 'nogueira'); r.location = (0, .0, 0); b = bpy.data.objects.new('b', None); antes = set(P.S.objects); E.tv(TV[i], '/tmp/tela.png', False, 1.27 - TV[i] * .0254 * .245)
        for o in set(P.S.objects) - antes: o.location.y += .15
        estudio(.22); P.vaso((-.72, 0, .54), '#d8d3c8', 1.25); P.livros(.5, 0, .54, 7, 5)
        P.luz((-2.4, -1.4, 2.7), (0, 0, .6), (.6, 1.2), 85, (1, .9, .78)); P.luz((2.6, -2.2, 2.4), (0, 0, 1), (.8, 1.6), 62, (.86, .94, 1)); P.luz((0, .02, .57), (0, .2, 1.4), (1.6, .05), 5, (1, .8, .58))
        P.camera((-.5, -4.3, 1.25), (0, 0, .93), 44, int(1280 * esc), int(1160 * esc)); foto(f't{TV[i]}')
elif q == 'sofa':
    for c in ('vinho', 'noite', 'areia', 'oliva'):
        P.inicia(); P._alm.clear(); P.peca('sofa3', c, 'nogueira', giro=math.radians(-14)); estudio(1.4)
        P.luz((-2.6, -1.8, 2.7), (0, 0, .4), (1, 1.6), 130, (1, .93, .84)); P.luz((2.8, -1, 2), (0, 0, .4), (.5, 2), 70, (.86, .94, 1)); P.luz((0, 1.1, 2.6), (0, 0, .5), (2.4, .4), 60)
        P.camera((-.3, -4.6, 1.5), (0, 0, .5), 46, int(1280 * esc), int(1160 * esc)); foto('s-' + c)
