// draft-02 · "the wrong side" — presence layer. Occult only: no cyber, no hacker, no terminal, no electric light.
// Nothing is sent anywhere. The only stored value is a visit counter (localStorage 'pb-d2-visits') for rare small changes.
// Her "closeness" lives in memory only and resets on reload (and on the front page when the visitor returns to the top).
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LITE = matchMedia('(max-width: 900px), (hover: none) and (pointer: coarse)').matches;
const root = document.documentElement;
const page = document.body.dataset.page || (location.pathname.endsWith('/') || /index\.html$/.test(location.pathname) ? 'home' : '');
const isHome = page === 'home' || !!document.querySelector('.hero .hero-copy h1.title-fraktur');
const base = (document.querySelector('script[src*="d02.js"]').getAttribute('src').split('js/d02.js')[0]) || '';
const baseAbs = new URL(base || './', location.href).href;
const el = (t, c, p = document.body) => { const e = document.createElement(t); if (c) e.className = c; p.appendChild(e); return e; };
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---- frame: rings you stand inside, vignette, dust ---- */
if (!LITE) {
  el('div', 'd2-inside', document.body).setAttribute('aria-hidden', 'true');
  el('div', 'd2-inside blood', document.body).setAttribute('aria-hidden', 'true');
}
el('div', 'd2-vig').setAttribute('aria-hidden', 'true');
const idleLine = el('div', 'd2-idle-line'); idleLine.setAttribute('aria-hidden', 'true');

/* ---- visitor's hand: the candle; shadows fall TOWARD it ---- */
const ptr = window.__pbPtr = { x: innerWidth / 2, y: innerHeight * .7, t: performance.now() };
let lastAct = performance.now(), hoverSince = 0;
addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = lastAct = performance.now(); }, { passive: true });
addEventListener('pointerover', (e) => { hoverSince = e.target.closest('a,button,.grave,.door,.d2-obj') ? performance.now() : 0; }, { passive: true });
// Page-wide flame / idle / shadow values are written only onto the few elements that read them, never onto <html>:
// rewriting a variable on <html> every frame re-styles and re-paints the whole page, and on phones that eats memory until the tab dies.
const PB_VT = { '--scrollr': '.d2-inside,.d2-inhero', '--idle': '.d2-vig,.d2-fs', '--d-fl': '.fx-candles,.d2-obj img', '--candle': '.seal,.candles', '--shx': '.title-fraktur,.section-title,.page-title,h1,h2', '--shy': '.title-fraktur,.section-title,.page-title,h1,h2' };
const pbVEls = {}, pbVAt = {}, pbVLast = {};
const pbV = (n, v) => { const now = performance.now(); if (!pbVEls[n] || now - pbVAt[n] > 2000) { pbVEls[n] = document.querySelectorAll(PB_VT[n]); pbVAt[n] = now; pbVLast[n] = null; }
  if (pbVLast[n] === v) return; pbVLast[n] = v; for (const e of pbVEls[n]) e.style.setProperty(n, v); };
let flNow = .8;
const setShadow = () => {
  const dx = (ptr.x - innerWidth / 2) / (innerWidth / 2), dy = (ptr.y - innerHeight / 2) / (innerHeight / 2);
  pbV('--shx', (dx * 7).toFixed(1) + 'px'); pbV('--shy', (dy * 7).toFixed(1) + 'px');
};

/* ---- scroll: rings turn with you; speed tells her to slip away ---- */
let sy = scrollY, vel = 0, lastSy = scrollY, lastT = performance.now();
if (!LITE) addEventListener('scroll', () => {
  const t = performance.now(), d = scrollY - lastSy; vel = Math.abs(d) / Math.max(16, t - lastT) * 1000; lastSy = scrollY; lastT = t; lastAct = t;
  pbV('--scrollr', (scrollY / 40).toFixed(2));
}, { passive: true });

/* ---- rare small change on a later visit (counter only) ---- */
let visits = 0; try { visits = (+localStorage.getItem('pb-d2-visits') || 0) + 1; localStorage.setItem('pb-d2-visits', String(visits)); } catch (_) {}
if (visits > 1 && visits % 3 === 0) {
  const g = document.querySelectorAll('.grave'); if (g.length) { const s = g[visits % g.length]; s.style.setProperty('--tilt', (parseFloat(s.style.getPropertyValue('--tilt')) || 0) + 3.5 + 'deg'); }
}

