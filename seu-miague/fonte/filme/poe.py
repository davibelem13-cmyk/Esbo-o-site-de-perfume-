import glob,os,sys
from PIL import Image
sys.path.insert(0,'/home/user/b/v3'); from acaba import acaba
D='/home/user/esbo-o-site-de-perfume-/seu-miague/site/assets/video-5/'
for p,q in (('cel',68),('pc',74)):
    n=t=0; os.makedirs(D+p,exist_ok=True)
    for f in glob.glob(f'/home/user/b/v3/fs_{p}/*.png'):
        i=round(int(f[-7:-4])/1.5+.01) if int(f[-7:-4])%3==0 else round((int(f[-7:-4])+.5)/1.5); o=D+f'{p}/{i:03d}.webp'
        try: acaba(Image.open(f)).save(o,quality=q,method=4)
        except OSError: continue
        n+=1;t+=os.path.getsize(o)
    print(p,n,'quadros, media',round(t/n/1024),'KB')
