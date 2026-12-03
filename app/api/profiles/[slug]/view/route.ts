import {env} from "@/lib/runtime";import {profiles} from "../../../../../lib/tourn-config";import {sign,verifySession} from "../../../../../lib/security";
export async function POST(request:Request,context:{params:Promise<{slug:string}>}){
 const {slug}=await context.params;if(!profiles.some(p=>p.slug===slug))return Response.json({error:"Profile not found"},{status:404});
 const origin=new URL(request.url);origin.host=request.headers.get("host")||origin.host;
 if(process.env.VERCEL && request.headers.get("x-forwarded-proto")==="https")origin.protocol="https:";
 if(request.headers.get("origin")!==origin.origin)return Response.json({error:"Invalid origin"},{status:403});
 const site=request.headers.get("sec-fetch-site");if(site&&site!=="same-origin"&&site!=="none")return Response.json({error:"Invalid origin"},{status:403});
 if(request.body){const reader=request.body.getReader();try{const first=await reader.read();if(first.value?.byteLength)return Response.json({error:"Request body not accepted"},{status:400});}finally{await reader.cancel();}}
 try{
 const now=Date.now(),window=Math.floor(now/60000),day=Math.floor(now/86400000);
 // Use the hosting provider's client address; retain only a daily keyed digest.
 const client=process.env.VERCEL ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown" : request.headers.get("cf-connecting-ip")||"local-preview";
 const key=await sign(`rate:${day}:${client}`);
 const limit=await env.DB.prepare("INSERT INTO view_rate_limits (key,window,attempts) VALUES (?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window=excluded.window THEN attempts+1 ELSE 1 END,window=excluded.window RETURNING attempts").bind(key,window).first();
 if(Number(limit?.attempts)>30)return Response.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});
 await env.DB.prepare("DELETE FROM view_rate_limits WHERE window < ?").bind(window-5).run();
 const token=request.headers.get("cookie")?.match(/(?:^|;\s*)tourn_session=([^;]+)/)?.[1]||"";
 let session=await verifySession(token);const fresh=!session;session||=crypto.randomUUID();
 await env.DB.prepare("INSERT OR IGNORE INTO profile_views (profile,session,created_at) VALUES (?,?,?)").bind(slug,session,now).run();
 const row=await env.DB.prepare("SELECT COUNT(*) AS views FROM profile_views WHERE profile=?").bind(slug).first();
 const headers:Record<string,string>={"Cache-Control":"no-store"};if(fresh)headers["Set-Cookie"]=`tourn_session=${session}.${await sign(session)}; Path=/; HttpOnly; Secure; SameSite=Strict`;
 return Response.json({views:Number(row?.views||0)},{headers});
 }catch{return Response.json({error:"View recording unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
