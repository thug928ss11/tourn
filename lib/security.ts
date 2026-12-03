const encoder=new TextEncoder();
export async function signingKey(){const secret=process.env.VIEW_SESSION_SECRET;if(!secret||secret.length<32)throw new Error("Session secret unavailable");return crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);}
export const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
export async function sign(value:string){return hex(await crypto.subtle.sign("HMAC",await signingKey(),encoder.encode(value)));}
export async function verifySignature(value:string,signature:string){if(!/^[a-f0-9]{64}$/.test(signature))return false;const bytes=Uint8Array.from(signature.match(/../g)!,h=>parseInt(h,16));return crypto.subtle.verify("HMAC",await signingKey(),bytes,encoder.encode(value));}
export async function verifySession(token:string){const match=/^([a-f0-9-]{36})\.([a-f0-9]{64})$/.exec(token);if(!match)return null;const signature=Uint8Array.from(match[2].match(/../g)!,h=>parseInt(h,16));return await crypto.subtle.verify("HMAC",await signingKey(),signature,encoder.encode(match[1]))?match[1]:null;}
const policyCache=new Map<string,Promise<string>>();
export async function htmlResponse(html:string){
 let policy=policyCache.get(html);if(!policy){policy=(async()=>{const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(Boolean);const hashes=await Promise.all(scripts.map(async code=>"'sha256-"+btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(code)))))+"'"));return "default-src 'self'; script-src 'self' "+hashes.join(" ")+"; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com https://chat.openai.com https://*.chatgpt.site";})();policyCache.set(html,policy);}
 return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":await policy,"Cache-Control":"no-cache"}});
}
