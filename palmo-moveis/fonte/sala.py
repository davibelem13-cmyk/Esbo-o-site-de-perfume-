# A sala da abertura: vazia, os móveis chegam um a um. python sala.py pasta modo(pc|cel) amostras escala [etapas | final:cor:dia|noite | pontos]
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pecas as P, bpy, bmesh
from mathutils import Vector, noise
out, modo, am, esc = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4]); q = sys.argv[5]
COR, NOITE = 'vinho', False
if q.startswith('final:'): _, COR, h = q.split(':'); NOITE = h == 'noite'
if q.startswith('final'): am, esc = 32, esc * .92
S = P.inicia(); P.cycles(am); cel = modo == 'cel'
parede = P.liso('parede', '#b9cbd4', .9); branco = P.liso('rodape', '#eef1f1', .5)
Y = 1.35
P.caixa((14, .1, 9), (0, Y + .05, 4.5), parede, 0); P.caixa((14, .018, .12), (0, Y - .009, .06), branco, .004)
# assoalho em tábuas
r = random.Random(4); y = Y - .01; i = 0
while y > -4.6:
    x = -5 - r.random() * 1.6
    while x < 5:
        L = r.uniform(1.2, 2.2); P.caixa((L - .002, .138, .02), (x + L / 2, y - .07, -.01), P.madeira('freijo', 0), .0015, 1); x += L
    y -= .14
P.caixa((14, 9, .02), (0, -1.5, -.035), P.liso('vao', '#4a3018', 1), 0)
# janela fora do quadro: a luz do sol entra em quadros pela esquerda
X = -4.2 if not cel else -3.2
def bloqueio(t, l):
    o = P.caixa(t, l, P.liso('fora', '#dfe5e7', .9), 0); o.visible_camera = False
jx, jz = (-.55, 1.62) if not cel else (-.35, 1.70)  # centro da janela (y, z); 1,9 x 1,7 m com quatro vidros
bloqueio((.08, 12, jz - .85), (X, 0, (jz - .85) / 2)); bloqueio((.08, 12, 7), (X, 0, jz + .85 + 3.5)); bloqueio((.08, 6, 1.7), (X, jx + .95 + 3, jz)); bloqueio((.08, 6, 1.7), (X, jx - .95 - 3, jz))
bloqueio((.05, .05, 1.7), (X, jx, jz)); bloqueio((.05, 1.9, .05), (X, jx, jz + .1))
sol = bpy.data.lights.new('sol', 'SUN'); sol.energy = 7.5; sol.color = (1, .86, .70); sol.angle = math.radians(.9); so = bpy.data.objects.new('sol', sol); S.collection.objects.link(so)
so.rotation_euler = Vector((2.6, 1.05, -.62)).to_track_quat('-Z', 'Y').to_euler()
ceu = P.luz((0.5, -4.8, 3.6), (0, .6, .7), (5, 3), 150, (.93, .97, 1)); P.mundo('#e4edf1', .62)
def grupo(f, nome):
    a = set(S.objects); f(); e = bpy.data.objects.new(nome, None); S.collection.objects.link(e)
    for o in set(S.objects) - a - {e}:
        if o.parent is None: o.parent = e
    return e
