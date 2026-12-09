'use strict';
(async function(){
 const root=document.getElementById('servicePageContent');
 const params=new URLSearchParams(location.search);
 const id=params.get('id');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safeUrl=v=>{try{const u=new URL(v,location.origin);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
 const category=v=>({ecommerce:'E-commerce',websites:'Websites',branding:'Branding',graphics:'Graphic Design',business:'Business Setup',marketing:'Marketing'}[v]||String(v||'Digital service').replace(/[-_]/g,' ')) ;
 document.getElementById('serviceYear').textContent=new Date().getFullYear();
 let data;try{const res=await fetch('/data.json',{cache:'no-store'});if(!res.ok)throw Error('load');data=await res.json()}catch(e){root.innerHTML='<div class="service-error"><h1>Services unavailable</h1><p>We could not load the service catalogue. Please refresh or contact AEmet Systems.</p><a class="service-primary" href="/contact.html">Contact AEmet</a></div>';return}
 const services=(data.services||[]).filter(s=>s&&s.published!==false).sort((a,b)=>(a.sort_order??100)-(b.sort_order??100));
 const site=data.site||{},phone=String(site.whatsapp||site.phone||'260979603741').replace(/[^0-9]/g,'');
 const serviceUrl=s=>'/service.html?id='+encodeURIComponent(s.id);
 const serviceCard=s=>'<a class="service-index-card" href="'+serviceUrl(s)+'"><img src="'+esc(safeUrl(s.image))+'" alt="'+esc(s.title)+'" loading="lazy"><div><small>'+esc(category(s.category))+'</small><h2>'+esc(s.title)+'</h2><p>'+esc(s.description||'Explore the service details and what is included.')+'</p></div></a>';
 if(!id){
  document.title='Digital Services | AEmet Systems';
  root.innerHTML='<div class="service-index-intro"><a class="service-back" href="/"><i class="fa-solid fa-arrow-left"></i> Back to home</a><span class="service-eyebrow">AEmet Systems · What we do</span><h1>Practical digital services.</h1><p>Explore our services for businesses, organisations and entrepreneurs. Open any service to see its scope, pricing, examples and how to get started.</p></div><div class="service-index-grid">'+services.map(serviceCard).join('')+'</div>';
  return;
 }
 const s=services.find(x=>x.id===id);
 if(!s){root.innerHTML='<div class="service-error"><a class="service-back" href="/service.html">← Back to all services</a><h1>Service not found</h1><p>This service may have been updated or is no longer published.</p><a class="service-primary" href="/service.html">Browse all services</a></div>';return}
 const title=(s.seo_title||s.title+' | AEmet Systems');
 const desc=s.seo_description||s.description||'Explore this AEmet Systems digital service.';
 document.title=title;const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=desc;
 const setMeta=(sel,val)=>{let n=document.querySelector(sel);if(!n){n=document.createElement('meta');const m=sel.match(/\[(name|property)="([^"]+)"\]/);if(m)n.setAttribute(m[1],m[2]);document.head.appendChild(n)}n.content=val};
 const absolutePageUrl=location.origin+location.pathname+'?id='+encodeURIComponent(s.id);
 const absoluteImageUrl=safeUrl(s.image);
 setMeta('meta[property="og:title"]',title);setMeta('meta[property="og:description"]',desc);setMeta('meta[property="og:url"]',absolutePageUrl);setMeta('meta[property="og:type"]','website');
 if(absoluteImageUrl){setMeta('meta[property="og:image"]',absoluteImageUrl);setMeta('meta[property="og:image:secure_url"]',absoluteImageUrl);setMeta('meta[name="twitter:card"]','summary_large_image');setMeta('meta[name="twitter:image"]',absoluteImageUrl)}
 setMeta('meta[name="twitter:title"]',title);setMeta('meta[name="twitter:description"]',desc);
 const canonical=document.querySelector('link[rel="canonical"]');if(canonical)canonical.href=location.origin+location.pathname+'?id='+encodeURIComponent(s.id);
 const img=safeUrl(s.image),paragraphs=String(s.long_description||s.description||'').split(/\n{2,}/).filter(Boolean).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('');
 const gallery=[...new Set([...(Array.isArray(s.gallery)?s.gallery:[]),s.image].filter(Boolean).map(safeUrl).filter(Boolean))];
 const features=(s.features||[]).map(f=>'<div class="service-feature-modern"><i class="fa-solid fa-circle-check"></i><span>'+esc(f)+'</span></div>').join('');
 const related=services.filter(x=>x.id!==s.id);
 const shareUrl=location.origin+'/share/'+encodeURIComponent(s.id);
 const shareCaption=String(s.share_caption||('🚀 GRAND-SLAM BUSINESS OFFER!\\n\\nReady to '+(s.share_benefit||'take your business to the next level')+'? AEmet Systems can help with '+s.title+'.\\n\\n'+(s.description||'Practical digital solutions designed around your goals.')+'\\n\\n'+(s.price?'Starting from '+s.price+'. ':'')+'Let’s turn your idea into something powerful.\\n\\nExplore the service and get started: '+shareUrl+'\\n\\nAEmet Systems — Technology that moves ideas and businesses forward.')).trim();
 const whatsappShare='https://wa.me/?text='+encodeURIComponent(shareCaption);
 root.innerHTML='<a class="service-back" href="/service.html"><i class="fa-solid fa-arrow-left"></i> Back to all services</a><div class="service-breadcrumb"><a href="/">Home</a><span>/</span><a href="/service.html">Services</a><span>/</span><strong>'+esc(s.title)+'</strong></div>'+
 '<section class="service-hero-modern"><div><span class="service-eyebrow">'+esc(category(s.category))+(s.badge?' · '+esc(s.badge):'')+'</span><h1>'+esc(s.title)+'</h1><p>'+esc(s.description||'')+'</p><div class="service-price-modern"><strong>'+esc(s.price||'Contact us for pricing')+'</strong><span>Starting price. Final scope and price are confirmed after discussing your requirements.</span></div><div class="service-actions-modern"><button class="service-primary" type="button" data-service-share><i class="fa-solid fa-share-nodes"></i> Share this service</button><a class="service-secondary" href="/contact.html">Contact AEmet</a></div></div>'+(img?'<img src="'+esc(img)+'" alt="'+esc(s.title)+'" fetchpriority="high">':'<div></div>')+'</section>'+
 '<div class="service-columns"><div><section class="service-panel-modern"><h2>Service overview</h2><div class="service-copy-modern">'+paragraphs+'</div>'+(s.delivery_time?'<p class="service-copy-modern"><strong>Typical turnaround:</strong> '+esc(s.delivery_time)+'</p>':'')+(s.best_for?'<p class="service-copy-modern"><strong>Best for:</strong> '+esc(s.best_for)+'</p>':'')+'</section>'+
 (features?'<section class="service-panel-modern"><h2>What is included</h2><div class="service-feature-grid">'+features+'</div></section>':'')+
 (gallery.length?'<section class="service-panel-modern"><h2>Gallery & examples</h2><div class="service-gallery-modern">'+gallery.map((src,i)=>'<a href="'+esc(src)+'" target="_blank" rel="noopener"><img src="'+esc(src)+'" alt="'+esc(s.title)+' gallery image '+(i+1)+'" loading="lazy"></a>').join('')+'</div></section>':'')+
 '</div><aside class="service-side-modern"><section class="service-panel-modern"><h2>Ready to get started?</h2><p>Tell us what you want to achieve. We will confirm the scope, price and next steps before work begins.</p><div class="service-actions-modern"><button class="service-primary" type="button" data-service-share><i class="fa-solid fa-share-nodes"></i> Share this service</button><a class="service-secondary" href="/contact.html">Use contact form</a></div></section></aside></div>'+
 '<section class="service-panel-modern"><h2>Explore other services</h2><div class="service-related-grid">'+related.slice(0,6).map(s=>'<a class="service-related-card" href="'+serviceUrl(s)+'"><img src="'+esc(safeUrl(s.image))+'" alt="'+esc(s.title)+'" loading="lazy"><div><small>'+esc(category(s.category))+'</small><strong>'+esc(s.title)+'</strong><span>View service details →</span></div></a>').join('')+'</div></section>';
 root.querySelectorAll('[data-service-share]').forEach(button=>button.addEventListener('click',async()=>{
  const original=button.innerHTML;button.disabled=true;button.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Preparing share…';
  try{
   let files=[];
   if(absoluteImageUrl&&navigator.canShare&&navigator.share){
    try{const response=await fetch(absoluteImageUrl,{mode:'cors',cache:'force-cache'});if(response.ok){const blob=await response.blob(),type=blob.type||'image/jpeg',ext=type.includes('png')?'png':type.includes('webp')?'webp':'jpg';const file=new File([blob],String(s.id||'aemet-service').replace(/[^a-z0-9_-]/gi,'-')+'.'+ext,{type});if(navigator.canShare({files:[file]}))files=[file]}}catch(imageError){console.info('Image attachment unavailable; service link preview will be used.',imageError)}
   }
   if(navigator.share){const payload={title:'AEmet Systems — '+s.title,text:shareCaption,url:shareUrl};if(files.length)payload.files=files;await navigator.share(payload)}
   else window.open(whatsappShare,'_blank','noopener,noreferrer');
  }catch(error){if(error&&error.name!=='AbortError')window.open(whatsappShare,'_blank','noopener,noreferrer')}
  finally{button.disabled=false;button.innerHTML=original}
 }));
})();
