(()=>{'use strict';
const L=window.LOJA,$=s=>document.querySelector(s),pasta='assets/pratos-1/',calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const real=v=>'R$ '+(Number.isInteger(v)?v:v.toFixed(2).replace('.',','));
const el=(t,a={},...f)=>{const e=document.createElement(t);for(const k in a){if(k==='style')for(const p in a.style)e.style.setProperty(p,a.style[p]);else if(k.startsWith('on'))e.addEventListener(k.slice(2),a[k]);else if(k in e&&k!=='width'&&k!=='height')e[k]=a[k];else e.setAttribute(k,a[k])}e.append(...f.filter(x=>x!=null));return e};
const pecas=n=>n===1?'1 unidade':n+' unidades';

/* tudo o que se pode pedir, pelo id */
const TUDO={};
L.itens.forEach(i=>{const p=L.pratos[i.prato];TUDO[i.id]={...i,preco:p.preco,cor:p.cor,borda:p.borda,foto:i.id,det:pecas(i.un)}});
L.combinados.forEach(c=>TUDO[c.id]={...c,cor:'#b9793c',borda:'#d9a469',madeira:true,foto:c.id,det:c.un+' peças'});
L.bebidas.forEach(b=>TUDO[b.id]={...b,cor:'#8fb4ff',borda:'#ffffff',det:b.un});

/* ---------- bandeja ---------- */
let band={},hashis=1;const CH='volta-e-meia';
try{const g=JSON.parse(localStorage.getItem(CH)||'{}');for(const k in g)if(TUDO[k]&&g[k]>0)band[k]=Math.min(30,g[k]|0)}catch{}
const total=()=>Object.entries(band).reduce((s,[k,n])=>s+n*TUDO[k].preco,0),conta=()=>Object.values(band).reduce((a,b)=>a+b,0);
const ouvem=[];
function muda(id,d){const n=Math.max(0,Math.min(30,(band[id]||0)+d));n?band[id]=n:delete band[id];try{localStorage.setItem(CH,JSON.stringify(band))}catch{};$('#enviado').hidden=true;ouvem.forEach(f=>f(id))}
function passo(caixa,nome,ler,mexe){caixa.replaceChildren(el('button',{type:'button',ariaLabel:'Tirar 1: '+nome,onclick:()=>mexe(-1)},'−'),el('span',{},String(ler())),el('button',{type:'button',ariaLabel:'Pôr mais 1: '+nome,onclick:()=>mexe(1)},'+'))}
/* botão que vira contador */
function controle(id,rot='Pegar'){const c=el('div',{className:'poe'});
  const d=()=>{const foco=c.contains(document.activeElement)&&document.activeElement.textContent;
    if(band[id]){const p=el('div',{className:'passo'});passo(p,TUDO[id].nome,()=>band[id],k=>muda(id,k));c.replaceChildren(p)}
    else c.replaceChildren(el('button',{type:'button',className:'pega',ariaLabel:rot+': '+TUDO[id].nome,onclick:()=>muda(id,1)},rot));
    if(foco){const b=[...c.querySelectorAll('button')];(b.find(x=>x.textContent===foco)||b[b.length-1]).focus({preventScroll:true})}};
  ouvem.push(x=>{if(!x||x===id)d()});d();return c}

const barra=()=>{const n=conta();$('#barra').hidden=!n;if(!n)return;$('#b-total').textContent=real(total());$('#b-n').textContent=n===1?'1 item':n+' itens';
  const t=[];for(const k in band)for(let i=0;i<band[k];i++)t.push(TUDO[k]);
  $('#pilha').replaceChildren(...t.slice(-6).map((p,i)=>el('i',{className:p.madeira?'madeira':'',style:{bottom:3+i*6+'px','--c':p.cor,'--b':p.borda}})))};
ouvem.push(barra);

let tAviso;function aviso(txt,id){const a=$('#aviso');a.replaceChildren(el('span',{},txt),el('button',{type:'button',onclick:()=>{muda(id,-1);a.classList.remove('on')}},'Desfazer'));a.classList.add('on');clearTimeout(tAviso);tAviso=setTimeout(()=>a.classList.remove('on'),4500)}

/* ---------- cardápio ---------- */
const foto=(id,w=720,h=630)=>el('img',{src:pasta+id+'.webp',alt:'',width:w,height:h,loading:'lazy',decoding:'async'});
const FILTROS=[['','Tudo'],['salmao','Com salmão'],['quente','Fritos e grelhados'],['semcru','Sem peixe cru'],['veg','Sem peixe nem camarão']];
const cartoes=[];
for(const k in L.pratos){const p=L.pratos[k],g=el('div',{className:'itens'}),b=el('div',{className:'grupo',style:{'--c':p.cor,'--b':p.borda,'--t':p.traco||p.cor}},el('div',{className:'g-topo'},el('span',{className:'disco'}),el('h3',{},p.nome),el('p',{},real(p.preco))),g);
  L.itens.filter(i=>i.prato===k).forEach(i=>{const c=el('article',{className:'item'},foto(i.id),el('h4',{},i.nome),el('p',{className:'un'},pecas(i.un)),el('p',{className:'tx'},i.texto),controle(i.id));cartoes.push([c,i,b]);g.append(c)});
  $('#grupos').append(b);$('#legenda').append(el('li',{style:{'--c':p.cor,'--b':p.borda}},el('span',{className:'disco'}),real(p.preco)))}
FILTROS.forEach(([f,n],q)=>$('#filtros').append(el('button',{type:'button',ariaPressed:String(!q),onclick:e=>{
  for(const b of $('#filtros').children)b.ariaPressed=String(b===e.currentTarget);
  const vis=new Set();cartoes.forEach(([c,i,b])=>{const s=!f||i.tem.includes(f);c.hidden=!s;if(s)vis.add(b)});for(const b of $('#grupos').children)b.hidden=!vis.has(b)}},n)));
L.combinados.forEach((c,i)=>$('#tabuas').append(el('article',{className:'tabua',style:{'--k':[66,84,100][i]+'%'}},el('div',{className:'t-foto'},foto(c.id,1040,910)),el('h3',{},c.nome),el('p',{className:'pr'},el('span',{},c.un+' peças'),el('span',{},real(c.preco))),el('p',{className:'vem'},c.texto+' Vem com '+c.vem.slice(0,-1).join(', ')+' e '+c.vem.at(-1)+'.'),controle(c.id,'Pegar a tábua'))));
L.bebidas.forEach(b=>$('#lista-bebidas').append(el('li',{},el('div',{},el('b',{},b.nome),el('small',{},b.un)),el('span',{},real(b.preco)),controle(b.id))));

/* ---------- esteira ---------- */
const bal=$('.balcao'),cv=$('#esteira'),cx=cv.getContext('2d'),camada=$('#pratos');
let G,P=[],anda=0,vel=0,parada=false,vista=true,ult=0,preso=null,pedeQuadro=0;
const ORDEM=['nigirisalmao','hot','pepino','joy','california','camarao','sashimi','filadelfia','tamago','flambado','skin','atum','hossosalmao','temaki'];
function mede(){const w=bal.clientWidth,h=bal.clientHeight,cel=w<720,p=cel?Math.min(116,w*.275):Math.min(196,h*.205,Math.max(140,w*.128)),faixa=p*.92;
  const mx=cel?p*.3:Math.max(p*.62,(w-1500)/2),mt=p*.56,x0=mx,x1=w-mx,y0=mt,y1=h-p*.52,r=Math.min((x1-x0)/2,(y1-y0)/2,cel?p*1.0:1e4);
  const a=x1-x0-2*r,b=y1-y0-2*r,c=Math.PI*r/2;G={w,h,p,faixa,x0,x1,y0,y1,r,a,b,c,per:2*(a+b)+4*c};
  const dpr=Math.min(2,devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
  const alto=!cel&&h>w,larg=cel?x1-x0-faixa-34:alto?x1-x0-faixa-70:Math.min(x1-x0-faixa-r*.75,820);bal.style.setProperty('--dentro',larg+'px');bal.style.setProperty('--titulo',(alto?larg/6.1:cel?Math.min(larg/6.1,(h-300)/9):Math.min(larg/9.6,(y1-y0-faixa-205)/2.3))+'px');camada.style.setProperty('--p',p+'px');
  const n=Math.floor(G.per/(p*1.14));
  if(n!==P.length){camada.replaceChildren();P=Array.from({length:n},(_,i)=>{const id=ORDEM[i%ORDEM.length],t=TUDO[id];
    const b=el('button',{type:'button',className:'fora',ariaLabel:`Pegar ${t.nome}, ${t.det}, ${real(t.preco)}`,tabIndex:i<ORDEM.length?0:-1,onclick:()=>pega(o)},el('img',{src:pasta+'p/'+id+'.webp',alt:'',draggable:false}),el('span',{className:'rot'},t.nome+', '+real(t.preco)));
    const o={id,b,i};b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')preso=o});b.addEventListener('pointerleave',()=>{if(preso===o)preso=null});b.addEventListener('pointerdown',()=>preso=o);b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))preso=o});b.addEventListener('blur',()=>{if(preso===o)preso=null});
    b.addEventListener('pointercancel',()=>preso=null);b.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')preso=null});
    camada.append(b);setTimeout(()=>b.classList.remove('fora'),calmo?0:150+i*70);return o})}
  desenha()}
/* ponto e direção a uma distância s do começo da volta */
function ponto(s){const {x0,x1,y0,y1,r,a,b,c,per}=G;s=((s%per)+per)%per;const arco=(cx,cy,t0,u)=>{const t=t0+u/r;return[cx+r*Math.cos(t),cy+r*Math.sin(t),t+Math.PI/2]},H=Math.PI/2;
  if(s<a)return[x0+r+s,y0,0];s-=a;if(s<c)return arco(x1-r,y0+r,-H,s);s-=c;if(s<b)return[x1,y0+r+s,H];s-=b;if(s<c)return arco(x1-r,y1-r,0,s);s-=c;
  if(s<a)return[x1-r-s,y1,2*H];s-=a;if(s<c)return arco(x0+r,y1-r,H,s);s-=c;if(s<b)return[x0,y1-r-s,3*H];s-=b;return arco(x0+r,y0+r,2*H,s)}
function desenha(){const {w,h,faixa:f,x0,x1,y0,y1,r,per,p}=G;cx.clearRect(0,0,w,h);
  const trilho=(l,cor,dy=0)=>{cx.beginPath();cx.roundRect(x0,y0+dy,x1-x0,y1-y0,r);cx.lineWidth=l;cx.strokeStyle=cor;cx.stroke()};
  trilho(f+14,'#1d3fa8',7);trilho(f+14,'#e8eefc');trilho(f,'#16265f');
  const n=Math.round(per/(f*.36)),d=per/n;cx.lineWidth=2;cx.strokeStyle='#3a56a8';cx.beginPath();
  for(let i=0;i<n;i++){const[x,y,t]=ponto(anda%d+i*d),q=f*.62,cx0=x-Math.cos(t)*q*.62,cy0=y-Math.sin(t)*q*.62,ab=.92;cx.moveTo(cx0+q*Math.cos(t-ab),cy0+q*Math.sin(t-ab));cx.arc(cx0,cy0,q,t-ab,t+ab)}cx.stroke();
  cx.fillStyle='#0a123099';for(const o of P){const[x,y]=ponto(anda+o.i*per/P.length);if(!o.b.classList.contains('fora')){cx.beginPath();cx.ellipse(x,y+p*.07,p*.4,p*.3,0,0,7);cx.fill()}
    o.b.style.transform=`translate3d(${(x-p/2).toFixed(2)}px,${(y-p*.4).toFixed(2)}px,0)`;const z=Math.round(y/8);if(z!==o.z)o.b.style.zIndex=o.z=z}}
function quadro(t){pedeQuadro=0;const dt=Math.min(.05,(t-ult)/1000||0);ult=t;const alvo=parada?0:preso?G.p*.03:G.p*(calmo?.18:.34);vel+=(alvo-vel)*Math.min(1,dt*6);if(vel>.05){anda=(anda+vel*dt)%G.per;desenha()}else if(P.some(o=>o.muda)){desenha()}gira()}
function gira(){if(!pedeQuadro&&vista&&!document.hidden)pedeQuadro=requestAnimationFrame(quadro)}
function pega(o){if(o.b.classList.contains('fora'))return;const r=o.b.getBoundingClientRect(),t=TUDO[o.id];muda(o.id,1);aviso('+ '+t.nome+', '+real(t.preco),o.id);
  const teclado=o.b.matches(':focus-visible');if(!teclado){o.b.classList.add('fora');o.muda=1;setTimeout(()=>{o.b.classList.remove('fora');o.muda=0},2200)}preso=teclado?o:null;
  if(calmo)return;const im=el('img',{className:'voa',src:pasta+'p/'+o.id+'.webp',alt:'',style:{width:r.width+'px'}});document.body.append(im);const b=$('#pilha').getBoundingClientRect(),x=b.left+27-r.width/2,y=b.top+10-r.height/2;
  im.animate([{transform:`translate(${r.left}px,${r.top}px) scale(1)`},{transform:`translate(${(r.left+x)/2}px,${Math.min(r.top,y)-40}px) scale(1.1)`,offset:.45},{transform:`translate(${x}px,${y}px) scale(.3)`,opacity:.6}],{duration:620,easing:'cubic-bezier(.4,.1,.4,1)'}).onfinish=()=>im.remove()}
$('#parar').onclick=e=>{parada=!parada;e.currentTarget.ariaPressed=String(parada);e.currentTarget.textContent=parada?'Ligar a esteira':'Parar a esteira'};
new IntersectionObserver(([e])=>{vista=e.isIntersecting;ult=performance.now();gira()}).observe(bal);
document.addEventListener('visibilitychange',()=>{ult=performance.now();gira()});
new ResizeObserver(()=>mede()).observe(bal);mede();gira();

/* ---------- pedido ---------- */
const dlg=$('#bandeja'),F=$('#pedido');
L.pagamentos.forEach((p,i)=>$('#pag').append(el('label',{},el('input',{type:'radio',name:'pagamento',value:p,defaultChecked:!i}),el('span',{},p))));
function linhas(){const u=$('#linhas'),ids=Object.keys(band);u.replaceChildren(...(ids.length?ids.map(id=>{const t=TUDO[id],p=el('div',{className:'passo'});passo(p,t.nome,()=>band[id],k=>{muda(id,k);const b=u.querySelectorAll(`[data-id="${id}"] button`);(b[k>0?1:0]||$('#fechar')).focus({preventScroll:true})});
    const li=el('li',{},t.foto?el('img',{src:pasta+(t.madeira?'':'p/')+t.foto+'.webp',alt:'',width:62,height:54}):el('span',{className:'disco',style:{'--c':t.cor,'--b':t.borda}}),el('div',{},el('b',{},t.nome),el('small',{},t.det+', '+real(t.preco*band[id]))),p);li.dataset.id=id;return li}):[el('li',{className:'nada'},'A bandeja está vazia. Feche aqui e pegue um prato na esteira.')]));
  $('#d-total').textContent=real(total());F.querySelector('[type=submit]').hidden=!ids.length}
const verHashi=()=>passo($('#hashi'),'hashi',()=>hashis,k=>{hashis=Math.max(0,Math.min(20,hashis+k));verHashi();$('#hashi').children[k>0?2:0].focus()});
const modo=()=>{const e=F.modo.value==='Entrega';$('#c-end').hidden=!e;$('#d-taxa').textContent=e?'A taxa de entrega é combinada no WhatsApp.':'O endereço para buscar vai pelo WhatsApp.';$('#c-troco').hidden=F.pagamento.value!=='Dinheiro'};
ouvem.push(()=>{if(dlg.open)linhas()});verHashi();modo();F.addEventListener('change',modo);
$('#abrir').onclick=()=>{linhas();$('#aviso').classList.remove('on');dlg.showModal()};$('#fechar').onclick=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
const erro=(c,m)=>{$('#e-'+c).textContent=m;F[c].setAttribute('aria-invalid',String(!!m));if(m)F[c].setAttribute('aria-describedby','e-'+c);return m?F[c]:null};
F.addEventListener('input',e=>{if(e.target.getAttribute('aria-invalid')==='true')erro(e.target.name,'')});
F.addEventListener('submit',e=>{e.preventDefault();if(!conta())return;const ent=F.modo.value==='Entrega',v=n=>F[n].value.trim();
  const e1=erro('nome',v('nome')?'':'Escreva seu nome para a loja saber de quem é o pedido.'),e2=erro('endereco',!ent||v('endereco').length>7?'':'Escreva rua, número e bairro da entrega.');if(e1||e2){const a=e1||e2;a.focus({preventScroll:true});a.closest('.campo').scrollIntoView({block:'center'});return}
  const junto=[...F.querySelectorAll('[name=junto]:checked')].map(x=>x.value);
  const m=[`Olá! Quero fazer um pedido no ${L.nome}.`,'',...Object.entries(band).map(([k,n])=>`${n}x ${TUDO[k].nome} (${TUDO[k].det}): ${real(n*TUDO[k].preco)}`),'',`*Total: ${real(total())}*${ent?' + taxa de entrega':''}`,'',`Nome: ${v('nome')}`,ent?`Entrega em: ${v('endereco')}`:'Vou buscar no local',`Pagamento: ${F.pagamento.value}${F.pagamento.value==='Dinheiro'&&v('troco')?' (troco para '+v('troco')+')':''}`,`Hashis: ${hashis}`,`Vai junto: ${junto.join(', ')||'nada'}`];
  if(v('obs'))m.push('Observação: '+v('obs'));
  window.open(`https://wa.me/${L.whatsapp}?text=${encodeURIComponent(m.join('\n'))}`,'_blank','noopener');$('#enviado').hidden=false});
$('#limpar').onclick=()=>{band={};try{localStorage.removeItem(CH)}catch{};ouvem.forEach(f=>f());$('#enviado').hidden=true;dlg.close()};
barra();
})();
