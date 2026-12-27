(()=>{'use strict';
const C=window.CASA,$=s=>document.querySelector(s),calmo=(()=>{try{return localStorage.getItem('seu-miague-calmo')==='1'}catch{return false}})(),PT='assets/pratos-1/',PP='assets/preparo-1/',PF='assets/produtos-1/';
const real=v=>'R$ '+(Number.isInteger(v)?v:v.toFixed(2).replace('.',','));
const el=(t,a={},...f)=>{const e=document.createElement(t);for(const k in a){if(k==='style')for(const p in a.style)e.style.setProperty(p,a.style[p]);else if(k.startsWith('on'))e.addEventListener(k.slice(2),a[k]);else if(k in e&&k!=='width'&&k!=='height')e[k]=a[k];else e.setAttribute(k,a[k])}e.append(...f.filter(x=>x!=null));return e};
/* os efeitos tocam em todo aparelho, mesmo com as animações do Windows desligadas. Quem prefere menos movimento escolhe no rodapé. */
document.documentElement.classList.toggle('calmo',calmo);
{const b=$('#calmo');b.textContent=calmo?'Ligar os efeitos do site':'Diminuir os efeitos do site';b.onclick=()=>{try{localStorage.setItem('seu-miague-calmo',calmo?'0':'1')}catch{}location.reload()}}
const TUDO={};C.pratos.forEach(p=>TUDO[p.id]={...p,foto:p.id,g:PT+p.id+'.webp',p:PT+p.id+'-p.webp'});
PRODUTOS.forEach(p=>{const f={g:PF+p.foto+'.webp',p:PF+p.foto+'-p.webp',quad:true};TUDO[p.id]={...p,...f};(p.op||[]).forEach(o=>TUDO[o.id]={...p,...f,op:null,id:o.id,nome:`${p.nome} (${o.rot})`,preco:o.preco})});
C.combos.forEach(c=>TUDO[c.id]={...c,p:PT+c.fotos[0]+'-p.webp'});
const precoDe=p=>p.op?(p.op.every(o=>o.preco===p.op[0].preco)?'':'A partir de ')+real(Math.min(...p.op.map(o=>o.preco))):p.preco==null?'Preço a confirmar':real(p.preco)+(p.un?' '+p.un:'');

/* ---------- pedido guardado no aparelho ---------- */
const CH='seu-miague',ouvem=[];let ped={};
try{const g=JSON.parse(localStorage.getItem(CH)||'{}');for(const k in g)if(TUDO[k]&&!TUDO[k].op&&g[k]>0)ped[k]=Math.min(99,g[k]|0)}catch{}
const conta=()=>Object.values(ped).reduce((a,b)=>a+b,0),total=()=>Object.entries(ped).reduce((s,[k,n])=>s+n*(TUDO[k].preco||0),0),falta=()=>Object.keys(ped).some(k=>TUDO[k].preco==null);
const somado=()=>total()?real(total())+(falta()?' + itens a confirmar':''):'A confirmar';
function guarda(){try{localStorage.setItem(CH,JSON.stringify(ped))}catch{}}
function muda(id,d){const n=Math.max(0,Math.min(99,(ped[id]||0)+d));if(n)ped[id]=n;else delete ped[id];guarda();$('#enviado').hidden=true;ouvem.slice().forEach(f=>f(id))}
function passo(id,depois){const n=TUDO[id].nome,b=(t,r,d)=>el('button',{type:'button',ariaLabel:r+': '+n,onclick:()=>{muda(id,d);depois&&depois(d)}},t);return el('div',{className:'passo'},b('−','Tirar 1',-1),el('span',{},String(ped[id]||0)),b('+','Pôr mais 1',1))}
function controle(id,rot='Pedir'){const c=el('div',{className:'poe'}),d=()=>{const a=document.activeElement,foco=c.contains(a)&&a.textContent;
    c.replaceChildren(ped[id]?passo(id):el('button',{type:'button',className:'pega',ariaLabel:rot+': '+TUDO[id].nome,onclick:()=>{muda(id,1);aviso(TUDO[id].nome+' no pedido',id)}},rot));
    if(foco){const b=[...c.querySelectorAll('button')];(b.find(x=>x.textContent===foco)||b.at(-1)).focus({preventScroll:true})}};
  const f=x=>{if(!c.isConnected&&c.dataset.visto){ouvem.splice(ouvem.indexOf(f),1);return}if(!x||x===id)d()};ouvem.push(f);d();requestAnimationFrame(()=>c.dataset.visto=1);return c}
let tA;function aviso(t,id){if($('#ficha').open)return;const a=$('#aviso');a.replaceChildren(el('span',{},t),el('button',{type:'button',onclick:()=>{muda(id,-1);a.classList.remove('on')}},'Desfazer'));a.classList.add('on');clearTimeout(tA);tA=setTimeout(()=>a.classList.remove('on'),4000)}
const barra=()=>{const n=conta();$('#barra').hidden=!n;$('#meu-n').hidden=!n;$('#meu-n').textContent=n;$('#b-n').textContent=n===1?'1 item':n+' itens';$('#b-total').textContent=somado()};ouvem.push(barra);barra();

/* ---------- ficha do prato ---------- */
const ficha=$('#ficha');
function abreFicha(id){const p=TUDO[id];$('#f-nome').textContent=p.nome;$('#f-preco').textContent=precoDe(p);$('#f-texto').textContent=p.texto||'';ficha.classList.toggle('quad',!!p.quad);
  const v=$('#f-foto'),n=v.cloneNode();n.src=p.g;n.setAttribute('height',p.quad?900:430);v.replaceWith(n);
  $('#f-h').hidden=!p.feito;$('#f-feito').replaceChildren(...(p.feito||[]).map((t,i)=>el('li',{style:{'--i':i}},t)));
  $('#f-op').replaceChildren(...(p.op||[]).map(o=>el('div',{className:'op'},el('b',{},o.rot),el('span',{},real(o.preco)),controle(o.id))));
  $('#f-pe').hidden=!!p.op;if(!p.op)$('#f-pe').replaceChildren(...[controle(id,'Colocar no pedido'),p.un?el('div',{className:'mais'},...[5,10].map(n=>el('button',{type:'button',ariaLabel:`Pôr mais ${n}: ${p.nome}`,onclick:()=>muda(id,n)},'Pôr '+n))):null].filter(Boolean));$('#aviso').classList.remove('on');ficha.showModal();$('.f-corpo').scrollTop=0}

/* ---------- abertura: pontos da travessa ---------- */
const cx=$('#pontos');let etq,vez=0,mexeu=false;
function mostra(i){vez=i;const q=C.pontos[i],p=TUDO[q.prato];[...cx.querySelectorAll('.ponto')].forEach((b,k)=>b.classList.toggle('on',k===i));etq&&etq.remove();
  etq=el('button',{type:'button',className:'etiqueta',ariaLabel:'Ver '+p.nome,onclick:()=>abreFicha(q.prato)},el('b',{},q.nome||p.nome),el('span',{},q.dica));cx.append(etq);
  const c=cx.parentElement,w=c.clientWidth,h=c.clientHeight,r=c.getBoundingClientRect(),lw=etq.offsetWidth,lh=etq.offsetHeight,x=q.x/100*w,y=q.y/100*h;
  // fica ao lado do ponto e nunca sai da tela
  const min=12-r.left,max=document.documentElement.clientWidth-12-r.left-lw;etq.style.left=Math.max(min,Math.min(max,x-lw*.3))+'px';etq.style.top=(y-lh-26)+'px'}
C.pontos.forEach((q,i)=>cx.append(el('button',{type:'button',className:'ponto',ariaLabel:TUDO[q.prato].nome+', '+q.dica,style:{left:q.x+'%',top:q.y+'%','--i':i},onclick:()=>{mexeu=true;mostra(i)}},el('i'))));
let abreVista=true;setTimeout(()=>{if(!mexeu)mostra(0)},calmo?1500:2500);
if(!calmo)setInterval(()=>{if(!mexeu&&abreVista&&etq&&!document.hidden&&!ficha.open&&!cx.contains(document.activeElement))mostra((vez+1)%C.pontos.length)},3600);
let largura=innerWidth;addEventListener('resize',()=>{if(innerWidth!==largura){largura=innerWidth;if(etq)mostra(vez)}});
const topo=$('#topo');new IntersectionObserver(([e])=>{abreVista=e.isIntersecting;topo.classList.toggle('solta',e.isIntersecting)},{rootMargin:'-45% 0px 0px'}).observe($('#inicio'));
const rolou=()=>topo.classList.toggle('cheio',scrollY>20);addEventListener('scroll',rolou,{passive:true});rolou();

/* ---------- preparo ---------- */
const cena=$('#cena'),faca=$('#faca'),Q=[],capDe=n=>C.preparo.findIndex(c=>c.q.includes(n));
for(let n=1;n<=12;n++)cena.append(Q[n]=el('img',{alt:'',width:960,height:960,draggable:false}));
/* cada passagem é um recorte que cresce: a alga desce, o arroz abre do centro, a esteira enrola de baixo para cima */
const cheia='inset(0 0 0 0)',ENTRA={2:['inset(0 0 100% 0)',cheia,650],3:['circle(0% at 50% 46%)','circle(75% at 50% 46%)',950],4:['inset(0 0 100% 0)',cheia,500],5:['inset(100% 0 0 0)',cheia,650],6:['inset(0 0 100% 0)',cheia,500],7:['inset(100% 0 0 0)',cheia,550],8:['inset(0 0 0 100%)',cheia,350],9:['inset(0 50% 0 50%)',cheia,500],10:['polygon(54% 0,54% 0,46% 100%,46% 100%)','polygon(0 0,100% 0,100% 100%,0 100%)',320],11:['inset(0 50% 0 50%)',cheia,480],12:['circle(0% at 50% 50%)','circle(75% at 50% 50%)',850]};
const FICA={1:900,2:1300,3:1300,4:900,5:1400,6:1500,7:1000,8:1300,9:5000,10:1500,11:1600};
let atual=0,tocando=false,visto=false,rel=0,fimT=0,resta=0,anim;
const carrega=()=>{for(let n=1;n<=12;n++)if(!Q[n].src)Q[n].src=PP+n+'.webp'};
const passos=C.preparo.map((c,i)=>el('button',{type:'button',ariaLabel:'Etapa: '+c.t,onclick:()=>vai(c.q[0],true)},el('img',{src:PP+'m'+c.m+'.webp',alt:'',width:200,height:200,loading:'lazy'}),el('i')));$('#passos').append(...passos);
function escreve(t,p){const a=$('#p-t'),b=$('#p-p');if(a.textContent===t&&b.textContent===p)return;for(const[e,x]of[[a,t],[b,p]]){e.textContent=x;e.classList.remove('troca');void e.offsetWidth;e.classList.add('troca')}}
async function vai(n,direto){clearTimeout(rel);tocando=true;const meu=vai.id=(vai.id||0)+1;carrega();try{await Q[n].decode()}catch{}if(meu!==vai.id)return;
  if(anim){anim.cancel();anim=null}Q.forEach((q,i)=>{q.classList.toggle('antes',i===atual&&i!==n);q.classList.toggle('agora',i===n)});
  const troca=atual&&atual!==n,[de,ate,ms]=ENTRA[n]||['inset(0 0 100% 0)',cheia,400];
  if(troca)anim=calmo||direto?Q[n].animate([{opacity:0},{opacity:1}],{duration:320}):Q[n].animate([{clipPath:de},{clipPath:ate}],{duration:ms,easing:'cubic-bezier(.45,0,.2,1)'});
  atual=n;const k=capDe(n),c=C.preparo[k],fim=n===12,corte=n===9;
  escreve(fim?'Na mesa':corte?'Sua vez':c.t,fim?'Agora é só escolher o seu.':corte?'O rolo está pronto. Corte você.':c.p);
  const dura=(FICA[n]||0)+(troca?ms:0);
  passos.forEach((b,i)=>{i===k?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current');b.classList.toggle('feito',i!==k);const s=b.querySelector('i').style;s.setProperty('--d',i===k&&!fim?dura+'ms':'0ms');if(i===k){const j=c.q.indexOf(n);if(j===0){s.setProperty('--d','0ms');s.setProperty('--f',0);void b.offsetWidth;s.setProperty('--d',dura+'ms')}s.setProperty('--f',(j+1)/c.q.length)}else s.setProperty('--f',i<k?1:0)});
  faca.hidden=!corte;$('#p-rever').hidden=!fim;$('#p-ir').textContent=fim?'Cardápio':'Pular para o cardápio';
  if(fim){tocando=false;return}espera(dura)}
function espera(ms){resta=ms;fimT=performance.now()+ms;clearTimeout(rel);if(visto&&!document.hidden)rel=setTimeout(()=>atual===9?corta():vai(atual+1),ms)}
function para(){if(tocando&&rel){clearTimeout(rel);rel=0;resta=Math.max(300,fimT-performance.now())}}
function segue(){if(!atual)vai(1);else if(tocando&&!rel)espera(resta)}
const P=$('#preparo');
new IntersectionObserver(([e])=>{const v=e.intersectionRatio>=.45;if(v===visto)return;visto=v;v?segue():para()},{threshold:[0,.45,.9]}).observe(P);
document.addEventListener('visibilitychange',()=>{if(visto)document.hidden?para():segue()});
/* as fotos do preparo só baixam depois que a abertura está pronta */
const cedo=()=>setTimeout(carrega,1500);document.readyState==='complete'?cedo():addEventListener('load',cedo);addEventListener('scroll',carrega,{once:true,passive:true});
/* o corte: um risco com o dedo, um toque, a tecla Enter ou sozinho depois de 5 segundos */
const lin=$('#risco line');let ini=null;
const pt=e=>{const r=cena.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const risca=(a,b)=>{lin.setAttribute('x1',a[0]);lin.setAttribute('y1',a[1]);lin.setAttribute('x2',b[0]);lin.setAttribute('y2',b[1])};
function corta(a,b){if(atual!==9||faca.hidden)return;faca.hidden=true;ini=null;const w=cena.clientWidth;risca(a||[w*.54,w*.2],b||[w*.46,w*.76]);lin.animate([{opacity:1},{opacity:1,offset:.3},{opacity:0}],{duration:420});vai(10)}
faca.addEventListener('pointerdown',e=>{ini=pt(e);try{faca.setPointerCapture(e.pointerId)}catch{}risca(ini,ini);lin.style.opacity=1});
faca.addEventListener('pointermove',e=>{if(!ini)return;const p=pt(e);risca(ini,p);if(Math.hypot(p[0]-ini[0],p[1]-ini[1])>cena.clientWidth*.22){const a=ini;lin.style.opacity='';corta(a,p)}});
const solta=()=>{ini=null;lin.style.opacity=''};faca.addEventListener('pointerup',solta);faca.addEventListener('pointercancel',solta);
faca.addEventListener('click',()=>corta());
if(matchMedia('(hover:hover)').matches)faca.querySelector('span').textContent='Arraste para cortar';
$('#p-rever').onclick=()=>vai(1,true);$('#p-p').textContent=C.preparo[0].p;

/* ---------- cardápio e combos ---------- */
const img=(n,sizes)=>el('img',{srcset:`${PT}${n}-p.webp 480w, ${PT}${n}.webp 900w`,sizes,src:PT+n+'.webp',alt:'',width:900,height:430,loading:'lazy',decoding:'async'});
const cartao=(p,i)=>el('li',{className:'prato fora',style:{'--t':i%3*.09+'s'}},
  el('button',{type:'button',className:'ver',ariaLabel:p.nome+', ver preparo',onclick:()=>abreFicha(p.id)},img(p.id,'(min-width:800px) 30vw, 78vw')),
  el('div',{className:'diz'},el('h3',{},p.nome),el('p',{className:'pr'},p.preco==null?'Ver preparo':precoDe(p)),controle(p.id)));
const ficou=(p,selo,i)=>el('li',{className:'item fora',style:{'--t':i%6*.06+'s'}},
  el('button',{type:'button',className:'ver',ariaLabel:p.nome+', ver detalhes',onclick:()=>abreFicha(p.id)},el('img',{src:p.p,alt:'',width:420,height:p.quad?420:201,loading:'lazy',decoding:'async',className:p.quad?'':'solto'}),selo?el('span',{className:'selo-t'},selo):null),
  el('h4',{},p.nome),el('p',{className:'pr'},precoDe(p)),
  p.op?el('button',{type:'button',className:'pega',ariaLabel:'Escolher: '+p.nome,onclick:()=>abreFicha(p.id)},'Escolher'):controle(p.id));
/* o cardápio tem lados (frito, não frito, bebida) e, dentro de cada um, os tipos de prato */
const io=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('fora');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
const LADOS=[['frito','Fritos'],['nao','Não fritos'],['bebida','Bebidas']],TODOS=[...C.pratos.map(p=>TUDO[p.id]),...PRODUTOS.map(p=>TUDO[p.id])],filtro=$('#filtro'),busca=$('#busca');let lado='frito',tipo='';
const limpo=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');TODOS.forEach(p=>p.chave=limpo([p.nome,p.cat,p.texto||''].join(' ')));
const ordem=[...new Set([...PRODUTOS,...C.pratos].map(p=>p.cat))];
/* volta para o começo da lista quando a troca acontece com a página já lá embaixo */
function sobe(){const y=Math.ceil($('#cardapio>.cab').getBoundingClientRect().bottom+scrollY+16);if(scrollY>y)scrollTo({top:y,behavior:'instant'})}
const botoesLado=LADOS.map(([v,n])=>el('button',{type:'button',onclick:()=>{lado=v;tipo='';busca.value='';desenha();$('#tipos').scrollLeft=0;sobe()}},n));$('#lados').append(...botoesLado);
function desenha(){const q=limpo(busca.value.trim()),meus=q?TODOS.filter(p=>q.split(/\s+/).every(x=>p.chave.includes(x))):TODOS.filter(p=>p.tipo===lado);
  botoesLado.forEach((b,i)=>b.setAttribute('aria-pressed',String(!q&&LADOS[i][0]===lado)));
  $('#tipos').hidden=!!q;$('#achou').textContent=q?(meus.length?meus.length+(meus.length===1?' item encontrado':' itens encontrados'):'Nada com esse nome. Tente outra palavra, como salmão ou camarão.'):'';
  const cats=ordem.filter(c=>meus.some(p=>p.cat===c));
  $('#tipos').replaceChildren(...['',...cats].map(c=>el('button',{type:'button',ariaPressed:String(c===tipo),onclick:e=>{tipo=c;const x=$('#tipos').scrollLeft;desenha();$('#tipos').scrollLeft=x;$('#tipos [aria-pressed=true]').focus({preventScroll:true});sobe()}},c||'Tudo')));
  const vis=meus.filter(p=>q||!tipo||p.cat===tipo),dest=q?[]:vis.filter(p=>!p.quad),resto=vis.filter(p=>q||p.quad);
  $('#pratos').hidden=!dest.length;$('#pratos').replaceChildren(...dest.map(cartao));
  $('#lista').replaceChildren(...(q?[['',resto]]:cats.map(c=>[c,resto.filter(p=>p.cat===c)])).filter(g=>g[1].length).map(([c,ps])=>el('section',{className:'grupo'},c?el('h3',{},c):null,el('ul',{},...ps.map((p,i)=>ficou(p,q&&p.tipo!=='bebida'?(p.tipo==='frito'?'Frito':'Não frito'):'',i))))));
  $('#cardapio').querySelectorAll('.fora').forEach(e=>io.observe(e))}
let tB;busca.addEventListener('input',()=>{clearTimeout(tB);tB=setTimeout(()=>{desenha();sobe()},140)});busca.addEventListener('keydown',e=>{if(e.key==='Enter')busca.blur()});
/* com o filtro preso no alto da tela, o topo sai do caminho */
const preso=()=>{const r=$('#cardapio').getBoundingClientRect(),f=filtro.getBoundingClientRect();topo.classList.toggle('recolhe',f.top<=parseFloat(getComputedStyle(topo).height)&&r.bottom>140)};addEventListener('scroll',preso,{passive:true});
const LUGAR={2:[[62,0,0],[62,38,34]],3:[[56,0,0],[56,44,17],[56,7,46]],4:[[52,0,0],[52,48,9],[52,2,43],[52,48,52]]};
C.combos.forEach(c=>$('#lista-combos').append(el('li',{className:'combo fora'},
  el('div',{className:'pilha',style:{'--a':190}},...c.fotos.map((f,i)=>{const[w,x,y]=LUGAR[c.fotos.length][i],m=img(f,'(min-width:1080px) 20vw, 55vw');m.style.cssText=`--w:${w}%;--x:${x}%;--y:${y}%;--t:${i*.1}s`;return m})),
  el('h3',{},c.nome),el('p',{className:'pr'},real(c.preco)),c.dia?el('p',{className:'dia'},c.dia):null,el('p',{className:'vem'},c.vem.slice(0,-1).join(', ')+' e '+c.vem.at(-1)+'.'),controle(c.id,'Pedir combo'))));
document.querySelectorAll('.fora').forEach(e=>io.observe(e));desenha();

/* ---------- horário da casa, sempre pela hora de Pernambuco ---------- */
const DIAS=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
function horario(){const z=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Recife',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const d=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(z.weekday),h=z.hour+':'+z.minute,H=C.horario,hj=H[d],aberto=!!hj&&h>=hj[0]&&h<=hj[1];let t='';
  if(aberto)t='Aberto agora, até '+hj[1];else for(let i=0;i<8;i++){const k=(d+i)%7;if(H[k]&&(i||h<H[k][0])){t='Fechado agora. Abre '+(i===0?'hoje':i===1?'amanhã':(k===0||k===6?'no ':'na ')+DIAS[k].toLowerCase())+' às '+H[k][0];break}}
  $('#agora').textContent=t;$('#agora').classList.toggle('aberto',aberto);
  $('#dias').replaceChildren(...DIAS.map((n,i)=>el('li',i===d?{className:'hoje',ariaCurrent:'date'}:{},el('span',{},n),el('b',{},H[i]?H[i].join(' às '):'Fechado'))))}
horario();setInterval(horario,30000);

/* ---------- pedido ---------- */
const dlg=$('#pedido'),F=$('#form');
C.pagamentos.forEach((p,i)=>$('#pag').append(el('label',{},el('input',{type:'radio',name:'pagamento',value:p,defaultChecked:!i}),el('span',{},p))));
function linhas(){const ids=Object.keys(ped),u=$('#linhas');$('#nada').hidden=!!ids.length;$('#cheio').hidden=$('#pe').hidden=!ids.length;
  u.replaceChildren(...ids.map(id=>{const t=TUDO[id],li=el('li',{},el('img',{src:t.p,alt:'',width:72,height:t.quad?72:35}),el('div',{},el('b',{},t.nome),el('small',{},t.preco==null?'Preço a confirmar':real(t.preco*ped[id]))),passo(id,d=>{const b=u.querySelectorAll(`[data-id="${id}"] button`);(b[d>0?1:0]||dlg.querySelector('[data-fecha]')).focus({preventScroll:true})}));li.dataset.id=id;return li}));$('#d-total').textContent=somado()}
const modo=()=>{const e=F.modo.value==='Entrega';$('#c-end').hidden=!e;$('#d-nota').textContent=e?'A casa confirma o total e a taxa de entrega no WhatsApp.':'A casa confirma o total e o endereço no WhatsApp.';$('#c-troco').hidden=F.pagamento.value!=='Dinheiro'};
ouvem.push(()=>{if(dlg.open)linhas()});modo();F.addEventListener('change',modo);
const abrePed=()=>{linhas();$('#aviso').classList.remove('on');dlg.showModal()};['#abrir','#meu','#pedir'].forEach(s=>$(s).onclick=abrePed);
for(const d of[dlg,ficha]){d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-fecha]'))d.close()})}
$('#ver-card').onclick=()=>{dlg.close();$('#cardapio').scrollIntoView()};
const erro=(c,m)=>{$('#e-'+c).textContent=m;F[c].setAttribute('aria-invalid',String(!!m));if(m)F[c].setAttribute('aria-describedby','e-'+c);return m?F[c]:null};
F.addEventListener('input',e=>{if(e.target.getAttribute('aria-invalid')==='true')erro(e.target.name,'')});
F.addEventListener('submit',e=>{e.preventDefault();if(!conta())return;const ent=F.modo.value==='Entrega',v=n=>F[n].value.trim();
  const e1=erro('nome',v('nome')?'':'Escreva seu nome para a casa saber de quem é o pedido.'),e2=erro('endereco',!ent||v('endereco').length>7?'':'Escreva rua, número e bairro da entrega.');if(e1||e2){const a=e1||e2;a.focus({preventScroll:true});a.closest('.campo').scrollIntoView({block:'center'});return}
  const junto=[...F.querySelectorAll('[name=junto]:checked')].map(x=>x.value);
  const m=[`Olá! Quero fazer um pedido no ${C.nome}.`,'',...Object.entries(ped).map(([k,n])=>{const t=TUDO[k];return`${n}x ${t.nome}: ${t.preco==null?'preço a confirmar':real(n*t.preco)}`+(t.vem?`\n   (${t.vem.join(', ')})`+(t.dia?`\n   (${t.dia})`:''):'')}),'',`*Total: ${somado()}*${ent?' + taxa de entrega':''}`,'',`Nome: ${v('nome')}`,ent?`Entrega em: ${v('endereco')}`:'Vou buscar no local',`Pagamento: ${F.pagamento.value}${F.pagamento.value==='Dinheiro'&&v('troco')?' (troco para '+v('troco')+')':''}`,`Vai junto: ${junto.join(', ')||'nada'}`];
  if(v('obs'))m.push('Observação: '+v('obs'));
  window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(m.join('\n'))}`,'_blank','noopener');$('#enviado').hidden=false});
$('#limpar').onclick=()=>{ped={};guarda();ouvem.slice().forEach(f=>f());$('#enviado').hidden=true;dlg.close()};
})();
