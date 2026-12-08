/* AEmet Site-wide Visual Overrides
 * Applies owner-managed text, links, images, backgrounds and visibility from data.json.
 * The Command Centre visual editor writes these overrides without editing page source.
 */
(()=>{"use strict";
const safeUrl=value=>{try{const u=new URL(String(value||""),location.origin);return ["http:","https:"].includes(u.protocol)?u.href:""}catch{return ""}};
const allowedStyles=new Set(["color","backgroundColor","fontSize","fontWeight","textAlign","borderRadius","padding","margin","maxWidth","minHeight","objectFit","opacity"]);
function apply(edits){
 if(!edits||typeof edits!=="object")return;
 Object.entries(edits).forEach(([selector,change])=>{
  if(!change||typeof change!=="object")return;
  let nodes=[];try{nodes=[...document.querySelectorAll(selector)]}catch{return}
  nodes.forEach(el=>{
   if(typeof change.text==="string"){
    const icon=el.querySelector(":scope > i, :scope > svg");
    if(icon){const current=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim();if(current!==change.text){[...el.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove());el.append(document.createTextNode(" "+change.text))}}
    else if(el.textContent!==change.text)el.textContent=change.text;
   }
   if(typeof change.href==="string"&&el.matches("a,area")){const u=safeUrl(change.href);if(u)el.href=u;else if(change.href.startsWith("#"))el.setAttribute("href",change.href);else if(change.href==="")el.removeAttribute("href")}
   if(typeof change.src==="string"&&el.matches("img,source,video")){const u=safeUrl(change.src);if(u&&el.src!==u)el.src=u;else if(!change.src)el.removeAttribute("src")}
   if(typeof change.alt==="string"&&el.matches("img"))el.alt=change.alt;
   if(typeof change.background==="string"){const u=safeUrl(change.background);if(!u)el.style.backgroundImage="";if(u){el.style.backgroundImage='linear-gradient(rgba(3,12,25,.42),rgba(3,12,25,.42)),url("'+u.replace(/"/g,"%22")+'")';el.style.backgroundSize="cover";el.style.backgroundPosition="center"}}
   if(typeof change.hidden==="boolean")el.hidden=change.hidden;
   if(change.styles&&typeof change.styles==="object")Object.entries(change.styles).forEach(([key,value])=>{if(allowedStyles.has(key)&&typeof value==="string")el.style[key]=value});
  });
 });
}
let savedEdits={};
function run(){const params=new URLSearchParams(location.search);params.delete("aemet_edit_preview");const key=location.pathname==="/service.html"?location.pathname+(params.toString()?"?"+params.toString():""):location.pathname;const page=savedEdits[key]||savedEdits[location.pathname]||{};apply(page);const meta=page.__meta||{};if(meta.title)document.title=meta.title;if(meta.description){let node=document.querySelector('meta[name="description"]');if(node)node.content=meta.description;}if(meta.image){const og=document.querySelector('meta[property="og:image"]');const tw=document.querySelector('meta[name="twitter:image"]');if(og)og.content=meta.image;if(tw)tw.content=meta.image;}}
fetch("/data.json",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{
 if(!data)return;savedEdits=data.site_edits||{};run();
 const observer=new MutationObserver(()=>{if(!run.pending){run.pending=true;setTimeout(()=>{run.pending=false;run()},100)}});
 observer.observe(document.documentElement,{childList:true,subtree:true});
}).catch(()=>{});
window.AEmetApplySiteEdits=apply;
})();