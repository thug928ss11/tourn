from pathlib import Path
import json,re
p=Path('content/koni.ts');html=json.loads(p.read_text()[len('export default '):-1])
for platform,tip in [('TikTok','tiktok'),('Discord','discord'),('Roblox','roblox')]:
 html=re.sub(r'(<span class="social-tooltip" role="tooltip" id="tooltip-'+tip+r'">)[^<]+',lambda m:m[1]+platform,html)
 html=re.sub(r'aria-label="'+platform+r'[^\"]*" aria-describedby="tooltip-'+tip+'"','aria-label="'+platform+'" aria-describedby="tooltip-'+tip+'"',html)
html=html.replace('https://www.roblox.com/search/users?keyword=outwiter','https://www.roblox.com/users/1571989290/profile')
html=html.replace('<img class="koni-avatar" src="/koni-avatar.jpg" alt="Koni avatar">','<span class="avatar-frame koni-avatar-frame"><img class="koni-avatar" src="/koni-avatar.jpg" alt="Koni avatar"><img class="avatar-decoration" src="/devil-decoration.png" alt="" aria-hidden="true" decoding="async"></span>')
html=html.replace("content.querySelectorAll('.koni-avatar,", "content.querySelectorAll('.koni-avatar-frame,")
html=html.replace('</head>','''<style>.koni-avatar-frame{display:block;position:relative;width:96px;height:96px;margin:0 auto 23px;flex:none}.koni-avatar-frame .koni-avatar{display:block;width:100%;height:100%;margin:0;object-fit:cover;box-shadow:none}.avatar-decoration{position:absolute;left:-10%;top:-10%;width:120%;height:120%;object-fit:contain;pointer-events:none;z-index:1}.koni-avatar-frame .avatar-decoration{border:0;border-radius:0}@media(max-width:520px){.koni-avatar-frame{width:82px;height:82px;margin-bottom:17px}}
</style></head>''')
p.write_text('export default '+json.dumps(html)+';')
p=Path('lib/tourn-config.ts');p.write_text('''export const launchAt="2026-12-22T07:55:35Z";
export const profiles=[{slug:"koni",name:"Koni",bio:"founder of ivera/tourn",avatar:"/koni-avatar.jpg",decoration:"/devil-decoration.png",discordId:"1573191276273344532",decorationAsset:"a_b4dcf63b6af2e20cba91af61c0e3a8a7",socials:{discord:"https://discord.com/users/1573191276273344532",tiktok:"https://www.tiktok.com/@teenagehatestory",roblox:"https://www.roblox.com/users/1571989290/profile"}}];
''')
p=Path('public/tourn.js');s=p.read_text();s=s.replace("const img=document.createElement('img');img.src=p.avatar;img.alt='';", "const avatar=document.createElement('span');avatar.className='leader-avatar';const img=document.createElement('img');img.src=p.avatar;img.alt='';avatar.append(img);if(p.decoration){const frame=document.createElement('img');frame.className='avatar-decoration';frame.src=p.decoration;frame.alt='';frame.setAttribute('aria-hidden','true');frame.decoding='async';avatar.append(frame);}")
s=s.replace('a.append(rank,img,name,views)','a.append(rank,avatar,name,views)').replace("p.views.toLocaleString()+' views'", "p.views.toLocaleString()+(p.views===1?' view':' views')")
p.write_text(s)
with Path('public/tourn.css').open('a') as f:f.write('''
.leader-avatar{position:relative;display:block;width:34px;height:34px;flex:none;margin:3px}.leader-row .leader-avatar>img:first-child{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover}.leader-row .leader-avatar>.avatar-decoration{position:absolute;width:120%;height:120%;left:-10%;top:-10%;object-fit:contain;border-radius:0;pointer-events:none}
''')
p=Path('app/api/profiles/[slug]/route.ts');p.parent.mkdir(parents=True,exist_ok=True);p.write_text('''import {profiles} from "../../../../lib/tourn-config";
export async function GET(_request:Request,context:{params:Promise<{slug:string}>}){const {slug}=await context.params;const profile=profiles.find(p=>p.slug===slug);return profile?Response.json(profile,{headers:{"Cache-Control":"public, max-age=300"}}):Response.json({error:"Profile not found"},{status:404});}
''')
Path('DECORATION-SOURCE.txt').write_text('''Selected Discord Devil avatar decoration\nAsset: a_b4dcf63b6af2e20cba91af61c0e3a8a7\nSource: https://cdn.discordapp.com/avatar-decoration-presets/a_b4dcf63b6af2e20cba91af61c0e3a8a7.png?size=240&passthrough=true\nCatalog label: Devil (wickstudio/Discord-Avatar-Decoration-Bot effects.json)\nServed locally as /devil-decoration.png to preserve the self-only content security policy and avoid third-party requests from visitors. This selects a frame on Tourn; it does not change the Discord account or claim a live account sync.\n''')
