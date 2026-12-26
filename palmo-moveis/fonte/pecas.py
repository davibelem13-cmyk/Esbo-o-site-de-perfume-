# Móveis da loja modelados por código no Blender (pip install bpy). Medidas em metros, iguais às do site.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise
lin = lambda h: [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))] + [1]
S = None
CORES = dict(vinho='#561420', noite='#26384c', areia='#c9bda9', oliva='#5b6040', grafite='#3a3b3e', caramelo='#7a4a2b', linho='#e4ded2')
MADEIRAS = dict(nogueira=('#2f1a10', '#6e4329', '#8a5a39'), freijo=('#8c6339', '#b98a58', '#cda471'), branca=('#e6e4de', '#efeee9', '#f4f3ef'))
_mats = {}
def inicia():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; _mats.clear()
    S.unit_settings.system = 'METRIC'; return S
def nos(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; return m, t, b
def liga(t, tipo, **k):
    n = t.nodes.new(tipo)
    for a, v in k.items():
        if a in n.inputs: n.inputs[a].default_value = v
        else: setattr(n, a, v)
    return n
def liso(nome, cor, rug=.5, metal=0, **k):
    if nome in _mats: return _mats[nome]
    m, t, b = nos(nome); b.inputs['Base Color'].default_value = lin(cor); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    _mats[nome] = m; return m
def tecido(cor, trama=520):
    n = 'tecido-' + cor
    if n in _mats: return _mats[n]
    m, t, b = nos(n); c = lin(CORES.get(cor, cor)); L = t.links.new
    tc = liga(t, 'ShaderNodeTexCoord')
    mancha = liga(t, 'ShaderNodeTexNoise', Scale=9., Detail=5.); fio = liga(t, 'ShaderNodeTexNoise', Scale=float(trama), Detail=2.)
    wx = liga(t, 'ShaderNodeTexWave', Scale=trama / 3.2, Distortion=4., bands_direction='X'); wz = liga(t, 'ShaderNodeTexWave', Scale=trama / 3.2, Distortion=4., bands_direction='DIAGONAL')
    for x in (mancha, fio, wx, wz): L(tc.outputs['Object'], x.inputs['Vector'])
    soma = liga(t, 'ShaderNodeMath', operation='MULTIPLY'); L(wx.outputs['Fac'], soma.inputs[0]); L(wz.outputs['Fac'], soma.inputs[1])
    alt = liga(t, 'ShaderNodeMath', operation='ADD'); L(soma.outputs[0], alt.inputs[0]); L(fio.outputs['Fac'], alt.inputs[1])
    mr = liga(t, 'ShaderNodeMapRange'); L(alt.outputs[0], mr.inputs['Value']); mr.inputs['From Min'].default_value = .2; mr.inputs['From Max'].default_value = 1.5; mr.inputs['To Min'].default_value = .82; mr.inputs['To Max'].default_value = 1.15
    mm = liga(t, 'ShaderNodeMapRange'); L(mancha.outputs['Fac'], mm.inputs['Value']); mm.inputs['To Min'].default_value = .82; mm.inputs['To Max'].default_value = 1.18
    mu = liga(t, 'ShaderNodeMath', operation='MULTIPLY'); L(mr.outputs[0], mu.inputs[0]); L(mm.outputs[0], mu.inputs[1])
    hs = liga(t, 'ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = c; L(mu.outputs[0], hs.inputs['Value']); L(hs.outputs[0], b.inputs['Base Color'])
    bp = liga(t, 'ShaderNodeBump', Strength=.35, Distance=.0012); L(alt.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = .92; b.inputs['Sheen Weight'].default_value = .35; b.inputs['Sheen Roughness'].default_value = .4; b.inputs['Sheen Tint'].default_value = [min(1, x * 1.3 + .05) for x in c[:3]] + [1]; b.inputs['Specular IOR Level'].default_value = .25
    _mats[n] = m; return m
def madeira(tom, eixo=0):
    n = f'madeira-{tom}-{eixo}'
    if n in _mats: return _mats[n]
    m, t, b = nos(n); L = t.links.new; e, me, cl = MADEIRAS[tom]
    tc = liga(t, 'ShaderNodeTexCoord'); oi = liga(t, 'ShaderNodeObjectInfo'); mp = liga(t, 'ShaderNodeMapping')
    s = [9., 9., 9.]; s[eixo] = .75; mp.inputs['Scale'].default_value = s; L(tc.outputs['Object'], mp.inputs['Vector'])
    vm = liga(t, 'ShaderNodeVectorMath', operation='SCALE'); vm.inputs[0].default_value = (17, 31, 23); L(oi.outputs['Random'], vm.inputs['Scale']); L(vm.outputs[0], mp.inputs['Location'])
    veio = liga(t, 'ShaderNodeTexNoise', Scale=1.5, Detail=5., Distortion=.9); L(mp.outputs[0], veio.inputs['Vector'])
    anel = liga(t, 'ShaderNodeMath', operation='MULTIPLY'); anel.inputs[1].default_value = 9.; L(veio.outputs['Fac'], anel.inputs[0]); sn = liga(t, 'ShaderNodeMath', operation='SINE'); L(anel.outputs[0], sn.inputs[0])
    f2 = [150.] * 3; f2[eixo] = 5.; mp2 = liga(t, 'ShaderNodeMapping'); mp2.inputs['Scale'].default_value = f2; L(tc.outputs['Object'], mp2.inputs['Vector']); poro = liga(t, 'ShaderNodeTexNoise', Scale=1., Detail=3.); L(mp2.outputs[0], poro.inputs['Vector'])
    a = liga(t, 'ShaderNodeMapRange'); L(sn.outputs[0], a.inputs['Value']); a.inputs['From Min'].default_value = -1; a.inputs['To Min'].default_value = .3; a.inputs['To Max'].default_value = .72
    p = liga(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); L(poro.outputs['Fac'], p.inputs[0]); p.inputs[1].default_value = .55; L(a.outputs[0], p.inputs[2])
    p2 = liga(t, 'ShaderNodeMath', operation='SUBTRACT'); L(p.outputs[0], p2.inputs[0]); p2.inputs[1].default_value = .27
    r = liga(t, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .12; r.color_ramp.elements[0].color = lin(e); r.color_ramp.elements[1].position = .95; r.color_ramp.elements[1].color = lin(cl); k = r.color_ramp.elements.new(.5); k.color = lin(me)
    L(p2.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs['Base Color'])
    bp = liga(t, 'ShaderNodeBump', Strength=.12, Distance=.001); L(poro.outputs['Fac'], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = .42 if tom != 'branca' else .5; b.inputs['Specular IOR Level'].default_value = .4
    _mats[n] = m; return m
METAL = lambda: liso('metal', '#16171a', .38, .8)
LATAO = lambda: liso('latao', '#b48a4a', .28, 1)
def obj(nome, me, mat, loc=(0, 0, 0), rot=(0, 0, 0), suave=True):
    o = bpy.data.objects.new(nome, me); S.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    if mat: me.materials.clear(); me.materials.append(mat)
    if suave: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def caixa(t, loc, mat, r=.004, seg=3, rot=(0, 0, 0), nome='caixa'):
    """caixa com quinas arredondadas; t = largura, profundidade, altura; loc = centro. mat pode ser o nome da madeira (acha o veio sozinho)"""
    if isinstance(mat, str): mat = madeira(mat, max(range(3), key=lambda i: t[i]))
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=t, verts=bm.verts); r = min(r, min(t) * .49)
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); o = obj(nome, me, mat, loc, rot)
    w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; return o
def pe(x, y, z0, z1, r0, r1, mat, dx=0, dy=0, n=24):
    """pé cônico: r0 em cima, r1 embaixo; dx, dy = abertura"""
    if isinstance(mat, str): mat = madeira(mat, 2)
    bm = bmesh.new(); aneis = []
    for k, (z, r) in enumerate([(z1, r0), (z0 + .004, r1), (z0, r1 * .8)]):
        f = (z1 - z) / (z1 - z0); aneis.append([bm.verts.new((dx * f + r * math.cos(a), dy * f + r * math.sin(a), z)) for a in [2 * math.pi * i / n for i in range(n)]])
    for a, b in zip(aneis, aneis[1:]):
        for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bm.faces.new(aneis[0]); bm.faces.new(aneis[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('pe'); bm.to_mesh(me); bm.free(); return obj('pe', me, mat, (x, y, 0))
def disco(r, h, loc, mat, bis=.006, n=96, nome='disco'):
    if isinstance(mat, str): mat = madeira(mat, 0)
    return torno([(0, h / 2), (r - bis, h / 2), (r - bis * .3, h / 2 - bis * .3), (r, h / 2 - bis), (r, -h / 2 + bis), (r - bis * .3, -h / 2 + bis * .3), (r - bis, -h / 2), (0, -h / 2)], loc, mat, n, nome)
def torno(perfil, loc, mat, n=64, nome='torno'):
    bm = bmesh.new(); an = []
    for r, z in perfil: an.append([bm.verts.new((0, 0, z))] if r < 1e-6 else [bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    for a, b in zip(an, an[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(a) == 1: bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1: bm.faces.new((a[i], b[0], a[j]))
            else: bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); o = obj(nome, me, mat, loc)
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(40); return o
_alm = {}
def malha_almofada(w, d, h, cheio=1., passo=.024, semente=0):
    """almofada costurada e enchida de verdade (simulação de tecido com pressão)"""
    ch = (round(w, 3), round(d, 3), round(h, 3), cheio, semente)
    if ch in _alm: return bpy.data.meshes[_alm[ch]].copy()
    nx, ny, nz = [max(2, round(v / passo)) for v in (w, d, h)]
    bm = bmesh.new(); V = {}; rnd = random.Random(semente + 5)
    def v(i, j, k):
        if (i, j, k) not in V: V[i, j, k] = bm.verts.new(((i / nx - .5) * w + rnd.uniform(-1, 1) * .0015, (j / ny - .5) * d + rnd.uniform(-1, 1) * .0015, (k / nz - .5) * h))
        return V[i, j, k]
    for i in range(nx):
        for j in range(ny):
            for k in (0, nz): bm.faces.new((v(i, j, k), v(i + 1, j, k), v(i + 1, j + 1, k), v(i, j + 1, k)))
    for k in range(nz):
        for i in range(nx):
            for j in (0, ny): bm.faces.new((v(i, j, k), v(i + 1, j, k), v(i + 1, j, k + 1), v(i, j, k + 1)))
        for j in range(ny):
            for i in (0, nx): bm.faces.new((v(i, j, k), v(i, j + 1, k), v(i, j + 1, k + 1), v(i, j, k + 1)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('alm'); bm.to_mesh(me); bm.free()
    o = obj('alm', me, None); c = o.modifiers.new('c', 'CLOTH'); s = c.settings
    s.quality = 6; s.mass = .25; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = .35; s.air_damping = 6
    s.use_pressure = True; s.uniform_pressure_force = 3.4 * cheio; s.effector_weights.gravity = 0; s.shrink_min = -.02
    c.point_cache.frame_end = 34
    for f in range(1, 35): S.frame_set(f)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); novo = bpy.data.meshes.new_from_object(ev); novo.name = f'alm-{len(_alm)}'
    bpy.data.objects.remove(o); S.frame_set(1)
    P = [p.co.copy() for p in novo.vertices]
    cx = [(max(p[i] for p in P) + min(p[i] for p in P)) / 2 for i in range(3)]
    for p in novo.vertices: p.co -= Vector(cx)
    novo.use_fake_user = True; _alm[ch] = novo.name; return novo.copy()
def almofada(w, d, h, loc, mat, rot=(0, 0, 0), cheio=1., semente=0, esc=1.):
    o = obj('almofada', malha_almofada(w, d, h, cheio, semente=semente), mat, loc, rot); o.scale = (esc,) * 3
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.render_levels = 2; return o
def estofado(t, loc, mat, r=.045, rot=(0, 0, 0), am=.004, semente=0):
    """bloco estofado firme (braço, encosto, cabeceira) com leve ondulação"""
    o = caixa(t, loc, mat, r, 5, rot, 'estofado'); o.modifiers.clear(); me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    for eixo in range(3):
        n = int(t[eixo] / .05)
        for k in range(1, n):
            co = [0, 0, 0]; no = [0, 0, 0]; co[eixo] = (k / n - .5) * t[eixo]; no[eixo] = 1
            if abs(co[eixo]) < t[eixo] / 2 - r: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    bm.normal_update()
    for v in bm.verts:
        q = Vector(v.co) * 5 + Vector((semente * 3.1, 7, 1)); f = [max(0, 1 - (abs(v.co[i]) / (t[i] / 2)) ** 4) for i in range(3)]; n = v.normal
        v.co += n * (am * noise.noise(q) + .012 * (f[1] * f[2] * abs(n.x) + f[0] * f[2] * abs(n.y) + f[0] * f[1] * abs(n.z)) * min(1, min(t) / .15))
    bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.render_levels = 1; return o
# ---------- peças: chão em z = 0, frente em -y, centro em x = y = 0
def sofa(L, lugares, cor, mad, almofadas=True):
    t = tecido(cor); P, A = .92, .82; b = .13
    for sx in (-1, 1):
        for sy in (-1, 1): pe(sx * (L / 2 - .12), sy * (P / 2 - .11), 0, .16, .024, .014, mad, sx * .03, sy * .03)
    caixa((L - .04, P - .06, .045), (0, 0, .165), mad, .006)
    estofado((L - 2 * b + .02, P - .1, .13), (0, .0, .25), t, .02)
    for s in (-1, 1): estofado((b, P - .02, .44), (s * (L / 2 - b / 2), 0, .405), t, .05, semente=s + 2)
    estofado((L - 2 * b + .01, .15, .55), (0, P / 2 - .09, .47), t, .055, semente=9)
    u = (L - 2 * b) / lugares
    for i in range(lugares):
        x = (i - (lugares - 1) / 2) * u
        almofada(u - .012, .71, .15, (x, -.105, .392), t, cheio=.22, semente=i)
        almofada(u - .05, .40, .15, (x, .185, .625), t, (math.radians(76), 0, 0), .5, semente=i + 10)
    if almofadas:
        almofada(.44, .44, .09, (-L / 2 + .33, .015, .655), tecido('linho', 380), (math.radians(66), 0, math.radians(13)), 1.7, 21)
        almofada(.40, .40, .09, (L / 2 - .33, .02, .635), tecido('noite' if cor != 'noite' else 'caramelo', 380), (math.radians(66), 0, math.radians(-15)), 1.7, 22)
def poltrona(cor, mad):
    t = tecido(cor); L, P = .74, .78
    for s in (-1, 1):
        x = s * (L / 2 - .02)
        caixa((.032, .05, .60), (x, -P / 2 + .10, .30), mad, .012, rot=(math.radians(-6), 0, 0)); caixa((.032, .05, .66), (x, P / 2 - .13, .325), mad, .012, rot=(math.radians(11), 0, 0))
        caixa((.055, .66, .028), (x, -.02, .605), mad, .012, rot=(math.radians(-2), 0, 0)); caixa((.026, .56, .05), (x, 0, .29), mad, .01, rot=(math.radians(-5), 0, 0))
    caixa((L - .05, .03, .055), (0, -P / 2 + .12, .31), mad, .01); caixa((L - .05, .03, .055), (0, .20, .27), mad, .01)
    almofada(.64, .64, .13, (0, -.03, .385), t, (math.radians(-6), 0, 0), .2, semente=31); almofada(.64, .58, .13, (0, .285, .66), t, (math.radians(72), 0, 0), .35, semente=32)
def mesa_centro(mad):
    disco(.45, .032, (0, 0, .334), mad, .01); disco(.34, .022, (0, 0, .13), mad, .008)
    for i in range(3):
        a = math.radians(90 + i * 120); pe(.33 * math.cos(a), .33 * math.sin(a), 0, .32, .021, .015, mad, .05 * math.cos(a), .05 * math.sin(a))
def ripas(x0, x1, z0, z1, y, mad, n=None):
    n = n or round((x1 - x0) / .024); u = (x1 - x0) / n
    caixa((x1 - x0, .01, z1 - z0), ((x0 + x1) / 2, y + .012, (z0 + z1) / 2), mad, .001)
    for i in range(n): caixa((u * .62, .016, z1 - z0), (x0 + u * (i + .5), y, (z0 + z1) / 2), madeira(mad, 2), .003, 2)
def rack(L, mad):
    P, z0, z1 = .40, .14, .54; e = .022
    caixa((L, P, e), (0, 0, z1 - e / 2), mad); caixa((L, P, e), (0, 0, z0 + e / 2), mad)
    for s in (-1, 1): caixa((e, P - .002, z1 - z0 - 2 * e), (s * (L / 2 - e / 2 - .001), 0, (z0 + z1) / 2), mad, .002)
    for x in (-L / 6, L / 6): caixa((e, P - .02, z1 - z0 - 2 * e), (x, .005, (z0 + z1) / 2), mad)
    caixa((L - .02, .01, z1 - z0 - .02), (0, P / 2 - .01, (z0 + z1) / 2), mad)
    for s in (-1, 1): ripas(min(s * L / 6 + s * .012, s * (L / 2 - e)), max(s * L / 6 + s * .012, s * (L / 2 - e)), z0 + e + .002, z1 - e - .002, -P / 2 + .014, mad)
    caixa((L / 3 - .03, P - .04, .018), (0, .01, (z0 + z1) / 2), mad)
    for sx in (-1, 1):
        for sy in (-1, 1): pe(sx * (L / 2 - .16), sy * (P / 2 - .07), 0, z0, .02, .013, mad, sx * .025, sy * .02)
def livros(x, y, z, n, semente, cores=('#6b1a28', '#e4ded2', '#24374f', '#b9a27c', '#8fa3ad', '#efece4')):
    r = random.Random(semente)
    for i in range(n):
        e, h, p = r.uniform(.018, .038), r.uniform(.19, .25), r.uniform(.14, .18); c = r.choice(cores); caixa((e, p, h), (x + e / 2, y, z + h / 2), liso('livro' + c, c, .6), .002, 2); x += e + .001
    return x
def vaso(loc, cor='#e8e3d8', e=1.): return torno([(r * e, z * e) for r, z in [(0, 0), (.05, 0), (.075, .03), (.088, .08), (.078, .13), (.045, .175), (.036, .2), (.042, .215), (.036, .213), (.03, .195), (0, .19)]], loc, liso('ceramica' + cor, cor, .55), nome='vaso').modifiers.new('s', 'SUBSURF')
def estante(mad, objetos=True):
    L, P, H = .90, .32, 1.80; m = METAL(); zs = [.12, .50, .88, 1.26, 1.64]
    for sx in (-1, 1):
        for sy in (-1, 1): caixa((.022, .022, H), (sx * (L / 2 - .011), sy * (P / 2 - .011), H / 2), m, .003)
        caixa((.018, P - .03, .018), (sx * (L / 2 - .011), 0, H - .011), m, .003)
    caixa((L - .03, .018, .018), (0, P / 2 - .011, H - .011), m, .003)
    for z in zs: caixa((L - .02, P - .01, .028), (0, 0, z), mad)
    if objetos:
        livros(-.40, .02, .514, 8, 3); livros(.06, .02, .894, 9, 4); livros(-.40, .02, 1.274, 6, 8)
        vaso((.24, 0, .514)); vaso((-.25, 0, .894), '#6b1a28', .8); vaso((.22, 0, 1.274), '#8fa3ad', 1.1)
        caixa((.34, .24, .16), (-.2, 0, .214), liso('cesto', '#b9a27c', .9), .02); caixa((.26, .2, .03), (.22, 0, .15), liso('livro#24374f', '#24374f', .6), .003); caixa((.24, .18, .028), (.22, 0, .18), liso('livro#e4ded2', '#e4ded2', .6), .003)
def lencol(w, d, cai, z, mat, semente=0, y0=0):
    """colcha que cai sobre o colchão (tecido simulado)"""
    col = caixa((w, d, .3), (0, 0, z - .15), None, .05, 4); col.modifiers.new('k', 'COLLISION'); col.collision.thickness_outer = .012; col.collision.cloth_friction = 12
    bm = bmesh.new(); W, D = w + 2 * cai, d * .74 + cai; nx, ny = int(W / .03), int(D / .03)
    g = [[bm.verts.new(((i / nx - .5) * W, -d / 2 - cai + j / ny * D, z + .03 + .004 * noise.noise((i * .3, j * .3, semente)))) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    me = bpy.data.meshes.new('colcha'); bm.to_mesh(me); bm.free(); o = obj('colcha', me, mat); c = o.modifiers.new('c', 'CLOTH'); s = c.settings
    s.quality = 7; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 15; s.bending_stiffness = 1.6; s.air_damping = 2; c.collision_settings.distance_min = .01; c.collision_settings.use_self_collision = True; c.collision_settings.self_distance_min = .008
    c.point_cache.frame_end = 70
    for f in range(1, 71): S.frame_set(f)
    novo = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bpy.data.objects.remove(col); S.frame_set(1)
    n = obj('colcha', novo, mat); k = n.modifiers.new('e', 'SOLIDIFY'); k.thickness = .022; k.offset = 1; q = n.modifiers.new('s', 'SUBSURF'); q.levels = 1; q.render_levels = 2; return n
def cama(cor, mad):
    L, C = 1.58, 2.08; t = tecido(cor)
    n = 9; u = (L + .02) / n
    for i in range(n): estofado((u + .006, .10, .86), ((i - (n - 1) / 2) * u, C / 2 - .05, .67), t, .04, semente=i)
    [caixa((.03, C - .1, .16), (s * (L / 2 - .015), -.05, .23), mad, .008) for s in (-1, 1)]; caixa((L, .03, .16), (0, -C / 2 + .015, .23), mad, .008); caixa((L - .04, C - .16, .1), (0, -.05, .22), mad, .008)
    for sx in (-1, 1):
        for sy in (-1, 1): pe(sx * (L / 2 - .1), sy * (C / 2 - .16) - .03, 0, .16, .026, .018, mad)
    estofado((1.38 + .12, 1.90, .24), (0, -.055, .43), tecido('#f1efe9', 420), .06, am=.002)
    lencol(1.52, 1.92, .27, .555, tecido('linho', 380)).location.y = -.055
    for s in (-1, 1):
        almofada(.66, .44, .11, (s * .37, .70, .69), tecido('#f1efe9', 420), (math.radians(38), 0, math.radians(s * 2)), 1.5, 40); almofada(.62, .40, .10, (s * .36, .53, .70), tecido('linho', 380), (math.radians(44), 0, math.radians(-s * 3)), 1.5, 41)
    almofada(.52, .30, .09, (0, .36, .68), t, (math.radians(48), 0, 0), 1.6, 42)
def criado(mad):
    L, P = .48, .38; e = .02; z0, z1 = .16, .54
    caixa((L, P, e), (0, 0, z1 - e / 2), mad); caixa((L, P, e), (0, 0, z0 + e / 2), mad)
    for s in (-1, 1): caixa((e, P - .002, z1 - z0 - 2 * e), (s * (L / 2 - e / 2 - .001), 0, (z0 + z1) / 2), mad, .002)
    caixa((L - .02, .01, z1 - z0 - .02), (0, P / 2 - .01, (z0 + z1) / 2), mad); caixa((L - 2 * e, P - .02, .016), (0, .005, .345), mad)
    caixa((L - 2 * e - .006, .018, .165), (0, -P / 2 + .014, .437), mad, .003); caixa((.12, .014, .012), (0, -P / 2 - .004, .44), LATAO(), .004)
    for sx in (-1, 1):
        for sy in (-1, 1): pe(sx * (L / 2 - .06), sy * (P / 2 - .06), 0, z0, .017, .011, mad, sx * .02, sy * .015)
def guarda_roupa(mad):
    L, P, H = 1.80, .60, 2.20; e = .025; z0 = .08
    caixa((L - .06, P - .06, z0), (0, .02, z0 / 2), METAL(), .002); caixa((L, P - .02, H - z0), (0, .01, (H + z0) / 2), mad, .004)
    u = (L - .012) / 4
    for i in range(4):
        x = (i - 1.5) * u
        if i in (1, 2): ripas(x - u / 2 + .003, x + u / 2 - .003, z0 + .01, H - .012, -P / 2 + .004, mad, 18)
        else: caixa((u - .006, .02, H - z0 - .02), (x, -P / 2 + .008, (H + z0) / 2 - .001), madeira(mad, 2), .003)
        s = 1 if i in (0, 2) else -1; caixa((.014, .022, .42), (x + s * (u / 2 - .045), -P / 2 - .014, 1.08), LATAO(), .005)
def mesa_jantar(mad):
    L, P, H = 1.60, .90, .76
    caixa((L, P, .035), (0, 0, H - .0175), madeira(mad, 0), .012, 4); caixa((L - .3, .024, .07), (0, P / 2 - .13, H - .07), mad); caixa((L - .3, .024, .07), (0, -P / 2 + .13, H - .07), mad)
    for s in (-1, 1):
        caixa((.024, P - .26, .07), (s * (L / 2 - .15), 0, H - .07), mad)
        for sy in (-1, 1): pe(s * (L / 2 - .15), sy * (P / 2 - .13), 0, H - .034, .034, .019, mad, s * .05, sy * .04)
def cadeira(cor, mad):
    t = tecido(cor); L, P = .48, .52
    for s in (-1, 1):
        pe(s * (L / 2 - .045), -P / 2 + .06, 0, .43, .019, .012, mad, s * .025, -.02)
        caixa((.026, .032, .82), (s * (L / 2 - .045), P / 2 - .05, .405), mad, .012, rot=(math.radians(-9), 0, 0)); caixa((.02, P - .13, .035), (s * (L / 2 - .045), 0, .405), mad, .008)
    caixa((L - .1, .02, .035), (0, -P / 2 + .065, .405), mad, .008); caixa((L - .1, .02, .035), (0, P / 2 - .06, .405), mad, .008)
    estofado((L - .02, P - .06, .055), (0, -.015, .447), t, .022, am=.001)
    # encosto curvo
    bm = bmesh.new(); n = 24; an = []
    for i in range(n + 1):
        a = (i / n - .5) * 1.05; R = .46; x, y = R * math.sin(a), -R * math.cos(a) + R; h = .165 * (1 - .25 * abs(2 * i / n - 1) ** 3)
        an.append([bm.verts.new((x + e * math.sin(a), y - e * math.cos(a), z)) for e, z in ((-.009, -h / 2), (.009, -h / 2), (.009, h / 2), (-.009, h / 2))])
    for a, b in zip(an, an[1:]):
        for i in range(4): bm.faces.new((a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]))
    bm.faces.new(an[0][::-1]); bm.faces.new(an[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('enc'); bm.to_mesh(me); bm.free(); o = obj('encosto', me, madeira(mad, 0), (0, P / 2 + .012, .735), (math.radians(-9), 0, math.pi)); b = o.modifiers.new('b', 'BEVEL'); b.width = .006; b.segments = 3
def escrivaninha(mad):
    L, P, H = 1.20, .60, .75
    caixa((L, P, .028), (0, 0, H - .014), mad, .006); caixa((L - .12, P - .05, .012), (0, .01, H - .135), mad)
    for s in (-1, 1): caixa((.016, P - .05, .11), (s * (L / 2 - .068), .01, H - .083), mad)
    caixa((L - .152, .01, .1), (0, P / 2 - .03, H - .083), mad)
    for s in (-1, 1):
        x = s * (L - .152) / 4; caixa(((L - .152) / 2 - .006, .018, .098), (x, -P / 2 + .036, H - .083), mad, .003); caixa((.11, .014, .012), (x, -P / 2 + .02, H - .083), LATAO(), .004)
        for sy in (-1, 1): pe(s * (L / 2 - .09), sy * (P / 2 - .08), 0, H - .14, .022, .013, mad, s * .04, sy * .03)
FAZ = dict(sofa3=lambda c, m: sofa(2.20, 3, c, m), sofa2=lambda c, m: sofa(1.60, 2, c, m), poltrona=poltrona, centro=lambda c, m: mesa_centro(m), rack=lambda c, m: rack(1.80, m), estante=lambda c, m: estante(m), cama=cama, criado=lambda c, m: criado(m), guardaroupa=lambda c, m: guarda_roupa(m), jantar=lambda c, m: mesa_jantar(m), cadeira=cadeira, escrivaninha=lambda c, m: escrivaninha(m))
def peca(id, cor='vinho', mad='nogueira', loc=(0, 0, 0), giro=0):
    antes = set(S.objects); FAZ[id](cor, mad); r = bpy.data.objects.new(id, None); S.collection.objects.link(r)
    for o in set(S.objects) - antes - {r}: o.parent = r
    r.location = loc; r.rotation_euler = (0, 0, giro); return r
def luz(pos, alvo, tam, forca, cor=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = tam; l.energy = forca; l.color = cor; o = bpy.data.objects.new('l', l); o.location = pos; S.collection.objects.link(o); o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
def camera(pos, alvo, lente, w, h):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; c.lens = lente; o.location = pos; o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); S.render.resolution_x, S.render.resolution_y = w, h; return o
def cycles(am=64, lim=.03):
    S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = am; c.use_adaptive_sampling = True; c.adaptive_threshold = lim; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 7; c.diffuse_bounces = 4; c.caustics_reflective = c.caustics_refractive = False
    S.render.use_persistent_data = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.image_settings.file_format = 'PNG'
def mundo(cor, f):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = lin(cor); b.inputs[1].default_value = f
