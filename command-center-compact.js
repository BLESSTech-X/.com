(function(){
"use strict";
const rules=[
{selector:"#staffRequestList .request-card",kind:"request",title:"h3,b",sub:"small,p",image:"img",status:".request-status-pill"},
{selector:"#conversationRequestList .conversation-history-item",kind:"conversation",title:"b",sub:"small,p",image:"img"},
{selector:"#adminServicePages .project-pipeline-card",kind:"project",title:"h3,b",sub:"small,p",image:"img",status:".project-portfolio-state"},
{selector:"#accountList .account-profile-card",kind:"account",title:"b",sub:"small",image:".account-profile-avatar",status:".account-state"},
{selector:".sales-room-page .room-record:not(.room-site-card):not(.room-record-collapsible)",kind:"room-record",title:"b",sub:"small",image:".sales-room-media img"},
{selector:".review-admin-grid .review-admin-card",kind:"review",title:".review-admin-head b",sub:".review-admin-head small",image:".review-admin-avatar",status:".review-admin-status"},
{selector:".media-grid .media-card",kind:"media",title:".media-meta b",sub:".media-meta small",image:".media-thumb img"}
];
function compact(card,rule){
 if(card.dataset.ccCompactDone==="1"||card.classList.contains("cc-compact-card")||card.classList.contains("room-record-collapsible")||card.tagName==="DETAILS")return;
 const details=document.createElement("details");details.className="cc-compact-item cc-compact-"+rule.kind;
 const summary=document.createElement("summary");summary.className="cc-compact-summary";
 const img=card.querySelector(rule.image||"img");if(img){const im=img.cloneNode(true);im.removeAttribute("id");summary.append(im);}
 const copy=document.createElement("span");copy.className="cc-compact-copy";
 const title=card.querySelector(rule.title||"h3,b,strong");if(title){const t=document.createElement("b");t.textContent=title.textContent.trim();copy.append(t);}
 const sub=card.querySelector(rule.sub||"small,p");if(sub){const p=document.createElement("small");p.textContent=sub.textContent.trim();copy.append(p);}
 const status=card.querySelector(rule.status||".status,.badge");if(status){const st=status.cloneNode(true);st.querySelectorAll("button,input").forEach(x=>x.remove());copy.append(st);}
 summary.append(copy);const plus=document.createElement("span");plus.className="cc-compact-marker";summary.append(plus);
 const expanded=document.createElement("div");expanded.className="cc-compact-expanded";
 while(card.firstChild)expanded.append(card.firstChild);
 details.append(summary,expanded);card.dataset.ccCompactDone="1";card.replaceWith(details);
}
function run(scope){
 const root=scope&&scope.querySelectorAll?scope:document;
 rules.forEach(rule=>{
  const list=[];if(scope&&scope.nodeType===1&&scope.matches(rule.selector))list.push(scope);
  list.push(...root.querySelectorAll(rule.selector));
  list.forEach(card=>compact(card,rule));
 });
}
function start(){run(document);let pending=new Set(),scheduled=false;const observer=new MutationObserver(records=>{records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType!==1)return;if(node===document.body||node.contains(document.body))return;pending.add(node);}));if(scheduled||!pending.size)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;const batch=[...pending];pending.clear();const queued=new Set(batch);const roots=batch.filter(node=>{for(let parent=node.parentElement;parent;parent=parent.parentElement)if(queued.has(parent))return false;return true;});roots.forEach(node=>{if(node.isConnected)run(node);});});});observer.observe(document.body,{childList:true,subtree:true});window.__aemetCompactManagement={refresh:()=>run(document)};}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();