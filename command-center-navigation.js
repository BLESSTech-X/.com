/* Independent Command Centre navigation fallback. Keeps section navigation resilient without injecting layout elements into page content. */
(()=>{
 "use strict";
 const $=(s,r=document)=>r.querySelector(s);
 const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const labels={clients:"Client requests",dashboard:"Dashboard","cms-settings":"CMS settings",home:"Homepage",announcement:"Announcement bar",stats:"Website statistics",about:"About page",contact:"Contact page",services:"Services & pricing",portfolio:"Portfolio",articles:"Articles & insights",testimonials:"Testimonials",team:"Team",process:"How we work",faq:"FAQs",settings:"Brand settings",visuals:"Images & backgrounds",media:"Media library",publishing:"Publishing",reviews:"Customer reviews"};
 function ensureTopbarBack(id){
  const top=$(".topbar"),crumb=$("#crumb");
  if(!top||!crumb)return;
  let button=$("#workspaceBackButton");
  if(!button){
   button=document.createElement("button");
   button.id="workspaceBackButton";
   button.type="button";
   button.className="btn";
   button.textContent="← Back";
   top.insertBefore(button,crumb);
   button.addEventListener("click",()=>openView("dashboard"));
  }
  button.hidden=id==="dashboard";
 }
 function openView(id){
  const panel=$("#view-"+id);
  if(!panel)return false;
  try{localStorage.setItem("aemet-command-centre-view",id);}catch(e){}
  if(id!=="clients"){try{localStorage.removeItem("aemet-customer-room-state");}catch(e){}}
  try{if(typeof window.__aemetShowView==="function")window.__aemetShowView(id);}catch(error){console.warn("Command Centre view renderer fallback:",error);}
  $$(".view").forEach(node=>node.classList.toggle("active",node===panel));
  $$("[data-view]").forEach(node=>node.classList.toggle("active",node.dataset.view===id));
  const crumb=$("#crumb");if(crumb)crumb.textContent=labels[id]||id;
  ensureTopbarBack(id);
  if(location.hash!=="#"+id)history.replaceState(null,"","#"+id);
  window.scrollTo({top:0,behavior:"auto"});
  document.body.classList.remove("aemet-mobile-nav-open");
  return true;
 }
 document.addEventListener("click",event=>{
  /* The main Command Centre app already owns navigation clicks. Never intercept
     clicks in the capture phase: doing so prevents the clicked control and its
     own handler from receiving the event, which can make the interface appear frozen. */
  if(typeof window.__aemetShowView==="function")return;
  const target=event.target instanceof Element?event.target.closest("[data-view],[data-jump]"):null;
  if(!target)return;
  const id=target.dataset.view||target.dataset.jump;
  if(!id||!$("#view-"+id))return;
  event.preventDefault();
  openView(id);
 });
 window.addEventListener("hashchange",()=>{const id=location.hash.slice(1);if($("#view-"+id))openView(id);});
 let initial=location.hash.slice(1);
 if(!initial){try{initial=localStorage.getItem("aemet-command-centre-view")||"";}catch(e){}}
 if(initial&&$("#view-"+initial))openView(initial);else openView("dashboard");
})();