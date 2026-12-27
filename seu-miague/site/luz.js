/* Shader do filme do preparo (WebGL): raios de luz, brilho que segue o dedo, ondulação ao toque e mistura entre quadros.
   Sem placa de vídeo, ou com os efeitos diminuídos, o app.js desenha o quadro puro. */
window.criaLuz=function(tela){
  const g=tela.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});if(!g)return null;
  const V='attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const F=`precision highp float;varying vec2 u;uniform sampler2D A,B;uniform float mx,t,vel,asp,forca;uniform vec2 luz,px;uniform vec3 onda[3];
  float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
  float r1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
  vec3 q(vec2 w){vec3 a=texture2D(A,w).rgb;return mx>.01?mix(a,texture2D(B,w).rgb,mx):a;}
  float alt(vec2 w){return dot(texture2D(A,w).rgb,vec3(.25,.6,.15));}
  void main(){
    vec2 k=vec2(1.,asp),w=u;
    for(int i=0;i<3;i++){float id=onda[i].z;if(id<2.2){vec2 d=(u-onda[i].xy)*k;float l=length(d)+1e-4,fr=id*.75;
      float a=sin((l-fr)*46.)*exp(-pow((l-fr)*7.,2.))*exp(-id*1.9);w+=d/l/k*a*.016*forca;}}
    vec2 c=(u-.5)*vel*.010*forca;
    vec3 m=q(w);vec3 cor=vec3(q(w+c).r,m.g,q(w-c).b);
    /* relevo tirado da propria imagem: a luz do dedo acende o que tem volume */
    float h=alt(w),mi=min(cor.r,min(cor.g,cor.b)),ma=max(cor.r,max(cor.g,cor.b)),comida=smoothstep(.12,.42,mi/(ma+.04));
    vec3 N=normalize(vec3((h-alt(w+vec2(px.x,0.)))*2.6,(h-alt(w+vec2(0.,px.y)))*2.6,1.));
    vec2 dl=(luz-u)*k;float cai=exp(-dot(dl,dl)*5.5);vec3 L=normalize(vec3(dl,.34)),H=normalize(L+vec3(0.,0.,1.));
    float dif=dot(N,L),esp=pow(max(dot(N,H),0.),46.);
    float folga=1.-smoothstep(.45,.95,ma);cor*=1.+forca*cai*(.08+.30*comida*dif)*(.18+.82*folga);cor*=1.-forca*(1.-cai)*.10;
    cor+=forca*cai*comida*esp*(.10+.55*h)*(.35+.65*folga)*vec3(1.,.90,.74)*.55;
    /* raios de luz vindos do alto, a esquerda */
    vec2 o=(u-vec2(-.08,-.16))*k;float an=atan(o.y,o.x),ds=length(o)/length(k*1.15);
    float raio=r1(an*11.+t*.10)*.6+r1(an*27.-t*.16)*.4;raio=smoothstep(.42,.95,raio)*pow(max(0.,1.-ds),1.5);
    vec3 br=vec3(1.,.72,.50)*raio*.34*forca;cor=1.-(1.-cor)*(1.-br);
    cor+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022*forca;
    gl_FragColor=vec4(cor,1.);}`;
  let pr,U,tx,lt=false;const naTela=[-1,-1],ondas=[[0,0,9],[0,0,9],[0,0,9]];let vz=0;
  function liga(){
    const s=(y,c)=>{const x=g.createShader(y);g.shaderSource(x,c);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x)||'shader');return x};
    pr=g.createProgram();g.attachShader(pr,s(g.VERTEX_SHADER,V));g.attachShader(pr,s(g.FRAGMENT_SHADER,F));g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error('link');g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const p=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(p);g.vertexAttribPointer(p,2,g.FLOAT,false,0,0);
    U=n=>U[n]??(U[n]=g.getUniformLocation(pr,n));
    tx=[0,1].map(i=>{const x=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,x);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);return x});
    naTela[0]=naTela[1]=-1;g.uniform1i(U('A'),0);g.uniform1i(U('B'),1)}
  try{liga()}catch(e){console.warn('Shader desligado:',e.message);return{falhou:true}}
  tela.addEventListener('webglcontextlost',e=>{e.preventDefault();lt=true});tela.addEventListener('webglcontextrestored',()=>{try{liga();lt=false}catch{}});
  const poe=(i,id,b)=>{if(naTela[i]===id)return;g.activeTexture(g.TEXTURE0+i);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,b);naTela[i]=id};
  return{
    toca(x,y){ondas[vz=(vz+1)%3]=[x,y,0]},
    mexendo:()=>ondas.some(o=>o[2]<2.2),
    zera(){naTela[0]=naTela[1]=-1},
    pinta({ia,a,ib,b,mx,t,dt,vel,luz,forca}){if(lt)return;
      /* se o quadro de baixo ja esta na outra textura, troca as unidades em vez de enviar de novo */
      if(naTela[0]!==ia&&naTela[1]===ia){naTela.reverse();tx.reverse();tx.forEach((x,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,x)})}
      poe(0,ia,a);if(b)poe(1,ib,b);
      g.viewport(0,0,tela.width,tela.height);g.uniform1f(U('mx'),b?mx:0);g.uniform1f(U('t'),t);g.uniform1f(U('vel'),vel);g.uniform1f(U('asp'),a.height/a.width);g.uniform1f(U('forca'),forca);
      g.uniform2f(U('luz'),luz[0],luz[1]);g.uniform2f(U('px'),2.2/a.width,2.2/a.height);for(const o of ondas)o[2]+=dt;g.uniform3fv(U('onda[0]'),ondas.flat());
      g.drawArrays(g.TRIANGLES,0,3)}}};
