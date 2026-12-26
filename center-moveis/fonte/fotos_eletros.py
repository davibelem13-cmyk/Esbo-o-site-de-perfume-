# Fotos de catálogo dos eletros, no mesmo estúdio dos móveis. python fotos_eletros.py pasta [amostras] [escala] [id-acabamento,...]
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pecas as P, eletros as E, bpy, bmesh
out = sys.argv[1]; am = int(sys.argv[2]) if len(sys.argv) > 2 else 48; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1; so = sys.argv[4].split(',') if len(sys.argv) > 4 else None
# id: (acabamentos, altura do alvo, largura do quadro em m, giro)
Q = dict(geladeira=(['inox', 'preto', 'branco'], .92, 2.2, -28), fogao=(['inox', 'preto', 'branco'], .45, 1.35, -26), lavadora=(['branco', 'grafite'], .43, 1.22, -26), microondas=(['inox', 'preto'], .15, .8, -24), ar=(['branco'], .16, 1.2, -20), tv=(['55'], .42, 1.6, -20))
def fundo():
    f = P.liso('fundo', '#c3d2d9', .95); bm = bmesh.new(); R = 1.2; pts = [(-9, 0), (3.0, 0)] + [(3.0 + R * math.sin(a), R - R * math.cos(a)) for a in [i / 16 * math.pi / 2 for i in range(1, 17)]] + [(4.2, 8)]
    a = [(bm.verts.new((-12, y, z)), bm.verts.new((12, y, z))) for y, z in pts]; [bm.faces.new((u[0], u[1], v[1], v[0])) for u, v in zip(a, a[1:])]; me = bpy.data.meshes.new('f'); bm.to_mesh(me); P.obj('fundo', me, f)
for id, (acs, z, larg, g) in Q.items():
    for ac in acs:
        if so and f'{id}-{ac}' not in so: continue
        S = P.inicia(); P.cycles(am, .04); r = bpy.data.objects.new('r', None); S.collection.objects.link(r)
        E.tv(int(ac), '/tmp/tela.png') if id == 'tv' else E.FAZ[id](ac)
        for o in S.objects:
            if o is not r and not o.parent: o.parent = r
        r.rotation_euler = (0, 0, math.radians(g)); fundo(); k = max(1, larg / 2.2)
        P.luz((-3.2, -2.6, 3.6), (0, 0, z), (1.6, 1.6), 300, (1, .95, .88)); P.luz((3.6, -2.4, 2.2), (0, 0, z), (2.4, 2.4), 60, (.9, .95, 1)); P.luz((-1, 2.2, 3.8), (0, 0, z), (2.5, 1), 70); P.luz((.6, -5, 1.4), (0, 0, z), (1.2, 2.6), 26); P.mundo('#dfe8ec', .42)
        d = 5.2; P.camera((0, -d, z + d * .2), (0, 0, z), 36 * math.hypot(d, d * .2) / larg / 1.12, int(1200 * esc), int(1200 * esc)); S.render.filepath = f'{out}/{id}-{ac}.png'; bpy.ops.render.render(write_still=True); print('FOTO', id, ac, flush=True)
