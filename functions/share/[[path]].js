const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const safeImage=(value,base)=>{try{const candidate=new URL(String(value||""),base);return ["https:","http:"].includes(candidate.protocol)?candidate.href:""}catch{return ""}};
async function loadJson(url,path){const response=await fetch(new URL(path,url.origin),{headers:{"accept":"application/json"}});if(!response.ok)throw new Error("Share content unavailable");return response.json();}
function responseHtml({title,description,pageUrl,previewUrl,image,alternateImages=[],type="website"}){
 const t=escapeHtml(title),d=escapeHtml(description),p=escapeHtml(pageUrl),u=escapeHtml(previewUrl);
 const imageCandidates=[...new Set([image,...alternateImages].filter(Boolean))];
 const imageTags=imageCandidates.map(candidate=>{const src=escapeHtml(candidate);return '<meta property="og:image" content="'+src+'"><meta property="og:image:secure_url" content="'+src+'"><meta property="og:image:alt" content="'+t+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">';}).join("");
 const primary=imageCandidates[0]?escapeHtml(imageCandidates[0]):"";
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>'+t+'</title><meta name="description" content="'+d+'"><link rel="canonical" href="'+p+'">'+
 '<meta property="og:type" content="'+type+'"><meta property="og:site_name" content="AEmet Systems"><meta property="og:title" content="'+t+'"><meta property="og:description" content="'+d+'"><meta property="og:url" content="'+u+'">'+
 imageTags+(primary?'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+primary+'"><meta name="twitter:image:alt" content="'+t+'">':'')+
 '<meta name="twitter:title" content="'+t+'"><meta name="twitter:description" content="'+d+'"><meta http-equiv="refresh" content="0;url='+p+'"></head><body><p>Opening '+t+'… <a href="'+p+'">Continue to AEmet Systems</a></p><script>location.replace('+JSON.stringify(pageUrl)+')</script></body></html>';
 return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=60, s-maxage=300","x-content-type-options":"nosniff"}});
}
function shareVersion(service){
 const source=[service?.image||"",...(Array.isArray(service?.gallery)?service.gallery:[])].join("|");
 let hash=2166136261;
 for(let i=0;i<source.length;i++){hash^=source.charCodeAt(i);hash=Math.imul(hash,16777619);}
 return (hash>>>0).toString(36);
}
export async function onRequest({request,params}){
 if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405});
 const raw=params.path,parts=(Array.isArray(raw)?raw:String(raw||"").split("/")).filter(Boolean),url=new URL(request.url);
 if(!parts.length)return new Response("Share page not found",{status:404});
 try{
  if(parts[0]==="article"){
   const id=parts[1];if(!id||parts.length!==2)return new Response("Article not found",{status:404});
   const data=await loadJson(url,"/articles.json"),article=(data.articles||[]).find(item=>item&&item.id===id&&item.published!==false);
   if(!article)return new Response("Article not found",{status:404});
   const title=String(article.title||"AEmet Systems Article"),description=String(article.share_caption||article.excerpt||"Read practical insights from AEmet Systems."),pageUrl=new URL("/article.html?id="+encodeURIComponent(id),url.origin).href,originalImage=safeImage(article.image,url.origin),image=new URL("/share-image/article-"+encodeURIComponent(id)+"?v="+shareVersion(article),url.origin).href;
   return responseHtml({title,description,pageUrl,previewUrl:url.href,image,alternateImages:originalImage?[originalImage]:[],type:"article"});
  }
  const id=parts[0];if(parts.length!==1)return new Response("Service not found",{status:404});
  const data=await loadJson(url,"/data.json"),service=(data.services||[]).find(item=>item&&item.id===id&&item.published!==false);
  if(!service)return new Response("Service not found",{status:404});
  const offers={
   "ecommerce-store":"Stop losing orders in scattered chats. Get a complete online shop with a product catalogue, stock tracking, order management, Zambian mobile-money payments and delivery tracking — ready in 7–14 days. From ZMW 650. Send AEmet a message and let's plan your store.",
   "website-creation":"Your next customer is searching. Give them a fast, mobile-friendly website with contact or booking forms, domain and hosting setup, SEO optimisation and 1 year of free maintenance. From ZMW 450. Let's put your business online.",
   "ecommerce-add":"Already have a website? Turn it into a shop without rebuilding from scratch: shopping cart, Airtel and MTN Money payments, product and stock management, and order tracking. From ZMW 400. Send AEmet your website link.",
   "logo-branding":"Look as professional as the business you're building. Get a memorable logo, brand colours, typography, a style guide and matching business and social-media assets. From ZMW 150. Let's create a brand customers recognise.",
   "graphic-design":"Make your offer harder to scroll past. Get attention-grabbing flyers, posters, social graphics, packaging and digital ad creatives designed around your product and sales message. From ZMW 200. Send AEmet your brief.",
   "business-setup":"Launch with everything connected, not scattered. Get branding, a website, Google Business listing, professional email, social profiles and basic SEO in one digital setup. From ZMW 150; scope is confirmed before work begins. Let's get you online.",
   "social-media":"Stop posting just to stay visible. Get a planned content strategy, daily branded posts, community management, ad-campaign setup and a monthly performance report across Facebook, Instagram and TikTok. From ZMW 350/month. Let AEmet handle your consistency.",
   "seo":"Be easier to find when customers search Google. Get keyword research, on-page optimisation, Google Business Profile support, local SEO and performance tracking with a monthly report. From ZMW 250. Let's help the right customers find you."
  };
  const title=String(service.title+" | AEmet Systems"),description=String(service.share_caption||offers[id]||service.seo_description||service.description||"Explore this AEmet Systems service."),pageUrl=new URL("/service.html?id="+encodeURIComponent(id),url.origin).href;
  const version=shareVersion(service);
  // Always serve the selected original through the first-party image endpoint.
  // This avoids host-specific crawler failures and streams the source image without
  // imposing a pixel-dimension or fixed file-size limit. The source remains unchanged.
  const directImage=safeImage(service.image,url.origin);
  const image=new URL("/share-image/"+encodeURIComponent(id)+"?v="+version,url.origin).href;
  const fallbacks=[...(directImage?[directImage]:[]),new URL("/share-images/"+encodeURIComponent(id)+".jpg",url.origin).href,...(Array.isArray(service.gallery)?service.gallery.map(item=>safeImage(item,url.origin)).filter(Boolean):[])];
  return responseHtml({title,description,pageUrl,previewUrl:url.href,image,alternateImages:fallbacks,type:"website"});
 }catch{return new Response("Share information is temporarily unavailable.",{status:503,headers:{"cache-control":"no-store"}});}
}
