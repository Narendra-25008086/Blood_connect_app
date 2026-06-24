/**
 * Blood Connect Platform — Main Application
 * Author: Narendra Krishnan K S (AIML)
 * Pure HTML/CSS/JS + Google Apps Script API
 */

/* ═══════════════════════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════════════════════ */

const Utils = {
  /* Format relative time */
  timeAgo(ts) {
    const diff = Date.now() - new Date(ts).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)  return 'Just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  },

  /* Countdown to 48h expiry */
  /* Countdown using per-request expiryHours (default 120h) */
  expiryCountdown(ts, expiryHours = 120) {
    const exp  = new Date(ts).getTime() + (expiryHours || 120) * 60 * 60 * 1000;
    const diff = exp - Date.now();
    if (diff <= 0) return '⌛ Expired';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `⏱ ${h}h ${m}m left`;
  },

  /* Urgency class */
  urgencyClass(u) {
    const map = { 'Critical': 'critical', 'High': 'high', 'Medium': 'medium', 'Low': 'low' };
    return map[u] || 'medium';
  },

  /* Mask phone for display */
  maskPhone(phone) {
    const p = phone.replace(/\D/g, '');
    return p.length >= 10 ? p.slice(0, -4).replace(/./g, '•') + p.slice(-4) : phone;
  },

  /* Phone validator (India) */
  validatePhone(phone) {
    return /^(\+91[\-\s]?)?[6-9]\d{9}$/.test(phone.trim());
  },

  /* Generate WhatsApp message */
  whatsappMsg(r) {
    return encodeURIComponent(
      `🩸 *BLOOD REQUIRED*\n\nPatient: ${r.patientName}\nBlood Group: *${r.bloodGroup}*\nHospital: ${r.hospital}\nLocation: ${r.location}\nUnits: ${r.units}\nUrgency: ${r.urgency}\nContact: ${r.contact}\n\n_Shared via Blood Connect Platform_`
    );
  },

  /* Debounce */
  debounce(fn, delay) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  },

  /* Toast notification */
  toast(msg, type = 'info', detail = '') {
    const icons = { info: 'ℹ️', success: '✅', error: '❌', warning: '⚠️' };
    const container = document.getElementById('toast-container');
    if (!container) return;
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `
      <span class="toast-icon">${icons[type]}</span>
      <div class="toast-content">
        <strong>${msg}</strong>
        ${detail ? `<p>${detail}</p>` : ''}
      </div>
    `;
    t.addEventListener('click', () => dismissToast(t));
    container.appendChild(t);
    setTimeout(() => dismissToast(t), 4500);
  }
};

function dismissToast(el) {
  el.classList.add('hide');
  setTimeout(() => el.remove(), 350);
}

/* ═══════════════════════════════════════════════════════════
   CARD RENDERER
═══════════════════════════════════════════════════════════ */

function renderRequestCard(r) {
  const isEmergency = r.urgency === 'Critical' || r.urgency === 'High';
  return `
    <div class="request-card ${isEmergency ? 'emergency' : ''} fade-in" data-id="${r.id}">
      <div class="card-header">
        <div class="blood-badge">${r.bloodGroup}</div>
        <span class="urgency-badge ${Utils.urgencyClass(r.urgency)}">${r.urgency}</span>
      </div>
      <div class="card-patient">${r.patientName}</div>
      <div class="card-info">
        <div class="card-info-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>
          <span>${r.hospital}</span>
        </div>
        <div class="card-info-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>${r.location}</span>
        </div>
        <div class="card-info-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 8.63 19.79 19.79 0 01.07 2A2 2 0 012 .18h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.91a16 16 0 006.29 6.29l.81-.81a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
          <span>${Utils.maskPhone(r.contact)}</span>
        </div>
        <div class="card-info-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s-8-4.5-8-11.8A8 8 0 0112 2a8 8 0 018 8.2c0 7.3-8 11.8-8 11.8z"/><circle cx="12" cy="10" r="3"/></svg>
          <span><strong>${r.units} unit${r.units > 1 ? 's' : ''}</strong> required</span>
        </div>
      </div>
      <div class="card-actions">
        <a href="https://wa.me/91${r.contact.replace(/\D/g,'')}?text=${Utils.whatsappMsg(r)}" 
           target="_blank" class="btn btn-sm btn-whatsapp">📱 WhatsApp</a>
        <a href="tel:${r.contact}" class="btn btn-sm btn-call">📞 Call</a>
        <button class="btn btn-sm btn-share" onclick="shareRequest('${r.id}')">🔗 Share</button>
      </div>
      <div class="card-footer">
        <span class="card-time">🕐 ${Utils.timeAgo(r.timestamp)}</span>
        <span class="countdown">${Utils.expiryCountdown(r.timestamp, r.expiryHours)}</span>
      </div>
    </div>
  `;
}

