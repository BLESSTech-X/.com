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
   "ecommerce-store":"Your business deserves more than a social media page. Launch a complete online store with Zambian mobile-money payments, inventory and delivery tracking — from ZMW 650. Turn browsers into buyers with AEmet Systems.",
   "website-creation":"Your next customer is searching online. Give them a reason to choose you with a fast, professional website built to turn visits into enquiries — from ZMW 450. Make your business easy to find and trust.",
   "ecommerce-add":"Already have a website? Do not start over. Add online ordering, mobile-money payments and stock management from ZMW 400 — and make your existing website ready to sell.",
   "logo-branding":"Look like the business you are building. Get a memorable logo and brand identity that helps customers recognise you, trust you and remember you — from ZMW 150.",
   "graphic-design":"Stop letting good products hide behind ordinary visuals. Get attention-grabbing posters, flyers and social media designs made to help your offer stand out. Enquire with AEmet Systems today.",
   "business-setup":"Starting a business online should not mean juggling five different providers. Get your brand, website, Google presence, email and social profiles set up together — from ZMW 150.",
   "social-media":"Posting every day is not a strategy if it is not bringing customers. Get planned content, creative assets and consistent social media management from ZMW 350/month. Turn attention into enquiries.",
   "seo":"Be visible when customers are already looking for what you sell. Improve your Google presence with practical local and national SEO from ZMW 250. Let the right people find your business."
  };
  const title=String(service.title+" | AEmet Systems"),description=String(service.share_caption||offers[id]||service.seo_description||service.description||"Explore this AEmet Systems service."),pageUrl=new URL("/service.html?id="+encodeURIComponent(id),url.origin).href,image=safeImage(service.image||service.gallery?.[0],url.origin),alternateImages=(service.gallery||[]).map(item=>safeImage(item,url.origin)).filter(item=>item&&item!==image);
  return responseHtml({title,description,pageUrl,previewUrl:url.href,image,alternateImages,type:"website"});
 }catch{return new Response("Share information is temporarily unavailable.",{status:503,headers:{"cache-control":"no-store"}});}
}