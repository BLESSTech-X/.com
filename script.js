'use strict';
let SITE_DATA = null;

document.addEventListener('DOMContentLoaded', () => {
  fetch('./data.json')
    .then(r => { if (!r.ok) throw new Error('data.json load failed'); return r.json(); })
    .then(data => { SITE_DATA = data; buildSite(data); })
    .catch(err => {
      console.error('AEmet Systems: homepage content could not be loaded', err);
      const message = '<div class="content-load-error" role="status"><strong>We could not load this section just now.</strong><p>Please refresh the page. If you need help immediately, contact us on WhatsApp.</p><a href="https://wa.me/260979603741" target="_blank" rel="noopener">Contact us on WhatsApp <span aria-hidden="true">↗</span></a></div>';
      ['servicesGrid', 'portfolioGrid'].forEach(id => {
        const grid = document.getElementById(id);
        if (grid && !grid.children.length) grid.innerHTML = message;
      });
    });
});

function buildSite(d) {
  applySiteInfo(d.site);
  applyHomepageContent(d.homepage, d.visuals);
  renderAnnouncement(d.announcement);
  renderStats(d.stats);
  renderServices(d.services);
  renderToolsTeaser(d.tools_categories, d.tools);
  renderProcess(d.process_steps);
  renderPortfolio(d.portfolio);
  renderTestimonials(d.testimonials);
  renderFAQ(d.faqs);
  renderTeam(d.team);
  renderContact(d.site);
  initHeroRotator(d.homepage?.hero_rotator);
  initServiceSearch();
  initMobileMenu();
  initCalcTabs();
  initForms(d.site);
  initSlider();
  initHeaderScroll();
  initModalClose();
  handleServiceDeepLink();
  window.addEventListener('hashchange', handleServiceDeepLink);
}

/* ── SITE INFO ── */
function applySiteInfo(site) {
  if (!site) return;
  const l = document.getElementById('logoImg');
  const f = document.getElementById('footerLogo');
  const name = String(site.name || 'AEmet Systems');
  if (l) { l.src = site.logo || ''; l.alt = name + ' Logo'; }
  if (f) { f.src = site.logo || ''; f.alt = name + ' Logo'; }
  document.querySelectorAll('.logo-text, .btx-footer-logo span').forEach(el => { el.textContent = name; });
}

