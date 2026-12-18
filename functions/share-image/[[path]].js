function isPublicHostname(host){
 const h=String(host||"").toLowerCase().replace(/\\.$/,"");
 if(!h||h==="localhost"||h.endsWith(".localhost")||h.endsWith(".local")||h.endsWith(".internal")||h.includes(":"))return false;
 const parts=h.split(".");
 if(parts.length===4&&parts.every(part=>/^\\d+$/.test(part))){
  const n=parts.map(Number),[a,b]=n;
  if(n.some(v=>v<0||v>255)||a===0||a===10||a===127||a>=224||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===100&&b>=64&&b<=127)||(a===198&&(b===18||b===19)))return false;
  return true;
 }
 return h.includes(".")&&!h.startsWith(".")&&!h.endsWith(".");
}
function safeCandidate(value,base,baseHost){
 try{
  const u=new URL(String(value||""),base);
  if(u.protocol!=="https:"||!isPublicHostname(u.hostname))return "";
  if(u.hostname===baseHost&&/^\/(share|share-image)\//.test(u.pathname))return "";
  return u.href;
 }catch{return "";}
}
export async function onRequest({request,params}){
 if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405});
 const raw=params.path,id=Array.isArray(raw)?raw[0]:String(raw||"").split("/")[0];
 if(!id||! /^[a-z0-9-]{1,120}$/.test(id))return new Response("Image not found",{status:404});
 try{
  const origin=new URL(request.url).origin,base=new URL(origin),baseHost=base.hostname;
  const isArticle=id.startsWith("article-"),contentId=isArticle?id.slice(8):id;
  const dataResponse=await fetch(new URL(isArticle?"/articles.json":"/data.json",origin),{headers:{"accept":"application/json"}});
  if(!dataResponse.ok)throw new Error("Share content unavailable");
  const data=await dataResponse.json(),record=(isArticle?(data.articles||[]):(data.services||[])).find(item=>item&&item.id===contentId&&item.published!==false);
  if(!record)return new Response("Image not found",{status:404});
  const sourceImages=isArticle?[record.share_image,record.image]:[record.image,...(Array.isArray(record.gallery)?record.gallery:[])];
  const candidates=sourceImages.map(value=>safeCandidate(value,origin,baseHost)).filter((value,index,list)=>value&&list.indexOf(value)===index);
  for(const candidate of candidates){
   let upstream;
   // Ask Cloudflare Image Resizing to create a crawler-friendly landscape rendition
   // on demand. "contain" preserves the complete source image (no destructive crop).
   // If image resizing is unavailable for this zone or source, retry the original.
   try{
    upstream=await fetch(candidate,{
     headers:{"accept":"image/jpeg,image/png,image/webp,image/avif,image/*;q=0.8"},
     redirect:"follow",
     cf:{image:{width:1200,height:630,fit:"contain",format:"jpeg",quality:85}}
    });
   }catch{
    try{upstream=await fetch(candidate,{headers:{"accept":"image/jpeg,image/png,image/webp,image/avif,image/*;q=0.8"},redirect:"follow"});}catch{continue;}
   }
   let type=upstream.headers.get("content-type")||"";
   // If Cloudflare cannot transform this origin or format, retry the exact
   // original source. A resize failure must never block a valid source image.
   if(!upstream.ok||!type.toLowerCase().startsWith("image/")){
    try{await upstream.body?.cancel();}catch{}
    try{upstream=await fetch(candidate,{headers:{"accept":"image/jpeg,image/png,image/webp,image/avif,image/*;q=0.8"},redirect:"follow"});type=upstream.headers.get("content-type")||"";}catch{continue;}
   }
   let finalHost="";try{finalHost=new URL(upstream.url||candidate).hostname;}catch{}
   if(!upstream.ok||!type.toLowerCase().startsWith("image/")||!isPublicHostname(finalHost)){try{await upstream.body?.cancel();}catch{}continue;}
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
