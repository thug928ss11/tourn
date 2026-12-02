const fallbackLaunch='2026-12-22T07:55:35Z';let launch=Date.parse(fallbackLaunch);const tabs=[...document.querySelectorAll('[role=tab]')];
function tick(){let n=Math.max(0,Math.floor((launch-Date.now())/1000));for(const [id,size] of [['days',86400],['hours',3600],['minutes',60],['seconds',1]]){document.getElementById(id).textContent=String(Math.floor(n/size)).padStart(2,'0');n%=size;}if(launch<=Date.now())document.querySelector('#tourn-panel h1').textContent='the wait is over.';}tick();setInterval(()=>{if(!document.hidden)tick()},1000);
fetch('/api/config').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{launch=Date.parse(d.launchAt);tick()}).catch(()=>{});
async function leaderboard(){const box=document.querySelector('#leaderboard-list');if(leaderboard.pending)return;if(Date.now()-leaderboard.last<15000)return;leaderboard.pending=true;try{const r=await fetch('/api/leaderboard');if(!r.ok)throw Error();const data=await r.json();leaderboard.last=Date.now();box.replaceChildren();if(!data.profiles.length){box.textContent='No profile views yet. Be the first to visit Koni.';box.classList.add('muted');return;}box.classList.remove('muted');for(const [i,p] of data.profiles.entries()){const a=document.createElement('a');a.className='leader-row';a.href='/'+encodeURIComponent(p.slug);const rank=document.createElement('span');rank.className='rank';rank.textContent=i+1;const img=document.createElement('img');img.src=p.avatar;img.alt='';const name=document.createElement('strong');name.textContent=p.name;const views=document.createElement('span');views.className='views';views.textContent=p.views.toLocaleString()+' views';a.append(rank,img,name,views);box.append(a);}}catch{box.textContent='Leaderboard is temporarily unavailable.';box.classList.add('muted');}finally{leaderboard.pending=false;}}
leaderboard.last=0;leaderboard.pending=false;
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
let effectsChoice=null;try{effectsChoice=localStorage.getItem('tourn-effects');}catch{}
const motionPreference={matches:effectsChoice==='off'||(effectsChoice!=='on'&&systemMotion.matches),addEventListener:(...args)=>systemMotion.addEventListener(...args)};
document.documentElement.dataset.effects=motionPreference.matches?'off':'on';
const effectsButton=document.createElement('button');effectsButton.className='effects-switch';effectsButton.textContent='effects: '+(motionPreference.matches?'off':'on');effectsButton.setAttribute('aria-pressed',String(!motionPreference.matches));effectsButton.setAttribute('aria-label','Toggle motion effects');
effectsButton.addEventListener('click',()=>{try{localStorage.setItem('tourn-effects',motionPreference.matches?'on':'off');location.reload();}catch{effectsButton.textContent='Browser storage unavailable';}});document.querySelector('footer').append(effectsButton);

const nav=document.querySelector('nav');
const underline=document.createElement('span');underline.className='tab-underline';underline.ariaHidden='true';nav.append(underline);
let currentTab=tabs[0],desiredTab=tabs[0],switching=false;
function positionUnderline(){const selected=tabs.find(t=>t.ariaSelected==='true')||currentTab;underline.style.width=selected.offsetWidth+'px';underline.style.transform='translateX('+selected.offsetLeft+'px)';}
new ResizeObserver(positionUnderline).observe(nav);positionUnderline();
async function select(tab,focus=false){
 desiredTab=tab;if(focus)tab.focus();if(switching)return;switching=true;
 try{while(currentTab!==desiredTab){
  const outgoing=document.getElementById(currentTab.getAttribute('aria-controls'));
  outgoing.style.setProperty('animation','none','important');
  if(!motionPreference.matches)await outgoing.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-9px)'}],{duration:160,easing:'ease-in',fill:'forwards'}).finished;
  const next=desiredTab;
  outgoing.hidden=true;outgoing.getAnimations().forEach(a=>a.cancel());
  for(const t of tabs){const on=t===next;t.ariaSelected=String(on);t.tabIndex=on?0:-1;}
  currentTab=next;positionUnderline();
  const incoming=document.getElementById(next.getAttribute('aria-controls'));incoming.style.setProperty('animation','none','important');incoming.hidden=false;
  if(next.id==='leaderboard-tab')leaderboard();
  if(!motionPreference.matches)await incoming.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}],{duration:440,easing:'cubic-bezier(.16,1,.3,1)'}).finished;
 }}finally{switching=false;}
}
// A soft halo follows the native cursor. No custom cursor on touch screens.
if(matchMedia('(pointer:fine)').matches&&!motionPreference.matches){
 const glow=document.createElement('div');glow.className='mouse-glow';glow.ariaHidden='true';document.body.append(glow);
 const ring=document.createElement('div');ring.className='mouse-ring';ring.ariaHidden='true';document.body.append(ring);
 let x=0,y=0,tx=0,ty=0,frame=0,started=false,last=0;
 function step(time){const delta=Math.min(40,last?time-last:16);last=time;const ease=1-Math.exp(-delta/90);x+=(tx-x)*ease;y+=(ty-y)*ease;glow.style.transform='translate3d('+x+'px,'+y+'px,0)';ring.style.transform='translate3d('+x+'px,'+y+'px,0)';if(Math.abs(tx-x)+Math.abs(ty-y)>.08)frame=requestAnimationFrame(step);else{frame=0;last=0;}}
 document.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;tx=event.clientX;ty=event.clientY;if(!started){x=tx;y=ty;started=true;}if(!glow.classList.contains('visible')){glow.classList.add('visible');ring.classList.add('visible');}const active=!!event.target.closest('a,button,input');if(ring.classList.contains('interactive')!==active)ring.classList.toggle('interactive',active);if(!frame)frame=requestAnimationFrame(step);},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;glow.classList.remove('visible');ring.classList.remove('visible');}});
 document.addEventListener('pointerleave',()=>{glow.classList.remove('visible');ring.classList.remove('visible');});
 window.addEventListener('blur',()=>{glow.classList.remove('visible');ring.classList.remove('visible');});
 motionPreference.addEventListener('change',event=>{if(event.matches){cancelAnimationFrame(frame);glow.remove();ring.remove();}});
}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;if(e.key==='Home')n=0;if(e.key==='End')n=tabs.length-1;if(n!==undefined){e.preventDefault();select(tabs[n],true);}})});
