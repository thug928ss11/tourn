import handler from "vinext/server/fetch-handler";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const original = await handler.fetch(request, env, ctx);
    const response=new Response(original.body,original);
    response.headers.set("X-Content-Type-Options","nosniff");
    response.headers.set("Referrer-Policy","strict-origin-when-cross-origin");
    response.headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=()");
    if(new URL(request.url).protocol==="https:")response.headers.set("Strict-Transport-Security","max-age=31536000");
    return response;
  },
};

export default worker;
