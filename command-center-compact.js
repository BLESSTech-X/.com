(function(){
"use strict";
const SELECTORS=[
 {selector:".client-ops .account-profile-card",kind:"account",summary:".account-profile-head"},
 {selector:".client-ops .staff-request-card",kind:"request",summary:".request-card-top"},
 {selector:".client-ops .project-pipeline-card",kind:"project",summary:".project-cover-preview,.project-pipeline-main"},
 {selector:".client-ops .conversation-history-item",kind:"conversation",summary:"div"},
 {selector:".client-ops .staff-site",kind:"site",summary:"b"},
 {selector:".client-ops .staff-deliverable",kind:"deliverable",summary:"b"},
 {selector:".review-admin-grid .review-admin-card",kind:"review",summary:".review-admin-head"},
 {selector:".media-grid .media-card",kind:"media",summary:".media-thumb,.media-meta"},
 {selector:".staff-list .staff-account:not(.account-profile-card)",kind:"staff",summary:"b"}
];
function makeCompact(card,rule){
 if(!card||card.classList.contains("cc-compact-item")||card.closest(".cc-compact-item"))return;
 const details=document.createElement("details");details.className="cc-compact-item cc-compact-"+rule.kind;
 Array.from(card.attributes||[]).forEach(a=>{if(a.name!=="class")details.setAttribute(a.name,a.value);});
 const summary=document.createElement("summary");summary.className="cc-compact-summary";
 const selectors=rule.summary.split(",");
 selectors.forEach(sel=>{
  const node=card.querySelector(sel.trim());
  if(node&&!summary.contains(node)){const clone=node.cloneNode(true);clone.querySelectorAll("button,input,select,textarea,a").forEach(x=>x.remove());summary.append(clone);}
 });
 if(!summary.childElementCount){const title=card.querySelector("b,h3,strong");if(title)summary.textContent=title.textContent;}
 const marker=document.createElement("span");marker.className="cc-compact-marker";marker.setAttribute("aria-hidden","true");summary.append(marker);
 const expanded=document.createElement("div");expanded.className="cc-compact-expanded";
 while(card.firstChild)expanded.append(card.firstChild);
 details.append(summary,expanded);card.replaceWith(details);
}
function compact(scope){
 if(!scope||scope.nodeType!==1&&scope!==document)return;
 SELECTORS.forEach(rule=>{
  const found=[];
  if(scope.matches&&scope.matches(rule.selector))found.push(scope);
  if(scope.querySelectorAll)found.push(...scope.querySelectorAll(rule.selector));
  found.forEach(card=>makeCompact(card,rule));
 });
}
function run(){compact(document);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run,{once:true});else run();
const observer=new MutationObserver(records=>{
 for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)compact(node);
});
observer.observe(document.documentElement,{childList:true,subtree:true});
window.__aemetCompactManagement={refresh:run};
})();