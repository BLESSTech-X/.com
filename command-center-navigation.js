/* Independent Command Centre navigation fallback. Runs in capture phase so it remains usable even if another UI listener fails. */
(()=>{
 "use strict";
 const $=(s,r=document)=>r.querySelector(s);
 const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const labels={dashboard:"Dashboard","cms-settings":"CMS settings",home:"Homepage",announcement:"Announcement bar",stats:"Website statistics",about:"About page",contact:"Contact page",services:"Services & pricing",portfolio:"Portfolio",testimonials:"Testimonials",team:"Team",process:"How we work",faq:"FAQs",tools:"Free tools","tool-categories":"Tool categories",settings:"Brand settings",visuals:"Images & backgrounds",blog:"Blog Studio",media:"Media library",publishing:"Publishing"};
 function openView(id){
  const panel=$("#view-"+id);
  if(!panel)return false;
  try{if(typeof window.__aemetShowView==="function")window.__aemetShowView(id);}catch(error){console.warn("Command Centre view renderer fallback:",error);}
  $$(".view").forEach(node=>{node.classList.toggle("active",node===panel);});
  $$("[data-view]").forEach(node=>node.classList.toggle("active",node.dataset.view===id));
  const crumb=$("#crumb");if(crumb)crumb.textContent=labels[id]||id;
  const top=$(".topbar");
  if(top&&crumb){let back=$("#workspaceBackButton");if(!back){back=document.createElement("button");back.id="workspaceBackButton";back.type="button";back.textContent="← Back";back.style.cssText="border:1px solid #dce5ed;background:#fff;color:#23415e;border-radius:8px;padding:8px 12px;font-size:11px;font-weight:700;margin-right:12px;";back.addEventListener("click",()=>openView("dashboard"));top.insertBefore(back,crumb);}back.hidden=id==="dashboard";}
  if(location.hash!=="#"+id)history.replaceState(null,"","#"+id);
  window.scrollTo({top:0,behavior:"auto"});
  document.body.classList.remove("aemet-mobile-nav-open");
  return true;
 }
 document.addEventListener("click",event=>{
  const target=event.target instanceof Element?event.target.closest("[data-view],[data-jump]"):null;
  if(!target)return;
  const id=target.dataset.view||target.dataset.jump;
  if(!id||!$("#view-"+id))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  openView(id);
 },true);
 window.addEventListener("hashchange",()=>{const id=location.hash.slice(1);if($("#view-"+id))openView(id);});
 const initial=location.hash.slice(1);
 if(initial&&$("#view-"+initial))openView(initial);
})();