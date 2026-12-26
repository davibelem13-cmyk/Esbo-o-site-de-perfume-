# Eletrodomésticos da loja modelados por código (Blender). Medidas em metros. Chão em z = 0, frente em -y.
import math, bpy, bmesh
import pecas as P
from pecas import caixa, disco, torno, liso, obj, lin
ACAB = dict(inox=('#a9acae', .3, 1.), preto=('#141517', .22, .55), branco=('#eceeee', .22, 0.), grafite=('#4a4d51', .3, .9))
def chapa(c):
    """metal escovado: o risco vertical vem de um ruído esticado"""
    n = 'chapa-' + c
    if n in P._mats: return P._mats[n]
    cor, rug, met = ACAB[c]; m, t, b = P.nos(n); b.inputs['Base Color'].default_value = lin(cor); b.inputs['Metallic'].default_value = met; b.inputs['Roughness'].default_value = rug
    if met > .7:
        L = t.links.new; tc = P.liga(t, 'ShaderNodeTexCoord'); mp = P.liga(t, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3, 3, 900); L(tc.outputs['Object'], mp.inputs['Vector'])
        r = P.liga(t, 'ShaderNodeTexNoise', Scale=1., Detail=2.); L(mp.outputs[0], r.inputs['Vector']); k = P.liga(t, 'ShaderNodeMapRange'); L(r.outputs['Fac'], k.inputs['Value']); k.inputs['To Min'].default_value = rug - .07; k.inputs['To Max'].default_value = rug + .1; L(k.outputs[0], b.inputs['Roughness'])
    P._mats[n] = m; return m
def brilho(nome, cor, f):
    if nome in P._mats: return P._mats[nome]
    m, t, b = P.nos(nome); b.inputs['Base Color'].default_value = lin('#000000'); b.inputs['Emission Color'].default_value = lin(cor); b.inputs['Emission Strength'].default_value = f; P._mats[nome] = m; return m
def vidro(nome='vidro', cor='#ffffff', rug=.02):
    return liso(nome, cor, rug, 0, Transmission_Weight=1., IOR=1.12)
PRETO = lambda: liso('vidro-preto', '#050506', .06, 0, Coat_Weight=1.)
BORR = lambda: liso('borracha', '#1b1c1e', .6)
CROMO = lambda: liso('cromo', '#d5d8da', .14, 1)
def giro(pai_loc, ang, objs):
    """porta: junta os objetos num eixo vertical na dobradiça e gira"""
    e = bpy.data.objects.new('eixo', None); P.S.collection.objects.link(e); e.location = pai_loc; bpy.context.view_layer.update()
    for o in objs: o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
    e.rotation_euler = (0, 0, ang); return e
