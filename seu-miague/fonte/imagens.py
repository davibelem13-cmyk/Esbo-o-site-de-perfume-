"""Prepara as imagens do site a partir das fotos do esboço.
Uso: python imagens.py PASTA_DAS_FOTOS ../site/assets
As seis primeiras fotos do preparo são alinhadas pela esteira de bambu, para a troca parecer um vídeo só."""
import sys
from PIL import Image
O,D=sys.argv[1:3]
L=960
# esteira de cada quadro na folha (x0,x1,y0,y1), medida com a folha em 1600x1200
M={1:(85,301,82,342),2:(484,697,73,340),3:(882,1115,65,338),4:(1268,1525,86,335),5:(80,304,478,740),6:(466,720,485,735)}
q=Image.open(f'{O}/q12.png').convert('RGB'); e=q.width/1600; c=q.width/4
for n in range(1,13):
    x,y=(n-1)%4*c,(n-1)//4*c
    p=q.crop((round(x+12),round(y+12),round(x+c-12),round(y+c-12)))
    if n==12: p=Image.open(f'{O}/m2_6.jpg').convert('RGB'); p=p.crop((0,0,min(p.size),min(p.size)))
    if n in M:
        a,b,t,u=[v*e for v in M[n]]; a-=x+12; b-=x+12; t-=y+12; u-=y+12
        # todas ficam com a mesma largura e altura de esteira, no mesmo lugar
        k,kv=L*.60/(b-a),L*.70/(u-t); mx,my=(a+b)/2,(t+u)/2
        G=Image.new('RGB',(p.width*2,p.height*2)); m=p.width//2
        G.paste(p.resize((8,8)).resize(G.size,Image.BICUBIC)); 
        G.paste(p.crop((0,0,p.width,1)).resize((p.width,m)),(m,0)); G.paste(p.crop((0,p.height-1,p.width,p.height)).resize((p.width,m)),(m,m+p.height))
        G.paste(p.crop((0,0,1,p.height)).resize((m,p.height)),(0,m)); G.paste(p.crop((p.width-1,0,p.width,p.height)).resize((m,p.height)),(m+p.width,m))
        G.paste(p,(m,m)); w,h=L/k,L/kv
        p=G.crop((round(m+mx-w/2),round(m+my-h*.505),round(m+mx+w/2),round(m+my+h*.495)))
    p=p.resize((L,L),Image.LANCZOS); p.save(f'{D}/preparo-1/{n}.webp',quality=80,method=5)
    if n in (2,3,6,8,10): p.resize((200,200),Image.LANCZOS).save(f'{D}/preparo-1/m{n}.webp',quality=78)
t=Image.open(f'{O}/m2_6.jpg').convert('RGB'); t.save(f'{D}/pratos-1/travessa.webp',quality=84,method=5)
for n in range(1,10):
    i=Image.open(f'{O}/pl{n}.png').convert('RGBA')
    for w,s in((900,''),(480,'-p')): j=i.copy(); j.thumbnail((w,w)); j.save(f'{D}/pratos-1/{n}{s}.webp',quality=82,method=5)
s=Image.open(f'{O}/selo.png').convert('RGBA'); s.resize((560,568)).save(f'{D}/marca/selo.webp',quality=88); s.resize((180,182)).save(f'{D}/marca/selo-p.png')
n=Image.open(f'{O}/nome-b.png').convert('RGBA'); n.thumbnail((900,900)); n.save(f'{D}/marca/nome.webp',quality=90)
# imagem que aparece quando o link é enviado
P=Image.new('RGB',(1200,630),'#d7000e'); T=t.resize((760,745)); m=Image.new('L',(760,745),255)
for x in range(110): m.paste(int(x/110*255),(x,0,x+1,745))
P.paste(T,(440,-60),m); n=n.resize((470,round(470*n.height/n.width))); P.paste(n,(50,240),n); P.save(f'{D}/marca/previa.jpg',quality=86)
