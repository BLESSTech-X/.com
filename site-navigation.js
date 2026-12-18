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
bar.innerHTML='<a href="/" class="tab-bar-item" data-tab="home"><i class="fas fa-home" aria-hidden="true"></i><span>Home</span></a><a href="/#services" class="tab-bar-item" data-tab="services"><i class="fas fa-briefcase" aria-hidden="true"></i><span>Services</span></a><a href="/portfolio.html" class="tab-bar-item" data-tab="portfolio"><i class="fas fa-images" aria-hidden="true"></i><span>Portfolio</span></a><a href="/articles.html" class="tab-bar-item" data-tab="articles"><i class="fas fa-newspaper" aria-hidden="true"></i><span>Articles</span></a><a href="https://wa.me/260979603741" class="tab-bar-item tab-wa" target="_blank" rel="noopener" data-tab="chat"><i class="fab fa-whatsapp" aria-hidden="true"></i><span>Chat</span></a>';
bar.querySelectorAll('.tab-bar-item').forEach(a=>a.classList.remove('active'));
const activeKey=path==='/'||path==='/index.html'?'home':path.endsWith('/portfolio.html')?'portfolio':path.endsWith('/articles.html')||path.endsWith('/article.html')||path.startsWith('/share/article/')?'articles':path.includes('/services/')||path.endsWith('/service.html')?'services':path.endsWith('/about.html')?'':' ';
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

/* Client-aware navigation and a low-friction account invitation. */
(async function(){
 const login=document.querySelector('.client-login-link');
 const excluded=/^\/(client-login|client-dashboard|command-centre-login|command-center)(\.html)?$/i.test(location.pathname);
 let signedIn=false;
 try{
  const response=await fetch('/api/client/me',{credentials:'same-origin',cache:'no-store'});
  if(response.ok){const result=await response.json();signedIn=!!result.user;if(login&&signedIn){login.href='/client-dashboard.html';login.textContent='DASHBOARD';login.setAttribute('aria-label','Open your AEmet client dashboard');login.classList.add('is-dashboard');}}
 }catch(error){}
 if(signedIn||excluded)return;
 const key='aemet_account_invite_until';
 try{if(Number(localStorage.getItem(key)||0)>Date.now())return;}catch(error){}
 const css=document.createElement('style');
 css.textContent='.aemet-account-overlay{position:fixed;inset:0;z-index:20000;display:grid;place-items:center;padding:18px;background:rgba(5,18,34,.58);backdrop-filter:blur(5px);opacity:0;transition:opacity .22s}.aemet-account-overlay.open{opacity:1}.aemet-account-card{position:relative;width:min(430px,100%);overflow:hidden;border-radius:19px;background:#fff;box-shadow:0 28px 90px #06172d55;color:#17324d;transform:translateY(12px);transition:transform .22s}.aemet-account-overlay.open .aemet-account-card{transform:translateY(0)}.aemet-account-top{padding:22px 24px 18px;background:linear-gradient(120deg,#0c2340,#124c79);color:#fff}.aemet-account-brand{display:flex;align-items:center;gap:9px;font-size:10px;font-weight:850;letter-spacing:.1em;color:#b9dcf6}.aemet-account-brand img{width:30px;height:30px;object-fit:cover;border-radius:8px}.aemet-account-top h2{font:800 23px/1.2 Manrope,sans-serif;letter-spacing:-.04em;margin:17px 0 7px;color:#fff}.aemet-account-top p{font:400 12px/1.65 "DM Sans",sans-serif;color:#d2e5f5;margin:0}.aemet-account-body{padding:20px 24px 23px}.aemet-account-benefits{display:grid;gap:10px;margin:0 0 19px;padding:0;list-style:none}.aemet-account-benefits li{display:flex;gap:9px;align-items:flex-start;color:#425d77;font-size:11px;line-height:1.5}.aemet-account-benefits i{color:#1686c8;margin-top:2px}.aemet-account-primary{display:flex;width:100%;justify-content:center;align-items:center;gap:9px;padding:13px 15px;border:0;border-radius:10px;background:#087fc0;color:#fff;text-decoration:none;font:850 12px "DM Sans",sans-serif;box-shadow:0 8px 18px #087fc02a}.aemet-account-primary:hover{background:#066da8}.aemet-account-later{display:block;margin:13px auto 0;border:0;background:transparent;color:#7b8da0;font:700 10px "DM Sans",sans-serif;cursor:pointer}.aemet-account-close{position:absolute;right:14px;top:14px;width:30px;height:30px;border:1px solid #ffffff44;border-radius:50%;background:#ffffff15;color:#fff;font-size:18px;cursor:pointer}.aemet-account-note{margin:13px 0 0;text-align:center;color:#8796a6;font-size:9px;line-height:1.5}.aemet-account-signin{display:block;text-align:center;margin-top:14px;color:#1769ad;font-size:10px;font-weight:800;text-decoration:none}.aemet-account-signin:hover{text-decoration:underline}.client-login-link.is-dashboard{background:#e8f4ff;border-color:#b9d9f5;color:#075eaa!important}';
 document.head.appendChild(css);
 const overlay=document.createElement('div');overlay.className='aemet-account-overlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','aemetAccountTitle');
 overlay.innerHTML='<section class="aemet-account-card"><div class="aemet-account-top"><button class="aemet-account-close" type="button" aria-label="Close">×</button><div class="aemet-account-brand"><img src="'+logo+'" alt=""> AEMET CLIENT WORKSPACE</div><h2 id="aemetAccountTitle">Your projects deserve one home.</h2><p>Create your free AEmet account and keep your business requests, quotations and project progress together.</p></div><div class="aemet-account-body"><ul class="aemet-account-benefits"><li><i class="fa-solid fa-circle-check"></i><span>Keep track of your project progress and website links.</span></li><li><i class="fa-solid fa-circle-check"></i><span>Send requests and continue private conversations with our team.</span></li><li><i class="fa-solid fa-circle-check"></i><span>Receive important updates in one organised workspace.</span></li></ul><a class="aemet-account-primary" href="/client-login.html?mode=register">Create my free account <i class="fa-solid fa-arrow-right"></i></a><a class="aemet-account-signin" href="/client-login.html">Already have an account? Sign in</a><button type="button" class="aemet-account-later">Maybe later — continue browsing</button><p class="aemet-account-note">No payment required to create an account. You can still request a quote without registering.</p></div></section>';
 document.body.appendChild(overlay);
 const close=()=>{overlay.classList.remove('open');try{localStorage.setItem(key,String(Date.now()+7*24*60*60*1000));}catch(error){}setTimeout(()=>overlay.remove(),240);};
 overlay.querySelector('.aemet-account-close').addEventListener('click',close);
 overlay.querySelector('.aemet-account-later').addEventListener('click',close);
 overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
 overlay.querySelector('.aemet-account-primary').addEventListener('click',()=>{try{localStorage.setItem(key,String(Date.now()+30*24*60*60*1000));}catch(error){}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.contains(overlay))close();});
 setTimeout(()=>{if(document.body.contains(overlay)){overlay.classList.add('open');overlay.querySelector('.aemet-account-close').focus();}},10000);
})();

})();