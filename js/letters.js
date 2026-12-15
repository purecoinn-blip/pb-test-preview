/* Under the Door — shuffle-bag + envelope.
   Stores only {order, next, last} in localStorage on this device.
   Nothing is sent anywhere. No cookies. */
import { LETTERS } from './letters-data.js?v=v28';
import { flame } from './flame.js';   // draft: living candle

const KEY = 'pb-under-the-door';
const SIGN = LETTERS.sign || '— Ballerina';

const ids = () => LETTERS.letters.map((l) => l.id);
const byId = (id) => LETTERS.letters.find((l) => l.id === id);

function reduceMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function wait(ms) {
  return new Promise((r) => setTimeout(r, reduceMotion() ? 0 : ms));
}

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function readStore() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const st = JSON.parse(raw);
    if (!st || !Array.isArray(st.order)) return null;
    return st;
  } catch (e) {
    return null;
  }
}

function writeStore(st) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      order: st.order,
      next: st.next,
      last: st.last || null
    }));
  } catch (e) { /* private mode or blocked; bag stays in memory */ }
}

function syncBag() {
  const all = ids();
  let st = readStore();
  if (!st) {
    st = { order: shuffle(all), next: 0, last: null };
    writeStore(st);
    return st;
  }
  const known = new Set(st.order);
  const valid = new Set(all);
  const kept = [];
  let seenCount = 0;
  st.order.forEach((id, i) => {
    if (!valid.has(id)) return;
    kept.push(id);
    if (i < st.next) seenCount += 1;
  });
  st.order = kept;
  st.next = seenCount;
  const fresh = all.filter((id) => !known.has(id));
  if (fresh.length) {
    const seen = st.order.slice(0, st.next);
    const leftover = st.order.slice(st.next);
    st.order = seen.concat(shuffle(leftover.concat(fresh)));
    st.next = seen.length;
  }
  if (st.last && !valid.has(st.last)) st.last = null;
  writeStore(st);
  return st;
}

function drawNext() {
  const all = ids();
  const st = syncBag();
  if (!all.length) return null;
  if (st.next >= st.order.length) {
    let order = shuffle(all);
    if (order.length > 1 && st.last && order[0] === st.last) {
      const k = 1 + Math.floor(Math.random() * (order.length - 1));
      [order[0], order[k]] = [order[k], order[0]];
    }
    st.order = order;
    st.next = 0;
  }
  const id = st.order[st.next];
  st.next += 1;
  st.last = id;
  writeStore(st);
  return id;
}

function letterUrl(id, prefix) {
  return new URL(prefix + 'letters/' + id + '.html', window.location.href).href;
}

function tweetHref(url, text) {
  const t = 'A letter from Ballerina, slipped under the door.';
  return 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(t) +
    '&url=' + encodeURIComponent(url);
}


// ---------- ink: hand-written feel (deterministic per letter) ----------
function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
function writeInk(el, text, id) {
  const r = rng('pb-letter-' + id);
  el.textContent = '';
  el.setAttribute('aria-label', text);
  let rest = text;
  const m = rest.match(/^([A-Za-z])/);
  if (m) {
    const dc = document.createElement('span');
    dc.className = 'ud-dc';
    dc.setAttribute('aria-hidden', 'true');
    dc.textContent = m[1];
    el.appendChild(dc);
    rest = rest.slice(m[1].length);
  }
  const words = rest.split(/(\s+)/);
  words.forEach((w, i) => {
    if (!w) return;
    if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(' ')); return; }
    const sp = document.createElement('span');
    sp.className = 'ud-w';
    sp.setAttribute('aria-hidden', 'true');
    sp.style.setProperty('--dy', ((r() - .5) * 2.2).toFixed(2) + 'px');
    sp.style.setProperty('--r', ((r() - .5) * 1.6).toFixed(2) + 'deg');
    sp.style.setProperty('--o', (0.84 + r() * 0.16).toFixed(2));
    sp.textContent = w;
    el.appendChild(sp);
  });
}
function injectInkFilter() {
  if (document.getElementById('udInk')) return;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  svg.innerHTML = '<filter id="udInk" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="fine"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="fine" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="rough"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="3" seed="9" result="blot"/>' +
    '<feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -0.12" result="pool"/>' +
    '<feComposite in="rough" in2="pool" operator="in" result="varied"/>' +
    '<feMerge><feMergeNode in="varied"/><feMergeNode in="rough"/></feMerge></filter>';
  document.body.appendChild(svg);
}

