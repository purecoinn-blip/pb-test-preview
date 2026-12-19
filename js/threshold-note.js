// Porcelain Ballerina — "A Note at the Threshold" (first-visit house & privacy micro-letter)
// Stored only in localStorage (no cookies, no tracking). Re-openable from footer "House Notice".
const STORAGE_KEY = 'pb_threshold_note_v1';

let modalEl = null;
let lastFocused = null;

function buildModal() {
  if (modalEl) return modalEl;
  const wrap = document.createElement('div');
  wrap.className = 'tn-overlay';
  wrap.id = 'threshold-note';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-labelledby', 'tn-title');
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="tn-backdrop" data-tn-close></div>
    <article class="tn-card" tabindex="-1">
      <div class="tn-seal" aria-hidden="true"><span class="seal seal-red"></span></div>
      <p class="tn-kicker">House Notice &middot; Porcelain Ballerina</p>
      <h2 class="tn-title" id="tn-title">A Note at the Threshold</h2>
      <div class="tn-rule" aria-hidden="true"></div>
      <p class="tn-body">This is the house of Porcelain Ballerina &mdash; the music, the archive, and the words behind it. We do not use advertising cookies, we do not track who you are or where you come from, and we will never collect or sell your information to anyone. The only number kept here is a quiet, anonymous count of how many footsteps cross the page &mdash; nothing about you, nothing more. External players like Suno or Spotify only connect to their own services when you choose to play or open them. Follow the house rules, listen freely, and leave no trace behind.</p>
      <div class="tn-actions">
        <button type="button" class="tn-btn" data-tn-close>Enter the house</button>
      </div>
      <p class="tn-foot">No cookies &middot; No tracking &middot; Re-open anytime via House Notice in the footer</p>
    </article>
  `;
  document.body.appendChild(wrap);

  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-tn-close]')) closeThresholdNote(true);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalEl && !modalEl.hidden) {
      e.preventDefault();
      closeThresholdNote(true);
    }
  });

  modalEl = wrap;
  return wrap;
}

export function openThresholdNote() {
  const el = buildModal();
  lastFocused = document.activeElement;
  el.hidden = false;
  document.documentElement.classList.add('tn-open');
  requestAnimationFrame(() => {
    el.classList.add('is-visible');
    const btn = el.querySelector('.tn-btn');
    if (btn) btn.focus({ preventScroll: true });
  });
}

export function closeThresholdNote(persist = true) {
  if (!modalEl || modalEl.hidden) return;
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_) {}
  }
  modalEl.classList.remove('is-visible');
  document.documentElement.classList.remove('tn-open');
  modalEl.hidden = true;
  if (lastFocused && typeof lastFocused.focus === 'function') {
    try { lastFocused.focus({ preventScroll: true }); } catch (_) {}
  }
}

export function initThresholdNote() {
  // Delegated footer trigger (works across SPA #swap transitions too)
  if (!window.__pbThresholdBound) {
    window.__pbThresholdBound = true;
    document.addEventListener('click', (e) => {
      const trg = e.target.closest('[data-threshold-open]');
      if (!trg) return;
      e.preventDefault();
      openThresholdNote();
    });
  }

  let dismissed = false;
  try { dismissed = localStorage.getItem(STORAGE_KEY) === '1'; } catch (_) {}
  const forceOpen = new URLSearchParams(location.search).get('threshold') === '1';

  if (!dismissed || forceOpen) {
    setTimeout(() => openThresholdNote(), forceOpen ? 60 : 280);
  }
}
