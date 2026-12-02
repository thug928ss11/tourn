import {env} from "cloudflare:workers";import {profiles} from "../../../../../lib/tourn-config";
export async function POST(request:Request,context:{params:Promise<{slug:string}>}){
 const {slug}=await context.params;if(!profiles.some(p=>p.slug===slug))return Response.json({error:"Profile not found"},{status:404});
 const origin=request.headers.get("origin");if(origin!==new URL(request.url).origin)return Response.json({error:"Invalid origin"},{status:403});
 const fetchSite=request.headers.get("sec-fetch-site");if(fetchSite&&fetchSite!=="same-origin"&&fetchSite!=="none")return Response.json({error:"Invalid origin"},{status:403});
 let session=request.headers.get("cookie")?.match(/(?:^|;\s*)tourn_session=([a-f0-9-]{36})(?:;|$)/)?.[1];const fresh=!session;session||=crypto.randomUUID();
 try{await env.DB.prepare("INSERT OR IGNORE INTO profile_views (profile,session,created_at) VALUES (?,?,?)").bind(slug,session,Date.now()).run();const row=await env.DB.prepare("SELECT COUNT(*) AS views FROM profile_views WHERE profile=?").bind(slug).first();const headers:Record<string,string>={"Cache-Control":"no-store"};if(fresh)headers["Set-Cookie"]=`tourn_session=${session}; Path=/; HttpOnly; Secure; SameSite=Lax`;return Response.json({views:Number(row?.views||0)}, {headers});}catch{return Response.json({error:"View recording unavailable"},{status:503})}
}
