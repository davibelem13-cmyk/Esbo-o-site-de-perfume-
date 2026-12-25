# Estúdio no Blender (pip install bpy): fotografa as armações de frente com luz de verdade (Cycles).
# python3 estudio.py geometria.json pasta_saida textura_tartaruga.png [modelo-cor,...] [amostras] [angulo] [px_por_mm]
import sys, json, math, bpy, numpy as np
geo, out, tart = sys.argv[1:4]; quais = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] else None
AM = int(sys.argv[5]) if len(sys.argv) > 5 else 96; ANG = float(sys.argv[6]) if len(sys.argv) > 6 else 0; PX = int(sys.argv[7]) if len(sys.argv) > 7 else 14
dados = json.load(open(geo)); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = AM; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03
S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 14; S.cycles.transmission_bounces = 12; S.cycles.caustics_refractive = False
S.render.film_transparent = True; S.cycles.film_transparent_glass = True; S.cycles.film_transparent_roughness = .1; S.render.use_persistent_data = True
S.view_settings.view_transform = 'Khronos PBR Neutral'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
lin = lambda h: [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))] + [1]
def material(nome, **k):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for n, v in k.items(): b.inputs[n.replace('_', ' ')].default_value = v
    return m, b
def acetato(cor):
    c = {'preto': '#08090b', 'petroleo': '#04506b', 'vinho': '#7a0f2c', 'cristal': '#d3e5ec', 'tartaruga': '#ffffff'}[cor]
    trans = {'preto': 0, 'cristal': 1, 'tartaruga': .35}.get(cor, .45)
    m, b = material(cor, Base_Color=lin(c), Roughness=.16 if cor != 'cristal' else .04, IOR=1.5, Transmission_Weight=trans, Coat_Weight=1, Coat_Roughness=.02)
    if cor == 'tartaruga':
        nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tart); uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; nt.links.new(uv.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], b.inputs['Base Color'])
    return m
def metal(cor): return material('m' + cor, Base_Color=lin({'dourado': '#f8c97c', 'prata': '#d3d8dc', 'preto': '#1b1d20'}[cor]), Metallic=1, Roughness=.17 if cor != 'preto' else .3)[0]
def luz(nome, pos, alvo, tam, forca, cor=(1, 1, 1)):
    l = bpy.data.lights.new(nome, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = tam; l.energy = forca; l.color = cor; o = bpy.data.objects.new(nome, l); o.location = pos; S.collection.objects.link(o)
    from mathutils import Vector; o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
# unidades em cm (mm / 10); y para cima, z para quem olha
luz('cima', (0, 26, 16), (0, 0, 0), (44, 9), 6500, (1, .97, .92)); luz('esq', (-30, 8, 20), (0, 0, 0), (6, 34), 5200); luz('dir', (32, 2, 12), (0, 0, 0), (4, 30), 3600, (.86, .93, 1)); luz('frente', (-6, 24, 40), (0, 0, 0), (46, 13), 7500, (1, .98, .95)); luz('baixo', (0, -24, 14), (0, 0, 0), (34, 4), 1500); luz('tras', (0, 6, -26), (0, 0, 0), (40, 20), 250, (.9, .95, 1))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.78, .82, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
if ANG: cam.lens = 85; co.location = (0, 0, 42); 
else: cam.type = 'ORTHO'; cam.ortho_scale = 15.6; co.location = (0, 0, 40)
S.render.resolution_x, S.render.resolution_y = 156 * PX, 66 * PX
raiz = bpy.data.objects.new('raiz', None); S.collection.objects.link(raiz); raiz.rotation_euler = (math.radians(7) if ANG else 0, math.radians(ANG), 0)
if ANG: raiz.location = (0, 0, 3)
for id, info in dados.items():
    obs = []
    for q in info['pecas']:
        if q['parte'] == 'lente' or (not ANG and q['haste']): continue
        P = np.array(q['p'], np.float32).reshape(-1, 3) / 10; F = np.array(q['i'] if q['i'] else range(len(P))).reshape(-1, 3)
        me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], F.tolist()); N = np.array(q['n']).reshape(-1, 3)[F.reshape(-1)]
        me.polygons.foreach_set('use_smooth', [True] * len(F))
        if len(me.loops) == len(N): me.normals_split_custom_set(N.tolist())
        if q['uv']: u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', (np.array(q['uv']).reshape(-1, 2)[F.reshape(-1)] / 48).reshape(-1))
        o = bpy.data.objects.new('o', me); o['parte'] = q['parte']; o.parent = raiz; S.collection.objects.link(o); obs.append(o)
    for cor in info['cores']:
        if quais and f'{id}-{cor}' not in quais: continue
        corpo = metal(cor) if info['tipo'] == 'metal' else acetato(cor); ouro = metal('dourado' if info['tipo'] == 'misto' or cor != 'preto' else 'prata')
        plaq = material('p', Base_Color=lin('#f4f7f7'), Roughness=.12, Transmission_Weight=.9, IOR=1.4)[0]; pont = acetato('preto' if cor == 'preto' else 'tartaruga')
        for o in obs: o.hide_render = o['parte'] == 'apoio' and cor == 'cristal'; o.data.materials.clear(); o.data.materials.append({'corpo': corpo, 'apoio': corpo, 'ouro': ouro, 'plaqueta': plaq, 'ponteira': pont}[o['parte']])
        S.render.filepath = f'{out}/{id}-{cor}.png'; bpy.ops.render.render(write_still=True)
    for o in obs: bpy.data.objects.remove(o)
