const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const safeImage=(value,base)=>{try{const candidate=new URL(String(value||""),base);return ["https:","http:"].includes(candidate.protocol)?candidate.href:""}catch{return ""}};
function socialPreviewImage(source){try{const image=new URL(source),origin=(image.protocol==="https:"?"ssl:":"")+image.host+image.pathname+image.search,proxy=new URL("https://wsrv.nl/");proxy.searchParams.set("url",origin);proxy.searchParams.set("w","1200");proxy.searchParams.set("h","630");proxy.searchParams.set("fit","contain");proxy.searchParams.set("cbg","0b1730");proxy.searchParams.set("output","jpg");proxy.searchParams.set("q","88");proxy.searchParams.set("maxage","30d");return proxy.href}catch{return source}}
async function loadJson(url,path){const response=await fetch(new URL(path,url.origin),{headers:{"accept":"application/json"}});if(!response.ok)throw new Error("Share content unavailable");return response.json();}
function responseHtml({title,description,pageUrl,previewUrl,image,alternateImages=[],type="website"}){
 const t=escapeHtml(title),d=escapeHtml(description),p=escapeHtml(pageUrl),u=escapeHtml(previewUrl),i=escapeHtml(image),socialImage=escapeHtml(socialPreviewImage(image));
 const imageCandidates=[...new Set([socialPreviewImage(image),image,...alternateImages].filter(Boolean))].map(escapeHtml);
 const imageTags=imageCandidates.map((candidate,index)=>'<meta property="og:image" content="'+candidate+'"><meta property="og:image:secure_url" content="'+candidate+'"><meta property="og:image:alt" content="'+t+'">'+(index===0?'<meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">':'')).join("");
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>'+t+'</title><meta name="description" content="'+d+'"><link rel="canonical" href="'+p+'">'+
 '<meta property="og:type" content="'+type+'"><meta property="og:site_name" content="AEmet Systems"><meta property="og:title" content="'+t+'"><meta property="og:description" content="'+d+'"><meta property="og:url" content="'+u+'">'+
 (i?'<meta property="og:image:url" content="'+socialImage+'">'+imageTags+'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+i+'"><meta name="twitter:image:alt" content="'+t+'">' : '')+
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
  const offers={
   "ecommerce-store":"Still taking every order through chats? Bring your products, stock and checkout together in one online store, with Zambian mobile-money options and delivery tracking. Stores from ZMW 650. Message AEmet and let’s plan yours.",
   "website-creation":"When customers look up your business, what do they find? Give them a fast, mobile-friendly website that presents your offer clearly and makes it easy to contact you. Websites from ZMW 450. Let’s build your online home.",
   "ecommerce-add":"Your website can do more than display information. Add a shopping cart, product management, mobile-money payments and order tracking—without starting from scratch. E-commerce upgrades from ZMW 400. Ask us what your site needs.",
   "logo-branding":"Customers notice your brand before they speak to you. Get a distinctive logo, colours and matching brand assets that make your business easier to recognise and remember. Brand identity from ZMW 150. Let’s shape your look.",
   "graphic-design":"Your offer deserves to be noticed. Get clear, eye-catching flyers, posters and social graphics designed around your product, message and call to action. Design services from ZMW 200. Send AEmet your brief.",
   "business-setup":"Bring your business online without juggling different providers. Get help with your brand, website, Google listing, business email and social profiles in one joined-up setup. Packages from ZMW 150; scope is agreed first. Let’s get you started.",
   "social-media":"Posting often is not enough if your content gives people no reason to act. Get planned posts, branded creatives and consistent page management to help turn attention into enquiries. Management from ZMW 350/month. Let’s improve your socials.",
   "seo":"When people search Google for what you offer, can they find your business? Improve your website and local search presence with practical SEO support from ZMW 250. Get easier to discover by the customers who matter. Talk to AEmet."
  };
  const title=String(service.title+" | AEmet Systems"),description=String(service.share_caption||offers[id]||service.seo_description||service.description||"Explore this AEmet Systems service."),pageUrl=new URL("/service.html?id="+encodeURIComponent(id),url.origin).href,image=safeImage(service.image||service.gallery?.[0],url.origin),alternateImages=(service.gallery||[]).map(item=>safeImage(item,url.origin)).filter(item=>item&&item!==image);
  return responseHtml({title,description,pageUrl,previewUrl:url.href,image,alternateImages,type:"website"});
 }catch{return new Response("Share information is temporarily unavailable.",{status:503,headers:{"cache-control":"no-store"}});}
}