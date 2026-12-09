'use strict';
(async function () {
  let data;
  try {
    const response = await fetch('./data.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load site content');
    data = await response.json();
  } catch (error) {
    console.error('AEmet Systems page content:', error);
    return;
  }
  window.BTX_SITE = data.site || {};
  window.BTX_CONTACT_PAGE = data.contact_page || {};
  const text = (id, value) => {
    const el = document.getElementById(id);
    if (el && typeof value === 'string' && value.trim()) el.textContent = value;
  };
  const site = data.site || {};
  const about = data.about_page || {};
  const contact = data.contact_page || {};
  if (location.pathname.endsWith('about.html')) {
    text('aboutPageTitle', about.title);
    text('aboutPageTagline', about.tagline);
    const safeImage = value => {
      try { const url = new URL(String(value || ''), location.origin); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; }
      catch { return ''; }
    };
    const teamGrid = document.getElementById('teamGrid');
    const members = Array.isArray(data.team) ? data.team : [];
    if (teamGrid) {
      teamGrid.replaceChildren();
      if (!members.length) {
        const empty = document.createElement('p');
        empty.className = 'team-loading';
        empty.textContent = 'Our team profiles are being updated.';
        teamGrid.appendChild(empty);
      }
      members.forEach(member => {
        const card = document.createElement('article');
        card.className = 'team-member-card';
        const top = document.createElement('div');
        top.className = 'team-member-top';
        const avatarUrl = safeImage(member.avatar);
        if (avatarUrl) {
          const avatar = document.createElement('img');
          avatar.className = 'team-member-avatar';
          avatar.src = avatarUrl;
          avatar.alt = (member.name || 'AEmet team member') + ' — ' + (member.role || 'Team member');
          avatar.loading = 'lazy';
          top.appendChild(avatar);
        }
        const identity = document.createElement('div');
        const name = document.createElement('h2');
        name.textContent = member.name || 'AEmet Team Member';
        const role = document.createElement('p');
        role.className = 'team-member-role';
        role.textContent = member.role || '';
        identity.append(name, role);
        top.appendChild(identity);
        const body = document.createElement('div');
        body.className = 'team-member-body';
        const bio = document.createElement('p');
        bio.className = 'team-member-bio';
        bio.textContent = member.bio || '';
        body.appendChild(bio);
        if (Array.isArray(member.skills) && member.skills.length) {
          const skills = document.createElement('div');
          skills.className = 'team-member-skills';
          member.skills.forEach(skill => {
            const tag = document.createElement('span');
            tag.textContent = skill;
            skills.appendChild(tag);
          });
          body.appendChild(skills);
        }
        if (member.quote) {
          const quote = document.createElement('blockquote');
          quote.className = 'team-member-quote';
          quote.textContent = '“' + member.quote + '”';
          body.appendChild(quote);
        }
        card.append(top, body);
        teamGrid.appendChild(card);
      });
    }
    const container = document.getElementById('aboutSections');
    if (container) {
      container.replaceChildren();
      (Array.isArray(about.sections) ? about.sections : []).forEach(section => {
        const heading = document.createElement('h2');
        heading.textContent = section.heading || '';
        const paragraph = document.createElement('p');
        paragraph.textContent = section.body || '';
        if (String(section.heading || '').toLowerCase().includes('founder') && safeImage(about.founder_image)) {
          const story = document.createElement('div');
          story.className = 'about-founder-story';
          const image = document.createElement('img');
          image.src = safeImage(about.founder_image);
          image.alt = 'Founder of AEmet Systems';
          image.loading = 'lazy';
          story.append(image, paragraph);
          container.append(heading, story);
        } else {
          container.append(heading, paragraph);
        }
      });
    }
  }
  if (location.pathname.endsWith('contact.html')) {
    text('contactPageTitle', contact.title);
    text('contactPageIntro', contact.intro);
    text('contactFormHeading', contact.form_heading);
    const submitLabel = document.getElementById('contactSubmitLabel');
    if (submitLabel && typeof contact.submit_label === 'string' && contact.submit_label.trim()) {
      const icon = submitLabel.querySelector('i');
      submitLabel.replaceChildren();
      if (icon) submitLabel.appendChild(icon);
      submitLabel.appendChild(document.createTextNode(' ' + contact.submit_label));
    }
    text('contactHours', contact.office_hours);
    text('contactLocation', site.location);
    const phone = String(site.whatsapp || site.phone || '').replace(/[^0-9]/g, '');
    const wa = document.getElementById('contactWhatsApp');
    if (wa && phone) { wa.href = 'https://wa.me/' + phone; wa.textContent = site.phone || ('+' + phone); }
    const email = document.getElementById('contactEmail');
    if (email && site.email) { email.href = 'mailto:' + site.email; email.textContent = site.email; }
    const form = document.getElementById('contactForm');
    if (form) {
      form.querySelectorAll('input,textarea').forEach(el => {
        if (el.name === 'name') el.placeholder = 'Your Name';
        if (el.name === 'email') el.placeholder = 'Your Email';
        if (el.name === 'phone') el.placeholder = 'Your WhatsApp Number';
        if (el.name === 'message') el.placeholder = 'What do you need?';
      });
    }
  }
})();
