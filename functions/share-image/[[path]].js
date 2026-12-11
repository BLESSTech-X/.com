const allowedHosts=new Set(["i.ibb.co","images.unsplash.com","aemetsys.pages.dev"]);
function safeCandidate(value,base,baseHost){
 try{
  const u=new URL(String(value||""),base);
  if(u.protocol!=="https:"||(!allowedHosts.has(u.hostname)&&u.hostname!==baseHost))return "";
  if(u.hostname===baseHost&&/^\/(share|share-image)\//.test(u.pathname))return "";
  return u.href;
 }catch{return "";}
}
export async function onRequest({request,params}){
 if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405});
 const raw=params.path,id=Array.isArray(raw)?raw[0]:String(raw||"").split("/")[0];
 if(!id||! /^[a-z0-9-]{1,80}$/.test(id))return new Response("Image not found",{status:404});
 try{
  const origin=new URL(request.url).origin,base=new URL(origin),baseHost=base.hostname;
  const dataResponse=await fetch(new URL("/data.json",origin),{headers:{"accept":"application/json"}});
  if(!dataResponse.ok)throw new Error("Service data unavailable");
  const data=await dataResponse.json(),service=(data.services||[]).find(item=>item&&item.id===id&&item.published!==false);
  if(!service)return new Response("Image not found",{status:404});
  const candidates=[service.image,...(Array.isArray(service.gallery)?service.gallery:[])]
   .map(value=>safeCandidate(value,origin,baseHost)).filter((value,index,list)=>value&&list.indexOf(value)===index);
  for(const candidate of candidates){
   let upstream;
   try{upstream=await fetch(candidate,{headers:{"accept":"image/jpeg,image/png,image/webp,image/avif,image/*;q=0.8"},redirect:"follow"});}catch{continue;}
   const type=upstream.headers.get("content-type")||"",length=Number(upstream.headers.get("content-length")||0);
   let finalHost="";try{finalHost=new URL(upstream.url||candidate).hostname;}catch{}
   if(!upstream.ok||!type.toLowerCase().startsWith("image/")||length>12*1024*1024||(!allowedHosts.has(finalHost)&&finalHost!==baseHost)){try{await upstream.body?.cancel();}catch{}continue;}
   const headers=new Headers({"content-type":type.split(";")[0],"cache-control":"public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400","x-content-type-options":"nosniff","access-control-allow-origin":"*"});
   const etag=upstream.headers.get("etag");if(etag)headers.set("etag",etag);
   return new Response(request.method==="HEAD"?null:upstream.body,{status:200,headers});
  }
  // Last-resort branded preview for services whose uploaded image and gallery are unavailable.
  const fallback=new URL("/share-images/"+encodeURIComponent(id)+".jpg",origin);
  try{
   const response=await fetch(fallback,{headers:{"accept":"image/jpeg,image/*;q=0.8"}});
   if(response.ok&&(response.headers.get("content-type")||"").toLowerCase().startsWith("image/")){
    return new Response(request.method==="HEAD"?null:response.body,{status:200,headers:{"content-type":response.headers.get("content-type").split(";")[0],"cache-control":"public, max-age=3600, s-maxage=86400","x-content-type-options":"nosniff"}});
   }
  }catch{}
  return new Response("No service preview image is available",{status:404,headers:{"cache-control":"public, max-age=60"}});
 }catch{return new Response("Image temporarily unavailable",{status:503,headers:{"cache-control":"no-store"}});}
}
