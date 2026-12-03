import {database} from "@/lib/database";import {proxyToBackend,validOrigin,clientAddress} from "@/lib/backend";import {profiles} from "../../../../../lib/deceive-config";import {sign,verifySession} from "../../../../../lib/security";
export async function POST(request:Request,context:{params:Promise<{slug:string}>}){
 const {slug}=await context.params;if(!profiles.some(p=>p.slug===slug))return Response.json({error:"Profile not found"},{status:404});
 if(!validOrigin(request))return Response.json({error:"Invalid origin"},{status:403});
 const site=request.headers.get("sec-fetch-site");if(site&&site!=="same-origin"&&site!=="none")return Response.json({error:"Invalid origin"},{status:403});
 if(request.body){const reader=request.body.getReader();try{const first=await reader.read();if(first.value?.byteLength)return Response.json({error:"Request body not accepted"},{status:400});}finally{await reader.cancel();}}
 const proxied=await proxyToBackend(request);if(proxied)return proxied;
 try{
 const now=Date.now(),window=Math.floor(now/60000),day=Math.floor(now/86400000);
 const token=request.headers.get("cookie")?.match(/(?:^|;\s*)tourn_session=([^;]+)/)?.[1]||"";
 let session=await verifySession(token);const fresh=!session;
 const client=await clientAddress(request);
 // Existing sessions get individual limits. New sessions share their ingress peer's limit.
 const key=await sign(`rate:${day}:${session?`session:${session}`:`peer:${client}`}`);
 if(!await database.rateLimit(key,window))return Response.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});
 session||=crypto.randomUUID();
 const views=await database.recordView(slug,session,now);
 const headers:Record<string,string>={"Cache-Control":"no-store"};if(fresh)headers["Set-Cookie"]=`tourn_session=${session}.${await sign(session)}; Path=/; HttpOnly; Secure; SameSite=Strict`;
 return Response.json({views},{headers});
 }catch{return Response.json({error:"View recording unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