function renderSkeletonCards(count = 6) {
  return Array(count).fill(0).map(() => `
    <div class="skeleton-card">
      <div class="card-header" style="display:flex;gap:12px;align-items:center;margin-bottom:16px">
        <div class="skeleton skeleton-circle"></div>
        <div style="flex:1">
          <div class="skeleton skeleton-line wide"></div>
          <div class="skeleton skeleton-line narrow" style="margin-top:6px"></div>
        </div>
      </div>
      <div class="skeleton skeleton-line wide"></div>
      <div class="skeleton skeleton-line mid" style="margin-top:8px"></div>
      <div class="skeleton skeleton-line narrow" style="margin-top:8px"></div>
      <div style="display:flex;gap:8px;margin-top:20px">
        <div class="skeleton" style="height:36px;flex:1;border-radius:50px"></div>
        <div class="skeleton" style="height:36px;flex:1;border-radius:50px"></div>
      </div>
    </div>
  `).join('');
}

/* ═══════════════════════════════════════════════════════════
   SHARE FUNCTIONALITY
═══════════════════════════════════════════════════════════ */

let _shareData = {};

function shareRequest(id) {
  const r = (_allLoadedRequests || []).find(x => x.id === id);
  if (!r) return Utils.toast('Request not found', 'error');

  const url  = `${location.origin}${location.pathname.replace('index.html', '')}requests.html?id=${id}`;
  const text = `🩸 Need ${r.bloodGroup} blood for ${r.patientName} at ${r.hospital}, ${r.location}. ${r.units} unit(s) needed. Contact: ${r.contact}`;

  if (navigator.share) {
    navigator.share({ title: 'Blood Request - Blood Connect', text, url }).catch(() => {});
  } else {
    navigator.clipboard.writeText(`${text}\n\n${url}`).then(() => {
      Utils.toast('Link copied!', 'success', 'Share it with your contacts 🩸');
    });
  }
}

/* Global store */
let _allLoadedRequests = [];

/* ═══════════════════════════════════════════════════════════
   THEME TOGGLE
═══════════════════════════════════════════════════════════ */

function initTheme() {
  const saved = localStorage.getItem('bc-theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);

  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('bc-theme', next);
      updateThemeIcon(next);
    });
  });
}

function updateThemeIcon(theme) {
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  });
}

/* ═══════════════════════════════════════════════════════════
   MOBILE MENU
═══════════════════════════════════════════════════════════ */

function initMobileMenu() {
  const hamburger = document.querySelector('.hamburger');
  const menu = document.querySelector('.mobile-menu');
  if (!hamburger || !menu) return;

  hamburger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', open);
    // Animate hamburger
    const spans = hamburger.querySelectorAll('span');
    if (open) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });

  // Close on nav link click
  menu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      menu.classList.remove('open');
      hamburger.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    });
  });
}

/* ═══════════════════════════════════════════════════════════
   SCROLL ANIMATIONS
═══════════════════════════════════════════════════════════ */

function initScrollAnimations() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.fade-in, .slide-left, .scale-in').forEach(el => io.observe(el));
}

/* ═══════════════════════════════════════════════════════════
   BACK TO TOP
═══════════════════════════════════════════════════════════ */

