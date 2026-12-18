(()=>{'use strict';
const KEY='aemet-engagement-visitor-v1';
function visitor(){try{let v=localStorage.getItem(KEY);if(!v){v=crypto.randomUUID?crypto.randomUUID():('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)}));localStorage.setItem(KEY,v)}return v}catch(e){return 'session-'+Math.random().toString(36).slice(2)+Date.now().toString(36)}}
async function request(url,body){const options={headers:{'X-AEmet-Visitor':visitor()}};if(body){options.method='POST';options.headers['content-type']='application/json';options.body=JSON.stringify(body)}const r=await fetch(url,options);const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'Engagement is temporarily unavailable.');return data}
const api={
 get:(type,id)=>request('/api/engagement?type='+encodeURIComponent(type)+'&id='+encodeURIComponent(id)),
 like:(type,id,liked)=>request('/api/engagement',{type,id,action:liked?'like':'unlike'}),
 share:(type,id)=>request('/api/engagement',{type,id,action:'share'})
};
window.AEmetEngagement=api;
function updateButton(button,data){const count=button.querySelector('[data-engagement-count]');if(count)count.textContent=String(data.counts?.likes??0);button.classList.toggle('is-liked',!!data.liked);button.setAttribute('aria-pressed',String(!!data.liked));const label=button.querySelector('[data-engagement-label]');if(label)label.textContent=data.liked?'Liked':'Like';}
async function refreshServiceButtons(scope=document){const buttons=[...scope.querySelectorAll('[data-service-like]')];const ids=[...new Set(buttons.map(b=>b.dataset.serviceLike).filter(Boolean))];await Promise.all(ids.map(async id=>{try{const data=await api.get('service',id);document.querySelectorAll('[data-service-like="'+CSS.escape(id)+'"]').forEach(b=>updateButton(b,data))}catch(e){}}))}
document.addEventListener('click',async event=>{const like=event.target.closest('[data-service-like]');if(like){event.preventDefault();if(like.disabled)return;like.disabled=true;const id=like.dataset.serviceLike,next=like.getAttribute('aria-pressed')!=='true';try{const data=await api.like('service',id,next);document.querySelectorAll('[data-service-like="'+CSS.escape(id)+'"]').forEach(b=>updateButton(b,data))}catch(e){if(window.showServiceNotice)window.showServiceNotice(e.message)}finally{like.disabled=false}return;}const share=event.target.closest('[data-service-share]');if(share){const id=share.dataset.serviceShare;if(!id)return;api.share('service',id).then(data=>document.querySelectorAll('[data-service-share-count="'+CSS.escape(id)+'"]').forEach(b=>b.textContent=data.counts.shares)).catch(()=>{});}});
function scan(node){if(node.nodeType!==1)return;if(node.matches?.('[data-service-like]')||node.querySelector?.('[data-service-like]'))refreshServiceButtons(node.parentElement||document); }
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>refreshServiceButtons());else refreshServiceButtons();
new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(scan))).observe(document.documentElement,{childList:true,subtree:true});
})();