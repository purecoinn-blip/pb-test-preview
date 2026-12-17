/* Letters and Marks: two volumes you turn page by page.
   Nothing is stored and nothing is sent. Arrows, swipe and buttons turn the leaves. */
const RM = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WIDE = () => window.matchMedia('(min-width: 960px)').matches;
const CSS = ['css/letters.css?v=1796843175', 'css/letters-draft01.css?v=d02', 'css/volumes.css?v=lm1'];

function ensureCss() {
  CSS.forEach((href) => {
    const name = href.split('?')[0];
    if (document.querySelector('link[rel="stylesheet"][href*="' + name + '"]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(href, document.baseURI).href; document.head.appendChild(l);
  });
}

let active = null;
function bind(room) {
  if (!room) return null;
  if (room.dataset.lmBound) return active;
  room.dataset.lmBound = '1';
  const vols = {};
  room.querySelectorAll('[data-lm-vol]').forEach((v) => {
    vols[v.dataset.lmVol] = { el: v, leaves: [...v.querySelectorAll('.lm-leaf')], stage: v.querySelector('[data-lm-stage]'), i: 0 };
  });
  let open = null;
  const covers = [...room.querySelectorAll('[data-lm-open]')];

  function step() { return WIDE() ? 2 : 1; }
  function render(dir) {
    if (!open) return;
    const v = vols[open], s = step(), n = v.leaves.length;
    if (s === 2) v.i -= v.i % 2;
    v.i = Math.max(0, Math.min(v.i, n - 1));
    v.leaves.forEach((l, k) => {
      const on = k >= v.i && k < v.i + s;
      l.hidden = !on; l.classList.toggle('is-shown', on); l.classList.toggle('is-left', on && s === 2 && k === v.i);
    });
    v.stage.classList.toggle('is-spread', s === 2 && v.i + 1 < n);
    v.stage.classList.remove('turn-next', 'turn-prev');
    if (dir && !RM()) { void v.stage.offsetWidth; v.stage.classList.add(dir > 0 ? 'turn-next' : 'turn-prev'); }
    const last = Math.min(v.i + s, n);
    v.el.querySelector('[data-lm-count]').textContent = (last > v.i + 1 ? (v.i + 1) + '–' + last : String(v.i + 1)) + ' of ' + n;
    v.el.querySelector('[data-lm-prev]').disabled = v.i === 0;
    v.el.querySelector('[data-lm-next]').disabled = v.i + s >= n;
    const key = (v.leaves[v.i].dataset.keys || '').split(' ')[0];
    try { history.replaceState(history.state, '', '#' + (key || open)); } catch (e) {}
  }
  function turn(d) {
    if (!open) return; const v = vols[open], s = step(), n = v.leaves.length;
    const ni = v.i + d * s; if (ni < 0 || ni >= n) return;
    v.i = ni; render(d);
  }
  function show(name, at, scroll) {
    Object.keys(vols).forEach((k) => { vols[k].el.hidden = k !== name; });
    covers.forEach((c) => c.setAttribute('aria-expanded', c.dataset.lmOpen === name ? 'true' : 'false'));
    open = name;
    if (typeof at === 'number') vols[name].i = at;
    render(0);
    if (scroll) {
      vols[name].el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
      vols[name].stage.focus({ preventScroll: true });
    }
  }
  function close() {
    if (!open) return; const name = open; vols[name].el.hidden = true; open = null;
    covers.forEach((c) => c.setAttribute('aria-expanded', 'false'));
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
    const c = covers.find((x) => x.dataset.lmOpen === name); c && c.focus({ preventScroll: true });
    c && c.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' });
  }
  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1)); if (!h) return false;
    if (vols[h]) { show(h, 0, true); return true; }
    for (const k of Object.keys(vols)) {
      const idx = vols[k].leaves.findIndex((l) => (l.dataset.keys || '').split(' ').includes(h));
      if (idx >= 0) { show(k, idx, true); return true; }
    }
    return false;
  }

  const onClick = (e) => {
    const c = e.target.closest('[data-lm-open]');
    if (c && room.contains(c)) { const n = c.dataset.lmOpen; if (open === n) close(); else show(n, vols[n].i, true); return; }
    if (e.target.closest('[data-lm-close]')) { close(); return; }
    if (e.target.closest('[data-lm-prev]')) { turn(-1); return; }
    if (e.target.closest('[data-lm-next]')) { turn(1); }
  };
  const onKey = (e) => {
    if (!open || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target; if (t && (t.closest('input, textarea, select') || t.isContentEditable)) return;
    if (document.body.classList.contains('nav-open') || document.querySelector('#site-search:not([hidden])')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
    else if (e.key === 'Escape') { close(); }
  };
  let tx = 0, ty = 0, tt = 0;
  const onTs = (e) => { if (e.touches.length !== 1) return; tx = e.touches[0].clientX; ty = e.touches[0].clientY; tt = Date.now(); };
  const onTe = (e) => {
    if (!tt) return; const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tt = 0;
    if (e.target.closest && e.target.closest('input, button, form')) return;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) turn(dx < 0 ? 1 : -1);
  };
  let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => render(0), 150); };

  room.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  Object.values(vols).forEach((v) => { v.stage.addEventListener('touchstart', onTs, { passive: true }); v.stage.addEventListener('touchend', onTe, { passive: true }); });
  addEventListener('resize', onResize);
  const onHash = () => fromHash();
  addEventListener('hashchange', onHash);
  fromHash();

  active = { destroy() {
    active = null;
    room.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey);
    removeEventListener('resize', onResize); removeEventListener('hashchange', onHash); delete room.dataset.lmBound;
  } };
  return active;
}

export function init() { ensureCss(); return bind(document.querySelector('[data-lm-room]')) || { destroy() {} }; }

// Direct load: bind once the page is parsed (core.js may also call init on seamless navigation).
const boot = () => { const r = document.querySelector('[data-lm-room]'); if (r && !r.dataset.lmBound) bind(r); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
