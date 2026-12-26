# Exporta os móveis em GLB leve (metros reais), para a sala em 3D e para a realidade aumentada. python exporta3d.py pasta
import sys, os, math, json, struct, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pecas as P, bpy, bmesh
import numpy as np
out = sys.argv[1]; so = sys.argv[2].split(',') if len(sys.argv) > 2 else list(P.FAZ)
# textura de veio (cinza claro, a cor vem do material)
n = 512; rg = np.random.default_rng(3); yy, xx = np.mgrid[0:n, 0:n] / n
def ru(fx, fy, k):
    v = np.zeros((n, n))
    for _ in range(k): v += np.sin(2 * np.pi * (rg.integers(1, fx + 1) * xx + rg.integers(-fy, fy + 1) * yy) + rg.uniform(0, 6.3))
    return v / math.sqrt(k)
base = ru(1, 9, 10); v = .5 + .5 * np.sin(base * 2.6 + yy * 2 * np.pi * 3); poro = ru(6, 150, 60)
g = np.clip(.86 + .07 * v + .03 * poro, 0, 1)
for t, cor in (('nogueira', '#6e4430'), ('freijo', '#c19463')):
    c = np.array([int(cor[i:i + 2], 16) / 255 for i in (1, 3, 5)]); a = np.ones((n, n, 4), np.float32); a[..., :3] = np.clip(c * (g[..., None] / .9) ** 1.3, 0, 1)
    np.save(f'/tmp/veio-{t}.npy', a)
DUAS = ('centro', 'rack', 'estante', 'criado', 'guardaroupa', 'jantar', 'escrivaninha')
def cores(f, id):
    """uma cópia do GLB para cada cor de tecido, trocando só o material"""
    d = open(f, 'rb').read(); nj = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + nj]); resto = d[20 + nj:]
    for c in ('vinho', 'noite', 'areia', 'oliva', 'caramelo'):
        if (c == 'caramelo') != (id == 'poltrona') and c in ('caramelo', 'oliva') and id == 'poltrona' or (c == 'caramelo' and id != 'poltrona'): continue
        for m in j['materials']:
            if m['name'] == 'tecido': m['pbrMetallicRoughness']['baseColorFactor'] = P.lin(P.CORES[c])
        t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        open(f'{out}/{id}-{c}.glb', 'wb').write(d[:8] + struct.pack('<I', 20 + len(t) + len(resto)) + struct.pack('<I', len(t)) + b'JSON' + t + resto)
    os.remove(f)
for id, mad in [(i, m) for i in so for m in (('nogueira', 'freijo') if i in DUAS else ('nogueira',))]:
    S = P.inicia(); P._alm.clear(); P.peca(id, 'vinho' if id != 'cama' else 'noite', mad)
    im = bpy.data.images.new('veio', n, n); im.pixels.foreach_set(np.load(f'/tmp/veio-{mad}.npy').ravel()); im.file_format = 'JPEG'; im.pack()
    novos = {}
    def mat(m):
        nome = m.name if m else 'x'; k = 'madeira' if nome.startswith('madeira') else ('tecido' if nome in ('tecido-vinho', 'tecido-noite') and nome.endswith('vinho' if id != 'cama' else 'noite') else nome)
        if k in novos: return novos[k]
        x = bpy.data.materials.new('N' + k); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']; o = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = o.inputs['Roughness'].default_value; b.inputs['Metallic'].default_value = o.inputs['Metallic'].default_value
        if k == 'madeira': t = x.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; x.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
        elif nome.startswith('tecido'): c = nome[7:]; b.inputs['Base Color'].default_value = P.lin(P.CORES.get(c, c))
        else: b.inputs['Base Color'].default_value = o.inputs['Base Color'].default_value
        novos[k] = x; return x
    dg = bpy.context.evaluated_depsgraph_get(); r = random.Random(2); obs = []
    for o in [o for o in S.objects if o.type == 'MESH']:
        for m in o.modifiers:
            if m.type == 'SUBSURF': m.show_viewport = False
        antes = o.data.materials[0]
    dg.update()
    for o in [o for o in S.objects if o.type == 'MESH']:
        m0 = o.data.materials[0]; me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); nome = m0.name; mw = o.matrix_world.copy()
        x = bpy.data.objects.new('x', me); S.collection.objects.link(x); x.matrix_world = mw
        lim = {'alm': 900, 'est': 420, 'col': 2600}.get(o.name[:3])
        if lim and len(me.polygons) > lim:
            d = x.modifiers.new('d', 'DECIMATE'); d.ratio = lim / len(me.polygons) / 1.0; dg.update(); me = bpy.data.meshes.new_from_object(x.evaluated_get(bpy.context.evaluated_depsgraph_get())); x.modifiers.clear(); x.data = me
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        eixo = int(nome[-1]) if nome.startswith('madeira') else 0; uv = me.uv_layers.new(name='uv') if not me.uv_layers else me.uv_layers[0]; du, dv = r.random(), r.random()
        for p in me.polygons:
            k = max(range(3), key=lambda i: abs(p.normal[i])); ou = [i for i in range(3) if i != k]
            u, w = (eixo, [i for i in ou if i != eixo][0]) if eixo in ou else ou
            for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (c[u] / 1.1 + du, c[w] / .42 + dv)
        me.materials.clear(); me.materials.append(mat(m0)); obs.append(x)
    for o in [o for o in S.objects if o not in obs]: bpy.data.objects.remove(o)
    # junta por material
    por = {}
    for o in obs: por.setdefault(o.data.materials[0].name, []).append(o)
    for nm in list(novos.values()):
        gr = por[nm.name]
        with bpy.context.temp_override(active_object=gr[0], object=gr[0], selected_objects=gr, selected_editable_objects=gr): bpy.ops.object.join()
        gr[0].name = nm.name[1:]; nm.name = nm.name[1:]
    f = f'{out}/{id}-{mad}.glb'; bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=78, export_apply=True, export_animations=False)
    bb = [v for o in S.objects if o.type == 'MESH' for v in (o.matrix_world @ w.co for w in o.data.vertices)]
    print('GLB', id, os.path.getsize(f) // 1024, 'KB', [round(max(v[i] for v in bb) - min(v[i] for v in bb), 3) for i in range(3)], [m.name for m in novos.values()], sum(len(o.data.polygons) for o in S.objects if o.type == 'MESH'), flush=True)
    if id not in DUAS: cores(f, id)