/* ---- dust that drifts away from the hand ---- */
if (!RM && !LITE) {
  const cv = el('canvas', 'd2-dust'); cv.setAttribute('aria-hidden', 'true'); const cx = cv.getContext('2d');
  let W, H; const fit = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; fit(); addEventListener('resize', fit);
  const motes = Array.from({ length: innerWidth < 700 ? 22 : 44 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(.5, 1.6), vx: rnd(-.00004, .00004), vy: rnd(-.00006, .00002), a: rnd(.12, .4) }));
  const tick = () => {
    if (!document.hidden) {
      cx.clearRect(0, 0, W, H);
      for (const m of motes) {
        const dx = m.x * W - ptr.x, dy = m.y * H - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 22000) { const f = (1 - d2 / 22000) * .0009; m.vx += dx / 140 * f; m.vy += dy / 140 * f; }
        m.vx *= .985; m.vy *= .985; m.x += m.vx + .00002; m.y += m.vy - .00003;
        if (m.x < -.02) m.x = 1.02; if (m.x > 1.02) m.x = -.02; if (m.y < -.02) m.y = 1.02; if (m.y > 1.02) m.y = -.02;
        cx.fillStyle = `rgba(214,205,190,${m.a * (flNow || .8)})`;
        cx.beginPath(); cx.arc(m.x * W, m.y * H, m.r, 0, 6.283); cx.fill();
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---- one breathing flame for the whole house; idle closes the dark ---- */
const IDLE_LINES = ['Still here.', 'You should have left by now.', 'Something on this side has noticed you.'];
let idleShown = false;
root.style.setProperty('--d-fl', '.8'); root.style.setProperty('--idle', '0'); root.style.setProperty('--shx', '0px'); root.style.setProperty('--shy', '0px');   // set once: fallback for anything not listed in PB_VT
const loop = () => {
  const t = performance.now() / 1000;
  if (!RM && !LITE) {
    const fl = .8 + Math.sin(t * 1.7) * .05 + Math.sin(t * 4.3 + 1) * .03 + Math.sin(t * 9.1) * .015 - (Math.sin(t * .23) > .93 ? .18 : 0);
    flNow = fl; pbV('--d-fl', fl.toFixed(3));
    const idle = Math.min(1, Math.max(0, (performance.now() - lastAct - 6000) / 20000));
    pbV('--idle', idle.toFixed(3));
    if (idle > .95 && !idleShown) { idleShown = true; idleLine.textContent = pick(IDLE_LINES); idleLine.classList.add('on'); }
    if (idle < .2 && idleShown) { idleShown = false; idleLine.classList.remove('on'); }
    setShadow();
  }
  requestAnimationFrame(loop);
};
if (!RM && !LITE) requestAnimationFrame(loop);

/* ================= her: the patient one =================
   tease rhythm: hint → hide → a little clearer → gone, at unlearnable random intervals, each time somewhere else.
   hunt: the longer the visitor stays (in memory only), the nearer, larger and less faint she comes — never clear. */
const watch = el('div', 'd2-watch'); watch.setAttribute('aria-hidden', 'true');
const face = el('div', 'd2-face'); face.setAttribute('aria-hidden', 'true');
const FACES = [base + 'images/d02/face-gaze.webp', base + 'images/d02/face-danger.webp'];
// stations: edit freely. kind side|mid; x from CSS vars; y = fraction of viewport where her feet stand
const STATIONS = (window.PB_WATCH_STATIONS) || [
  { id: 'side-r', kind: 'side', y: .78 }, { id: 'side-l', kind: 'side left', y: .74 },
  { id: 'mid', kind: 'mid', y: .8 }, { id: 'mid-low', kind: 'mid', y: .86 }, { id: 'smoke', kind: 'face', y: .5 },
];
let t0 = performance.now();                          // time-on-page start (resets at the top of the front page)
const near = () => Math.min(1, (performance.now() - t0) / 240000);
const homeDeepEnough = () => !isHome || scrollY > innerHeight * .9;
// per-visit memory (sessionStorage, cleared when the tab closes): only 'home gone' and retired appearance ids. Nothing about the person.
const SS = { get(k, d) { try { return JSON.parse(sessionStorage.getItem('pb-d2-' + k)) ?? d; } catch (_) { return d; } },
             set(k, v) { try { sessionStorage.setItem('pb-d2-' + k, JSON.stringify(v)); } catch (_) {} } };
const pageKey = isHome ? 'home' : (location.pathname.replace(/\/index\.html$/, '/').split('/').filter(Boolean).slice(-2).join('/') || 'home');
const homeGone = () => isHome && SS.get('homegone', false);
let shownHere = false;
addEventListener('pagehide', () => { if (isHome && shownHere) SS.set('homegone', true); });
let cur = null, lastId = '', op = 0, target = 0, fadeMs = 3000, followY = 0, abort = false;

function place(st) {
  const n = near();
  if (st.kind === 'face') {
    face.style.setProperty('--img', `url(${new URL(pick(FACES), document.baseURI).href})`);   // absolute: a var() url resolves against the stylesheet (css/), not the page
    face.style.left = (Math.random() < .5 ? rnd(-8, 4) : rnd(70, 84)) + 'vw'; face.style.top = rnd(18, 48) + 'vh';
    face.style.setProperty('--fw', `min(${24 + n * 8}vw, ${250 + n * 90}px)`); face.style.setProperty('--fb', (1.4 - n * .7).toFixed(2) + 'px');
    return face;
  }
  watch.className = 'd2-watch ' + st.kind;
  const h = (innerWidth < 700 ? 19 : 25) * (1 + n * .6);       // vh: small = distant, creeps larger with time
  watch.style.setProperty('--wh', `min(${h.toFixed(1)}vh, ${Math.round(250 + n * 170)}px)`);
  watch.style.setProperty('--wb', (1.3 - n * .7).toFixed(2) + 'px');
  watch.dataset.y = st.y; followY = 0;
  return watch;
}
function setOp(node, v, ms) {
  node.style.transition = `opacity ${ms}ms ease-in-out`; node.style.opacity = v.toFixed(3);
}
const peak = () => .15 + near() * .17;               // hard cap ≈ .32: always half-dissolved
async function appearance() {
  if (!homeDeepEnough() || homeGone()) return;
  const used = SS.get('used', []);
  const choices = STATIONS.filter((s) => s.id !== lastId && !used.includes(pageKey + ':' + s.id) && (s.kind !== 'face' || Math.random() < .35));
  if (!choices.length) return;                                            // every appearance on this page already used this visit
  const st = pick(choices); lastId = st.id; cur = st;
  used.push(pageKey + ':' + st.id); SS.set('used', used);                 // retired for the rest of the visit
  const node = place(st); abort = false; shownHere = true;
  const lingerBonus = () => ((performance.now() - lastAct > 4000) || (hoverSince && performance.now() - hoverSince > 2500)) ? rnd(2500, 5000) : 0;
  const steps = [
    () => [peak() * rnd(.35, .5), rnd(2800, 4200), rnd(900, 2600)],     // a faint hint
    () => [0, rnd(900, 1600), rnd(1800, 6000)],                          // hides
    () => [peak() * rnd(.8, 1), rnd(3500, 5200), rnd(1800, 4200) + lingerBonus()], // a little clearer
    () => [0, rnd(4000, 6500), 0],                                       // gone
  ];
  if (Math.random() < .3) steps.splice(2, 0, steps[0], steps[1]);        // sometimes she teases twice
  for (const s of steps) {
    const [v, f, hold] = s(); setOp(node, v, f); await sleep(f + hold);
    if (abort) { setOp(node, 0, 700); await sleep(800); break; }
  }
  if (!abort && st.kind !== 'face' && Math.random() < .45) leaveNote(node);
  cur = null;
  if (isHome) SS.set('homegone', true);                                   // she has left home: gone from home for this visit
}
/* ---- what she leaves behind: a torn scrap, sometimes; each line once per visit ---- */
// Ballerina-signed lines (exact wording).
const NOTES = ["I picked you flowers. They were growing on someone.", "Made your bed. Something's already tucked in.",
  "Back in a minute. Keep your pulse warm for me.", "Sweet dreams. Mine, not yours.", "I kept your chair warm. The last one never got up.",
  "Hummed you a lullaby. The walls learned it.", "Tied a ribbon on your door. Don't ask whose."];
const KISS = [2, 3, 6];   // Ballerina's spec: the lip print goes on these three notes only
let thebanSVG = null; import(new URL('./d02-theban.js', import.meta.url).href).then((m) => { thebanSVG = m.thebanSVG; }).catch(() => {});
const notes = [];
function leaveNote(node, forceIdx) {
  const usedN = SS.get('notes', []);
  const free = NOTES.map((_, i) => i).filter((i) => !usedN.includes(i));
  const i = forceIdx ?? (free.length ? pick(free) : -1); if (i < 0) return null;
  usedN.push(i); SS.set('notes', usedN);
  const r = node.getBoundingClientRect(), n = el('div', 'd2-note'); n.setAttribute('aria-hidden', 'true');
  n.innerHTML = `<span class="d2-nl">${NOTES[i].replace(/'/g, '&rsquo;')}</span>`; n.classList.add('v2'); n.style.setProperty('--nimg', `url(${baseAbs}images/d02/note-v3-${i}.webp)`); if (KISS.includes(i)) n.classList.add('kissed');
  const w = Math.min(240, innerWidth * .46), hh = w * 300 / 520;
  // find a dark gap or margin near where she stood: no text, button or image under any sample point
  const busy = (x, y) => document.elementsFromPoint(x, y).some((e) => e.closest && e.closest('main, #swap') && !e.matches('main, #swap, section, .wrap, .home-pair, .door-grid, .relics, .d2-hooks-row, li, ul, ol') &&
      (e.matches('img, a, button, h1, h2, h3, p, li > a, .door, .rl-doc, .grave, figure, picture') || [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())));
  const clear = (x, y) => { for (const fx of [.05, .5, .95]) for (const fy of [.08, .5, .92]) if (busy(x + w * fx, y + hh * fy)) return false; return x > 4 && x + w < innerWidth - 4 && y > 70 && y + hh < innerHeight - 70; };
  const cx0 = r.left + r.width / 2 - w / 2, cy0 = r.bottom - hh;
  const cands = [[cx0, cy0]];
  for (const dy of [0, -60, 60, -120, 120, -200, 200, -300, 300]) for (const dx of [0, -w * .8, w * .8, -w * 1.6, w * 1.6]) cands.push([cx0 + dx, cy0 + dy]);
  if (innerWidth >= 1200) { const m = Math.max(8, (innerWidth - 1180) / 2 - w - 10); for (const dy of [0, -150, 150, -300]) { cands.push([m, cy0 + dy]); cands.push([innerWidth - m - w, cy0 + dy]); } }
  const spot = cands.find(([x, y]) => clear(x, y));
  if (!spot) { usedN.pop(); SS.set('notes', usedN); n.remove(); return null; }       // no clear gap: she leaves nothing this time
  n.style.left = spot[0] + 'px'; n.style.top = (scrollY + spot[1]) + 'px'; n.style.setProperty('--nr', rnd(-7, 5).toFixed(1) + 'deg');
  notes.push(n); setTimeout(() => n.classList.add('on'), RM ? 0 : rnd(2500, 5000));
  return n;
}
async function rhythm() {
  await sleep(rnd(7000, 18000));
  for (;;) {
    if (homeGone()) return;
    await appearance();
    const gap = Math.min(80000, 9000 - Math.log(1 - Math.random()) * 20000); // exponential: no loop to learn
    await sleep(gap);
  }
}
// following: she drifts with the scroll (lagging) and stays in view
const follow = () => {
  if (cur && cur.kind !== 'face') {
    followY += ((scrollY - sy) * -.18 - followY) * .04;
    const y = innerHeight * (+watch.dataset.y || .75) - watch.offsetHeight + followY;
    watch.style.setProperty('--wy', y.toFixed(1) + 'px');
  }
  sy += (scrollY - sy) * .05;
  if (vel > 2600 && cur) { abort = true; setOp(cur.kind === 'face' ? face : watch, 0, 600); }   // fast scroll: she slips away
  if (isHome && scrollY < innerHeight * .8) {                                                // never near the top of the front page
    if (cur || +watch.style.opacity > 0 || +face.style.opacity > 0) { abort = true; setOp(watch, 0, 500); setOp(face, 0, 500); }
    notes.splice(0).forEach((n) => { n.classList.remove('on'); setTimeout(() => n.remove(), 3000); });
    t0 = performance.now();
  }
  vel *= .9;
  requestAnimationFrame(follow);
};

if (RM || LITE) {   // still house: one very faint figure in one place (deeper down on the front page), no movement
  const st = STATIONS.find((s) => s.id === 'mid'); place(st); cur = st;
  watch.style.setProperty('--wy', (innerHeight * st.y - watch.offsetHeight) + 'px');
  const show = () => setOp(watch, homeDeepEnough() && !homeGone() ? .06 : 0, 0); if (isHome) addEventListener('pagehide', () => SS.set('homegone', true)); show(); addEventListener('scroll', show, { passive: true });
} else { requestAnimationFrame(follow); rhythm(); }

/* ---- Theban band under the header + footer seal (frame shared by every page) ---- */
// Theban page name under the page title (neutral English; see theban-lines.json)
const TH_KEY = { home: 'home', albums: 'albums', hooks: 'hooks', gallery: 'archive', archive: 'archive', images: 'images', tarot: 'tarot', numbers: 'numbers', letter: 'letter', about: 'about', book: 'book', journal: 'journal', mirror: 'mirror', press: 'press', upcoming: 'upcoming', wards: 'wards', '404': '404' };
{ const f = (location.pathname.split('/').pop() || 'index.html').replace('.html', ''); const key = /\/songs\//.test(location.pathname) ? 'song' : /\/albums\//.test(location.pathname) ? 'album' : TH_KEY[f];
  const h = document.querySelector('#swap h1:not(.sr-only), main h1:not(.sr-only)'); if (key && key !== 'home' && h && !document.querySelector('.d2-thb-line')) { const i = document.createElement('img'); i.className = 'd2-thb-line'; i.alt = ''; i.setAttribute('aria-hidden', 'true'); i.src = base + 'images/d02/thb-' + key + '.svg'; h.after(i); } }
const foot = document.querySelector('.site-footer .wrap, .site-footer');
if (foot && !document.querySelector('.d2-foot')) {
  const f = document.createElement('div'); f.className = 'd2-foot'; f.setAttribute('aria-hidden', 'true');
  f.innerHTML = `<span class="d2-shen"></span><img src="${base}images/d02/thb-band.svg" alt=""><span class="d2-latin">Verba signata manent</span>`;
  foot.prepend(f);
}

/* ---- under the door: a passing shadow of feet cuts the light now and then ---- */
const glow = document.querySelector('.ud-glow');
if (glow && !RM && !LITE) {
  // the glow is a screen-blended layer, so the shadow lives beside it in the scene, cut across the gap and the fan of light
  const f = document.createElement('i'); f.className = 'd2-feet'; f.setAttribute('aria-hidden', 'true'); glow.after(f);
  const fit = () => { const P = glow.parentElement.getBoundingClientRect(), L = (glow.querySelector('.ud-glow-line') || glow).getBoundingClientRect(), Fn = (glow.querySelector('.ud-glow-fan') || glow).getBoundingClientRect();
    f.style.top = (L.top - P.top - 3) + 'px'; f.style.height = Math.max(24, Math.min(Fn.bottom, P.bottom) - L.top) * .5 + 'px'; f.style.left = (L.left - P.left) + 'px'; f.style.setProperty('--lw', L.width + 'px'); };
  fit(); addEventListener('resize', fit);
  (async () => {
    await sleep(rnd(9000, 20000));
    for (;;) {
      const W = (glow.querySelector('.ud-glow-line') || glow).getBoundingClientRect().width, stop = (Math.random() < .5 ? rnd(.04, .2) : rnd(.74, .88)) * W, dir = Math.random() < .5 ? 1 : -1, from = dir > 0 ? -W * .12 : W * 1.02, to = dir > 0 ? W * 1.02 : -W * .12;
      const a1 = f.animate([{ opacity: 0, translate: `${from}px 0` }, { opacity: 1, translate: `${stop}px 0` }], { duration: rnd(2200, 3400), easing: 'ease-out', fill: 'forwards' }); await a1.finished;
      await sleep(rnd(1500, 4200) + (performance.now() - lastAct > 4000 ? 2500 : 0));      // it stops when you stop
      const a2 = f.animate([{ opacity: 1, translate: `${stop}px 0` }, { opacity: 0, translate: `${to}px 0` }], { duration: rnd(2400, 3600), easing: 'ease-in', fill: 'forwards' }); await a2.finished;
      await sleep(Math.min(70000, 12000 - Math.log(1 - Math.random()) * 18000));
    }
  })();
}

/* ---- marginalia: a hand that was here before you (DRAFT microcopy, listed in CHANGES.md) ---- */
const MARGIN = { albums: 'Every one of these was buried on purpose.', hooks: 'Do not open them all.', gallery: 'Someone kept this for a reason.',
  letter: 'This was not addressed to you.', images: 'They are looking back.', tarot: 'The cards were dealt before you came.', numbers: 'Stop counting.',
  about: 'There is no one to ask.', book: 'Not this book.', journal: 'Not your days.', mirror: 'Do not turn around.', press: 'Nobody here will answer.',
  upcoming: 'They are already on their way.', wards: 'These are not for you.', '404': 'You went too far.' };
{ const f = (location.pathname.split('/').pop() || 'index.html').replace('.html', ''); const key = /\/(songs|albums)\//.test(location.pathname) ? '' : f;
  const line = MARGIN[key] || (/\/albums\//.test(location.pathname) ? 'Read it, then leave it here.' : /\/songs\//.test(location.pathname) ? 'It was quiet before you came.' : '');
  const h1 = document.querySelector('#swap h1:not(.sr-only), main h1:not(.sr-only)'); const host = h1 && h1.parentElement;
  if (line && host && !isHome) { const m = document.createElement('span'); m.className = 'd2-margin aside r'; m.setAttribute('aria-hidden', 'true'); m.textContent = line; if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; (document.querySelector('.d2-thb-line') || h1).after(m); const fitM = () => { m.style.right = ''; if (innerWidth < 1200) return; const r = m.getBoundingClientRect(), over = r.right - (innerWidth - 80); if (over > 0) m.style.right = (parseFloat(getComputedStyle(m).right) + over) + 'px'; }; fitM(); addEventListener('resize', fitM, { passive: true }); document.fonts && document.fonts.ready.then(fitM); } }

/* ---- front page v4: sigils hidden at the bottom, disguised (A cracks, B vines+stitching, C wax+scratches) — v10: footer C on every page ---- */
if (document.querySelector('.site-footer')) {
  const ft = document.querySelector('.site-footer'), ns = document.querySelector('.next-step');
  if (ft) {
    const v = 'C';   // chosen footer sigil: wax drips / scratches
    const box = document.createElement('div'); box.className = 'd2-fs'; box.setAttribute('aria-hidden', 'true'); ft.prepend(box);
    const fit = () => { box.style.setProperty('--ns-h', (ns ? ns.offsetHeight : 0) + 'px'); };
    const load = () => { const k = innerWidth < 700 ? 'n' : 'w'; if (box.dataset.k === k) return; box.dataset.k = k;
      fetch(base + `images/d02/fs-${v}-${k}.svg`).then((r) => r.text()).then((t) => { box.innerHTML = t; }).catch(() => {}); };
    fit(); load(); addEventListener('resize', () => { fit(); load(); });
    if (!RM) {
      new IntersectionObserver((es) => es.forEach((e) => box.classList.toggle('near', e.intersectionRatio > .25)), { threshold: [0, .25, .5] }).observe(ft);
      addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); box.style.setProperty('--fx', (e.clientX - r.left) + 'px'); box.style.setProperty('--fy', (e.clientY - r.top) + 'px'); }, { passive: true });
    }
  }
}

