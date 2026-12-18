(()=>{"use strict";
const root="#articlesWorkspace";
const upload=async file=>{const form=new FormData();form.append("file",file);const r=await fetch("/api/media",{method:"POST",body:form});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Image upload failed");return d.item.url;};
function crop(file){
 return new Promise((resolve,reject)=>{
  const src=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
   const ratios=[{w:16,h:9,W:1200,H:675,label:"Landscape 16:9"},{w:1,h:1,W:1200,H:1200,label:"Square 1:1"},{w:4,h:5,W:960,H:1200,label:"Portrait 4:5"}];
   let ratio=ratios[0],zoom=1,dx=0,dy=0,drag=null;
   const modal=document.createElement("div");modal.className="aemet-crop-overlay";
   modal.innerHTML='<section class="aemet-crop-dialog" role="dialog" aria-modal="true"><header><div><b>Adjust your image</b><small>Drag to reposition · zoom to choose exactly what appears</small></div><button type="button" data-close>×</button></header><div class="aemet-crop-stage"><canvas></canvas></div><div class="aemet-crop-tools"><label>Image shape <select data-ratio><option value="0">Landscape · 16:9</option><option value="1">Square · 1:1</option><option value="2">Portrait · 4:5</option></select></label><label>Zoom <input type="range" min="1" max="3" step=".01" value="1" data-zoom></label><button type="button" data-reset>Reset</button></div><footer><button type="button" data-cancel>Cancel</button><button type="button" data-apply>Apply crop</button></footer></section>';
   document.body.append(modal);
   const canvas=modal.querySelector("canvas"),ctx=canvas.getContext("2d"),stage=modal.querySelector(".aemet-crop-stage"),zoomControl=modal.querySelector("[data-zoom]");
   function paint(){canvas.width=ratio.W;canvas.height=ratio.H;canvas.style.aspectRatio=ratio.w+"/"+ratio.h;stage.style.aspectRatio=ratio.w+"/"+ratio.h;const scale=Math.max(canvas.width/img.width,canvas.height/img.height)*zoom,w=img.width*scale,h=img.height*scale,x=(canvas.width-w)/2+dx*canvas.width,y=(canvas.height-h)/2+dy*canvas.height;ctx.fillStyle="#edf3f8";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,x,y,w,h);}
   function done(value){if(!modal.isConnected)return;modal.remove();document.removeEventListener("keydown",onKey,true);URL.revokeObjectURL(src);resolve(value);}
   const onKey=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();done(null);}};
   document.addEventListener("keydown",onKey,true);
   modal.addEventListener("click",e=>{if(e.target===modal)done(null);});
   modal.querySelector("[data-close]").onclick=modal.querySelector("[data-cancel]").onclick=()=>done(null);
   modal.querySelector("[data-ratio]").onchange=e=>{ratio=ratios[Number(e.target.value)]||ratios[0];dx=0;dy=0;paint();};
   zoomControl.oninput=()=>{zoom=Number(zoomControl.value);paint();};
   modal.querySelector("[data-reset]").onclick=()=>{zoom=1;dx=0;dy=0;zoomControl.value="1";paint();};
   canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,dx,dy};canvas.setPointerCapture(e.pointerId);};
   canvas.onpointermove=e=>{if(!drag)return;const rect=canvas.getBoundingClientRect();dx=drag.dx+(e.clientX-drag.x)/rect.width;dy=drag.dy+(e.clientY-drag.y)/rect.height;paint();};
   canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
   modal.querySelector("[data-apply]").onclick=()=>canvas.toBlob(blob=>{if(!blob){alert("Could not create crop.");return;}done(new File([blob],"article-cover.jpg",{type:"image/jpeg"}));},"image/jpeg",.92);
   paint();
  };
  img.onerror=()=>{URL.revokeObjectURL(src);reject(new Error("Could not open this image for cropping."));};img.src=src;
 });
}
async function process(file){
 try{
  const original=await upload(file);
  const cropped=await crop(file);
  if(!cropped){document.dispatchEvent(new CustomEvent("aemet-article-crop-saved",{detail:{original,cropped:original}}));return;}
  const croppedUrl=await upload(cropped);
  document.dispatchEvent(new CustomEvent("aemet-article-crop-saved",{detail:{original,cropped:croppedUrl}}));
 }catch(e){alert(e.message||"Image editing failed.");}
}
document.addEventListener("change",e=>{if(e.target&&e.target.id==="articleCoverUpload"&&e.target.files&&e.target.files[0]){e.stopImmediatePropagation();e.preventDefault();const f=e.target.files[0];e.target.value="";process(f);}},true);
async function recrop(){
 const preview=document.querySelector("#articleCoverPreview"),url=preview?.dataset.originalSrc;
 if(!url){alert("Upload the original image first to enable re-cropping.");return;}
 try{const r=await fetch(url);if(!r.ok)throw new Error("Original image could not be loaded.");const blob=await r.blob();const file=new File([blob],"article-original."+((blob.type.split("/")[1]||"jpeg").replace("jpeg","jpg")),{type:blob.type||"image/jpeg"});const cropped=await crop(file);if(!cropped)return;const croppedUrl=await upload(cropped);document.dispatchEvent(new CustomEvent("aemet-article-crop-saved",{detail:{original:url,cropped:croppedUrl}}));}catch(e){alert(e.message||"Could not re-edit this image.");}
}
function addButton(){const host=document.querySelector(root),uploadLabel=host?.querySelector('label[for="articleCoverUpload"]');if(!uploadLabel||host.querySelector("#articleRecropButton"))return;const button=document.createElement("button");button.type="button";button.id="articleRecropButton";button.className="btn article-upload-btn";button.textContent="Adjust crop / re-edit";button.onclick=recrop;uploadLabel.after(button);}
let cropButtonQueued=false;const observer=new MutationObserver(()=>{if(cropButtonQueued)return;cropButtonQueued=true;requestAnimationFrame(()=>{cropButtonQueued=false;addButton();});});
document.addEventListener("DOMContentLoaded",()=>{const host=document.querySelector(root);if(host){observer.observe(host,{childList:true,subtree:true});addButton();}});
})();