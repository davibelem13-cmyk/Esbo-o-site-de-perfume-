# Recorte exato dos produtos (canal alfa), para trocar a cor do fundo sem refazer as fotos.
# python mascaras.py palco.py pasta geladeira   |   python mascaras.py fotos_eletros.py pasta
import sys, os
arq = os.path.abspath(sys.argv[1]); sys.argv = sys.argv[1:]; sys.path.insert(0, os.path.dirname(arq))
import bpy
def mascara():
    S = bpy.context.scene
    for o in S.objects:
        if o.type == 'MESH' and any(m.material and m.material.name.split('.')[0] in ('chao', 'parede', 'fundo') for m in o.material_slots): o.hide_render = True
    S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; c = S.cycles
    c.samples = 12; c.use_adaptive_sampling = False; c.use_denoising = False; c.max_bounces = c.diffuse_bounces = 0; c.film_transparent_glass = False; bpy.ops.render.render(write_still=True)
exec(compile(open(arq).read().replace('bpy.ops.render.render(write_still=True)', 'mascara()'), arq, 'exec'), dict(__file__=arq, __name__='__main__', mascara=mascara))
