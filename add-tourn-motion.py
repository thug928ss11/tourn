from pathlib import Path
p=Path('public/tourn.js');s=p.read_text(encoding='utf-8');start=s.index('function select(');end=s.index('tabs.forEach',start)
s=s[:start]+'''const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const nav=document.querySelector('nav');
const underline=document.createElement('span');underline.className='tab-underline';underline.ariaHidden='true';nav.append(underline);
let currentTab=tabs[0],desiredTab=tabs[0],switching=false;
function positionUnderline(){const selected=tabs.find(t=>t.ariaSelected==='true')||currentTab;underline.style.width=selected.offsetWidth+'px';underline.style.transform='translateX('+selected.offsetLeft+'px)';}
new ResizeObserver(positionUnderline).observe(nav);positionUnderline();
async function select(tab,focus=false){
 desiredTab=tab;if(focus)tab.focus();if(switching)return;switching=true;
 try{while(currentTab!==desiredTab){
  const outgoing=document.getElementById(currentTab.getAttribute('aria-controls'));
  outgoing.style.animation='none';
  if(!motionPreference.matches)await outgoing.animate([{opacity:1,transform:'translateY(0)',filter:'blur(0)'},{opacity:0,transform:'translateY(-9px)',filter:'blur(3px)'}],{duration:160,easing:'ease-in',fill:'forwards'}).finished;
  const next=desiredTab;
  outgoing.hidden=true;outgoing.getAnimations().forEach(a=>a.cancel());
  for(const t of tabs){const on=t===next;t.ariaSelected=String(on);t.tabIndex=on?0:-1;}
  currentTab=next;positionUnderline();
  const incoming=document.getElementById(next.getAttribute('aria-controls'));incoming.style.animation='none';incoming.hidden=false;
  if(next.id==='leaderboard-tab')leaderboard();
  if(!motionPreference.matches)await incoming.animate([{opacity:0,transform:'translateY(14px)',filter:'blur(4px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:440,easing:'cubic-bezier(.16,1,.3,1)'}).finished;
 }}finally{switching=false;}
}
// A soft halo follows the native cursor. No custom cursor on touch screens.
if(matchMedia('(pointer:fine)').matches&&!motionPreference.matches){
 const glow=document.createElement('div');glow.className='mouse-glow';glow.ariaHidden='true';document.body.append(glow);
 const ring=document.createElement('div');ring.className='mouse-ring';ring.ariaHidden='true';document.body.append(ring);
 let x=0,y=0,tx=0,ty=0,frame=0,started=false,last=0;
 function step(time){const delta=Math.min(40,last?time-last:16);last=time;const ease=1-Math.exp(-delta/90);x+=(tx-x)*ease;y+=(ty-y)*ease;glow.style.transform='translate3d('+x+'px,'+y+'px,0)';ring.style.transform='translate3d('+x+'px,'+y+'px,0)';if(Math.abs(tx-x)+Math.abs(ty-y)>.08)frame=requestAnimationFrame(step);else{frame=0;last=0;}}
 document.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;tx=event.clientX;ty=event.clientY;if(!started){x=tx;y=ty;started=true;}glow.classList.add('visible');ring.classList.add('visible');ring.classList.toggle('interactive',!!event.target.closest('a,button,input'));if(!frame)frame=requestAnimationFrame(step);},{passive:true});
 document.addEventListener('pointerleave',()=>{glow.classList.remove('visible');ring.classList.remove('visible');});
 window.addEventListener('blur',()=>{glow.classList.remove('visible');ring.classList.remove('visible');});
 motionPreference.addEventListener('change',event=>{if(event.matches){cancelAnimationFrame(frame);glow.remove();ring.remove();}});
}
''' +s[end:]
p.write_text(s,encoding='utf-8')
with Path('public/tourn.css').open('a',encoding='utf-8') as f:f.write('''
nav{position:relative}.tab-underline{position:absolute;left:0;bottom:-1px;height:1px;background:#d5cbdc;pointer-events:none;transition:transform .5s cubic-bezier(.16,1,.3,1),width .5s cubic-bezier(.16,1,.3,1)}nav button[aria-selected=true]{border-color:transparent}.mouse-glow,.mouse-ring{position:fixed;top:0;left:0;pointer-events:none;opacity:0;transition:opacity .45s;will-change:transform}.mouse-glow{z-index:0}.mouse-glow:before{content:"";position:absolute;width:420px;height:420px;left:-210px;top:-210px;border-radius:50%;background:radial-gradient(circle,#b29ac00b,transparent 65%)}.waitlist-shell{position:relative;z-index:1}.mouse-ring{z-index:20}.mouse-ring:before{content:"";position:absolute;left:-13px;top:-13px;width:26px;height:26px;border:1px solid #d6c6df40;border-radius:50%;transition:transform .35s,border-color .35s,background .35s}.mouse-ring.interactive:before{transform:scale(1.55);border-color:#e4d7ec65;background:#c2a8d508}.mouse-glow.visible,.mouse-ring.visible{opacity:1}@media(prefers-reduced-motion:reduce){.tab-underline{transition:none}.mouse-glow,.mouse-ring{display:none}}
''')
