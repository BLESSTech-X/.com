/* Independent Command Centre navigation fallback. Runs in capture phase so it remains usable even if another UI listener fails. */
(()=>{
 "use strict";
 const $=(s,r=document)=>r.querySelector(s);
 const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const labels={clients:"Client requests",dashboard:"Dashboard","cms-settings":"CMS settings",home:"Homepage",announcement:"Announcement bar",stats:"Website statistics",about:"About page",contact:"Contact page",services:"Services & pricing",portfolio:"Portfolio",testimonials:"Testimonials",team:"Team",process:"How we work",faq:"FAQs",settings:"Brand settings",visuals:"Images & backgrounds",media:"Media library",publishing:"Publishing"};
 function ensureBackButtons(id){const panel=$("#view-"+id),top=$(".topbar"),crumbWrap=$(".crumb");if(!panel)return;let topBack=$("#workspaceBackButton");if(top&&crumbWrap&&!topBack){topBack=document.createElement("button");topBack.id="workspaceBackButton";topBack.type="button";topBack.className="btn";topBack.textContent="← Back";top.insertBefore(topBack,crumbWrap);topBack.addEventListener("click",()=>openView("dashboard"));}if(topBack)topBack.hidden=id==="dashboard";panel.querySelectorAll(":scope > .aemet-section-back").forEach(button=>button.remove());}
  const panel=$("#view-"+id),top=$(".topbar"),crumbWrap=$(".crumb");
  if(!panel)return;
  let topBack=$("#workspaceBackButton");
  if(top&&crumbWrap&&!topBack){
   topBack=document.createElement("button");topBack.id="workspaceBackButton";topBack.type="button";topBack.className="btn";topBack.textContent="← Back";
   top.insertBefore(topBack,crumbWrap);
   topBack.addEventListener("click",()=>openView("dashboard"));
  }
  if(topBack)topBack.hidden=id==="dashboard";
  if(id!=="dashboard"){
   const head=panel.querySelector(".pagehead");
   /* Keep navigation outside the heading: the heading's CSS expects its title
      wrapper to remain the first child. Injecting the button inside it broke
      that layout and introduced an unwanted flex gap/margin on every section. */
   if(head&&!panel.querySelector(".aemet-section-back")){
    const b=document.createElement("button");b.type="button";b.className="btn aemet-section-back";b.textContent="← Back to dashboard";b.style.cssText="margin:0 0 6px;display:inline-flex;";
    b.addEventListener("click",()=>openView("dashboard"));panel.insertBefore(b,head);
   }
  }
 }
 function openView(id){
  const panel=$("#view-"+id);
  if(!panel)return false;
  try{localStorage.setItem("aemet-command-centre-view",id);}catch(e){}if(id!=="clients"){try{localStorage.removeItem("aemet-customer-room-state");}catch(e){}}
  try{if(typeof window.__aemetShowView==="function")window.__aemetShowView(id);}catch(error){console.warn("Command Centre view renderer fallback:",error);}
  $$(".view").forEach(node=>node.classList.toggle("active",node===panel));
  $$("[data-view]").forEach(node=>node.classList.toggle("active",node.dataset.view===id));
  const crumb=$("#crumb");if(crumb)crumb.textContent=labels[id]||id;
  ensureBackButtons(id);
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
 let initial=location.hash.slice(1);if(!initial){try{initial=localStorage.getItem("aemet-command-centre-view")||"";}catch(e){}}
 if(initial&&$("#view-"+initial))openView(initial);else openView("dashboard");
})();