// ---------- dust drifting in the light from under the door ----------
function initDust(stage) {
  const cv = stage.querySelector('.ud-dust');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const still = reduceMotion();
  let W = 0, H = 0, dpr = 1, raf = 0, motes = [];
  const wide = () => window.matchMedia('(min-width:700px)').matches;
  function size() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const R = rng('dust');
  for (let i = 0; i < 70; i++) motes.push({ x: R(), y: R(), z: .25 + R() * .75, vx: (R() - .5) * .003, vy: -(.0004 + R() * .0022), ph: R() * 6.28, big: R() < .12 });
  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    const gy = wide() ? .692 : .578;
    for (const m of motes) {
      if (!still) { m.x += m.vx + Math.sin(t / 2400 + m.ph) * .00035; m.y += m.vy * .35; }
      if (!still && window.__pbPtr) {   // draft: motes drift away from the visitor's hand
        const r = cv.getBoundingClientRect(), px = (window.__pbPtr.x - r.left) / W, py = (window.__pbPtr.y - r.top) / H, dx = m.x - px, dy = m.y - py, d2 = dx * dx + dy * dy;
        if (d2 < .03) { const k = (.03 - d2) * .05 / Math.sqrt(d2 + 1e-4); m.x += dx * k; m.y += dy * k; }
      }
      if (m.y < gy - .16) { m.y = gy + .3 * R(); m.x = .18 + R() * .64; }
      if (m.x < .12 || m.x > .88) m.x = .18 + R() * .64;
      const near = Math.max(0, 1 - Math.abs(m.y - (gy + .04)) / .3);   // brightest close to the gap
      const fl = parseFloat(stage.style.getPropertyValue('--fl')) || .86;
      const a = (.06 + .85 * near * near) * (.55 + .45 * Math.sin(t / 900 + m.ph * 3)) * m.z * (m.big ? .35 : 1) * (.35 + fl * .75);
      const rad = (m.big ? 3.2 + m.z * 3 : .6 + m.z * 1.5) * (W / 380);
      const g = ctx.createRadialGradient(m.x * W, m.y * H, 0, m.x * W, m.y * H, rad * 2.6);
      g.addColorStop(0, `rgba(255,226,170,${Math.min(.9, a)})`); g.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x * W, m.y * H, rad * 2.6, 0, 6.283); ctx.fill();
    }
    if (!still && !document.hidden && !stage.classList.contains('is-open')) raf = requestAnimationFrame(frame);
    else raf = 0;
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }
  size(); frame(0);
  window.addEventListener('resize', () => { size(); frame(0); });
  new MutationObserver(() => { if (!stage.classList.contains('is-open')) start(); }).observe(stage, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
}

const PS_LINES = [
  'P.S. I left the door unlocked. Don\'t tell the others.',
  'P.S. The candle burned down to nothing waiting for you. Worth it.',
  'P.S. There\'s ink on my fingers again. It\'s your fault.',
  'P.S. If you miss me, knock twice. I\'ll knock back.',
  'P.S. I saved you a spot. It\'s cold, but it\'s cosy.',
  'P.S. The dead say hello. They\'re nosy, but they mean well.',
  'P.S. I\'ll be back tomorrow. And the day after. Don\'t get used to it.',
  'P.S. Don\'t wipe the wax off the floor. I like to think you kept it.',
];
function psFor(id) {
  const n = parseInt(String(id).replace(/\D/g, ''), 10);
  return PS_LINES[(Number.isFinite(n) ? n : 0) % PS_LINES.length];
}
function fillSheet(root, letter, prefix) {
  const body = root.querySelector('[data-ud-body]');
  const sign = root.querySelector('[data-ud-sign]');
  const msg = root.querySelector('[data-ud-msg]');
  if (body) writeInk(body, letter.text, letter.id);
  if (sign) sign.textContent = SIGN;
  const ps = root.querySelector('[data-ud-ps]');
  if (ps) ps.textContent = psFor(letter.id);
  if (msg) msg.textContent = '';
  const url = letterUrl(letter.id, prefix);
  const share = root.querySelector('[data-ud-share]');
  if (share) {
    share.dataset.url = url;
    share.dataset.id = letter.id;
    share.dataset.text = letter.text;
  }
  const x = root.querySelector('[data-ud-x]');
  if (x) x.setAttribute('href', tweetHref(url, letter.text));
  const sheet = root.querySelector('[data-ud-sheet]');
  if (sheet) sheet.setAttribute('data-letter-id', letter.id);
}

const STATES = ['is-sealed', 'is-opening', 'is-open', 'is-resealing'];
function setStage(stage, name) {
  stage.classList.remove(...STATES);
  stage.classList.add(name);
  const pack = stage.querySelector('[data-ud-open]');
  const sheet = stage.querySelector('[data-ud-sheet]');
  const sealed = name === 'is-sealed';
  // The envelope is only a control while it is sealed; the letter only while it is open.
  if (pack) {
    if (sealed) pack.removeAttribute('inert'); else pack.setAttribute('inert', '');
    pack.setAttribute('aria-hidden', sealed ? 'false' : 'true');
  }
  if (sheet) {
    if (name === 'is-open') sheet.removeAttribute('inert'); else sheet.setAttribute('inert', '');
  }
}

function showNative(root) {
  const btn = root.querySelector('[data-ud-native]');
  if (btn && typeof navigator.share === 'function') btn.hidden = false;
}

