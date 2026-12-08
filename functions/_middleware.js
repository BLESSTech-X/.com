import { verifySession } from "./_lib/security.js";

export async function onRequest(context) {
  const {request,env}=context;
  const url=new URL(request.url);
  const publicMedia=request.method==="GET" && /^\\/api\\/media\\/[^/]+$/.test(url.pathname);\n  const openPath=url.pathname==="/command-centre-login.html" || url.pathname==="/api/auth/login" || url.pathname==="/api/health" || publicMedia;
  const protectedPath=url.pathname==="/command-center.html" || url.pathname.startsWith("/api/");

  if(protectedPath&&!openPath){
    const token=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("aemet_session="))?.slice("aemet_session=".length);
    const session=await verifySession(token,env.AUTH_SECRET);
    if(!session){
      if(url.pathname.startsWith("/api/")) return new Response(JSON.stringify({error:"Authentication required",code:"AUTH_REQUIRED"}),{status:401,headers:{"content-type":"application/json","cache-control":"no-store"}});
      return Response.redirect(new URL("/command-centre-login.html",url),302);
    }
    context.data.user=session;
  }

  const response=await context.next();
  if(protectedPath||openPath) return response;
  const type=response.headers.get("content-type")||"";
  if(!type.includes("text/html")||!response.body) return response;
  return new HTMLRewriter()
    .on("body",{element(element){element.append('<script src="/site-editor.js" defer></script>',{html:true});}})
    .transform(response);
}
