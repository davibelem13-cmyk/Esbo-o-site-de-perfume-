import numpy as np,subprocess,json
from PIL import Image
from scipy import ndimage as ndi
I=lambda d,k:Image.open(f'{d}/{k:03d}.png').convert('RGB')
A=lambda d,k:np.asarray(I(d,k))
W,H=720,1280; out=[]; m={}
def cap(n):m[n]=len(out)
cap('alga'); out+=[A('gA',k) for k in range(10,76)]
cap('arroz'); out+=[A('g2',k) for k in range(26,96)]+[A('g2',95)]*10
cap('recheio'); out+=[A('g3',k) for k in range(2,94)]
cap('rolo'); z=1.13  # aproxima para tirar do quadro o canto direito
out+=[np.asarray(I('g4',k).transform((W,H),Image.AFFINE,(1/z,0,0,0,1/z,(H-H/z)*.55),Image.BICUBIC)) for k in range(3,38)]
cap('close'); N=42; cx,cy=275,700
for i in range(N):
    s=1.3+.14*(1-(1-i/(N-1))**2); f=I('g4',min(95,70+i)); w,h=W/s,H/s; x=min(max(cx+40-w/2,0),W-w); y=cy-h/2+30
    out.append(np.asarray(f.transform((W,H),Image.AFFINE,(1/s,0,x,0,1/s,y),Image.BICUBIC)))
cap('corte'); out+=[A('gC',k) for k in range(0,83)]; m['pausa']=m['corte']+20
cap('mesa'); out+=[A('g6',k) for k in range(16,96)]
f=I('g6',95)
for i in range(30):
    s=1+.035*(i/29)**1.5; w,h=W/s,H/s; out.append(np.asarray(f.transform((W,H),Image.AFFINE,(1/s,0,(W-w)/2,0,1/s,(H-h)*.62),Image.BICUBIC)))
cap('fim'); json.dump({k:round(v/24,3) for k,v in m.items()},open('marcas.json','w')); print({k:round(v/24,3) for k,v in m.items()},len(out))
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 720x1280 -r 24 -i - -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset fast -crf 13 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 mestre.mp4'.split(),stdin=subprocess.PIPE)
for f in out:p.stdin.write(f.tobytes())
p.stdin.close();p.wait()
S=Image.new('RGB',(2000,1068))
c=m['rolo']
for n,k in enumerate([2,m['arroz'],m['arroz']+45,m['recheio']+20,c+12,c+26,c+31,c+34, m['close'],m['corte']-1,m['corte'],m['corte']+30,m['corte']+37,m['mesa'],m['mesa']+30,len(out)-1]): S.paste(Image.fromarray(out[k]).resize((250,444)).crop((0,0,250,444)),(n%8*250,n//8*534))
S.save('k.jpg')