/* ---- front page v4 rethink: blood presence (home only; static, decorative, aria-hidden) ---- */
if (isHome) {
  const mk = (cls, host, where = 'append') => { if (!host) return; const i = document.createElement('i'); i.className = 'd4 ' + cls; i.setAttribute('aria-hidden', 'true'); host[where](i); return i; };
  const h1 = document.querySelector('.hero h1'); if (h1) mk('d4-tdrip', h1);
  mk('d4-thumb', document.querySelector('.hero'));
  document.querySelectorAll('#main .section-title, #main .up-h, #main .next-title').forEach((h) => { mk('d4-hdrip', h); mk('d4-behind', h); });
  document.querySelectorAll('#main > section:not(.hero), #main > .home-pair').forEach((s) => mk('d4-seam', s, 'prepend'));
  document.querySelectorAll('.door').forEach((d, k) => { mk('d4-smear', d); mk('d4-nail l', d); mk('d4-nail r', d); if (k !== 1) mk('d4-thumb' + (k ? ' b' : ''), d); });
  document.querySelectorAll('.seal-door, .seal-next, .doors .seal-divider, .graveyard .seal-divider').forEach((s) => { if (getComputedStyle(s).position === 'static') s.style.position = 'relative'; mk('d4-sdrip', s); });
  const hw = document.querySelector('.d2-hooks .wrap'); if (hw) mk('d4-pool', hw, 'prepend');
  document.querySelectorAll('.rl-doc').forEach((d, k) => { mk('d4-edge', d); if (k % 2 === 0) mk('d4-thumb b', d); });
  mk('d4-saturn', document.querySelector('.graveyard'), 'prepend');
  document.querySelectorAll('.d2-obj').forEach((o, k) => { if (k !== 1) mk('d4-thumb' + (k ? ' b' : ''), o); });
  mk('d4-thumb b', document.querySelector('.next-step'));
  mk('d4-thumb', document.querySelector('.site-footer'));
}
/* altar surface: pieces placed under each section (candle pools, chalk + salt circles, wax, ash, cracks) */
if (isHome) {
  const alt = document.createElement('div'); alt.className = 'd4-altar'; alt.setAttribute('aria-hidden', 'true'); document.body.prepend(alt);
  const put = (c, x, y, w, h, extra = '') => { const i = document.createElement('i'); i.className = c; i.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}`; alt.append(i); };
  const lay = () => {
    alt.innerHTML = ''; alt.style.height = '0px'; const ft0 = document.querySelector('.site-footer'); const W = document.documentElement.clientWidth, H = Math.min(document.documentElement.scrollHeight, ft0 ? Math.round(ft0.getBoundingClientRect().bottom + scrollY) : document.documentElement.scrollHeight); alt.style.height = H + 'px';
    const top = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : 0; };
    const n = W < 700, u = n ? .55 : 1;
    [['.doors', .18], ['.d2-hooks', .5], ['.home-pair', .82], ['.graveyard', .3], ['.next-step', .5]].forEach(([s, fx], k) => {
      const y = top(s), cx = W * fx, R = 760 * u;
      put('lt', cx - R, y - R * .3, R * 2, R * 2);
      put('chalk', W * (k % 2 ? .78 : .1) - 260 * u, y + 120, 520 * u, 520 * u, `transform:rotate(${k * 37}deg)`);
      put('salt', W * (k % 2 ? .12 : .82) - 230 * u, y + 260 * u, 460 * u, 460 * u);
      put('wax', W * (k % 2 ? .62 : .2), y + 40, 260 * u, 120 * u, `transform:rotate(${k * 11 - 8}deg)`);
      put('ash', W * (k % 2 ? .3 : .6), y + 380 * u, 420 * u, 160 * u);
      put('bl', W * (k % 2 ? .05 : .55), y + 520 * u, 520 * u, 90 * u, `transform:rotate(${k * 7 - 10}deg)`);
      put('crack', W * (k % 2 ? .4 : .7), y + 200, 300 * u, 600 * u, `transform:rotate(${k * 23}deg)`);
    });
    // background watcher (locked gaze face), deeper sections only — never in the home hero by default
    const gw = n ? 300 : 560;
    [['.d2-hooks', n ? .5 : .16, .25], ['.graveyard', n ? .5 : .84, .55]].forEach(([s, fx, fy]) => {
      const e = document.querySelector(s); if (!e) return; const y = top(s) + e.offsetHeight * fy;
      put('gz', W * fx - gw / 2, y - gw / 2, gw, gw); });
    if (window.__pbShotPlace) {   // screenshot tools only: hold her and one left-behind note still, in the gaps (for full-page shots)
      const gapY = (a, b) => { const A = document.querySelector(a), B = document.querySelector(b); if (!A || !B) return 0; const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect(); return [ra.bottom + scrollY, rb.top + scrollY]; };
      const [g0, g1] = gapY('.d2-hooks-row', '.home-pair .up-h'); const fh = n ? Math.min(170, (g1 - g0) * .9) : 260;
      const f = document.createElement('img'); f.src = base + 'images/d02/distant.webp'; f.className = 'v5-fig';
      const fx0 = n ? W * .74 : W * .8, fy0 = (g0 + g1) / 2 - fh / 2; put('v5-fog', fx0 - fh * .5, fy0 - fh * .25, fh * 1.6, fh * 1.5);
      f.style.cssText = `left:${fx0}px;top:${fy0}px;height:${fh}px`; alt.append(f); f.id = 'v5-fig';
      const nw = n ? 170 : 240; const h0 = g0, h1 = g1;
      const nt = document.createElement('div'); nt.className = 'd2-note on kissed v2 v5-staticnote'; nt.style.cssText = `left:${n ? 104 : W * .1 + 30}px;top:${(h0 + h1) / 2 - nw * .32}px;width:${nw}px;--nr:-5deg`; nt.style.setProperty('--nimg', `url(${baseAbs}images/d02/note-v3-3.webp)`);   // v7: cssText wiped --nimg, so the note had no parchment
      nt.innerHTML = '<span class="d2-nl">Sweet dreams. Mine, not yours.</span>'; alt.append(nt);
    }
  };
  lay(); addEventListener('load', lay); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(lay, 200); });
}

/* ---- v6 critical pass: the altar room between sections — candle clusters, candle-light pools, chalk circles on the floor, blood on the floorboards (home only) ---- */
if (isHome) {
  const room = document.createElement('div'); room.className = 'v6-room'; room.setAttribute('aria-hidden', 'true'); document.body.prepend(room);
  const put6 = (c, x, y, w, h, extra = '') => { const i = document.createElement('i'); i.className = c; i.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;${extra}`; room.append(i); };
  const bottomOf = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().bottom + scrollY : 0; };
  const topOf = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : 0; };
  // candle cluster: glow behind, cut-out candles, soft floor shadow; h = cluster height, flip mirrors it
  const candles = (cx, base, h, flip = false, glow = 1) => {
    const w = h * .75;
    put6('v6-glow', cx - h * 1.25, base - h * 1.75, h * 2.5, h * 2.3, `opacity:${glow}`);
    put6('v6-cd', cx - w / 2, base - h, w, h, flip ? 'transform:scaleX(-1)' : '');
    put6('v6-floor', cx - w * .95, base - h * .06, w * 1.9, h * .2);
  };
  const lay6 = () => {
    room.innerHTML = ''; room.style.height = '0px'; const ft6 = document.querySelector('.site-footer'); const W = document.documentElement.clientWidth, H = Math.min(document.documentElement.scrollHeight, ft6 ? Math.round(ft6.getBoundingClientRect().bottom + scrollY) : document.documentElement.scrollHeight); room.style.height = H + 'px';
    const n = W < 700;
    const gaps = [
      [bottomOf('.hero'), topOf('.doors .divider')],
      [bottomOf('.d2-hooks-row'), topOf('.home-pair .up-h')],
      [bottomOf('.release.upcoming'), topOf('.graveyard .d2-gate')],
      [bottomOf('.next-step .wrap'), topOf('.site-footer .wrap')],
    ];
    gaps.forEach(([a, b], k) => {
      if (!(b > a)) return; const g = b - a, mid = (a + b) / 2;
      const ch = Math.min(n ? 230 : 400, g * (n ? 1.05 : 1.15));
      const side = n ? W * .1 : W * .075;
      candles(side, b - g * .08, ch, false, k % 2 ? .8 : 1);
      candles(W - side * (n ? .9 : 1.15), b - g * .02, ch * (n ? .78 : .86), true, k % 2 ? 1 : .8);
      // chalk circle drawn on the floor, seen in perspective
      const cw = Math.min(n ? W * .95 : 760, g * 3.4);
      put6('v6-chalkf', W * (k % 2 ? .56 : .44) - cw / 2, mid - cw * .19, cw, cw * .38, `transform:rotate(${k * 23 - 10}deg)`);
    });
  };
  lay6(); addEventListener('load', lay6); let rt6; addEventListener('resize', () => { clearTimeout(rt6); rt6 = setTimeout(lay6, 200); });
}

