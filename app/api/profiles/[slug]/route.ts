import {proxyToBackend} from "@/lib/backend";
import {profiles} from "../../../../lib/deceive-config";
export async function GET(_request:Request,context:{params:Promise<{slug:string}>}){const proxied=await proxyToBackend(_request);if(proxied)return proxied;const {slug}=await context.params;const profile=profiles.find(p=>p.slug===slug);return profile?Response.json(profile,{headers:{"Cache-Control":"public, max-age=300"}}):Response.json({error:"Profile not found"},{status:404});}
