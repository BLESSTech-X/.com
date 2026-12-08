/* AEmet Command Centre interaction layer: navigation, command search and responsive shell. */
(()=>{
 "use strict";
 const $=s=>document.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const views=[
  ["dashboard","Dashboard","Workspace","Overview of your website content and publishing."],
  ["decap","GitHub CMS · Decap","Publishing","Edit website content and commit changes to GitHub."],
  ["home","Homepage","Website","Update the first impression visitors see."],
  ["pages","Website pages","Website","Manage About and Contact page content."],
  ["services","Services & pricing","Website","Edit service descriptions, prices and visibility."],
  ["portfolio","Portfolio","Website","Manage project showcases and live links."],
  ["proof","Testimonials & team","Website","Maintain trust signals and team information."],
  ["faq","FAQs","Website","Manage common customer questions."],
  ["tools","Tools directory","Website","Manage published tools and categories."],
  ["settings","Site settings","Website","Update global brand and contact details."],
  ["visuals","Images & backgrounds","Website","Change section backgrounds and visual assets."],
  ["blog","Blog Studio","Content","Write, edit and publish articles."],
  ["media","Media library","Content","Upload and organise website assets."],
  ["publishing","Publishing","Content","Review and publish pending website changes."]
 ];
 const groups={};
 views.forEach(v=>(groups[v[2]]??=[]).push(v));
 let selected=0,filtered=[],paletteOpen=false;
 function navigate(id){const b=$('[data-view="'+id+'"]');if(b){b.click();closePalette();closeMobileNav();}}
 function addShellControls(){
  const top=$(".topbar"),crumb=$(".crumb"),side=$(".side");
  if(!top||!crumb||!side)return;
  const toggle=document.createElement("button");toggle.id="sidebarToggle";toggle.type="button";toggle.title="Toggle navigation";toggle.setAttribute("aria-label","Toggle navigation");toggle.textContent="☰";crumb.prepend(toggle);
  toggle.addEventListener("click",()=>{if(matchMedia("(max-width:720px)").matches){document.body.classList.toggle("aemet-mobile-nav-open");}else{document.body.classList.toggle("aemet-sidebar-collapsed");}});
  const overlay=document.createElement("div");overlay.id="mobileMenuOverlay";overlay.addEventListener("click",closeMobileNav);document.body.append(overlay);
  const actions=$(".top-actions");
  const command=document.createElement("button");command.id="commandOpen";command.type="button";command.className="btn";command.innerHTML='⌕ <span>Quick find</span><kbd>Ctrl K</kbd>';command.addEventListener("click",openPalette);
  actions?.prepend(command);
  $$("[data-view]").forEach(b=>{const id=b.dataset.view,v=views.find(x=>x[0]===id);if(v){b.title=v[1];b.setAttribute("aria-label",v[1]);}});
  createPalette();
 }
 function closeMobileNav(){document.body.classList.remove("aemet-mobile-nav-open");}
 function createPalette(){
  if($("#commandPalette"))return;
  const root=document.createElement("div");root.id="commandPalette";root.hidden=true;root.innerHTML='<section class="command-palette-card" role="dialog" aria-modal="true" aria-labelledby="commandPaletteTitle"><div class="command-palette-head"><div class="command-palette-kicker">AEMET SYSTEMS · COMMAND CENTRE</div><h2 id="commandPaletteTitle">Where would you like to go?</h2><input id="commandSearch" type="search" placeholder="Search pages, content and tools…" autocomplete="off"></div><div class="command-results" id="commandResults" role="listbox"></div><div class="command-palette-foot"><span>↑ ↓ move · Enter open · Esc close</span><span>CTRL / ⌘ + K</span></div></section>';
  root.addEventListener("click",e=>{if(e.target===root)closePalette();});
  root.querySelector("#commandSearch").addEventListener("input",renderResults);
  root.querySelector("#commandSearch").addEventListener("keydown",e=>{if(e.key==="ArrowDown"){e.preventDefault();selected=Math.min(selected+1,filtered.length-1);renderResults();}else if(e.key==="ArrowUp"){e.preventDefault();selected=Math.max(0,selected-1);renderResults();}else if(e.key==="Enter"&&filtered[selected]){navigate(filtered[selected][0]);}else if(e.key==="Escape")closePalette();});
  document.body.append(root);renderResults();
 }
 function renderResults(){
  const q=($("#commandSearch")?.value||"").trim().toLowerCase(),box=$("#commandResults");if(!box)return;
  filtered=views.filter(v=>v.join(" ").toLowerCase().includes(q));selected=Math.min(selected,Math.max(0,filtered.length-1));box.replaceChildren();
  if(!filtered.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="No matching destination. Try another search.";box.append(empty);return;}
  let last="";
  filtered.forEach((v,i)=>{if(v[2]!==last){const h=document.createElement("div");h.className="command-group";h.textContent=v[2];box.append(h);last=v[2];}
   const b=document.createElement("button");b.type="button";b.className="command-result";b.setAttribute("role","option");b.setAttribute("aria-selected",String(i===selected));b.innerHTML='<span><strong></strong><small></small></span><kbd>↵</kbd>';b.querySelector("strong").textContent=v[1];b.querySelector("small").textContent=v[3];b.addEventListener("click",()=>navigate(v[0]));box.append(b);
  });
 }
 function openPalette(){const root=$("#commandPalette");if(!root)return;root.hidden=false;paletteOpen=true;selected=0;document.body.classList.add("command-open");$("#commandSearch").value="";renderResults();setTimeout(()=>$("#commandSearch")?.focus(),20);}
 function closePalette(){const root=$("#commandPalette");if(root)root.hidden=true;paletteOpen=false;document.body.classList.remove("command-open");$("#commandOpen")?.focus({preventScroll:true});}
 document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();paletteOpen?closePalette():openPalette();}if(e.key==="Escape"){if(paletteOpen)closePalette();closeMobileNav();}});
 addShellControls();
 const mobile=matchMedia("(max-width:720px)");const syncLayout=()=>{if(mobile.matches)document.body.classList.remove("aemet-sidebar-collapsed");};mobile.addEventListener?.("change",syncLayout);syncLayout();
})();