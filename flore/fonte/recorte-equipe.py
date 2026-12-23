# Recorta equipe.png em retratos grandes para o carrossel da equipe (pasta equipe-2).
# As fotos pequenas de assets/equipe continuam na agenda e no painel.
import os
from PIL import Image
S = '../site/assets/equipe-2/'
os.makedirs(S, exist_ok=True)
e = Image.open('equipe.png').convert('RGB')
for x, y, l, a, nome in [(0, 300, 1140, 1254, 'marina'), (1164, 250, 1140, 1304, 'dandara'), (0, 1850, 1140, 1222, 'julia'), (1164, 1850, 1140, 1222, 'helena')]:
    e.crop((x, y, x + l, y + a)).save(S + nome + '.webp', quality=84, method=6)
