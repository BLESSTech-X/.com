'use strict';
let SITE_DATA = null;

document.addEventListener('DOMContentLoaded', () => {
  const appExperience = createAppExperienceShell();
  fetch('./data.json')
    .then(r => { if (!r.ok) throw new Error('data.json load failed'); return r.json(); })
    .then(data => { SITE_DATA = data; buildSite(data); finishAppExperience(appExperience, data.app_experience || {}); })
    .catch(err => {
      appExperience?.remove();
      console.error('AEmet Systems: homepage content could not be loaded', err);
      const message = '<div class="content-load-error" role="status"><strong>We could not load this section just now.</strong><p>Please refresh the page. If you need help immediately, contact us on WhatsApp.</p><a href="https://wa.me/260979603741" target="_blank" rel="noopener">Contact us on WhatsApp <span aria-hidden="true">↗</span></a></div>';
      ['servicesGrid', 'portfolioGrid'].forEach(id => {
        const grid = document.getElementById(id);
        if (grid && !grid.children.length) grid.innerHTML = message;
      });
    });
});


/* ── BRANDED APP EXPERIENCE ── */
function createAppExperienceShell() {
  const shell = document.createElement('div');
  shell.id = 'aemet-app-experience';
  shell.setAttribute('role','status');
  shell.setAttribute('aria-live','polite');
  shell.innerHTML = '<div class="aemet-app-experience-card"><img class="aemet-app-experience-logo" alt=""><strong class="aemet-app-experience-title">AEmet Systems</strong><span class="aemet-app-experience-subtitle">Loading your experience…</span><div class="aemet-app-loader aemet-loader-dots"><i></i><i></i><i></i></div></div>';
  const style = document.createElement('style');
  style.textContent = '#aemet-app-experience{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#07152d;color:#fff;opacity:1;visibility:visible;transition:opacity .35s ease,visibility .35s ease;font-family:inherit}#aemet-app-experience.is-hidden{opacity:0;visibility:hidden;pointer-events:none}#aemet-app-experience .aemet-app-experience-card{display:flex;align-items:center;flex-direction:column;gap:13px;text-align:center;padding:28px}#aemet-app-experience .aemet-app-experience-logo{width:76px;height:76px;object-fit:contain;border-radius:18px}#aemet-app-experience .aemet-app-experience-title{font-size:22px;letter-spacing:.02em}#aemet-app-experience .aemet-app-experience-subtitle{font-size:13px;opacity:.76}#aemet-app-experience .aemet-app-loader{margin-top:12px;color:#3b82f6}#aemet-app-experience .aemet-loader-dots{display:flex;gap:6px}#aemet-app-experience .aemet-loader-dots i{width:7px;height:7px;border-radius:50%;background:currentColor;animation:aemetDot .8s ease-in-out infinite alternate}#aemet-app-experience .aemet-loader-dots i:nth-child(2){animation-delay:.18s}#aemet-app-experience .aemet-loader-dots i:nth-child(3){animation-delay:.36s}#aemet-app-experience .aemet-loader-spinner{width:28px;height:28px;border:3px solid #ffffff35;border-top-color:currentColor;border-radius:50%;animation:aemetSpin .75s linear infinite}#aemet-app-experience .aemet-loader-bar{width:150px;height:4px;background:#ffffff30;border-radius:8px;overflow:hidden}#aemet-app-experience .aemet-loader-bar:after{content:"";display:block;width:42%;height:100%;background:currentColor;border-radius:8px;animation:aemetBar 1.1s ease-in-out infinite}#aemet-app-experience .aemet-skeleton-preview{display:flex;gap:6px;margin-top:5px}.aemet-skeleton-preview i{display:block;width:34px;height:7px;border-radius:6px;background:#ffffff25;animation:aemetPulse 1.2s ease-in-out infinite alternate}@keyframes aemetDot{to{transform:translateY(-6px);opacity:.45}}@keyframes aemetSpin{to{transform:rotate(360deg)}}@keyframes aemetBar{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}@keyframes aemetPulse{to{opacity:.35}}@media(prefers-reduced-motion:reduce){#aemet-app-experience *,#aemet-app-experience *:before{animation:none!important;transition:none!important}}';
  document.head.append(style);
  document.body.append(shell);
  return shell;
}
function finishAppExperience(shell, config) {
  if (!shell) return;
  const enabled = config.splash_enabled === true || config.loading_enabled !== false;
  if (!enabled) { shell.remove(); return; }
  const logo = shell.querySelector('.aemet-app-experience-logo');
  const title = shell.querySelector('.aemet-app-experience-title');
  const subtitle = shell.querySelector('.aemet-app-experience-subtitle');
  const loader = shell.querySelector('.aemet-app-loader');
  shell.style.background = /^#[0-9a-f]{6}$/i.test(config.splash_background||'') ? config.splash_background : '#07152d';
  shell.style.color = /^#[0-9a-f]{6}$/i.test(config.splash_text_color||'') ? config.splash_text_color : '#ffffff';
  logo.src = config.splash_logo || '';
  logo.hidden = !config.splash_logo;
  title.textContent = config.splash_title || 'AEmet Systems';
  subtitle.textContent = config.splash_subtitle || 'Loading your experience…';
  loader.style.color = /^#[0-9a-f]{6}$/i.test(config.loader_color||'') ? config.loader_color : '#3b82f6';
  loader.className = 'aemet-app-loader aemet-loader-' + (['dots','spinner','bar'].includes(config.loader_style) ? config.loader_style : 'dots');
  if (config.skeleton_enabled === true) {
    const skeleton = document.createElement('div');
    skeleton.className = 'aemet-skeleton-preview';
    skeleton.innerHTML = '<i></i><i></i><i></i>';
    loader.after(skeleton);
    if (config.skeleton_style === 'static') skeleton.querySelectorAll('i').forEach(el=>el.style.animation='none');
  }
  const duration = Math.max(300,Math.min(8000,Number(config.splash_duration_ms)||1200));
  window.setTimeout(()=>{shell.classList.add('is-hidden');window.setTimeout(()=>shell.remove(),400);},config.splash_enabled===true?duration:250);
}