/* ── EDITABLE HOMEPAGE COPY ── */
function applyHomepageContent(home, visuals) {
 if(!home)return;
 const setText=(selector,value)=>{const el=document.querySelector(selector);if(el&&typeof value==='string'&&value.trim())el.textContent=value;};
 const setLink=(selector,value)=>{const el=document.querySelector(selector);if(!el||typeof value!=='string'||!value.trim())return;const target=value.trim();if(/^(https?:\/\/|\/|#|[a-z0-9_.-]+\.html(?:[?#].*)?$|[a-z0-9_./-]+\/?(?:[?#].*)?$)/i.test(target))el.setAttribute('href',target);};
 const setButtonLabel=(selector,value)=>{const el=document.querySelector(selector);if(!el||typeof value!=='string'||!value.trim())return;const icon=el.querySelector('i,svg');el.textContent='';if(icon)el.appendChild(icon);el.appendChild(document.createTextNode(' '+value));};
 const setImage=(selector,value)=>{const el=document.querySelector(selector);if(!el||!el.matches('img')||typeof value!=='string'||!value.trim())return;if(/^https?:\/\//i.test(value.trim())||value.trim().startsWith('/'))el.src=value.trim();};
 setText('.hero-badge',home.hero_badge);setText('.hero-content h1',home.hero_title);setText('.hero-desc',home.hero_description);setText('#heroSub',home.hero_subtitle);
 setButtonLabel('.hero-btns .btn-explore',home.hero_primary_cta);setLink('.hero-btns .btn-explore',home.hero_primary_cta_link);setButtonLabel('.hero-btns .btn-whatsapp',home.hero_secondary_cta);setLink('.hero-btns .btn-whatsapp',home.hero_secondary_cta_link);
 setText('#services .section-title',home.services_title);setText('#services .section-sub',home.services_subtitle);setText('#portfolio .section-title',home.portfolio_title);setText('#portfolio .section-sub',home.portfolio_subtitle);setButtonLabel('.section-action-row a',home.portfolio_cta_text);setLink('.section-action-row a',home.portfolio_cta_link);
 setText('.feature-preview-tools .feature-eyebrow',home.tools_eyebrow);setText('.feature-preview-tools .section-title',home.tools_title);setText('.feature-preview-tools .section-sub',home.tools_subtitle);setButtonLabel('.feature-preview-tools > .btn',home.tools_cta_text);setLink('.feature-preview-tools > .btn',home.tools_cta_link);
 setText('.feature-preview-calculator .feature-eyebrow',home.calculator_eyebrow);setText('.feature-preview-calculator .section-title',home.calculator_title);setText('.feature-preview-calculator .section-sub',home.calculator_subtitle);setButtonLabel('.feature-preview-calculator > .btn',home.calculator_cta_text);setLink('.feature-preview-calculator > .btn',home.calculator_cta_link);
 setText('.process-preview-copy .feature-eyebrow',home.process_eyebrow);setText('.process-preview-copy .section-title',home.process_title);setText('.process-preview-copy .section-sub',home.process_subtitle);setButtonLabel('.process-inline-cta',home.process_cta_text);setLink('.process-inline-cta',home.process_cta_link);
 setText('.compact-trust-panel .feature-eyebrow',home.trust_eyebrow);setText('.compact-trust-panel h2',home.trust_title);setText('.compact-trust-panel p',home.trust_subtitle);setButtonLabel('.compact-trust-panel > a',home.trust_cta_text);setLink('.compact-trust-panel > a',home.trust_cta_link);
 setText('.customer-feedback-heading .feature-eyebrow',home.testimonials_eyebrow);setText('.customer-feedback-heading .section-title',home.testimonials_title);setText('.customer-feedback-heading .section-sub',home.testimonials_subtitle);
 setText('.mini-page-link .feature-eyebrow',home.faq_eyebrow);setText('.mini-page-link .section-title',home.faq_title);setText('.mini-page-link .section-sub',home.faq_subtitle);setButtonLabel('.mini-page-link > a',home.faq_cta_text);setLink('.mini-page-link > a',home.faq_cta_link);
 setText('.btx-founder-copy .feature-eyebrow',home.about_eyebrow);setText('.btx-founder-copy h2',home.about_title);setText('.btx-founder-copy > p',home.about_description);setText('.btx-founder-identity strong',home.founder_name);setText('.btx-founder-identity span',home.founder_role);setButtonLabel('.btx-founder-copy > a',home.about_cta_text);setLink('.btx-founder-copy > a',home.about_cta_link);
 setText('.home-contact-cta .feature-eyebrow',home.contact_eyebrow);setText('.home-contact-cta h2',home.contact_title);setText('.home-contact-cta p',home.contact_description);setButtonLabel('.home-contact-actions a:first-child',home.contact_primary_cta);setLink('.home-contact-actions a:first-child',home.contact_primary_link);setButtonLabel('.home-contact-actions a:nth-child(2)',home.contact_secondary_cta);setLink('.home-contact-actions a:nth-child(2)',home.contact_secondary_link);
 const v=visuals||{};setImage('.feature-preview-tools .feature-preview-visual img',v.tools_image);setImage('.feature-preview-calculator .feature-preview-visual img',v.calculator_image);setImage('.process-preview-image',v.process_image);setImage('.compact-trust-panel .feature-preview-visual img',v.trust_image);setImage('.mini-page-link .mini-preview-image',v.faq_image);setImage('.btx-founder-visual img',v.about_image);setImage('.contact-visual img',v.contact_image);
}
/* ── ANNOUNCEMENT ── */
function renderAnnouncement(ann) {
  const toast = document.getElementById('announcementToast');
  if (!toast) return;
  if (!ann || !ann.active) {
    toast.hidden = true;
    return;
  }

  const cta = document.getElementById('announcementCta');
  if (cta) cta.href = ann.cta_link || '#contact';

  // A manual close suppresses the offer for the rest of this browser session.
  try {
    if (sessionStorage.getItem('btxOfferToastClosed') === '1') return;
  } catch (_) {}

  window.setTimeout(() => {
    if (toast.hidden) {
      toast.hidden = false;
      requestAnimationFrame(() => toast.classList.add('is-visible'));
      const progress = document.getElementById('offerToastProgress');
      if (progress) {
        progress.style.animation = 'none';
        void progress.offsetWidth;
        progress.style.animation = 'offerToastCountdown 6s linear forwards';
      }
      window.setTimeout(() => closeAnnouncement(false), 6000);
    }
  }, 1000);
}

function closeAnnouncement(manual = false) {
  const toast = document.getElementById('announcementToast');
  if (!toast || toast.hidden) return;
  if (manual) {
    try { sessionStorage.setItem('btxOfferToastClosed', '1'); } catch (_) {}
  }
  toast.classList.remove('is-visible');
  toast.classList.add('is-leaving');
  window.setTimeout(() => {
    toast.hidden = true;
    toast.classList.remove('is-leaving');
  }, 400);
}

/* ── STATS ── */
function renderStats(stats) {
  const g = document.getElementById('statsGrid');
  if (!g) return;
  g.innerHTML = stats.map(s => `<div class="stat-item"><div class="stat-val">${s.value}</div><div class="stat-lbl">${s.label}</div></div>`).join('');
}

/* ── HERO ROTATOR ── */
function initHeroRotator(customTexts) {
  const texts = Array.isArray(customTexts) && customTexts.filter(t => typeof t === 'string' && t.trim()).length
    ? customTexts.filter(t => typeof t === 'string' && t.trim())
    : ['Professional Websites & E-commerce for Zambia','Useful digital tools for work and business','Mobile-friendly websites for growing businesses'];
  const el = document.getElementById('heroSub');
  if (!el) return;
  let i = 0;
  el.textContent = texts[0];
  el.style.transition = 'opacity .3s ease';
  setInterval(() => {
    el.style.opacity = '0';
    setTimeout(() => { i = (i + 1) % texts.length; el.textContent = texts[i]; el.style.opacity = '1'; }, 300);
  }, 3500);
}

/* ── SERVICES ── */
function renderServices(services) {
  const g = document.getElementById('servicesGrid');
  if (!g) return;
  const visibleServices = (services || []).filter(s => s.published !== false).sort((a,b) => (a.sort_order ?? 100) - (b.sort_order ?? 100));
  const brandLogo = SITE_DATA?.site?.logo || '';
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  g.innerHTML = visibleServices.map(s => {
    const id = safe(s.id);
    const title = safe(s.title);
    const description = safe(s.description);
    const price = safe(s.price || 'Ask for a quote');
    const image = safe(s.image || brandLogo);
    const category = safe(s.category || 'all');
    const badge = s.badge ? safe(s.badge) : 'Digital service';
    const shareUrl = new URL('services/' + encodeURIComponent(s.id) + '/', location.href).href;
    const waMessage = encodeURIComponent('Hello AEmet Systems! I am interested in: ' + s.title + '. Please tell me what is included and how to get started.');
    return `
    <article class="service-card service-post-card" data-category="${category}" data-search="${(String(s.title||'')+' '+String(s.description||'')).toLowerCase().replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">
      <div class="service-post-head">
        <img class="service-post-avatar" src="${safe(brandLogo)}" alt="AEmet Systems" loading="lazy">
        <div class="service-post-author"><strong>AEmet Systems</strong><small><i class="fas fa-check-circle" aria-hidden="true"></i> Digital solutions · Zambia</small></div>
        <span class="service-post-tag">${badge}</span>
      </div>
      <div class="service-post-copy">
        <h3>${title}</h3>
        <p>${description}</p>
      </div>
      <a class="service-post-image-link" href="/services/${encodeURIComponent(s.id)}/" aria-label="View details for ${title}">
        <img class="service-post-image" src="${image}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='${safe(brandLogo)}';">
      </a>
      <div class="service-post-offer">
        <div><span class="service-post-price-label">STARTING PRICE</span><div class="service-price">${price}</div></div>
        <a class="service-post-details" href="/services/${encodeURIComponent(s.id)}/">Details <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
      </div>
      <div class="service-post-actions" aria-label="Share this service">
        <button type="button" onclick="shareService('${id}')" aria-label="Share ${title}" title="Share service"><i class="fas fa-share-nodes" aria-hidden="true"></i><span>Share</span></button>
        <a href="https://wa.me/260979603741?text=${waMessage}" target="_blank" rel="noopener noreferrer" aria-label="Ask about ${title} on WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i><span>WhatsApp</span></a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Share ${title} on Facebook"><i class="fab fa-facebook" aria-hidden="true"></i><span>Facebook</span></a>
        <button type="button" onclick="copyServiceLink('${id}')" aria-label="Copy link for ${title}" title="Copy service link"><i class="fas fa-link" aria-hidden="true"></i><span>Copy link</span></button>
      </div>
      <div class="service-post-cta">
        <button class="btn btn-primary btn-sm" type="button" onclick="quoteService('${esc(s.title)}','${esc(s.price || 'Quote requested')}')"><i class="fas fa-comment-dots" aria-hidden="true"></i> Request a Quote</button>
      </div>
    </article>`;
  }).join('');
}
function serviceShareUrl(id) {
  return new URL('services/' + encodeURIComponent(id) + '/', location.href).href;
}
async function copyServiceLink(id) {
  const s = (SITE_DATA?.services || []).find(x => x.id === id);
  if (!s) return;
  const url = serviceShareUrl(id);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      showServiceNotice('Service link copied — ready to share.');
    } else {
      window.prompt('Copy this service link:', url);
    }
  } catch (_) {
    window.prompt('Copy this service link:', url);
  }
}
function showServiceNotice(message) {
  let notice = document.getElementById('serviceShareNotice');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'serviceShareNotice';
    notice.className = 'service-share-notice';
    notice.setAttribute('role', 'status');
    notice.setAttribute('aria-live', 'polite');
    document.body.appendChild(notice);
  }
  notice.textContent = message;
  notice.classList.add('is-visible');
  clearTimeout(notice._hideTimer);
  notice._hideTimer = setTimeout(() => notice.classList.remove('is-visible'), 2600);
}
function initServiceSearch() {
  const input = document.getElementById('serviceSearch');
  if (!input) return;
  document.getElementById('filterPills').addEventListener('click', e => {
    const p = e.target.closest('.pill'); if (!p) return;
    document.querySelectorAll('#filterPills .pill').forEach(x => x.classList.remove('active'));
    p.classList.add('active'); applyServiceFilter();
  });
  input.addEventListener('input', applyServiceFilter);
}
function applyServiceFilter() {
  const term = (document.getElementById('serviceSearch').value || '').toLowerCase();
  const cat = (document.querySelector('#filterPills .pill.active') || {}).dataset?.filter || 'all';
  document.querySelectorAll('.service-card').forEach(c => {
    c.style.display = (cat === 'all' || c.dataset.category === cat) && (!term || c.dataset.search.includes(term)) ? '' : 'none';
  });
}
function openServiceModal(id, fromHash = false) {
  if (!SITE_DATA) return;
  const s = (SITE_DATA.services || []).find(x => x.id === id && x.published !== false);
  if (!s) return;
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const details = (s.long_description || '').trim().split(/\n{2,}/).filter(Boolean).map(p => '<p>' + safe(p).replace(/\n/g,'<br>') + '</p>').join('');
  const gallery = (s.gallery || []).filter(img => typeof img === 'string' && img.trim()).map(img => {
    const src = safe(img);
    return '<a class="service-gallery-item" href="' + src + '" target="_blank" rel="noopener"><img src="' + src + '" alt="' + safe(s.title) + ' example" loading="lazy"></a>';
  }).join('');
  const demos = (s.demo_links || []).filter(d => d && d.url && /^https?:\/\//i.test(d.url)).map(d =>
    '<a class="btn btn-outline btn-sm" href="' + safe(d.url) + '" target="_blank" rel="noopener"><i class="fas fa-external-link-alt"></i> ' + safe(d.label || d.type || 'View sample') + '</a>'
  ).join('');
  document.getElementById('serviceModalContent').innerHTML = `
    <div class="modal-header"><h2>${safe(s.title)} ${safe(s.badge||'')}</h2><p>${safe(s.description||'')}</p></div>
    <div class="modal-body service-detail-body">
      <div class="service-price" style="font-size:1.2rem;margin-bottom:18px">${safe(s.price||'Contact us for pricing')}</div>
      ${details ? '<div class="service-long-description">' + details + '</div>' : ''}
      ${s.delivery_time ? '<p class="service-meta"><strong>Turnaround:</strong> ' + safe(s.delivery_time) + '</p>' : ''}
      ${s.best_for ? '<p class="service-meta"><strong>Best for:</strong> ' + safe(s.best_for) + '</p>' : ''}
      ${(s.features||[]).length ? '<h4 class="service-detail-heading">What is included</h4><div class="modal-features">' + s.features.map(f=>'<div class="modal-feature"><i class="fas fa-check-circle"></i>' + safe(f) + '</div>').join('') + '</div>' : ''}
      ${gallery ? '<h4 class="service-detail-heading">Gallery & examples</h4><div class="modal-gallery service-gallery-grid">' + gallery + '</div>' : ''}
      ${demos ? '<h4 class="service-detail-heading">Explore sample work</h4><div class="service-demo-links">' + demos + '</div>' : ''}
      <div class="modal-actions service-detail-actions">
        <button class="btn btn-danger" onclick="quoteService('${esc(s.title)}','${esc(s.price||'Quote requested')}')"><i class="fab fa-whatsapp"></i> Request this service</button>
        <button class="btn btn-outline" onclick="shareService('${safe(s.id)}')"><i class="fas fa-share-alt"></i> Share service</button>
        <button class="btn btn-outline" onclick="closeModal('serviceModal')">Close</button>
      </div>
    </div>`;
  if (!fromHash && location.hash !== '#service=' + encodeURIComponent(id)) history.replaceState(null, '', '#service=' + encodeURIComponent(id));
  openModal('serviceModal');
}
async function shareService(id) {
  const s = (SITE_DATA?.services || []).find(x => x.id === id);
  if (!s) return;
  const url = location.origin + '/services/' + encodeURIComponent(id) + '/';
  const payload = { title: s.title + ' | AEmet Systems', text: s.description || 'Explore this AEmet Systems service.', url };
  try {
    if (navigator.share) await navigator.share(payload);
    else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); alert('Service link copied. You can now share it.'); }
    else { window.prompt('Copy this service link:', url); }
  } catch (e) { if (e?.name !== 'AbortError') window.prompt('Copy this service link:', url); }
}
function handleServiceDeepLink() {
  const match = location.hash.match(/^#service=(.+)$/);
  if (match) openServiceModal(decodeURIComponent(match[1]), true);
  else if (document.getElementById('serviceModal')?.classList.contains('open')) closeModal('serviceModal');
}
function quoteService(name, price) {
  const cleanName = String(name || 'a digital service').trim();
  const cleanPrice = String(price || 'Please advise on pricing').trim();
  const message = [
    'Hello AEmet Systems! I would like to discuss this service:',
    '',
    'Service: ' + cleanName,
    'Starting price: ' + cleanPrice,
    '',
    'Business name:',
    'My name:',
    'Phone:',
    'Main goal / requirements:',
    'Preferred payment method:'
  ].join('\n');
  const phone = String(SITE_DATA?.site?.whatsapp || '260979603741').replace(/\D/g, '');
  const url = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message);
  window.open(url, '_blank', 'noopener,noreferrer');
}