function initBackToTop() {
  const btn = document.getElementById('back-top');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('show', window.scrollY > 400);
  }, { passive: true });

  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ═══════════════════════════════════════════════════════════
   PAGE LOADER
═══════════════════════════════════════════════════════════ */

function hideLoader() {
  const loader = document.getElementById('page-loader');
  if (loader) setTimeout(() => loader.classList.add('hide'), 600);
}

/* ═══════════════════════════════════════════════════════════
   FAQ ACCORDION
═══════════════════════════════════════════════════════════ */

function initFAQ() {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const answer  = btn.nextElementSibling;
      const isOpen  = btn.classList.contains('open');

      // Close all
      document.querySelectorAll('.faq-question').forEach(b => {
        b.classList.remove('open');
        b.nextElementSibling?.classList.remove('open');
      });

      // Toggle clicked
      if (!isOpen) {
        btn.classList.add('open');
        answer?.classList.add('open');
      }
    });
  });
}

/* ═══════════════════════════════════════════════════════════
   ACTIVE NAV LINK
═══════════════════════════════════════════════════════════ */

function setActiveNav() {
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
}

/* ═══════════════════════════════════════════════════════════
   PWA — SERVICE WORKER & INSTALL PROMPT
═══════════════════════════════════════════════════════════ */

function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/blood-connect/service-worker.js')
      .then(() => console.log('[SW] Registered'))
      .catch(err => console.warn('[SW] Failed:', err));
  }

  // Install prompt
  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    const banner = document.getElementById('install-banner');
    if (banner) banner.classList.remove('hidden');
  });

  const installBtn = document.getElementById('install-btn');
  if (installBtn) {
    installBtn.addEventListener('click', () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(() => {
        deferredPrompt = null;
        document.getElementById('install-banner')?.classList.add('hidden');
      });
    });
  }

  document.getElementById('install-close')?.addEventListener('click', () => {
    document.getElementById('install-banner')?.classList.add('hidden');
  });
}

/* ═══════════════════════════════════════════════════════════
   FORM VALIDATION (Request Page)
═══════════════════════════════════════════════════════════ */

function initRequestForm() {
  const form = document.getElementById('blood-request-form');
  if (!form) return;

  // Phone validation
  const phoneInput = form.querySelector('[name="contact"]');
  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      const valid = Utils.validatePhone(phoneInput.value);
      phoneInput.classList.toggle('error', phoneInput.value && !valid);
      const errEl = phoneInput.parentElement.querySelector('.error-msg');
      if (errEl) errEl.classList.toggle('show', phoneInput.value && !valid);
    });
  }

  // Notes char count
  const notes = form.querySelector('[name="notes"]');
  const charCount = form.querySelector('.char-count');
  if (notes && charCount) {
    notes.addEventListener('input', () => {
      charCount.textContent = `${notes.value.length}/300`;
    });
  }

  // Submit
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validateForm(form)) return;

    const submitBtn = form.querySelector('[type="submit"]');
    const original  = submitBtn.innerHTML;
    submitBtn.innerHTML = '⏳ Submitting...';
    submitBtn.disabled  = true;

    const data = {
      patientName: form.querySelector('[name="patientName"]').value,
      bloodGroup:  form.querySelector('[name="bloodGroup"]').value,
      hospital:    form.querySelector('[name="hospital"]').value,
      location:    form.querySelector('[name="location"]').value,
      contact:     form.querySelector('[name="contact"]').value,
      units:       form.querySelector('[name="units"]').value,
      urgency:     form.querySelector('[name="urgency"]:checked')?.value || 'Medium',
      expiryHours: form.querySelector('[name="expiryHours"]')?.value || '120',
      notes:       form.querySelector('[name="notes"]').value,
    };

    try {
      await window.BloodConnectAPI.submitRequest(data);
      showSuccessState(form);
      Utils.toast('Request submitted!', 'success', 'Donors will contact you shortly 🙏');
    } catch (err) {
      if (err.message.includes('DUPLICATE')) {
        Utils.toast('Duplicate request', 'warning', 'A similar request was submitted recently.');
      } else {
        Utils.toast('Submission failed', 'error', err.message || 'Please try again.');
      }
      submitBtn.innerHTML = original;
      submitBtn.disabled  = false;
    }
  });
}

