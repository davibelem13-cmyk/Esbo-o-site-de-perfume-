# recorta os produtos das fotos do estúdio (rede isnet, do projeto rembg)
import onnxruntime as o,numpy as np,cv2
s=o.InferenceSession('seg/isnet.onnx');n=s.get_inputs()[0].name;P='/mnt/project-files/center-moveis/quadros-estudio-hd/';out=[]
for f,(a,b) in {'2-sofa':(1300,2500),'3-geladeira':(600,2800),'4-televisao':(1000,2300),'5-fogao':(1150,2800)}.items():
    im=cv2.imread(P+f+'.jpg')[a:b];h,w=im.shape[:2];x=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32);x=(x/x.max()-.5)
    m=s.run(None,{n:x.transpose(2,0,1)[None].astype(np.float32)})[0][0,0];m=(m-m.min())/(m.max()-m.min());m=cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC);m=np.clip((m-.3)/.4,0,1)
    cv2.imwrite('seg/'+f+'.png',np.dstack([im,(m*255).astype(np.uint8)]));c=np.uint8(im*m[...,None]+np.float32([190,230,190])*(1-m[...,None]));out.append(cv2.resize(c,(int(w*700/h),700)))
cv2.imwrite('t.jpg',np.hstack(out))
