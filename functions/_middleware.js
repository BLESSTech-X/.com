import { verifySession } from "./_lib/security.js";

export async function onRequest(context) {
  const {request,env}=context;
  const url=new URL(request.url);
  const openPath=url.pathname==="/command-centre-login.html" || url.pathname==="/api/auth/login" || url.pathname==="/api/health";
  if(openPath) return context.next();

  const protectedPath=url.pathname==="/command-center.html" || url.pathname.startsWith("/api/");
  if(!protectedPath) return context.next();

  const token=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("aemet_session="))?.slice("aemet_session=".length);
  const session=await verifySession(token,env.AUTH_SECRET);
  if(!session) {
    if(url.pathname.startsWith("/api/")) return new Response(JSON.stringify({error:"Authentication required",code:"AUTH_REQUIRED"}),{status:401,headers:{"content-type":"application/json","cache-control":"no-store"}});
    return Response.redirect(new URL("/command-centre-login.html",url),302);
  }
  context.data.user=session;
  return context.next();
}
