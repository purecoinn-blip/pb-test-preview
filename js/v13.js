// draft-02 · v13 — the graveyard gate (albums) and Ballerina's hide-and-seek.
// Per-visit state only (sessionStorage). No cookies, nothing leaves the browser.
const KEY = 'pb-ballerina-fled';
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode: state lives only on this page */ } },
};
// The four lines Ballerina approved. 'I saw you first.' always leads. The index lives in sessionStorage for this visit only.
const LINES = ['I saw you first.', "Don't touch the glass.", 'Porcelain remembers fingerprints.', "You're slow. Keep looking."];
const LINE_KEY = 'pb-ballerina-line';
const nextLine = () => {
  const n = parseInt(store.get(LINE_KEY) || '0', 10);
  const i = Number.isFinite(n) && n >= 0 ? n % LINES.length : 0;
  store.set(LINE_KEY, String(i + 1));
  return LINES[i];
};
// The slip was written days before the visitor came: four days back from the visitor's own date, in plain English.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const writtenOn = () => {
  const d = new Date();
  d.setDate(d.getDate() - 4);
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
};
// what she leaves on the glass: three fingernail scratches and a breath-clouded oval, nothing more
const trace = (fig) => {
  if (document.querySelector('.v13-trace')) return;
  const t = document.createElement('span');
  t.className = 'v13-trace';
  t.setAttribute('aria-hidden', 'true');
  t.innerHTML = '<svg viewBox="0 0 120 200" focusable="false"><ellipse cx="60" cy="96" rx="42" ry="74" class="tr-oval"/>'
    + '<path class="tr-s" d="M44 52c4 26 2 52-6 84"/><path class="tr-s" d="M58 46c5 30 4 60-3 96"/><path class="tr-s" d="M73 54c4 24 3 50-3 78"/></svg>';
  fig.after(t);
  // sits where she stood: same box as the figure, so it follows every layout
  const place = () => {
    t.style.left = (fig.offsetLeft + fig.offsetWidth * 0.5) + 'px';
    t.style.top = (fig.offsetTop + fig.offsetHeight * 0.2) + 'px';
    t.style.width = (fig.offsetWidth * 0.3) + 'px';
  };
  place();
  window.addEventListener('resize', place, { passive: true });
  requestAnimationFrame(place);
};
const base = new URL(document.currentScript ? document.currentScript.src : import.meta.url).href.replace(/js\/v13\.js.*$/, '');

/* ---------- the graveyard gate on albums.html ---------- */
function gate() {
  const btn = document.querySelector('[data-v13-gate]');
  if (!btn) return;
  const root = document.documentElement;
  const wrap = btn.closest('.v13-gate');
  let done = false;
  btn.addEventListener('click', () => {
    if (done) return;
    done = true;
    btn.setAttribute('aria-expanded', 'true');
    wrap.classList.add('is-opening');
    const finish = () => {
      root.classList.remove('v13-gate-on');
      wrap.classList.add('is-open');
      const h = document.getElementById('cv-h');
      if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
      const top = (document.querySelector('.cover-wall') || wrap).getBoundingClientRect().top + window.scrollY - 110;
      try { window.scrollTo({ top: Math.max(0, top), behavior: reduce() ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, top); }
    };
    if (reduce()) finish(); else setTimeout(finish, 1500);
  });
}

/* ---------- Ballerina flees the front page ---------- */
function flee() {
  const fig = document.querySelector('body[data-page="home"] .hero-figure');
  if (!fig) return;
  if (store.get(KEY)) { trace(fig); fig.classList.add('v13-fled', 'v13-gone'); return; }
  const cut = fig.querySelector('.fig-cut');
  if (!cut) return;
  let gone = false;
  const go = () => {
    if (gone) return;
    gone = true;
    store.set(KEY, '1');
    // she stops, as if she has just noticed you; then she is gone, quietly
    fig.classList.add('v13-notice');
    setTimeout(() => {
      trace(fig);
      fig.classList.add('v13-fled');
      setTimeout(() => fig.classList.add('v13-gone'), reduce() ? 0 : 1700);
    }, reduce() ? 0 : 250);
  };
  // the mouse only has to reach her; on a phone, a touch is enough.
  // (mist and light layers sit above her, so test her body's box rather than relying on hit-testing)
  const onHer = (x, y) => {
    const r = cut.getBoundingClientRect();
    if (!r.width) return false;
    return x > r.left + r.width * 0.22 && x < r.right - r.width * 0.22 && y > r.top + r.height * 0.06 && y < r.bottom - r.height * 0.1;
  };
  const move = (e) => { if (e.pointerType === 'mouse' && onHer(e.clientX, e.clientY)) { go(); off(); } };
  const down = (e) => { if (onHer(e.clientX, e.clientY)) { go(); off(); } };
  const off = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerdown', down, true); };
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerdown', down, { capture: true, passive: true });
}

/* ---------- …and is found again at the edge of another room ---------- */
function peek() {
  if (document.body.dataset.page === 'home' || !store.get(KEY)) return;
  const here = 'pb-ballerina-left-' + location.pathname;
  if (store.get(here)) return;
  const sides = ['r', 'l'];
  const side = sides[(location.pathname.length + 1) % 2];
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'v13-peek v13-peek-' + side;
  b.setAttribute('aria-label', 'Someone is watching from the edge of the room');
  b.setAttribute('aria-haspopup', 'dialog');
  b.innerHTML = '<span class="v13-peek-shade" aria-hidden="true"><img src="' + base + 'images/figurine/dancer-v36-1000.webp" alt="" width="479" height="1000" draggable="false"></span>';
  const d = document.createElement('dialog');
  d.className = 'v13-note';
  d.setAttribute('aria-label', 'A note left behind');
  d.innerHTML = '<div class="v13-note-sheet"><p class="v13-note-date"></p><p class="v13-note-body"></p>'
    + '<p class="v13-note-sign">, Ballerina</p>'
    + '<button type="button" class="v13-note-x" aria-label="Put the note back">Put it back</button><span class="v13-note-wax" aria-hidden="true"></span></div>';
  document.body.append(b, d);
  requestAnimationFrame(() => setTimeout(() => b.classList.add('is-in'), reduce() ? 0 : 900));
  const leave = () => {
    store.set(here, '1');
    b.classList.add('is-leaving');
    setTimeout(() => b.remove(), reduce() ? 0 : 1200);
  };
  b.addEventListener('click', () => {
    b.classList.add('is-caught');
    d.querySelector('.v13-note-date').textContent = writtenOn();
    d.querySelector('.v13-note-body').textContent = nextLine();
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    const x = d.querySelector('.v13-note-x');
    try { x.focus(); } catch (e) { /* ignore */ }
  });
  const close = () => { if (d.open) d.close(); };
  d.querySelector('.v13-note-x').addEventListener('click', close);
  d.addEventListener('click', (e) => { if (e.target === d) close(); });
  d.addEventListener('close', () => { leave(); d.remove(); });
}

const start = () => { gate(); flee(); peek(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