function validateForm(form) {
  let valid = true;
  form.querySelectorAll('[required]').forEach(el => {
    const empty = !el.value.trim();
    el.classList.toggle('error', empty);
    const errEl = el.parentElement.querySelector('.error-msg');
    if (errEl) errEl.classList.toggle('show', empty);
    if (empty) valid = false;
  });

  const phone = form.querySelector('[name="contact"]');
  if (phone && !Utils.validatePhone(phone.value)) {
    phone.classList.add('error');
    const errEl = phone.parentElement.querySelector('.error-msg');
    if (errEl) errEl.classList.add('show');
    Utils.toast('Invalid phone number', 'error');
    valid = false;
  }

  return valid;
}

function showSuccessState(form) {
  const wrap = form.closest('.form-card') || form;
  wrap.innerHTML = `
    <div class="success-state">
      <div class="check">✅</div>
      <h2>Request Submitted!</h2>
      <p style="margin:12px 0 28px">Your blood request has been posted. Donors in your area will contact you soon. Stay strong! 💪</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a href="requests.html" class="btn btn-primary">View All Requests</a>
        <a href="index.html" class="btn btn-outline">Go to Home</a>
      </div>
    </div>
  `;
}

/* ═══════════════════════════════════════════════════════════
   REQUESTS PAGE (requests.html)
═══════════════════════════════════════════════════════════ */

async function initRequestsPage() {
  const grid = document.getElementById('requests-grid');
  if (!grid) return;

  // Show skeletons
  grid.innerHTML = renderSkeletonCards(6);

  let filters = { query: '', bloodGroup: '', urgency: '', location: '', sort: 'newest' };

  try {
    const data = await window.BloodConnectAPI.fetchRequests();
    _allLoadedRequests = data;
    window.BloodSearch.setData(data);

    // Render stats
    const stats = window.BloodSearch.getStats();
    window.BloodDashboard.renderStats(stats, 'page-stats');
    window.BloodDashboard.renderBloodGroupChart(stats.bloodGroups, 'bg-chart');
    window.BloodDashboard.renderLocationChart(stats.locations, 'loc-chart');

    // Read any URL-param values set by applyURLFilters() before first render
    const _bgSel  = document.getElementById('filter-bg');
    const _srch   = document.getElementById('filter-search');
    const _urgSel = document.getElementById('filter-urgency');
    const _srtSel = document.getElementById('filter-sort');
    filters.bloodGroup = _bgSel?.value  || '';
    filters.query      = _srch?.value   || '';
    filters.urgency    = _urgSel?.value || '';
    filters.sort       = _srtSel?.value || 'newest';

    renderPage(filters);
    initScrollAnimations();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon">⚠️</div>
      <h3>Failed to load requests</h3>
      <p>Please check your connection and try again.</p>
      <button class="btn btn-primary" style="margin-top:20px" onclick="location.reload()">↻ Retry</button>
    </div>`;
    Utils.toast('Failed to load data', 'error', 'Check your internet connection');
  }

  // Filters
  const searchInput = document.getElementById('filter-search');
  const bgSelect    = document.getElementById('filter-bg');
  const urgSelect   = document.getElementById('filter-urgency');
  const sortSelect  = document.getElementById('filter-sort');

  const onFilter = Utils.debounce(() => {
    filters.query      = searchInput?.value || '';
    filters.bloodGroup = bgSelect?.value    || '';
    filters.urgency    = urgSelect?.value   || '';
    filters.sort       = sortSelect?.value  || 'newest';
    renderPage(filters);
  }, 300);

  [searchInput, bgSelect, urgSelect, sortSelect].forEach(el => el?.addEventListener('change', onFilter));
  searchInput?.addEventListener('input', onFilter);

  // Update results info
  function renderPage(f) {
    const result = window.BloodSearch.applyFilters(f);
    renderGrid(result.items, grid);
    renderPagination(result, f);
    const info = document.getElementById('results-info');
    if (info) info.textContent = `Showing ${result.items.length} of ${result.total} requests`;
    window.BloodDashboard.animateCounters();
  }

  function renderPagination(result, f) {
    const wrap = document.getElementById('pagination');
    if (!wrap) return;
    if (result.totalPages <= 1) { wrap.innerHTML = ''; return; }

    let html = '';
    html += `<button class="page-btn" ${result.page === 1 ? 'disabled' : ''} onclick="goPage(${result.page - 1})">‹</button>`;
    for (let i = 1; i <= result.totalPages; i++) {
      if (i === 1 || i === result.totalPages || Math.abs(i - result.page) <= 1) {
        html += `<button class="page-btn ${i === result.page ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
      } else if (Math.abs(i - result.page) === 2) {
        html += `<span style="padding:0 4px;color:var(--text-mid)">…</span>`;
      }
    }
    html += `<button class="page-btn" ${result.page === result.totalPages ? 'disabled' : ''} onclick="goPage(${result.page + 1})">›</button>`;
    wrap.innerHTML = html;
    wrap._filters = f;
  }

  window.goPage = (p) => {
    const result = window.BloodSearch.getPage(p);
    renderGrid(result.items, grid);
    renderPagination(result, filters);
    grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}