def tapete():
    bm = bmesh.new(); W, D = 2.9, 1.9; nx, ny = 90, 60; g = [[bm.verts.new(((i / nx - .5) * W, (j / ny - .5) * D, .014 + .002 * noise.noise((i * .2, j * .2, 0)))) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o = P.obj('tapete', me, P.tecido('#d9d2c3', 170)); k = o.modifiers.new('s', 'SOLIDIFY'); k.thickness = .014
    for s in (-1, 1): P.caixa((.05, D - .02, .004), (s * (W / 2 - .16), 0, .017), P.tecido('vinho', 170), .001)
def luminaria():
    m = P.LATAO(); P.disco(.14, .02, (0, 0, .01), P.METAL()); P.pe(0, 0, .02, 1.5, .008, .008, m)
    P.torno([(.13, .3), (.205, 0), (.2, 0), (.126, .3)], (0, 0, 1.36), P.liso('cupula', '#efe7d6', .9, Emission_Color=P.lin('#ffd9a0'), Emission_Strength=.55))
def quadro():
    P.caixa((.72, .03, .96), (0, 0, 0), P.madeira('nogueira', 2), .003); P.caixa((.67, .01, .91), (0, -.013, 0), P.liso('papel', '#f1efe8', .8), 0)
    for x, z, a, b, c in ((-.06, -.12, .36, .36, '#561420'), (.1, .14, .26, .44, '#26384c'), (-.14, .2, .2, .2, '#b48a4a')):
        o = P.disco(.5, .002, (x, -.019 - .001 * a, z), P.liso('t' + c, c, .8), .0005); o.scale = (a, b, 1); o.rotation_euler = (math.pi / 2, 0, 0)
def planta():
    P.torno([(0, 0), (.13, 0), (.16, .05), (.17, .3), (.16, .31), (.15, .3), (.145, .26), (0, .26)], (0, 0, 0), P.liso('barro', '#e2ddd2', .7)); P.disco(.145, .02, (0, 0, .255), P.liso('terra', '#2b211b', 1))
    r = random.Random(11); v = P.liso('folha', '#2f4a2c', .35, Subsurface_Weight=.05); cau = P.liso('caule', '#5b4631', .8)
    for h, n, base in ((1.15, 13, (0, 0)), (.85, 9, (.05, .03))):
        P.pe(base[0], base[1], .25, .25 + h, .008, .012, cau)
        for i in range(n):
            z = .5 + (h - .25) * i / (n - 1); a = i * 2.4 + r.random() * .5; L = r.uniform(.26, .36) * (1 - .25 * i / n); el = math.radians(20 + 45 * i / n + r.uniform(-8, 8)); bm = bmesh.new(); m = 14; ln = []
            for k in range(m + 1):
                t = k / m; w = L * .27 * math.sin(math.pi * min(1, t * .97 + .02) ** .8) + .002; x = L * t; zz = -L * .55 * t * t
                ln.append([bm.verts.new((x, s * w, zz + abs(s) * w * .35)) for s in (-1, -.5, 0, .5, 1)])
            for p, u in zip(ln, ln[1:]):
                for s in range(4): bm.faces.new((p[s], u[s], u[s + 1], p[s + 1]))
            me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); o = P.obj('folha', me, v, (base[0] + .01 * math.cos(a), base[1] + .01 * math.sin(a), z), (0, -el, a)); o.modifiers.new('s', 'SUBSURF').render_levels = 1
def centro():
    P.mesa_centro('nogueira'); P.vaso((.14, .1, .35), '#e8e3d8', .8); P.caixa((.26, .2, .025), (-.1, -.06, .363), P.liso('l1', '#26384c', .6), .003); P.caixa((.22, .17, .022), (-.1, -.06, .387), P.liso('l2', '#d8cbb0', .6), .003)
G = {}
if cel: pos = dict(tapete=(0, .0), sofa=(-.02, .78), centro=(-.1, -.5), luminaria=(1.22, .95), quadro=(-.62, 1.62), planta=(-1.3, .95), polt=(1.35, -.62))
else: pos = dict(tapete=(.25, .0), sofa=(.2, .78), centro=(.1, -.45), luminaria=(1.62, .95), quadro=(.95, 1.72), planta=(-1.28, .95), polt=(1.95, -.35))
G['tapete'] = grupo(tapete, 'tapete'); G['tapete'].location = (*pos['tapete'], 0)
G['sofa'] = P.peca('sofa3', COR, 'nogueira', (*pos['sofa'], .0))
G['luminaria'] = grupo(luminaria, 'luminaria'); G['luminaria'].location = (*pos['luminaria'], 0)
G['quadro'] = grupo(quadro, 'quadro'); G['quadro'].location = (pos['quadro'][0], Y - .017, pos['quadro'][1])
G['planta'] = grupo(planta, 'planta'); G['planta'].location = (*pos['planta'], 0)
G['polt'] = P.peca('poltrona', 'caramelo', 'nogueira', (*pos['polt'], 0), math.radians(-52))
G['centro'] = grupo(centro, 'centro'); G['centro'].location = (*pos['centro'], .016)
if not cel: G['estante'] = P.peca('estante', '', 'nogueira', (-2.12, 1.16, 0))
base = {k: g.location.copy() for k, g in G.items()}
if cel: P.camera((0, -6.3, 1.5), (0, 1, 1.62), 35, int(1080 * esc), int(2160 * esc))
else: P.camera((0, -6.2, 1.40), (0, 1, 1.12), 33, int(1920 * esc), int(1080 * esc))
S.view_settings.exposure = .12
ORDEM = [k for k in ('tapete', 'sofa', 'estante', 'planta', 'quadro', 'luminaria', 'polt', 'centro') if k in G]
def ate(n):  # deixa na sala só os n primeiros móveis
    for i, k in enumerate(ORDEM):
        for o in G[k].children_recursive: o.hide_render = i >= n
if NOITE:
    sol.energy = 0; ceu.data.energy = 9; ceu.data.color = (.45, .6, 1); P.mundo('#31425f', .16); S.view_settings.exposure = .35
    c = bpy.data.materials['cupula'].node_tree.nodes['Principled BSDF']; c.inputs['Emission Strength'].default_value = 3.2
    l = bpy.data.lights.new('lamp', 'POINT'); l.energy = 42; l.color = (1, .66, .34); l.shadow_soft_size = .07; o = bpy.data.objects.new('lamp', l); S.collection.objects.link(o); o.location = (pos['luminaria'][0], pos['luminaria'][1], 1.5)
if q.startswith('final') and COR != 'vinho':  # só o pedaço do sofá; guarda.py junta com a foto do sofá vinho
    r = S.render; r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = (.08, .92, .17, .43) if cel else (.33, .73, .10, .48)
if q.startswith('final'): ate(99); S.render.filepath = f'{out}/{modo}-{COR}-{"noite" if NOITE else "dia"}.png'; bpy.ops.render.render(write_still=True)
elif q == 'pontos':
    from bpy_extras.object_utils import world_to_camera_view as w; import json; bpy.context.view_layer.update()
    def pt(x, y, z): c = w(S, S.camera, Vector((x, y, z))); return [round(c.x * 100, 2), round((1 - c.y) * 100, 2)]
    b = pos; print('PONTOS', modo, json.dumps(dict(sofa=pt(b['sofa'][0], .5, .62), sofaE=pt(b['sofa'][0] - 1.1, .32, .02), sofaD=pt(b['sofa'][0] + 1.1, .32, .02), polt=pt(b['polt'][0], b['polt'][1], .6), centro=pt(b['centro'][0], b['centro'][1], .36), estante=pt(-2.12, 1.0, 1.1), centroE=pt(b['centro'][0]-.45, b['centro'][1], 0), centroD=pt(b['centro'][0]+.45, b['centro'][1], 0))))
else:  # etapas: a sala com 0, 1, 2... móveis e o recorte de cada um; a queda é montada depois em filme.py
    for n in range(len(ORDEM) + 1): ate(n); S.render.filepath = f'{out}/{modo}-e{n}.png'; bpy.ops.render.render(write_still=True); print('Q', n, flush=True)
    S.render.film_transparent = True; S.cycles.samples = 12; S.cycles.use_denoising = False; S.cycles.max_bounces = 0
    fixos = [o for o in S.objects if o.type == 'MESH' and not any(o in G[k].children_recursive for k in ORDEM)]
    for o in fixos: o.hide_render = True
    for n, k in enumerate(ORDEM):
        for j in ORDEM:
            for o in G[j].children_recursive: o.hide_render = j != k
        S.render.filepath = f'{out}/{modo}-m{n + 1}.png'; bpy.ops.render.render(write_still=True)
