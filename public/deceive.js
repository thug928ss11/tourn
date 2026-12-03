const fallbackLaunch='2026-12-22T07:55:35Z';let launch=Date.parse(fallbackLaunch);const tabs=[...document.querySelectorAll('[role=tab]')];
function tick(){let n=Math.max(0,Math.floor((launch-Date.now())/1000));for(const [id,size] of [['days',86400],['hours',3600],['minutes',60],['seconds',1]]){document.getElementById(id).textContent=String(Math.floor(n/size)).padStart(2,'0');n%=size;}if(launch<=Date.now())document.querySelector('#countdown-status').textContent='the wait is over.';}tick();setInterval(()=>{if(!document.hidden)tick()},1000);
fetch('/api/config').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{launch=Date.parse(d.launchAt);tick()}).catch(()=>{});
async function leaderboard(){const box=document.querySelector('#leaderboard-list');if(leaderboard.pending)return;if(Date.now()-leaderboard.last<15000)return;leaderboard.pending=true;try{const r=await fetch('/api/leaderboard');if(!r.ok)throw Error();const data=await r.json();leaderboard.last=Date.now();box.replaceChildren();if(!data.profiles.length){box.textContent='No profile views yet. Be the first to visit Koni.';box.classList.add('muted');return;}box.classList.remove('muted');for(const [i,p] of data.profiles.entries()){const a=document.createElement('a');a.className='leader-row';a.href='/'+encodeURIComponent(p.slug);const rank=document.createElement('span');rank.className='rank';rank.textContent=i+1;const avatar=document.createElement('span');avatar.className='leader-avatar';const img=document.createElement('img');img.src=p.avatar;img.alt='';avatar.append(img);if(p.decoration){const frame=document.createElement('img');frame.className='avatar-decoration';frame.src=p.decoration;frame.alt='';frame.setAttribute('aria-hidden','true');frame.decoding='async';avatar.append(frame);}const name=document.createElement('strong');name.textContent=p.name;const views=document.createElement('span');views.className='views';views.textContent=p.views.toLocaleString()+(p.views===1?' view':' views');a.append(rank,avatar,name,views);box.append(a);}}catch{box.textContent='Leaderboard is temporarily unavailable.';box.classList.add('muted');}finally{leaderboard.pending=false;}}
leaderboard.last=0;leaderboard.pending=false;
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Current motion follows the OS preference, not an obsolete saved effects toggle.
const motionPreference={get matches(){return systemMotion.matches;}};

document.documentElement.dataset.effects=motionPreference.matches?'off':'on';

let currentTab=tabs[0],desiredTab=tabs[0],switching=false;
const panelEntrances=new WeakMap();
function riseIntoFocus(element,delay){
 const compact=motionPreference.matches;
 return element.animate([
  {opacity:0,filter:compact?'blur(2px)':'blur(7px)',transform:compact?'translateY(2px)':'translateY(16px)'},
  {opacity:1,filter:'blur(0)',transform:'translateY(0)'}
 ],{duration:compact?220:620,delay:compact?0:delay,easing:'cubic-bezier(.18,.76,.22,1)',fill:'backwards'});
}
function revealPanel(panel,delay=0){
 (panelEntrances.get(panel)||[]).forEach(animation=>animation.cancel());
 const elements=panel.querySelectorAll('.info-intro,.info-countdown,.discord-preview,.person-card,.leaderboard-heading,.standings');
 const animations=Array.from(elements,(element,index)=>riseIntoFocus(element,delay+index*45));
 panelEntrances.set(panel,animations);
}
async function select(tab,focus=false){
 desiredTab=tab;if(focus)tab.focus();if(switching)return;switching=true;
 try{while(currentTab!==desiredTab){
  const outgoing=document.getElementById(currentTab.getAttribute('aria-controls'));
  (panelEntrances.get(outgoing)||[]).forEach(animation=>animation.cancel());
  if(!motionPreference.matches)await outgoing.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-7px)'}],{duration:130,easing:'ease-in'}).finished;
  const next=desiredTab;outgoing.hidden=true;
  for(const t of tabs){const on=t===next;t.ariaSelected=String(on);t.tabIndex=on?0:-1;}
  currentTab=next;
  const incoming=document.getElementById(next.getAttribute('aria-controls'));incoming.hidden=false;revealPanel(incoming);
  if(next.id==='leaderboard-tab')leaderboard();
  if(next.id==='projects-tab')loadProjects();
  if(next.id==='contributors-tab')loadContributors();
 }}finally{switching=false;}
}
document.querySelectorAll('.deceive-background,.wordmark,nav button,footer>*,.music-control').forEach((el,index)=>riseIntoFocus(el,index*38));
revealPanel(document.getElementById('info-panel'),180);

tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;if(e.key==='Home')n=0;if(e.key==='End')n=tabs.length-1;if(n!==undefined){e.preventDefault();select(tabs[n],true);}})});

