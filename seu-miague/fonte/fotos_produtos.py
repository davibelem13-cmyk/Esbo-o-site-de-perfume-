import json,sys,os
import numpy as np, onnxruntime as ort
from PIL import Image
J=json.load(open('/home/user/b/itens.json'));o=ort.SessionOptions();o.intra_op_num_threads=1
S=ort.InferenceSession('/home/user/b/m/isnet.onnx',o);n=S.get_inputs()[0].name
OUT='/home/user/esbo-o-site-de-perfume-/seu-miague/site/assets/produtos-1/';os.makedirs(OUT,exist_ok=True)
def alfa(i):
    a=np.asarray(i.resize((1024,1024)),np.float32)/255-.5
    r=S.run(None,{n:a.transpose(2,0,1)[None]})[0][0,0];r=(r-r.min())/(r.max()-r.min()+1e-6)
    return Image.fromarray((r*255).astype('uint8')).resize(i.size)
BEB=[k for k in range(52,85)]+list(range(101,114))
p,t=int(sys.argv[1]),int(sys.argv[2])
for x in J[p::t]:
    k=x['k'];i=Image.open(f'/home/user/b/i/{k}.jpg').convert('RGB');W,H=i.size
    m=alfa(i);b=m.point(lambda v:255*(v>110)).getbbox() or (0,0,W,H)
    if k in BEB:
        c=i.convert('RGBA');c.putalpha(m);c=c.crop(b)
        for lado,suf in((420,'-p'),(800,'')):
            T=Image.new('RGB',(1,2));T.putdata([(255,255,255),(250,222,219)]);T=T.resize((lado,lado),Image.BILINEAR)
            f=min(lado*.84/c.height,lado*.8/c.width);d=c.resize((round(c.width*f),round(c.height*f)),Image.LANCZOS)
            T.paste(d,((lado-d.width)//2,(lado-d.height)//2),d);T.save(OUT+f'{k}{suf}.webp',quality=80,method=5)
    else:
        L=min(W,H);l=int(min(L,max(max(b[2]-b[0],b[3]-b[1])*1.12,L*.55)))
        cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2;X=int(min(max(cx-l/2,0),W-l));Y=int(min(max(cy-l/2,0),H-l))
        q=i.crop((X,Y,X+l,Y+l))
        q.resize((420,420),Image.LANCZOS).save(OUT+f'{k}-p.webp',quality=74,method=5)
        q.resize((min(l,800),)*2,Image.LANCZOS).save(OUT+f'{k}.webp',quality=76,method=5)
