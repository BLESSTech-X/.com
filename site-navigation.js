(()=>{'use strict';
const isHome=location.pathname==='/'||location.pathname.endsWith('/index.html')&& !location.pathname.includes('/services/');
const logo='https://i.ibb.co/q3tBYPWT/IMG-20261127-WA2531.jpg';
const headerMarkup='<header id="siteHeader" class="site-header"><div class="container header-inner"><a href="/" class="logo" aria-label="AEmet Systems home"><img id="logoImg" src="'+logo+'" alt="AEmet Systems Logo" width="40" height="40"><span class="logo-text">AEmet Systems</span></a><nav class="nav-links" id="navLinks" aria-label="Main navigation"><a href="/#services">Services</a><a href="/tools/index.html"><i class="fas fa-tools"></i> Free Tools</a><a href="/portfolio.html">Portfolio</a><a href="/process.html">How We Work</a><a href="/blog.html">Blog</a><a href="/faq.html">FAQ</a><a href="/about.html">About</a><a href="/contact.html" class="nav-cta">Get a Quote</a></nav><div class="header-actions"><a href="https://wa.me/260979603741" class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> Chat</a><button class="mobile-toggle" id="mobileToggle" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button></div></div></header>';
// The homepage owns the canonical navigation. Never replace or add another header there.
if(!document.getElementById('siteHeader')){const main=document.querySelector('main');if(main)main.insertAdjacentHTML('beforebegin',headerMarkup);else document.body.insertAdjacentHTML('afterbegin',headerMarkup)}
const header=document.getElementById('siteHeader');
if(header){
 const toggle=header.querySelector('#mobileToggle'),nav=header.querySelector('#navLinks');
 if(toggle&&nav&&!toggle.dataset.aemetBound){toggle.dataset.aemetBound='1';toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open))});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));document.addEventListener('click',e=>{if(!header.contains(e.target)){nav.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false')}})}
}
const existingBottom=Array.from(document.querySelectorAll('nav,[role="navigation"],footer')).some(el=>{const cls=String(el.className||'').toLowerCase();const id=String(el.id||'').toLowerCase();return /bottom|mobile.*nav|tabbar|tab-bar/.test(cls+' '+id)});
if(!isHome&&!existingBottom&&!document.querySelector('.aemet-bottom-nav')){
 const links=[['Home','/','⌂'],['Services','/#services','▤'],['Portfolio','/portfolio.html','▧'],['Free Tools','/tools/index.html','✳'],['Menu','#menu','☰']];
 const bottom=document.createElement('nav');bottom.className='aemet-bottom-nav';bottom.setAttribute('aria-label','Quick navigation');
 bottom.innerHTML=links.map(x=>'<a href="'+x[1]+'" '+(x[0]==='Menu'?'id="aemetBottomMenu"':'')+'><span class="nav-symbol">'+x[2]+'</span><span>'+x[0]+'</span></a>').join('');
 document.body.appendChild(bottom);
 const menuButton=document.getElementById('aemetBottomMenu');if(menuButton)menuButton.addEventListener('click',e=>{e.preventDefault();const toggle=document.getElementById('mobileToggle');if(toggle)toggle.click();else location.href='/#services'});
}
})();