/* ── TOOLS TEASER ── */
function renderToolsTeaser(categories, tools) {
  const g = document.getElementById('toolsTeaserGrid');
  if (!g) return;
  g.innerHTML = categories.map(cat => {
    const count = cat.tools.length;
    const example = tools.find(t => t.id === cat.tools[0]);
    return `
      <a href="tools/index.html#${cat.id}" class="tool-teaser-card">
        <span class="tool-teaser-icon">${cat.icon}</span>
        <div class="tool-teaser-title">${cat.title}</div>
        <div class="tool-teaser-desc">${cat.description}</div>
        <span class="tool-teaser-count">${count} tool${count>1?'s':''}</span>
      </a>`;
  }).join('');
}

/* ── PROCESS ── */
function renderProcess(steps) {
  const el = document.getElementById('processSteps');
  if (!el) return;
  el.innerHTML = steps.map(s => `
    <div class="process-step"><div class="step-num">${s.number}</div><h3>${s.title}</h3><p>${s.desc}</p></div>`).join('');
}

/* ── PORTFOLIO ── */
function renderPortfolio(items) {
  const g = document.getElementById('portfolioGrid');
  if (!g) return;
  g.innerHTML = items.map(item => `
    <article class="portfolio-card" data-category="${item.category}" data-project-id="${item.id}" role="button" tabindex="0" aria-label="View project: ${esc(item.title)}">
      <div class="portfolio-card-media">
        <img src="${item.image}" alt="${esc(item.title)} project preview" loading="lazy"/>
        <span class="portfolio-card-kicker"><i class="fas fa-layer-group"></i> ${esc(item.category || 'Digital project')}</span>
        <span class="portfolio-card-open" aria-hidden="true"><i class="fas fa-arrow-up-right-from-square"></i></span>
      </div>
      <div class="portfolio-card-body">
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.description)}</p>
        <div class="tag-row">${(item.tags || []).slice(0,3).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
        <div class="portfolio-card-footer">
          <span>${item.verified_results === true ? '<i class="fas fa-circle-check"></i> Verified results' : '<i class="fas fa-display"></i> Project demonstration'}</span>
          <span class="portfolio-card-link">Explore project <i class="fas fa-arrow-right"></i></span>
        </div>
      </div>
    </article>`).join('');

  const carousel = g.closest('.portfolio-carousel');
  const scrollByCard = direction => {
    if (!g) return;
    const card = g.querySelector('.portfolio-card');
    const amount = card ? card.getBoundingClientRect().width + 18 : Math.max(260, g.clientWidth * .8);
    g.scrollBy({left: direction * amount, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  };
  carousel?.querySelector('.portfolio-prev')?.addEventListener('click', () => scrollByCard(-1));
  carousel?.querySelector('.portfolio-next')?.addEventListener('click', () => scrollByCard(1));

  g.addEventListener('click', e => {
    const card = e.target.closest('.portfolio-card');
    if (card) openPortfolioModal(card.dataset.projectId);
  });
  g.addEventListener('keydown', e => {
    const card = e.target.closest('.portfolio-card');
    if (card && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openPortfolioModal(card.dataset.projectId);
    }
  });

  const pills = document.getElementById('portfolioPills');
  if (pills && !pills.dataset.bound) {
    pills.dataset.bound = 'true';
    pills.addEventListener('click', e => {
      const p = e.target.closest('.pill');
      if (!p || !p.dataset.pf) return;
      pills.querySelectorAll('.pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      const cat = p.dataset.pf;
      g.querySelectorAll('.portfolio-card').forEach(c => {
        c.hidden = !(cat === 'all' || c.dataset.category === cat);
      });
      g.scrollTo({left:0,behavior:'auto'});
    });
  }
}

function openPortfolioModal(id) {
  if (!SITE_DATA) return;
  const item = SITE_DATA.portfolio.find(x => x.id === id);
  if (!item) return;
  const content = document.getElementById('portfolioModalContent');
  const category = String(item.category || 'Digital project').replace(/[-_]/g,' ');
  const gallery = [item.image, item.before, item.after].filter(Boolean)
    .filter((src,index,arr)=>arr.indexOf(src)===index);
  content.innerHTML = `
    <div class="portfolio-detail-hero">
      <img class="portfolio-detail-cover" src="${esc(item.image || '')}" alt="${esc(item.title)} project preview"/>
      <div class="portfolio-detail-shade"></div>
      <div class="portfolio-detail-heading">
        <span class="portfolio-detail-eyebrow"><i class="fas fa-sparkles"></i> PROJECT SHOWCASE · ${esc(category)}</span>
        <h2>${esc(item.title)}</h2>
        <p>${esc(item.description)}</p>
      </div>
      <button class="portfolio-detail-close" onclick="closeModal('portfolioModal')" aria-label="Close project details"><i class="fas fa-times"></i></button>
    </div>
    <div class="portfolio-detail-content">
      <div class="portfolio-detail-main">
        <div class="portfolio-detail-section-title"><span>01</span><div><h3>Project overview</h3><p>What this project is about</p></div></div>
        <p class="portfolio-detail-description">${esc(item.detail || item.description || 'Project details will be added soon.')}</p>
        <div class="portfolio-detail-tags">${(item.tags || []).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
        ${gallery.length > 1 ? `<div class="portfolio-detail-gallery"><h3>Visual highlights</h3><div class="portfolio-detail-gallery-grid">${gallery.map((src,index)=>`<figure><img src="${esc(src)}" alt="${esc(item.title)} visual ${index+1}" loading="lazy"/><figcaption>${index===0?'Project preview':index===1?'Before':'After'}</figcaption></figure>`).join('')}</div></div>` : ''}
      </div>
      <aside class="portfolio-detail-aside">
        <div class="portfolio-detail-status"><span class="status-dot"></span><div><strong>${item.verified_results === true ? 'Results verified' : 'Project demonstration'}</strong><small>${item.verified_results === true ? 'Evidence-backed outcomes' : 'Performance metrics are not published without verification'}</small></div></div>
        ${item.verified_results === true ? `<div class="cs-stats"><div class="cs-stat"><div class="cs-val">${esc(item.stats?.growth || '—')}</div><div class="cs-lbl">Verified growth</div></div><div class="cs-stat"><div class="cs-val">${esc(item.stats?.time || '—')}</div><div class="cs-lbl">Timeframe</div></div><div class="cs-stat"><div class="cs-val">${esc(item.stats?.reach || '—')}</div><div class="cs-lbl">Market reach</div></div></div>` : `<p class="cs-results-note">We share performance figures only when supporting evidence is available.</p>`}
        <div class="portfolio-detail-actions">
          ${item.live_url && item.live_url !== '#' ? `<a href="${esc(item.live_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary"><i class="fas fa-arrow-up-right-from-square"></i> View live project</a>` : ''}
          <button class="btn btn-primary" onclick="quoteService('Similar digital project','')"><i class="fab fa-whatsapp"></i> Discuss a similar project</button>
          <button class="btn btn-outline" onclick="closeModal('portfolioModal')">Back to portfolio</button>
        </div>
      </aside>
    </div>`;
  openModal('portfolioModal');
}

/* ── TESTIMONIALS ── */
function renderTestimonials(testimonials) {
  const s = document.getElementById('testimonialSlider');
  const d = document.getElementById('sliderDots');
  if (!s || !d) return;
  s.innerHTML = testimonials.map(t => `
    <div class="testimonial-card">
      <div class="testi-header">
        <img src="${t.avatar}" alt="${t.name}" loading="lazy"/>
        <div><h4>${t.name}</h4><p>${t.role}</p></div>
      </div>
      <div class="testi-stars">${'★'.repeat(t.rating)}${'☆'.repeat(5-t.rating)}</div>
      <p class="testi-text">"${t.text}"</p>
    </div>`).join('');
  d.innerHTML = testimonials.map((_,i) => `<button class="dot${i===0?' active':''}" onclick="goSlide(${i})" aria-label="Slide ${i+1}"></button>`).join('');
}
function initSlider() {
  window._slide = 0;
  setInterval(() => {
    const s = document.getElementById('testimonialSlider'); if (!s) return;
    window._slide = (window._slide + 1) % s.children.length;
    goSlide(window._slide);
  }, 5000);
}
function goSlide(i) {
  const s = document.getElementById('testimonialSlider'); if (!s) return;
  s.style.transform = `translateX(-${i*100}%)`;
  window._slide = i;
  document.querySelectorAll('.dot').forEach((d,j) => d.classList.toggle('active', j===i));
}

/* ── FAQ ── */
function renderFAQ(faqs) {
  const l = document.getElementById('faqList'); if (!l) return;
  l.innerHTML = faqs.map((f,i) => `
    <div class="faq-item">
      <button class="faq-q" aria-expanded="false" onclick="toggleFAQ(this,'faq-a-${i}')">
        <span>${f.q}</span><i class="fas fa-chevron-down"></i>
      </button>
      <div class="faq-a" id="faq-a-${i}">${f.a}</div>
    </div>`).join('');
}
function toggleFAQ(btn, aid) {
  const a = document.getElementById(aid);
  const open = btn.getAttribute('aria-expanded') === 'true';
  document.querySelectorAll('.faq-q').forEach(b => b.setAttribute('aria-expanded','false'));
  document.querySelectorAll('.faq-a').forEach(x => x.classList.remove('open'));
  if (!open) { btn.setAttribute('aria-expanded','true'); a.classList.add('open'); }
}

/* ── TEAM ── */
function renderTeam(team) {
  const g = document.getElementById('teamGrid'); if (!g) return;
  g.innerHTML = team.map(m => `
    <div class="team-card">
      <div class="team-card-header">
        <img src="${m.avatar}" alt="${m.name}" loading="lazy"/>
        <div><h4>${m.name}</h4><p>${m.role}</p></div>
      </div>
      <div class="skill-tags">${m.skills.map(s=>`<span class="skill-tag">${s}</span>`).join('')}</div>
      <p style="font-size:.85rem;color:var(--muted);margin-bottom:10px">${m.bio}</p>
      <blockquote>"${m.quote}"</blockquote>
    </div>`).join('');
}

/* ── CONTACT ── */
function renderContact(site) {
  const ci = document.getElementById('contactItems');
  if (ci) {
    ci.innerHTML = `
      <div class="contact-item">
        <div class="contact-icon"><i class="fas fa-phone"></i></div>
        <div><strong style="color:white">Phone / WhatsApp</strong><br/><a href="tel:${site.phone}">${site.phone}</a></div>
      </div>
      <div class="contact-item">
        <div class="contact-icon"><i class="fas fa-envelope"></i></div>
        <div><strong style="color:white">Email</strong><br/><a href="mailto:${site.email}">${site.email}</a></div>
      </div>
      <div class="contact-item">
        <div class="contact-icon"><i class="fas fa-map-marker-alt"></i></div>
        <div><strong style="color:white">Location</strong><br/><span>${site.location}</span></div>
      </div>`;
  }
  const sr = document.getElementById('socialRow');
  if (sr && site.socials) {
    const icons = {facebook:'fab fa-facebook-f',instagram:'fab fa-instagram',tiktok:'fab fa-tiktok',twitter:'fab fa-x-twitter',youtube:'fab fa-youtube'};
    sr.innerHTML = Object.entries(site.socials).map(([k,v]) => icons[k] ? `<a href="${v}" target="_blank" rel="noopener" class="social-icon" aria-label="${k}"><i class="${icons[k]}"></i></a>` : '').join('');
  }
}

/* ── CALCULATOR ── */
function initCalcTabs() {
  document.querySelectorAll('.calc-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.calc-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.calc-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('panel' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1)).classList.add('active');
    });
  });
}
function fmt(n) { return 'ZMW ' + Number(n).toLocaleString('en-ZM', {minimumFractionDigits:2,maximumFractionDigits:2}); }
function calcROI() {
  const cost = parseFloat(document.getElementById('roiCost').value) || 0;
  const clients = parseFloat(document.getElementById('roiClients').value) || 0;
  const value = parseFloat(document.getElementById('roiValue').value) || 0;
  const monthly = clients * value;
  const yearly = monthly * 12;
  const roi = cost > 0 ? ((yearly - cost) / cost * 100).toFixed(0) : 0;
  const payback = monthly > 0 ? Math.ceil(cost / monthly) : '∞';
  const r = document.getElementById('roiResult');
  r.innerHTML = `
    <div class="calc-result-grid">
      <div class="calc-metric"><div class="metric-val">${fmt(monthly)}</div><div class="metric-lbl">Monthly Revenue</div></div>
      <div class="calc-metric"><div class="metric-val">${fmt(yearly)}</div><div class="metric-lbl">Yearly Revenue</div></div>
      <div class="calc-metric"><div class="metric-val">${roi}%</div><div class="metric-lbl">ROI</div></div>
      <div class="calc-metric"><div class="metric-val">${payback} mo</div><div class="metric-lbl">Payback Period</div></div>
    </div>
    <p class="calc-summary">A ${fmt(cost)} investment could return ${fmt(yearly)} per year — a ${roi}% ROI with payback in ${payback} month(s).</p>`;
  r.classList.add('visible');
}
function calcEcom() {
  const spend = parseFloat(document.getElementById('ecomSpend').value) || 0;
  const sales = parseFloat(document.getElementById('ecomSales').value) || 0;
  const profit = parseFloat(document.getElementById('ecomProfit').value) || 0;
  const gross = sales * profit;
  const net = gross - spend;
  const roas = spend > 0 ? (gross / spend).toFixed(2) : '∞';
  const yearly = net * 12;
  const r = document.getElementById('ecomResult');
  r.innerHTML = `
    <div class="calc-result-grid">
      <div class="calc-metric"><div class="metric-val">${fmt(gross)}</div><div class="metric-lbl">Gross Profit</div></div>
      <div class="calc-metric"><div class="metric-val">${fmt(net)}</div><div class="metric-lbl">Net Profit</div></div>
      <div class="calc-metric"><div class="metric-val">${roas}x</div><div class="metric-lbl">ROAS</div></div>
      <div class="calc-metric"><div class="metric-val">${fmt(yearly)}</div><div class="metric-lbl">Yearly Projection</div></div>
    </div>
    <p class="calc-summary">Spending ${fmt(spend)}/month on ads, you net ${fmt(net)}/month — projecting ${fmt(yearly)} per year.</p>`;
  r.classList.add('visible');
}

