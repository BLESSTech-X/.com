const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const safeImage=(value,base)=>{try{const candidate=new URL(String(value||""),base);return ["https:","http:"].includes(candidate.protocol)?candidate.href:""}catch{return ""}};
async function loadJson(url,path){const response=await fetch(new URL(path,url.origin),{headers:{"accept":"application/json"}});if(!response.ok)throw new Error("Share content unavailable");return response.json();}
function responseHtml({title,description,pageUrl,previewUrl,image,type="website"}){
 const t=escapeHtml(title),d=escapeHtml(description),p=escapeHtml(pageUrl),u=escapeHtml(previewUrl),i=escapeHtml(image);
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>'+t+'</title><meta name="description" content="'+d+'"><link rel="canonical" href="'+p+'">'+
 '<meta property="og:type" content="'+type+'"><meta property="og:site_name" content="AEmet Systems"><meta property="og:title" content="'+t+'"><meta property="og:description" content="'+d+'"><meta property="og:url" content="'+u+'">'+
 (i?'<meta property="og:image" content="'+i+'"><meta property="og:image:secure_url" content="'+i+'"><meta property="og:image:alt" content="'+t+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+i+'">':'')+
 '<meta name="twitter:title" content="'+t+'"><meta name="twitter:description" content="'+d+'"><meta http-equiv="refresh" content="0;url='+p+'"></head><body><p>Opening '+t+'… <a href="'+p+'">Continue to AEmet Systems</a></p><script>location.replace('+JSON.stringify(pageUrl)+')</script></body></html>';
 return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=300","x-content-type-options":"nosniff"}});
}
export async function onRequest({request,params}){
 if(request.method!=="GET")return new Response("Method not allowed",{status:405});
 const raw=params.path,parts=(Array.isArray(raw)?raw:String(raw||"").split("/")).filter(Boolean),url=new URL(request.url);
 if(!parts.length)return new Response("Share page not found",{status:404});
 try{
  if(parts[0]==="article"){
   const id=parts[1];if(!id||parts.length!==2)return new Response("Article not found",{status:404});
   const data=await loadJson(url,"/articles.json"),article=(data.articles||[]).find(item=>item&&item.id===id&&item.published!==false);
   if(!article)return new Response("Article not found",{status:404});
   const title=String(article.title||"AEmet Systems Article"),description=String(article.share_caption||article.excerpt||"Read practical insights from AEmet Systems."),pageUrl=new URL("/article.html?id="+encodeURIComponent(id),url.origin).href,image=safeImage(article.image,url.origin);
   return responseHtml({title,description,pageUrl,previewUrl:url.href,image,type:"article"});
  }
  const id=parts[0];if(parts.length!==1)return new Response("Service not found",{status:404});
  const data=await loadJson(url,"/data.json"),service=(data.services||[]).find(item=>item&&item.id===id&&item.published!==false);
  if(!service)return new Response("Service not found",{status:404});
  const title=String(service.seo_title||service.title+" | AEmet Systems"),description=String(service.share_caption||service.seo_description||service.description||"Explore this AEmet Systems service."),pageUrl=new URL("/service.html?id="+encodeURIComponent(id),url.origin).href,image=safeImage(service.image,url.origin);
  return responseHtml({title,description,pageUrl,previewUrl:url.href,image,type:"website"});
 }catch{return new Response("Share information is temporarily unavailable.",{status:503,headers:{"cache-control":"no-store"}});}
}