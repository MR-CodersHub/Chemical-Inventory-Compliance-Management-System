/**
 * ChemTrack â€” Shared UI, Motion, Liquid Wave Transitions, Theme Switcher,
 * Magnetic Pill Cursor, 16-Section SDS Drawer & 10-Page Interactive Controllers.
 */
(function (global) {
  'use strict';

  if (typeof document === 'undefined') {
    return;
  }

  const Store = global.ChemStore;
  let lenisInstance = null;
  let activeMoleculeCtrl = null;
  let ambientFieldCtrl = null;

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hazardBadgeClass(hazard) {
    if (hazard === 'Corrosive' || hazard === 'Toxic') return 'badge-hazard';
    if (hazard === 'Oxidizer') return 'badge-warn';
    if (hazard === 'Low Hazard') return 'badge-safe';
    return 'badge-coral';
  }

  function hazardColors(hazard) {
    switch (hazard) {
      case 'Corrosive': return { c1: '#E11D48', c2: '#9F1239' };
      case 'Toxic': return { c1: '#B4533C', c2: '#7C2D12' };
      case 'Oxidizer': return { c1: '#D97706', c2: '#B45309' };
      case 'Low Hazard': return { c1: '#0F766E', c2: '#115E59' };
      default: return { c1: '#0F4C81', c2: '#1E3A8A' }; // Flammable / Analytical Cobalt
    }
  }

  function showToast(message, type) {
    let stack = qs('#ctToastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'ctToastStack';
      stack.className = 'ct-toast-stack';
      document.body.appendChild(stack);
    }
    const toast = document.createElement('div');
    toast.className = 'ct-toast';
    const dotColor = type === 'error' ? '#BE123C' : type === 'warn' ? '#D97706' : '#0F766E';
    toast.innerHTML = `
      <span style="width:8px;height:8px;border-radius:50%;background:${dotColor};flex-shrink:0;"></span>
      <span style="flex:1;line-height:1.38;">${escapeHtml(message)}</span>
    `;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  /* ------------------------------------------------------------------------
     SVG Wave Liquid Fill Gauge Builder
     ------------------------------------------------------------------------ */
  function renderLiquidTankSVG(percent, hazardClass, uid) {
    const pct = Math.max(4, Math.min(100, Math.round(percent)));
    const { c1, c2 } = hazardColors(hazardClass);
    const clipId = `tank-clip-${uid}`;
    const gradId = `tank-grad-${uid}`;
    // Tank inner box: x=14..82, y=14..108 (height=94)
    const waterTop = 108 - (pct / 100) * 94;

    return `
      <div class="liquid-tank-wrap">
        <svg class="liquid-tank-svg" viewBox="0 0 96 122" aria-label="Tank fill ${pct}%">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${c1}" />
              <stop offset="100%" stop-color="${c2}" />
            </linearGradient>
            <clipPath id="${clipId}">
              <rect x="14" y="14" width="68" height="94" rx="16" />
            </clipPath>
          </defs>
          <!-- Outer Frosted Glass Vessel -->
          <rect x="12" y="12" width="72" height="98" rx="18" fill="rgba(255,255,255,0.08)" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />
          <rect x="34" y="5" width="28" height="8" rx="4" fill="currentColor" fill-opacity="0.18" />

          <!-- Liquid Wave Layers -->
          <g clip-path="url(#${clipId})">
            <g class="liquid-wave-group" style="transform: translateY(${waterTop}px);">
              <path class="wave-path-back" fill="${c2}" d="M0,4 Q20,-4 40,4 T80,4 T120,4 T160,4 L160,120 L0,120 Z" />
              <path class="wave-path-front" fill="url(#${gradId})" d="M0,4 Q20,11 40,4 T80,4 T120,4 T160,4 L160,120 L0,120 Z" />
              <circle cx="30" cy="24" r="2.2" fill="rgba(255,255,255,0.5)" />
              <circle cx="58" cy="36" r="1.6" fill="rgba(255,255,255,0.45)" />
            </g>
          </g>

          <!-- Volumetric Graduation Ticks -->
          <line x1="16" y1="37" x2="25" y2="37" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.2" />
          <line x1="16" y1="61" x2="29" y2="61" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.2" />
          <line x1="16" y1="85" x2="25" y2="85" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.2" />

          <!-- Percentage Readout -->
          <text x="48" y="64" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="${pct > 44 ? '#FFFFFF' : 'currentColor'}">${pct}%</text>
        </svg>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Authentic GHS Diamond Pictograms (SVG)
     ------------------------------------------------------------------------ */
  function renderGhsDiamondSVG(code) {
    const glyphs = {
      GHS02: { label: 'Flammable', path: '<path d="M28 15c2 5-3 7-1 11 2 2 5 0 6-3 3 4 2 11-3 14-5 3-11 0-11-6 0-5 5-8 5-13 1-1 3-3 4-3z" fill="currentColor"/>' },
      GHS03: { label: 'Oxidizer', path: '<circle cx="26" cy="31" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M26 14c2 4-2 6 0 9 2 1 4-1 4-3 3 3 2 8-2 10-4 2-8 0-8-4 0-3 3-6 4-9z" fill="currentColor"/>' },
      GHS05: { label: 'Corrosive', path: '<path d="M16 24l8-4M36 24l-8-4M18 33h16M21 26v5M31 26v5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' },
      GHS06: { label: 'Acute Toxic', path: '<circle cx="26" cy="24" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19 35l14-6M19 29l14 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
      GHS07: { label: 'Irritant', path: '<path d="M26 17v12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="26" cy="34" r="2" fill="currentColor"/>' },
      GHS08: { label: 'Health Hazard', path: '<circle cx="26" cy="18" r="3" fill="currentColor"/><path d="M26 22l3 4 5-1-3 5 3 5-5-2-3 4-3-4-5 2 3-5-3-5 5 1z" fill="currentColor"/>' },
      GHS09: { label: 'Environmental', path: '<path d="M18 34h16M22 34c0-5 4-9 4-14M26 26l5-3M26 29l-4-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' }
    };
    const item = glyphs[code] || glyphs.GHS07;
    return `
      <div class="ghs-diamond">
        <svg viewBox="0 0 52 52" width="54" height="54" aria-label="${code} ${item.label}">
          <polygon points="26,3 49,26 26,49 3,26" fill="#FFFFFF" stroke="#BE123C" stroke-width="3.2" />
          <g style="color:#0F172A">${item.path}</g>
        </svg>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     16-Section SDS Slide-Over Drawer
     ------------------------------------------------------------------------ */
  function openSdsModal(chemId) {
    const chem = Store.getChemicalById(chemId);
    if (!chem) return;
    Store.recordLookup(chem.id);

    let backdrop = qs('#sdsModalBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sdsModalBackdrop';
      backdrop.className = 'sds-modal-backdrop';
      backdrop.innerHTML = `
        <aside class="sds-drawer" role="dialog" aria-modal="true" aria-labelledby="sdsDrawerTitle">
          <div class="sds-drawer-head">
            <div>
              <span class="mono-tag" id="sdsDrawerCas" style="color:var(--accent-vermilion);"></span>
              <h3 id="sdsDrawerTitle" style="margin-top:4px;"></h3>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="btn btn-glass btn-sm no-print" id="sdsPrintBtn" type="button">Print 16-Sec SDS</button>
              <button class="btn btn-glass btn-sm no-print" id="sdsCloseBtn" type="button" aria-label="Close SDS Drawer">âœ• Close</button>
            </div>
          </div>
          <div class="sds-drawer-body" id="sdsDrawerBody"></div>
        </aside>
      `;
      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeSdsModal();
      });
      qs('#sdsCloseBtn', backdrop).addEventListener('click', closeSdsModal);
      qs('#sdsPrintBtn', backdrop).addEventListener('click', () => global.print());
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.classList.contains('is-open')) closeSdsModal();
      });
    }

    qs('#sdsDrawerCas', backdrop).textContent = `CAS ${chem.cas} Â· ${chem.formula} Â· ${chem.batch}`;
    qs('#sdsDrawerTitle', backdrop).textContent = chem.name;

    const exp = Store.getExpiryStatus(chem);
    const pct = Math.round((chem.quantity / chem.capacity) * 100);
    const body = qs('#sdsDrawerBody', backdrop);
    body.innerHTML = `
      <div class="glass-panel" style="padding:18px;border-radius:var(--radius-lg);display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;">
        <div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="badge ${hazardBadgeClass(chem.hazardClass)}">${chem.signalWord}: ${chem.hazardClass}</span>
            <span class="badge ${exp.badge}">${exp.label}</span>
            <span class="badge badge-info">${chem.zoneId}</span>
          </div>
          <div class="font-mono" style="font-size:0.84rem;color:var(--ink-secondary);">
            Stock: <strong>${chem.quantity} / ${chem.capacity} ${chem.unit}</strong> (${pct}%) Â· Temp: ${chem.storageTemp}
          </div>
        </div>
        <div class="ghs-diamond-row">
          ${chem.ghsCodes.map(renderGhsDiamondSVG).join('')}
        </div>
      </div>

      ${chem.sds.map(sec => `
        <div class="sds-section-box">
          <h4>Section ${String(sec.num).padStart(2, '0')} â€” ${escapeHtml(sec.title)}</h4>
          <p style="font-size:0.88rem;line-height:1.55;">${escapeHtml(sec.body)}</p>
        </div>
      `).join('')}
    `;

    backdrop.classList.add('is-open');
    if (lenisInstance) lenisInstance.stop();
  }

  function closeSdsModal() {
    const backdrop = qs('#sdsModalBackdrop');
    if (backdrop) backdrop.classList.remove('is-open');
    if (lenisInstance) lenisInstance.start();
  }

  /* ------------------------------------------------------------------------
     Theme Switcher with Circular Expanding Wave Transition
     ------------------------------------------------------------------------ */
  function syncThemeControls(nextTheme, nextPalette) {
    const label = qs('.theme-toggle-text');
    const knob = qs('#ctThemeKnob');
    if (label) label.textContent = nextTheme === 'dark' ? 'Dark' : 'Light';
    if (knob) {
      knob.innerHTML = nextTheme === 'dark'
        ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>'
        : '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>';
    }
    const activePal = nextPalette || document.documentElement.getAttribute('data-palette') || 'cobalt';
    qsa('[data-palette-pick]').forEach(b => b.classList.toggle('is-active', b.dataset.palettePick === activePal));
  }

  function applyPalette(nextPalette) {
    const pal = nextPalette || 'cobalt';
    document.documentElement.setAttribute('data-palette', pal);
    localStorage.setItem(Store.PALETTE_KEY || 'chemtrack_lab_palette', pal);
    syncThemeControls(document.documentElement.getAttribute('data-theme') || 'dark', pal);
    if (activeMoleculeCtrl && typeof activeMoleculeCtrl.updateTheme === 'function') {
      activeMoleculeCtrl.updateTheme();
    }
    global.dispatchEvent(new CustomEvent('chemtrack:theme-changed', { detail: pal }));
  }

  function applyTheme(nextTheme, originEvt) {
    const root = document.documentElement;
    const updateDOM = () => {
      root.setAttribute('data-theme', nextTheme);
      localStorage.setItem(Store.THEME_KEY, nextTheme);
      syncThemeControls(nextTheme);
      if (activeMoleculeCtrl && typeof activeMoleculeCtrl.updateTheme === 'function') {
        activeMoleculeCtrl.updateTheme();
      }
      global.dispatchEvent(new CustomEvent('chemtrack:theme-changed', { detail: nextTheme }));
    };

    const rect = originEvt && originEvt.currentTarget
      ? originEvt.currentTarget.getBoundingClientRect()
      : { left: global.innerWidth - 60, top: 36, width: 20, height: 20 };
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(Math.max(x, global.innerWidth - x), Math.max(y, global.innerHeight - y));

    if (document.startViewTransition && !global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const transition = document.startViewTransition(updateDOM);
      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`
            ]
          },
          {
            duration: 640,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(() => {});
    } else {
      // Universal circular radial ripple fallback
      let wave = qs('#themeWaveOverlay');
      if (!wave) {
        wave = document.createElement('div');
        wave.id = 'themeWaveOverlay';
        wave.className = 'theme-wave-overlay';
        document.body.appendChild(wave);
      }
      wave.style.background = nextTheme === 'dark' ? '#050811' : '#ECF1F7';
      wave.style.opacity = '1';
      wave.style.clipPath = `circle(0px at ${x}px ${y}px)`;
      wave.style.transition = 'clip-path 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease 0.48s';
      requestAnimationFrame(() => {
        wave.style.clipPath = `circle(${endRadius}px at ${x}px ${y}px)`;
        setTimeout(() => {
          updateDOM();
          wave.style.opacity = '0';
        }, 340);
      });
    }
  }

  function safeSessionGet(key) {
    try {
      return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSessionSet(key, val) {
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, val);
    } catch (_) {}
  }

  function safeSessionRemove(key) {
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
  /* ------------------------------------------------------------------------
     Page navigation (instant, no center preloader/curtain delay)
     ------------------------------------------------------------------------ */
  let hasIncomingCurtainTransition = false;

  function mountCurtainAndTransitions() {
    const curtain = qs('#pageCurtain');
    if (curtain) {
      curtain.classList.remove('show-brand');
      curtain.style.display = 'none';
    }
    try { safeSessionRemove('chemtrack_nav_transition'); } catch (_) {}
  }


  /* ------------------------------------------------------------------------
     Shared Navigation Header, Mobile Drawer & Footer Builders
     ------------------------------------------------------------------------ */
  function mountSharedChrome() {
    // Razor-thin top scroll progress rail
    if (!qs('#ctScrollProgress')) {
      const bar = document.createElement('div');
      bar.id = 'ctScrollProgress';
      bar.className = 'ct-scroll-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.prepend(bar);
    }

    // Unified Multi-Strata Architectural Background Stage
    if (!qs('#ctBgStage')) {
      const stage = document.createElement('div');
      stage.id = 'ctBgStage';
      stage.className = 'ct-bg-stage';
      stage.setAttribute('aria-hidden', 'true');
      stage.innerHTML = `
        <div class="aurora-backdrop"></div>
        <div class="aurora-orbs">
          <span class="aurora-orb aurora-orb-1"></span>
          <span class="aurora-orb aurora-orb-2"></span>
          <span class="aurora-orb aurora-orb-3"></span>
        </div>
        <div class="blueprint-grid"></div>
        <div class="hex-lattice"></div>
        <div class="orbital-depth-rings">
          <span class="depth-ring depth-ring-a"></span>
          <span class="depth-ring depth-ring-b"></span>
        </div>
        <div class="ambient-spotlight"></div>
        <canvas id="ambientConstellationCanvas" class="ambient-constellation-canvas"></canvas>
        <div class="grain-overlay"></div>
      `;
      document.body.prepend(stage);
      initAmbientConstellation(qs('#ambientConstellationCanvas', stage));
    }

    const currentPage = document.body.dataset.page || 'home';
    const session = Store.getSession();
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const currentPal = document.documentElement.getAttribute('data-palette') || 'cobalt';

    const navItems = [
      { key: 'home', href: 'index.html', label: 'Overview' },
      { key: 'about', href: 'about.html', label: 'Architecture' },
      { key: 'inventory', href: 'inventory.html', label: 'Inventory & SDS' },
      { key: 'compliance', href: 'compliance.html', label: 'Compliance' },
      { key: 'contact', href: 'contact.html', label: 'Support' }
    ];

    const headerTarget = qs('#ctHeaderMount');
    if (headerTarget) {
      const sessionText = session ? session.name.split(' ').slice(0, 2).join(' ') : 'Lab Portal';

      headerTarget.className = 'ct-header';
      headerTarget.innerHTML = `
        <nav class="ct-nav-shell" aria-label="Primary Navigation">
          <a href="index.html" class="ct-brand">
            <span class="ct-brand-mark">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>
                <path d="M6.5 15h11"/>
              </svg>
            </span>
            <span>
              ChemTrack
              <span class="ct-brand-sub">REAGENT TELEMETRY</span>
            </span>
          </a>

          <ul class="ct-nav-links">
            ${navItems.map(item => `
              <li>
                <a href="${item.href}" class="ct-nav-link ${currentPage === item.key ? 'is-active' : ''}">${item.label}</a>
              </li>
            `).join('')}
          </ul>

          <div class="ct-nav-actions">
            <div class="theme-cluster" role="group" aria-label="Theme and lab palette">
              <button type="button" class="theme-toggle-btn" id="ctThemeToggle" aria-label="Toggle Light or Dark theme">
                <span class="theme-switch-track">
                  <span class="theme-switch-knob" id="ctThemeKnob"></span>
                </span>
                <span class="theme-toggle-text">${currentTheme === 'dark' ? 'Dark' : 'Light'}</span>
              </button>
              <div class="palette-swatches">
                <button type="button" class="palette-swatch-btn" data-palette-pick="cobalt" data-palette-label="Analytical Cobalt" title="Analytical Cobalt" style="background:linear-gradient(135deg,#0F4C81,#B4533C);"></button>
                <button type="button" class="palette-swatch-btn" data-palette-pick="viridian" data-palette-label="Botanical Viridian" title="Botanical Viridian" style="background:linear-gradient(135deg,#0F6B5B,#1E40AF);"></button>
                <button type="button" class="palette-swatch-btn" data-palette-pick="graphite" data-palette-label="Graphite & Amber" title="Graphite & Amber" style="background:linear-gradient(135deg,#1E293B,#B45309);"></button>
              </div>
            </div>
            <div class="profile-menu" id="ctProfileMenu">
              <button type="button" class="profile-btn" id="ctProfileBtn" aria-haspopup="true" aria-expanded="false" aria-label="Open profile menu">
                <span class="profile-avatar" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="8" r="4"/>
                    <path d="M4 21a8 8 0 0 1 16 0"/>
                  </svg>
                </span>
                <span class="profile-name">${escapeHtml(sessionText)}</span>
                <svg class="profile-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
                  <path d="M6 9l6 6 6-6"/>
                </svg>
              </button>
              <div class="profile-dropdown" id="ctProfileDropdown" role="menu">
                <a href="login.html" class="profile-menu-item" role="menuitem">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                    <path d="M10 17l5-5-5-5"/>
                    <path d="M15 12H3"/>
                  </svg>
                  <span>Login</span>
                </a>
                <a href="dashboard.html" class="profile-menu-item" role="menuitem">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="9" rx="1.5"/>
                    <rect x="14" y="3" width="7" height="5" rx="1.5"/>
                    <rect x="14" y="12" width="7" height="9" rx="1.5"/>
                    <rect x="3" y="16" width="7" height="5" rx="1.5"/>
                  </svg>
                  <span>User Dashboard</span>
                </a>
                <a href="admin.html" class="profile-menu-item" role="menuitem">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3z"/>
                    <path d="M9 12l2 2 4-4"/>
                  </svg>
                  <span>Admin Dashboard</span>
                </a>
              </div>
            </div>
            <button type="button" class="ct-burger" id="ctBurgerBtn" aria-label="Open menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>
          </div>
        </nav>
      `;

      qsa('[data-palette-pick]', headerTarget).forEach((btn) => {
        btn.addEventListener('click', () => {
          applyPalette(btn.dataset.palettePick);
          showToast(`Lab theme updated: ${btn.dataset.paletteLabel}.`);
        });
      });
      syncThemeControls(currentTheme, currentPal);

      // Mobile drawer
      let drawer = qs('#ctMobileDrawer');
      if (!drawer) {
        drawer = document.createElement('div');
        drawer.id = 'ctMobileDrawer';
        drawer.className = 'ct-mobile-drawer';
        drawer.innerHTML = `
          <div class="ct-mobile-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <strong style="font-size:1.1rem;">ChemTrack Navigation</strong>
              <button type="button" class="btn btn-glass btn-sm" id="ctDrawerClose">âœ•</button>
            </div>
            ${navItems.map(item => `
              <a href="${item.href}" class="ct-nav-link ${currentPage === item.key ? 'is-active' : ''}" style="padding:12px 16px;">${item.label}</a>
            `).join('')}
            <hr style="border:none;border-top:1px solid var(--glass-border);margin:8px 0;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 4px;">
              <span class="mono-tag" style="color:var(--ink-muted);">Palette</span>
              <div style="display:flex;gap:8px;">
                <button type="button" class="palette-swatch-btn" data-palette-pick="cobalt" title="Analytical Cobalt" style="background:linear-gradient(135deg,#0F4C81,#B4533C);"></button>
                <button type="button" class="palette-swatch-btn" data-palette-pick="viridian" title="Botanical Viridian" style="background:linear-gradient(135deg,#0F6B5B,#1E40AF);"></button>
                <button type="button" class="palette-swatch-btn" data-palette-pick="graphite" title="Graphite & Amber" style="background:linear-gradient(135deg,#1E293B,#B45309);"></button>
              </div>
            </div>
            <a href="login.html" class="btn btn-primary" style="width:100%;">Unified Auth Portal</a>
            <a href="maintenance.html" class="btn btn-glass btn-sm" style="width:100%;">System Calibration Status</a>
            <a href="404.html" class="btn btn-glass btn-sm" style="width:100%;">404 Page</a>
          </div>
        `;
        document.body.appendChild(drawer);
        qsa('[data-palette-pick]', drawer).forEach((btn) => {
          btn.addEventListener('click', () => {
            applyPalette(btn.dataset.palettePick);
          });
        });
      }

      const themeToggleBtn = qs('#ctThemeToggle', headerTarget);
      if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', (e) => {
          const cur = document.documentElement.getAttribute('data-theme') || 'light';
          applyTheme(cur === 'dark' ? 'light' : 'dark', e);
        });
      }

      // Profile dropdown (Login Â· User Dashboard Â· Admin Dashboard)
      const profileMenu = qs('#ctProfileMenu', headerTarget);
      const profileBtn = qs('#ctProfileBtn', headerTarget);
      const profileDropdown = qs('#ctProfileDropdown', headerTarget);
      if (profileMenu && profileBtn && profileDropdown) {
        const setProfileOpen = (open) => {
          profileMenu.classList.toggle('is-open', open);
          profileBtn.setAttribute('aria-expanded', String(open));
        };
        profileBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setProfileOpen(!profileMenu.classList.contains('is-open'));
        });
        profileDropdown.addEventListener('click', (e) => {
          if (e.target.closest('.profile-menu-item')) setProfileOpen(false);
        });
        document.addEventListener('click', (e) => {
          if (profileMenu.classList.contains('is-open') && !profileMenu.contains(e.target)) setProfileOpen(false);
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') setProfileOpen(false);
        });
      }

      const burger = qs('#ctBurgerBtn', headerTarget);
      const closeBtn = qs('#ctDrawerClose', drawer);
      if (burger) burger.addEventListener('click', () => drawer.classList.add('is-open'));
      if (closeBtn) closeBtn.addEventListener('click', () => drawer.classList.remove('is-open'));
      if (drawer) drawer.addEventListener('click', (e) => {
        if (e.target === drawer) drawer.classList.remove('is-open');
      });
    }

    // Standard Footer Mounts
    qsa('[data-footer-mount]').forEach((mount) => {
      const minimal = mount.dataset.footerMount === 'minimal';
      if (minimal) {
        mount.innerHTML = `
          <footer class="ct-footer">
            <div class="ct-footer-bottom" style="margin-top:0;padding-top:0;border-top:none;">
              <span>ChemTrack Â· Chemical Inventory &amp; Compliance System</span>
              <div style="display:flex;gap:14px;flex-wrap:wrap;">
                <a href="index.html">Home</a>
                <a href="inventory.html">SDS Vault</a>
                <a href="contact.html">24/7 Hazmat Desk</a>
                <a href="maintenance.html">System Status</a>
              </div>
            </div>
          </footer>
        `;
      } else {
        mount.innerHTML = `
          <footer class="ct-footer">
            <div class="ct-footer-grid">
              <div>
                <div class="ct-brand" style="margin-bottom:10px;">
                  <span class="ct-brand-mark">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>
                  </span>
                  <span>ChemTrack</span>
                </div>
                <p style="font-size:0.88rem;max-width:34ch;">
                  Real-time chemical stock telemetry, deterministic co-storage intelligence, and 16-section GHS compliance built for high-precision laboratories.
                </p>
              </div>
              <div>
                <span class="mono-tag" style="color:var(--accent-coral);">Core Modules</span>
                <ul class="ct-footer-links">
                  <li><a href="index.html">Overview</a></li>
                  <li><a href="about.html">Safety Architecture</a></li>
                  <li><a href="inventory.html">Chemical Inventory &amp; SDS</a></li>
                  <li><a href="compliance.html">Compliance &amp; Reports</a></li>
                  <li><a href="contact.html">Emergency Support</a></li>
                </ul>
              </div>
              <div>
                <span class="mono-tag" style="color:var(--accent-coral);">Operations</span>
                <ul class="ct-footer-links">
                  <li><a href="login.html">Unified Auth Portal</a></li>
                  <li><a href="dashboard.html">Researcher Dashboard</a></li>
                  <li><a href="admin.html">Admin Command Center</a></li>
                </ul>
              </div>
              <div>
                <span class="mono-tag" style="color:var(--accent-coral);">Diagnostics</span>
                <ul class="ct-footer-links">
                  <li><a href="maintenance.html">Containment Calibration</a></li>
                  <li><a href="404.html">Error 404 Page</a></li>
                  <li><a href="compliance.html#audit-log">Audit CSV Export</a></li>
                  <li><span class="font-mono" style="font-size:0.78rem;">CHEMTREC: +1-800-424-9300</span></li>
                </ul>
              </div>
            </div>
            <div class="ct-footer-bottom">
              <span>Â© 2026 ChemTrack Systems Â· OSHA HazCom 2012 Â· EU REACH Â· ISO 45001</span>
              <span>PORCELAIN PYREX Â· CARBON REACTOR Â· CLIENT LEDGER SYNC</span>
            </div>
          </footer>
        `;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Precision Instrument Micro-Tilt, Specular Sheen & Magnetic Controls
     ------------------------------------------------------------------------ */
  function initCursorAndTilt() {
    if (!global.matchMedia || !global.matchMedia('(pointer: fine)').matches) return;
    if (global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let activeTiltEl = null;
    let activeMagEl = null;

    document.addEventListener('pointermove', (e) => {
      if (!e.target || typeof e.target.closest !== 'function') return;

      const card = e.target.closest('.glass-card, .hero-canvas-frame, .editorial-photo-frame, .sector-photo-card, .orbital-radar-wrap, .nfpa-stage, .audit-3d-stage, .beaker-3d-stage');
      if (activeTiltEl && activeTiltEl !== card) {
        activeTiltEl.style.setProperty('--tilt-rx', '0deg');
        activeTiltEl.style.setProperty('--tilt-ry', '0deg');
        activeTiltEl.style.setProperty('--card-px', '0px');
        activeTiltEl.style.setProperty('--card-py', '0px');
        activeTiltEl.style.setProperty('--hero-bg-x', '0px');
        activeTiltEl.style.setProperty('--hero-bg-y', '0px');
        activeTiltEl.style.setProperty('--hud-dx', '0px');
        activeTiltEl.style.setProperty('--hud-dy', '0px');
      }
      activeTiltEl = card || null;

      if (card) {
        const rect = card.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        card.style.setProperty('--mx', `${lx}px`);
        card.style.setProperty('--my', `${ly}px`);

        if (rect.width > 0 && rect.height > 0) {
          const nx = (lx / rect.width) - 0.5;
          const ny = (ly / rect.height) - 0.5;
          const isStage = card.classList && (
            card.classList.contains('hero-canvas-frame') ||
            card.classList.contains('orbital-radar-wrap') ||
            card.classList.contains('nfpa-stage') ||
            card.classList.contains('audit-3d-stage') ||
            card.classList.contains('beaker-3d-stage')
          );
          const tiltAmp = isStage ? 11.5 : 7.2;
          const rx = (-ny * tiltAmp).toFixed(2);
          const ry = (nx * tiltAmp).toFixed(2);
          card.style.setProperty('--tilt-rx', `${rx}deg`);
          card.style.setProperty('--tilt-ry', `${ry}deg`);

          // Multi-plane internal Z-separation parallax inside glass cards & hero chamber
          card.style.setProperty('--card-px', `${(nx * 6.5).toFixed(2)}px`);
          card.style.setProperty('--card-py', `${(ny * 6.5).toFixed(2)}px`);
          card.style.setProperty('--hero-bg-x', `${(-nx * 16).toFixed(2)}px`);
          card.style.setProperty('--hero-bg-y', `${(-ny * 14).toFixed(2)}px`);
          card.style.setProperty('--hud-dx', `${(nx * 9).toFixed(2)}px`);
          card.style.setProperty('--hud-dy', `${(ny * 7).toFixed(2)}px`);
        }
      }

      if (ambientFieldCtrl && ambientFieldCtrl.setPointer) {
        ambientFieldCtrl.setPointer(e.clientX, e.clientY);
      }

      const mag = e.target.closest('.btn-primary, .ct-brand-mark');
      if (activeMagEl && activeMagEl !== mag) {
        activeMagEl.style.setProperty('--mag-x', '0px');
        activeMagEl.style.setProperty('--mag-y', '0px');
      }
      activeMagEl = mag || null;

      if (mag) {
        const rect = mag.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const dx = Math.max(-4.5, Math.min(4.5, (e.clientX - (rect.left + rect.width / 2)) * 0.14));
          const dy = Math.max(-4.5, Math.min(4.5, (e.clientY - (rect.top + rect.height / 2)) * 0.14));
          mag.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
          mag.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
        }
      }

      const spotlight = qs('.ambient-spotlight');
      if (spotlight) {
        spotlight.style.setProperty('--bg-mx', `${e.clientX}px`);
        spotlight.style.setProperty('--bg-my', `${e.clientY}px`);
      }
    });

    document.addEventListener('pointerout', (e) => {
      if (!e.relatedTarget) {
        if (activeTiltEl) {
          activeTiltEl.style.setProperty('--tilt-rx', '0deg');
          activeTiltEl.style.setProperty('--tilt-ry', '0deg');
          activeTiltEl.style.setProperty('--card-px', '0px');
          activeTiltEl.style.setProperty('--card-py', '0px');
          activeTiltEl.style.setProperty('--hero-bg-x', '0px');
          activeTiltEl.style.setProperty('--hero-bg-y', '0px');
          activeTiltEl.style.setProperty('--hud-dx', '0px');
          activeTiltEl.style.setProperty('--hud-dy', '0px');
          activeTiltEl = null;
        }
        if (activeMagEl) {
          activeMagEl.style.setProperty('--mag-x', '0px');
          activeMagEl.style.setProperty('--mag-y', '0px');
          activeMagEl = null;
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bioluminescent Molecular Lattice & Bokeh Stage Canvas
     ------------------------------------------------------------------------ */
  let ambientScrollBoost = 0;

  function initAmbientConstellation(canvas) {
    if (!canvas) return;
    if (global.ChemMolecule && typeof global.ChemMolecule.createAmbient3DField === 'function') {
      ambientFieldCtrl = global.ChemMolecule.createAmbient3DField(canvas);
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = global.innerWidth;
    let h = global.innerHeight;

    const nodes = Array.from({ length: 40 }, (_, idx) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: idx % 5 === 0 ? (2.6 + Math.random() * 1.8) : (1.2 + Math.random() * 1.4),
      glow: idx % 5 === 0
    }));

    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      w = global.innerWidth;
      h = global.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    global.addEventListener('resize', resize);

    function getColors(isDark, palName) {
      if (palName === 'viridian') {
        return { node: isDark ? '45, 212, 191' : '15, 107, 91', link: isDark ? '96, 165, 250' : '30, 64, 175' };
      }
      if (palName === 'graphite') {
        return { node: isDark ? '251, 191, 36' : '30, 41, 59', link: isDark ? '148, 163, 184' : '180, 83, 9' };
      }
      return { node: isDark ? '56, 189, 248' : '15, 76, 129', link: isDark ? '232, 141, 114' : '180, 83, 60' };
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const palName = document.documentElement.getAttribute('data-palette') || 'cobalt';
      const cols = getColors(isDark, palName);
      ambientScrollBoost *= 0.92;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy - ambientScrollBoost * (n.glow ? 0.35 : 0.16);
        if (n.x < -10) n.x = w + 10;
        if (n.x > w + 10) n.x = -10;
        if (n.y < -10) n.y = h + 10;
        if (n.y > h + 10) n.y = -10;

        if (n.glow) {
          const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 6.5);
          rg.addColorStop(0, `rgba(${cols.node}, ${isDark ? 0.34 : 0.2})`);
          rg.addColorStop(1, `rgba(${cols.node}, 0)`);
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 6.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${cols.node}, ${isDark ? 0.56 : 0.34})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const d = Math.hypot(n.x - m.x, n.y - m.y);
          if (d < 168) {
            ctx.strokeStyle = `rgba(${cols.link}, ${(1 - d / 168) * (isDark ? 0.24 : 0.14)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------------
     DOM-Safe Cinematic Word Splitter & Scroll Typography Choreography
     ------------------------------------------------------------------------ */
  function splitElementWords(rootEl) {
    if (!rootEl || typeof document.createDocumentFragment !== 'function') return [];
    if (rootEl.dataset && rootEl.dataset.ctSplit === '1') {
      return qsa('.ct-word', rootEl);
    }
    if (!rootEl.childNodes) return [];

    function walk(node, insideEmphasis) {
      const children = Array.from(node.childNodes || []);
      children.forEach((child) => {
        if (child.nodeType === 1) {
          // Leave dynamic ID targets & inline code tokens untouched so live updates never break
          if (child.id || child.tagName === 'CODE' || child.tagName === 'SVG') return;
          const nextEmph = insideEmphasis || (child.classList && child.classList.contains('serif-emphasis'));
          walk(child, nextEmph);
        } else if (child.nodeType === 3) {
          const txt = child.nodeValue || '';
          if (!txt.trim()) return;
          const tokens = txt.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          tokens.forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) {
              frag.appendChild(document.createTextNode(tok));
            } else {
              const clip = document.createElement('span');
              clip.className = 'ct-word-clip';
              const inner = document.createElement('span');
              inner.className = 'ct-word' + (insideEmphasis ? ' ct-word--emphasis' : '');
              inner.textContent = tok;
              clip.appendChild(inner);
              frag.appendChild(clip);
            }
          });
          if (child.parentNode) child.parentNode.replaceChild(frag, child);
        }
      });
    }

    walk(rootEl, false);
    if (rootEl.dataset) rootEl.dataset.ctSplit = '1';
    return qsa('.ct-word', rootEl);
  }

  function animateDynamicCards(container) {
    if (!container || !global.gsap) return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = Array.from(container.children || []);
    if (!cards.length) return;
    global.gsap.from(cards, {
      y: 30,
      scale: 0.965,
      opacity: 0,
      filter: 'blur(6px)',
      duration: 0.7,
      stagger: 0.055,
      ease: 'power3.out',
      clearProps: 'transform,opacity,filter',
      scrollTrigger: global.ScrollTrigger ? {
        trigger: container,
        start: 'top 92%',
        once: true
      } : undefined
    });
  }

  /* ------------------------------------------------------------------------
     Lenis Smooth Scroll, Cinematic Text Reveals & 5-Plane Ultra Parallax
     ------------------------------------------------------------------------ */
  function updateScrollProgress(ratio) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
    const bar = qs('#ctScrollProgress');
    if (bar) bar.style.setProperty('--scroll-progress', String(clamped.toFixed(4)));
  }

  function initMotion() {
    const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      qsa('.section-header').forEach(el => el.classList.add('is-inview'));
      return;
    }

    const isDesktop = (global.innerWidth || 1280) >= 960;
    const headerEl = qs('#ctHeaderMount');
    const syncHeaderState = (scrollYVal) => {
      if (headerEl && headerEl.classList) {
        headerEl.classList.toggle('is-scrolled', scrollYVal > 40);
      }
    };

    const modulateMarquee = (velocity) => {
      if (typeof document.getAnimations !== 'function') return;
      const rate = Math.min(3.4, 1 + Math.abs(velocity || 0) * 0.09);
      qsa('.marquee-track').forEach((track) => {
        if (typeof track.getAnimations !== 'function') return;
        track.getAnimations().forEach((anim) => {
          anim.playbackRate = rate;
        });
      });
    };

    if (global.Lenis) {
      lenisInstance = new global.Lenis({
        duration: 1.24,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        wheelMultiplier: 0.95,
        smoothWheel: true
      });
      lenisInstance.on('scroll', (e) => {
        if (e && typeof e.progress === 'number') updateScrollProgress(e.progress);
        if (e && typeof e.scroll === 'number') syncHeaderState(e.scroll);
        if (ambientFieldCtrl && ambientFieldCtrl.setScroll) {
          ambientFieldCtrl.setScroll(e ? e.scroll : 0, e ? e.velocity : 0);
        }
        if (e && typeof e.velocity === 'number') {
          ambientScrollBoost = Math.max(-12, Math.min(12, e.velocity * 0.45));
          modulateMarquee(e.velocity);
        }
        if (global.ScrollTrigger) global.ScrollTrigger.update();
      });
      if (global.gsap && global.ScrollTrigger) {
        global.gsap.registerPlugin(global.ScrollTrigger);
        global.gsap.ticker.add((time) => lenisInstance.raf(time * 1000));
        global.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenisInstance.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    }

    // Fallback progress + header morph + subtle stage parallax if GSAP ScrollTrigger or Lenis unavailable
    const updateNativeScroll = () => {
      const docEl = document.documentElement;
      const scrollTop = (global.scrollY || (docEl && docEl.scrollTop) || 0);
      const maxScroll = Math.max(1, ((docEl && docEl.scrollHeight) || 1000) - (global.innerHeight || 800));
      syncHeaderState(scrollTop);
      if (ambientFieldCtrl && ambientFieldCtrl.setScroll && !lenisInstance) {
        ambientFieldCtrl.setScroll(scrollTop, 0);
      }
      if (!lenisInstance) updateScrollProgress(scrollTop / maxScroll);
      if (!global.ScrollTrigger) {
        const grid = qs('#ctBgStage .blueprint-grid');
        const hex = qs('#ctBgStage .hex-lattice');
        const aurora = qs('#ctBgStage .aurora-backdrop');
        const ratio = scrollTop / maxScroll;
        if (grid && grid.style) grid.style.transform = `translate3d(0, ${(-ratio * 130).toFixed(1)}px, 0)`;
        if (hex && hex.style) hex.style.transform = `translate3d(${(-ratio * 28).toFixed(1)}px, ${(ratio * 105).toFixed(1)}px, 0)`;
        if (aurora && aurora.style) aurora.style.transform = `translate3d(0, ${(-ratio * 80).toFixed(1)}px, 0)`;
      }
    };
    if (global.addEventListener) {
      global.addEventListener('scroll', updateNativeScroll, { passive: true });
    }
    updateNativeScroll();

    if (global.gsap) {
      if (global.ScrollTrigger) global.gsap.registerPlugin(global.ScrollTrigger);

      // 1. Cinematic Hero Arrival Choreography (Split-Word Mask + Deblur + Media)
      const heroScope = qs('[data-section="1"]') || qs('.auth-card');
      if (heroScope) {
        const heroH1 = qs('h1', heroScope);
        const heroH1Words = heroH1 ? splitElementWords(heroH1) : [];
        const heroLeadEl = qs('.hero-lead', heroScope);
        const heroLeadWords = heroLeadEl ? splitElementWords(heroLeadEl) : [];
        const heroEyebrow = qsa('.hero-kicker, .section-eyebrow', heroScope);
        const heroSearch = qsa('.hero-search-bar', heroScope);
        const heroActions = qsa('.hero-actions, .hero-spec-cell', heroScope);
        const heroMedia = qsa('.hero-canvas-frame, .editorial-photo-frame, .hero-visual-stage', heroScope);
        const tl = global.gsap.timeline({
          delay: hasIncomingCurtainTransition ? 0.34 : 0.05,
          defaults: { ease: 'expo.out' }
        });

        if (heroEyebrow.length) {
          tl.fromTo(heroEyebrow,
            { clipPath: 'inset(0 100% 0 0)', letterSpacing: '0.24em', opacity: 0.4 },
            { clipPath: 'inset(0 0% 0 0)', letterSpacing: '0.09em', opacity: 1, duration: 0.85, clearProps: 'clipPath,letterSpacing,opacity' },
            0
          );
        }
        if (heroH1Words.length) {
          tl.from(heroH1Words, {
            yPercent: 122,
            rotateZ: 2.8,
            filter: 'blur(9px)',
            opacity: 0,
            duration: 1.05,
            stagger: 0.048,
            clearProps: 'transform,opacity,filter'
          }, 0.05);
        } else if (heroH1) {
          tl.from(heroH1, { y: 32, filter: 'blur(8px)', opacity: 0, duration: 0.9, clearProps: 'transform,opacity,filter' }, 0.05);
        }
        if (heroLeadWords.length) {
          tl.from(heroLeadWords, {
            yPercent: 90,
            filter: 'blur(5px)',
            opacity: 0,
            duration: 0.8,
            stagger: 0.015,
            ease: 'power3.out',
            clearProps: 'transform,opacity,filter'
          }, 0.24);
        }
        if (heroSearch.length) {
          tl.from(heroSearch, { y: 20, opacity: 0, filter: 'blur(6px)', duration: 0.72, clearProps: 'transform,opacity,filter' }, 0.38);
        }
        if (heroMedia.length) {
          tl.from(heroMedia, {
            clipPath: 'inset(8% 4% 8% 4% round 20px)',
            scale: 1.06,
            y: 26,
            opacity: 0,
            duration: 1.0,
            clearProps: 'clipPath,transform,opacity'
          }, 0.08);
        }
        if (heroActions.length) {
          tl.from(heroActions, {
            y: 20,
            opacity: 0,
            duration: 0.65,
            stagger: 0.055,
            clearProps: 'transform,opacity'
          }, 0.42);
        }
      }

      // 2. Scroll-Triggered Word-by-Word Section Headings, Eyebrow Sweeps & Descriptions
      qsa('[data-section]:not([data-section="1"]) h2, .cta-banner h2').forEach((h2) => {
        const words = splitElementWords(h2);
        const trigCfg = global.ScrollTrigger ? {
          trigger: h2,
          start: 'top 91%',
          once: true
        } : undefined;
        if (words.length) {
          global.gsap.from(words, {
            yPercent: 118,
            rotateZ: 2.4,
            filter: 'blur(10px)',
            opacity: 0,
            duration: 0.94,
            stagger: 0.044,
            ease: 'expo.out',
            clearProps: 'transform,opacity,filter',
            scrollTrigger: trigCfg
          });
        } else {
          global.gsap.from(h2, {
            y: 30,
            filter: 'blur(8px)',
            opacity: 0,
            duration: 0.85,
            ease: 'expo.out',
            clearProps: 'transform,opacity,filter',
            scrollTrigger: trigCfg
          });
        }
      });

      // Scroll-Triggered Section Eyebrows & Header Rules
      qsa('[data-section]:not([data-section="1"]) .section-eyebrow, .cta-banner .mono-tag').forEach((eye) => {
        global.gsap.fromTo(eye,
          { clipPath: 'inset(0 100% 0 0)', letterSpacing: '0.24em', opacity: 0.35 },
          {
            clipPath: 'inset(0 0% 0 0)',
            letterSpacing: '0.09em',
            opacity: 1,
            duration: 0.85,
            ease: 'expo.out',
            clearProps: 'clipPath,letterSpacing,opacity',
            scrollTrigger: global.ScrollTrigger ? { trigger: eye, start: 'top 92%', once: true } : undefined
          }
        );
      });

      qsa('.section-header').forEach((hdr) => {
        if (global.ScrollTrigger) {
          global.ScrollTrigger.create({
            trigger: hdr,
            start: 'top 92%',
            once: true,
            onEnter: () => hdr.classList.add('is-inview')
          });
        } else {
          hdr.classList.add('is-inview');
        }
      });

      // 3. Word-by-Word Flowing Section Descriptions & CTA Paragraphs
      qsa('.section-desc, .cta-banner p').forEach((desc) => {
        const words = splitElementWords(desc);
        if (!words.length) return;
        global.gsap.from(words, {
          yPercent: 75,
          filter: 'blur(6px)',
          opacity: 0,
          duration: 0.72,
          stagger: 0.014,
          ease: 'power3.out',
          clearProps: 'transform,opacity,filter',
          scrollTrigger: global.ScrollTrigger ? {
            trigger: desc,
            start: 'top 93%',
            once: true
          } : undefined
        });
      });

      // 4. Continuous Scroll-Scrubbed Word Illumination (Statement Bands)
      qsa('[data-cine-scrub], .cine-scrub-statement').forEach((stmt) => {
        const words = splitElementWords(stmt);
        if (!words.length || !global.ScrollTrigger) return;
        global.gsap.fromTo(words,
          { opacity: 0.16, y: 12, filter: 'blur(3px)' },
          {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            stagger: 0.055,
            ease: 'none',
            scrollTrigger: {
              trigger: stmt,
              start: 'top 89%',
              end: 'top 44%',
              scrub: 0.65
            }
          }
        );
      });

      // 5. Kinetic Background Typography Watermarks
      qsa('.kinetic-watermark-track').forEach((track, idx) => {
        if (!global.ScrollTrigger) return;
        const fromX = idx % 2 === 0 ? -8 : 8;
        global.gsap.fromTo(track,
          { xPercent: fromX },
          {
            xPercent: -fromX,
            ease: 'none',
            scrollTrigger: {
              trigger: track.closest('section') || track,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.25
            }
          }
        );
      });

      // 6. Architectural 3D Perspective Card Settle + Internal Typography Cascade
      qsa('.gsap-stagger').forEach((group) => {
        const items = Array.from(group.children || []);
        if (!items.length) return;
        global.gsap.from(items, {
          transformPerspective: 1100,
          rotateX: 6.5,
          transformOrigin: '50% 0%',
          y: 38,
          scale: 0.96,
          opacity: 0,
          filter: 'blur(7px)',
          duration: 0.84,
          stagger: 0.075,
          ease: 'power3.out',
          clearProps: 'transform,opacity,filter',
          scrollTrigger: global.ScrollTrigger ? {
            trigger: group,
            start: 'top 92%',
            once: true
          } : undefined
        });

        items.forEach((card, cardIdx) => {
          const textTargets = qsa('h3, h4, p', card);
          if (!textTargets.length) return;
          global.gsap.from(textTargets, {
            y: 20,
            filter: 'blur(5px)',
            opacity: 0,
            duration: 0.68,
            stagger: 0.06,
            delay: 0.1 + cardIdx * 0.055,
            ease: 'power3.out',
            clearProps: 'transform,opacity,filter',
            scrollTrigger: global.ScrollTrigger ? {
              trigger: group,
              start: 'top 92%',
              once: true
            } : undefined
          });
        });
      });

      // Timeline nodes & FAQ items scroll reveal
      qsa('.timeline-node, .faq-item').forEach((node, idx) => {
        const innerText = qsa('h4, p, .faq-trigger', node);
        const trig = global.ScrollTrigger ? { trigger: node, start: 'top 93%', once: true } : undefined;
        global.gsap.from(node, {
          y: 26,
          opacity: 0,
          filter: 'blur(5px)',
          duration: 0.72,
          delay: (idx % 4) * 0.05,
          ease: 'power3.out',
          clearProps: 'transform,opacity,filter',
          scrollTrigger: trig
        });
        if (innerText.length) {
          global.gsap.from(innerText, {
            y: 16,
            opacity: 0,
            duration: 0.62,
            stagger: 0.04,
            delay: 0.08 + (idx % 4) * 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: trig
          });
        }
      });

      // Aperture iris unclip on photography frames below the fold
      qsa('[data-section]:not([data-section="1"]) .editorial-photo-frame, .sector-photo-media').forEach((frame) => {
        if (!global.ScrollTrigger) return;
        global.gsap.from(frame, {
          clipPath: 'inset(10% 4% 10% 4% round 14px)',
          duration: 0.9,
          ease: 'power3.out',
          clearProps: 'clipPath',
          scrollTrigger: {
            trigger: frame,
            start: 'top 92%',
            once: true
          }
        });
      });

      // Compliance SVG Ring draw-in
      const auditRing = qs('#compAuditRingCircle');
      if (auditRing) {
        const targetOffset = auditRing.getAttribute('stroke-dashoffset') || '12';
        global.gsap.fromTo(auditRing,
          { strokeDashoffset: 427 },
          {
            strokeDashoffset: targetOffset,
            duration: 1.45,
            delay: hasIncomingCurtainTransition ? 0.45 : 0.15,
            ease: 'power3.out'
          }
        );
      }

      // 7. Five-Plane Ultra Parallax System (ScrollTrigger Scrubbed)
      if (global.ScrollTrigger) {
        const bodyTrig = { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1.3 };

        // Plane A: Multi-rate Background Atmosphere, Orbs, Coordinate Grid, Hex Lattice & Reticle Rings
        qsa('#ctBgStage .aurora-backdrop').forEach((el) => {
          global.gsap.fromTo(el, { y: 0, scale: 1 }, { y: -125, scale: 1.08, ease: 'none', scrollTrigger: bodyTrig });
        });
        qsa('#ctBgStage .aurora-orbs').forEach((el) => {
          global.gsap.fromTo(el, { y: 40 }, { y: -160, ease: 'none', scrollTrigger: { ...bodyTrig, scrub: 1.5 } });
        });
        qsa('#ctBgStage .blueprint-grid').forEach((el) => {
          global.gsap.fromTo(el, { y: 30 }, { y: -220, ease: 'none', scrollTrigger: { ...bodyTrig, scrub: 1.05 } });
        });
        qsa('#ctBgStage .hex-lattice').forEach((el) => {
          global.gsap.fromTo(el, { y: -35, x: 0 }, { y: 175, x: -45, ease: 'none', scrollTrigger: { ...bodyTrig, scrub: 1.5 } });
        });
        qsa('#ctBgStage .depth-ring-a').forEach((el) => {
          global.gsap.fromTo(el, { rotation: 0, y: 0 }, { rotation: 54, y: -125, ease: 'none', scrollTrigger: { ...bodyTrig, scrub: 1.6 } });
        });
        qsa('#ctBgStage .depth-ring-b').forEach((el) => {
          global.gsap.fromTo(el, { rotation: 0, y: 0 }, { rotation: -48, y: 110, ease: 'none', scrollTrigger: { ...bodyTrig, scrub: 1.6 } });
        });

        // Plane B: Optical Photography Depth inside Cropped Editorial Frames
        qsa('.editorial-photo-frame img, .sector-photo-media img, .hero-glass-photo-bg').forEach((img) => {
          const frame = img.parentElement || img;
          global.gsap.fromTo(img,
            { yPercent: -9, scale: 1.18 },
            {
              yPercent: 9,
              scale: 1.18,
              ease: 'none',
              scrollTrigger: {
                trigger: frame,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
              }
            }
          );
        });

        // Plane C: Desktop Multi-Column Depth Shear (Hero Split/Open + Bento & Grid Cards)
        if (isDesktop) {
          qsa('.hero-split, .hero-grid-open').forEach((hero) => {
            const kids = hero.children;
            if (kids && kids.length >= 2) {
              global.gsap.fromTo(kids[0], { '--parallax-y': '0px' }, {
                '--parallax-y': '-42px',
                ease: 'none',
                scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
              });
              global.gsap.fromTo(kids[1], { '--parallax-y': '0px' }, {
                '--parallax-y': '50px',
                ease: 'none',
                scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
              });
            }
          });

          qsa('.bento-grid, .grid-2, .grid-3, .split-asymmetric, .split-asymmetric-rev, .stagger-grid-4').forEach((grid) => {
            if (grid.closest && grid.closest('form, .sds-modal-backdrop, .ct-table')) return;
            const children = Array.from(grid.children || []);
            children.forEach((child, idx) => {
              const isSplit = grid.classList && (grid.classList.contains('split-asymmetric') || grid.classList.contains('split-asymmetric-rev'));
              const span = isSplit ? (idx % 2 === 0 ? -18 : 20) : (idx % 2 === 0 ? 11 : -13);
              global.gsap.fromTo(child,
                { '--parallax-y': `${span}px` },
                {
                  '--parallax-y': `${-span}px`,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: grid,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 0.95
                  }
                }
              );
            });
          });
        }

        // Plane D: Architectural Conic Frames & CTA Bookend Optical Scale Settle
        qsa('[data-section]:not([data-section="1"]) .conic-glow-frame, .cta-banner--obsidian').forEach((frame) => {
          global.gsap.fromTo(frame,
            { scale: 0.978 },
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: frame,
                start: 'top bottom',
                end: 'top 38%',
                scrub: 1
              }
            }
          );
        });

        // Plane E: 3D Gyroscope Orbital Rings & Hero 3D Molecule Scroll Coupling
        qsa('.orbital-spin-scroll').forEach((ring, i) => {
          global.gsap.to(ring, {
            rotation: i % 2 === 0 ? 155 : -155,
            ease: 'none',
            scrollTrigger: {
              trigger: ring.closest('section') || document.body,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.25
            }
          });
        });

        if (activeMoleculeCtrl && typeof activeMoleculeCtrl.setScrollProgress === 'function') {
          const heroSec = qs('[data-section="1"]');
          if (heroSec) {
            global.ScrollTrigger.create({
              trigger: heroSec,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              onUpdate: (self) => activeMoleculeCtrl.setScrollProgress(self.progress)
            });
          }
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     Page 1: HOME (index.html)
     ------------------------------------------------------------------------ */
  function initHomePage() {
    const canvasHost = qs('#heroMoleculeCanvas');
    if (canvasHost && global.ChemMolecule) {
      activeMoleculeCtrl = global.ChemMolecule.createMoleculeScene(canvasHost, 'benzene');
      qsa('.mol-switch-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          qsa('.mol-switch-pill').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          const key = btn.dataset.mol;
          activeMoleculeCtrl.setMolecule(key);
          const meta = global.ChemMolecule.MOLECULES[key];
          const label = qs('#heroMolLabel');
          if (label && meta) label.textContent = `${meta.name} Â· CAS ${meta.cas}`;
        });
      });
    }

    // Quick CAS Search Bar
    const searchInput = qs('#heroCasInput');
    const searchHits = qs('#heroSearchResults');
    const searchBtn = qs('#heroCasBtn');
    function runHeroSearch() {
      const q = (searchInput.value || '').trim().toLowerCase();
      if (!q) { searchHits.classList.remove('is-open'); return; }
      const matches = Store.getState().chemicals.filter(c =>
        c.name.toLowerCase().includes(q) || c.cas.toLowerCase().includes(q) || c.formula.toLowerCase().includes(q)
      ).slice(0, 5);
      if (!matches.length) {
        searchHits.innerHTML = `<div style="padding:8px 12px;font-size:0.86rem;color:var(--ink-muted);">No matching compound found. Try CAS 67-64-1 or Acetone.</div>`;
      } else {
        searchHits.innerHTML = matches.map(c => `
          <div class="hero-search-hit" data-open-sds="${c.id}" data-cursor="SDS">
            <div>
              <strong>${escapeHtml(c.name)}</strong>
              <span class="font-mono" style="font-size:0.78rem;color:var(--ink-muted);margin-left:8px;">CAS ${c.cas} Â· ${c.formula}</span>
            </div>
            <span class="badge ${hazardBadgeClass(c.hazardClass)}">${c.quantity} ${c.unit} Â· View SDS</span>
          </div>
        `).join('');
      }
      searchHits.classList.add('is-open');
    }
    if (searchInput) {
      searchInput.addEventListener('input', runHeroSearch);
      searchBtn.addEventListener('click', () => {
        runHeroSearch();
        const firstHit = qs('.hero-search-hit', searchHits);
        if (firstHit) openSdsModal(firstHit.dataset.openSds);
      });
      searchHits.addEventListener('click', (e) => {
        const hit = e.target.closest('[data-open-sds]');
        if (hit) openSdsModal(hit.dataset.openSds);
      });
    }

    function renderHomeLiveSections() {
      const state = Store.getState();
      const metrics = Store.computeMetrics();

      // Section 2: Live Liquid Stock Bento Grid (Top 6)
      const bentoMount = qs('#homeBentoGrid');
      if (bentoMount) {
        const featured = state.chemicals.slice(0, 6);
        bentoMount.innerHTML = featured.map((c, idx) => {
          const pct = (c.quantity / c.capacity) * 100;
          const exp = Store.getExpiryStatus(c);
          const spanClass = idx < 2 ? 'bento-span-6' : 'bento-span-3';
          return `
            <article class="glass-card chem-card ${spanClass}" data-cursor="SDS">
              <div class="chem-card-top">
                <div>
                  <span class="mono-tag" style="color:var(--ink-muted);">CAS ${c.cas} Â· ${c.zoneId}</span>
                  <h3 style="margin-top:4px;font-size:1.15rem;">${escapeHtml(c.name)}</h3>
                </div>
                <span class="badge ${hazardBadgeClass(c.hazardClass)}">${c.hazardClass}</span>
              </div>
              <div class="chem-body-row">
                ${renderLiquidTankSVG(pct, c.hazardClass, 'home-' + c.id)}
                <div style="flex:1;min-width:0;">
                  <div class="font-mono" style="font-size:1.35rem;font-weight:700;">${c.quantity} <span style="font-size:0.85rem;color:var(--ink-muted);">/ ${c.capacity} ${c.unit}</span></div>
                  <div class="font-mono" style="font-size:0.75rem;color:var(--ink-muted);margin:4px 0 10px;">Batch ${c.batch} Â· ${c.storageTemp}</div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <span class="badge ${exp.badge}">${exp.label}</span>
                    <button type="button" class="btn btn-glass btn-sm" data-open-sds="${c.id}">16-Sec SDS</button>
                  </div>
                </div>
              </div>
            </article>
          `;
        }).join('');
      }

      // Section 3: GHS Hazard & Compliance Radar
      const radarScore = qs('#homeComplianceScore');
      if (radarScore) radarScore.textContent = metrics.complianceScore + '%';
      const radarBreakdown = qs('#homeHazardBreakdown');
      if (radarBreakdown) {
        const entries = Object.entries(metrics.byHazard);
        radarBreakdown.innerHTML = entries.map(([cls, count]) => `
          <div class="glass-card" style="padding:14px 16px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <span class="badge ${hazardBadgeClass(cls)}">${cls}</span>
              <div class="font-mono" style="font-size:0.76rem;color:var(--ink-muted);margin-top:6px;">Active Containment Tier</div>
            </div>
            <strong class="font-mono" style="font-size:1.45rem;">${count} <span style="font-size:0.75rem;color:var(--ink-muted);">SKUs</span></strong>
          </div>
        `).join('');
      }

      // Section 4: Compatibility Preview Selectors
      const selA = qs('#homeCompatA');
      const selB = qs('#homeCompatB');
      if (selA && selB) {
        const opts = state.chemicals.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${c.cas})</option>`).join('');
        const prevA = selA.value || state.chemicals[0].id;
        const prevB = selB.value || (state.chemicals[3] ? state.chemicals[3].id : state.chemicals[1].id);
        selA.innerHTML = opts;
        selB.innerHTML = opts;
        selA.value = prevA;
        selB.value = prevB;
        updateHomeCompat();
      }
    }

    function updateHomeCompat() {
      const selA = qs('#homeCompatA');
      const selB = qs('#homeCompatB');
      const out = qs('#homeCompatResult');
      if (!selA || !selB || !out) return;
      const res = Store.checkCompatibility(selA.value, selB.value);
      if (!res) return;
      out.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="badge ${res.badge}">${res.status}</span>
          <span class="font-mono" style="font-size:0.75rem;color:var(--ink-muted);">${escapeHtml(res.rule)}</span>
        </div>
        <h3 style="font-size:1.2rem;margin-bottom:8px;">${escapeHtml(res.title)}</h3>
        <p style="font-size:0.94rem;">${escapeHtml(res.detail)}</p>
      `;
    }

    qs('#homeCompatA')?.addEventListener('change', updateHomeCompat);
    qs('#homeCompatB')?.addEventListener('change', updateHomeCompat);
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-sds]');
      if (btn && document.body.dataset.page === 'home') openSdsModal(btn.dataset.openSds);
    });

    renderHomeLiveSections();
    global.addEventListener('chemtrack:state-updated', renderHomeLiveSections);
    global.addEventListener('storage', renderHomeLiveSections);

    // Section 6 (Home): FTIR / Vapor Resonance Waveform & Incident Simulator
    const waveCanvas = qs('#homeVaporWaveCanvas');
    if (waveCanvas) {
      const wCtx = waveCanvas.getContext('2d');
      const SCENARIOS = {
        baseline: { amp: 20, freq: 0.025, color1: '#0F766E', color2: '#0F4C81', badge: 'badge-safe', status: 'NOMINAL Â· 0.02 ppm VOC', action: 'All 4 zones within nominal TLV limits. Fume hood exhaust running at 112 fpm.' },
        vapor:    { amp: 46, freq: 0.055, color1: '#D97706', color2: '#0F4C81', badge: 'badge-warn', status: 'ELEVATED Â· 18.4 ppm ACETONE', action: 'Auto-Triggered: Zone A EX-Proof purge fan boosted to 180 fpm Â· Acetone SDS queued.' },
        cryo:     { amp: 58, freq: 0.072, color1: '#BE123C', color2: '#B4533C', badge: 'badge-hazard', status: 'CRITICAL Â· ZONE B THERMAL DRIFT', action: 'Auto-Triggered: Peroxide Vault B backup chiller engaged Â· EHS Officer paged.' }
      };
      let currentMode = 'baseline';
      let phase = 0;

      function sizeWave() {
        const rect = waveCanvas.parentElement.getBoundingClientRect();
        waveCanvas.width = rect.width || 560;
        waveCanvas.height = rect.height || 220;
      }
      sizeWave();
      global.addEventListener('resize', sizeWave);

      function renderWave() {
        const w = waveCanvas.width;
        const h = waveCanvas.height;
        const sc = SCENARIOS[currentMode];
        wCtx.clearRect(0, 0, w, h);
        phase += 0.065;

        [0, 1, 2].forEach((layer) => {
          wCtx.beginPath();
          wCtx.strokeStyle = layer === 0 ? sc.color1 : sc.color2;
          wCtx.globalAlpha = layer === 0 ? 0.92 : layer === 1 ? 0.5 : 0.24;
          wCtx.lineWidth = layer === 0 ? 2.6 : 1.6;
          for (let x = 0; x <= w; x += 4) {
            const env = Math.sin((x / w) * Math.PI);
            const y = h / 2 + Math.sin(x * sc.freq + phase + layer * 1.1) * sc.amp * env * (1 - layer * 0.22);
            if (x === 0) wCtx.moveTo(x, y);
            else wCtx.lineTo(x, y);
          }
          wCtx.stroke();
        });
        wCtx.globalAlpha = 1;
        requestAnimationFrame(renderWave);
      }
      requestAnimationFrame(renderWave);

      qsa('[data-sim-scenario]').forEach((btn) => {
        btn.addEventListener('click', () => {
          qsa('[data-sim-scenario]').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          currentMode = btn.dataset.simScenario;
          const sc = SCENARIOS[currentMode];
          const pill = qs('#homeSimStatusBadge');
          const msg = qs('#homeSimActionText');
          if (pill) { pill.className = `badge ${sc.badge}`; pill.textContent = sc.status; }
          if (msg) msg.textContent = sc.action;
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     Page 2: ABOUT (about.html)
     ------------------------------------------------------------------------ */
  function initAboutPage() {
    qsa('[data-counter-target]').forEach((el) => {
      const target = parseFloat(el.dataset.counterTarget);
      const suffix = el.dataset.counterSuffix || '';
      const decimals = Number(el.dataset.counterDecimals || 0);
      const obj = { val: 0 };

      if (global.gsap) {
        global.gsap.to(obj, {
          val: target,
          duration: 1.6,
          ease: 'power2.out',
          scrollTrigger: global.ScrollTrigger ? { trigger: el, start: 'top 90%', once: true } : undefined,
          onUpdate: () => {
            el.textContent = obj.val.toLocaleString(undefined, {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals
            }) + suffix;
          }
        });
      } else {
        el.textContent = target.toLocaleString() + suffix;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Page 3: INVENTORY & SDS VAULT (inventory.html)
     ------------------------------------------------------------------------ */
  function initInventoryPage() {
    let activeHazard = 'ALL';
    let activeZone = 'ALL';
    let inspectedChemId = Store.getState().chemicals[0]?.id;

    const searchInput = qs('#invSearchInput');
    const gridMount = qs('#invChemGrid');
    const inlineSdsMount = qs('#invInlineSdsPreview');
    const zoneStripMount = qs('#invZoneTelemetry');
    const compatA = qs('#invCompatA');
    const compatB = qs('#invCompatB');
    const compatOut = qs('#invCompatOut');

    function renderInlineSds(chemId) {
      const chem = Store.getChemicalById(chemId) || Store.getState().chemicals[0];
      if (!chem || !inlineSdsMount) return;
      inspectedChemId = chem.id;
      inlineSdsMount.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px;align-items:center;margin-bottom:18px;">
          <div>
            <span class="mono-tag" style="color:var(--accent-coral);">Inline Vault Preview Â· CAS ${chem.cas}</span>
            <h3 style="margin-top:4px;">${escapeHtml(chem.name)} (${chem.formula})</h3>
            <p style="font-size:0.88rem;margin-top:4px;">${escapeHtml(chem.hStatements)}</p>
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <div class="ghs-diamond-row">${chem.ghsCodes.map(renderGhsDiamondSVG).join('')}</div>
            <button type="button" class="btn btn-primary btn-sm" data-open-sds="${chem.id}">Expand Full 16-Sec SDS</button>
          </div>
        </div>
        <div class="grid-4">
          ${chem.sds.slice(0, 4).map(sec => `
            <div class="sds-section-box">
              <h4>Sec ${String(sec.num).padStart(2, '0')} Â· ${escapeHtml(sec.title)}</h4>
              <p style="font-size:0.82rem;">${escapeHtml(sec.body)}</p>
            </div>
          `).join('')}
        </div>
      `;
    }

    function renderGrid() {
      const state = Store.getState();
      const q = (searchInput?.value || '').trim().toLowerCase();
      const filtered = state.chemicals.filter(c => {
        const matchQ = !q || c.name.toLowerCase().includes(q) || c.cas.toLowerCase().includes(q) || c.formula.toLowerCase().includes(q) || c.batch.toLowerCase().includes(q);
        const matchH = activeHazard === 'ALL' || c.hazardClass === activeHazard;
        const matchZ = activeZone === 'ALL' || c.zoneId === activeZone;
        return matchQ && matchH && matchZ;
      });

      const countEl = qs('#invResultCount');
      if (countEl) countEl.textContent = `${filtered.length} Compound${filtered.length === 1 ? '' : 's'} Indexed`;

      if (!filtered.length) {
        gridMount.innerHTML = `
          <div class="glass-panel" style="grid-column:1/-1;padding:34px;text-align:center;">
            <h3>No compounds match current telemetry filters</h3>
            <p style="margin-top:6px;">Reset search or switch GHS class filter above.</p>
          </div>
        `;
      } else {
        gridMount.innerHTML = filtered.map(c => {
          const pct = (c.quantity / c.capacity) * 100;
          const exp = Store.getExpiryStatus(c);
          return `
            <article class="glass-card chem-card" data-cursor="INSPECT">
              <div class="chem-card-top">
                <div style="display:flex;gap:12px;align-items:center;">
                  <div class="periodic-tile">
                    <span class="periodic-num">${c.atomicTag}</span>
                    <span class="periodic-symbol">${escapeHtml(c.symbol)}</span>
                    <span class="periodic-mw">${c.mw}</span>
                  </div>
                  <div>
                    <span class="mono-tag" style="color:var(--ink-muted);">CAS ${c.cas}</span>
                    <h3 style="font-size:1.08rem;margin-top:2px;">${escapeHtml(c.name)}</h3>
                    <span class="font-mono" style="font-size:0.76rem;color:var(--ink-secondary);">${c.formula} Â· ${c.purity}</span>
                  </div>
                </div>
                <span class="badge ${hazardBadgeClass(c.hazardClass)}">${c.hazardClass}</span>
              </div>

              <div class="chem-body-row">
                ${renderLiquidTankSVG(pct, c.hazardClass, 'inv-' + c.id)}
                <div class="chem-meta-list" style="flex:1;">
                  <div class="chem-meta-item"><span>Quantity</span><strong>${c.quantity} / ${c.capacity} ${c.unit}</strong></div>
                  <div class="chem-meta-item"><span>Storage Bay</span><strong>${c.zoneId}</strong></div>
                  <div class="chem-meta-item"><span>Batch ID</span><strong>${c.batch}</strong></div>
                  <div class="chem-meta-item"><span>Temp Spec</span><strong>${c.storageTemp}</strong></div>
                </div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--glass-border);">
                <span class="badge ${exp.badge}">${exp.label}</span>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-glass btn-sm" data-preview-sds="${c.id}">Preview</button>
                  <button type="button" class="btn btn-primary btn-sm" data-open-sds="${c.id}">Full SDS</button>
                </div>
              </div>
            </article>
          `;
        }).join('');
      }

      // Render Zone Strip
      if (zoneStripMount) {
        zoneStripMount.innerHTML = state.zones.map(z => `
          <div class="glass-card" style="padding:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span class="mono-tag" style="color:var(--accent-coral);">${z.id}</span>
              <span class="badge ${z.locked ? 'badge-hazard' : z.status === 'MONITOR' ? 'badge-warn' : 'badge-safe'}">${z.locked ? 'QUARANTINE' : z.status}</span>
            </div>
            <h4 style="font-size:1rem;margin-bottom:10px;">${escapeHtml(z.name)}</h4>
            <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:0.86rem;">
              <span>Temp: <strong class="zone-live-temp">${z.currentTemp.toFixed(1)} Â°C</strong></span>
              <span>RH: <strong>${z.humidity}%</strong></span>
            </div>
            <div class="font-mono" style="font-size:0.74rem;color:var(--ink-muted);margin-top:6px;">${escapeHtml(z.ventilation)}</div>
          </div>
        `).join('');
      }

      // Compatibility Selectors
      if (compatA && compatB) {
        const opts = state.chemicals.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${c.zoneId})</option>`).join('');
        const vA = compatA.value || state.chemicals[1]?.id || state.chemicals[0].id;
        const vB = compatB.value || state.chemicals[11]?.id || state.chemicals[2]?.id;
        compatA.innerHTML = opts;
        compatB.innerHTML = opts;
        compatA.value = vA;
        compatB.value = vB;
        runInvCompat();
      }

      // Quick Request Dropdown
      const reqSelect = qs('#invQuickReqChem');
      if (reqSelect) {
        reqSelect.innerHTML = state.chemicals.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${c.quantity} ${c.unit} left)</option>`).join('');
      }

      renderInlineSds(inspectedChemId);
    }

    function runInvCompat() {
      if (!compatA || !compatB || !compatOut) return;
      const res = Store.checkCompatibility(compatA.value, compatB.value);
      if (!res) return;
      compatOut.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;">
          <span class="badge ${res.badge}">${res.status}</span>
          <span class="font-mono" style="font-size:0.76rem;color:var(--ink-muted);">${escapeHtml(res.rule)}</span>
        </div>
        <h3 style="font-size:1.18rem;margin-bottom:6px;">${escapeHtml(res.title)}</h3>
        <p style="font-size:0.92rem;">${escapeHtml(res.detail)}</p>
      `;
    }

    qsa('[data-filter-hazard]').forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('[data-filter-hazard]').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        activeHazard = btn.dataset.filterHazard;
        renderGrid();
      });
    });

    qs('#invZoneFilter')?.addEventListener('change', (e) => {
      activeZone = e.target.value;
      renderGrid();
    });

    searchInput?.addEventListener('input', renderGrid);
    compatA?.addEventListener('change', runInvCompat);
    compatB?.addEventListener('change', runInvCompat);

    qs('#invQuickReqForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const chemId = qs('#invQuickReqChem').value;
      const qty = qs('#invQuickReqQty').value;
      const reason = qs('#invQuickReqReason').value;
      const sess = Store.getSession();
      const res = Store.requestStock({ chemId, qty, reason, requester: sess ? sess.name : 'External Lab Request' });
      if (res.ok) {
        showToast(`Stock replenishment request ${res.request.id} queued for Admin approval.`);
        e.target.reset();
      }
    });

    document.addEventListener('click', (e) => {
      if (document.body.dataset.page !== 'inventory') return;
      const openBtn = e.target.closest('[data-open-sds]');
      const prevBtn = e.target.closest('[data-preview-sds]');
      if (openBtn) openSdsModal(openBtn.dataset.openSds);
      if (prevBtn) {
        renderInlineSds(prevBtn.dataset.previewSds);
        inlineSdsMount?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    renderGrid();
    global.addEventListener('chemtrack:state-updated', renderGrid);
    global.addEventListener('storage', renderGrid);

    // Subtle simulated live temperature micro-drift on Zone Telemetry Strip
    setInterval(() => {
      qsa('.zone-live-temp').forEach((el) => {
        const base = parseFloat(el.textContent);
        if (!Number.isNaN(base)) {
          const delta = (Math.random() - 0.5) * 0.2;
          el.textContent = (base + delta).toFixed(1) + ' Â°C';
        }
      });
    }, 4000);

    // Section 4 (Inventory): Interactive NFPA 704 Diamond & GHS Decoder
    const nfpaState = { health: 2, flam: 3, instab: 0, spec: 'â€”' };
    const NFPA_NOTES = {
      health: ['0: Normal material', '1: Slight irritation hazard', '2: Intense/temporary hazard (PPE req.)', '3: Serious short-exposure injury (SCBA)', '4: Lethal exposure even briefly'],
      flam:   ['0: Will not burn', '1: Must be preheated (>93 Â°C)', '2: Moderate heating required (38â€“93 Â°C)', '3: Ignites at ambient temp (<23 Â°C)', '4: Flash gas at room temp'],
      instab: ['0: Normally stable', '1: Unstable if heated', '2: Violent chemical change possible', '3: Shock/heat may detonate', '4: Readily detonates at room temp']
    };
    const SPEC_CYCLE = ['â€”', 'OX', 'W', 'SA'];
    function syncNfpaUI() {
      const hEl = qs('#nfpaValHealth');
      const fEl = qs('#nfpaValFlam');
      const iEl = qs('#nfpaValInstab');
      const sEl = qs('#nfpaValSpec');
      const desc = qs('#nfpaDecoderDesc');
      if (hEl) hEl.textContent = nfpaState.health;
      if (fEl) fEl.textContent = nfpaState.flam;
      if (iEl) iEl.textContent = nfpaState.instab;
      if (sEl) sEl.textContent = nfpaState.spec;
      if (desc) {
        desc.innerHTML = `
          <div><strong>Health (${nfpaState.health}):</strong> ${NFPA_NOTES.health[nfpaState.health]}</div>
          <div><strong>Flammability (${nfpaState.flam}):</strong> ${NFPA_NOTES.flam[nfpaState.flam]}</div>
          <div><strong>Instability (${nfpaState.instab}):</strong> ${NFPA_NOTES.instab[nfpaState.instab]}</div>
          <div><strong>Special (${nfpaState.spec}):</strong> ${nfpaState.spec === 'OX' ? 'Strong Oxidizer' : nfpaState.spec === 'W' ? 'Reacts violently with Water' : nfpaState.spec === 'SA' ? 'Simple Asphyxiant Gas' : 'No special reactivity code'}</div>
        `;
      }
    }
    qsa('[data-nfpa-key]').forEach((quad) => {
      quad.addEventListener('click', () => {
        const k = quad.dataset.nfpaKey;
        if (k === 'spec') {
          nfpaState.spec = SPEC_CYCLE[(SPEC_CYCLE.indexOf(nfpaState.spec) + 1) % SPEC_CYCLE.length];
        } else {
          nfpaState[k] = (nfpaState[k] + 1) % 5;
        }
        syncNfpaUI();
      });
    });
    syncNfpaUI();

    // Section 7 (Inventory): Hazardous Waste & Spent Solvent Manifest Queue
    function renderWasteQueue() {
      const mount = qs('#invWasteList');
      if (!mount) return;
      const waste = Store.getState().wasteManifest || [];
      mount.innerHTML = waste.map(w => {
        const pct = Math.min(100, Math.round((w.volumeL / w.capL) * 100));
        return `
          <div class="glass-card" style="padding:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span class="mono-tag" style="color:var(--accent-coral);">${w.id} Â· RCRA ${escapeHtml(w.rcra)}</span>
              <span class="badge ${w.status === 'MANIFESTED' ? 'badge-safe' : 'badge-warn'}">${w.status}</span>
            </div>
            <h4 style="font-size:1rem;margin-bottom:8px;">${escapeHtml(w.stream)}</h4>
            <div class="meter-track" style="margin-bottom:6px;"><div class="meter-fill" style="width:${pct}%"></div></div>
            <div class="font-mono" style="font-size:0.78rem;color:var(--ink-muted);display:flex;justify-content:space-between;">
              <span>${w.volumeL} / ${w.capL} L</span><span>${w.zone}</span>
            </div>
          </div>
        `;
      }).join('');
    }
    qs('#invWasteForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const entry = Store.logWasteStream({
        stream: qs('#wasteStreamName').value.trim(),
        rcra: qs('#wasteRcraCode').value.trim(),
        volumeL: qs('#wasteVol').value,
        zone: qs('#wasteZone').value
      });
      showToast(`Logged spent solvent stream ${entry.id} (RCRA ${entry.rcra}).`);
      e.target.reset();
      renderWasteQueue();
    });
    renderWasteQueue();
  }

  /* ------------------------------------------------------------------------
     Page 4: COMPLIANCE & REPORTS (compliance.html)
     ------------------------------------------------------------------------ */
  function initCompliancePage() {
    const PPE_DATA = {
      Flammable: { gloves: 'Butyl Rubber / Nitrile 6-mil', eyes: 'Indirect-Vent Splash Goggles', resp: 'Organic Vapor Cartridge (NIOSH OV)', spill: 'Universal Polymer Solvent Pads', vent: 'Explosion-Proof Hood >= 100 fpm', seg: 'Keep 6m away from Class 5.1 Oxidizers & heat' },
      Corrosive: { gloves: 'Heavy Viton or Neoprene Gauntlets', eyes: 'Full Polycarbonate Face Shield + Goggles', resp: 'Acid Gas / Ammonia Cartridge', spill: 'Sodium Bicarbonate or Citric Neutralizer', vent: 'Scrubbed Acid-Rated Fume Hood', seg: 'Separate Acids (C-02) from Bases (C-01) & Azides' },
      Oxidizer: { gloves: 'Viton / Nitrile (No Organic Cotton)', eyes: 'Chemical Goggles + Face Shield', resp: 'P100 Mist/Dust Filter', spill: 'Inert Dry Sand / Silica (NO Sawdust)', vent: 'Dedicated Oxidizer Enclosure', seg: 'Strict isolation from Organics, Fuels & Acids' },
      Toxic: { gloves: 'Double-Gloved Silver Shield / Butyl', eyes: 'Sealed Chemical Goggles', resp: 'Supplied Air / P100 + OV', spill: 'Activated Carbon + Chelating Neutralizer', vent: 'Certified Carcinogen Containment Hood', seg: 'Locked Poison Vault with dual-custody signoff' }
    };

    function renderCompliance() {
      const state = Store.getState();
      const metrics = Store.computeMetrics();

      // Section 1: Score Ring
      const scoreNum = qs('#compAuditScoreText');
      const scoreRing = qs('#compAuditRingCircle');
      if (scoreNum) scoreNum.textContent = metrics.complianceScore + '%';
      if (scoreRing) {
        const r = 68;
        const circ = 2 * Math.PI * r;
        const offset = circ - (metrics.complianceScore / 100) * circ;
        scoreRing.setAttribute('stroke-dasharray', circ.toFixed(1));
        scoreRing.setAttribute('stroke-dashoffset', offset.toFixed(1));
      }

      // Section 2: Regulatory Frameworks
      const fwMount = qs('#compFrameworkGrid');
      if (fwMount) {
        fwMount.innerHTML = state.inspections.map(ins => `
          <article class="glass-card" style="padding:20px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span class="mono-tag" style="color:var(--accent-coral);">${ins.id}</span>
              <span class="badge ${ins.status === 'VERIFIED' ? 'badge-safe' : ins.status === 'DUE SOON' ? 'badge-warn' : 'badge-info'}">${ins.status}</span>
            </div>
            <h3 style="font-size:1.06rem;margin-bottom:8px;">${escapeHtml(ins.framework)}</h3>
            <p style="font-size:0.86rem;margin-bottom:12px;">${escapeHtml(ins.notes)}</p>
            <div class="font-mono" style="font-size:0.78rem;display:flex;justify-content:space-between;color:var(--ink-muted);">
              <span>Score: <strong style="color:var(--ink-primary);">${ins.score}%</strong></span>
              <span>Due: ${ins.scheduledDate}</span>
            </div>
          </article>
        `).join('');
      }

      // Section 4: Analytics SVG Charts
      const hazardChart = qs('#compHazardChart');
      if (hazardChart) {
        const entries = Object.entries(metrics.byHazard);
        const maxVal = Math.max(...entries.map(e => e[1]), 1);
        hazardChart.innerHTML = entries.map(([cls, count]) => {
          const wPct = Math.round((count / maxVal) * 100);
          const { c1, c2 } = hazardColors(cls);
          return `
            <div style="margin-bottom:14px;">
              <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:0.82rem;margin-bottom:6px;">
                <span>${cls}</span>
                <strong>${count} SKUs</strong>
              </div>
              <div style="height:12px;border-radius:999px;background:var(--bg-secondary);overflow:hidden;">
                <div style="height:100%;width:${wPct}%;border-radius:999px;background:linear-gradient(90deg, ${c1}, ${c2});transition:width 0.7s ease;"></div>
              </div>
            </div>
          `;
        }).join('');
      }

      const expiryChart = qs('#compExpirySvg');
      if (expiryChart) {
        const buckets = [
          { label: '<30d', count: state.chemicals.filter(c => Store.daysUntilExpiry(c.expiry) <= 30).length, color: '#BE123C' },
          { label: '31-90d', count: state.chemicals.filter(c => { const d = Store.daysUntilExpiry(c.expiry); return d > 30 && d <= 90; }).length, color: '#D97706' },
          { label: '91-180d', count: state.chemicals.filter(c => { const d = Store.daysUntilExpiry(c.expiry); return d > 90 && d <= 180; }).length, color: '#0F4C81' },
          { label: '180d+', count: state.chemicals.filter(c => Store.daysUntilExpiry(c.expiry) > 180).length, color: '#0F766E' }
        ];
        const maxC = Math.max(...buckets.map(b => b.count), 1);
        expiryChart.innerHTML = `
          <svg viewBox="0 0 380 180" style="width:100%;height:auto;" aria-label="Expiry Horizon Chart">
            ${buckets.map((b, i) => {
              const bh = Math.max(12, Math.round((b.count / maxC) * 110));
              const x = 28 + i * 88;
              const y = 140 - bh;
              return `
                <g>
                  <rect x="${x}" y="${y}" width="52" height="${bh}" rx="10" fill="${b.color}" opacity="0.9"></rect>
                  <text x="${x + 26}" y="${y - 8}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="currentColor">${b.count}</text>
                  <text x="${x + 26}" y="164" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="currentColor" opacity="0.72">${b.label}</text>
                </g>
              `;
            }).join('')}
          </svg>
        `;
      }

      // Section 5: Expiry & Audit Log Table
      const tableBody = qs('#compAuditTableBody');
      if (tableBody) {
        const sorted = [...state.chemicals].sort((a, b) => Store.daysUntilExpiry(a.expiry) - Store.daysUntilExpiry(b.expiry));
        tableBody.innerHTML = sorted.map(c => {
          const exp = Store.getExpiryStatus(c);
          return `
            <tr>
              <td><strong style="color:var(--ink-primary);">${escapeHtml(c.name)}</strong><br><span class="font-mono" style="font-size:0.74rem;">CAS ${c.cas}</span></td>
              <td class="font-mono">${c.batch}</td>
              <td><span class="badge ${hazardBadgeClass(c.hazardClass)}">${c.hazardClass}</span></td>
              <td class="font-mono">${c.quantity} ${c.unit}</td>
              <td class="font-mono">${c.expiry}</td>
              <td><span class="badge ${exp.badge}">${exp.label}</span></td>
              <td><span class="badge ${c.sdsVerified ? 'badge-safe' : 'badge-warn'}">${c.sdsVerified ? 'Verified' : 'Review'}</span></td>
            </tr>
          `;
        }).join('');
      }

      // Section 6 (Compliance): EPA Tier II & REACH Threshold Radar
      const thresholdMount = qs('#compThresholdRadar');
      if (thresholdMount) {
        const findQty = (id) => (state.chemicals.find(c => c.id === id)?.quantity || 0);
        const caps = [
          { name: 'Sulfuric Acid (EHS Tier II)', val: findQty('CHM-102'), cap: 50, unit: 'L', reg: 'EPA SARA 302' },
          { name: 'Benzene (SVHC Restriction)', val: findQty('CHM-103'), cap: 25, unit: 'L', reg: 'EU REACH XVII' },
          { name: 'Sodium Azide (Acute Poison Cap)', val: findQty('CHM-112'), cap: 5, unit: 'kg', reg: 'OSHA 1910.119' },
          { name: 'Flammable Bunker A Total', val: state.chemicals.filter(c => c.zoneId === 'ZONE-A').reduce((a, c) => a + c.quantity, 0), cap: 250, unit: 'L', reg: 'NFPA 30 Class 1' }
        ];
        thresholdMount.innerHTML = caps.map(t => {
          const pct = Math.min(100, Math.round((t.val / t.cap) * 100));
          return `
            <div class="glass-card" style="padding:18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="mono-tag" style="color:var(--accent-coral);">${t.reg}</span>
                <span class="badge ${pct > 75 ? 'badge-hazard' : pct > 45 ? 'badge-warn' : 'badge-safe'}">${pct}% of Cap</span>
              </div>
              <h4 style="font-size:1rem;margin-bottom:10px;">${t.name}</h4>
              <div class="meter-track" style="margin-bottom:8px;"><div class="meter-fill" style="width:${pct}%"></div></div>
              <div class="font-mono" style="font-size:0.8rem;color:var(--ink-secondary);">${t.val.toFixed(1)} / ${t.cap} ${t.unit} legal ceiling</div>
            </div>
          `;
        }).join('');
      }
    }

    // Section 5 (Compliance): Interactive Spill Drill Playbook
    const DRILLS = {
      acid: ['1. Evacuate immediate fume bench & pull localized exhaust boost.', '2. Don Viton gauntlets + polycarbonate face shield.', '3. Surround perimeter with Sodium Bicarbonate neutralizer.', '4. Verify pH 6.5â€“8.5 via indicator strip before hazardous waste bagging.'],
      solvent: ['1. Eliminate all spark/hotplate ignition sources within 6m.', '2. Engage Zone A EX-Proof ventilation purge override.', '3. Deploy vermiculite / alcohol-resistant polymer absorbent pads.', '4. Manifest spent pads under RCRA D001 sealed steel drum.'],
      azide: ['1. Lock Vault B perimeter â€” NEVER flush Sodium Azide into copper/lead drains.', '2. Wear double nitrile + P100 particulate respirator.', '3. Neutralize cautiously with nitrous acid or ceric ammonium nitrate SOP.', '4. Log mandatory dual-custody EHS incident debrief.']
    };
    function renderDrill(key) {
      const mount = qs('#compDrillSteps');
      if (!mount) return;
      const steps = DRILLS[key] || DRILLS.acid;
      mount.innerHTML = steps.map((txt, i) => `
        <label class="glass-card" style="padding:16px;display:flex;gap:10px;align-items:flex-start;cursor:pointer;">
          <input type="checkbox" style="margin-top:4px;">
          <div>
            <span class="mono-tag" style="color:var(--accent-coral);">STEP 0${i + 1}</span>
            <p style="font-size:0.88rem;margin-top:4px;">${txt}</p>
          </div>
        </label>
      `).join('');
    }
    qsa('[data-drill-key]').forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('[data-drill-key]').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderDrill(btn.dataset.drillKey);
      });
    });
    renderDrill('acid');

    function renderPpeMatrix(cls) {
      const p = PPE_DATA[cls] || PPE_DATA.Flammable;
      const mount = qs('#compPpeMatrixOut');
      if (!mount) return;
      mount.innerHTML = `
        <div class="glass-card" style="padding:18px;"><span class="mono-tag" style="color:var(--accent-coral);">Hand Protection</span><h4 style="margin-top:6px;">${p.gloves}</h4></div>
        <div class="glass-card" style="padding:18px;"><span class="mono-tag" style="color:var(--accent-coral);">Ocular Shield</span><h4 style="margin-top:6px;">${p.eyes}</h4></div>
        <div class="glass-card" style="padding:18px;"><span class="mono-tag" style="color:var(--accent-coral);">Respiratory</span><h4 style="margin-top:6px;">${p.resp}</h4></div>
        <div class="glass-card" style="padding:18px;"><span class="mono-tag" style="color:var(--accent-coral);">Spill Neutralizer</span><h4 style="margin-top:6px;">${p.spill}</h4></div>
        <div class="glass-card" style="padding:18px;"><span class="mono-tag" style="color:var(--accent-coral);">Ventilation Spec</span><h4 style="margin-top:6px;">${p.vent}</h4></div>
        <div class="glass-card" style="padding:18px;"><span class="mono-tag" style="color:var(--accent-coral);">Segregation Rule</span><h4 style="margin-top:6px;">${p.seg}</h4></div>
      `;
    }

    qsa('[data-ppe-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('[data-ppe-tab]').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderPpeMatrix(btn.dataset.ppeTab);
      });
    });

    qs('#compExportCsvBtn')?.addEventListener('click', () => {
      Store.downloadFile(`chemtrack-compliance-audit-${new Date().toISOString().slice(0, 10)}.csv`, Store.exportInventoryCSV(), 'text/csv;charset=utf-8');
      showToast('Compliance & expiry ledger exported as CSV.');
    });
    qs('#compPrintBtn')?.addEventListener('click', () => global.print());

    renderPpeMatrix('Flammable');
    renderCompliance();
    global.addEventListener('chemtrack:state-updated', renderCompliance);
  }

  /* ------------------------------------------------------------------------
     Page 5: CONTACT & SUPPORT (contact.html)
     ------------------------------------------------------------------------ */
  function initContactPage() {
    // Live Regional Hub Clocks
    function updateClocks() {
      qsa('[data-tz]').forEach(el => {
        try {
          el.textContent = new Intl.DateTimeFormat('en-GB', {
            timeZone: el.dataset.tz,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }).format(new Date());
        } catch (e) {}
      });
    }
    updateClocks();
    setInterval(updateClocks, 1000);

    // Copy Hotline
    qsa('[data-copy-phone]').forEach(btn => {
      btn.addEventListener('click', () => {
        const num = btn.dataset.copyPhone;
        navigator.clipboard?.writeText(num).catch(() => {});
        showToast(`Emergency hotline ${num} copied to clipboard.`);
      });
    });

    // Inquiry Form
    qs('#contactInquiryForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = qs('#conName').value.trim();
      const email = qs('#conEmail').value.trim();
      const cat = qs('#conCategory').value;
      const msg = qs('#conMessage').value.trim();
      if (!name || !email || !msg) return;

      const state = Store.getState();
      const ticketId = 'TKT-' + Math.floor(10000 + Math.random() * 89999);
      state.inquiries = state.inquiries || [];
      state.inquiries.unshift({ ticketId, name, email, cat, msg, createdAt: new Date().toISOString() });
      Store.saveState(state);

      const confirmEl = qs('#contactConfirmBox');
      if (confirmEl) {
        confirmEl.style.display = 'block';
        confirmEl.innerHTML = `<strong>Dispatch Confirmed Â· ${ticketId}</strong><p style="font-size:0.88rem;margin-top:4px;">Your ${escapeHtml(cat)} request has been routed to our on-call chemical safety specialist.</p>`;
      }
      showToast(`Support ticket ${ticketId} dispatched.`);
      e.target.reset();
    });

    // Spring FAQ Accordion
    qsa('.faq-trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const wasOpen = item.classList.contains('is-open');
        qsa('.faq-item').forEach(i => i.classList.remove('is-open'));
        if (!wasOpen) item.classList.add('is-open');
      });
    });

    // Section 4 (Contact): Interactive SLA Routing Matrix
    const SLA_ROUTES = {
      p1: { sla: '< 5 Minutes', hub: 'CHEMTREC + On-Site EHS Officer', path: ['Bench Sensor Trigger', 'Zone Quarantine Lock', '24/7 Hazmat Command'], note: 'Immediate voice bridge and fume-hood ventilation override dispatched.' },
      p2: { sla: '< 20 Minutes', hub: 'Zurich / Boston Regulatory Counsel', path: ['SDS Vault Query', 'Toxicology Review', '16-Sec PDF Revision'], note: 'Verified CAS H/P-statement revision pushed directly to Inventory Vault.' },
      p3: { sla: '< 2 Hours', hub: 'Singapore Cleanroom Telemetry', path: ['Thermistor Drift Alert', 'Remote Probe Zeroing', 'Calibration Certificate'], note: 'NIST-traceable zone temperature & humidity sensor recalibration scheduled.' }
    };
    function renderSla(tier) {
      const r = SLA_ROUTES[tier] || SLA_ROUTES.p1;
      const out = qs('#contactSlaOut');
      if (!out) return;
      out.innerHTML = `
        <div class="sla-pipeline" style="margin-bottom:14px;">
          ${r.path.map((node, idx) => `
            <div class="glass-card" style="padding:14px;text-align:center;">
              <span class="mono-tag" style="color:var(--accent-coral);">HOP 0${idx + 1}</span>
              <h4 style="font-size:0.96rem;margin-top:4px;">${node}</h4>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;align-items:center;">
          <span class="badge badge-coral">SLA Guarantee: ${r.sla}</span>
          <span class="font-mono" style="font-size:0.82rem;color:var(--ink-secondary);">${r.hub} â€” ${r.note}</span>
        </div>
      `;
    }
    qsa('[data-sla-tier]').forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('[data-sla-tier]').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderSla(btn.dataset.slaTier);
      });
    });
    renderSla('p1');

    // Section 6 (Contact): Safety Training Workshop Booking
    qs('#contactWorkshopForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const booking = Store.bookWorkshop({
        topic: qs('#wksTopic').value,
        teamSize: qs('#wksTeamSize').value,
        date: qs('#wksDate').value,
        email: qs('#wksEmail').value.trim()
      });
      showToast(`Safety workshop ${booking.id} reserved for ${booking.date}.`);
      const box = qs('#wksConfirmBox');
      if (box) {
        box.style.display = 'block';
        box.innerHTML = `<strong>Confirmed Â· ${booking.id}</strong> â€” ${escapeHtml(booking.topic)} for ${booking.teamSize} lab personnel on <span class="font-mono">${booking.date}</span>.`;
      }
      e.target.reset();
    });
  }

  /* ------------------------------------------------------------------------
     Page 6: UNIFIED AUTH PORTAL (login.html)
     ------------------------------------------------------------------------ */
  function initLoginPage() {
    const HOME = 'index.html';
    const loginCard = qs('#authLoginCard');
    const regCard = qs('#authRegisterCard');
    const modeTabs = qsa('[data-auth-mode]');
    const errEl = qs('#authErrorMsg');

    function setMode(mode) {
      modeTabs.forEach(t => t.classList.toggle('is-active', t.dataset.authMode === mode));
      if (loginCard) loginCard.style.display = mode === 'login' ? 'block' : 'none';
      if (regCard) regCard.style.display = mode === 'register' ? 'block' : 'none';
      if (errEl) errEl.textContent = '';
    }

    modeTabs.forEach(tab => {
      tab.addEventListener('click', () => setMode(tab.dataset.authMode));
    });

    qs('#authLoginForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = Store.login(qs('#loginEmail').value, qs('#loginPass').value);
      if (!res.ok) {
        if (errEl) errEl.textContent = res.error;
        showToast(res.error, 'error');
        return;
      }
      showToast(`Welcome back, ${res.user.name}. Redirecting...`);
      setTimeout(() => { global.location.href = HOME; }, 420);
    });

    qs('#authRegisterForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = Store.register({
        name: qs('#regName').value,
        email: qs('#regEmail').value,
        password: qs('#regPass').value,
        role: 'researcher',
        bay: qs('#regBay').value
      });
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      showToast(`Account created for ${res.user.name}. Redirecting...`);
      setTimeout(() => { global.location.href = HOME; }, 420);
    });

    qsa('[data-social]').forEach(btn => {
      btn.addEventListener('click', () => {
        const provider = btn.dataset.social;
        Store.setSession({
          id: `SOCIAL-${provider}`,
          name: `${provider} User`,
          email: `${provider.toLowerCase()}@social.chemtrack.io`,
          role: 'researcher',
          bay: 'Synthesis Bay A',
          clearance: 'Level 3 Bio-Chem'
        });
        showToast(`Signed in with ${provider}. Redirecting...`);
        setTimeout(() => { global.location.href = HOME; }, 420);
      });
    });

    setMode('login');
  }

  /* ------------------------------------------------------------------------
     Page 7: RESEARCHER DASHBOARD (dashboard.html)
     ------------------------------------------------------------------------ */
  function initDashboardPage() {
    function renderDashboard() {
      const state = Store.getState();
      const session = Store.getSession();
      const user = session || { name: 'Dr. Elena Vance (Demo Session)', email: 'elena.vance@chemtrack.io', role: 'researcher', bay: 'Synthesis Bay A & D', clearance: 'Level 3 Bio-Chem' };

      const nameEl = qs('#dashUserName');
      const metaEl = qs('#dashUserMeta');
      const authStatusBadge = qs('#dashSessionBadge');
      if (nameEl) nameEl.textContent = user.name;
      if (metaEl) metaEl.textContent = `${user.bay} Â· ${user.clearance} Â· ${user.email}`;
      if (authStatusBadge) authStatusBadge.textContent = session ? 'LIVE AUTHENTICATED SESSION' : 'DEMO PREVIEW MODE (SIGN IN VIA PORTAL)';

      // Populate Dispense Chemical Dropdown + Quick Dispense Select
      const dispSelect = qs('#dispChemSelect');
      if (dispSelect) {
        const prev = dispSelect.value;
        dispSelect.innerHTML = state.chemicals.map(c => `<option value="${c.id}">${escapeHtml(c.name)} â€” ${c.quantity} ${c.unit} avail (${c.zoneId})</option>`).join('');
        if (prev && state.chemicals.some(c => c.id === prev)) dispSelect.value = prev;
      }

      // Section 2: KPI Cards
      const myMoves = state.movements.filter(m => m.action === 'DISPENSE');
      const totalDispensed = myMoves.reduce((acc, m) => acc + Math.abs(m.delta), 0).toFixed(1);
      const expiringSoon = state.chemicals.filter(c => Store.daysUntilExpiry(c.expiry) <= 30).length;
      const kpiMount = qs('#dashKpiGrid');
      if (kpiMount) {
        kpiMount.innerHTML = `
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-coral);">Active Bench SKUs</span><div class="font-mono" style="font-size:2rem;font-weight:700;margin-top:8px;">${state.chemicals.length}</div><p style="font-size:0.82rem;">Synced with Admin Vault</p></div>
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-coral);">Total Dispensed</span><div class="font-mono" style="font-size:2rem;font-weight:700;margin-top:8px;">${totalDispensed} <span style="font-size:1rem;">L/kg</span></div><p style="font-size:0.82rem;">${myMoves.length} logged withdrawals</p></div>
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-hazard);">Critical Expiries</span><div class="font-mono" style="font-size:2rem;font-weight:700;margin-top:8px;color:var(--accent-hazard);">${expiringSoon}</div><p style="font-size:0.82rem;">Compounds expiring â‰¤ 30 days</p></div>
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-safe);">Safety Score</span><div class="font-mono" style="font-size:2rem;font-weight:700;margin-top:8px;color:var(--accent-safe);">99.6%</div><p style="font-size:0.82rem;">Zero containment anomalies</p></div>
        `;
      }

      // Section 4: Assigned Storage Bay & Active SDS Grid
      const bayGrid = qs('#dashBayGrid');
      if (bayGrid) {
        const assigned = state.chemicals.filter(c => c.zoneId === 'ZONE-A' || c.zoneId === 'ZONE-D' || c.zoneId === 'ZONE-B').slice(0, 6);
        bayGrid.innerHTML = assigned.map(c => {
          const pct = (c.quantity / c.capacity) * 100;
          return `
            <article class="glass-card chem-card" data-cursor="SDS">
              <div class="chem-card-top">
                <div>
                  <span class="mono-tag" style="color:var(--ink-muted);">${c.zoneId} Â· CAS ${c.cas}</span>
                  <h3 style="font-size:1.05rem;margin-top:3px;">${escapeHtml(c.name)}</h3>
                </div>
                <span class="badge ${hazardBadgeClass(c.hazardClass)}">${c.hazardClass}</span>
              </div>
              <div class="chem-body-row">
                ${renderLiquidTankSVG(pct, c.hazardClass, 'dash-' + c.id)}
                <div style="flex:1;">
                  <div class="font-mono" style="font-size:1.22rem;font-weight:700;">${c.quantity} / ${c.capacity} ${c.unit}</div>
                  <div class="font-mono" style="font-size:0.74rem;color:var(--ink-muted);margin:4px 0 10px;">PPE: ${escapeHtml(c.ppe.gloves)}</div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-glass btn-sm" data-open-sds="${c.id}">Open SDS</button>
                    <button type="button" class="btn btn-primary btn-sm" data-prefill-dispense="${c.id}">Dispense</button>
                  </div>
                </div>
              </div>
            </article>
          `;
        }).join('');
      }

      // Section 5: Dispense History & Expiry Watchlist
      const histBody = qs('#dashHistoryBody');
      if (histBody) {
        histBody.innerHTML = state.movements.slice(0, 8).map(m => `
          <tr>
            <td class="font-mono">${m.id}</td>
            <td><strong style="color:var(--ink-primary);">${escapeHtml(m.chemName)}</strong></td>
            <td><span class="badge ${m.action === 'DISPENSE' ? 'badge-coral' : m.action === 'RESTOCK' ? 'badge-safe' : 'badge-info'}">${m.action}</span></td>
            <td class="font-mono">${m.delta > 0 ? '+' : ''}${m.delta} ${m.unit}</td>
            <td>${escapeHtml(m.purpose)}</td>
            <td class="font-mono" style="font-size:0.76rem;">${m.timestamp.slice(0, 16).replace('T', ' ')}</td>
          </tr>
        `).join('');
      }

      // Section 6: Checklist Sync
      qsa('[data-check-key]').forEach(cb => {
        cb.checked = !!state.checklist[cb.dataset.checkKey];
      });
    }

    qs('#dashQuickJumpForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (qs('#dashQuickInput').value || '').trim().toLowerCase();
      const match = Store.getState().chemicals.find(c => c.name.toLowerCase().includes(q) || c.cas.includes(q));
      if (!match) {
        showToast('No compound matched that name or CAS.', 'warn');
        return;
      }
      qs('#dispChemSelect').value = match.id;
      qs('#dispChemSelect').scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast(`Selected ${match.name} for dispensing.`);
    });

    qs('#dashDispenseForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const chemId = qs('#dispChemSelect').value;
      const amount = qs('#dispAmount').value;
      const purpose = qs('#dispPurpose').value;
      const mode = qs('#dispActionType').value;
      const sess = Store.getSession();

      if (mode === 'request') {
        const res = Store.requestStock({ chemId, qty: amount, reason: purpose, requester: sess ? sess.name : 'Dr. Elena Vance' });
        if (res.ok) showToast(`Replenishment request ${res.request.id} submitted to Admin HUD.`);
      } else {
        const res = Store.dispenseChemical({ chemId, amount, purpose, userName: sess ? sess.name : 'Dr. Elena Vance' });
        if (!res.ok) {
          showToast(res.error, 'error');
          return;
        }
        showToast(`Dispensed ${amount} ${res.chemical.unit} of ${res.chemical.name}. Stock synced to ${res.chemical.quantity} ${res.chemical.unit}.`);
      }
      qs('#dispAmount').value = '';
      qs('#dispPurpose').value = '';
      renderDashboard();
    });

    qs('#dashLogoutBtn')?.addEventListener('click', () => {
      Store.logout();
      showToast('Signed out of researcher session.');
      setTimeout(() => { global.location.href = 'login.html'; }, 350);
    });

    document.addEventListener('click', (e) => {
      if (document.body.dataset.page !== 'dashboard') return;
      const sdsBtn = e.target.closest('[data-open-sds]');
      const dispBtn = e.target.closest('[data-prefill-dispense]');
      if (sdsBtn) openSdsModal(sdsBtn.dataset.openSds);
      if (dispBtn) {
        qs('#dispChemSelect').value = dispBtn.dataset.prefillDispense;
        qs('#dashDispenseForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    qsa('[data-check-key]').forEach(cb => {
      cb.addEventListener('change', () => {
        const state = Store.getState();
        state.checklist[cb.dataset.checkKey] = cb.checked;
        Store.saveState(state);
        showToast('Safety pre-check synced.');
      });
    });

    renderDashboard();
    global.addEventListener('chemtrack:state-updated', renderDashboard);
    global.addEventListener('storage', renderDashboard);
  }

  /* ------------------------------------------------------------------------
     Page 8: ADMIN COMMAND CENTER (admin.html)
     ------------------------------------------------------------------------ */
  function initAdminPage() {
    let editingChemId = null;

    function renderAdmin() {
      const state = Store.getState();
      const metrics = Store.computeMetrics();
      const sess = Store.getSession();
      const adminNameEl = qs('#adminUserTitle');
      if (adminNameEl) adminNameEl.textContent = sess && sess.role === 'admin' ? sess.name : 'Marcus Thorne Â· Chief Safety Officer';

      // Section 1: Telemetry KPIs
      const kpiMount = qs('#adminKpiGrid');
      if (kpiMount) {
        kpiMount.innerHTML = `
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-coral);">Total Active SKUs</span><div class="font-mono" style="font-size:2.1rem;font-weight:700;margin-top:6px;">${metrics.totalSkus}</div><p style="font-size:0.82rem;">${metrics.lowStock} tanks below 35% threshold</p></div>
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-hazard);">Critical Expiries</span><div class="font-mono" style="font-size:2.1rem;font-weight:700;margin-top:6px;color:var(--accent-hazard);">${metrics.criticalExpiries}</div><p style="font-size:0.82rem;">Requires replacement within 30d</p></div>
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-safe);">Compliance Rating</span><div class="font-mono" style="font-size:2.1rem;font-weight:700;margin-top:6px;color:var(--accent-safe);">${metrics.complianceScore}%</div><p style="font-size:0.82rem;">${metrics.sdsVerifiedCount}/${metrics.totalSkus} SDS verified</p></div>
          <div class="glass-card" style="padding:20px;"><span class="mono-tag" style="color:var(--accent-warning);">Movements &amp; Requests</span><div class="font-mono" style="font-size:2.1rem;font-weight:700;margin-top:6px;">${state.movements.length} <span style="font-size:0.95rem;color:var(--accent-coral);">(${metrics.pendingRequests} pending)</span></div><p style="font-size:0.82rem;">Real-time ledger active</p></div>
        `;
      }

      // Section 2: Stock & Batch CRUD Table
      const crudBody = qs('#adminStockTableBody');
      if (crudBody) {
        const searchQ = (qs('#adminStockSearch')?.value || '').trim().toLowerCase();
        const rows = state.chemicals.filter(c => !searchQ || c.name.toLowerCase().includes(searchQ) || c.cas.includes(searchQ));
        crudBody.innerHTML = rows.map(c => {
          const pct = Math.round((c.quantity / c.capacity) * 100);
          const exp = Store.getExpiryStatus(c);
          return `
            <tr>
              <td><strong style="color:var(--ink-primary);">${escapeHtml(c.name)}</strong><br><span class="font-mono" style="font-size:0.75rem;">CAS ${c.cas} Â· ${c.formula}</span></td>
              <td><span class="badge ${hazardBadgeClass(c.hazardClass)}">${c.hazardClass}</span></td>
              <td class="font-mono"><strong>${c.quantity}</strong> / ${c.capacity} ${c.unit} <span style="color:var(--ink-muted);">(${pct}%)</span></td>
              <td class="font-mono">${c.zoneId}</td>
              <td><span class="badge ${exp.badge}">${c.expiry}</span></td>
              <td>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-glass btn-sm" data-admin-restock="${c.id}">+5</button>
                  <button type="button" class="btn btn-glass btn-sm" data-admin-edit="${c.id}">Edit</button>
                  <button type="button" class="btn btn-danger btn-sm" data-admin-del="${c.id}">Delete</button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }

      // Section 3: Storage Locations & Temp Zone Monitor
      const zonesMount = qs('#adminZonesGrid');
      if (zonesMount) {
        zonesMount.innerHTML = state.zones.map(z => {
          const skusInZone = state.chemicals.filter(c => c.zoneId === z.id).length;
          return `
            <article class="glass-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="mono-tag" style="color:var(--accent-coral);">${z.id}</span>
                <span class="badge ${z.locked ? 'badge-hazard' : 'badge-safe'}">${z.locked ? 'QUARANTINED' : z.status}</span>
              </div>
              <h3 style="font-size:1.1rem;margin-bottom:8px;">${escapeHtml(z.name)}</h3>
              <div class="font-mono" style="font-size:0.84rem;color:var(--ink-secondary);display:flex;flex-direction:column;gap:4px;margin-bottom:14px;">
                <span>Sensor Temp: <strong>${z.currentTemp} Â°C</strong> (Target ${z.targetTemp})</span>
                <span>Humidity: <strong>${z.humidity}%</strong> Â· SKUs Stored: <strong>${skusInZone}</strong></span>
                <span>Ventilation: ${escapeHtml(z.ventilation)}</span>
              </div>
              <button type="button" class="btn ${z.locked ? 'btn-primary' : 'btn-danger'} btn-sm" data-toggle-zone="${z.id}">
                ${z.locked ? 'Unlock Containment Zone' : 'Engage Quarantine Lock'}
              </button>
            </article>
          `;
        }).join('');
      }

      // Section 4: SDS Verification & Inspections
      const sdsInspMount = qs('#adminInspectionsGrid');
      if (sdsInspMount) {
        const unverified = state.chemicals.filter(c => !c.sdsVerified);
        sdsInspMount.innerHTML = `
          ${state.inspections.map(ins => `
            <div class="glass-card" style="padding:18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="mono-tag">${ins.id}</span>
                <span class="badge ${ins.status === 'VERIFIED' ? 'badge-safe' : 'badge-warn'}">${ins.status}</span>
              </div>
              <h4 style="font-size:1rem;margin-bottom:6px;">${escapeHtml(ins.framework)}</h4>
              <p style="font-size:0.84rem;margin-bottom:12px;">Inspector: ${escapeHtml(ins.inspector)} Â· Score: <strong>${ins.score}%</strong></p>
              <button type="button" class="btn btn-glass btn-sm" data-complete-insp="${ins.id}">Mark Audit Verified</button>
            </div>
          `).join('')}
          ${unverified.map(c => `
            <div class="glass-card" style="padding:18px;border-color:rgba(207,83,118,0.45);">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="badge badge-warn">SDS Review Needed</span>
                <span class="font-mono" style="font-size:0.75rem;">${c.cas}</span>
              </div>
              <h4 style="font-size:1rem;margin-bottom:6px;">${escapeHtml(c.name)}</h4>
              <p style="font-size:0.84rem;margin-bottom:12px;">Current revision: ${c.sdsRevision}</p>
              <button type="button" class="btn btn-primary btn-sm" data-verify-sds="${c.id}">Verify 16-Sec SDS</button>
            </div>
          `).join('')}
        `;
      }

      // Section 5: Pending Requests + Movement Ledger
      const reqMount = qs('#adminRequestsList');
      if (reqMount) {
        reqMount.innerHTML = state.requests.length ? state.requests.map(r => `
          <div class="glass-card" style="padding:16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <div>
              <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;">
                <span class="mono-tag">${r.id}</span>
                <span class="badge ${r.status === 'APPROVED' ? 'badge-safe' : r.status === 'REJECTED' ? 'badge-hazard' : 'badge-warn'}">${r.status}</span>
              </div>
              <strong>${escapeHtml(r.chemName)} (+${r.qty} ${r.unit})</strong>
              <p style="font-size:0.84rem;">By ${escapeHtml(r.requester)} â€” ${escapeHtml(r.reason)}</p>
            </div>
            ${r.status === 'PENDING' ? `
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-primary btn-sm" data-resolve-req="${r.id}:APPROVED">Approve &amp; Restock</button>
                <button type="button" class="btn btn-danger btn-sm" data-resolve-req="${r.id}:REJECTED">Reject</button>
              </div>
            ` : ''}
          </div>
        `).join('') : '<p>No stock requests logged.</p>';
      }

      const movBody = qs('#adminMovementsBody');
      if (movBody) {
        movBody.innerHTML = state.movements.slice(0, 12).map(m => `
          <tr>
            <td class="font-mono">${m.id}</td>
            <td><strong style="color:var(--ink-primary);">${escapeHtml(m.chemName)}</strong></td>
            <td><span class="badge ${m.action === 'DISPENSE' ? 'badge-coral' : m.action === 'RESTOCK' || m.action === 'ADD_SKU' ? 'badge-safe' : 'badge-info'}">${m.action}</span></td>
            <td class="font-mono">${m.delta > 0 ? '+' : ''}${m.delta} ${m.unit}</td>
            <td>${escapeHtml(m.user)}</td>
            <td>${escapeHtml(m.purpose)}</td>
            <td class="font-mono" style="font-size:0.75rem;">${m.timestamp.slice(0, 16).replace('T', ' ')}</td>
          </tr>
        `).join('');
      }
    }

    // Modal for Add / Edit Chemical
    const modal = qs('#adminCrudModal');
    function openCrudModal(chem) {
      editingChemId = chem ? chem.id : null;
      qs('#crudModalTitle').textContent = chem ? `Edit Compound Â· ${chem.id}` : 'Register New Chemical SKU';
      qs('#crudName').value = chem ? chem.name : '';
      qs('#crudFormula').value = chem ? chem.formula : '';
      qs('#crudCas').value = chem ? chem.cas : '';
      qs('#crudHazard').value = chem ? chem.hazardClass : 'Flammable';
      qs('#crudQty').value = chem ? chem.quantity : 15;
      qs('#crudCap').value = chem ? chem.capacity : 25;
      qs('#crudUnit').value = chem ? chem.unit : 'L';
      qs('#crudZone').value = chem ? chem.zoneId : 'ZONE-A';
      qs('#crudBatch').value = chem ? chem.batch : 'CT-' + Math.floor(1000 + Math.random() * 8999);
      qs('#crudExpiry').value = chem ? chem.expiry : new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);
      modal.classList.add('is-open');
    }

    qs('#adminOpenAddModalBtn')?.addEventListener('click', () => openCrudModal(null));
    qs('#crudModalCloseBtn')?.addEventListener('click', () => modal.classList.remove('is-open'));
    modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('is-open'); });

    qs('#adminCrudForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const payload = {
        name: qs('#crudName').value.trim(),
        formula: qs('#crudFormula').value.trim(),
        cas: qs('#crudCas').value.trim(),
        hazardClass: qs('#crudHazard').value,
        quantity: Number(qs('#crudQty').value),
        capacity: Number(qs('#crudCap').value),
        unit: qs('#crudUnit').value,
        zoneId: qs('#crudZone').value,
        batch: qs('#crudBatch').value.trim(),
        expiry: qs('#crudExpiry').value
      };
      if (editingChemId) {
        Store.updateChemical(editingChemId, payload);
        showToast(`Updated ${payload.name} (${payload.quantity} ${payload.unit}) in live storage.`);
      } else {
        const added = Store.addChemical(payload);
        showToast(`Registered ${added.name} (${added.id}) across all views.`);
      }
      modal.classList.remove('is-open');
      renderAdmin();
    });

    qs('#adminStockSearch')?.addEventListener('input', renderAdmin);
    qs('#adminResetSeedBtn')?.addEventListener('click', () => {
      Store.resetState();
      showToast('Demo inventory, zones & audit seed restored.');
      renderAdmin();
    });
    qs('#adminExportCsvBtn')?.addEventListener('click', () => {
      Store.downloadFile('chemtrack-admin-inventory.csv', Store.exportInventoryCSV(), 'text/csv;charset=utf-8');
      showToast('Inventory CSV exported.');
    });
    qs('#adminExportJsonBtn')?.addEventListener('click', () => {
      Store.downloadFile('chemtrack-full-backup.json', JSON.stringify(Store.getState(), null, 2), 'application/json');
      showToast('Full JSON audit ledger backup exported.');
    });
    qs('#adminPrintBtn')?.addEventListener('click', () => global.print());
    qs('#adminLogoutBtn')?.addEventListener('click', () => {
      Store.logout();
      global.location.href = 'login.html';
    });

    document.addEventListener('click', (e) => {
      if (document.body.dataset.page !== 'admin') return;
      const editBtn = e.target.closest('[data-admin-edit]');
      const delBtn = e.target.closest('[data-admin-del]');
      const restockBtn = e.target.closest('[data-admin-restock]');
      const zoneBtn = e.target.closest('[data-toggle-zone]');
      const inspBtn = e.target.closest('[data-complete-insp]');
      const sdsBtn = e.target.closest('[data-verify-sds]');
      const reqBtn = e.target.closest('[data-resolve-req]');

      if (editBtn) {
        const chem = Store.getChemicalById(editBtn.dataset.adminEdit);
        if (chem) openCrudModal(chem);
      } else if (delBtn) {
        const id = delBtn.dataset.adminDel;
        const chem = Store.getChemicalById(id);
        if (chem) {
          Store.deleteChemical(id);
          showToast(`Removed ${chem.name} from active ledger.`, 'warn');
          renderAdmin();
        }
      } else if (restockBtn) {
        const id = restockBtn.dataset.adminRestock;
        const chem = Store.getChemicalById(id);
        if (chem) {
          Store.updateChemical(id, { quantity: chem.quantity + 5, reason: 'Quick Admin +5 Restock' });
          showToast(`Restocked +5 ${chem.unit} to ${chem.name}.`);
          renderAdmin();
        }
      } else if (zoneBtn) {
        const z = Store.toggleZoneLock(zoneBtn.dataset.toggleZone);
        if (z) showToast(`${z.id} status set to ${z.status}.`);
        renderAdmin();
      } else if (inspBtn) {
        Store.completeInspection(inspBtn.dataset.completeInsp);
        showToast('Regulatory inspection marked verified.');
        renderAdmin();
      } else if (sdsBtn) {
        Store.verifySds(sdsBtn.dataset.verifySds);
        showToast('16-Section SDS verification badge updated.');
        renderAdmin();
      } else if (reqBtn) {
        const [reqId, dec] = reqBtn.dataset.resolveReq.split(':');
        Store.resolveRequest(reqId, dec);
        showToast(`Request ${reqId} ${dec.toLowerCase()}.`);
        renderAdmin();
      }
    });

    renderAdmin();
    global.addEventListener('chemtrack:state-updated', renderAdmin);
    global.addEventListener('storage', renderAdmin);
  }

  /* ------------------------------------------------------------------------
     Page 9: CREATIVE 404 (404.html)
     ------------------------------------------------------------------------ */
  function init404Page() {
    const beaker = qs('#beaker404Svg');
    beaker?.addEventListener('click', () => {
      if (global.gsap) {
        global.gsap.fromTo(beaker, { rotation: -8 }, { rotation: 0, duration: 0.65, ease: 'elastic.out(1.2, 0.35)' });
      }
      showToast('Reagent stabilized! Try a valid compound CAS or module below.');
    });

    const recentMount = qs('#recent404Shortcuts');
    if (recentMount) {
      const state = Store.getState();
      const ids = state.recentLookups || [];
      const list = ids.map(id => Store.getChemicalById(id)).filter(Boolean);
      const showList = list.length ? list : state.chemicals.slice(0, 4);
      recentMount.innerHTML = showList.map(c => `
        <button type="button" class="glass-card" style="padding:16px;text-align:left;cursor:pointer;" data-open-sds="${c.id}">
          <span class="mono-tag" style="color:var(--accent-coral);">CAS ${c.cas}</span>
          <h4 style="margin-top:4px;font-size:1rem;">${escapeHtml(c.name)}</h4>
          <span class="font-mono" style="font-size:0.78rem;color:var(--ink-muted);">${c.formula} Â· ${c.quantity} ${c.unit}</span>
        </button>
      `).join('');
    }

    qs('#search404Form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (qs('#search404Input').value || '').trim().toLowerCase();
      if (!q) return;
      const routeMap = { inventory: 'inventory.html', sds: 'inventory.html', compliance: 'compliance.html', admin: 'admin.html', dashboard: 'dashboard.html', login: 'login.html', contact: 'contact.html', about: 'about.html' };
      for (const [k, url] of Object.entries(routeMap)) {
        if (q.includes(k)) { global.location.href = url; return; }
      }
      const match = Store.getState().chemicals.find(c => c.name.toLowerCase().includes(q) || c.cas.includes(q));
      if (match) { openSdsModal(match.id); } else { showToast('No matching route or CAS found. Redirecting to Inventory...', 'warn'); }
    });

    document.addEventListener('click', (e) => {
      if (document.body.dataset.page !== '404') return;
      const btn = e.target.closest('[data-open-sds]');
      if (btn) openSdsModal(btn.dataset.openSds);
    });
  }

  /* ------------------------------------------------------------------------
     Page 10: MAINTENANCE (maintenance.html)
     ------------------------------------------------------------------------ */
  function initMaintenancePage() {
    let remainingSec = 3 * 3600 + 42 * 60 + 18;
    function tick() {
      if (remainingSec > 0) remainingSec--;
      const d = Math.floor(remainingSec / 86400);
      const h = Math.floor((remainingSec % 86400) / 3600);
      const m = Math.floor((remainingSec % 3600) / 60);
      const s = remainingSec % 60;
      const set = (id, v) => { const el = qs(id); if (el) el.textContent = String(v).padStart(2, '0'); };
      set('#maintDays', d);
      set('#maintHours', h);
      set('#maintMins', m);
      set('#maintSecs', s);
    }
    tick();
    setInterval(tick, 1000);

    qs('#maintOfflineCsvBtn')?.addEventListener('click', () => {
      Store.downloadFile('chemtrack-emergency-offline-sds.csv', Store.exportInventoryCSV(), 'text/csv;charset=utf-8');
      showToast('Emergency Offline SDS Registry downloaded.');
    });

    qs('#maintAlertForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = qs('#maintAlertEmail').value.trim();
      if (!email) return;
      const state = Store.getState();
      state.alertsSubscribed = state.alertsSubscribed || [];
      state.alertsSubscribed.push({ email, at: new Date().toISOString() });
      Store.saveState(state);
      showToast(`Containment restoration alerts enabled for ${email}.`);
      e.target.reset();
    });
  }

  /* ------------------------------------------------------------------------
     First-visit home preloader & home-first routing
     ------------------------------------------------------------------------ */
  const PRELOADER_KEY = 'chemtrack_preloader_seen';
  const HOME_PAGE = 'index.html';

  function isHomePage() {
    return (document.body.dataset.page || '') === 'home';
  }

  function enforceHomeFirstVisit() {
    // Ensure first website entry lands on home page (once per session)
    const seen = safeSessionGet(PRELOADER_KEY) === '1';
    if (!isHomePage() && !seen) {
      global.location.replace(HOME_PAGE);
      return true;
    }
    return false;
  }

  function initHomePreloader() {
    if (!isHomePage()) return;
    const preloader = qs('#ctPreloader');
    if (!preloader) return;

    const seen = safeSessionGet(PRELOADER_KEY) === '1';
    if (seen) {
      document.documentElement.classList.remove('ct-show-preloader');
      preloader.classList.remove('is-active', 'is-leaving');
      preloader.style.display = 'none';
      return;
    }

    // Inline script in index.html is the primary controller (with hard fallback).
    // This is only a safety net in case it didn't run.
    if (preloader.dataset.done === '1') return;
    if (!preloader.classList.contains('is-active') && !document.documentElement.classList.contains('ct-show-preloader')) {
      return;
    }

    const finish = () => {
      if (preloader.dataset.done === '1') return;
      preloader.dataset.done = '1';
      preloader.classList.add('is-leaving');
      preloader.setAttribute('aria-hidden', 'true');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.documentElement.classList.remove('ct-show-preloader');
      safeSessionSet(PRELOADER_KEY, '1');
      setTimeout(() => {
        preloader.classList.remove('is-active', 'is-leaving');
        preloader.style.display = 'none';
      }, 500);
    };

    setTimeout(finish, 2600);
    if (document.readyState === 'complete') finish();
    else global.addEventListener('load', finish, { once: true });
  }

  /* ------------------------------------------------------------------------
     Boot Sequence
     ------------------------------------------------------------------------ */
  // Redirect to home on very first site entry (before mounting UI)
  if (enforceHomeFirstVisit()) {
    // stop further boot on this page
  } else {
    const boot = () => {
      initHomePreloader();
      mountSharedChrome();
      mountCurtainAndTransitions();

      const page = document.body.dataset.page;
      const initMap = {
        home: initHomePage,
        about: initAboutPage,
        inventory: initInventoryPage,
        compliance: initCompliancePage,
        contact: initContactPage,
        login: initLoginPage,
        dashboard: initDashboardPage,
        admin: initAdminPage,
        '404': init404Page,
        maintenance: initMaintenancePage
      };
      if (initMap[page]) initMap[page]();

      initCursorAndTilt();
      initMotion();
      if (global.ScrollTrigger) {
        global.ScrollTrigger.refresh();
        if (global.addEventListener) {
          global.addEventListener('load', () => global.ScrollTrigger && global.ScrollTrigger.refresh());
        }
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  global.ChemUI = {
    openSdsModal,
    closeSdsModal,
    showToast,
    renderLiquidTankSVG,
    renderGhsDiamondSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);

