(()=>{"use strict";
const root="#articlesWorkspace";
const categories=["Business Growth","Professional Websites","E-commerce Stores","Custom Business Systems","Software Development","Business Automation","Digital Platforms","Digital Growth","Practical Advice","Technology","FREE BONUS"];
const authors=["AEmet Systems","AEmet Editorial Team"];
const slug=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);
const readTime=s=>Math.max(1,Math.ceil(String(s||"").trim().split(/\s+/).filter(Boolean).length/200))+" min read";
const addList=(id,items)=>{let d=document.getElementById(id);if(!d){d=document.createElement("datalist");d.id=id;document.body.append(d);}d.innerHTML=items.map(x=>'<option value="'+x.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'"></option>').join("");};
addList("aemetArticleCategories",categories);addList("aemetArticleAuthors",authors);
function enhance(){
 const host=document.querySelector(root);if(!host)return;
 const makeSelect=(key,items)=>{const input=host.querySelector('[data-key="'+key+'"]');if(!input||input.tagName==="SELECT")return;const select=document.createElement("select");select.dataset.key=key;const values=items.slice();if(input.value&&!values.includes(input.value))values.unshift(input.value);select.innerHTML=values.map(value=>'<option value="'+value.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+value.replace(/&/g,"&amp;").replace(/</g,"&lt;")+'</option>').join("");select.value=input.value;input.replaceWith(select);select.addEventListener("change",()=>{document.dispatchEvent(new CustomEvent("aemet-article-field-change",{detail:{key,value:select.value}}));});};
 makeSelect("category",categories);makeSelect("author",authors);
 const id=host.querySelector('[data-key="id"]');if(id){id.readOnly=true;id.title="Generated automatically from the article title.";}
 const rt=host.querySelector('[data-key="read_time"]');if(rt){rt.readOnly=true;rt.title="Calculated automatically from the article word count.";}
 if(id&&!host.querySelector("#articleAutoUrl")){const box=document.createElement("div");box.className="article-auto-url";box.innerHTML="<b>Live page address</b><span id='articleAutoUrl'></span>";id.closest(".article-field").after(box);}
 const url=host.querySelector("#articleAutoUrl");if(url){const value=id&&id.value? id.value:slug(host.querySelector('[data-key="title"]')?.value);url.textContent="https://aemetsys.pages.dev/article.html?id="+encodeURIComponent(value);}
}
let updating=false;
document.addEventListener("input",e=>{
 if(updating)return;
 const host=document.querySelector(root);if(!host||!host.contains(e.target))return;
 const key=e.target.getAttribute("data-key");
 const title=host.querySelector('[data-key="title"]'),id=host.querySelector('[data-key="id"]'),body=host.querySelector('[data-key="body"]'),rt=host.querySelector('[data-key="read_time"]');
 const seoTitle=host.querySelector('[data-key="seo_title"]'),excerpt=host.querySelector('[data-key="excerpt"]'),seoDesc=host.querySelector('[data-key="seo_description"]');
 const push=(node,value)=>{if(!node)return;node.value=value;node.dispatchEvent(new Event("input",{bubbles:true}));};
 updating=true;
 if(key==="title"&&title&&id)push(id,slug(title.value));
 if((key==="body"||key==="excerpt")&&body&&rt)push(rt,readTime(body.value));
 if(key==="title"&&seoTitle&&!seoTitle.value.trim())push(seoTitle,title.value);
 if((key==="excerpt"||key==="body")&&seoDesc&&!seoDesc.value.trim()){const source=(excerpt?.value||body?.value||"").replace(/[#*_\n]/g," ").replace(/\s+/g," ").trim();push(seoDesc,source.slice(0,155));}
 updating=false;
 const url=host.querySelector("#articleAutoUrl");if(url&&id)url.textContent="https://aemetsys.pages.dev/article.html?id="+encodeURIComponent(id.value);
},true);
let enhanceQueued=false;const observer=new MutationObserver(()=>{if(enhanceQueued)return;enhanceQueued=true;requestAnimationFrame(()=>{enhanceQueued=false;enhance();});});
document.addEventListener("DOMContentLoaded",()=>{const host=document.querySelector(root);if(host){observer.observe(host,{childList:true,subtree:true});enhance();}});
})();