import sys
from PIL import Image
o,l,*s=sys.argv[1:]; l=int(l); F=[]
for x in s: c,r=x.split(':'); a,b,p=map(int,r.split('-')); F+=[f'q{c}/{i:03d}.png' for i in range(a,b+1,p)]
S=Image.new('RGB',(l*240,-(-len(F)//l)*427))
for k,f in enumerate(F): S.paste(Image.open(f).resize((240,427)),(k%l*240,k//l*427))
S.save(o)
