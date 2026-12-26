# Fotos de estúdio de cada móvel: python fotos.py pasta [id-cor-madeira,...] [amostras] [escala]
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pecas as P, bpy
out = sys.argv[1]; so = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else None; am = int(sys.argv[3]) if len(sys.argv) > 3 else 64; esc = float(sys.argv[4]) if len(sys.argv) > 4 else 1
# id: (cores, madeiras, altura do alvo, distância, giro, largura do quadro em m)
Q = dict(sofa3=(['vinho', 'noite', 'areia', 'oliva'], ['nogueira'], .38, 2.75, -24), sofa2=(['oliva', 'vinho', 'noite', 'areia'], ['nogueira'], .38, 2.2, -26), poltrona=(['caramelo', 'vinho', 'noite', 'areia'], ['nogueira'], .42, 1.12, -32),
  centro=([''], ['nogueira', 'freijo'], .18, 1.3, -20), rack=([''], ['freijo', 'nogueira'], .29, 2.2, -24), estante=([''], ['nogueira', 'freijo'], .90, 2.45, -28), cama=(['noite', 'vinho', 'areia', 'oliva'], ['nogueira'], .40, 2.55, -30), criado=([''], ['freijo', 'nogueira'], .28, .92, -28),
  guardaroupa=([''], ['freijo', 'nogueira'], 1.08, 3.1, -26), jantar=([''], ['nogueira', 'freijo'], .40, 2.15, -26), cadeira=(['areia', 'vinho', 'noite', 'oliva'], ['nogueira'], .42, 1.2, -34), escrivaninha=([''], ['freijo', 'nogueira'], .39, 1.65, -26))
for id, (cores, mads, z, larg, g) in Q.items():
    for c in cores:
        for m in mads:
            n = '-'.join(x for x in (id, c, m if not c else '') if x)
            if so and n not in so: continue
            t0 = time.time(); S = P.inicia(); P._alm.clear(); P.cycles(am)
            P.peca(id, c, m, giro=math.radians(g))
            f = P.liso('fundo', '#c3d2d9', .95)
            import bmesh; bm = bmesh.new(); R = 1.2; pts = [(-9, 0), (3.0, 0)] + [(3.0 + R * math.sin(a), R - R * math.cos(a)) for a in [i / 16 * math.pi / 2 for i in range(1, 17)]] + [(4.2, 8)]
            a = [(bm.verts.new((-12, y, zz)), bm.verts.new((12, y, zz))) for y, zz in pts]
            for u, v in zip(a, a[1:]): bm.faces.new((u[0], u[1], v[1], v[0]))
            me = bpy.data.meshes.new('f'); bm.to_mesh(me); P.obj('fundo', me, f)
            P.luz((-3.2, -2.6, 3.6), (0, 0, z), (1.6, 1.6), 300, (1, .95, .88)); P.luz((3.6, -2.4, 2.2), (0, 0, z), (2.4, 2.4), 45, (.9, .95, 1)); P.luz((-1, 2.2, 3.8), (0, 0, z), (2.5, 1), 70)
            P.mundo('#dfe8ec', .42)
            d = 5.2; P.camera((0, -d, z + d * .24), (0, 0, z), 36 * math.hypot(d, d * .24) / larg / 1.12, int(1200 * esc), int(1200 * esc)); S.render.filepath = f'{out}/{n}.png'; bpy.ops.render.render(write_still=True); print('FOTO', n, round(time.time() - t0, 1), flush=True)
