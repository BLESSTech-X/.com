(()=>{'use strict';
const path=location.pathname;
const isHome=path==='/'||path==='/index.html';
const logo='https://i.ibb.co/q3tBYPWT/IMG-20261127-WA2531.jpg';
if(isHome)document.body.classList.add('aemet-home-page');
const headerHTML='<header id="siteHeader" class="site-header"><div class="container header-inner"><a href="/" class="logo" aria-label="AEmet Systems home"><img id="logoImg" src="'+logo+'" alt="AEmet Systems Logo" width="40" height="40"><span class="logo-text">AEmet Systems</span></a><nav class="nav-links" id="navLinks" aria-label="Main navigation"><a href="/#services">Services</a><a href="/#portfolio">Portfolio</a><a href="/process.html">How We Work</a><a href="/faq.html">FAQ</a><a href="/about.html">About</a><a href="/contact.html" class="nav-cta">Get a Quote</a></nav><div class="header-actions"><a href="https://wa.me/260979603741" class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> Chat</a><button class="mobile-toggle" id="mobileToggle" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button></div></div></header>';
if(!document.getElementById('siteHeader')){
 const oldHeader=document.querySelector('body > header, body > .site-header');
 if(oldHeader)oldHeader.remove();
 const main=document.querySelector('main');
 if(main)main.insertAdjacentHTML('beforebegin',headerHTML);else document.body.insertAdjacentHTML('afterbegin',headerHTML);
}
const header=document.getElementById('siteHeader');
if(header){
 const brand=header.querySelector('.logo');
 const menu=header.querySelector('#navLinks');
 if(brand&&!header.querySelector('.client-login-link')){
  const login=document.createElement('a');
  login.href='/client-login.html';login.className='client-login-link';login.textContent='LOGIN';login.setAttribute('aria-label','AEmet client login');
  brand.insertAdjacentElement('afterend',login);
 }
 if(menu&&!menu.querySelector('a[href="/articles.html"]')){
  const articles=document.createElement('a');articles.href='/articles.html';articles.textContent='Articles';
  const quote=menu.querySelector('.nav-cta');
  menu.insertBefore(articles,quote||null);
 }
}
if(header){
 const toggle=header.querySelector('#mobileToggle'),menu=header.querySelector('#navLinks');
 if(toggle&&menu&&!toggle.dataset.aemetBound){
  toggle.dataset.aemetBound='1';
  // Capture the menu click before older page scripts can toggle it a second time.
  document.addEventListener('click',event=>{
   const clicked=event.target.closest('#mobileToggle');
   if(clicked!==toggle)return;
   event.preventDefault();
   event.stopImmediatePropagation();
   const open=toggle.getAttribute('aria-expanded')!=='true';
   menu.classList.toggle('open',open);
   toggle.classList.toggle('open',open);
   toggle.setAttribute('aria-expanded',String(open));
  },true);
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false');}));
  document.addEventListener('click',e=>{if(!header.contains(e.target)){menu.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false');}});
 }
}
// Remove page-specific navigation experiments. The homepage bar below is the only shared version.
document.querySelectorAll('.aemet-bottom-nav,.bottom-nav,.menu-backdrop').forEach(el=>el.remove());
let bar=document.querySelector('.mobile-tab-bar');
if(!bar){bar=document.createElement('div');bar.className='mobile-tab-bar';document.body.appendChild(bar);}
bar.innerHTML='<a href="/" class="tab-bar-item" data-tab="home"><i class="fas fa-home" aria-hidden="true"></i><span>Home</span></a><a href="/#services" class="tab-bar-item" data-tab="services"><i class="fas fa-briefcase" aria-hidden="true"></i><span>Services</span></a><a href="/portfolio.html" class="tab-bar-item" data-tab="portfolio"><i class="fas fa-images" aria-hidden="true"></i><span>Portfolio</span></a><a href="/about.html" class="tab-bar-item" data-tab="about"><i class="fas fa-circle-info" aria-hidden="true"></i><span>About</span></a><a href="https://wa.me/260979603741" class="tab-bar-item tab-wa" target="_blank" rel="noopener" data-tab="chat"><i class="fab fa-whatsapp" aria-hidden="true"></i><span>Chat</span></a>';
bar.querySelectorAll('.tab-bar-item').forEach(a=>a.classList.remove('active'));
const activeKey=path==='/'||path==='/index.html'?'home':path.endsWith('/portfolio.html')?'portfolio':path.endsWith('/about.html')?'about':path.includes('/services/')||path.endsWith('/service.html')?'services':'';
const active=activeKey?bar.querySelector('[data-tab="'+activeKey+'"]'):null;
if(active)active.classList.add('active');

// Ensure footer and shared navigation icons render consistently.
if(!document.querySelector('link[href*="font-awesome"],link[href*="fontawesome"]')){
 const icons=document.createElement('link');
 icons.rel='stylesheet';icons.href='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
 document.head.appendChild(icons);
}
// Keep the footer identical to the homepage on every public page.
if(!document.querySelector('link[data-aemet-footer-css]')){
 const footerCss=document.createElement('link');
 footerCss.rel='stylesheet';footerCss.href='/shared-footer.css?v=20261209-1';
 footerCss.dataset.aemetFooterCss='1';document.head.appendChild(footerCss);
}
if(!document.querySelector('script[data-aemet-footer-js]')){
 const footerScript=document.createElement('script');
 footerScript.src='/shared-footer.js?v=20261209-2';
 footerScript.dataset.aemetFooterJs='1';document.body.appendChild(footerScript);
}
})();