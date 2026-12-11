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
 const serviceCard=s=>'<a class="service-index-card" href="'+serviceUrl(s)+'"><div class="service-index-image"><img src="'+esc(safeUrl(s.image))+'" alt="'+esc(s.title)+'" loading="lazy"></div><div><small>'+esc(category(s.category))+'</small><h2>'+esc(s.title)+'</h2><p>'+esc(s.description||'Explore the service details and what is included.')+'</p></div></a>';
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
 const shareSource=[s.image||'',...(Array.isArray(s.gallery)?s.gallery:[])].join('|');let shareHash=2166136261;for(let i=0;i<shareSource.length;i++){shareHash^=shareSource.charCodeAt(i);shareHash=Math.imul(shareHash,16777619)}const shareUrl=location.origin+'/share/'+encodeURIComponent(s.id)+'?v='+(shareHash>>>0).toString(36);
 const shareOffers={"ecommerce-store":"Complete E-commerce Store — Launch an online shop with mobile payments and order management. Start from ZMW 650. Get started:","website-creation":"Professional Website — Turn visitors into enquiries with a fast, mobile-friendly website. Start from ZMW 450. Get yours:","ecommerce-add":"Add E-commerce to Existing Site — Accept online orders without rebuilding your website. Start from ZMW 400. Upgrade now:","logo-branding":"Logo & Brand Identity — Build a brand customers recognise and trust. Start from ZMW 150. Make your first impression count:","graphic-design":"Graphic Design — Get standout posters and visuals that make your offer impossible to miss. Enquire today:","business-setup":"Digital Business Setup — Get your brand, website and online presence set up together. Start from ZMW 150. Begin here:","social-media":"Social Media Management — Stop posting without a plan. Turn attention into customer enquiries. From ZMW 350/month. Get started:","seo":"SEO & Google Visibility — Help customers find you on Google when they need your service. Start from ZMW 250. Get visible:"};
 const shareCaption=String(s.share_caption||shareOffers[s.id]||(s.title+' — Get a practical digital solution that helps your business move forward. Enquire today:')).trim();
 const whatsappShare='https://wa.me/?text='+encodeURIComponent(shareCaption+'\\n'+shareUrl);
 root.innerHTML='<a class="service-back" href="/service.html"><i class="fa-solid fa-arrow-left"></i> Back to all services</a><div class="service-breadcrumb"><a href="/">Home</a><span>/</span><a href="/service.html">Services</a><span>/</span><strong>'+esc(s.title)+'</strong></div>'+
 '<section class="service-hero-modern"><div class="service-hero-heading"><span class="service-eyebrow">'+esc(category(s.category))+(s.badge?' · '+esc(s.badge):'')+'</span><h1>'+esc(s.title)+'</h1></div>'+(img?'<div class="service-hero-image"><img src="'+esc(img)+'" alt="'+esc(s.title)+'" fetchpriority="high"></div>':'')+'<div class="service-hero-details"><p>'+esc(s.description||'')+'</p><div class="service-price-modern"><strong>'+esc(s.price||'Contact us for pricing')+'</strong><span>Starting price. Final scope and price are confirmed after discussing your requirements.</span></div><div class="service-actions-modern"><button class="service-primary" type="button" data-service-quote><i class="fa-solid fa-file-invoice"></i> Request a Quote</button><button class="service-secondary" type="button" data-service-share><i class="fa-solid fa-share-nodes"></i> Share this service</button></div></div></section>'+
 '<div class="service-columns"><div><section class="service-panel-modern"><h2>Service overview</h2><div class="service-copy-modern">'+paragraphs+'</div>'+(s.delivery_time?'<p class="service-copy-modern"><strong>Typical turnaround:</strong> '+esc(s.delivery_time)+'</p>':'')+(s.best_for?'<p class="service-copy-modern"><strong>Best for:</strong> '+esc(s.best_for)+'</p>':'')+'</section>'+
 (features?'<section class="service-panel-modern"><h2>What is included</h2><div class="service-feature-grid">'+features+'</div></section>':'')+
 (gallery.length?'<section class="service-panel-modern"><h2>Gallery</h2><p class="service-gallery-hint">Tap any image to view it in full size.</p><div class="service-gallery-modern">'+gallery.map((src,i)=>'<button class="service-gallery-item" type="button" data-gallery-index="'+i+'" aria-label="View gallery image '+(i+1)+'"><img src="'+esc(src)+'" alt="'+esc(s.title)+' gallery image '+(i+1)+'" loading="lazy"><span><i class="fa-solid fa-expand"></i> View full image</span></button>').join('')+'</div></section>':'')+
 '</div><aside class="service-side-modern"><section class="service-panel-modern"><h2>Ready to get started?</h2><p>Tell us what you want to achieve. We will confirm the scope, price and next steps before work begins.</p><div class="service-actions-modern"><button class="service-primary" type="button" data-service-quote><i class="fa-solid fa-file-invoice"></i> Request a Quote</button><button class="service-secondary" type="button" data-service-share><i class="fa-solid fa-share-nodes"></i> Share this service</button><a class="service-secondary" href="/contact.html">Use contact form</a></div></section></aside></div>'+
 '<section class="service-panel-modern"><h2>Explore other services</h2><div class="service-related-grid">'+related.slice(0,6).map(s=>'<a class="service-related-card" href="'+serviceUrl(s)+'"><img src="'+esc(safeUrl(s.image))+'" alt="'+esc(s.title)+'" loading="lazy"><div><small>'+esc(category(s.category))+'</small><strong>'+esc(s.title)+'</strong><span>View service details →</span></div></a>').join('')+'</div></section>';
 const galleryModal=document.createElement('div');
 galleryModal.className='service-lightbox';galleryModal.setAttribute('role','dialog');galleryModal.setAttribute('aria-modal','true');galleryModal.setAttribute('aria-label','Service image gallery');
 galleryModal.innerHTML='<button class="service-lightbox-close" type="button" aria-label="Close image viewer"><i class="fa-solid fa-xmark"></i></button><button class="service-lightbox-prev" type="button" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button><figure><img alt=""><figcaption></figcaption></figure><button class="service-lightbox-next" type="button" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>';
 document.body.appendChild(galleryModal);
 let activeGalleryIndex=0;
 const lightboxImage=galleryModal.querySelector('img'),lightboxCaption=galleryModal.querySelector('figcaption');
 const showGalleryImage=index=>{activeGalleryIndex=(index+gallery.length)%gallery.length;lightboxImage.src=gallery[activeGalleryIndex];lightboxImage.alt=s.title+' gallery image '+(activeGalleryIndex+1);lightboxCaption.textContent=(activeGalleryIndex+1)+' / '+gallery.length+' · '+s.title;galleryModal.classList.add('is-open');document.body.classList.add('service-lightbox-open');galleryModal.querySelector('.service-lightbox-prev').disabled=gallery.length<2;galleryModal.querySelector('.service-lightbox-next').disabled=gallery.length<2;};
 const closeGallery=()=>{galleryModal.classList.remove('is-open');document.body.classList.remove('service-lightbox-open');lightboxImage.removeAttribute('src');};
 root.querySelectorAll('[data-gallery-index]').forEach(button=>button.addEventListener('click',()=>showGalleryImage(Number(button.dataset.galleryIndex))));
 galleryModal.querySelector('.service-lightbox-close').addEventListener('click',closeGallery);
 galleryModal.querySelector('.service-lightbox-prev').addEventListener('click',()=>showGalleryImage(activeGalleryIndex-1));
 galleryModal.querySelector('.service-lightbox-next').addEventListener('click',()=>showGalleryImage(activeGalleryIndex+1));
 galleryModal.addEventListener('click',event=>{if(event.target===galleryModal)closeGallery();});
 document.addEventListener('keydown',event=>{if(!galleryModal.classList.contains('is-open'))return;if(event.key==='Escape')closeGallery();if(event.key==='ArrowLeft')showGalleryImage(activeGalleryIndex-1);if(event.key==='ArrowRight')showGalleryImage(activeGalleryIndex+1);});
 root.querySelectorAll('[data-service-share]').forEach(button=>button.addEventListener('click',async()=>{
  const original=button.innerHTML;button.disabled=true;button.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Preparing share…';
  try{
   // Share only the service caption and its crawler-friendly URL.
   // The /share/{id} page supplies the image preview through Open Graph metadata.
   if(navigator.share)await navigator.share({title:'AEmet Systems — '+s.title,text:shareCaption,url:shareUrl});
   else window.open(whatsappShare,'_blank','noopener,noreferrer');
  }catch(error){if(error&&error.name!=='AbortError')window.open(whatsappShare,'_blank','noopener,noreferrer')}
  finally{button.disabled=false;button.innerHTML=original}
 }));

 const quoteDetails=[s.title,s.price||"To be confirmed",s.long_description||s.description||"",...(Array.isArray(s.features)?s.features.map(x=>"Included: "+x):[]),s.delivery_time?"Typical turnaround: "+s.delivery_time:"",s.best_for?"Best for: "+s.best_for:""].filter(Boolean).join("\n\n");
 const quoteParams=new URLSearchParams({service:s.id,service_name:s.title,service_price:s.price||"",service_image:img,service_description:s.description||"",service_details:quoteDetails,service_features:(s.features||[]).slice(0,12).join(" • "),service_gallery:gallery.slice(0,6).join("|"),entry_point:"service_detail_quote",utm_source:"aemet_website",utm_medium:"service_cta",utm_campaign:"quote_request",message:"I would like a quotation for "+s.title+". Please review the selected service details and contact me to confirm the right scope."});
 const quoteUrl="/contact.html?"+quoteParams.toString();
 root.querySelectorAll("[data-service-quote]").forEach(button=>button.addEventListener("click",()=>{location.href=quoteUrl;}));

})();
