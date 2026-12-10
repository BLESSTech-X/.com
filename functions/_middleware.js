import { verifySession, signSession, cookie } from "./_lib/security.js";

export async function onRequest(context) {
  const {request,env}=context;
  const url=new URL(request.url);
  const publicMedia=request.method==="GET" && /^\/api\/media\/[^/]+$/.test(url.pathname);
  const openPath=url.pathname==="/command-centre-login.html" ||
    url.pathname==="/client-login.html" ||
    ["/api/auth/login","/api/enquiries","/api/client/register","/api/client/login","/api/client/activate","/api/client/logout","/api/health"].includes(url.pathname) ||
    publicMedia;
  const clientApi=url.pathname.startsWith("/api/client/")&&!openPath;
  const clientPage=url.pathname==="/client-dashboard.html";
  const staffPage=url.pathname==="/command-center.html"||url.pathname==="/client-management.html";
  const protectedPath=staffPage||clientPage||url.pathname.startsWith("/api/");

  if(clientApi||clientPage){
    const token=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("aemet_client_session="))?.slice("aemet_client_session=".length);
    const session=await verifySession(token,env.AUTH_SECRET);
    if(!session||session.role!=="client"||!session.id){
      if(clientApi)return new Response(JSON.stringify({error:"Client authentication required",code:"CLIENT_AUTH_REQUIRED"}),{status:401,headers:{"content-type":"application/json","cache-control":"no-store"}});
      return Response.redirect(new URL("/client-login.html",url),302);
    }
    context.data.client=session;
  }else if(protectedPath&&!openPath){
    const token=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("aemet_session="))?.slice("aemet_session=".length);
    const session=await verifySession(token,env.AUTH_SECRET);
    if(!session){
      if(url.pathname.startsWith("/api/"))return new Response(JSON.stringify({error:"Authentication required",code:"AUTH_REQUIRED"}),{status:401,headers:{"content-type":"application/json","cache-control":"no-store"}});
      return Response.redirect(new URL("/command-centre-login.html",url),302);
    }
    context.data.user=session;
  }

  const response=await context.next();
  // Keep active client sessions alive with a rolling 30-day HttpOnly cookie.
  // Do not overwrite explicit logout or account-disabled cookie clearing.
  if((clientApi||clientPage)&&response.status<400){
    const renewed=await signSession({id:context.data.client.id,email:context.data.client.email,role:"client",exp:Date.now()+30*24*60*60*1000},env.AUTH_SECRET);
    const headers=new Headers(response.headers);
    headers.append("Set-Cookie",cookie("aemet_client_session",renewed,2592000));
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }
  if(protectedPath||openPath)return response;
  const type=response.headers.get("content-type")||"";
  if(!type.includes("text/html")||!response.body)return response;
  return new HTMLRewriter().on("body",{element(element){element.append('<script src="/site-editor.js" defer></script>',{html:true});}}).transform(response);
}
