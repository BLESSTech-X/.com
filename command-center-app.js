(()=>{
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const clone=v=>JSON.parse(JSON.stringify(v));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const api=async(path,options={})=>{const headers=options.body instanceof FormData?{}:{"content-type":"application/json"};const r=await fetch("/api/"+path,{cache:"no-store",...options,headers:{...headers,...options.headers}});const d=await r.json().catch(()=>({}));if(!r.ok){if(r.status===401){location.href="/command-centre-login.html";}throw Error(d.error||"Request failed ("+r.status+")");}return d;};
const toast=message=>{const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),3200);};
const groups={
home:{title:"Homepage Settings",keys:["site","homepage","visuals"]},
announcement:{title:"Announcement bar",keys:["announcement"]},
stats:{title:"Website statistics",keys:["stats"]},
about:{title:"About page",keys:["about_page"]},
contact:{title:"Contact page",keys:["contact_page"]},
services:{title:"Services & pricing",keys:["services"]},
portfolio:{title:"Portfolio",keys:["portfolio"]},
testimonials:{title:"Testimonials",keys:["testimonials"]},
team:{title:"Team",keys:["team"]},
process:{title:"How we work",keys:["process_steps"]},
faq:{title:"FAQs",keys:["faqs"]},
settings:{title:"Brand settings",keys:["site"]},
visuals:{title:"Images & backgrounds",keys:["visuals"]},
"app-experience":{title:"App experience",keys:["app_experience"]}
};
const labels={homepage:"Homepage sections",announcement:"Announcement bar",stats:"Website statistics",about_page:"About page",contact_page:"Contact page",services:"Services catalogue",portfolio:"Portfolio projects",testimonials:"Client testimonials",team:"Team profiles",process_steps:"How we work",faqs:"Frequently asked questions",site:"Global site information",visuals:"Homepage section images and backgrounds",app_experience:"Splash screen, loading animation and skeleton settings"};
const descriptions={homepage:"Control the homepage identity, hero, every section introduction, buttons, links and section imagery. Services and portfolio entries remain in their own managers.",announcement:"A short optional banner shown across the website.",stats:"Only publish accurate figures that you can support.",about_page:"Your company story and about-page sections.",contact_page:"Contact-page introduction and form wording.",services:"Each service can be published or hidden. Update prices and descriptions here.",portfolio:"Add project visuals, descriptions and working links.",testimonials:"Use genuine customer feedback and approved names/photos.",team:"Team member names, roles, photos, skills and biographies.",process_steps:"Explain the steps customers can expect when working with AEmet.",faqs:"Clear answers to questions customers commonly ask.",site:"These details are reused in the website header, footer, contact areas and metadata.",app_experience:"Control the branded opening screen, loading indicator and skeleton placeholders. Changes are applied to the live website when published."};
const SERVICE_CATEGORIES=[
 {value:"ecommerce",label:"E-commerce"},
 {value:"websites",label:"Websites"},
 {value:"branding",label:"Branding"},
 {value:"graphics",label:"Graphic Design"},
 {value:"business",label:"Business Setup"},
 {value:"marketing",label:"Marketing"}
];
const slugifyService=value=>String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80);
const templates={
services:{badge:"New service",price:"Contact for pricing",sort_order:99,featured:false,published:false,best_for:"",gallery:[],delivery_time:"To be confirmed",title:"",long_description:"",id:"",image:"",description:"",features:[],demo_links:[],category:"",share_caption:"",seo_description:""},
portfolio:{detail:"",title:"New project",tags:[],id:"new-project",image:"",after:null,live_url:"",description:"",category:"website",verified_results:false,before:null},
testimonials:{name:"",role:"",avatar:"",rating:5,text:""},
team:{name:"",role:"",avatar:"",skills:[],bio:"",quote:""},
process_steps:{number:"",title:"",desc:"",outcome:"",image:""},
faqs:{q:"",a:""},
stats:{value:"",label:""},
sections:{heading:"",body:""}
};
let base=null,draft=null,sha=null,dirty=false,mediaItems=[];
function setDirty(){dirty=true;$("#saveState").innerHTML="<i style='background:#d69b42'></i>Unsaved changes";$("#pendingCount").textContent="Changes waiting to publish";$("#publishTop").textContent="Publish changes"; }
function clearDirty(){dirty=false;$("#saveState").innerHTML="<i></i>All changes saved";$("#pendingCount").textContent="No pending changes";$("#publishTop").textContent="Publish changes";}
function setAt(path,value){let ref=draft;for(let i=0;i<path.length-1;i++)ref=ref[path[i]];ref[path[path.length-1]]=value;setDirty();}
function getAt(path){let ref=draft;for(const k of path)ref=ref[k];return ref;}
function pretty(key){return String(key).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());}
function inputType(key,value){if(typeof value==="number")return "number";if(/date/.test(key))return "date";return "text";}
async function getMediaItems(force=false){if(mediaItems.length&&!force)return mediaItems;const r=await api("media");mediaItems=r.items||[];return mediaItems;}
function attachMediaPicker(wrap,input,path,previewImage){
 const actions=document.createElement("div");actions.className="image-manager";
 const upload=document.createElement("button");upload.type="button";upload.className="image-manager-upload";upload.innerHTML='<span class="image-manager-icon">↑</span><span><b>Upload an image</b><small>JPG, PNG, WebP or GIF · up to 10 MB</small></span>';
 const choose=document.createElement("button");choose.type="button";choose.className="image-manager-library";choose.innerHTML='<span>▦</span> Browse media library';
 const clear=document.createElement("button");clear.type="button";clear.className="image-manager-clear";clear.textContent="Remove image";
 const panel=document.createElement("div");panel.className="image-picker-panel";panel.hidden=true;
 const status=document.createElement("div");status.className="image-manager-status";status.setAttribute("role","status");status.hidden=true;
 const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp,image/gif";picker.hidden=true;
 const applyImage=url=>{input.value=url||"";input.dispatchEvent(new Event("input",{bubbles:true}));if(previewImage){previewImage.src=url||"";previewImage.hidden=!url;}};
 const showStatus=(message,kind="info")=>{status.textContent=message;status.dataset.kind=kind;status.hidden=false;};
 const uploadFile=async file=>{
  if(!file)return;
  if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)){showStatus("That file type is not supported. Choose JPG, PNG, WebP or GIF.","error");return;}
  if(file.size>10*1024*1024){showStatus("This image is larger than 10 MB. Choose a smaller file.","error");return;}
  upload.disabled=true;choose.disabled=true;upload.classList.add("is-uploading");upload.querySelector("b").textContent="Uploading image…";showStatus("Uploading "+file.name+"…");
  try{
   const fd=new FormData();fd.append("file",file);
   const result=await api("media",{method:"POST",body:fd});
   const item=result.item;
   if(!item?.id)throw Error("The server did not return the uploaded image. Please try again.");
   if(!item.url)throw Error("The Decap media upload did not return a public image path.");const url=new URL(item.url,location.origin).href;
   mediaItems=[];applyImage(url);panel.hidden=true;showStatus("Image uploaded and selected. Save the item, then publish your changes.","success");toast("Image uploaded and selected.");
  }catch(e){showStatus("Upload failed: "+e.message,"error");toast("Image upload failed.");}
  finally{upload.disabled=false;choose.disabled=false;upload.classList.remove("is-uploading");upload.querySelector("b").textContent="Upload an image";}
 };
 upload.onclick=()=>picker.click();
 picker.onchange=()=>{const file=picker.files?.[0];uploadFile(file);picker.value="";};
 choose.onclick=async()=>{
  panel.hidden=!panel.hidden;if(panel.hidden)return;
  panel.innerHTML='<div class="image-manager-loading">Loading your media library…</div>';choose.disabled=true;
  try{
   const items=await getMediaItems(true);
   panel.innerHTML=items.length?'<div class="image-manager-library-head"><b>Your media</b><span>'+items.length+' images</span></div><div class="image-picker-grid">'+items.map(x=>'<button type="button" class="image-picker-option" data-media-id="'+esc(x.id)+'" title="'+esc(x.filename)+'"><img loading="lazy" src="'+esc(x.url)+'" alt=""><small>'+esc(x.filename)+'</small></button>').join("")+'</div>':'<div class="image-manager-empty"><span>▧</span><b>No images yet</b><small>Upload an image to start building your library.</small></div>';
   $("[data-media-id]",panel)?.closest(".image-picker-panel");
   $$("[data-media-id]",panel).forEach(b=>b.onclick=()=>{applyImage(location.origin+items.find(x=>x.id===b.dataset.mediaId).url);panel.hidden=true;showStatus("Image selected. Save the item, then publish your changes.","success");});
  }catch(e){panel.innerHTML='<div class="image-manager-error">Could not load media library: '+esc(e.message)+'</div>';}
  finally{choose.disabled=false;}
 };
 clear.onclick=()=>{applyImage("");panel.hidden=true;showStatus("Image removed from this item. Save to keep the change.","info");};
 actions.append(upload,choose,clear,picker,status,panel);wrap.append(actions);
}
function fieldControl(key,value,path,full=false){
 const wrap=document.createElement("div");wrap.className="field"+(full?" full":"");const label=document.createElement("label");label.textContent=pretty(key);wrap.append(label);
 if(path[0]==="services"&&path.length===3&&key==="price"){
  const item=getAt(path.slice(0,2)),raw=String(value||"");
  const amountMatch=raw.match(/[0-9]+(?:[,.][0-9]+)*/),amount=document.createElement("input");
  amount.type="number";amount.min="0";amount.step=".01";amount.placeholder="e.g. 500";amount.value=amountMatch?amountMatch[0].replace(/,/g,""):"";
  const period=document.createElement("select"),periods=[["once","One-time / fixed price"],["hour","Per hour"],["day","Per day"],["week","Per week"],["month","Per month"],["year","Per year"]];
  period.innerHTML=periods.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join("");
  const detected=raw.match(/per\s+(hour|day|week|month|year)/i);period.value=detected?detected[1].toLowerCase():"once";
  const hint=document.createElement("small");hint.textContent="Set the amount and choose how often it is charged. Leave the amount empty for Contact for pricing.";
  const update=()=>{const n=Number(amount.value),unit=period.value;item.price=amount.value!==""&&Number.isFinite(n)&&n>=0?"ZMW "+n.toLocaleString("en-US",{maximumFractionDigits:2})+(unit==="once"?"":" / "+unit):"Contact for pricing";setDirty();};
  amount.addEventListener("input",update);period.addEventListener("change",update);
  const grid=document.createElement("div");grid.className="field-grid";const amountWrap=document.createElement("div");amountWrap.className="field";const amountLabel=document.createElement("label");amountLabel.textContent="Amount (ZMW)";amountWrap.append(amountLabel,amount);const periodWrap=document.createElement("div");periodWrap.className="field";const periodLabel=document.createElement("label");periodLabel.textContent="Charging period";periodWrap.append(periodLabel,period);grid.append(amountWrap,periodWrap);wrap.append(grid,hint);return wrap;
 }
 if(path[0]==="app_experience"&&["splash_background","splash_text_color","loader_color"].includes(key)){
  const select=document.createElement("select");
  const palettes=[
   ["#07152d","Midnight navy"],["#0b1f3a","Deep navy"],["#123b68","Royal blue"],["#3b82f6","Electric blue"],["#60a5fa","Light blue"],["#ffffff","White"],["#f1f5f9","Soft silver"],["#cbd5e1","Silver"],["#111827","Charcoal"],["#000000","Black"]
  ];
  select.innerHTML=palettes.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join("")+'<option value="__custom">Custom colour…</option>';
  const current=String(value||"").toLowerCase(),known=palettes.some(([v])=>v===current);
  select.value=known?current:"__custom";
  const custom=document.createElement("input");custom.type="color";custom.value=/^#[0-9a-f]{6}$/i.test(current)?current:"#07152d";custom.hidden=known;
  select.addEventListener("change",()=>{if(select.value==="__custom"){custom.hidden=false;setAt(path,custom.value);}else{custom.hidden=true;setAt(path,select.value);}});
  custom.addEventListener("input",()=>setAt(path,custom.value));
  wrap.append(select,custom);return wrap;
 }
 if(path[0]==="app_experience"&&["loader_style","skeleton_style"].includes(key)){
  const select=document.createElement("select");
  const choices=key==="loader_style"?[["dots","Moving dots"],["spinner","Spinner"],["bar","Progress bar"]]:[["shimmer","Shimmer"],["pulse","Soft pulse"],["static","Static placeholders"]];
  select.innerHTML=choices.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join("");
  select.value=String(value||choices[0][0]);
  select.addEventListener("change",()=>setAt(path,select.value));
  wrap.append(select);return wrap;
 }
 if(path[0]==="services"&&path.length===3&&key==="category"){
  const select=document.createElement("select");select.innerHTML='<option value="">Choose a service category</option>'+SERVICE_CATEGORIES.map(item=>'<option value="'+item.value+'">'+item.label+'</option>').join("");select.value=String(value||"");
  select.addEventListener("change",()=>{setAt(path,select.value);const item=getAt(path.slice(0,2));if(!item.badge||item.badge==="New service")setAt(path.slice(0,2).concat("badge"),SERVICE_CATEGORIES.find(x=>x.value===select.value)?.label||"New service");});
  wrap.append(select);const hint=document.createElement("small");hint.textContent="Used by service filters, category labels and related-service navigation.";wrap.append(hint);return wrap;
 }
 if(typeof value==="boolean"){const row=document.createElement("div");row.className="checkfield";const input=document.createElement("input");input.type="checkbox";input.checked=value;input.addEventListener("change",()=>setAt(path,input.checked));const text=document.createElement("label");text.textContent=value?"Enabled":"Disabled";input.addEventListener("change",()=>text.textContent=input.checked?"Enabled":"Disabled");row.append(input,text);wrap.append(row);return wrap;}
 let control;const multiline=typeof value==="string"&&(value.length>105||/description|body|intro|summary|excerpt|quote|bio|detail|message|text|success|office_hours|tagline|subtitle|heading|address|features/.test(key));
 if(multiline){control=document.createElement("textarea");control.value=value??"";control.rows=Math.max(3,Math.min(7,Math.ceil(String(value).length/85)));}else{control=document.createElement("input");control.type=inputType(key,value);control.value=value??"";}
 let previewImage=null;control.addEventListener("input",()=>{let v=control.value;if(typeof value==="number")v=v===""?0:Number(v);setAt(path,v);if(previewImage){const src=safeImage(control.value);previewImage.src=src;previewImage.hidden=!src;}});
 wrap.append(control);
 if(path[0]==="services"&&path.length===3&&key==="id"){
  control.dataset.serviceIdField="true";control.addEventListener("input",()=>{const item=getAt(path.slice(0,2));item._auto_id=false;});
 }
 if(path[0]==="services"&&path.length===3&&key==="title"){
  control.addEventListener("input",()=>{const item=getAt(path.slice(0,2)),next=slugifyService(control.value);if(!item.id||item._auto_id===true){item.id=next;item._auto_id=true;const idField=$("#itemModalContent [data-service-id-field]");if(idField)idField.value=next;setDirty();}});
 }
 if(/image|avatar|logo|og_image|gallery|background|banner|cover|thumbnail|photo|^(after|before)$/.test(key)){
  const src=safeImage(value),preview=document.createElement("div");preview.className="field-image-preview";previewImage=document.createElement("img");previewImage.alt="Image preview";previewImage.src=src;previewImage.hidden=!src;previewImage.onerror=()=>{previewImage.hidden=true;};preview.append(previewImage);const hint=document.createElement("small");hint.textContent=src?"Image preview":"No image selected";preview.append(hint);wrap.append(preview);attachMediaPicker(wrap,control,path,previewImage);
 }
 return wrap;
}
function newValue(key){return clone(templates[key]||{});}
function newArrayItem(key,arr,path){if(path.length===1&&templates[key])return clone(templates[key]);if(templates[key]&&key==="sections")return clone(templates.sections);if(arr.length&&typeof arr[0]==="string")return "";if(arr.length&&arr[0]&&typeof arr[0]==="object")return {};return "";}
function renderGroupedFields(obj,path,container,groups){
 const used=new Set();
 groups.forEach(group=>{
  const keys=group.keys.filter(key=>Object.prototype.hasOwnProperty.call(obj||{},key));if(!keys.length)return;
  keys.forEach(key=>used.add(key));
  const card=document.createElement("section");card.className="homepage-field-group";
  const heading=document.createElement("div");heading.className="homepage-field-group-head";
  const title=document.createElement("b");title.textContent=group.title;heading.append(title);
  if(group.hint){const hint=document.createElement("small");hint.textContent=group.hint;heading.append(hint);}
  const grid=document.createElement("div");grid.className="field-grid";
  keys.forEach(key=>{const value=obj[key],p=path.concat(key);if(Array.isArray(value)){const n=renderArray(key,value,p);n.classList.add("full");grid.append(n);}else if(value&&typeof value==="object"){const box=document.createElement("div");box.className="field full nested";const h=document.createElement("b");h.textContent=pretty(key);box.append(h);renderObjectFields(value,p,box);grid.append(box);}else grid.append(fieldControl(key,value,p,/description|body|text|long_description|bio|quote|detail/.test(key)));});
  card.append(heading,grid);container.append(card);
 });
 const remaining=Object.keys(obj||{}).filter(key=>!used.has(key));if(remaining.length){const extra={};remaining.forEach(key=>extra[key]=obj[key]);renderObjectFields(extra,path,container);}
}
function renderObjectFields(obj,path,container){
 const grid=document.createElement("div");grid.className="field-grid";
 Object.entries(obj||{}).forEach(([key,value])=>{
  if(key==="source_project_id")return;
  const p=path.concat(key);
  if(Array.isArray(value)){const n=renderArray(key,value,p);n.classList.add("full");grid.append(n);}
  else if(value&&typeof value==="object"){const box=document.createElement("div");box.className="field full nested";const h=document.createElement("b");h.style.cssText="font:700 10px Manrope;display:block;margin-bottom:9px";h.textContent=pretty(key);box.append(h);renderObjectFields(value,p,box);grid.append(box);}
  else grid.append(fieldControl(key,value,p,/description|body|text|long_description|bio|quote|detail/.test(key)));
 });
 container.append(grid);
}
function safeImage(value){const v=String(value||"").trim();return /^https?:\/\/[^"'<> ]+$/i.test(v)?v:"";}
function imageFor(item){if(!item||typeof item!=="object")return "";return [item.image,item.avatar,item.logo,item.after,item.og_image,Array.isArray(item.gallery)?item.gallery[0]:""].map(safeImage).find(Boolean)||"";}
function itemTitle(item,index){return item&&typeof item==="object"?String(item.title||item.name||item.q||item.heading||item.label||item.id||("Item "+(index+1))):String(item||("Item "+(index+1)));}
function itemSummary(item){return item&&typeof item==="object"?String(item.description||item.desc||item.excerpt||item.role||item.price||item.text||item.detail||"").slice(0,105):"";}
function ensureItemModal(){
 let modal=$("#itemEditorModal");if(modal)return modal;
 modal=document.createElement("div");modal.id="itemEditorModal";modal.className="item-modal";modal.hidden=true;
 modal.innerHTML='<div class="item-modal-backdrop"></div><section class="item-modal-card" role="dialog" aria-modal="true" aria-labelledby="itemModalTitle"><header class="item-modal-head"><div><span class="item-modal-kicker">AEMET CONTENT EDITOR</span><h2 id="itemModalTitle">Edit content</h2></div><button class="item-modal-close" type="button" aria-label="Close">×</button></header><div class="item-modal-content" id="itemModalContent"></div><footer class="item-modal-foot"><button class="btn" type="button" id="itemModalCancel">Cancel</button><button class="btn primary" type="button" id="itemModalSave">Save item</button></footer></section>';
 document.body.append(modal);return modal;
}
function openItemEditor(path,index,isNew){
 const modal=ensureItemModal(),arr=getAt(path),original=clone(arr[index]);$("#itemModalTitle").textContent=(isNew?"Create ":"Edit ")+itemTitle(original,index);
 const content=$("#itemModalContent");content.replaceChildren();
 if(original&&typeof original==="object"&&!Array.isArray(original))renderObjectFields(original,path.concat(index),content);
 else{const field=document.createElement("div");field.className="field";const label=document.createElement("label");label.textContent="Content";const input=document.createElement("textarea");input.rows=3;input.value=String(original??"");input.addEventListener("input",()=>setAt(path.concat(index),input.value));field.append(label,input);content.append(field);}
 const close=save=>{if(!save){if(isNew)arr.splice(index,1);else arr[index]=original;if(JSON.stringify(draft)===JSON.stringify(base))clearDirty();else setDirty();}modal.hidden=true;document.body.classList.remove("item-modal-open");renderActiveEditor();updateDashboard();};
 $("#itemModalSave").onclick=()=>close(true);$("#itemModalCancel").onclick=()=>close(false);$(".item-modal-close",modal).onclick=()=>close(false);$(".item-modal-backdrop",modal).onclick=()=>close(false);
 modal.hidden=false;document.body.classList.add("item-modal-open");
}
function renderNestedArray(key,items,path){
 const box=document.createElement("div");box.className="nested-array";const head=document.createElement("div");head.className="nested-array-head";const label=document.createElement("b");label.textContent=pretty(key)+" · "+items.length;const add=document.createElement("button");add.className="btn small";add.type="button";add.textContent="+ Add";add.onclick=()=>{const arr=getAt(path);arr.push(newArrayItem(key,arr,path));setDirty();box.replaceWith(renderNestedArray(key,arr,path));};head.append(label,add);box.append(head);
 items.forEach((item,index)=>{const row=document.createElement("div");row.className="nested-array-row";if(item&&typeof item==="object"&&!Array.isArray(item))renderObjectFields(item,path.concat(index),row);else{if(/image|gallery|photos|background|banner/i.test(key)){row.append(fieldControl(key,item,path.concat(index)));}else{const input=document.createElement("input");input.value=String(item??"");input.addEventListener("input",()=>setAt(path.concat(index),input.value));row.append(input);}}const remove=document.createElement("button");remove.type="button";remove.className="nested-remove";remove.textContent="×";remove.onclick=()=>{const arr=getAt(path);arr.splice(index,1);setDirty();box.replaceWith(renderNestedArray(key,arr,path));};row.append(remove);box.append(row);});return box;
}
function renderArray(key,items,path){
 if(path.length>1)return renderNestedArray(key,items,path);
 const box=document.createElement("section");box.className="content-library";const head=document.createElement("div");head.className="library-head";const heading=document.createElement("div");const title=document.createElement("h2");title.textContent=labels[key]||pretty(key);const count=document.createElement("span");count.className="library-count";count.textContent=items.length;heading.append(title,count);
 const add=document.createElement("button");add.className="btn primary";add.type="button";add.textContent="+ Add new";add.onclick=()=>{const arr=getAt(path);arr.push(newArrayItem(key,arr,path));setDirty();openItemEditor(path,arr.length-1,true);};head.append(heading,add);box.append(head);
 if(items.length&&typeof items[0]!=="object"){const list=document.createElement("div");list.className="simple-list";items.forEach((item,index)=>{const row=document.createElement("div");row.className="simple-list-row";const input=document.createElement("input");input.value=String(item??"");input.addEventListener("input",()=>setAt(path.concat(index),input.value));const remove=document.createElement("button");remove.className="nested-remove";remove.type="button";remove.textContent="×";remove.onclick=()=>{getAt(path).splice(index,1);setDirty();renderActiveEditor();};row.append(input,remove);list.append(row);});box.append(list);return box;}
 const grid=document.createElement("div");grid.className="visual-content-grid";
 items.forEach((item,index)=>{const card=document.createElement("details");card.className="visual-content-card visual-content-disclosure";const media=document.createElement("div");media.className="visual-card-media";const src=imageFor(item);
  if(src){const img=document.createElement("img");img.loading="lazy";img.src=src;img.alt=itemTitle(item,index);img.onerror=()=>{media.classList.add("no-image");media.textContent="🖼️";};media.append(img);}else{media.classList.add("no-image");media.textContent=(item?.icon||item?.badge||"✦").toString().slice(0,5);}
  const body=document.createElement("div");body.className="visual-card-body";const meta=document.createElement("div");meta.className="visual-card-meta";const number=document.createElement("span");number.textContent=String(index+1).padStart(2,"0");meta.append(number);
  if(item&&typeof item==="object"&&item.published===false){const status=document.createElement("span");status.className="content-status draft";status.textContent="Hidden";meta.append(status);}else if(item&&typeof item==="object"&&item.published===true){const status=document.createElement("span");status.className="content-status live";status.textContent="Live";meta.append(status);}
  const h=document.createElement("h3");h.textContent=itemTitle(item,index);const desc=document.createElement("p");desc.textContent=itemSummary(item)||"Select to edit";const summary=document.createElement("summary");summary.className="visual-card-summary";const thumb=media.cloneNode(true);thumb.className="visual-card-summary-media";const teaser=document.createElement("div");teaser.className="visual-card-summary-copy";teaser.append(meta.cloneNode(true),h.cloneNode(true),desc.cloneNode(true));summary.append(thumb,teaser);const foot=document.createElement("div");foot.className="visual-card-foot";const edit=document.createElement("button");edit.className="btn small";edit.type="button";edit.textContent="Edit ✎";edit.onclick=()=>openItemEditor(path,index,false);
  const actions=document.createElement("div");actions.className="visual-card-order";const up=document.createElement("button");up.type="button";up.textContent="↑";up.title="Move up";up.disabled=index===0;up.onclick=()=>moveArray(path,index,-1);const down=document.createElement("button");down.type="button";down.textContent="↓";down.title="Move down";down.disabled=index===items.length-1;down.onclick=()=>moveArray(path,index,1);const del=document.createElement("button");del.type="button";del.textContent="×";del.title="Delete";del.onclick=()=>{if(confirm("Delete this item?")){getAt(path).splice(index,1);setDirty();renderActiveEditor();updateDashboard();}};actions.append(up,down,del);foot.append(edit,actions);body.append(meta,h,desc,foot);card.append(summary,media,body);grid.append(card);
 });
 if(!items.length){const empty=document.createElement("div");empty.className="library-empty";empty.innerHTML="<span>✨</span><b>Nothing here yet</b><small>Add your first item.</small>";grid.append(empty);}box.append(grid);return box;
}
function moveArray(path,index,delta){const arr=getAt(path),target=index+delta;if(target<0||target>=arr.length)return;const item=arr.splice(index,1)[0];arr.splice(target,0,item);setDirty();renderActiveEditor();}
let currentView="dashboard";
let reviewRecords=[];
window.__aemetPreparePortfolioFromClientProject=function(project){
 if(!draft||!Array.isArray(draft.portfolio))throw Error("The website portfolio data is not loaded yet.");
 const category=String(project.serviceKey||"").startsWith("graphic-design")?"graphics":String(project.serviceKey||"").startsWith("branding")?"branding":String(project.serviceKey||"").startsWith("seo")||String(project.serviceKey||"").startsWith("social-media")?"marketing":String(project.serviceKey||"").startsWith("software")||String(project.serviceKey||"").startsWith("business-systems")?"software":"websites";
 const id="client-project-"+project.id;
 let index=draft.portfolio.findIndex(item=>item&&(item.id===id||item.source_project_id===project.id));
 const isNew=index<0;
 const item={...(index>=0?draft.portfolio[index]:clone(templates.portfolio)),id,title:project.title||"Completed project",source_project_id:project.id,image:project.previewImage||"",description:project.description||"",detail:project.description||"",category,live_url:project.projectUrl||"",tags:[category.replace(/[-_]/g," ")],verified_results:false};
 if(index<0){draft.portfolio.push(item);index=draft.portfolio.length-1;}else draft.portfolio[index]={...draft.portfolio[index],...item};
 setDirty();showView("portfolio");openItemEditor(["portfolio"],index,isNew);
};
function renderActiveEditor(){
 const group=groups[currentView];if(!group||!draft)return;const root=$("#editor-"+currentView);root.classList.remove("loading");root.innerHTML="";
 const toolbar=document.createElement("div");toolbar.className="workspace-toolbar";const hint=document.createElement("div");hint.className="workspace-hint";hint.innerHTML="<span>✦</span> Changes publish to GitHub";const refresh=document.createElement("button");refresh.className="btn";refresh.type="button";refresh.textContent="↻ Refresh";refresh.onclick=async()=>{if(dirty&&!confirm("Discard unpublished changes and reload?"))return;await loadContent();renderActiveEditor();};toolbar.append(hint,refresh);root.append(toolbar);
 group.keys.forEach(key=>{const value=draft[key];if(value===undefined)return;const section=document.createElement("section");section.className="editor-section workspace-section";
 if(Array.isArray(value))section.append(renderArray(key,value,[key]));
 else if(value&&typeof value==="object"){
  const head=document.createElement("div");head.className="library-head object-head";const h=document.createElement("h2");h.textContent=key==="site"&&currentView==="home"?"Brand identity":labels[key]||pretty(key);head.append(h);section.append(head);
  const fields=document.createElement("div");fields.className="object-fields";
  if(currentView==="home"&&key==="site"){const identity={name:value.name,logo:value.logo,tagline:value.tagline};renderGroupedFields(identity,[key],fields,[{title:"Homepage brand",hint:"These shared details are used by the header and footer.",keys:["name","logo","tagline"]}]);}
  else if(currentView==="home"&&key==="homepage"){renderGroupedFields(value,[key],fields,[
   {title:"Hero section",hint:"The first message visitors see, including rotating text and both calls to action.",keys:["hero_badge","hero_title","hero_rotator","hero_subtitle","hero_description","hero_primary_cta","hero_primary_cta_link","hero_secondary_cta","hero_secondary_cta_link"]},
   {title:"Services introduction",keys:["services_title","services_subtitle"]},{title:"Portfolio introduction",keys:["portfolio_title","portfolio_subtitle","portfolio_cta_text","portfolio_cta_link"]},
   {title:"Growth calculator section",keys:["calculator_eyebrow","calculator_title","calculator_subtitle","calculator_cta_text","calculator_cta_link"]},
   {title:"How we work section",keys:["process_eyebrow","process_title","process_subtitle","process_cta_text","process_cta_link"]},{title:"Client feedback section",keys:["trust_eyebrow","trust_title","trust_subtitle","trust_cta_text","trust_cta_link","testimonials_eyebrow","testimonials_title","testimonials_subtitle"]},
   {title:"FAQs section",keys:["faq_eyebrow","faq_title","faq_subtitle","faq_cta_text","faq_cta_link"]},{title:"About / founder section",keys:["about_eyebrow","about_title","about_description","founder_name","founder_role","about_cta_text","about_cta_link"]},
   {title:"Contact section",keys:["contact_eyebrow","contact_title","contact_description","contact_primary_cta","contact_primary_link","contact_secondary_cta","contact_secondary_link"]}
  ]);}
  else if(currentView==="home"&&key==="visuals"){renderGroupedFields(value,[key],fields,[
   {title:"Section background images",hint:"Optional backgrounds applied behind the whole section.",keys:["hero_background","services_background","portfolio_background","calculator_background","process_background","testimonials_background","faq_background","about_background","contact_background","footer_background"]},
   {title:"Images inside homepage sections",hint:"Change the photos and illustrations displayed within each section.",keys:["calculator_image","process_image","trust_image","faq_image","about_image","contact_image"]},
   {title:"Promotional banner backgrounds",keys:["ecommerce_promo_background","branding_promo_background","announcement_background"]}
  ]);}
  else renderObjectFields(value,[key],fields);
  section.append(fields);
 }
 root.append(section);
 });
 const actions=document.createElement("div");actions.className="workspace-savebar";const note=document.createElement("span");note.textContent=dirty?"🟠 Unsaved changes":"✓ All changes saved";const publish=document.createElement("button");publish.className="btn primary";publish.type="button";publish.textContent="Publish changes ↑";publish.onclick=publishContent;actions.append(note,publish);root.append(actions);
}
async function loadContent(){
 const r=await api("content");
 if(!r||!r.data||typeof r.data!=="object")throw Error("The content API returned an invalid website data object.");
 base=clone(r.data);draft=clone(r.data);sha=r.sha;clearDirty();updateDashboard();
 // Build every editor as soon as content arrives, not only the currently selected view.
 const selectedView=currentView;
 for(const view of Object.keys(groups)){
  currentView=view;
  const root=$("#editor-"+view);
  if(!root)continue;
  try{
   const group=groups[view];
   const missing=group.keys.filter(key=>draft[key]===undefined);
   if(missing.length)throw Error("Missing content field: "+missing.join(", "));
   renderActiveEditor();
  }catch(error){
   root.innerHTML='<div class="notice" role="alert" style="border-color:#f0c7c7;background:#fff7f7;color:#8a3434"><b>This section could not be displayed.</b><br><span>'+esc(error.message||"Unknown rendering error")+'</span></div>';
   console.error("AEmet editor render failed:",view,error);
  }
 }
 currentView=selectedView;
}
function validateServiceCatalogue(){
 const seen=new Set(),errors=[];
 (draft.services||[]).forEach((service,index)=>{
  if(!service||typeof service!=="object"){errors.push("Service "+(index+1)+" is not a valid record.");return;}
  service.title=String(service.title||"").trim();service.id=String(service.id||"").trim()||slugifyService(service.title);
  if(!service.title)errors.push("Service "+(index+1)+" needs a title.");
  if(!service.id)errors.push((service.title||"Service "+(index+1))+" needs a URL ID.");
  if(seen.has(service.id))errors.push("Duplicate service URL ID: "+service.id);seen.add(service.id);
  if(!SERVICE_CATEGORIES.some(category=>category.value===service.category))errors.push((service.title||"Service "+(index+1))+" needs a valid category.");
  if(service.published!==false){
   if(!String(service.description||"").trim())errors.push(service.title+" needs a short description before publishing.");
   if(!String(service.image||"").trim())errors.push(service.title+" needs a main image before publishing.");
  }
  service.badge=String(service.badge||"").trim()||SERVICE_CATEGORIES.find(x=>x.value===service.category)?.label||"Digital service";
  service.price=String(service.price||"").trim()||"Contact for pricing";
  service.sort_order=Number.isFinite(Number(service.sort_order))?Number(service.sort_order):(index+1)*10;
  service.gallery=Array.isArray(service.gallery)?service.gallery:[];
  service.features=Array.isArray(service.features)?service.features:[];
  service.demo_links=Array.isArray(service.demo_links)?service.demo_links:[];
  service.share_caption=String(service.share_caption||"").trim();
  service.seo_description=String(service.seo_description||"").trim();
  delete service._auto_id;
 });
 return errors;
}
async function publishContent(){
 if(!draft||!sha){toast("Website content has not loaded yet.");return;}
 const serviceErrors=validateServiceCatalogue();if(serviceErrors.length){alert("Please fix these service details before publishing:\n\n"+serviceErrors.join("\n"));return;}
 if(!dirty){toast("There are no unpublished content changes.");return;}
 if(!confirm("Publish these website content changes to the live site?"))return;
 $("#publishTop").disabled=true;$("#publishMain").disabled=true;
 try{const result=await api("content",{method:"PUT",body:JSON.stringify({data:draft,sha:sha,message:"Update AEmet website content from Content Studio"})});const linkedProjects=(draft.portfolio||[]).filter(item=>item&&item.source_project_id);const portfolioSync=await Promise.allSettled(linkedProjects.map(item=>api("client-admin/service-pages/"+encodeURIComponent(item.source_project_id),{method:"PUT",body:JSON.stringify({portfolioPublished:true,portfolioManual:true})})));await loadContent();window.__aemetRefreshClientProjects?.();toast(portfolioSync.some(x=>x.status==="rejected")?"Portfolio published; project status sync needs a refresh.":"Website content published successfully.");const notice=$("#publishNotice");if(notice)notice.textContent="Published successfully. Commit: "+String(result.commit||"created").slice(0,10)+". Cloudflare Pages will deploy the update from main.";}
 catch(e){toast("Publish failed: "+e.message);}
 finally{$("#publishTop").disabled=false;$("#publishMain").disabled=false;}
}
function ensureSectionBack(view){const top=$(".topbar"),crumb=$("#crumb");if(!top||!crumb)return;let topBack=$("#workspaceBackButton");if(!topBack){topBack=document.createElement("button");topBack.id="workspaceBackButton";topBack.type="button";topBack.className="btn";topBack.textContent="← Back";topBack.style.cssText="border:1px solid #dce5ed;background:#fff;color:#23415e;border-radius:8px;padding:8px 12px;font-size:11px;font-weight:700;margin-right:12px;";topBack.addEventListener("click",()=>showView("dashboard"));top.insertBefore(topBack,crumb);}topBack.hidden=view==="dashboard";const panel=$("#view-"+view);if(panel)panel.querySelectorAll(":scope > .aemet-section-back").forEach(button=>button.remove());}
function showView(view){if(!$("#view-"+view))return;currentView=view;try{localStorage.setItem("aemet-command-centre-view",view);}catch(e){}$$("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$$(".view").forEach(p=>p.classList.toggle("active",p.id==="view-"+view));$("#crumb").textContent=({dashboard:"Dashboard","cms-settings":"CMS settings",home:"Homepage",announcement:"Announcement bar",stats:"Website statistics",about:"About page",contact:"Contact page",services:"Services & pricing",portfolio:"Portfolio",testimonials:"Testimonials",team:"Team",process:"How we work",faq:"FAQs",settings:"Brand settings",visuals:"Images & backgrounds","app-experience":"App experience",media:"Media library",publishing:"Publishing",reviews:"Customer reviews"})[view]||view;history.replaceState(null,"","#"+view);if(groups[view])renderActiveEditor();if(view==="media")loadMedia();if(view==="cms-settings")loadCmsSettings();if(view==="publishing")updatePublishView();if(view==="reviews")loadReviews();document.body.classList.remove("aemet-mobile-nav-open");window.scrollTo({top:0,behavior:"smooth"});}
window.__aemetShowView=showView;
function updateDashboard(){
 if(!draft)return;const services=(draft.services||[]).filter(x=>x.published!==false).length,projects=(draft.portfolio||[]).length;$("#statServices").textContent=services;$("#statPortfolio").textContent=projects;$("#statSections").textContent=Object.keys(draft).length;
 const tiles=[["home","🏠","Homepage","Hero & sections",""],["announcement","📣","Announcement","Promo banner",draft.announcement?.active?"On":"Off"],["stats","📊","Statistics","Website numbers",(draft.stats||[]).length],["about","📄","About page","Company story",""],["contact","☎️","Contact page","Enquiries & details",""],["services","🧩","Services","Service catalogue",services],["portfolio","🖼️","Portfolio","Projects & showcases",projects],["testimonials","⭐","Testimonials","Website testimonials",(draft.testimonials||[]).length],["reviews","✍","Customer reviews","Approve or remove submissions",reviewRecords.length],["team","👥","Team","People & profiles",(draft.team||[]).length],["process","🪜","How we work","Project steps",(draft.process_steps||[]).length],["faq","💬","FAQs","Customer questions",(draft.faqs||[]).length],["settings","⚙️","Brand settings","Logo & contact",""],["media","🖼️","Media library","Images & assets",mediaItems.length],["cms-settings","🔌","CMS settings","GitHub & publishing setup",""],["publishing","🚀","Publishing","Review & publish",dirty?"●":"✓"]];
 const root=$("#dashboardWorkspace");if(root)root.innerHTML=tiles.map(t=>'<button class="workspace-tile" data-jump="'+t[0]+'"><span class="workspace-tile-icon">'+t[1]+'</span><span class="workspace-tile-copy"><b>'+esc(t[2])+'</b><small>'+esc(t[3])+'</small></span><span class="workspace-tile-count">'+(t[4]||"›")+'</span></button>').join("");
}

async function loadReviews(){
 const root=$("#reviewsManager");if(!root)return;root.innerHTML='<div class="loading">Loading customer reviews…</div>';
 try{
  const result=await api("records/reviews");reviewRecords=result.items||[];updateDashboard();
  const pending=reviewRecords.filter(x=>x.status==="pending"),approved=reviewRecords.filter(x=>x.status==="approved");
  const card=item=>{const d=item.data||{},avatar=String(d.avatar||"");const image=/^https:\/\/[^\s<>"']+$/i.test(avatar)||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)?'<img src="'+esc(avatar)+'" alt="" class="review-admin-avatar">':'<span class="review-admin-avatar review-admin-initial">'+esc(String(d.name||"?").charAt(0).toUpperCase())+'</span>';return '<article class="review-admin-card"><div class="review-admin-head">'+image+'<div><b>'+esc(d.name||"Customer")+'</b><small>'+esc(item.created_at||"")+'</small></div><span class="review-admin-status '+(item.status==="approved"?"approved":"pending")+'">'+esc(item.status||"pending")+'</span></div><div class="review-admin-stars">'+("★".repeat(Math.max(0,Math.min(5,Number(d.rating)||0))))+'</div><p>'+esc(d.text||"")+'</p><div class="review-admin-actions">'+(item.status==="pending"?'<button class="btn primary small" data-review-action="approve" data-id="'+esc(item.id)+'">Approve</button>':"")+'<button class="btn danger small" data-review-action="delete" data-id="'+esc(item.id)+'">Delete</button></div></article>';};
  root.innerHTML='<div class="review-admin-summary"><div><b>'+pending.length+'</b><span>Awaiting approval</span></div><div><b>'+approved.length+'</b><span>Published reviews</span></div><button class="btn" id="refreshReviews">↻ Refresh</button></div><h2>Awaiting approval</h2><div class="review-admin-grid">'+(pending.map(card).join("")||'<div class="empty">No reviews are waiting for approval.</div>')+'</div><h2 style="margin-top:28px">Published reviews</h2><div class="review-admin-grid">'+(approved.map(card).join("")||'<div class="empty">No customer-submitted reviews have been approved yet.</div>')+'</div>';
  $("#refreshReviews").onclick=loadReviews;
  root.querySelectorAll("[data-review-action]").forEach(button=>button.onclick=async()=>{const id=button.dataset.id,action=button.dataset.reviewAction,item=reviewRecords.find(x=>x.id===id);if(!item)return;if(action==="delete"&&!confirm("Permanently delete this customer review?"))return;button.disabled=true;try{if(action==="approve"){const data={...(item.data||{}),status:"approved"};await api("records/reviews/"+encodeURIComponent(id),{method:"PUT",body:JSON.stringify({data})});}else await api("records/reviews/"+encodeURIComponent(id),{method:"DELETE"});toast(action==="approve"?"Review approved and published.":"Review deleted.");await loadReviews();}catch(error){button.disabled=false;toast(error.message);}});
 }catch(error){root.innerHTML='<div class="notice">Could not load customer reviews: '+esc(error.message)+' <button class="btn" id="retryReviews">Retry</button></div>';$("#retryReviews").onclick=loadReviews;}
}

async function loadMedia(){
 const grid=$("#mediaGrid");grid.innerHTML='<div class="loading">Loading media library…</div>';
 try{const r=await api("media");mediaItems=r.items||[];updateDashboard();grid.innerHTML=mediaItems.length?mediaItems.map(x=>'<div class="media-card"><div class="media-thumb"><img loading="lazy" src="'+esc(x.url)+'" alt="'+esc(x.filename)+'"></div><div class="media-meta"><b>'+esc(x.filename)+'</b><small>'+esc(x.content_type)+' · '+(Number(x.size_bytes||0)/1024).toFixed(0)+' KB</small><div class="media-actions"><button class="btn small" data-copy="'+esc(x.id)+'">Copy URL</button><button class="btn small danger" data-remove="'+esc(x.id)+'">Delete</button></div></div></div>').join(""):'<div class="empty">Your media library is empty.</div>';$$("[data-copy]",grid).forEach(b=>b.onclick=()=>{const url=location.origin+mediaItems.find(x=>x.id===b.dataset.copy).url;navigator.clipboard.writeText(url).then(()=>toast("Media URL copied."),()=>toast(url));});$$("[data-remove]",grid).forEach(b=>b.onclick=async()=>{if(!confirm("Delete this media asset? Existing pages using it may lose the image."))return;try{await api("media/"+b.dataset.remove,{method:"DELETE"});await loadMedia();toast("Media deleted.");}catch(e){toast(e.message);}});}
 catch(e){grid.innerHTML='<div class="empty">Media library unavailable: '+esc(e.message)+'</div>';$("#mediaStatus").textContent="Check GitHub repository access and the Decap uploads folder settings.";}
}
async function uploadMedia(file){
 if(!file)return;
 const status=$("#mediaStatus"),zone=$("#mediaUploadZone");
 if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)){status.textContent="Unsupported file. Choose JPG, PNG, WebP or GIF.";status.dataset.kind="error";return;}
 if(file.size>10*1024*1024){status.textContent="This image is larger than 10 MB. Choose a smaller file.";status.dataset.kind="error";return;}
 const input=$("#mediaUpload");if(input)input.disabled=true;if(zone)zone.classList.add("is-uploading");
 status.textContent="Uploading "+file.name+"…";status.dataset.kind="info";
 const fd=new FormData();fd.append("file",file);
 try{
  const result=await api("media",{method:"POST",body:fd});
  if(!result.item?.id)throw Error("The server did not return the uploaded image record.");
  mediaItems=[];await loadMedia();status.textContent="Uploaded "+(result.item.filename||file.name)+". Your image is ready to use.";status.dataset.kind="success";toast("Image uploaded to your media library.");
 }catch(e){status.textContent="Upload failed: "+e.message;status.dataset.kind="error";toast("Image upload failed: "+e.message);}
 finally{if(input)input.disabled=false;if(zone)zone.classList.remove("is-uploading");}
}
async function updatePublishView(){if(!draft)return;$("#pendingCount").textContent=dirty?"Changes waiting to publish":"No pending changes";$("#publishMain").disabled=!dirty;}
async function loadCmsSettings(){
 const box=$("#cmsSettingsPanel");if(!box)return;box.innerHTML='<div class="loading">Loading CMS settings…</div>';
 try{
  const r=await api("cms-config"),v=r.settings||{};
  box.innerHTML='<form id="cmsSettingsForm" class="cms-settings-form"><div class="cms-connection-card"><span class="cms-connection-icon">🔗</span><div><b>GitHub repository connected</b><small>BLESSTech-X/.com · main branch</small></div><span class="content-status live">Ready</span></div><div class="cms-fields"><div class="field"><label>Repository</label><input value="BLESSTech-X/.com" readonly></div><div class="field"><label>Branch</label><input value="main" readonly></div><div class="field"><label>Website URL</label><input name="site_url" type="url" required></div><div class="field"><label>OAuth base URL</label><input name="base_url" type="url" required></div><div class="field"><label>Media folder</label><input name="media_folder" required></div><div class="field"><label>Public media path</label><input name="public_folder" required></div><div class="field"><label>Publishing mode</label><select name="publish_mode"><option value="simple">Simple publishing</option><option value="editorial_workflow">Editorial workflow</option></select></div><div class="field"><label>GitHub sign-in endpoint</label><input value="api/decap/auth" readonly></div></div><div class="cms-settings-actions"><span id="cmsSettingsStatus">Settings loaded from admin/config.yml</span><button class="btn primary" type="submit">Save CMS settings ↑</button></div></form><div class="cms-token-note"><b>🔐 GitHub access</b><p>For direct dashboard publishing, add your fine-grained token as the Cloudflare secret <code>GITHUB_FINE_GRAINED_TOKEN</code>. Give it repository access to this repo and Contents: Read and write, plus Metadata: Read-only. Never paste the token into this page.</p></div>';
  const form=$("#cmsSettingsForm");Object.entries(v).forEach(([k,val])=>{if(form.elements[k])form.elements[k].value=val;});
  form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('[type="submit"]'),status=$("#cmsSettingsStatus");button.disabled=true;status.textContent="Saving to GitHub…";
   const settings={repo:"BLESSTech-X/.com",branch:"main",base_url:form.elements.base_url.value,site_url:form.elements.site_url.value,media_folder:form.elements.media_folder.value,public_folder:form.elements.public_folder.value,publish_mode:form.elements.publish_mode.value};
   try{const result=await api("cms-config",{method:"PUT",body:JSON.stringify({settings})});status.textContent="✓ Saved · "+String(result.commit||"").slice(0,8);toast("CMS settings saved to GitHub.");}
   catch(err){status.textContent="Could not save: "+err.message;toast("CMS settings were not saved.");}
   finally{button.disabled=false;}
  };
 }catch(e){box.innerHTML='<div class="cms-error">⚠️ Could not load CMS settings. '+esc(e.message)+'</div><button class="btn" id="retryCmsSettings">↻ Retry</button>';$("#retryCmsSettings").onclick=loadCmsSettings;}
}
async function start(){
 // Use delegated navigation so sidebar, dashboard tiles and dynamically created links always work.
 document.addEventListener("click",event=>{
  const trigger=event.target instanceof Element?event.target.closest("[data-view],[data-jump]"):null;
  if(!trigger)return;
  const destination=trigger.dataset.view||trigger.dataset.jump;
  if(!destination)return;
  event.preventDefault();
  showView(destination);
 });
 try{await api("auth/me");$("#connectionStateText").textContent="Secure session active";}
 catch(e){location.href="/command-centre-login.html";return;}
 $("#logout").onclick=async()=>{try{await api("auth/logout",{method:"POST"});}finally{location.href="/command-centre-login.html";}};
 let contentLoadError=null;
 try{await loadContent();}
 catch(e){
  contentLoadError=e;
  $("#connectionStateText").textContent="Website content failed to load";
  const message=esc(e.message||"Unknown error");
  $$(".view [id^='editor-']").forEach(root=>{
   root.innerHTML='<div class="notice" style="border-color:#f0c7c7;background:#fff7f7;color:#8a3434"><b>Could not load this section.</b><br><span data-error-detail>'+message+'</span><br><button type="button" class="btn" data-retry-content style="margin-top:10px">↻ Retry loading content</button></div>';
  });
  $("#view-dashboard").insertAdjacentHTML("beforeend",'<div class="notice" id="contentLoadError" style="border-color:#f0c7c7;background:#fff7f7;color:#8a3434"><b>Website content could not be loaded.</b><br><span data-error-detail>'+message+'</span><br><button type="button" class="btn" data-retry-content style="margin-top:10px">↻ Retry loading content</button></div>');
 }
 document.addEventListener("click",async event=>{
  const button=event.target instanceof Element?event.target.closest("[data-retry-content]"):null;
  if(!button)return;
  button.disabled=true;button.textContent="Loading…";
  try{
   await loadContent();
   if(currentView&&groups[currentView])renderActiveEditor();
   const notice=$("#contentLoadError");if(notice)notice.remove();
   $(".view [id^='editor-'] .notice").forEach(node=>node.remove());
   $("#connectionStateText").textContent="Website content loaded";
  }catch(error){
   const msg=esc(error.message||"Unknown error");
   button.disabled=false;button.textContent="↻ Retry loading content";
   const parent=button.closest(".notice");if(parent){const detail=parent.querySelector("[data-error-detail]");if(detail)detail.textContent=error.message;}
   $("#connectionStateText").textContent="Website content failed to load";
  }
 });

 const health=await api("health").catch(()=>null);if(health){const connected=health.githubConfigured&&health.database;if(!contentLoadError)$("#connectionStateText").textContent=connected?"All core connections ready":"Some connections need setup";$("#connectionState").classList.toggle("needs-attention",!connected||!!contentLoadError);}
 $("#publishTop").onclick=publishContent;$("#publishMain").onclick=publishContent;$("#discardChanges").onclick=()=>{if(!dirty||confirm("Discard all unpublished changes?")){draft=clone(base);clearDirty();renderActiveEditor();toast("Unpublished changes discarded.");}};
 $("#mediaUpload").onchange=e=>{uploadMedia(e.target.files?.[0]);e.target.value="";};
 const uploadZone=$("#mediaUploadZone");
 if(uploadZone){
  ["dragenter","dragover"].forEach(name=>uploadZone.addEventListener(name,e=>{e.preventDefault();uploadZone.classList.add("is-dragging");}));
  ["dragleave","drop"].forEach(name=>uploadZone.addEventListener(name,e=>{e.preventDefault();uploadZone.classList.remove("is-dragging");}));
  uploadZone.addEventListener("drop",e=>{const file=e.dataTransfer?.files?.[0];uploadMedia(file);});
 }
 let requestedView=location.hash.slice(1);if(!requestedView){try{requestedView=localStorage.getItem("aemet-command-centre-view")||"";}catch(e){}}if(requestedView&&$("#view-"+requestedView))showView(requestedView);else showView("dashboard");
}
start();
})();