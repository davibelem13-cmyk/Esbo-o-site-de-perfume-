(()=>{'use strict';
const C=window.CASA,$=s=>document.querySelector(s),calmo=(()=>{try{return localStorage.getItem('seu-miague-calmo')==='1'}catch{return false}})(),PT='assets/pratos-1/',PF='assets/produtos-1/';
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

/* ---------- preparo: o filme toca sozinho quando aparece na tela e para no prato pronto ---------- */
const P=$('#preparo'),V=$('#filme'),denovo=$('#denovo'),CAP=C.preparo.cap,largo=matchMedia('(min-width:800px) and (min-aspect-ratio:1/1)'),rede=navigator.connection||{},fraca=rede.saveData||/2g|3g/.test(rede.effectiveType||'')||rede.downlink<5;
let naTela=false,acabou=false,parado=calmo,capAtual=-1,anda=0;
/* só baixa quando a pessoa começa a mexer na página, e internet fraca recebe a versão leve */
function carrega(){const p='assets/abertura-1/'+(largo.matches?'pc':'cel'),f=p+(fraca?'-leve':'')+'.mp4';if(V.dataset.f===f)return;const t=V.dataset.f?V.currentTime:0;V.dataset.f=f;V.poster=p+'.webp';V.preload='auto';V.muted=true;V.src=f;if(t)V.currentTime=t}
for(const e of['scroll','pointerdown','keydown','wheel'])addEventListener(e,carrega,{once:true,passive:true});
largo.addEventListener('change',()=>{if(V.dataset.f){carrega();if(naTela)comeca()}});
const botao=t=>{denovo.hidden=!t;if(t)denovo.textContent=t};
/* um pouco mais lento que o original, para dar tempo de ver cada etapa */
function comeca(){carrega();if(acabou||parado||document.hidden)return;V.playbackRate=V.defaultPlaybackRate=.8;const q=V.play();if(q)q.then(()=>botao(''),e=>{if(e.name==='NotAllowedError')botao('Ver o vídeo')})}
function leva(t){acabou=parado=false;carrega();V.currentTime=t;comeca();conta3()}
denovo.onclick=()=>{leva(0);$('#p-ir').focus({preventScroll:true})};
const passos=CAP.map(c=>el('button',{type:'button',ariaLabel:'Etapa: '+c.t,onclick:()=>leva(c.de+.02)},el('span',{},c.t),el('i')));$('#passos').append(...passos);
function escreve(c){for(const[e,x]of[[$('#p-t'),c.t],[$('#p-p'),c.p]]){e.textContent=x;e.classList.remove('troca');void e.offsetWidth;e.classList.add('troca')}}
function conta3(){const x=V.currentTime,d=V.duration||8;let k=0;CAP.forEach((c,i)=>{if(x>=c.de)k=i});passos.forEach((b,i)=>b.lastChild.style.setProperty('--f',Math.max(0,Math.min(1,(x-CAP[i].de)/((CAP[i+1]?CAP[i+1].de:d)-CAP[i].de))).toFixed(3)));
  if(k===capAtual)return;capAtual=k;escreve(CAP[k]);passos.forEach((b,i)=>i===k?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));$('#p-ir').textContent=k===CAP.length-1?'Escolher o meu':'Pular para o cardápio'}
const roda=()=>{conta3();anda=V.paused?0:requestAnimationFrame(roda)};
V.addEventListener('playing',()=>{if(!anda)anda=requestAnimationFrame(roda)});
V.addEventListener('ended',()=>{acabou=true;conta3();botao('Ver de novo')});
new IntersectionObserver(([e])=>{naTela=e.intersectionRatio>=.5;if(naTela)comeca();else if(V.dataset.f)V.pause()},{threshold:[0,.5]}).observe(P);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&naTela)comeca()});
const vidro=()=>{const r=P.getBoundingClientRect();topo.classList.toggle('vidro',r.top<=8&&r.bottom>innerHeight*.6)};addEventListener('scroll',vidro,{passive:true});
if(calmo)botao('Ver o vídeo');conta3();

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
