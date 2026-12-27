import sys,numpy as np
from PIL import Image,ImageFilter
# estica as faixas lisas do alto e do pe para chegar em 9:16
for k in sys.argv[1:]:
    i=Image.open(f'q{k}.png').convert('RGB'); W,h=i.size; H=round(W*16/9); e=(H-h)//2; f=50
    o=Image.new('RGB',(W,H)); o.paste(i,(0,e))
    o.paste(i.crop((0,0,W,f)).resize((W,e+f),Image.BICUBIC),(0,0)); o.paste(i.crop((0,h-f,W,h)).resize((W,H-e-h+f),Image.BICUBIC),(0,e+h-f))
    o.resize((1080,1920),Image.LANCZOS).save(f'p{k}.jpg',quality=95)
