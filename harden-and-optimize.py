from pathlib import Path
import json,re
r=Path.cwd();p=r/'public/tourn.js';s=p.read_text();s=s.replace(",filter:'blur(0)'",'').replace(",filter:'blur(3px)'",'').replace(",filter:'blur(4px)'",'')
s=s.replace("outgoing.style.animation='none';","outgoing.style.setProperty('animation','none','important');").replace("incoming.style.animation='none';","incoming.style.setProperty('animation','none','important');")
s=s.replace("tick();setInterval(tick,1000);","tick();setInterval(()=>{if(!document.hidden)tick()},1000);")
s=s.replace("const box=document.querySelector('#leaderboard-list');try{", "const box=document.querySelector('#leaderboard-list');if(leaderboard.pending)return;if(Date.now()-leaderboard.last<15000)return;leaderboard.pending=true;try{")
s=s.replace("const data=await r.json();box.replaceChildren();", "const data=await r.json();leaderboard.last=Date.now();box.replaceChildren();")
s=s.replace("box.classList.add('muted');}}\nconst systemMotion", "box.classList.add('muted');}finally{leaderboard.pending=false;}}\nleaderboard.last=0;leaderboard.pending=false;\nconst systemMotion")
s=s.replace("document.addEventListener('pointerleave',()=>{", "document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;glow.classList.remove('visible');ring.classList.remove('visible');}});\n document.addEventListener('pointerleave',()=>{")
s=s.replace("glow.classList.add('visible');ring.classList.add('visible');ring.classList.toggle('interactive',!!event.target.closest('a,button,input'));", "if(!glow.classList.contains('visible')){glow.classList.add('visible');ring.classList.add('visible');}const active=!!event.target.closest('a,button,input');if(ring.classList.contains('interactive')!==active)ring.classList.toggle('interactive',active);")
p.write_text(s)
p=r/'content/home.ts';p.write_text(p.read_text().replace('/bg1.mp4','/bg1-lite.mp4'))
p=r/'public/tourn.css';s=p.read_text().replace('filter:blur(5px) grayscale(.8)','filter:grayscale(.8)').replace('filter:blur(6px)','').replace('filter:blur(0)','');s+='\n.tab-panel{contain:layout paint}.mouse-glow:before{width:260px;height:260px;left:-130px;top:-130px}.waitlist-shell{isolation:isolate}\n';p.write_text(s)
p=r/'content/koni.ts';s=json.loads(p.read_text()[len('export default '):-1]);s=re.sub(r",filter:'blur\([^']+\)'",'',s)
a=s.index("card.addEventListener('pointermove'");b=s.index('for(const link',a)
s=s[:a]+'''let tiltFrame=0,tiltRect=null,tiltX=0,tiltY=0;
card.addEventListener('pointerenter',()=>{tiltRect=card.getBoundingClientRect();});
card.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(!tiltRect)tiltRect=card.getBoundingClientRect();tiltX=(e.clientX-tiltRect.left)/tiltRect.width-.5;tiltY=(e.clientY-tiltRect.top)/tiltRect.height-.5;if(!tiltFrame)tiltFrame=requestAnimationFrame(()=>{card.style.transform=`perspective(1000px) rotateX(${-tiltY*10}deg) rotateY(${tiltX*12}deg)`;tiltFrame=0;});},{passive:true});
card.addEventListener('pointerleave',()=>{cancelAnimationFrame(tiltFrame);tiltFrame=0;tiltRect=null;card.style.transform='perspective(1000px) rotateX(0deg) rotateY(0deg)';});
window.addEventListener('resize',()=>tiltRect=null);
''' +s[b:]
s=s.replace("content.querySelectorAll('.koni-avatar", "content.querySelectorAll('.koni-avatar")
s=s.replace('</head>','<style>.koni-page .koni-card{backdrop-filter:none;background:linear-gradient(135deg,#17171bf2,#0a090bf5)}.koni-page .koni-content{filter:none!important}.koni-page .entered .koni-scene{animation:none}.koni-page .koni-entry>span{filter:none!important}.koni-page .koni-scene{filter:brightness(.45)}</style></head>')
p.write_text('export default '+json.dumps(s)+';')
with (r/'db/schema.ts').open('a') as f:f.write('''
export const viewRateLimits = sqliteTable("view_rate_limits", {
 key:text("key").primaryKey(),window:integer("window").notNull(),attempts:integer("attempts").notNull()
});
''')
(r/'lib/security.ts').write_text('''import { env } from "cloudflare:workers";
const encoder=new TextEncoder();
export async function signingKey(){const secret=(env as unknown as Record<string,string>).VIEW_SESSION_SECRET;if(!secret||secret.length<32)throw new Error("Session secret unavailable");return crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);}
export const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
export async function sign(value:string){return hex(await crypto.subtle.sign("HMAC",await signingKey(),encoder.encode(value)));}
export async function verifySession(token:string){const match=/^([a-f0-9-]{36})\\.([a-f0-9]{64})$/.exec(token);if(!match)return null;const signature=Uint8Array.from(match[2].match(/../g)!,h=>parseInt(h,16));return await crypto.subtle.verify("HMAC",await signingKey(),signature,encoder.encode(match[1]))?match[1]:null;}
const policyCache=new Map<string,Promise<string>>();
export async function htmlResponse(html:string){
 let policy=policyCache.get(html);if(!policy){policy=(async()=>{const scripts=[...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/g)].map(m=>m[1]).filter(Boolean);const hashes=await Promise.all(scripts.map(async code=>"'sha256-"+btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(code)))))+"'"));return "default-src 'self'; script-src 'self' "+hashes.join(" ")+"; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com https://chat.openai.com https://*.chatgpt.site";})();policyCache.set(html,policy);}
 return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":await policy,"Cache-Control":"no-cache"}});
}
''')
(r/'app/route.ts').write_text('import html from "../content/home";import {htmlResponse} from "../lib/security";export function GET(){return htmlResponse(html)}')
(r/'app/koni/route.ts').write_text('import html from "../../content/koni";import {htmlResponse} from "../../lib/security";export function GET(){return htmlResponse(html)}')
p=r/'app/api/profiles/[slug]/view/route.ts';p.write_text('''import {env} from "cloudflare:workers";import {profiles} from "../../../../../lib/tourn-config";import {sign,verifySession} from "../../../../../lib/security";
export async function POST(request:Request,context:{params:Promise<{slug:string}>}){
 const {slug}=await context.params;if(!profiles.some(p=>p.slug===slug))return Response.json({error:"Profile not found"},{status:404});
 if(request.headers.get("origin")!==new URL(request.url).origin)return Response.json({error:"Invalid origin"},{status:403});
 const site=request.headers.get("sec-fetch-site");if(site&&site!=="same-origin"&&site!=="none")return Response.json({error:"Invalid origin"},{status:403});
 if(request.body)return Response.json({error:"Request body not accepted"},{status:400});
 try{
 const now=Date.now(),window=Math.floor(now/60000),day=Math.floor(now/86400000);
 // Cloudflare supplies this header. Retain only a daily keyed digest, never the IP.
 const client=request.headers.get("cf-connecting-ip")||"local-preview";
 const key=await sign(`rate:${day}:${client}`);
 const limit=await env.DB.prepare("INSERT INTO view_rate_limits (key,window,attempts) VALUES (?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window=excluded.window THEN attempts+1 ELSE 1 END,window=excluded.window RETURNING attempts").bind(key,window).first();
 if(Number(limit?.attempts)>30)return Response.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});
 await env.DB.prepare("DELETE FROM view_rate_limits WHERE window < ?").bind(window-5).run();
 const token=request.headers.get("cookie")?.match(/(?:^|;\\s*)tourn_session=([^;]+)/)?.[1]||"";
 let session=await verifySession(token);const fresh=!session;session||=crypto.randomUUID();
 await env.DB.prepare("INSERT OR IGNORE INTO profile_views (profile,session,created_at) VALUES (?,?,?)").bind(slug,session,now).run();
 const row=await env.DB.prepare("SELECT COUNT(*) AS views FROM profile_views WHERE profile=?").bind(slug).first();
 const headers:Record<string,string>={"Cache-Control":"no-store"};if(fresh)headers["Set-Cookie"]=`tourn_session=${session}.${await sign(session)}; Path=/; HttpOnly; Secure; SameSite=Strict`;
 return Response.json({views:Number(row?.views||0)},{headers});
 }catch{return Response.json({error:"View recording unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
''')
p=r/'worker/index.ts';s=p.read_text().replace('  fetch(request:', '  async fetch(request:');s=s.replace('return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));','''const original=await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    const response=new Response(original.body,original);
    response.headers.set("X-Content-Type-Options","nosniff");
    response.headers.set("Referrer-Policy","strict-origin-when-cross-origin");
    response.headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=()");
    if(new URL(request.url).protocol==="https:")response.headers.set("Strict-Transport-Security","max-age=31536000");
    return response;''');p.write_text(s)
with (r/'README.md').open('a') as f:f.write('\n## Security\nInline scripts are hash-allowlisted by CSP. Signed session cookies prevent forged session IDs. View writes require same-origin requests and empty bodies, with 30 requests/minute per daily HMAC of the Cloudflare client address. Raw addresses are not stored. Rate-limit digests expire after five minutes of inactivity. Cookies use HttpOnly, Secure and SameSite=Strict. This mitigates casual count manipulation; it does not prove unique humans or replace bot protection.\n')
