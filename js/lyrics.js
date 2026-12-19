// Porcelain Ballerina — Lyrics & Dead Tongues Room
// Default view shows ONLY verified English hook/signature lines + full verified dead-tongue layer.
// Full English lyric sheets are locked behind an explicit click-through boundary gate with friction protection.
import { LYRICS_ARCHIVE } from './lyrics-data.js';
import { ROOT } from './env.js';

const BOUNDARY_TEXT = "Every line in this room is registered to Porcelain Ballerina. Follow the house rules and nothing touches you. Cross the seal and take what isn't yours, and whatever you carry out of this house is your own choosing \u2014 you crossed the line, not us.";

const esc = (s) => String(s || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export function init(arg) {
  const scope = (arg && typeof arg.querySelector === 'function') ? arg : (arg && arg.root && typeof arg.root.querySelector === 'function') ? arg.root : document;
  const host = scope.querySelector('#lyrics-app');
  if (!host) return null;

  const albumSelect = host.querySelector('#lyr-album-filter');
  const langBar = host.querySelector('#lyr-lang-pills');
  const searchInput = host.querySelector('#lyr-search');
  const countEl = host.querySelector('#lyr-count');
  const grid = host.querySelector('#lyr-grid');
  const resetBtn = host.querySelector('#lyr-reset');

  // Collect unique albums (preserving order) & unique languages
  const albums = [];
  const seenAlb = new Set();
  const langCounts = new Map();

  for (const t of LYRICS_ARCHIVE) {
    if (!seenAlb.has(t.albumSlug)) {
      seenAlb.add(t.albumSlug);
      albums.push({ slug: t.albumSlug, title: t.albumTitle, tier: t.releaseTier });
    }
    for (const lg of t.languages || []) {
      langCounts.set(lg, (langCounts.get(lg) || 0) + 1);
    }
  }

  // Populate album dropdown
  albumSelect.innerHTML = '<option value="all">All 9 Albums (' + LYRICS_ARCHIVE.length + ' verified tracks)</option>' +
    albums.map(a => `<option value="${esc(a.slug)}">${esc(a.title)} &middot; ${esc(a.tier)}</option>`).join('');

  // Populate language filter pills (sorted by frequency, dead tongues first)
  const topLangs = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => ({ name, n }));

  langBar.innerHTML = `<button type="button" class="lyr-pill is-active" data-lang="all" aria-pressed="true">All Tongues</button>` +
    topLangs.map(l => `<button type="button" class="lyr-pill" data-lang="${esc(l.name)}" aria-pressed="false">${esc(l.name)} <span class="lyr-pill-n">${l.n}</span></button>`).join('');

  const state = { album: 'all', lang: 'all', q: '' };

  // Support deep link hash: #album=the-keepers-fall
  const parseHash = () => {
    const h = (location.hash || '').replace(/^#/, '');
    const p = new URLSearchParams(h);
    const alb = p.get('album');
    if (alb && seenAlb.has(alb)) {
      state.album = alb;
      albumSelect.value = alb;
    }
  };
  parseHash();

  // Build Gate + Sheet modals once
  let gateEl = document.getElementById('lyr-gate-modal');
  if (!gateEl) {
    gateEl = document.createElement('div');
    gateEl.className = 'lyr-modal-overlay';
    gateEl.id = 'lyr-gate-modal';
    gateEl.setAttribute('role', 'dialog');
    gateEl.setAttribute('aria-modal', 'true');
    gateEl.setAttribute('aria-labelledby', 'lyr-gate-title');
    gateEl.hidden = true;
    document.body.appendChild(gateEl);
  }

  let sheetEl = document.getElementById('lyr-sheet-modal');
  if (!sheetEl) {
    sheetEl = document.createElement('div');
    sheetEl.className = 'lyr-modal-overlay';
    sheetEl.id = 'lyr-sheet-modal';
    sheetEl.setAttribute('role', 'dialog');
    sheetEl.setAttribute('aria-modal', 'true');
    sheetEl.setAttribute('aria-labelledby', 'lyr-sheet-title');
    sheetEl.hidden = true;
    document.body.appendChild(sheetEl);
  }

  let pendingTrack = null;
  let lastTrigger = null;

  function closeModals() {
    gateEl.hidden = true;
    gateEl.classList.remove('is-visible');
    sheetEl.hidden = true;
    sheetEl.classList.remove('is-visible');
    // Clear full sheet DOM immediately on close so full English lyrics never linger in the DOM
    sheetEl.innerHTML = '';
    document.documentElement.classList.remove('lyr-modal-open');
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      try { lastTrigger.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  function openGate(track, trigger) {
    pendingTrack = track;
    lastTrigger = trigger || document.activeElement;
    gateEl.innerHTML = `
      <div class="lyr-modal-backdrop" data-lyr-close></div>
      <article class="lyr-gate-card" tabindex="-1">
        <div class="lyr-gate-seal" aria-hidden="true"><span class="seal seal-red"></span></div>
        <p class="lyr-gate-kicker">&copy; Porcelain Ballerina &middot; Registered Original Lyrics</p>
        <h2 class="lyr-gate-title" id="lyr-gate-title">${esc(track.title)}</h2>
        <p class="lyr-gate-sub">From <em>${esc(track.albumTitle)}</em> &middot; Full English Lyric Sheet (Sealed)</p>
        <div class="lyr-gate-rule" aria-hidden="true"></div>
        <blockquote class="lyr-gate-statement">${esc(BOUNDARY_TEXT)}</blockquote>
        <p class="lyr-gate-reg">&copy; Porcelain Ballerina. All rights reserved. Registered works &mdash; no unauthorized copying, scraping, or reproduction.</p>
        <div class="lyr-gate-actions">
          <button type="button" class="lyr-btn-primary" data-lyr-confirm>I respect the seal &mdash; open the sheet</button>
          <button type="button" class="lyr-btn-ghost" data-lyr-close>Return to the wall</button>
        </div>
      </article>
    `;
    gateEl.hidden = false;
    document.documentElement.classList.add('lyr-modal-open');
    requestAnimationFrame(() => {
      gateEl.classList.add('is-visible');
      const b = gateEl.querySelector('[data-lyr-confirm]');
      if (b) b.focus({ preventScroll: true });
    });
  }

  function openSheet(track) {
    gateEl.hidden = true;
    gateEl.classList.remove('is-visible');

    const rowsHtml = (track.fullSheet || []).map((item) => {
      if (item.type === 'sec') {
        return `<h3 class="ls-sec">${esc(item.label)}</h3>`;
      }
      if (item.lang) {
        const dirAttr = item.dir === 'rtl' ? ' dir="rtl"' : '';
        const meanHtml = item.meaning ? `<span class="ls-meaning">${esc(item.meaning)}</span>` : '';
        return `<p class="ls-line ls-line-dt"><span class="ls-lang-pill">${esc(item.langName || 'Dead Tongue')}</span><span class="ls-orig" lang="${esc(item.lang)}"${dirAttr}>${esc(item.text)}</span>${meanHtml}</p>`;
      }
      return `<p class="ls-line">${esc(item.text)}</p>`;
    }).join('');

    sheetEl.innerHTML = `
      <div class="lyr-modal-backdrop" data-lyr-close></div>
      <article class="ls-sheet" tabindex="-1" aria-label="Protected lyric sheet for ${esc(track.title)}">
        <div class="ls-watermark" aria-hidden="true"></div>
        <header class="ls-head">
          <div class="ls-stamp-bar">
            <span>&copy; Porcelain Ballerina &middot; All Rights Reserved</span>
            <span>Registered Original Work</span>
          </div>
          <div class="ls-head-row">
            <div>
              <p class="ls-kicker">Track ${String(track.trackNum).padStart(2, '0')} &middot; ${esc(track.albumTitle)}</p>
              <h2 class="ls-title" id="lyr-sheet-title">${esc(track.title)}</h2>
            </div>
            <button type="button" class="ls-close" data-lyr-close aria-label="Close and re-seal sheet">&times;</button>
          </div>
        </header>
        <div class="ls-body" data-protected-sheet>
          ${rowsHtml}
        </div>
        <footer class="ls-foot">
          <p>&copy; Porcelain Ballerina &middot; Registered work. Selection and copying are disabled on this sheet.</p>
          <button type="button" class="lyr-btn-ghost" data-lyr-close>Re-seal sheet</button>
        </footer>
      </article>
    `;

    // Light friction protection on the revealed sheet container only (never breaks page nav)
    const prot = sheetEl.querySelector('[data-protected-sheet]');
    if (prot) {
      const block = (e) => { e.preventDefault(); };
      prot.addEventListener('copy', block);
      prot.addEventListener('cut', block);
      prot.addEventListener('contextmenu', block);
      prot.addEventListener('dragstart', block);
    }

    sheetEl.hidden = false;
    document.documentElement.classList.add('lyr-modal-open');
    requestAnimationFrame(() => {
      sheetEl.classList.add('is-visible');
      const c = sheetEl.querySelector('.ls-close');
      if (c) c.focus({ preventScroll: true });
    });
  }

  const onGateClick = (e) => {
    if (e.target.closest('[data-lyr-confirm]') && pendingTrack) {
      openSheet(pendingTrack);
      return;
    }
    if (e.target.closest('[data-lyr-close]')) closeModals();
  };
  const onSheetClick = (e) => {
    if (e.target.closest('[data-lyr-close]')) closeModals();
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && (!gateEl.hidden || !sheetEl.hidden)) {
      e.preventDefault();
      closeModals();
    }
  };

  gateEl.onclick = onGateClick;
  sheetEl.onclick = onSheetClick;
  document.addEventListener('keydown', onKey);

  function render() {
    const q = state.q.trim().toLowerCase();
    const list = LYRICS_ARCHIVE.filter((t) => {
      if (state.album !== 'all' && t.albumSlug !== state.album) return false;
      if (state.lang !== 'all' && !(t.languages || []).includes(state.lang)) return false;
      if (q) {
        const hay = [
          t.title,
          t.albumTitle,
          ...(t.languages || []),
          ...(t.hookLines || []),
          ...(t.deadTongues || []).map(d => d.text + ' ' + (d.meaning || '')),
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    countEl.textContent = `Showing ${list.length} of ${LYRICS_ARCHIVE.length} verified tracks`;
    if (resetBtn) {
      resetBtn.hidden = (state.album === 'all' && state.lang === 'all' && !q);
    }

    if (!list.length) {
      grid.innerHTML = '<div class="lyr-empty"><p>No tracks match that filter.</p></div>';
      return;
    }

    grid.innerHTML = list.map((t) => {
      const hookHtml = (t.hookLines || []).slice(0, 2).map(l => `<p class="lyr-hook-line">&ldquo;${esc(l)}&rdquo;</p>`).join('');
      const dtList = t.deadTongues || [];
      const dtHtml = dtList.length
        ? `<div class="lyr-dt-box">
            <p class="lyr-dt-label">Dead-Tongue Signature Layer &middot; ${dtList.length} verified ${dtList.length === 1 ? 'line' : 'lines'}</p>
            <ul class="lyr-dt-list">
              ${dtList.map(d => {
                const dirAttr = d.dir === 'rtl' ? ' dir="rtl"' : '';
                const mean = d.meaning ? `<span class="lyr-dt-meaning">${esc(d.meaning)}</span>` : '';
                return `<li class="lyr-dt-item"><span class="lyr-lang-tag">${esc(d.langName)}</span><span class="lyr-dt-orig" lang="${esc(d.lang)}"${dirAttr}>${esc(d.text)}</span>${mean}</li>`;
              }).join('')}
            </ul>
          </div>`
        : `<div class="lyr-dt-box lyr-dt-empty"><p class="lyr-dt-label">English-sung track &middot; Full sheet sealed below</p></div>`;

      const langBadges = (t.languages || []).map(l => `<span class="lyr-mini-tag">${esc(l)}</span>`).join('');

      return `
        <article class="lyr-card" data-track-id="${esc(t.id)}">
          <header class="lyr-card-head">
            <a class="lyr-cov" href="${esc(t.albumHref)}" aria-label="Album: ${esc(t.albumTitle)}">
              <img src="${esc(ROOT + t.cover)}" alt="${esc(t.albumTitle)} cover" width="64" height="64" loading="lazy">
            </a>
            <div class="lyr-card-meta">
              <p class="lyr-card-alb"><a href="${esc(t.albumHref)}">${esc(t.albumTitle)}</a> &middot; Track ${String(t.trackNum).padStart(2, '0')}${t.dur ? ' &middot; ' + esc(t.dur) : ''}</p>
              <h2 class="lyr-card-title">${esc(t.title)}</h2>
              <div class="lyr-card-tags"><span class="lyr-tier ${t.releaseTier === 'Official Release' ? 'is-official' : 'is-vault'}">${esc(t.releaseTier)}</span>${langBadges}</div>
            </div>
          </header>
          <div class="lyr-hook-box">
            <p class="lyr-hook-kicker">Signature Line</p>
            ${hookHtml || '<p class="lyr-hook-line"><em>Instrumental / dead-tongue chant</em></p>'}
          </div>
          ${dtHtml}
          <footer class="lyr-card-foot">
            <button type="button" class="lyr-unlock-btn" data-open-gate="${esc(t.id)}">
              <span class="lyr-lock-dot" aria-hidden="true"></span>
              <span>Open Full Lyric Sheet &middot; Sealed</span>
            </button>
            ${t.songHref ? `<a class="lyr-song-link" href="${esc(t.songHref)}">Song page &rsaquo;</a>` : ''}
          </footer>
        </article>
      `;
    }).join('');
  }

  albumSelect.addEventListener('change', () => {
    state.album = albumSelect.value;
    render();
  });

  langBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lang]');
    if (!btn) return;
    state.lang = btn.dataset.lang;
    langBar.querySelectorAll('[data-lang]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    render();
  });

  searchInput.addEventListener('input', () => {
    state.q = searchInput.value;
    render();
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.album = 'all';
      state.lang = 'all';
      state.q = '';
      albumSelect.value = 'all';
      searchInput.value = '';
      langBar.querySelectorAll('[data-lang]').forEach((b) => {
        const active = b.dataset.lang === 'all';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      render();
    });
  }

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-gate]');
    if (!btn) return;
    const tr = LYRICS_ARCHIVE.find(x => x.id === btn.dataset.openGate);
    if (tr) openGate(tr, btn);
  });

  render();

  return {
    destroy() {
      document.removeEventListener('keydown', onKey);
      closeModals();
    }
  };
}
