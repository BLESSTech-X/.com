const allowedHosts=new Set(["i.ibb.co","images.unsplash.com","aemetsys.pages.dev"]);
const safeCandidate=value=>{try{const u=new URL(String(value||""));return u.protocol==="https:"&&allowedHosts.has(u.hostname)?u.href:""}catch{return ""}};
export async function onRequest({request,params}){
 if(request.method!=="GET")return new Response("Method not allowed",{status:405});
 const raw=params.path,id=Array.isArray(raw)?raw[0]:String(raw||"").split("/")[0];
 if(!id||! /^[a-z0-9-]{1,80}$/.test(id))return new Response("Image not found",{status:404});
 try{
  const origin=new URL(request.url).origin,dataResponse=await fetch(new URL("/data.json",origin),{headers:{"accept":"application/json"}});
  if(!dataResponse.ok)throw new Error("Service data unavailable");
  const data=await dataResponse.json(),service=(data.services||[]).find(item=>item&&item.id===id&&item.published!==false);
  if(!service)return new Response("Image not found",{status:404});
  const candidates=[service.image,...(service.gallery||[])].map(safeCandidate).filter((value,index,list)=>value&&list.indexOf(value)===index);
  for(const candidate of candidates){
   try{
    const upstream=await fetch(candidate,{headers:{"accept":"image/avif,image/webp,image/apng,image/*,*/*;q=0.8"},redirect:"follow"});
    const type=upstream.headers.get("content-type")||"";
    if(!upstream.ok||!type.toLowerCase().startsWith("image/"))continue;
    const length=Number(upstream.headers.get("content-length")||0);
    if(length>12*1024*1024)continue;
    const headers=new Headers({"content-type":type.split(";")[0],"cache-control":"public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400","x-content-type-options":"nosniff","access-control-allow-origin":"*"});
    const etag=upstream.headers.get("etag");if(etag)headers.set("etag",etag);
    return new Response(upstream.body,{status:200,headers});
   }catch{}
  }
  return new Response("No service image available",{status:404,headers:{"cache-control":"public, max-age=300"}});
 }catch{return new Response("Image temporarily unavailable",{status:503,headers:{"cache-control":"no-store"}});}
}