function buildSite(d) {
  applySiteInfo(d.site);
  applyHomepageContent(d.homepage, d.visuals);
  renderAnnouncement(d.announcement);
  renderStats(d.stats);
  renderServices(d.services);
  renderProcess(d.process_steps);
  renderPortfolio(d.portfolio);
  renderTestimonials(d.testimonials);
  loadApprovedReviews();
  initReviewForm();
  renderFAQ(d.faqs);
  renderTeam(d.team);
  renderContact(d.site);
  initHeroRotator(d.homepage?.hero_rotator);
  initServiceSearch();
  // Shared site-navigation.js owns the mobile menu to prevent duplicate click handlers.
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
 setText('.feature-preview-calculator .feature-eyebrow',home.calculator_eyebrow);setText('.feature-preview-calculator .section-title',home.calculator_title);setText('.feature-preview-calculator .section-sub',home.calculator_subtitle);setButtonLabel('.feature-preview-calculator > .btn',home.calculator_cta_text);setLink('.feature-preview-calculator > .btn',home.calculator_cta_link);
 setText('.process-preview-copy .feature-eyebrow',home.process_eyebrow);setText('.process-preview-copy .section-title',home.process_title);setText('.process-preview-copy .section-sub',home.process_subtitle);setButtonLabel('.process-inline-cta',home.process_cta_text);setLink('.process-inline-cta',home.process_cta_link);
 setText('.compact-trust-panel .feature-eyebrow',home.trust_eyebrow);setText('.compact-trust-panel h2',home.trust_title);setText('.compact-trust-panel p',home.trust_subtitle);setButtonLabel('.compact-trust-panel > a',home.trust_cta_text);setLink('.compact-trust-panel > a',home.trust_cta_link);
 setText('.customer-feedback-heading .feature-eyebrow',home.testimonials_eyebrow);setText('.customer-feedback-heading .section-title',home.testimonials_title);setText('.customer-feedback-heading .section-sub',home.testimonials_subtitle);
 setText('.mini-page-link .feature-eyebrow',home.faq_eyebrow);setText('.mini-page-link .section-title',home.faq_title);setText('.mini-page-link .section-sub',home.faq_subtitle);setButtonLabel('.mini-page-link > a',home.faq_cta_text);setLink('.mini-page-link > a',home.faq_cta_link);
 setText('.btx-founder-copy .feature-eyebrow',home.about_eyebrow);setText('.btx-founder-copy h2',home.about_title);setText('.btx-founder-copy > p',home.about_description);setText('.btx-founder-identity strong',home.founder_name);setText('.btx-founder-identity span',home.founder_role);setButtonLabel('.btx-founder-copy > a',home.about_cta_text);setLink('.btx-founder-copy > a',home.about_cta_link);
 setText('.home-contact-cta .feature-eyebrow',home.contact_eyebrow);setText('.home-contact-cta h2',home.contact_title);setText('.home-contact-cta p',home.contact_description);setButtonLabel('.home-contact-actions a:first-child',home.contact_primary_cta);setLink('.home-contact-actions a:first-child',home.contact_primary_link);setButtonLabel('.home-contact-actions a:nth-child(2)',home.contact_secondary_cta);setLink('.home-contact-actions a:nth-child(2)',home.contact_secondary_link);
 const v=visuals||{};setImage('.feature-preview-calculator .feature-preview-visual img',v.calculator_image);setImage('.process-preview-image',v.process_image);setImage('.compact-trust-panel .feature-preview-visual img',v.trust_image);setImage('.mini-page-link .mini-preview-image',v.faq_image);setImage('.btx-founder-visual img',v.about_image);setImage('.contact-visual img',v.contact_image);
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
    : ['Professional Websites & E-commerce for Zambia','Digital systems that help businesses grow','Mobile-friendly websites for growing businesses'];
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
    const shareUrl = serviceShareUrl(s.id, s);
    const shareOffers = {"ecommerce-store":"Complete E-commerce Store — Launch an online shop with mobile payments and order management. Start from ZMW 650. Get started:","website-creation":"Professional Website — Turn visitors into enquiries with a fast, mobile-friendly website. Start from ZMW 450. Get yours:","ecommerce-add":"Add E-commerce to Existing Site — Accept online orders without rebuilding your website. Start from ZMW 400. Upgrade now:","logo-branding":"Logo & Brand Identity — Build a brand customers recognise and trust. Start from ZMW 150. Make your first impression count:","graphic-design":"Graphic Design — Get standout posters and visuals that make your offer impossible to miss. Enquire today:","business-setup":"Digital Business Setup — Get your brand, website and online presence set up together. Start from ZMW 150. Begin here:","social-media":"Social Media Management — Stop posting without a plan. Turn attention into customer enquiries. From ZMW 350/month. Get started:","seo":"SEO & Google Visibility — Help customers find you on Google when they need your service. Start from ZMW 250. Get visible:"};
     const waMessage = encodeURIComponent((shareOffers[s.id] || (s.title + ' — Get a practical digital solution that helps your business move forward. Enquire today:')) + '\n' + shareUrl);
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
      <a class="service-post-image-link" href="/service.html?id=${encodeURIComponent(s.id)}" aria-label="View details for ${title}">
        <img class="service-post-image" src="${image}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='${safe(brandLogo)}';">
      </a>
      <div class="service-post-offer">
        <div><span class="service-post-price-label">STARTING PRICE</span><div class="service-price">${price}</div></div>
        <a class="service-post-details" href="/service.html?id=${encodeURIComponent(s.id)}">Details <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
      </div>
      <div class="service-post-actions" aria-label="Share this service">
        <button type="button" onclick="shareService('${id}')" aria-label="Share ${title}" title="Share service"><i class="fas fa-share-nodes" aria-hidden="true"></i><span>Share</span></button>
        <a href="https://wa.me/?text=${waMessage}" target="_blank" rel="noopener noreferrer" aria-label="Share ${title} on WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i><span>WhatsApp</span></a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Share ${title} on Facebook"><i class="fab fa-facebook" aria-hidden="true"></i><span>Facebook</span></a>
        <button type="button" onclick="copyServiceLink('${id}')" aria-label="Copy link for ${title}" title="Copy service link"><i class="fas fa-link" aria-hidden="true"></i><span>Copy link</span></button>
      </div>
      <div class="service-post-cta">
        <button class="btn btn-primary btn-sm" type="button" onclick="quoteService('${esc(s.title)}','${esc(s.price || 'Quote requested')}','${id}')"><i class="fas fa-comment-dots" aria-hidden="true"></i> Request a Quote</button>
      </div>
    </article>`;
  }).join('');
}
function serviceShareVersion(service) {
  const source = [service?.image || '', ...(Array.isArray(service?.gallery) ? service.gallery : [])].join('|');
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) { hash ^= source.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0).toString(36);
}
function serviceShareUrl(id, service) {
  const url = new URL('/share/' + encodeURIComponent(id), location.origin);
  if (service) url.searchParams.set('v', serviceShareVersion(service));
  return url.href;
}
async function copyServiceLink(id) {
  const service = (SITE_DATA?.services || []).find(item => item && item.id === id);
  const url = serviceShareUrl(id, service);
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      copied = true;
    }
  } catch (_) {}
  if (!copied) {
    const field = document.createElement('textarea');
    field.value = url;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    field.style.pointerEvents = 'none';
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, field.value.length);
    try { copied = document.execCommand('copy'); } catch (_) {}
    field.remove();
  }
  if (copied) {
    showServiceNotice('Service preview link copied — ready to share.');
  } else {
    window.prompt('Copy this service preview link:', url);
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
        <button class="btn btn-danger" onclick="quoteService('${esc(s.title)}','${esc(s.price||'Quote requested')}','${safe(s.id)}')"><i class="fab fa-whatsapp"></i> Request this service</button>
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
  const url = serviceShareUrl(id, s);
  const shareOffers = {"ecommerce-store":"Complete E-commerce Store — Launch an online shop with mobile payments and order management. Start from ZMW 650. Get started:","website-creation":"Professional Website — Turn visitors into enquiries with a fast, mobile-friendly website. Start from ZMW 450. Get yours:","ecommerce-add":"Add E-commerce to Existing Site — Accept online orders without rebuilding your website. Start from ZMW 400. Upgrade now:","logo-branding":"Logo & Brand Identity — Build a brand customers recognise and trust. Start from ZMW 150. Make your first impression count:","graphic-design":"Graphic Design — Get standout posters and visuals that make your offer impossible to miss. Enquire today:","business-setup":"Digital Business Setup — Get your brand, website and online presence set up together. Start from ZMW 150. Begin here:","social-media":"Social Media Management — Stop posting without a plan. Turn attention into customer enquiries. From ZMW 350/month. Get started:","seo":"SEO & Google Visibility — Help customers find you on Google when they need your service. Start from ZMW 250. Get visible:"};
  const caption = shareOffers[s.id] || (s.title + ' — Get a practical digital solution that helps your business move forward. Enquire today:');
  const whatsappUrl = 'https://wa.me/?text=' + encodeURIComponent(caption + '\n' + url);
  try {
    if (navigator.share) await navigator.share({ title: s.title + ' | AEmet Systems', text: caption, url });
  } catch (e) {
    if (e?.name !== 'AbortError') window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }
}
function handleServiceDeepLink() {
  const match = location.hash.match(/^#service=(.+)$/);
  if (match) {
    const id = decodeURIComponent(match[1]);
    window.location.href = '/service.html?id=' + encodeURIComponent(id);
  }
}
function quoteService(name, price, serviceId) {
  const service=(SITE_DATA?.services||[]).find(s=>String(s.id)===String(serviceId))||{};
  const cleanName=String(service.title||name||"a digital service").trim();
  const cleanPrice=String(service.price||price||"Please advise on pricing").trim();
  const details=[service.long_description||service.description||"",...(Array.isArray(service.features)?service.features.map(x=>"Included: "+x):[]),service.delivery_time?"Typical turnaround: "+service.delivery_time:"",service.best_for?"Best for: "+service.best_for:""].filter(Boolean).join("\n\n");
  const params=new URLSearchParams({
    service:String(serviceId||"consultation"),service_name:cleanName,service_price:cleanPrice,
    service_image:String(service.image||""),service_description:String(service.description||""),
    service_details:details,service_features:(service.features||[]).slice(0,12).join(" • "),
    service_gallery:(service.gallery||[]).slice(0,6).join("|"),
    message:"I would like a quotation for "+cleanName+". Please review the selected service details and contact me to confirm the right scope.",
    entry_point:"service_quote",utm_source:"aemet_website",utm_medium:"service_cta",utm_campaign:"quote_request"
  });
  window.location.assign("/contact.html?"+params.toString());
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
  if (!id) return;
  // Project cards now open a shareable, full-page case study instead of a modal.
  window.location.href = '/portfolio.html?id=' + encodeURIComponent(id);
}

/* ── TESTIMONIALS ── */
function renderTestimonials(testimonials) {
  const slider=document.getElementById('testimonialSlider');
  if(!slider)return;
  slider.replaceChildren();
  (Array.isArray(testimonials)?testimonials:[]).forEach(item=>{
    const card=document.createElement('article');card.className='testimonial-card';
    const head=document.createElement('div');head.className='testi-header';
    const avatar=String(item.avatar||'');
    if(/^https:\/\/[^\s<>"']+$/i.test(avatar)||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)){
      const img=document.createElement('img');img.src=avatar;img.alt='Photo of '+String(item.name||'customer');img.loading='lazy';head.append(img);
    }else{const initials=document.createElement('span');initials.className='testi-avatar-fallback';initials.textContent=String(item.name||'A').trim().charAt(0).toUpperCase();head.append(initials);}
    const identity=document.createElement('div'),name=document.createElement('h4'),role=document.createElement('p');
    name.textContent=String(item.name||'Customer');role.textContent=String(item.role||'Customer');identity.append(name,role);head.append(identity);
    const stars=document.createElement('div');stars.className='testi-stars';stars.textContent='★'.repeat(Math.max(1,Math.min(5,Number(item.rating)||5)))+'☆'.repeat(5-Math.max(1,Math.min(5,Number(item.rating)||5)));
    const quote=document.createElement('p');quote.className='testi-text';quote.textContent='“'+String(item.text||'')+'”';
    card.append(head,stars,quote);slider.append(card);
  });
}
function initSlider(){
  const slider=document.getElementById('testimonialSlider');
  const previous=document.getElementById('testimonialPrev'),next=document.getElementById('testimonialNext');
  if(!slider||slider.dataset.controlsBound)return;slider.dataset.controlsBound='true';
  const move=direction=>{const card=slider.querySelector('.testimonial-card');const step=(card?.getBoundingClientRect().width||300)+18;slider.scrollBy({left:direction*step,behavior:'smooth'});};
  previous?.addEventListener('click',()=>move(-1));next?.addEventListener('click',()=>move(1));
}
async function loadApprovedReviews(){
  try{const response=await fetch('/api/reviews',{cache:'no-store'});if(!response.ok)return;const data=await response.json();if(Array.isArray(data.items)&&data.items.length){renderTestimonials([...(SITE_DATA?.testimonials||[]),...data.items]);}}
  catch(error){console.warn('Customer reviews could not be loaded.',error);}
}
function compressReviewPhoto(file){
 return new Promise((resolve,reject)=>{if(!file)return resolve('');if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5*1024*1024)return reject(new Error('Choose a JPG, PNG or WebP image under 5 MB.'));const reader=new FileReader();reader.onerror=()=>reject(new Error('The photo could not be read.'));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error('The selected photo is not valid.'));img.onload=()=>{const scale=Math.min(1,480/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);let data=canvas.toDataURL('image/jpeg',.72);if(data.length>440000)data=canvas.toDataURL('image/jpeg',.5);if(data.length>460000)return reject(new Error('Photo is too large after compression. Choose another image.'));resolve(data);};img.src=reader.result;};reader.readAsDataURL(file);});
}
function initReviewForm(){
 const form=document.getElementById('customerReviewForm');if(!form||form.dataset.bound)return;form.dataset.bound='true';
 const photo=form.querySelector('#reviewPhoto'),preview=form.querySelector('#reviewPhotoPreview'),status=form.querySelector('#reviewFormStatus');
 photo?.addEventListener('change',()=>{const file=photo.files?.[0];if(!file){preview.hidden=true;return;}const url=URL.createObjectURL(file);preview.src=url;preview.hidden=false;});
 form.querySelectorAll('[data-review-rating]').forEach(button=>button.addEventListener('click',()=>{form.querySelector('#reviewRating').value=button.dataset.reviewRating;form.querySelectorAll('[data-review-rating]').forEach(star=>{star.classList.toggle('selected',Number(star.dataset.reviewRating)<=Number(button.dataset.reviewRating));star.setAttribute('aria-pressed',String(Number(star.dataset.reviewRating)<=Number(button.dataset.reviewRating)));});}));
 form.addEventListener('submit',async event=>{event.preventDefault();const submit=form.querySelector('[type=submit]');submit.disabled=true;status.textContent='Sending your review…';try{const avatar=await compressReviewPhoto(photo?.files?.[0]);const payload={name:form.querySelector('#reviewName').value.trim(),rating:Number(form.querySelector('#reviewRating').value),text:form.querySelector('#reviewText').value.trim(),avatar,website:form.querySelector('#reviewWebsite').value};const response=await fetch('/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||'Your review could not be sent.');form.reset();preview.hidden=true;form.querySelectorAll('[data-review-rating]').forEach(star=>{star.classList.remove('selected');star.setAttribute('aria-pressed','false');});form.querySelector('#reviewRating').value='5';status.textContent=result.message||'Thank you! Your review is awaiting approval.';}catch(error){status.textContent=error.message||'Could not submit your review.';}finally{submit.disabled=false;}});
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