async function openEnvelope(stage, letter, prefix) {
  fillSheet(stage, letter, prefix);
  const sheet = stage.querySelector('[data-ud-sheet]');
  if (sheet) {
    sheet.hidden = false;
    sheet.removeAttribute('hidden');
  }
  stage.classList.remove('is-arriving');
  setStage(stage, 'is-opening');
  await wait(1000);          // seal breaks, flap lifts, letter rises
  setStage(stage, 'is-open');
  if (sheet) {
    try { sheet.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    // use layout geometry (ignores the entrance transform) so the page never lands off-target
    const top = window.scrollY + stage.getBoundingClientRect().top + sheet.offsetTop;
    const h = sheet.offsetHeight, vh = window.innerHeight;
    const topNow = top - window.scrollY;
    if (topNow < 8 || topNow + h > vh - 8) {
      const target = Math.max(0, top - Math.max(8, (vh - h) / 2));
      try { window.scrollTo({ top: target, behavior: reduceMotion() ? 'auto' : 'smooth' }); } catch (e) { /* ignore */ }
    }
  }
}

async function reseal(stage) {
  setStage(stage, 'is-resealing');   // letter folds away, flap closes, seal returns
  await wait(950);
  const sheet = stage.querySelector('[data-ud-sheet]');
  if (sheet) sheet.hidden = true;
  setStage(stage, 'is-sealed');
}

function init() {
  const stage = document.querySelector('[data-ud-stage]');
  if (!stage) return;
  const prefix = stage.dataset.prefix || '';
  const mode = stage.dataset.mode || 'draw';
  const pack = stage.querySelector('[data-ud-open]');
  let busy = false;
  syncBag();
  showNative(stage);
  injectInkFilter();
  flame([stage], { seed: 7 });
  initDust(stage);

  if (mode === 'fixed') {
    const id = stage.dataset.letterId;
    const letter = byId(id);
    if (letter) fillSheet(stage, letter, prefix);
    // v13: a fixed letter also arrives sealed; the visitor has to break the wax to read it
    const sheet = stage.querySelector('[data-ud-sheet]');
    if (sheet) sheet.hidden = true;
    setStage(stage, 'is-sealed');
  } else {
    setStage(stage, 'is-sealed');
    // the arrival animation is only for the first moment; never replay it
    setTimeout(() => stage.classList.remove('is-arriving'), 3000);
  }

  let fixedPending = mode === 'fixed';
  async function openNext() {
    if (fixedPending) {
      fixedPending = false;
      const fixed = byId(stage.dataset.letterId);
      if (fixed) { await openEnvelope(stage, fixed, prefix); return; }
    }
    const id = drawNext();
    const letter = byId(id);
    if (letter) await openEnvelope(stage, letter, prefix);
  }

  async function closeLetter({ focus = true } = {}) {
    if (busy || !stage.classList.contains('is-open')) return;
    busy = true;
    try {
      await reseal(stage);
      if (focus && pack) { try { pack.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    } finally { busy = false; }
  }

  if (pack) {
    pack.addEventListener('click', async () => {
      if (busy || !stage.classList.contains('is-sealed')) return;
      busy = true;
      try { await openNext(); } finally { busy = false; }
    });
  }

  stage.querySelectorAll('[data-ud-close]').forEach((el) => {
    el.addEventListener('click', (e) => { e.preventDefault(); closeLetter(); });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !stage.classList.contains('is-open')) return;
    if (document.querySelector('.site-search:not([hidden]), .lightbox.is-open')) return;
    e.preventDefault();
    closeLetter();
  });

  const another = stage.querySelector('[data-ud-another]');
  if (another) {
    another.addEventListener('click', async () => {
      if (busy || !stage.classList.contains('is-open')) return;
      busy = true;
      try {
        await reseal(stage);
        await wait(250);
        await openNext();
        if (mode === 'fixed') {
          const cur = stage.querySelector('[data-ud-sheet]').getAttribute('data-letter-id');
          if (cur) {
            try { history.replaceState(null, '', prefix + 'letters/' + cur + '.html'); } catch (e) { /* ignore */ }
          }
        }
      } finally { busy = false; }
    });
  }

  const copyBtn = stage.querySelector('[data-ud-copy]');
  const msg = stage.querySelector('[data-ud-msg]');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const share = stage.querySelector('[data-ud-share]');
      const url = (share && share.dataset.url) || window.location.href;
      let ok = false;
      try {
        await navigator.clipboard.writeText(url);
        ok = true;
      } catch (e) {
        try {
          const ta = document.createElement('textarea');
          ta.value = url;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (e2) { ok = false; }
      }
      if (msg) msg.textContent = ok ? 'Link copied.' : 'Copy the link from the address bar.';
    });
  }

  const native = stage.querySelector('[data-ud-native]');
  if (native) {
    native.addEventListener('click', async () => {
      const share = stage.querySelector('[data-ud-share]');
      if (!share || typeof navigator.share !== 'function') return;
      try {
        await navigator.share({
          title: 'Under the Door — Porcelain Ballerina',
          text: 'A letter from Ballerina, slipped under the door.',
          url: share.dataset.url
        });
      } catch (e) { /* user cancelled */ }
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