def geladeira(ac='inox', ab=0.):
    """french door: duas portas em cima, gavetão embaixo. ab = 0 fechada, 1 aberta"""
    L, D, H = .84, .68, 1.83; m = chapa(ac); lado = liso('lateral' + ac, {'inox': '#6d7073', 'preto': '#141517', 'branco': '#e4e6e6', 'grafite': '#3b3e41'}[ac], .35, .3)
    dentro = liso('dentro', '#f3f5f6', .3); e = .035; zf = .68; yf = -D / 2 + .07; fundo = D / 2 - .05
    caixa((L, .03, H - .05), (0, D / 2 - .02, H / 2 + .01), lado, .004)
    for s in (-1, 1): caixa((e, D - .07, H - .05), (s * (L / 2 - e / 2), .035, H / 2 + .01), lado, .004); caixa((.006, D - .12, H - zf - .1), (s * (L / 2 - e - .002), .04, (H + zf) / 2), dentro, .001)
    caixa((L, D - .07, e), (0, .035, H - e / 2 - .015), lado, .004); caixa((L - .06, D - .1, .006), (0, .04, H - e - .02), dentro, .001)
    caixa((L - .02, D - .07, .05), (0, .035, zf - .03), dentro, .004); caixa((L - 2 * e, .01, H - zf), (0, fundo, (H + zf) / 2 - .02), dentro, .002); caixa((L - .04, D - .1, zf - .1), (0, .04, zf / 2), lado, .004)
    caixa((L - .06, .03, .06), (0, yf + .02, .04), BORR(), .004)
    luzm = brilho('led', '#fff4e2', 9.); caixa((L - .25, .012, .008), (0, yf + .05, H - e - .026), luzm, .002); caixa((.012, .008, .8), (0, fundo - .008, 1.25), luzm, .002)
    vd = liso('prateleira', '#dcecf0', .04, 0, Transmission_Weight=.85, IOR=1.1)
    for z in (1.02, 1.28, 1.53): caixa((L - 2 * e - .01, D - .19, .007), (0, .06, z), vd, .002); caixa((L - 2 * e - .01, .014, .016), (0, .06 - (D - .19) / 2, z), CROMO(), .003)
    for s in (-1, 1): caixa(((L - 2 * e) / 2 - .012, D - .2, .22), (s * (L - 2 * e) / 4, .06, .83), liso('gaveta', '#e6f0f3', .1, 0, Transmission_Weight=.75, IOR=1.05), .012)
    if ab > .001: comida(L)
    # portas
    w = L / 2 - .003; hp = H - zf - .012; zc = zf + hp / 2 + .004
    for s in (-1, 1):
        px = s * (L / 2 - w / 2); o = [caixa((w, .058, hp), (px, yf - .042, zc), m, .012, 4), caixa((w - .05, .02, hp - .05), (px, yf - .008, zc), dentro, .006), caixa((w - .03, .008, hp - .03), (px, yf - .012, zc), BORR(), .003)]
        o += [caixa((.018, .02, hp * .62), (s * .035, yf - .105, zc - .02), CROMO() if ac != 'preto' else chapa('grafite'), .007, 4)] + [caixa((.012, .04, .016), (s * .035, yf - .085, zc - .02 + k * hp * .28), CROMO(), .004) for k in (-1, 1)]
        for i, z in enumerate((.86, 1.17, 1.47)):
            o += [caixa((w - .08, .085, .006), (px, yf + .044, z), dentro, .002), caixa((w - .08, .005, .07), (px, yf + .086, z + .035), vd, .002)]
            if ab > .001:
                cs = [('#2f6b3a', .034, .24), ('#c8752a', .032, .2), ('#e9e4d6', .036, .22), ('#7b1f2a', .03, .19), ('#d8b24a', .033, .17), ('#8fb7c9', .034, .23)]
                for k in range(3): c, r, h = cs[(i * 2 + k + (s > 0)) % 6]; o.append(garrafa((px + (k - 1) * .095, yf + .044, z + .004), c, r, h))
        giro((s * L / 2, yf - .015, 0), s * math.radians(108) * ab, o)
    caixa((L - .004, .058, zf - .1), (0, yf - .042, zf / 2 + .035), m, .012, 4); caixa((L * .6, .02, .018), (0, yf - .105, zf - .085), CROMO() if ac != 'preto' else chapa('grafite'), .007, 4)
    for k in (-1, 1): caixa((.016, .04, .012), (k * L * .27, yf - .085, zf - .085), CROMO(), .004)
def garrafa(loc, c, r, h):
    return torno([(0, 0), (r * .9, 0), (r, .006), (r, h * .62), (r * .85, h * .72), (r * .38, h * .82), (r * .38, h * .93), (r * .48, h * .935), (r * .48, h), (0, h)], loc, liso('gar' + c, c, .12, 0, Coat_Weight=.6), 32, 'garrafa')
def comida(L):
    import random; r = random.Random(4)
    fr = lambda x, y, z, R, c: torno([(0, 0)] + [(R * math.sin(a), R - R * math.cos(a)) for a in [math.pi * k / 14 for k in range(1, 14)]] + [(0, 2 * R * .97)], (x, y, z), liso('fr' + c, c, .35), 28, 'fruta')
    for x, c in ((-.3, '#b3202a'), (-.22, '#c33a2a'), (-.26, '#a8242c')): fr(x, .0 if x != -.26 else .08, .735, .038, c)
    for x in (.12, .2, .28): fr(x, .02, .735, .04, '#e08a1e'); fr(x + .03, .1, .735, .036, '#7ea23a')
    z = 1.027; torno([(0, 0), (.06, 0), (.11, .07), (.105, .07), (.055, .008), (0, .008)], (-.2, .04, z), liso('lou', '#f4f1ea', .2), 48)
    for i in range(7): fr(-.2 + .05 * math.cos(i), .04 + .05 * math.sin(i), z + .025 + .008 * (i % 2), .026, '#6fa03a' if i % 3 else '#c23b2c')
    caixa((.2, .14, .08), (.1, .04, z + .042), vidro('pote'), .012); caixa((.18, .12, .05), (.1, .04, z + .03), liso('arroz', '#efe3c4', .8), .02); caixa((.205, .145, .014), (.1, .04, z + .088), liso('tampa', '#3d6a78', .4), .005)
    garrafa((.29, .02, z), '#e9e4d6', .042, .2)
    z = 1.287; caixa((.09, .09, .19), (-.27, .04, z + .1), liso('leite', '#f7f7f5', .4), .006); caixa((.092, .092, .06), (-.27, .04, z + .08), liso('leite2', '#2b6ca3', .4), .006)
    garrafa((-.15, .05, z), '#7b1f2a', .036, .21); garrafa((-.07, .05, z), '#2f6b3a', .034, .22); torno([(0, 0), (.09, 0), (.1, .008), (.1, .012), (0, .012)], (.17, .04, z), liso('lou', '#f4f1ea', .2), 64); torno([(0, .012), (.08, .012), (.082, .07), (.075, .078), (0, .078)], (.17, .04, z), liso('bolo', '#6b3a22', .7), 64)
    for i in range(6): fr(.17 + .055 * math.cos(i * 1.047), .04 + .055 * math.sin(i * 1.047), z + .076, .013, '#b3202a')
    z = 1.537
    for i, c in enumerate(('#d8b24a', '#7b1f2a', '#8fb7c9', '#c8752a', '#e9e4d6')): torno([(0, 0), (.036, 0), (.04, .01), (.04, .09), (.034, .1), (0, .1)], (-.28 + i * .12, .04, z), liso('pote' + c, c, .15, 0, Coat_Weight=.6), 40); disco(.038, .02, (-.28 + i * .12, .04, z + .11), CROMO(), .004)