let nextContributorFetch = 0;
async function loadContributors() {
 if (Date.now() < nextContributorFetch) return;
 nextContributorFetch = Date.now() + 60000;
 try {
  const response = await fetch('/api/contributors');
  if (!response.ok) return;
  const {profiles} = await response.json();
  const cards = document.querySelectorAll('.person-card');
  for (const card of cards) {
   const profile = profiles.find(person => card.pathname === '/users/' + person.id);
   if (!profile) continue;
   const image = new Image();
   image.alt = '';
   image.className = 'person-avatar';
   image.onload = () => card.querySelector('.person-avatar').replaceWith(image);
   image.src = profile.avatar;
   card.querySelector('.person-info strong').textContent = profile.name;
  }
  if (profiles.length === cards.length) nextContributorFetch = Date.now() + 300000;
 } catch { /* Keep the existing cards available while Discord is offline. */ }
}

async function loadProjects(){
 if(loadProjects.pending || Date.now()-(loadProjects.last||0)<300000)return;
 loadProjects.pending=true;
 try{
  const response=await fetch('/api/projects');if(!response.ok)throw Error();
  const data=await response.json();
  for(const project of data.projects){
   if(!['watchme','ivera'].includes(project.invite))continue;
   const card=document.getElementById(project.invite+'-preview');
   card.querySelector('[data-server-name]').textContent=project.name;
   card.querySelector('[data-online]').textContent=Number.isSafeInteger(project.online)?project.online.toLocaleString():'—';
   card.querySelector('[data-members]').textContent=Number.isSafeInteger(project.members)?project.members.toLocaleString():'—';
   card.querySelector('[data-status]').textContent=project.available?'Approximate Discord member counts.':'Live counts unavailable. You can still join.';
  }
  loadProjects.last=Date.now();
 }catch{
  document.querySelectorAll('.discord-status').forEach(el=>el.textContent='Live counts unavailable. You can still join.');
 }finally{loadProjects.pending=false;}
}

// Playback follows browser autoplay rules and resumes on the first user gesture.
(()=>{
 const audio=document.getElementById('site-music'),control=document.getElementById('music-control');
 const mute=document.getElementById('music-mute'),slider=document.getElementById('site-volume'),amount=document.getElementById('site-volume-value'),status=document.getElementById('music-status');
 let savedVolume=.25,savedMuted=false,playPending=false;
 try{const stored=localStorage.getItem('deceive-audio-volume');if(stored!==null&&Number.isFinite(Number(stored)))savedVolume=Math.max(0,Math.min(1,Number(stored)));savedMuted=localStorage.getItem('deceive-audio-muted')==='true';}catch{}
 audio.volume=savedVolume;audio.muted=savedMuted;slider.value=String(Math.round(savedVolume*100));
 function sync(){const silent=audio.muted||audio.volume===0;control.dataset.muted=String(silent);control.dataset.playing=String(!audio.paused);mute.setAttribute('aria-pressed',String(silent));mute.setAttribute('aria-label',audio.paused?'Play music':silent?'Unmute music':'Mute music');amount.textContent=Math.round(silent?0:audio.volume*100)+'%';slider.style.setProperty('--volume-fill',Math.round(audio.volume*100)+'%');}
 async function start(){if(playPending||!audio.paused)return;playPending=true;try{await audio.play();status.textContent='Music playing.';}catch{status.textContent='Click anywhere or press Play music to start audio.';}finally{playPending=false;sync();}}
 function gesture(event){if(control.contains(event.target))return;if(audio.paused&&!audio.muted)start();}
 document.addEventListener('pointerdown',gesture,{passive:true});
 document.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')gesture(event);});
 mute.addEventListener('click',event=>{if(event.pointerType==='touch'||matchMedia('(hover:none)').matches)control.dataset.expanded=control.dataset.expanded==='true'?'false':'true';if(audio.paused){audio.muted=false;if(audio.volume===0){audio.volume=.25;slider.value='25';}start();}else audio.muted=!audio.muted;try{localStorage.setItem('deceive-audio-muted',String(audio.muted));}catch{}sync();});
 slider.addEventListener('input',()=>{audio.volume=Number(slider.value)/100;audio.muted=audio.volume===0;try{localStorage.setItem('deceive-audio-volume',String(audio.volume));localStorage.setItem('deceive-audio-muted',String(audio.muted));}catch{}if(audio.paused&&!audio.muted)start();sync();});
 document.addEventListener('pointerdown',event=>{if(!control.contains(event.target))control.dataset.expanded='false';},{passive:true});
 audio.addEventListener('play',sync);audio.addEventListener('pause',sync);audio.addEventListener('volumechange',sync);audio.addEventListener('error',()=>{status.textContent='Music is temporarily unavailable.';sync();});
 sync();start();
})();
