const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
export async function onRequest({request,params}) {
  if(request.method!=="GET") return new Response("Method not allowed",{status:405});
  const raw=params.path;
  const id=Array.isArray(raw)?raw[0]:String(raw||"").split("/")[0];
  if(!id) return new Response("Service not found",{status:404});
  const url=new URL(request.url);
  let data;
  try {
    const response=await fetch(new URL("/data.json",url.origin),{headers:{"accept":"application/json"}});
    if(!response.ok) throw new Error("Service catalogue unavailable");
    data=await response.json();
  } catch {
    return new Response("Service information is temporarily unavailable.",{status:503,headers:{"cache-control":"no-store"}});
  }
  const service=(data.services||[]).find(item=>item&&item.id===id&&item.published!==false);
  if(!service) return new Response("Service not found",{status:404});
  const title=String(service.seo_title||service.title+" | AEmet Systems");
  const description=String(service.share_caption||service.seo_description||service.description||"Explore this AEmet Systems service.");
  const pageUrl=new URL("/service.html?id="+encodeURIComponent(service.id),url.origin).href;
  let image="";
  try { const candidate=new URL(String(service.image||""),url.origin); if(["https:","http:"].includes(candidate.protocol)) image=candidate.href; } catch {}
  const safeTitle=escapeHtml(title),safeDescription=escapeHtml(description),safeUrl=escapeHtml(pageUrl),safeImage=escapeHtml(image);
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+safeTitle+'</title><meta name="description" content="'+safeDescription+'">'+
    '<link rel="canonical" href="'+safeUrl+'">'+
    '<meta property="og:type" content="website"><meta property="og:site_name" content="AEmet Systems">'+
    '<meta property="og:title" content="'+safeTitle+'"><meta property="og:description" content="'+safeDescription+'"><meta property="og:url" content="'+escapeHtml(url.href)+'">'+
    (safeImage?'<meta property="og:image" content="'+safeImage+'"><meta property="og:image:secure_url" content="'+safeImage+'"><meta property="og:image:alt" content="'+safeTitle+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+safeImage+'">':'')+
    '<meta name="twitter:title" content="'+safeTitle+'"><meta name="twitter:description" content="'+safeDescription+'">'+
    '<meta http-equiv="refresh" content="0;url='+safeUrl+'"></head><body><p>Opening '+safeTitle+'… <a href="'+safeUrl+'">Continue to AEmet Systems</a></p><script>location.replace('+JSON.stringify(pageUrl)+')</script></body></html>';
  return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=300","x-content-type-options":"nosniff"}});
}