/* ---- v6 critical pass: door I ouroboros — the engraved ring was nearly invisible; swap in the bone-chalk version (home only) ---- */
if (isHome) document.querySelectorAll('.door-sym-ouro picture').forEach((pic) => { pic.querySelectorAll('source').forEach((x) => x.remove()); const im = pic.querySelector('img'); if (im) { im.removeAttribute('srcset'); im.src = base + 'images/legend/ouro-bone-lit.jpg'; } });

/* ---- front page v5: scary grimoire text layer (home only) ---- */
if (isHome) {
  const mk5 = (tag, cls, txt) => { const e = document.createElement(tag); e.className = cls; if (txt) e.textContent = txt; e.setAttribute('aria-hidden', 'true'); return e; };
  const h1 = document.querySelector('.hero h1'); if (h1) { h1.classList.add('v5-h1'); const setG = () => { const bt = h1.querySelector('.bt'); h1.dataset.ghost = (bt ? bt.textContent : h1.textContent).trim(); }; setG(); setTimeout(setG, 1500); }
  // rubricated words in the lead (Ballerina's intro, wording untouched)
  const lead = document.querySelector('.hero-copy .lead');
  if (lead) lead.innerHTML = lead.innerHTML.replace(/\b(sealed|buried alive|watching you)\b/g, '<span class="v5-rub">$1</span>');
  // section headings: blood numeral, flanking circle marks, hand-ruled scratch line
  let seq = 2;
  document.querySelectorAll('#main .section-title, #main .up-h').forEach((h) => {
    const sec = h.closest('section, .home-pair'); const dl = sec && sec.querySelector('.divider-label-r');
    const num = dl ? dl.textContent.trim() : ['I','II','III','IV','V','VI','VII','VIII','IX','X'][seq - 1];
    seq++; h.classList.add('v5-h2');
    h.prepend(mk5('span', 'v5-num', num + ' ·'));
    h.prepend(mk5('i', 'v5-mark l')); h.append(mk5('i', 'v5-mark r')); h.after(mk5('i', 'v5-rule'));
  });
  document.querySelectorAll('#main .section-intro').forEach((p) => p.prepend(mk5('i', 'v5-pm')));
  const di = document.querySelector('.doors .section-intro'); if (di) di.innerHTML = di.innerHTML.replace('none of them leads back', '<span class="v5-ul">none of them leads back</span>');
  // margin whispers — Ballerina-signed
  const W5 = [['.hero-copy .lead', "Keep reading. I'm reading you back.", 'l'], ['.doors .section-intro', "Someone underlined this. It wasn't you.", 'r'],
    ['.d2-hooks .section-intro', 'Skip this line. I dare you.', 'l'], ['.home-pair .up-h', 'Your lips moved. I heard that.', 'r'],
    ['.graveyard .section-intro', 'You missed a word. I ate it.', 'l'], ['.next-step .next-title', 'Wrong page. Turn back. Too late.', 'r']];
  W5.forEach(([sel, t, side]) => { const host = document.querySelector(sel); if (!host) return; host.classList.add('v5-host'); host.append(mk5('span', 'v5-w ' + side, t)); });
  // phones/tablets: the rites whisper would sit between the heading and its blood drip + scratch line; move it under the scratch line
  const rw = document.querySelector('.home-pair .up-h .v5-w'), rr = document.querySelector('.home-pair .up-h + .v5-rule');
  if (rw && rr && matchMedia('(max-width:1100px)').matches) rr.after(rw);
  const cur = document.querySelector('.site-header .nav > a[aria-current]'); if (cur) cur.append(mk5('i', 'v5-nail'));
}