BOCAS = [(-.19, -.13, .05), (.19, -.13, .042), (-.19, .14, .042), (.19, .14, .05), (0, .005, .062)]
def fogao(ac='inox', acesas=(), forno=False):
    """fogão de piso com 5 bocas, mesa de vidro e forno"""
    L, D, H = .76, .62, .90; m = chapa(ac); f = -D / 2
    caixa((L, D - .05, H - .13), (0, .025, H / 2 + .02), liso('lateralf', '#2a2b2d', .4, .3), .006); caixa((L - .04, D - .1, .1), (0, .04, .05), BORR(), .004)
    caixa((L, D, .012), (0, 0, H - .012), PRETO(), .005, 4); caixa((L + .004, D + .004, .012), (0, 0, H - .024), CROMO(), .004)
    for i, (x, y, r) in enumerate(BOCAS):
        z = H - .006; disco(r * 1.35, .006, (x, y, z + .003), CROMO(), .002); disco(r, .016, (x, y, z + .012), liso('queim', '#8d8f91', .4, 1), .003); disco(r * .82, .01, (x, y, z + .025), liso('tampab', '#101112', .45, .3), .003)
        fe = liso('ferro', '#111214', .55, .3)
        for a in range(4): q = math.pi / 4 + a * math.pi / 2; caixa((.085, .01, .012), (x + math.cos(q) * (r + .045), y + math.sin(q) * (r + .045), z + .043), fe, .003, rot=(0, 0, q)); caixa((.01, .01, .04), (x + math.cos(q) * (r + .083), y + math.sin(q) * (r + .083), z + .022), fe, .003, rot=(0, 0, q))
        if i in acesas:
            for k in range(34):
                q = 2 * math.pi * k / 34; h = .03 + .006 * math.sin(k * 2.7); torno([(0, 0), (.0042, .004), (.0045, .011), (.0024, h * .7), (0, h)], (x + math.cos(q) * (r + .005), y + math.sin(q) * (r + .005), z + .012), brilho('fogo', '#2f6dff', 14.), 8, 'chama').rotation_euler = (math.sin(q) * -.5, math.cos(q) * .5, 0)
            l = bpy.data.lights.new('b', 'POINT'); l.energy = .9; l.color = (.25, .45, 1); l.shadow_soft_size = r; o = bpy.data.objects.new('b', l); o.location = (x, y, z + .06); P.S.collection.objects.link(o)
    caixa((L, .03, .1), (0, f + .012, H - .085), m, .006, 4)
    for i in range(6):
        x = (i - 2.5) * .105 + (.0 if i < 3 else .0); k = torno([(0, .034), (.016, .034), (.019, .031), (.021, .004), (.025, 0), (0, 0)], (x, f - .003, H - .085), CROMO(), 48, 'botao'); k.rotation_euler = (math.pi / 2, 0, 0); caixa((.003, .003, .012), (x, f - .038, H - .075), BORR(), .001)
    caixa((L - .006, .035, .56), (0, f + .01, .455), m, .008, 4); caixa((L - .15, .008, .33), (0, f - .008, .46), PRETO() if not forno else liso('vf', '#30201a', .05, 0, Transmission_Weight=.8, IOR=1.05), .014, 4)
    if forno: caixa((L - .17, .004, .3), (0, f - .003, .46), brilho('forno', '#ff9a3c', 1.4), .002)
    caixa((L - .1, .018, .018), (0, f - .06, .69), CROMO(), .008, 4)
    for s in (-1, 1): caixa((.016, .05, .014), (s * (L / 2 - .09), f - .035, .69), CROMO(), .004); disco(.018, .02, (s * (L / 2 - .06), -.2, .01), BORR(), .002); disco(.018, .02, (s * (L / 2 - .06), .22, .01), BORR(), .002)
