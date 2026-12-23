# Recorta as duas imagens em grade (equipe.png, servicos.png) nas fotos do site.
from PIL import Image
S='../site/assets/'
e=Image.open('equipe.png').convert('RGB'); s=Image.open('servicos.png').convert('RGB')
def corta(im,x,y,l,a,tam,nome,q=80): im.crop((x,y,x+l,y+a)).resize(tam,Image.LANCZOS).save(S+nome,quality=q,method=6)
corta(e,22,200,1010,1347,(720,960),'equipe/marina.webp')
corta(e,1214,170,1030,1373,(720,960),'equipe/dandara.webp')
corta(e,80,1690,1010,1347,(720,960),'equipe/julia.webp')
corta(e,1232,1690,1010,1347,(720,960),'equipe/helena.webp')
corta(s,0,0,1010,1122,(900,1000),'servicos/cabelo.webp')
corta(s,1040,0,995,1105,(900,1000),'servicos/unhas.webp')
corta(s,2064,0,1008,1120,(900,1000),'servicos/olhar.webp')
corta(s,0,1174,1008,1120,(900,1000),'servicos/maquiagem.webp')
corta(s,1040,1174,995,1105,(900,1000),'servicos/noiva.webp')