/* ---- closed Images room: hide the injected marginalia line so only Ballerina's copy is on the page ---- */
if (document.body.classList.contains('sealed')) document.querySelectorAll('.d2-margin, .d2-thb-line').forEach((e) => e.remove());

/* ---- v9: background detail in the family of majors-v25 — brass sigil needles, orbital arcs, 8-ray stars (22.5°), watching eyes, reaching hands, moth, thorn-ringed eye, ram skull, cross-free thorn bands, antique brass frames. Decorative, aria-hidden, zero crosses. ---- */
if (isHome || document.body.classList.contains('sealed')) {
  const L9 = document.createElement('div'); L9.className = 'v9-layer'; L9.setAttribute('aria-hidden', 'true'); { const al = document.querySelector('.d4-altar'); if (al) al.after(L9); else document.body.prepend(L9); }   // above the stone + candle layers, below the page content
  const IM = base + 'images/d02/';
  document.querySelectorAll('.rl-doc, .door, .next-inner, .sr-pane').forEach((h) => { if (h.querySelector(':scope > .v9-fr')) return; if (getComputedStyle(h).position === 'static') h.style.position = 'relative'; const f = document.createElement('i'); f.className = 'v9-fr'; f.setAttribute('aria-hidden', 'true'); h.append(f); });
  const lay9 = () => {
    L9.innerHTML = ''; const W = document.documentElement.clientWidth, H = document.documentElement.scrollHeight, n = W < 700; L9.style.height = H + 'px';
    const put = (cls, img, x, y, w, h, extra = '') => { const i = document.createElement('i'); i.className = 'v9 ' + cls; i.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;background-image:url(${IM}${img});${extra}`; L9.append(i); };
    const topOf = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : 0; };
    const botOf = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().bottom + scrollY : 0; };
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // sigil needle columns along both outer margins (needle broken around diamonds / loop-end rings, dotted orbital arcs, 8-ray stars beside it)
    const cw = n ? 20 : 56, ch = 960 * cw / 56;
    put('col', 'v9-col.svg', n ? 1 : 18, 0, cw, H, `background-repeat:repeat-y;background-size:${cw}px ${ch}px`);
    put('col r', 'v9-col.svg', W - cw - (n ? 1 : 18), 0, cw, H, `background-repeat:repeat-y;background-size:${cw}px ${ch}px;background-position:0 ${ch * .37}px`);
    if (!n) { put('col in', 'v9-col.svg', 92, 0, cw, H, `background-repeat:repeat-y;background-size:${cw}px ${ch}px;background-position:0 ${ch * .6}px`); put('col r in', 'v9-col.svg', W - cw - 92, 0, cw, H, `background-repeat:repeat-y;background-size:${cw}px ${ch}px;background-position:0 ${ch * .15}px`); }
    const hl = ['v9-handsL-a.webp', 'v9-handsL-c.webp', 'v9-handsL-b.webp'], hr = ['v9-handsR-c.webp', 'v9-handsR-b.webp'], ar = { 'v9-handsL-a.webp': .315, 'v9-handsL-c.webp': .307, 'v9-handsL-b.webp': .231, 'v9-handsR-c.webp': .288, 'v9-handsR-b.webp': .19 };
    const hand = (side, k, y, w) => { const f = (side ? hr : hl)[k % (side ? 2 : 3)]; const h = w / ar[f]; put('hand', f, side ? W - w : 0, y, w, h); };
    const eyes = (side, k, y, w) => put('eyes', k % 2 ? 'v9-eyes-b.webp' : 'v9-eyes-a.webp', side ? W - w - 6 : 6, y, w, w * 1.55);
    const star = (x, y, s) => put('star', 'v9-star8.svg', x - s / 2, y - s / 2, s, s);
    const band = (cx, y, w) => put('band', 'v9-band.svg', cx - w / 2, y, w, w * 42 / 1200);
    const scat = (a, b, cnt) => { for (let q = 0; q < cnt; q++) { const x = W * (.04 + rnd() * .92), y = a + (b - a) * (.08 + rnd() * .84); star(x, y, (n ? 9 : 12) + rnd() * (n ? 12 : 22)); } };
    if (document.body.classList.contains('sealed')) {
      const st = document.querySelector('.sr-stage'), pn = document.querySelector('.sr-pane'), ft = document.querySelector('.site-footer');
      const r = st.getBoundingClientRect(), t = r.top + scrollY, hs = r.height;
      if (pn) { const p = pn.getBoundingClientRect(), s = n ? 460 : 760; put('teye halo', 'v9-thorneye.webp', p.left + p.width / 2 - s / 2, p.top + scrollY + p.height / 2 - s * .36, s, s * .72); }
      if (n) { hand(0, 0, t + hs * .30, 54); hand(1, 0, t + hs * .62, 54); } else { hand(0, 0, t + hs * .14, 150); hand(1, 1, t + hs * .44, 120); eyes(0, 0, t + hs * .52, 150); eyes(1, 1, t + hs * .02, 140); put('moth', 'v9-moth.webp', W * .89 - 100, t + hs * .70, 200, 150); put('ram', 'v9-ram.webp', 24, t + hs * .86, 100, 110); }
      const fy = ft ? ft.getBoundingClientRect().top + scrollY : H; band(W / 2, fy - (n ? 46 : 70), n ? W * .94 : Math.min(W * .62, 900)); scat(t, fy, n ? 6 : 10);
      return;
    }
    // home: sections get margin hands + watching eyes, gaps get thorn bands, moth, waking eye, ram skull and stars
    [['.doors', 0], ['.d2-hooks', 1], ['.home-pair', 2], ['.graveyard', 3], ['.next-step', 4]].forEach(([s, k]) => {
      const e = document.querySelector(s); if (!e) return; const y = topOf(s), h = e.offsetHeight; if (n) return;
      hand(0, k, y + h * (.18 + .08 * (k % 3)), 190); hand(1, k, y + h * (.52 + .06 * (k % 2)), 150);
      eyes(1, k, y + h * .12, 190); eyes(0, k + 1, y + h * .56, 190);
    });
    const gaps = [[botOf('.hero'), topOf('.doors .divider')], [botOf('.d2-hooks-row'), topOf('.home-pair .up-h')], [botOf('.release.upcoming'), topOf('.graveyard .d2-gate')], [botOf('.next-step .wrap'), topOf('.site-footer .wrap')]];
    gaps.forEach(([a, b], k) => {
      if (!(b > a)) return; const g = b - a, mid = (a + b) / 2;
      { const bw = n ? W * .94 : Math.min(W * .62, 900); band(W / 2, k === 0 ? b - bw * 42 / 1200 - (n ? 70 : 120) : a + Math.min(n ? 14 : 22, g * .08), bw); }
      if (n) { hand(k % 2, k, a + g * .08, 54); eyes(1 - (k % 2), k, a + g * .02, 82); }
      else { hand(k % 2, k + 1, a + g * .16, 190); eyes(1 - (k % 2), k, a + g * .06, 190); }
      const cs = n ? 150 : 260;
      if (k === 0 || k === 3) put('teye', 'v9-thorneye.webp', W / 2 - cs / 2, mid - cs * .36, cs, cs * .72);
      if (k === 2 || (k === 1 && !n)) put('moth', 'v9-moth.webp', W / 2 - cs * .65, mid - cs * .5, cs * 1.3, cs);
      if (k === 1 && n) put('ram', 'v9-ram.webp', W / 2 - 45, mid - 55, 90, 110);
      if (k === 3 && !n) put('ram', 'v9-ram.webp', W * .27, mid - 70, 120, 140);
      scat(a, b, n ? 4 : 7);
    });
  };
  lay9(); addEventListener('load', lay9); let rt9; addEventListener('resize', () => { clearTimeout(rt9); rt9 = setTimeout(lay9, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lay9);
}

/* ---- v10: the v9 house on every inner page — oxblood stone room, candle pools, brass sigil needles, 8-ray stars, loop-end rings,
   reaching hands + watching eyes in the outer dark, cross-free thorn bands, moth / thorn-eye / ram skull, brass frames.
   Everything is placed only in measured EMPTY bands (no text, no image within 28px), so every line of text keeps dark breathing room.
   Static (no motion), aria-hidden, identical on every visit. ---- */
if (!isHome && !document.body.classList.contains('sealed') && document.querySelector('.site-header')) {
  document.body.classList.add('v10');
  const IM = base + 'images/d02/';
  const room = document.createElement('div'); room.className = 'v10-room'; room.setAttribute('aria-hidden', 'true');
  const L9 = document.createElement('div'); L9.className = 'v9-layer'; L9.setAttribute('aria-hidden', 'true');
  document.body.prepend(L9); document.body.prepend(room);
  const FR = '.cv-card, .cv-frame, .alb-card, .dr-card, .al-card, .album-card, .rl-doc, .door, .next-inner, .pa-sec, .sy-item, .hk-card, .hook, .tr-card, .tarot-card, .nm-panel, .num-form, .jr-entry, .wd-card, .pr-card, .press-card, .bk-card, .v10-frame, .ud-letter, .letter-card';
  const frames = () => document.querySelectorAll(FR).forEach((h) => { if (h.querySelector(':scope > .v9-fr') || h.offsetWidth < 160 || h.offsetHeight < 90) return; if (getComputedStyle(h).position === 'static') h.style.position = 'relative'; const f = document.createElement('i'); f.className = 'v9-fr' + (h.offsetWidth < 320 ? ' thin' : ''); f.setAttribute('aria-hidden', 'true'); h.append(f); });
  // occupied boxes in page coordinates: every text line + every real image / media (decor layers and fixed chrome ignored)
  const occupied = () => {
    const out = [], sx = scrollX, sy = scrollY, skip = (e) => !e || e.closest('.v9-layer,.v10-room,.d4-altar,[aria-hidden="true"] .v9,.ritual-path,.d2-vig,.d2-inside') || ['fixed', 'sticky'].includes(getComputedStyle(e).position);
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.textContent.trim() ? 1 : 2 });
    const r = document.createRange();
    for (let n; (n = tw.nextNode());) { const p = n.parentElement; if (!p || skip(p) || p.closest('script,style,noscript,.sr-only')) continue; const cs = getComputedStyle(p); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.width > 1 && b.height > 1) out.push([b.left + sx, b.top + sy, b.right + sx, b.bottom + sy]); }
    document.querySelectorAll('img,picture,video,iframe,canvas:not(.d2-dust),button,input,select,textarea,.btn,[class*="seal"]:not(.v9):not(.seal-brand)').forEach((e) => { if (skip(e)) return; const b = e.getBoundingClientRect(); if (b.width > 2 && b.height > 2 && b.width < innerWidth * 1.01) out.push([b.left + sx, b.top + sy, b.right + sx, b.bottom + sy]); });
    return out;
  };
  // free vertical intervals inside the column x0..x1 between yA..yB
  const freeIn = (occ, x0, x1, yA, yB, pad = 28) => {
    const iv = occ.filter((b) => b[2] > x0 - pad && b[0] < x1 + pad && b[3] > yA && b[1] < yB).map((b) => [b[1] - pad, b[3] + pad]).sort((a, b) => a[0] - b[0]);
    const free = []; let y = yA; for (const [a, b] of iv) { if (a > y) free.push([y, a]); y = Math.max(y, b); } if (yB > y) free.push([y, yB]); return free;
  };
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const lay10 = () => {
    seed = 11; frames();
    const W = document.documentElement.clientWidth, n = W < 700; room.innerHTML = ''; L9.innerHTML = ''; room.style.height = L9.style.height = '0px';
    const ftEnd = document.querySelector('.site-footer');
    const H = Math.min(document.documentElement.scrollHeight, ftEnd ? Math.round(ftEnd.getBoundingClientRect().bottom + scrollY) : document.documentElement.scrollHeight); room.style.height = L9.style.height = H + 'px';
    const hdr = document.querySelector('.site-header'), ft = document.querySelector('.site-footer');
    const yTop = hdr ? hdr.getBoundingClientRect().bottom + scrollY + 30 : 120, yFt = ft ? ft.getBoundingClientRect().top + scrollY : H;
    const put = (host, cls, img, x, y, w, h, extra = '') => { const i = document.createElement('i'); i.className = cls; i.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;${img ? `background-image:url(${IM}${img});` : ''}${extra}`; host.append(i); };
    const v9 = (cls, img, x, y, w, h, extra) => put(L9, 'v9 ' + cls, img, x, y, w, h, extra);
    // room: warm candle pools down both sides, candle clusters at the footer threshold
    for (let y = yTop + 200, k = 0; y < H - 300; y += n ? 900 : 1100, k++) { const s = n ? 420 : 760; put(room, 'pool', '', (k % 2 ? W * .9 : W * .1) - s / 2, y - s / 2, s, s * .8); }
    if (ft) { const ch = n ? 170 : 300; put(room, 'pool', '', W * .08 - ch, yFt - ch * 1.4, ch * 2.2, ch * 2); put(room, 'pool', '', W * .92 - ch * 1.2, yFt - ch * 1.4, ch * 2.2, ch * 2);
      put(room, 'cd', '', (n ? 4 : W * .03), yFt - ch * .82, ch * .75, ch); put(room, 'cd flip', '', W - (n ? 4 : W * .03) - ch * .64, yFt - ch * .72, ch * .64, ch * .86); }
    const occ = occupied();
    // sigil needle columns along the outer margins (only where the margin is truly empty: they are full height, so need a clear gutter)
    const cw = n ? 16 : 56, chh = 960 * cw / 56, colBg = (o) => `background-repeat:repeat-y;background-size:${cw}px ${chh}px;background-position:0 ${o}px`;
    const gut = (x0, x1) => freeIn(occ, x0, x1, yTop, yFt, 6).filter(([a, b]) => b - a > 260);
    const colSeg = (x, cls, o) => gut(x, x + cw).forEach(([a, b]) => v9('col' + cls, 'v9-col.svg', x, a, cw, b - a, colBg(o - a)));
    colSeg(n ? 1 : 18, '', 0); colSeg(W - cw - (n ? 1 : 18), ' r', chh * .37);
    if (!n && W >= 1200) { colSeg(92, ' in', chh * .6); colSeg(W - cw - 92, ' r in', chh * .15); }
    // hands from the outer edges + watching eyes, alternating sides, only in empty bands of the outer gutter
    const hl = ['v9-handsL-a.webp', 'v9-handsL-c.webp', 'v9-handsL-b.webp'], hr = ['v9-handsR-c.webp', 'v9-handsR-b.webp'], ar = { 'v9-handsL-a.webp': .315, 'v9-handsL-c.webp': .307, 'v9-handsL-b.webp': .231, 'v9-handsR-c.webp': .288, 'v9-handsR-b.webp': .19 };
    const step = n ? 1300 : 1050, inner = occ.filter((b) => b[1] > yTop && b[3] < yFt && b[2] - b[0] > 30);
    const gL = inner.length ? Math.min(...inner.map((b) => b[0])) : W * .2, gR = inner.length ? W - Math.max(...inner.map((b) => b[2])) : W * .2;
    [0, 1].forEach((side) => {
      const g = side ? gR : gL, hw = n ? 54 : Math.max(84, Math.min(170, g - 34)), ew = n ? 70 : Math.max(84, Math.min(170, g - 34));
      const x0 = side ? W - Math.max(hw, ew) - 6 : 0, x1 = side ? W : Math.max(hw, ew) + 6; let last = -1e9, k = side;
      freeIn(occ, x0, x1, yTop, yFt - 40).forEach(([a, b]) => {
        for (let y = a + 20; ; ) {
          if (y - last < step) y = last + step;
          const isHand = k % 2 === 0, f = isHand ? (side ? hr : hl)[k % (side ? 2 : 3)] : null, w = isHand ? hw : ew, h = isHand ? w / ar[f] : w * 1.55;
          if (y + h > b - 10) break;
          if (isHand) v9('hand', f, side ? W - w : 0, y, w, h); else v9('eyes', k % 4 < 2 ? 'v9-eyes-a.webp' : 'v9-eyes-b.webp', side ? W - w - 6 : 6, y, w, h);
          last = y; y += h + 40; k++;
        }
      });
    });
    // centre: thorn bands + moth / thorn-eye / ram in empty full-width bands; stars in the empty margins
    const bw = n ? W * .9 : Math.min(W * .58, 860), cx0 = W / 2 - bw / 2, cx1 = W / 2 + bw / 2;
    let lastBand = -1e9, motifs = 0; const MOT = [['teye', 'v9-thorneye.webp', .72], ['moth', 'v9-moth.webp', .77], ['ram', 'v9-ram.webp', 1.15]];
    freeIn(occ, cx0, cx1, yTop, yFt + 2, 18).forEach(([a, b]) => {
      const g = b - a; if (g < 40) return;
      const ms = n ? 120 : 190;
      if (g > ms * 1.25 + 30 && motifs < (n ? 2 : 4)) { const [c, img, r] = MOT[motifs % 3], w = c === 'ram' ? ms * .62 : c === 'moth' ? ms * 1.25 : ms, h = c === 'ram' ? w * r : c === 'moth' ? w * r : w * r; v9(c, img, W / 2 - w / 2, (a + b) / 2 - h / 2, w, h); motifs++; return; }
      if (a - lastBand > (n ? 700 : 900)) { const h = bw * 42 / 1200; v9('band', 'v9-band.svg', cx0, (a + b) / 2 - h / 2, bw, h); lastBand = a; }
    });
    if (ft) { const h = bw * 42 / 1200; const fr = freeIn(occ, cx0, cx1, yFt - 90, yFt + 4, 4).filter(([a, b]) => b - a > h + 8).pop(); if (fr && fr[0] - lastBand > 300) v9('band', 'v9-band.svg', cx0, fr[1] - h - 6, bw, h); }
    const sz = n ? [8, 12] : [10, 20];
    [[0, n ? 46 : 200], [W - (n ? 46 : 200), W]].forEach(([x0, x1]) => freeIn(occ, x0, x1, yTop, yFt, 10).forEach(([a, b]) => { for (let q = 0; q < (b - a) / (n ? 700 : 420); q++) { const s = sz[0] + rnd() * sz[1]; v9('star', 'v9-star8.svg', x0 + 8 + rnd() * (x1 - x0 - 16 - s), a + rnd() * Math.max(1, b - a - s), s, s); } }));
  };
  let rt10; const re = () => { clearTimeout(rt10); rt10 = setTimeout(lay10, 250); };
  lay10(); addEventListener('load', re); addEventListener('resize', re); if (document.fonts && document.fonts.ready) document.fonts.ready.then(re);
  setTimeout(re, 2000);   // late images / reveals settle
  const sw = document.getElementById('swap'); if (sw) new MutationObserver((m) => { if (m.some((x) => x.addedNodes.length && [...x.addedNodes].some((a) => a.nodeType === 1 && !a.classList.contains('v9-fr')))) re(); }).observe(sw, { childList: true, subtree: false });
}
