/**
 * ============================================================================
 *  SURYA S — 3D VIRTUAL INTRO + SCROLL & POP-UP RESUME CONTROLLER
 * ============================================================================
 */
(function () {
  'use strict';

  const DATA = window.PORTFOLIO_DATA || {};

  // DOM References
  const worldMonolith = document.getElementById('world-monolith');
  const introFace = document.getElementById('intro-face');
  const introRig = document.getElementById('intro-parallax-rig');
  const spideyHero = document.getElementById('spiderman-cutout');
  const suryaHero = document.getElementById('surya-hero-cutout');
  const rimGlow = document.getElementById('spiderman-rim-glow');
  const leftSidePopup = document.getElementById('left-side-popup');
  const leftSidePopupBtn = document.getElementById('left-side-popup-btn');
  const leftSidePopupImg = document.getElementById('left-side-popup-img');
  const bgSuryaLayer = document.getElementById('bg-surya-layer');
  const introWelcomeStage = document.getElementById('intro-welcome-stage');
  const introFlowStage = document.getElementById('intro-onebyone-stage');
  const backBackdrop = document.getElementById('back-image-backdrop');
  const btnEnterPortfolio = document.getElementById('btn-enter-portfolio');
  const btnReplayJump = document.getElementById('btn-replay-jump');
  const btnFlipFront = document.getElementById('btn-flip-front');
  const btnSfx = document.getElementById('btn-sfx');
  const sfxState = document.getElementById('sfx-state');

  const pageViews = Array.from(document.querySelectorAll('.page-view'));
  const btnPrevPage = document.getElementById('btn-prev-page');
  const btnNextPage = document.getElementById('btn-next-page');
  const pageStatusLabel = document.getElementById('page-status-label');
  const scrollProgressFill = document.getElementById('scroll-progress-fill');

  // Pop-Up Modal Refs
  const detailModal = document.getElementById('detail-popup-modal');
  const popupBackdrop = document.getElementById('popup-backdrop');
  const popupClose = document.getElementById('popup-close');
  const popupTitle = document.getElementById('popup-title');
  const popupBody = document.getElementById('popup-body');
  const popupCounter = document.getElementById('popup-counter');
  const popupPrev = document.getElementById('popup-prev');
  const popupNext = document.getElementById('popup-next');

  // State
  let isBack = false;
  let currentPage = 0;
  let introHeld = false;
  let sfxEnabled = true;
  let autoFlipRaf = null;
  let autoFlipStart = 0;
  const AUTO_FLIP_DELAY_MS = 4200;
  let activePopupIdx = 0;

  // Smooth Real-Image 3D Leap & Parallax State
  let targetPointerX = 0;
  let targetPointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let leapStartTime = performance.now();
  const LEAP_DURATION_MS = 720;
  let leapCompleteFired = false;
  let lastCountdownStr = '';

  /* --------------------------------------------------------------------------
     Subtle Web Audio SFX
     -------------------------------------------------------------------------- */
  let audioCtx = null;
  function playTone(type) {
    if (!sfxEnabled) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioCtx) audioCtx = new AudioContext();
      if (audioCtx.state === 'suspended') return;

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'whoosh') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.22);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'flip') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(350, now + 0.28);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.31);
      }
    } catch (_) {
      // Ignore audio errors
    }
  }

  function unlockAudio() {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    } else if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
  }

  /* --------------------------------------------------------------------------
     Populate Simple Text Resume Details
     -------------------------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hydrateResume() {
    const p = DATA.profile || {};
    document.getElementById('nav-name').textContent = p.name || 'SURYA S';
    document.getElementById('res-name').textContent = p.name || 'SURYA S';
    document.getElementById('res-role').textContent = p.role || '';
    const locEl = document.getElementById('res-location');
    if (locEl) locEl.textContent = p.location || '';
    const emailEl = document.getElementById('res-email');
    if (emailEl) emailEl.textContent = p.email || '';
    const phoneEl = document.getElementById('res-phone');
    if (phoneEl) phoneEl.textContent = p.phone || '';

    const liEl = document.getElementById('res-linkedin');
    liEl.href = p.linkedin || '#';
    liEl.textContent = (p.linkedinLabel || 'LinkedIn') + ' ↗';

    const ghEl = document.getElementById('res-github');
    ghEl.href = p.github || '#';
    ghEl.textContent = (p.githubLabel || 'GitHub') + ' ↗';

    document.getElementById('res-objective').textContent = DATA.objective || '';

    // 02. Open Editorial Dual Pillars
    document.getElementById('res-interests').innerHTML = (DATA.interests || [])
      .map(
        (item, idx) => `
        <div class="editorial-pillar">
          <div class="pillar-watermark">0${idx + 1}</div>
          <h3 class="pillar-title">${escapeHtml(item.title || item)}</h3>
          <p class="pillar-desc">${escapeHtml(item.desc || '')}</p>
        </div>`
      )
      .join('');

    // 03. Horizontal 3-Column Academic Progression
    document.getElementById('res-education').innerHTML = (DATA.education || [])
      .map(
        (ed) => `
        <div class="edu-step-card">
          <span class="edu-stage-badge">${escapeHtml(ed.stage || 'ACADEMIC')}</span>
          <h3 class="edu-degree-title">${escapeHtml(ed.degree)}</h3>
          <p class="edu-inst-text">${escapeHtml(ed.institution)}</p>
          <div class="edu-detail-foot">${escapeHtml(ed.detail)}</div>
        </div>`
      )
      .join('');

    // 04. Circular Radial Skill Rings + Soft-Skills Manifesto
    const skills = DATA.skills || {};
    const SKILL_PCTS = [88, 92, 86, 84, 84];
    const CIRC = 2 * Math.PI * 26;
    document.getElementById('res-tech-skills').innerHTML = (skills.technical || [])
      .map((s, idx) => {
        const pct = s.level || SKILL_PCTS[idx % SKILL_PCTS.length];
        const offset = CIRC * (1 - pct / 100);
        return `
        <div class="radial-skill-card">
          <div class="radial-ring-box">
            <svg viewBox="0 0 68 68" class="radial-svg" aria-hidden="true">
              <circle cx="34" cy="34" r="26" class="radial-bg"></circle>
              <circle cx="34" cy="34" r="26" class="radial-fg" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"></circle>
            </svg>
            <span class="radial-pct">${pct}%</span>
          </div>
          <div class="tech-cat">${escapeHtml(s.category || 'TECH')}</div>
          <div class="tech-name">${escapeHtml(s.name || s.value)}</div>
          <div class="tech-note">${escapeHtml(s.note || '')}</div>
        </div>`;
      })
      .join('');

    document.getElementById('res-soft-skills').innerHTML = (skills.soft || [])
      .map(
        (s) => `
        <div class="soft-pro-item">
          <strong>${escapeHtml(s.title || s.label)}</strong>
          <p>${escapeHtml(s.desc || s.value)}</p>
        </div>`
      )
      .join('');

    // 05. Asymmetric Numbered-Spine Project Cards
    document.getElementById('res-projects').innerHTML = (DATA.projects || [])
      .map(
        (proj, idx) => `
        <article class="spine-project-card ${idx % 3 === 1 ? 'spine-project-card--emerald' : idx % 3 === 2 ? 'spine-project-card--crimson' : ''}">
          <div class="spine-left">
            <span class="spine-num">0${idx + 1}</span>
            <span class="spine-label">PROJECT</span>
          </div>
          <div class="spine-body">
            <span class="case-tag">${escapeHtml(proj.tag || `Project 0${idx + 1}`)}</span>
            <h3 class="case-title">${escapeHtml(proj.title)}</h3>
            <ol class="case-bullets">
              ${(proj.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
            </ol>
          </div>
        </article>`
      )
      .join('');

    // 06. Industry Experience Timeline (Full-Time + 5-Month Internship)
    const expListEl = document.getElementById('res-experience-list');
    if (expListEl) {
      const expItems = DATA.experience || (DATA.internship ? [DATA.internship] : []);
      expListEl.innerHTML = expItems
        .map(
          (exp) => `
          <article class="exp-entry-block">
            ${exp.badge ? `<span class="exp-badge-pill">${escapeHtml(exp.badge)}</span>` : ''}
            <div class="intern-top-meta">
              <div>
                <h3 class="intern-role-title">${escapeHtml(exp.role || 'Developer')}</h3>
                <div class="intern-company-name">${escapeHtml(exp.company || '')}</div>
              </div>
              <span class="intern-period-badge">${escapeHtml(exp.period || '')}</span>
            </div>
            <ul class="clean-check-list">
              ${(exp.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
            </ul>
          </article>`
        )
        .join('');
    }

    // 07. Gold Certificate Plaques & Campus Event Tickets
    document.getElementById('res-certifications').innerHTML = (DATA.certifications || [])
      .map(
        (c) => `
        <div class="cert-plaque">
          <div class="plaque-seal" aria-hidden="true">★</div>
          <div>
            <strong>${escapeHtml(c.title || c)}</strong>
            <span>${escapeHtml(c.issuer || 'Verified Certificate')}</span>
          </div>
        </div>`
      )
      .join('');

    document.getElementById('res-activities').innerHTML = (DATA.extracurricular || [])
      .map(
        (a) => `
        <div class="event-ticket">
          <span class="ticket-role">${escapeHtml(a.role || 'Activity')}</span>
          <p>${escapeHtml(a.detail || a)}</p>
        </div>`
      )
      .join('');
  }

  const REAL_HUMAN_SCENES = [
    {
      photo: 'assets/avatar-01.png?v=37',
      photos: ['assets/avatar-01.png?v=37', 'assets/avatar-01-2.png?v=37', 'assets/avatar-01-3.png?v=37'],
      crop: 'center bottom',
      badge: '💻',
      accent: '#8b5cf6',
      label: 'SCROLL 01 // SOFTWARE ENGINEER SPOTLIGHT',
      tabs: [
        { tab: 'Role', text: 'Working as a Full-Time Software Engineer & Full-Stack Developer at Caldim Engineering Pvt. Ltd.' },
        { tab: 'Journey', text: 'Joined June 1, 2026 as a full-time employee right after a successful 5-month engineering internship.' },
        { tab: 'Origin', text: 'Age 22 (DOB: 02/11/2004) from Sivakasi, Tamil Nadu — B.E. CSE graduate from MCET.' }
      ]
    },
    {
      photo: 'assets/avatar-02.png?v=37',
      photos: ['assets/avatar-02.png?v=37', 'assets/avatar-02-2.png?v=37', 'assets/avatar-02-3.png?v=37'],
      crop: 'center bottom',
      badge: '🌐',
      accent: '#f59e0b',
      label: 'SCROLL 02 // INTERACTIVE ARCHITECTURE FOCUS',
      tabs: [
        { tab: 'Frontend', text: 'Designing fast, clean, responsive web interfaces using React.js, JavaScript ES6+, HTML5, and CSS3.' },
        { tab: 'Backend', text: 'Engineering scalable Python and Node.js backend services for client and in-house workflows.' },
        { tab: 'Delivery', text: 'Translating system requirements into maintainable full-stack service architectures.' }
      ]
    },
    {
      photo: 'assets/avatar-03.png?v=37',
      photos: ['assets/avatar-03.png?v=37', 'assets/avatar-03-2.png?v=37', 'assets/avatar-03-3.png?v=37'],
      crop: 'center bottom',
      badge: '🎓',
      accent: '#38bdf8',
      label: 'SCROLL 03 // ACADEMIC MILESTONES',
      tabs: [
        { tab: 'B.E. CSE', text: 'Bachelor of Engineering in Computer Science at Dr. MCET, Anna University, Pollachi.' },
        { tab: 'HSC XII', text: 'Completed Higher Secondary education with core focus on Mathematics and Computer Science.' },
        { tab: 'SSLC X', text: 'Strong academic foundation built in Secondary School before engineering studies.' }
      ]
    },
    {
      photo: 'assets/avatar-04.png?v=37',
      photos: ['assets/avatar-04.png?v=37', 'assets/avatar-04-2.png?v=37', 'assets/avatar-04-3.png?v=37'],
      crop: 'center bottom',
      badge: '⚡',
      accent: '#2dd4bf',
      label: 'SCROLL 04 // DAILY ENGINEERING STACK',
      tabs: [
        { tab: 'Python & React', text: 'Core full-stack pairing used daily across client services and interactive dashboards.' },
        { tab: 'JS & Node.js', text: 'Building REST APIs, real-time tooling, and full-stack modules in JavaScript & Node.js.' },
        { tab: 'Java & MySQL', text: 'Object-oriented logic in Java combined with structured relational database design in MySQL.' }
      ]
    },
    {
      photo: 'assets/avatar-05.png?v=37',
      photos: ['assets/avatar-05.png?v=37', 'assets/avatar-05-2.png?v=37', 'assets/avatar-05-3.png?v=37'],
      crop: 'center bottom',
      badge: '🚀',
      accent: '#a78bfa',
      label: 'SCROLL 05 // PRODUCTION & IOT HARDWARE',
      tabs: [
        { tab: 'Sevoniq Live', text: 'Currently developing and successfully running the Sevoniq in-house service-based project.' },
        { tab: 'Height Sensor', text: 'Arduino & ultrasonic sensor prototype measuring and analyzing height automatically.' },
        { tab: 'Smart Farming', text: 'IoT sensor pipeline optimizing water, fertilizer, and pesticide usage for crop yield.' }
      ]
    },
    {
      photo: 'assets/avatar-06.png?v=37',
      photos: ['assets/avatar-06.png?v=37', 'assets/avatar-06-2.png?v=37', 'assets/avatar-06-3.png?v=37'],
      crop: 'center bottom',
      badge: '💼',
      accent: '#e11d48',
      label: 'SCROLL 06 // CALDIM ENGINEERING JOURNEY',
      tabs: [
        { tab: 'Full-Time', text: 'Software Engineer & Full-Stack Developer (June 1, 2026 – Present) across client & in-house apps.' },
        { tab: '5-Mo Intern', text: 'Software Engineering Intern (Dec 22, 2025 – May End, 2026) building bug analytics workflows.' },
        { tab: '30% Impact', text: 'Achieved 30% faster bug resolution with an AI-assisted tracking dashboard prototype.' }
      ]
    },
    {
      photo: 'assets/avatar-07.png?v=37',
      photos: ['assets/avatar-07.png?v=37', 'assets/avatar-07-2.png?v=37', 'assets/avatar-07-3.png?v=37'],
      crop: 'center bottom',
      badge: '★',
      accent: '#fbbf24',
      label: 'SCROLL 07 // CREDENTIALS & CAMPUS STAGE',
      tabs: [
        { tab: 'Certificates', text: 'Certified in Introduction to IoT (Great Learning) and Data Analysis fundamentals.' },
        { tab: 'IoT Paper', text: 'Presented technical IoT project research at Bannari Amman College of Engineering & Technology.' },
        { tab: 'Leadership', text: 'Led technical and cultural student club coordination events at MCET campus.' }
      ]
    },
    {
      photo: 'assets/avatar-08.png?v=37',
      photos: ['assets/avatar-08.png?v=37', 'assets/avatar-08-2.png?v=37', 'assets/avatar-08-3.png?v=37'],
      crop: 'center bottom',
      badge: '✉',
      accent: '#0284c7',
      label: 'SCROLL 08 // COLLABORATE WITH SURYA',
      tabs: [
        { tab: 'Message Form', text: 'Use the form above to send a message directly to the connected Node.js server.' },
        { tab: 'Project Roles', text: 'Open to software engineering, full-stack collaboration, and technical discussions.' },
        { tab: 'Copy Info', text: 'Click Copy Contact Info anytime for quick outreach details.' }
      ]
    }
  ];

  let sidePopupTimeout = null;
  let activeSlot = 0;
  let lastSyncedPopupPage = -1;

  function setSidePopupSlot(scene, slotIdx) {
    if (!leftSidePopupImg || !scene) return;
    const pics = scene.photos || [scene.photo, scene.photo, scene.photo];
    activeSlot = ((slotIdx % pics.length) + pics.length) % pics.length;
    leftSidePopupImg.src = pics[activeSlot];
    leftSidePopupImg.style.objectPosition = scene.crop || 'center bottom';
    if (leftSidePopupBtn) leftSidePopupBtn.dataset.slot = String(activeSlot);
  }

  function stopSidePopupCycle() {
    if (sidePopupTimeout) {
      clearTimeout(sidePopupTimeout);
      sidePopupTimeout = null;
    }
    lastSyncedPopupPage = -1;
    if (leftSidePopup) leftSidePopup.classList.remove('is-visible');
  }

  function scheduleSidePopupCycle() {
    if (!leftSidePopup || !isBack) return;
    if (sidePopupTimeout) clearTimeout(sidePopupTimeout);

    const scene = REAL_HUMAN_SCENES[currentPage];
    if (!scene) return;
    const pics = scene.photos || [scene.photo];
    pics.forEach((src) => {
      const pre = new Image();
      pre.src = src;
    });

    setSidePopupSlot(scene, 0);
    leftSidePopup.classList.add('is-visible');

    const tick = () => {
      if (!isBack || !leftSidePopup) return;
      const isCurrentlyVisible = leftSidePopup.classList.contains('is-visible');
      if (isCurrentlyVisible) {
        // Fold away (unvisible) smoothly before swapping to next image style
        leftSidePopup.classList.remove('is-visible');
        sidePopupTimeout = setTimeout(tick, 680);
      } else {
        // Advance one-by-one (0 -> 1 -> 2 -> 0) and pop back in
        setSidePopupSlot(REAL_HUMAN_SCENES[currentPage], activeSlot + 1);
        void leftSidePopup.offsetWidth;
        leftSidePopup.classList.add('is-visible');
        sidePopupTimeout = setTimeout(tick, 2000);
      }
    };
    sidePopupTimeout = setTimeout(tick, 2000);
  }

  function syncLeftSidePopupImage(idx, force = false) {
    const scene = REAL_HUMAN_SCENES[idx];
    if (!leftSidePopup || !leftSidePopupImg || !scene) return;
    if (!force && isBack && lastSyncedPopupPage === idx) return;
    leftSidePopup.style.setProperty('--side-accent', scene.accent || '#8b5cf6');
    setSidePopupSlot(scene, 0);
    if (isBack) {
      lastSyncedPopupPage = idx;
      leftSidePopup.classList.remove('is-visible');
      void leftSidePopup.offsetWidth;
      scheduleSidePopupCycle();
    } else {
      lastSyncedPopupPage = -1;
    }
  }

  function buildScrollVisualDocks() {
    if (leftSidePopupBtn) {
      leftSidePopupBtn.addEventListener('click', () => {
        unlockAudio();
        openDetailPopup(currentPage, activeSlot);
      });
    }
  }

  let flowSequenceItems = [];

  function buildIntroSequenceData() {
    const p = DATA.profile || {};
    const now = new Date();
    const ftStart = new Date(2026, 5, 1); // June 1, 2026
    const ftMonths = Math.max(
      1,
      (now.getFullYear() - ftStart.getFullYear()) * 12 + (now.getMonth() - ftStart.getMonth())
    );
    const totalMonths = 5 + ftMonths;
    const techTags = ((DATA.skills && DATA.skills.technical) || []).map((s) => s.name);

    flowSequenceItems = [
      { step: '01', key: 'NAME', val: 'SURYA S', sub: 'Portfolio & Resume' },
      { step: '02', key: 'AGE', val: `${p.age || '22'} Age`, sub: 'Personal Profile' },
      { step: '03', key: 'DOB', val: p.dob || '02/11/2004', sub: 'Date of Birth' },
      { step: '04', key: 'CITY', val: p.hometown || 'Sivakasi', sub: 'Tamil Nadu, India' },
      { step: '05', key: 'STATE', val: p.state || 'Tamil Nadu', sub: 'Hometown State' },
      { step: '06', key: 'COLLEGE', val: p.college || 'Dr. Mahalingam College (MCET)', sub: 'B.E. Computer Science' },
      { step: '07', key: 'COMPANY', val: p.company || 'Caldim Engineering Pvt. Ltd.', sub: 'Joined Full-Time June 1, 2026' },
      { step: '08', key: 'ROLE', val: 'Software Engineer', sub: 'Full-Stack Developer • Sevoniq' },
      { step: '09', key: 'EXPERIENCE', val: `${totalMonths}+ Months Exp.`, sub: `5-Mo Intern + ${ftMonths}+ Mo Full-Time` },
      { step: '10', key: 'SKILLS', val: 'Full-Stack Stack', chips: techTags }
    ];
  }

  /* --------------------------------------------------------------------------
     Smooth 3D Pop-Up Detail View (Section Inspector)
     -------------------------------------------------------------------------- */
  const POPUP_SECTIONS = [
    { title: 'Profile & Career Objective', sourceId: 'sec-objective' },
    { title: 'Areas of Interest', sourceId: 'sec-interests' },
    { title: 'Education Journey', sourceId: 'sec-education' },
    { title: 'Technical & Soft Skills', sourceId: 'sec-skills' },
    { title: 'Featured Projects', sourceId: 'sec-projects' },
    { title: 'Caldim Engineering Experience', sourceId: 'sec-internship' },
    { title: 'Certifications & Extracurriculars', sourceId: 'sec-achievements' },
    { title: 'Direct Contact', sourceId: 'sec-contact' }
  ];

  function renderPopupContent(idx, initialTab = 0) {
    const total = POPUP_SECTIONS.length;
    activePopupIdx = ((idx % total) + total) % total;
    const item = POPUP_SECTIONS[activePopupIdx];
    const sourceEl = document.getElementById(item.sourceId);
    const scene = REAL_HUMAN_SCENES[activePopupIdx];
    const initTab = Math.max(0, Math.min(2, Number(initialTab) || 0));

    popupTitle.textContent = item.title;
    popupCounter.textContent = `${activePopupIdx + 1} / ${total}`;

    if (sourceEl) {
      const clone = sourceEl.cloneNode(true);
      clone.querySelectorAll('.section-header-clean, .popup-trigger-btn, .scroll-anim-dock').forEach((el) => el.remove());

      const pics = scene ? (scene.photos || [scene.photo, scene.photo, scene.photo]) : [];
      const heroBanner = scene
        ? `<div class="popup-human-banner">
             <div class="popup-multi-gallery">
               <img class="popup-featured-img" src="${pics[initTab] || scene.photo}" alt="${escapeHtml(item.title)}" style="object-position: ${scene.crop};" />
               <div class="popup-thumb-strip">
                 ${pics
                   .map(
                     (pSrc, pi) =>
                       `<button type="button" class="popup-thumb-btn ${pi === initTab ? 'is-active' : ''}" data-pimg="${pi}" title="Style ${pi + 1}">
                          <img src="${pSrc}" alt="Style ${pi + 1}" />
                        </button>`
                   )
                   .join('')}
               </div>
             </div>
             <div class="popup-human-tabs">
               ${scene.tabs
                 .map(
                   (t, ti) =>
                     `<button type="button" class="human-tab-btn ${ti === initTab ? 'is-active' : ''}" data-ptab="${ti}">${escapeHtml(t.tab)}</button>`
                 )
                 .join('')}
               <p class="popup-human-note">${escapeHtml(scene.tabs[initTab].text)}</p>
             </div>
           </div>`
        : '';

      popupBody.innerHTML = heroBanner + clone.innerHTML;
      const noteEl = popupBody.querySelector('.popup-human-note');
      const featImg = popupBody.querySelector('.popup-featured-img');

      const activateStyleAndTab = (ti) => {
        popupBody.querySelectorAll('[data-ptab]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.ptab) === ti));
        popupBody.querySelectorAll('[data-pimg]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.pimg) === ti));
        if (noteEl && scene && scene.tabs[ti]) noteEl.textContent = scene.tabs[ti].text;
        if (featImg && pics[ti]) featImg.src = pics[ti];
      };

      popupBody.querySelectorAll('[data-ptab]').forEach((btn) => {
        btn.addEventListener('click', () => activateStyleAndTab(Number(btn.dataset.ptab)));
      });
      popupBody.querySelectorAll('[data-pimg]').forEach((btn) => {
        btn.addEventListener('click', () => activateStyleAndTab(Number(btn.dataset.pimg)));
      });
    }
  }

  function openDetailPopup(idx, initialTab = 0) {
    renderPopupContent(idx, initialTab);
    detailModal.classList.add('is-open');
    detailModal.setAttribute('aria-hidden', 'false');
    playTone('whoosh');
  }

  function closeDetailPopup() {
    detailModal.classList.remove('is-open');
    detailModal.setAttribute('aria-hidden', 'true');
  }

  /* --------------------------------------------------------------------------
     Smooth 60fps Real-Image 3D Swinging Leap & Dual-Depth Parallax
     -------------------------------------------------------------------------- */
  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  const HERO_MORPH_START_MS = 2400;
  const HERO_MORPH_DUR_MS = 1220;

  function animateIntroMotion(now) {
    requestAnimationFrame(animateIntroMotion);

    smoothPointerX = lerp(smoothPointerX, targetPointerX, 0.12);
    smoothPointerY = lerp(smoothPointerY, targetPointerY, 0.12);

    if (isBack) {
      if (backBackdrop) {
        backBackdrop.style.transform = `translate3d(${(-smoothPointerX * 14).toFixed(1)}px, ${(-smoothPointerY * 10).toFixed(1)}px, 0) scale(1.06)`;
      }
      return;
    }

    if (introRig) {
      introRig.style.transform = `rotateY(${(smoothPointerX * 4.8).toFixed(2)}deg) rotateX(${(-smoothPointerY * 3.8).toFixed(2)}deg)`;
    }

    if (!spideyHero) return;

    const elapsed = Math.max(0, now - leapStartTime);
    const rawT = Math.min(1, elapsed / LEAP_DURATION_MS);
    const ease = easeOutCubic(rawT);

    const hoverTime = Math.max(0, (elapsed - LEAP_DURATION_MS) * 0.001);
    const breathY = Math.sin(hoverTime * 2.0) * 4.5 * ease;

    // 3D Morph transition progress: Spider-Man -> Surya Cutout after initial leap showcase
    const morphRaw = Math.max(0, Math.min(1, (elapsed - HERO_MORPH_START_MS) / HERO_MORPH_DUR_MS));
    const morphE = easeInOutCubic(morphRaw);
    const morphFlash = Math.sin(morphRaw * Math.PI);

    if (rimGlow) {
      rimGlow.style.transform = `translate(-50%, -50%) translateZ(20px) scale(${(1 + morphFlash * 0.34).toFixed(3)})`;
    }
    if (bgSuryaLayer) {
      bgSuryaLayer.style.setProperty('--surya-hug', morphE.toFixed(3));
    }

    // Crisp, fast 0.72s Spider-Man 3D jump -> holds -> smooth 3D dimensional handoff out
    const swingX = Math.sin(rawT * Math.PI) * -36;
    const arcLift = Math.sin(rawT * Math.PI) * -68;
    const translateY = lerp(140, 0, ease) + arcLift + breathY - morphE * 18;
    const translateZ = lerp(-850, 160, ease) - morphE * 460;
    const scale = lerp(0.28, 1.0, ease) * (1 - morphE * 0.18);
    const tiltX = lerp(20, 0, ease) - smoothPointerY * 3.2;
    const tiltY = lerp(-16, 0, ease) + smoothPointerX * 5.8 - morphE * 86;
    const rollZ = Math.sin(rawT * Math.PI) * -5.0 - morphE * 4.0;
    const shiftX = smoothPointerX * 22 + swingX - morphE * 46;

    const spideyAppear = rawT < 0.25 ? Math.min(1, rawT * 4.5) : 1;
    const spideyAlpha = spideyAppear * Math.max(0, 1 - Math.pow(morphE, 0.85));
    spideyHero.style.opacity = spideyAlpha.toFixed(3);
    spideyHero.style.transform = `translate3d(calc(-50% + ${shiftX.toFixed(1)}px), ${translateY.toFixed(1)}px, ${translateZ.toFixed(1)}px) scale(${scale.toFixed(4)}) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) rotateZ(${rollZ.toFixed(2)}deg)`;

    if (suryaHero) {
      if (morphRaw <= 0.001) {
        suryaHero.style.opacity = '0';
        suryaHero.style.transform = 'translate3d(-50%, 24px, -320px) scale(0.74) rotateY(82deg)';
      } else {
        const sZ = lerp(-340, 165, morphE);
        const sScale = lerp(0.74, 1.0, morphE);
        const sRotY = lerp(82, 0, morphE) + smoothPointerX * 5.2;
        const sRotX = -smoothPointerY * 2.8;
        const sShiftX = lerp(42, 0, morphE) + smoothPointerX * 18;
        const sY = lerp(22, 0, morphE) + Math.sin(hoverTime * 1.8) * 3.5 * morphE;
        const sAlpha = Math.min(1, Math.pow(morphE, 0.72));
        suryaHero.style.opacity = sAlpha.toFixed(3);
        suryaHero.style.transform = `translate3d(calc(-50% + ${sShiftX.toFixed(1)}px), ${sY.toFixed(1)}px, ${sZ.toFixed(1)}px) scale(${sScale.toFixed(4)}) rotateX(${sRotX.toFixed(2)}deg) rotateY(${sRotY.toFixed(2)}deg)`;
      }
    }

    if (rawT >= 0.96 && !leapCompleteFired) {
      leapCompleteFired = true;
      onSpiderLanded();
    }
  }

  /* --------------------------------------------------------------------------
     Initialize 3D WebGL Engines
     -------------------------------------------------------------------------- */
  let introEngine = null;
  let portfolioEngine = null;
  let alternationTimer = null;
  let alternationTimeout = null;
  let turnIndex = 0;

  const WELCOME_LANGUAGES = [
    { code: 'தமிழ் • TAMIL', word: 'நல்வரவு', sub: 'Vanakkam • Welcome' },
    { code: 'हिन्दी • HINDI', word: 'स्वागत है', sub: 'Swagat Hai • Welcome' },
    { code: 'ENGLISH', word: 'Welcome', sub: 'Glad You Are Here' },
    { code: 'മലയാളം • MALAYALAM', word: 'സ്വാഗതം', sub: 'Swagatham • Welcome' },
    { code: 'ಕನ್ನಡ • KANNADA', word: 'ಸ್ವಾಗತ', sub: 'Swagata • Welcome' },
    { code: 'తెలుగు • TELUGU', word: 'స్వాగతం', sub: 'Swagatham • Welcome' }
  ];

  function showLeftWelcomeCard(langIdx) {
    if (!introWelcomeStage || !WELCOME_LANGUAGES.length) return;
    const i = ((langIdx % WELCOME_LANGUAGES.length) + WELCOME_LANGUAGES.length) % WELCOME_LANGUAGES.length;
    const w = WELCOME_LANGUAGES[i];

    introWelcomeStage.innerHTML = `
      <div class="simple-hud-card simple-hud-card--left">
        <div class="simple-hud-meta">
          <span class="simple-hud-tag">${escapeHtml(w.code)}</span>
          <span class="simple-hud-step">0${i + 1}/0${WELCOME_LANGUAGES.length}</span>
        </div>
        <div class="welcome-native-word">${escapeHtml(w.word)}</div>
        <div class="welcome-native-sub">${escapeHtml(w.sub)}</div>
      </div>`;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (introWelcomeStage) introWelcomeStage.classList.add('is-visible');
      });
    });
  }

  function showRightDetailCard(itemIdx) {
    if (!introFlowStage || !flowSequenceItems.length) return;
    const i = ((itemIdx % flowSequenceItems.length) + flowSequenceItems.length) % flowSequenceItems.length;
    const item = flowSequenceItems[i];

    const bodyHtml = item.chips
      ? `<div class="pro-skill-chips">${item.chips.map((c) => `<span class="pro-skill-chip">${escapeHtml(c)}</span>`).join('')}</div>`
      : `<div class="simple-hud-val">${escapeHtml(item.val)}</div>
         ${item.sub ? `<div class="simple-hud-sub">${escapeHtml(item.sub)}</div>` : ''}`;

    introFlowStage.innerHTML = `
      <div class="simple-hud-card simple-hud-card--right">
        <div class="simple-hud-meta">
          <span class="simple-hud-step">${escapeHtml(item.step)}/${flowSequenceItems.length}</span>
          <span class="simple-hud-tag">${escapeHtml(item.key)}</span>
        </div>
        ${bodyHtml}
      </div>`;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (introFlowStage) introFlowStage.classList.add('is-visible');
      });
    });
  }

  function runAlternatingTurn(stepNum) {
    if (isBack) return;
    turnIndex = stepNum;
    const isLeftTurn = turnIndex % 2 === 0;

    if (introWelcomeStage) introWelcomeStage.classList.remove('is-visible');
    if (introFlowStage) introFlowStage.classList.remove('is-visible');

    if (alternationTimeout) {
      clearTimeout(alternationTimeout);
      alternationTimeout = null;
    }

    alternationTimeout = setTimeout(() => {
      if (isBack) return;
      if (isLeftTurn) {
        showLeftWelcomeCard(Math.floor(turnIndex / 2));
      } else {
        showRightDetailCard(Math.floor(turnIndex / 2));
      }
    }, 240);
  }

  function stopAlternatingFlow() {
    if (alternationTimer) {
      clearInterval(alternationTimer);
      alternationTimer = null;
    }
    if (alternationTimeout) {
      clearTimeout(alternationTimeout);
      alternationTimeout = null;
    }
  }

  function startAlternatingFlow() {
    stopAlternatingFlow();
    turnIndex = 0;
    if (introFlowStage) introFlowStage.classList.remove('is-visible');
    if (introWelcomeStage) {
      introWelcomeStage.classList.remove('is-visible');
      showLeftWelcomeCard(0); // Show Left Side first cleanly
    }

    alternationTimer = setInterval(() => {
      if (isBack) return;
      runAlternatingTurn(turnIndex + 1);
    }, 1950);
  }

  function onSpiderLanded() {
    if (bgSuryaLayer) {
      bgSuryaLayer.classList.add('is-revealed');
    }
    startAlternatingFlow();
    playTone('whoosh');
    startAutoFlipCountdown();
  }

  function init3DEngines() {
    const introCanvas = document.getElementById('intro-webgl');
    const portCanvas = document.getElementById('portfolio-webgl');

    if (window.SpiderIntroEngine && introCanvas) {
      introEngine = new window.SpiderIntroEngine(introCanvas, null);
    }

    if (window.PortfolioSpaceEngine && portCanvas) {
      portfolioEngine = new window.PortfolioSpaceEngine(portCanvas);
    }
  }

  /* --------------------------------------------------------------------------
     Trigger Real-Image 3D Leap + Auto-Flip Countdown
     -------------------------------------------------------------------------- */
  function triggerIntroJump() {
    stopAlternatingFlow();
    if (introWelcomeStage) {
      introWelcomeStage.classList.remove('is-visible');
      introWelcomeStage.innerHTML = '';
    }
    if (introFlowStage) {
      introFlowStage.classList.remove('is-visible');
      introFlowStage.innerHTML = '';
    }
    if (bgSuryaLayer) {
      bgSuryaLayer.classList.remove('is-revealed');
      bgSuryaLayer.style.setProperty('--surya-hug', '0');
      void bgSuryaLayer.offsetWidth;
    }
    introFace.classList.remove('is-jumping');
    void introFace.offsetWidth;
    introFace.classList.add('is-jumping');
    cancelAutoFlip();

    leapStartTime = performance.now();
    leapCompleteFired = false;

    if (introEngine) {
      introEngine.replayJump();
    }
  }

  let autoFlipTimer = null;

  function cancelAutoFlip() {
    if (autoFlipTimer) {
      clearTimeout(autoFlipTimer);
      autoFlipTimer = null;
    }
  }

  function startAutoFlipCountdown() {
    cancelAutoFlip();
    if (introHeld || isBack) return;
    autoFlipTimer = setTimeout(() => {
      if (!introHeld && !isBack) flipToBack();
    }, 24000);
  }

  /* --------------------------------------------------------------------------
     Smooth 180° 3D World Flip: Front <-> Back
     -------------------------------------------------------------------------- */
  function flipToBack() {
    if (isBack) return;
    isBack = true;
    cancelAutoFlip();
    playTone('flip');

    worldMonolith.classList.add('is-flipping');
    setTimeout(() => {
      worldMonolith.classList.remove('is-flipping');
      worldMonolith.classList.add('is-back');
      if (introEngine) introEngine.setActive(false);
      if (portfolioEngine) portfolioEngine.setActive(true);
      goToPage(currentPage);
      syncLeftSidePopupImage(currentPage);
    }, 360);
  }

  function flipToFront() {
    if (!isBack) return;
    closeDetailPopup();
    stopSidePopupCycle();
    isBack = false;
    playTone('flip');

    worldMonolith.classList.add('is-flipping');
    worldMonolith.classList.remove('is-back');
    setTimeout(() => {
      worldMonolith.classList.remove('is-flipping');
      if (portfolioEngine) portfolioEngine.setActive(false);
      if (introEngine) introEngine.setActive(true);
      triggerIntroJump();
    }, 360);
  }

  /* --------------------------------------------------------------------------
     Dedicated Multi-Page Switcher (8 Full-Screen Unique UI Pages)
     -------------------------------------------------------------------------- */
  const PAGE_TITLES = [
    'Overview',
    'Areas of Interest',
    'Education Journey',
    'Technical & Soft Skills',
    'Featured Projects',
    'Caldim Experience',
    'Credentials & Activities',
    'Direct Contact'
  ];

  const pagesStage = document.getElementById('pages-stage');

  function updatePageChrome(index) {
    const total = pageViews.length;
    if (!total) return;
    currentPage = Math.max(0, Math.min(total - 1, index));

    pageViews.forEach((page, i) => {
      page.classList.toggle('is-active', i === currentPage);
    });

    document.querySelectorAll('[data-goto-page]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.gotoPage) === currentPage);
    });

    if (pageStatusLabel) {
      const num = String(currentPage + 1).padStart(2, '0');
      const tot = String(total).padStart(2, '0');
      pageStatusLabel.textContent = `${num} / ${tot} • ${PAGE_TITLES[currentPage] || ''}`;
    }

    if (scrollProgressFill) {
      scrollProgressFill.style.width = `${(((currentPage + 1) / total) * 100).toFixed(1)}%`;
    }

    if (btnPrevPage) btnPrevPage.disabled = currentPage === 0;
    if (btnNextPage) btnNextPage.disabled = currentPage === total - 1;

    syncLeftSidePopupImage(currentPage);
  }

  function goToPage(index) {
    const total = pageViews.length;
    if (!total) return;
    const targetIdx = Math.max(0, Math.min(total - 1, index));
    updatePageChrome(targetIdx);
    const targetEl = pageViews[targetIdx];
    if (pagesStage && targetEl) {
      pagesStage.scrollTo({ top: targetEl.offsetTop, behavior: 'smooth' });
    }
  }

  function setupScrollPageSync() {
    if (!('IntersectionObserver' in window) || !pagesStage || !pageViews.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        let best = null;
        entries.forEach((entry) => {
          if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
            best = entry;
          }
        });
        if (best) {
          updatePageChrome(Number(best.target.dataset.page || 0));
        }
      },
      { root: pagesStage, threshold: [0.25, 0.5] }
    );
    pageViews.forEach((p) => obs.observe(p));
  }

  /* --------------------------------------------------------------------------
     Adaptive White / Dark Mode Switcher
     -------------------------------------------------------------------------- */
  const THEME_STORAGE_KEY = 'surya_portfolio_theme';
  let currentTheme = 'dark';

  function applyTheme(theme) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
    } catch (_) {
      // Ignore storage restrictions
    }
    document.querySelectorAll('.js-theme-toggle').forEach((btn) => {
      btn.textContent = currentTheme === 'light' ? '🌙 Dark Mode' : '☀ White Mode';
    });
  }

  function initTheme() {
    let saved = 'dark';
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    } catch (_) {
      saved = 'dark';
    }
    applyTheme(saved);
  }

  /* --------------------------------------------------------------------------
     Event Wiring & Backend Integration
     -------------------------------------------------------------------------- */
  function bindEvents() {
    document.querySelectorAll('.js-theme-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAudio();
        playTone('whoosh');
        applyTheme(currentTheme === 'light' ? 'dark' : 'light');
      });
    });
    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetPointerX = nx;
      targetPointerY = ny;

      if (introEngine) introEngine.setPointer(nx, ny);
      if (portfolioEngine) portfolioEngine.setPointer(nx, ny);
    });

    btnEnterPortfolio.addEventListener('click', () => {
      unlockAudio();
      flipToBack();
    });

    btnReplayJump.addEventListener('click', () => {
      unlockAudio();
      introHeld = false;
      triggerIntroJump();
    });

    btnFlipFront.addEventListener('click', () => {
      unlockAudio();
      introHeld = true;
      flipToFront();
    });

    btnSfx.addEventListener('click', () => {
      unlockAudio();
      sfxEnabled = !sfxEnabled;
      sfxState.textContent = sfxEnabled ? 'ON' : 'OFF';
      if (sfxEnabled) playTone('whoosh');
    });

    // Multi-Page Navigation (Top Nav, Side Dots, Footer Prev/Next)
    document.querySelectorAll('[data-goto-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAudio();
        goToPage(Number(btn.dataset.gotoPage));
      });
    });

    if (btnPrevPage) {
      btnPrevPage.addEventListener('click', () => goToPage(currentPage - 1));
    }
    if (btnNextPage) {
      btnNextPage.addEventListener('click', () => goToPage(currentPage + 1));
    }

    // Pop-Up View Triggers on Resume Sections
    document.querySelectorAll('[data-popup-btn]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        unlockAudio();
        openDetailPopup(Number(btn.dataset.popupBtn));
      });
    });

    popupClose.addEventListener('click', closeDetailPopup);
    popupBackdrop.addEventListener('click', closeDetailPopup);
    popupPrev.addEventListener('click', () => renderPopupContent(activePopupIdx - 1));
    popupNext.addEventListener('click', () => renderPopupContent(activePopupIdx + 1));

    window.addEventListener('keydown', (e) => {
      if (detailModal.classList.contains('is-open')) {
        if (e.key === 'Escape') closeDetailPopup();
        if (e.key === 'ArrowRight') renderPopupContent(activePopupIdx + 1);
        if (e.key === 'ArrowLeft') renderPopupContent(activePopupIdx - 1);
        return;
      }
      if (isBack && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        if (e.key === 'ArrowRight' || e.key === 'PageDown') goToPage(currentPage + 1);
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') goToPage(currentPage - 1);
      }
    });

    // Copy Email
    const btnCopyEmail = document.getElementById('btn-copy-email');
    btnCopyEmail.addEventListener('click', async () => {
      const email = (DATA.profile && DATA.profile.email) || '';
      try {
        await navigator.clipboard.writeText(email);
        btnCopyEmail.textContent = 'Copied';
        setTimeout(() => {
          btnCopyEmail.textContent = 'Copy Email';
        }, 1800);
      } catch (_) {
        btnCopyEmail.textContent = email;
      }
    });

    // Contact Form Backend Submission
    const contactForm = document.getElementById('contact-form');
    const formFeedback = document.getElementById('form-feedback');
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      unlockAudio();
      playTone('whoosh');
      const name = document.getElementById('form-name').value.trim();
      const email = document.getElementById('form-email').value.trim();
      const message = document.getElementById('form-message').value.trim();

      if (window.location.protocol === 'file:') {
        formFeedback.textContent = `Message prepared for ${name || 'visitor'} (start node server.js to save to backend).`;
        contactForm.reset();
        return;
      }

      formFeedback.textContent = 'Sending message...';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, message })
        });
        const result = await res.json();
        if (!res.ok || !result.ok) {
          formFeedback.textContent = result.error || 'Could not send message. Please check fields.';
          return;
        }
        formFeedback.textContent = result.reply || `Message received, ${name}!`;
        contactForm.reset();
      } catch (_) {
        try {
          const saved = JSON.parse(localStorage.getItem('surya_contact_messages') || '[]');
          saved.push({ name, email, message, savedAt: new Date().toISOString() });
          localStorage.setItem('surya_contact_messages', JSON.stringify(saved));
        } catch (_) {}
        formFeedback.textContent = `Thanks ${name || 'visitor'}! Note recorded (static live mode — connect via GitHub or run node server.js locally for backend logging).`;
        contactForm.reset();
      }
    });
  }

  async function checkBackendHealth() {
    const statusEl = document.getElementById('backend-status');
    if (window.location.protocol === 'file:') {
      if (statusEl) statusEl.textContent = 'Static Preview Ready';
      return;
    }
    try {
      const res = await fetch('/api/health');
      if (!res.ok) throw new Error('Static host');
      const data = await res.json();
      if (data && data.ok && statusEl) {
        statusEl.textContent = 'Backend Connected';
      }
    } catch (_) {
      if (statusEl) statusEl.textContent = 'Live Static Hosting Ready';
    }
  }

  /* --------------------------------------------------------------------------
     Boot Sequence
     -------------------------------------------------------------------------- */
  initTheme();
  hydrateResume();
  buildScrollVisualDocks();
  buildIntroSequenceData();
  setupScrollPageSync();
  updatePageChrome(0);
  bindEvents();
  init3DEngines();
  checkBackendHealth();
  triggerIntroJump();
  requestAnimationFrame(animateIntroMotion);
})();