function renderGrid(items, container) {
  if (!items.length) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon">🔍</div>
      <h3>No requests found</h3>
      <p>Try adjusting your filters or search terms</p>
    </div>`;
    return;
  }
  container.innerHTML = items.map(renderRequestCard).join('');
  requestAnimationFrame(() => {
    container.querySelectorAll('.fade-in').forEach((c, i) => {
      setTimeout(() => c.classList.add('visible'), i * 60);
    });
  });
}

/* ═══════════════════════════════════════════════════════════
   HOME PAGE — Recent Requests + Stats
═══════════════════════════════════════════════════════════ */

async function initHomePage() {
  const recentGrid = document.getElementById('recent-requests-grid');
  const statsWrap  = document.getElementById('home-stats');

  if (recentGrid) {
    recentGrid.innerHTML = renderSkeletonCards(3);
  }

  try {
    const data = await window.BloodConnectAPI.fetchRequests();
    _allLoadedRequests = data;
    window.BloodSearch.setData(data);

    if (recentGrid) {
      const recent = data.slice(0, 6);
      renderGrid(recent, recentGrid);
    }

    if (statsWrap) {
      const stats = window.BloodSearch.getStats();
      window.BloodDashboard.renderStats(stats, 'home-stats');
      window.BloodDashboard.renderBloodGroupChart(stats.bloodGroups, 'home-bg-chart');
      setTimeout(() => window.BloodDashboard.animateCounters(), 400);
    }

    // Emergency counter badge
    const emBadge = document.getElementById('emergency-count');
    if (emBadge) {
      const em = data.filter(r => r.urgency === 'Critical').length;
      emBadge.textContent = em;
    }

    initScrollAnimations();
  } catch (err) {
    if (recentGrid) {
      recentGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">📡</div>
        <h3>Couldn't load requests</h3>
        <p>Please check your connection</p>
      </div>`;
    }
  }
}

/* ═══════════════════════════════════════════════════════════
   BLOOD COMPATIBILITY QUICK SEARCH
═══════════════════════════════════════════════════════════ */

