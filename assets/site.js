/* Shared site JS: theme toggle + modal behavior */
(function () {
  /* Theme toggle */
  const THEME_KEY = 'site-theme';
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');

  function applyTheme(mode) {
    root.setAttribute('data-theme', mode);
    if (themeBtn) themeBtn.textContent = mode === 'dark' ? '☀️' : '🌙';
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) { /* ignore */ }
  }

  const preferred = (function () {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  })();

  // Delay theme application until DOM ready to ensure button exists on all pages
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(preferred || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

    /* Auto-assign .media to any .card containing an <img> - keeps markup consistent without manual edits */
    function autoAddMediaClasses() {
      // Only add .media when explicitly requested to avoid altering index/default card layout
      document.querySelectorAll('.card').forEach(card => {
        if (card.dataset.media === 'true' || card.classList.contains('force-media')) {
          card.classList.add('media');
          // A11y: add role & tabindex for media cards to be keyboard-interactive
          if (!card.hasAttribute('role')) card.setAttribute('role', 'button');
          if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');
          const title = (card.querySelector('h3')?.textContent || card.querySelector('h2')?.textContent || 'Card');
          card.setAttribute('aria-label', title.trim());
        } else {
          // If you want to explicitly avoid media styles, add 'no-media' in HTML
          card.classList.remove('media');
        }
      });
      // Keep vcard behavior and accessibility
      document.querySelectorAll('.vcard').forEach(v => {
        if (!v.hasAttribute('role')) v.setAttribute('role', 'button');
        if (!v.hasAttribute('tabindex')) v.setAttribute('tabindex', '0');
        const play = v.querySelector('.play');
        if (play) {
          play.setAttribute('aria-label', play.getAttribute('aria-label') || 'Reproduzir vídeo');
          play.setAttribute('type', 'button');
        }
      });
      // Make thumbs keyboard interactive
      document.querySelectorAll('.thumb').forEach(t => { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '0'); });
    }

    // Initialize everything
    initCardModals();
    initContactForms();
    initVideoPlayers();
    initCalendar();
    autoAddMediaClasses();
  });

  /* Generic card modal initializer (works across pages) */
  function initCardModals() {
    const overlay = document.getElementById('modalOverlay') || document.getElementById('overlay');
    const img = document.getElementById('modalImg') || document.getElementById('modal-img');
    const title = document.getElementById('modalTitle') || document.getElementById('modal-title');
    const info = document.getElementById('modalInfo') || document.getElementById('modal-info');
    const closeBtn = document.getElementById('modalClose') || document.getElementById('modal-close') || document.getElementById('close');

    if (!overlay) return;

    let lastFocused;
    function openModal(card) {
      lastFocused = document.activeElement;
      const s = card.querySelector('img')?.src || '';
      const t = card.querySelector('h3')?.textContent || card.querySelector('h2')?.textContent || '';
      if (img) { img.src = s; img.alt = t; }
      if (title) title.textContent = t;
      if (info) info.innerHTML = card.dataset.info || '';
      overlay.classList.add('active'); overlay.setAttribute('aria-hidden', 'false');
      closeBtn?.focus();
    }
    function closeModal() {
      overlay.classList.remove('active'); overlay.setAttribute('aria-hidden', 'true');
      if (img) img.src = '';
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    document.querySelectorAll('.card').forEach(c => {
      c.tabIndex = 0;
      c.addEventListener('click', () => openModal(c));
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(c); } });
    });
    closeBtn?.addEventListener('click', closeModal);
    overlay?.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay?.classList.contains('active')) closeModal(); });
  }

  /* Contact form handler: friendly toast and prevent reload */
  function initContactForms() {
    try {
      document.querySelectorAll('form[aria-label], form.contact, form').forEach(f => {
        // only attach for real contact forms (heuristic: has textarea or id/names)
        if (!f.querySelector('textarea') && !f.querySelector('input[type="email"]')) return;
        f.addEventListener('submit', e => {
          e.preventDefault();
          const toast = document.getElementById('toast') || document.querySelector('.toast');
          toast && (toast.classList.add('active'), setTimeout(() => toast.classList.remove('active'), 2500));
          try { f.reset(); } catch (er) { /* ignore */ }
        });
      });
    } catch (e) { /* safe */ }
  }

  /* Generic Video handling: use data-src OR data-video or data-src-video attributes */
  function initVideoPlayers() {
    const overlay = document.getElementById('overlay') || document.getElementById('modalOverlay');
    if (!overlay) return;
    const playerWrap = overlay.querySelector('#player') || overlay.querySelector('#playerWrap') || overlay.querySelector('.player') || overlay.querySelector('.modal-player');
    const closeBtn = overlay.querySelector('.modal-close, .close, .btn-small, #close');

    function openVideo(src) {
      if (!overlay) return;
      const url = src + (src.includes('?') ? '&' : '?') + 'autoplay=1&rel=0&modestbranding=1&playsinline=1';
      if (playerWrap) playerWrap.innerHTML = `<iframe src="${url}" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay;encrypted-media;picture-in-picture" allowfullscreen></iframe>`;
      overlay.classList.add('active'); overlay.setAttribute('aria-hidden','false');
    }
    function closeVideo() {
      if (!overlay) return;
      if (playerWrap) playerWrap.innerHTML = '';
      overlay.classList.remove('active'); overlay.setAttribute('aria-hidden','true');
    }

    document.querySelectorAll('[data-video],[data-src],[data-src-video]').forEach(el => {
      el.addEventListener('click', e => { e.preventDefault(); const src = el.getAttribute('data-src') || el.getAttribute('data-video') || el.getAttribute('data-src-video'); if (src) openVideo(src); });
    });
    closeBtn?.addEventListener('click', closeVideo);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeVideo(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('active')) closeVideo(); });
  }

  /* Calendar initializer: if a page has #grid and related IDs, initialize calendar behavior */
  function initCalendar() {
    const grid = document.getElementById('grid');
    if (!grid) return; // nothing to do

    const names = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const title = document.getElementById('title') || document.getElementById('calTitle') || document.querySelector('.cal-title');
    const namesEl = document.getElementById('names') || document.querySelector('.grid-names');
    const prev = document.getElementById('prev');
    const next = document.getElementById('next');
    const todayBtn = document.getElementById('today');

    if (namesEl) namesEl.innerHTML = names.map(n => `<div class="dayname">${n}</div>`).join('');

    let current = new Date(); current.setDate(1);
    const STORAGE = 'cal-events-v1';
    let events = (function load() { try { return JSON.parse(localStorage.getItem(STORAGE) || '[]'); } catch (e) { return []; } })();
    function save() { localStorage.setItem(STORAGE, JSON.stringify(events)); }

    function render() {
      const y = current.getFullYear(); const m = current.getMonth(); if (title) title.textContent = `${MES[m]} ${y}`;
      const first = new Date(y, m, 1); const start = (first.getDay() + 6) % 7; const daysInMonth = new Date(y, m + 1, 0).getDate();
      const prevDays = new Date(y, m, 0).getDate();
      const cells = [];
      for (let i = start; i > 0; i--) cells.push(cellObj(new Date(y, m - 1, prevDays - i + 1), true));
      for (let d = 1; d <= daysInMonth; d++) cells.push(cellObj(new Date(y, m, d), false));
      while (cells.length % 7 !== 0) { const d = cells.length - (start + daysInMonth) + 1; cells.push(cellObj(new Date(y, m + 1, d), true)); }
      grid.innerHTML = cells.map(c => cellHTML(c)).join(''); attachDayClicks();
    }

    function cellObj(date, other) {
      const iso = toISO(date); const dayEvents = events.filter(e => e.date === iso).sort((a, b) => a.time.localeCompare(b.time)); const isToday = sameDate(date, new Date()); return { date, iso, other, evs: dayEvents, today: isToday };
    }
    function cellHTML(c) { const evs = c.evs.map(e => `<div class="ev" data-k="${esc(e.kind)}" title="${esc(e.time)} · ${esc(e.title)}${e.loc ? ' @ ' + esc(e.loc) : ''}">${esc(e.time)} · ${esc(e.title)}</div>`).join(''); return `<div class="cell ${c.other ? 'other' : ''}" data-iso="${c.iso}"><div class="num">${c.date.getDate()}</div>${c.today ? '<span class="todayTag">Hoje</span>' : ''}${evs}</div>`; }
    function attachDayClicks() { document.querySelectorAll('.cell').forEach(el => el.addEventListener('click', () => openModal(el.dataset.iso))); }

    function sameDate(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
    function toISO(d) { const y = d.getFullYear(), m = (d.getMonth() + 1 + '').padStart(2, '0'), day = ('' + d.getDate()).padStart(2, '0'); return `${y}-${m}-${day}`; }
    const esc = s => String(s || '').replace(/[&<>"]+/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

    /* Modal bindings for calendar (elements expected by the pages) */
    const overlay = document.getElementById('overlay');
    const closeBtn = document.getElementById('close');
    const mTitle = document.getElementById('mTitle') || document.getElementById('modalTitle');
    const mDate = document.getElementById('mDate');
    const evList = document.getElementById('evList');
    const addBtn = document.getElementById('add');
    const clearDay = document.getElementById('clearDay');
    const fTime = document.getElementById('fTime');
    const fKind = document.getElementById('fKind');
    const fTitle = document.getElementById('fTitle');
    const fLoc = document.getElementById('fLoc');
    const fNotes = document.getElementById('fNotes');
    let activeISO = null;

    function openModal(iso) { activeISO = iso; overlay.classList.add('active'); overlay.setAttribute('aria-hidden', 'false'); const d = new Date(iso + 'T00:00:00'); if (mDate) mDate.textContent = `${('' + d.getDate()).padStart(2, '0')} ${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][d.getMonth()]} ${d.getFullYear()}`; if (fTime) fTime.value = '09:00'; if (fKind) fKind.value = fKind.options && fKind.options[0] ? fKind.options[0].text : (fKind.value || 'Treinos'); if (fTitle) fTitle.value = ''; if (fLoc) fLoc.value = ''; if (fNotes) fNotes.value = ''; renderDayList(); }
    function closeModal() { overlay.classList.remove('active'); overlay.setAttribute('aria-hidden', 'true'); }

    function renderDayList() { const dayEvents = events.filter(e => e.date === activeISO).sort((a, b) => a.time.localeCompare(b.time)); if (!evList) return; if (!dayEvents.length) { evList.innerHTML = '<div class="muted">Sem eventos para este dia.</div>'; return; } evList.innerHTML = dayEvents.map((e, i) => `<div class="evitem"><div><strong>${esc(e.time)}</strong> · ${esc(e.title)}${e.loc ? ' @ ' + esc(e.loc) : ''}</div><button data-i="${i}" class="btn-small del">Apagar</button></div>`).join(''); evList.querySelectorAll('.del').forEach(b => b.addEventListener('click', () => { const idx = Number(b.getAttribute('data-i')); const dayEvents = events.filter(e => e.date === activeISO).sort((a, b) => a.time.localeCompare(b.time)); const toRemove = dayEvents[idx]; events = events.filter(e => e !== toRemove); save(); render(); renderDayList(); })); }

    if (addBtn) addBtn.addEventListener('click', () => { const time = fTime?.value || '09:00'; const kind = fKind?.value || 'Treinos'; const titleVal = fTitle?.value || 'Evento'; const loc = fLoc?.value || ''; const notes = fNotes?.value || ''; events.push({ date: activeISO, time, kind, title: titleVal, loc, notes }); save(); render(); renderDayList(); });
    if (clearDay) clearDay.addEventListener('click', () => { events = events.filter(e => e.date !== activeISO); save(); render(); renderDayList(); });
    if (closeBtn) closeBtn.addEventListener('click', closeModal); overlay?.addEventListener('click', e => { if (e.target === overlay) closeModal(); }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay?.classList.contains('active')) closeModal(); });

    if (prev) prev.addEventListener('click', () => { current.setMonth(current.getMonth() - 1); render(); });
    if (next) next.addEventListener('click', () => { current.setMonth(current.getMonth() + 1); render(); });
    if (todayBtn) todayBtn.addEventListener('click', () => { const d = new Date(); current = new Date(d.getFullYear(), d.getMonth(), 1); render(); });

    render();
  }

  /* Auto init on DOMContentLoaded - ensures we init video players with support for data-src */
  document.addEventListener('DOMContentLoaded', () => {
    initCardModals();
    initContactForms();
    initVideoPlayers();
    initCalendar();
  });

})();