/* ── FORMS ── */
function initForms(site) {
  const lf = document.getElementById('leadForm');
  if (lf) {
    lf.addEventListener('submit', e => {
      e.preventDefault();
      const name = lf.querySelector('[name=name]').value;
      const phone = lf.querySelector('[name=phone]').value;
      const msg = `Hello AEmet Systems! I want the Digital Success Checklist.%0A%0AName: ${encodeURIComponent(name)}%0APhone: ${encodeURIComponent(phone || 'not provided')}`;
      window.open(`https://wa.me/${site.whatsapp}?text=${msg}`, '_blank');
      document.getElementById('leadSuccess').style.display = 'block';
      lf.style.display = 'none';
    });
  }
  const cf = document.getElementById('contactForm');
  if (cf) {
    cf.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = cf.querySelector('button[type=submit]');
      const orig = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending…';
      btn.disabled = true;
      const name = cf.querySelector('[name=name]').value;
      const service = cf.querySelector('[name=service]').value;
      const message = cf.querySelector('[name=message]').value;
      const formId = (site.formspree_id || '').trim();

      // A placeholder ID is not a live endpoint. Route directly to WhatsApp
      // instead of sending visitors through a guaranteed failed network request.
      if (!formId || formId === 'YOUR_FORMSPREE_ID') {
        const waText = `Hello AEmet Systems!%0AName: ${encodeURIComponent(name)}%0AService: ${encodeURIComponent(service)}%0AMessage: ${encodeURIComponent(message)}`;
        window.open(`https://wa.me/${site.whatsapp}?text=${waText}`, '_blank');
        btn.innerHTML = orig; btn.disabled = false;
        return;
      }

      try {
        const fd = new FormData(cf);
        const res = await fetch(`https://formspree.io/f/${formId}`, { method:'POST', body:fd, headers:{Accept:'application/json'} });
        if (res.ok) {
          document.getElementById('contactSuccess').style.display = 'flex';
          cf.reset();
        } else throw new Error('Contact form request failed');
      } catch {
        const waText = `Hello AEmet Systems!%0AName: ${encodeURIComponent(name)}%0AService: ${encodeURIComponent(service)}%0AMessage: ${encodeURIComponent(message)}`;
        window.open(`https://wa.me/${site.whatsapp}?text=${waText}`, '_blank');
      } finally {
        btn.innerHTML = orig; btn.disabled = false;
      }
    });
  }
}

/* ── MOBILE MENU ── */
function initMobileMenu() {
  const toggle = document.getElementById('mobileToggle');
  const nav = document.getElementById('navLinks');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }));
  document.addEventListener('click', e => {
    if (!nav.contains(e.target) && !toggle.contains(e.target)) {
      nav.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ── HEADER SCROLL ── */
function initHeaderScroll() {
  const h = document.getElementById('siteHeader');
  window.addEventListener('scroll', () => {
    h.style.boxShadow = window.scrollY > 20 ? '0 4px 20px rgba(0,0,0,.12)' : '';
  }, { passive: true });
}

/* ── MODALS ── */
function openModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.add('open'); document.body.style.overflow = 'hidden'; }
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.remove('open'); document.body.style.overflow = ''; }
  if (id === 'serviceModal' && /^#service=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
}
function initModalClose() {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal('serviceModal');
      closeModal('portfolioModal');
    }
  });
  document.querySelectorAll('.modal-overlay').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m) closeModal(m.id); });
  });
}

/* ── HELPERS ── */
function esc(s) { return (s||'').replace(/'/g,"\\'"); }
