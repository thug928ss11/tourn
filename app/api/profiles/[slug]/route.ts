import {profiles} from "../../../../lib/tourn-config";
export async function GET(_request:Request,context:{params:Promise<{slug:string}>}){const {slug}=await context.params;const profile=profiles.find(p=>p.slug===slug);return profile?Response.json(profile,{headers:{"Cache-Control":"public, max-age=300"}}):Response.json({error:"Profile not found"},{status:404});}
