from pathlib import Path
p=Path('public/tourn.js');s=p.read_text(encoding='utf-8');s=s.replace("const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');",'''const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
let effectsChoice=null;try{effectsChoice=localStorage.getItem('tourn-effects');}catch{}
const motionPreference={matches:effectsChoice==='off'||(effectsChoice!=='on'&&systemMotion.matches),addEventListener:(...args)=>systemMotion.addEventListener(...args)};
document.documentElement.dataset.effects=motionPreference.matches?'off':'on';
const effectsButton=document.createElement('button');effectsButton.className='effects-switch';effectsButton.textContent='effects: '+(motionPreference.matches?'off':'on');effectsButton.setAttribute('aria-pressed',String(!motionPreference.matches));effectsButton.setAttribute('aria-label','Toggle motion effects');
effectsButton.addEventListener('click',()=>{try{localStorage.setItem('tourn-effects',motionPreference.matches?'on':'off');location.reload();}catch{effectsButton.textContent='Browser storage unavailable';}});document.querySelector('footer').append(effectsButton);
''')
p.write_text(s,encoding='utf-8')
with Path('public/tourn.css').open('a',encoding='utf-8') as f:f.write('''
.effects-switch{font:11px Tahoma,Arial,sans-serif;background:none;border:0;padding:0;color:#8a808f;cursor:pointer;order:1}footer>a{order:2}.effects-switch:hover{color:#ddd}html[data-effects=on] .waitlist-shell>.wordmark,html[data-effects=on] .waitlist-shell>.tagline,html[data-effects=on] .waitlist-shell>nav,html[data-effects=on] .waitlist-shell>.tab-panel:not([hidden]),html[data-effects=on] .waitlist-shell>footer{animation-name:tourn-arrive!important;animation-duration:1s!important;animation-fill-mode:both!important}html[data-effects=on] .mouse-ring,html[data-effects=on] .mouse-glow{display:block}html[data-effects=on] .tab-underline{transition:transform .5s cubic-bezier(.16,1,.3,1),width .5s cubic-bezier(.16,1,.3,1)}html[data-effects=off] .waitlist-shell>*{animation:none!important}html[data-effects=off] .tab-underline{transition:none}
''')
