# Converte as fotos do estúdio para o site (grande e miniatura): python3 guarda.py pasta_png saida
import sys, glob, os
from PIL import Image
os.makedirs(sys.argv[2] + '/mini', exist_ok=True)
for f in glob.glob(sys.argv[1] + '/*.png'):
    n = os.path.basename(f)[:-4]; a = Image.open(f); a.save(f'{sys.argv[2]}/{n}.webp', quality=88, alpha_quality=95, method=6); a.resize((468, 198), Image.LANCZOS).save(f'{sys.argv[2]}/mini/{n}.webp', quality=86, method=6)
