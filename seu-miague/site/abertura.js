/* Abertura: o filme do preparo toca sozinho em tela cheia e, no fim, o site aparece aos poucos.
   Se o aparelho não deixar tocar, ou a internet travar, o site aparece do mesmo jeito. */
(()=>{'use strict';
const R=document.documentElement,A=document.getElementById('abertura'),V=A.querySelector('video'),T=A.querySelector('h2'),B=document.getElementById('a-passos'),CAP=window.CASA.preparo.cap,largo=matchMedia('(min-aspect-ratio:1/1)');
let calmo=false;try{calmo=localStorage.getItem('seu-miague-calmo')==='1'}catch{}
const barras=CAP.map(()=>B.appendChild(document.createElement('i')));
let toca=false,cap=-1,andou=0,tempo=-1,volta=null,rever=false,pronto,parou=0;
/* internet fraca recebe uma versão menor do vídeo (nem todo navegador informa isso) */
const rede=navigator.connection||{},fraca=/2g|3g/.test(rede.effectiveType||'')||rede.downlink<5;
const fim=new Promise(r=>pronto=r);
const resto=()=>[...document.body.children].filter(e=>e!==A&&e.tagName!=='SCRIPT');
function mostra(t){let k=0;CAP.forEach((c,i)=>{if(t>=c.de)k=i});const d=V.duration||8;
  barras.forEach((b,i)=>{const de=CAP[i].de,ate=CAP[i+1]?CAP[i+1].de:d;b.style.setProperty('--f',Math.max(0,Math.min(1,(t-de)/(ate-de))).toFixed(3))});
  if(k!==cap){cap=k;T.textContent=CAP[k].t;T.classList.remove('troca');void T.offsetWidth;T.classList.add('troca')}}
function vigia(agora){if(!toca)return;
  if(V.currentTime!==tempo||document.hidden){if(tempo>0&&agora-andou>250&&!document.hidden)parou+=agora-andou;tempo=V.currentTime;andou=agora}
  /* sem começar em 5 s, ou parado por 2,5 s no meio (somando as paradas, 4 s), não prende ninguém */
  else if(agora-andou>(tempo>0?2500:5000)||parou+agora-andou>(tempo>0?4000:5000))return sai();
  mostra(V.currentTime);requestAnimationFrame(vigia)}
function comeca(){toca=true;cap=-1;tempo=-1;parou=0;andou=performance.now();
  A.hidden=false;A.classList.remove('sai');R.classList.add('filmando');resto().forEach(e=>e.inert=true);
  const p='assets/abertura-1/'+(largo.matches?'pc':'cel'),f=p+(fraca?'-leve':'')+'.mp4';if(!V.src.endsWith(f)){V.poster=p+'.webp';V.src=f}else V.currentTime=0;
  V.muted=true;const q=V.play();if(q)q.catch(()=>{if(toca&&!document.hidden)setTimeout(sai,700)});
  requestAnimationFrame(vigia)}
function sai(){if(!toca)return;toca=false;R.classList.remove('filmando','abrindo');resto().forEach(e=>e.inert=false);A.classList.add('sai');pronto();
  setTimeout(()=>{if(toca)return;A.hidden=true;V.pause()},calmo?500:1500);
  if(rever&&volta)volta.focus({preventScroll:true});rever=false}
V.addEventListener('ended',()=>setTimeout(sai,450));V.addEventListener('error',()=>setTimeout(sai,300));
document.getElementById('a-pula').onclick=sai;
document.addEventListener('DOMContentLoaded',()=>{if(toca)resto().forEach(e=>e.inert=true)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&toca)sai()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&toca&&V.paused&&!V.ended)V.play().catch(sai)});
document.addEventListener('click',e=>{const a=e.target.closest('[href="#preparo"]');if(!a)return;e.preventDefault();volta=a;rever=true;comeca()});
const leve=rede.saveData,h=location.hash;
if(h==='#preparo'||(!calmo&&!leve&&(h===''||h==='#inicio'))){history.scrollRestoration='manual';R.classList.add('abrindo');comeca()}else pronto();
window.ABERTURA=fim;
})();
