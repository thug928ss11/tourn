from pathlib import Path
import json,re
p=Path('public/tourn.js');s=p.read_text();a=s.index('// A soft halo');b=s.index('tabs.forEach',a);s=s[:a]+s[b:];p.write_text(s)
trail='''(()=>{
if(!matchMedia('(pointer:fine)').matches)return;
let setting=null;try{setting=localStorage.getItem('tourn-effects')}catch{}
if(setting==='off'||(setting!=='on'&&matchMedia('(prefers-reduced-motion:reduce)').matches))return;
const shapes={default:'M2 1L2 19L6.5 14.5L10 22L13 20.5L9.5 13L16 13Z',pointer:'M8 11V3a2 2 0 0 1 4 0v7-1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v5c0 5-3 8-7 8h-1c-3 0-5-2-7-5l-3-4a2 2 0 0 1 3-3l3 3Z',text:'M8 2h8M12 2v20M8 22h8'};
const layer=document.createElement('div');layer.className='cursor-trail';layer.ariaHidden='true';document.body.append(layer);
const points=Array.from({length:6},(_,i)=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.style.opacity=String(.32-i*.045);const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',shapes.default);svg.append(path);layer.append(svg);return {el:svg,path,x:0,y:0};});
let tx=0,ty=0,raf=0,last=0,moved=0,ready=false,shape='default';
function stop(){cancelAnimationFrame(raf);raf=0;last=0;ready=false;layer.classList.remove('visible');}
function frame(time){const delta=Math.min(40,last?time-last:16);last=time;const factor=1-Math.exp(-delta/32);let x=tx,y=ty,distance=0;for(const point of points){point.x+=(x-point.x)*factor;point.y+=(y-point.y)*factor;point.el.style.transform=`translate3d(${point.x}px,${point.y}px,0)`;distance+=Math.abs(tx-point.x)+Math.abs(ty-point.y);x=point.x;y=point.y;}if(distance<.7&&time-moved>120){layer.classList.remove('visible');raf=0;last=0;}else raf=requestAnimationFrame(frame);}
document.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;tx=event.clientX;ty=event.clientY;moved=performance.now();if(!ready){points.forEach(p=>{p.x=tx;p.y=ty});ready=true;}const cursor=getComputedStyle(event.target).cursor;const next=cursor==='pointer'?'pointer':cursor==='text'?'text':'default';if(next!==shape){shape=next;points.forEach(p=>p.path.setAttribute('d',shapes[shape]));}layer.classList.add('visible');if(!raf)raf=requestAnimationFrame(frame);},{passive:true});
document.addEventListener('pointerleave',stop);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();'''
Path('public/cursor-trail.js').write_text(trail)
css='''.cursor-trail{position:fixed;inset:0;z-index:100;pointer-events:none;opacity:0;transition:opacity .18s;contain:strict}.cursor-trail.visible{opacity:1}.cursor-trail svg{position:absolute;top:0;left:0;width:20px;height:24px;overflow:visible;will-change:transform;pointer-events:none}.cursor-trail path{fill:#f1f1f1;stroke:#080808;stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}'''
Path('public/cursor-trail.css').write_text(css)
for name in ['home','koni']:
 p=Path('content/'+name+'.ts');html=json.loads(p.read_text()[len('export default '):-1]);html=html.replace('</head>','<link rel="stylesheet" href="/cursor-trail.css"><script src="/cursor-trail.js" defer></script></head>')
 if name=='koni':
  html=html.replace('<div class="koni-volume">','<div class="koni-volume" hidden inert>')
  html=html.replace("const card=document.querySelector('.koni-card');", "const card=document.querySelector('.koni-card'),volumeControl=document.querySelector('.koni-volume');")
  html=html.replace("content.inert=false;music.play()", "content.inert=false;volumeControl.hidden=false;volumeControl.inert=false;volumeControl.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:500,delay:500,fill:'backwards'});music.play()")
  html=html.replace('</head>','''<style>.koni-page .koni-volume[hidden]{display:none}.koni-page .koni-volume{background:#050505f5;border-color:#ffffff25;backdrop-filter:none}.koni-page .koni-volume input{accent-color:#ddd}.koni-page .koni-card{background:linear-gradient(135deg,#151515f5,#070707f5);color:#e2e2e2;border-color:#ffffff24}.koni-page .social-tooltip{background:#050505;border-color:#ffffff28;backdrop-filter:none;color:#eee;box-shadow:0 6px 20px #0008}.koni-page .koni-socials>a.social-icon{color:#ccc}.koni-page .koni-socials>a.social-icon:hover{color:#fff;background:#ffffff09}.koni-page .koni-bio,.koni-page .koni-projects a{color:#aaa}.koni-page .koni-scene{filter:grayscale(1) brightness(.45)}.koni-page .koni-avatar:hover{box-shadow:0 0 0 7px #ffffff06}.koni-page .entered .koni-scene{animation:none}</style></head>''')
 p.write_text('export default '+json.dumps(html)+';')