function initCompatibilitySearch() {
  const input = document.getElementById('quick-blood-search');
  if (!input) return;

  const compatibility = {
    'A+':  { donate: ['A+', 'AB+'], receive: ['A+', 'A-', 'O+', 'O-'] },
    'A-':  { donate: ['A+', 'A-', 'AB+', 'AB-'], receive: ['A-', 'O-'] },
    'B+':  { donate: ['B+', 'AB+'], receive: ['B+', 'B-', 'O+', 'O-'] },
    'B-':  { donate: ['B+', 'B-', 'AB+', 'AB-'], receive: ['B-', 'O-'] },
    'AB+': { donate: ['AB+'], receive: ['A+','A-','B+','B-','AB+','AB-','O+','O-'] },
    'AB-': { donate: ['AB+', 'AB-'], receive: ['A-','B-','AB-','O-'] },
    'O+':  { donate: ['A+','B+','AB+','O+'], receive: ['O+', 'O-'] },
    'O-':  { donate: ['A+','A-','B+','B-','AB+','AB-','O+','O-'], receive: ['O-'] },
  };

  input.addEventListener('change', () => {
    const bg    = input.value;
    const data  = compatibility[bg];
    const result = document.getElementById('compat-result');
    if (!result) return;

    if (!data) { result.innerHTML = ''; return; }
    result.innerHTML = `
      <div class="compat-card scale-in visible" style="border-color:var(--red-main);margin-top:20px">
        <div class="blood-type">${bg}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px;text-align:left">
          <div>
            <h4 style="color:var(--red-main);margin-bottom:8px">Can Donate To</h4>
            ${data.donate.map(g => `<span style="display:inline-block;background:var(--red-glow);color:var(--red-main);padding:4px 10px;border-radius:50px;font-size:0.8rem;font-weight:700;margin:3px">${g}</span>`).join('')}
          </div>
          <div>
            <h4 style="color:#27AE60;margin-bottom:8px">Can Receive From</h4>
            ${data.receive.map(g => `<span style="display:inline-block;background:#E8F5E9;color:#2E7D32;padding:4px 10px;border-radius:50px;font-size:0.8rem;font-weight:700;margin:3px">${g}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
  });
}

/* ═══════════════════════════════════════════════════════════
   HOME QUICK SEARCH FORM
═══════════════════════════════════════════════════════════ */

function initHomeSearch() {
  const form = document.getElementById('home-search-form');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bg  = form.querySelector('[name="bloodGroup"]')?.value || '';
    const loc = form.querySelector('[name="location"]')?.value   || '';
    const urg = form.querySelector('[name="urgency"]')?.value    || '';
    window.location.href = `requests.html?bg=${encodeURIComponent(bg)}&loc=${encodeURIComponent(loc)}&urgency=${encodeURIComponent(urg)}`;
  });
}

/* ═══════════════════════════════════════════════════════════
   READ URL PARAMS (for requests.html pre-filter)
═══════════════════════════════════════════════════════════ */

function applyURLFilters() {
  const params = new URLSearchParams(location.search);
  const bg     = params.get('bg')      || '';
  const loc    = params.get('loc')     || '';
  const urg    = params.get('urgency') || '';

  if (bg  && document.getElementById('filter-bg'))      document.getElementById('filter-bg').value = bg;
  if (loc && document.getElementById('filter-search'))  document.getElementById('filter-search').value = loc;
  if (urg && document.getElementById('filter-urgency')) document.getElementById('filter-urgency').value = urg;
}

/* ═══════════════════════════════════════════════════════════
   SOS BUTTON
═══════════════════════════════════════════════════════════ */

function initSOS() {
  const sosBtn = document.getElementById('sos-btn');
  if (!sosBtn) return;

  sosBtn.addEventListener('click', () => {
    const msg = encodeURIComponent('🚨 SOS! Urgent blood required! Please respond immediately!\n\nPosted via Blood Connect Platform');
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  });
}

/* ═══════════════════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
  // Global inits
  initTheme();
  initMobileMenu();
  initBackToTop();
  initFAQ();
  setActiveNav();
  initPWA();
  initSOS();
  initCompatibilitySearch();
  initHomeSearch();
  applyURLFilters();
  hideLoader();

  // Page-specific
  const page = location.pathname.split('/').pop() || 'index.html';

  if (page === 'index.html' || page === '') {
    initHomePage();
  }
  if (page === 'request.html') {
    initRequestForm();
  }
  if (page === 'requests.html') {
    initRequestsPage();
  }

  // General scroll animations for static pages
  setTimeout(initScrollAnimations, 100);
});