def tv(pol=55, imagem=None, pe_=True, z0=.0):
    L = pol * .0254 * .8716 + .012; H = pol * .0254 * .4903 + .016; b = .07 if pe_ else 0; z = z0 + b + H / 2
    caixa((L, .018, H), (0, .004, z), liso('corpotv', '#17181a', .35, .7), .003); caixa((L * .6, .04, H * .5), (0, .03, z - H * .15), liso('corpotv', '#17181a', .35, .7), .01)
    if imagem:
        me = bpy.data.meshes.new('tela'); w, h = L / 2 - .004, H / 2 - .004; me.from_pydata([(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
        m, t, bs = P.nos('tela'); im = t.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(imagem); bs.inputs['Base Color'].default_value = (0, 0, 0, 1); bs.inputs['Roughness'].default_value = .08; t.links.new(im.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1.1; obj('tela', me, m, (0, -.0062, z), suave=False)
    else: caixa((L - .008, .002, H - .008), (0, -.0055, z), PRETO(), .0005)
    if pe_:
        for s in (-1, 1): caixa((.02, .24, .008), (s * L * .36, .0, z0 + .004), liso('corpotv', '#17181a', .35, .7), .003); caixa((.016, .02, b), (s * L * .36, .008, z0 + b / 2), liso('corpotv', '#17181a', .35, .7), .003)
def lavadora(ac='branco'):
    L, D, H = .60, .60, .85; m = chapa(ac); f = -D / 2; caixa((L, D, H - .015), (0, 0, H / 2 + .0075), m, .014, 4); caixa((L - .02, .006, .115), (0, f - .001, H - .08), PRETO() if ac != 'branco' else liso('painelb', '#dfe2e3', .2), .006)
    def anel(r0, r1, y0, y1, mat): o = torno([(r0, 0), (r0 + .006, y1), (r1 - .012, y1), (r1, y1 * .4), (r1, 0)], (0, f - y0, .43), mat, 96, 'anel'); o.rotation_euler = (math.pi / 2, 0, 0); return o
    anel(.155, .225, 0, .035, CROMO()); anel(.14, .172, .012, .04, liso('aro', '#1a1b1d', .25, .4))
    o = torno([(0, .02), (.06, .018), (.11, .008), (.15, -.0), (.15, -.01), (0, -.01)], (0, f - .025, .43), PRETO(), 96, 'visor'); o.rotation_euler = (math.pi / 2, 0, 0)
    k = torno([(0, .03), (.026, .03), (.03, .026), (.032, 0), (0, 0)], (0, f - .003, H - .08), CROMO(), 64, 'botao'); k.rotation_euler = (math.pi / 2, 0, 0); caixa((.13, .003, .045), (.17, f - .004, H - .08), brilho('visorlcd', '#bfe3ff', .6), .002); caixa((.16, .008, .085), (-.19, f - .003, H - .08), m, .005); caixa((.02, .03, .1), (.2, f - .035, .43), CROMO(), .006)
def microondas(ac='inox'):
    L, D, H = .50, .38, .29; m = chapa(ac); f = -D / 2; caixa((L, D - .02, H), (0, .01, H / 2 + .01), m, .008, 4); caixa((L - .13, .012, H - .03), (-.055, f + .006, H / 2 + .01), PRETO(), .008, 4); caixa((.105, .012, H - .03), (.187, f + .006, H / 2 + .01), PRETO(), .008, 4); caixa((.014, .018, H - .08), (.118, f - .02, H / 2 + .01), CROMO(), .006, 4)
    for k in (-1, 1): caixa((.01, .025, .01), (.118, f - .006, H / 2 + .01 + k * .08), CROMO(), .003)
    caixa((.07, .002, .026), (.187, f - .001, H - .04), brilho('visorlcd', '#bfe3ff', .6), .001); k = torno([(0, .018), (.02, .018), (.023, .015), (.024, 0), (0, 0)], (.187, f, .075), CROMO(), 48, 'botao'); k.rotation_euler = (math.pi / 2, 0, 0)
    for i in range(3):
        for j in range(3): caixa((.018, .002, .01), (.163 + i * .024, f - .001, .13 + j * .025), liso('tecla', '#54575b', .4), .001)
def ar(ac='branco'):
    L, D, H = .85, .2, .29; m = chapa(ac); caixa((L, D, H), (0, 0, H / 2), m, .035, 6); caixa((L - .06, .05, .012), (0, -D / 2 + .03, .035), liso('fresta', '#25272a', .4), .003); caixa((L - .06, .06, .006), (0, -D / 2 + .012, .03), m, .002, rot=(math.radians(-28), 0, 0)); caixa((.05, .002, .018), (L / 2 - .12, -D / 2 - .0005, .16), brilho('visorlcd', '#bfe3ff', .6), .0005)
FAZ = dict(geladeira=geladeira, fogao=fogao, lavadora=lavadora, microondas=microondas, ar=ar, tv=lambda ac, **k: tv(**k))
