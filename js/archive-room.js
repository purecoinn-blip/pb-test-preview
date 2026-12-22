// Archive room (draft-03, design pictures only). No cookies, no tracking: sessionStorage only, cleared when the tab closes.
import { BOOKS, LABELS } from './archive-room-data.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SS = {
  get(k, d) { try { const v = sessionStorage.getItem('pb-ar-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem('pb-ar-' + k, JSON.stringify(v)); } catch (e) {} }
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ROMAN = n => { const m = [[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]; let o = ''; for (const [v, s] of m) while (n >= v) { o += s; n -= v; } return o; };
let seed = 909; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- placeholder lines in Ballerina's voice (NOT signed off yet) ---------- */
const NOTES = [
  "I kept this one where the light can't reach it.",
  "You took it down. Now it knows your hands.",
  "Read it slowly. I was still writing when you came in.",
  "Don't close it too fast. Something is still inside.",
  "I bled on the last page. Leave it there.",
  "This one was shut for a reason. You opened it anyway.",
  "Put it back where you found it. I will know."
];
const W_LOCKED = "Not yet. You haven't looked hard enough.";
const W_OPEN = "You found every piece of me. Now you can't unsee it.";
const W_SHUT = "This one stays shut.";
const W_PEEK = "I saw you first."; // existing line already used on the site

/* ---------- sound (never autoplays; synthesized, nothing loaded) ---------- */
let soundOn = SS.get('sound', false), ac = null;
function noise(dur, f0, f1, q, gain) {
  if (!soundOn) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6);
    const s = ac.createBufferSource(); s.buffer = b;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, ac.currentTime); f.frequency.exponentialRampToValueAtTime(f1, ac.currentTime + dur);
    const g = ac.createGain(); g.gain.value = gain;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  } catch (e) {}
}
const creak = () => { noise(.9, 220, 90, 9, .35); };
const page = () => { noise(.35, 2400, 900, .8, .22); };
const rattle = () => { for (let i = 0; i < 4; i++) setTimeout(() => noise(.08, 3200, 2600, 4, .25), i * 70); };

/* ---------- whispers ---------- */
let wt; function whisper(t) { const w = $('.ar-whisper'); if (!w) return; w.textContent = t; w.classList.add('on'); clearTimeout(wt); wt = setTimeout(() => w.classList.remove('on'), 3200); }

/* ---------- her marks (7) ---------- */
const MARKS = ['floor', 'glass', 'plate', 'keys', 'feather', 'eye', 'page'];
let found = new Set(SS.get('found', []));
function markFound(id, node) {
  if (!found.has(id)) { found.add(id); SS.set('found', [...found]); }
  if (node) node.classList.add('found');
  document.querySelectorAll('[data-mark="' + id + '"]').forEach(n => n.classList.add('found'));
  syncSeal();
}
function bindMark(btn) {
  const id = btn.dataset.mark;
  if (found.has(id)) btn.classList.add('found');
  btn.addEventListener('click', e => { e.stopPropagation(); markFound(id, btn); });
}
function syncSeal() {
  const box = $('.ar-sealed'); if (!box) return;
  const n = MARKS.filter(m => found.has(m)).length;
  box.querySelectorAll('.ar-count i').forEach((d, i) => d.classList.toggle('on', i < n));
  const t = $('.ar-countt'); if (t) t.textContent = n + ' of ' + MARKS.length + ' of her marks found';
  const open = n >= MARKS.length;
  box.classList.toggle('open', open);
  $('.ar-sealline').textContent = open ? W_OPEN : W_LOCKED;
  $('.ar-sealbox').setAttribute('aria-label', open ? 'The locked shelf, opened: the chain has fallen and the wax is broken' : 'The locked shelf: grimoires chained shut under M.A.\'s wax');
}

/* ---------- scratched marks (abstract only: arcs, dots, spirals, hooks; nothing crosses) ---------- */
function glyphSVG(w = 360, h = 46) {
  let p = '';
  let x = 6;
  while (x < w - 20) {
    const t = rnd();
    if (t < .32) { const r = 4 + rnd() * 7; p += '<path d="M' + x + ' ' + (h / 2 + r) + 'a' + r + ' ' + r + ' 0 1 1 ' + (r * 1.6).toFixed(1) + ' -' + (r * .6).toFixed(1) + '"/>'; x += r * 2.4 + 6; }
    else if (t < .55) { const n = 3 + (rnd() * 4 | 0); for (let i = 0; i < n; i++) p += '<circle cx="' + (x + i * 5) + '" cy="' + (h / 2 + Math.sin(i) * 3).toFixed(1) + '" r="1.2"/>'; x += n * 5 + 8; }
    else if (t < .75) { let d = 'M' + x + ' ' + h / 2; for (let i = 0; i < 4; i++) d += ' q3 ' + (i % 2 ? 7 : -7) + ' 6 0'; p += '<path d="' + d + '"/>'; x += 30; }
    else if (t < .9) { const r = 3 + rnd() * 4; p += '<circle cx="' + (x + r) + '" cy="' + h / 2 + '" r="' + r.toFixed(1) + '"/><circle cx="' + (x + r) + '" cy="' + h / 2 + '" r="' + (r + 4).toFixed(1) + '"/><circle cx="' + (x + r) + '" cy="' + h / 2 + '" r=".9" style="fill:currentColor"/>'; x += r * 2 + 16; }
    else { p += '<path d="M' + x + ' ' + (h / 2 - 8) + ' c4 6 -2 12 3 18"/>'; x += 10; }
  }
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" fill="none" stroke="#8a6a44" stroke-width="1.1" stroke-linecap="round" aria-hidden="true" style="color:#8a6a44">' + p.replace(/<circle([^>]*)r="1.2"\/>/g, '<circle$1r="1.2" style="fill:#8a6a44;stroke:none"/>') + '</svg>';
}

/* ---------- the shelves ---------- */
const SHELF = [];
// Only the eight records released through Ditto open as full books; every other spine is title only.
const OPEN = new Set(['read-by-the-dead', 'so-may-he-rest', 'the-angel-over-the-chair', 'she-dances-the-sun-down', 'chair-cuts', 'atramentum-custodit', 'sixteen-ways-to-fall', 'the-keepers-fall']);
const TEX = ['oxblood', 'black', 'vellum', 'charred', 'moss', 'calf'];
const LATIN = ['Liber Mortuorum', 'Atramentum', 'Cineres', 'Umbrae', 'Memoria', 'Silentium', 'Vigilia', 'Ossa et Cera', 'Sanguis', 'Nocturna', 'Pulvis', 'Non Legenda', 'Oblivio', 'Finis'];
// bay plans: how many books, which props
const PLAN = [
  { n: 2, props: ['hog'] , room: 96, cap: 6 },
  { n: 2, props: ['keys'], mark: 'keys', cls: 'keysbay', cap: 6 },
  { n: 1, props: ['ink'], room: 104, cap: 5 },
  { n: 1, props: ['chain'], mark: 'plate', cap: 7 },
  'doll',
  { n: 1, props: [], relic: 'stack', rw: 172, cap: 4 },
  { n: 1, props: ['gap'], cap: 6 },
  { n: 1, props: ['feather'], mark: 'feather', relic: 'bottles', rw: 196, cap: 3 },
  { n: 1, props: [], relic: 'reliquary', rw: 206, cap: 3 },
  { n: 1, props: ['chain'], cap: 7 },
  { n: 1, props: ['candle-r'], room: 84, cap: 6 },
  { n: 1, props: ['shut'], cap: 6 },
  { n: 1, props: [], relic: 'bottles', rw: 200, first: true, cap: 3 },
  { n: 1, props: [], relic: 'stack', rw: 176, first: true, cap: 4 }
];
// volumes that hold no album: bound, titled in Latin, never opened
const DEAD_TITLES = ['Liber Mortuorum', 'Atramentum', 'Cineres', 'Umbrae', 'Memoria', 'Silentium', 'Vigilia', 'Ossa et Cera', 'Sanguis', 'Nocturna', 'Pulvis', 'Non Legenda', 'Oblivio', 'Finis', 'Clavis', 'Speculum', 'Lacrimae', 'Porcellana', 'Tenebrae', 'Votum', 'Catena', 'Vitrum', 'Cera Rubra', 'Ferrum', 'Somnus', 'Vox Clausa'];
let deadAt = 0;
function makeFiller() {
  const t = pickTex(rnd() < .8), h = 258 + (rnd() * 84 | 0);
  const w = Math.min(Math.max(Math.round(h * t.ar * (.6 + rnd() * .22)), 38), 66), z = zones(t);
  const b = el('span', 'ar-book closed filler k-' + t.k); b.setAttribute('aria-hidden', 'true');
  b.style.cssText = '--w:' + w + 'px;--h:' + h + 'px;--tex:' + texURL(t.f) + ';--nt:' + z.nt + ';--tt:' + z.tt + ';--tb:' + z.tb + ';--f:brightness(' + (.68 + rnd() * .24).toFixed(2) + ') saturate(' + (.8 + rnd() * .3).toFixed(2) + ')';
  const title = rnd() < .72 ? DEAD_TITLES[deadAt++ % DEAD_TITLES.length] : '';
  b.innerHTML = '<span class="ar-skin"></span><span class="ar-light"></span>' + (title ? '<span class="ar-ttl"><span>' + title + '</span></span>' : '');
  if (!title && rnd() < .6) { const s = el('span', 'ar-wax'); s.style.setProperty('--r', ((rnd() * 30 - 15) | 0) + 'deg'); b.append(s); }
  b._w = w; return b;
}
PLAN.forEach((p, k) => { if (p !== 'doll') p.la = LABELS.bays[k]; });

/* real photographed spines (images/archive-room/books, cut by tools-archive/spines.py) */
const SPINES = [{"f":"sp-00.webp","k":"oxblood","ar":0.291,"b":[0.2,0.374,0.554,0.731,0.947],"l":52},{"f":"sp-01.webp","k":"black","ar":0.279,"b":[0.2,0.376,0.554,0.733],"l":44},{"f":"sp-02.webp","k":"oxblood","ar":0.279,"b":[0.2,0.377,0.556,0.733,0.946],"l":60},{"f":"sp-03.webp","k":"black","ar":0.274,"b":[0.203,0.38,0.557,0.736],"l":45},{"f":"sp-04.webp","k":"oxblood","ar":0.279,"b":[0.203,0.299,0.379,0.556,0.734],"l":56},{"f":"sp-05.webp","k":"black","ar":0.281,"b":[0.203,0.379,0.559,0.736],"l":49},{"f":"sp-06.webp","k":"brown","ar":0.244,"b":[0.173,0.319,0.466,0.614,0.766],"l":55},{"f":"sp-07.webp","k":"greenblack","ar":0.237,"b":[0.171,0.319,0.466,0.617,0.769],"l":47},{"f":"sp-08.webp","k":"brown","ar":0.243,"b":[0.17,0.319,0.469,0.62,0.769,0.926],"l":58},{"f":"sp-09.webp","k":"brown","ar":0.249,"b":[0.136,0.171,0.32,0.466,0.619,0.77,0.926],"l":47},{"f":"sp-10.webp","k":"greenblack","ar":0.236,"b":[0.173,0.319,0.467,0.617,0.766],"l":62},{"f":"sp-11.webp","k":"vellum","ar":0.247,"b":[],"l":131},{"f":"sp-12.webp","k":"cloth","ar":0.211,"b":[],"l":61},{"f":"sp-13.webp","k":"cloth","ar":0.2,"b":[],"l":53},{"f":"sp-14.webp","k":"wood","ar":0.24,"b":[],"l":50},{"f":"sp-15.webp","k":"woodclasp","ar":0.244,"b":[],"l":46},{"f":"sp-16.webp","k":"studded","ar":0.219,"b":[0.073,0.191,0.279,0.369,0.457,0.55,0.637,0.726,0.821,0.907],"l":59},{"f":"sp-17.webp","k":"studded","ar":0.241,"b":[0.071,0.189,0.279,0.367,0.459,0.55,0.639,0.726,0.823,0.909],"l":47}];
const TITLED = SPINES.filter(s => s.k !== 'studded');
const PREMIUM = TITLED.filter(s => ['oxblood', 'black', 'brown', 'greenblack'].includes(s.k));
let lastTex = '';
function pickTex(opens) {
  const pool = opens ? PREMIUM : TITLED; let t;
  do { t = pool[(rnd() * pool.length) | 0]; } while (t.f === lastTex);
  lastTex = t.f; return t;
}
function zones(t) {
  const b = t.b.filter(x => x < .9);
  if (b.length >= 3) return { nt: ((.06 + b[0]) / 2).toFixed(3), tt: (b[0] + .016).toFixed(3), tb: (1 - b[b.length - 1] + .012).toFixed(3) };
  return { nt: '.1', tt: '.17', tb: '.2' };
}
const texURL = f => 'url(' + new URL('images/archive-room/books/' + f, location.href).href + ')';
function makeBook(b, i) {
  const opens = OPEN.has(b.s);
  const t = pickTex(opens);
  const h = 250 + (rnd() * 78 | 0);
  let w = Math.round(h * t.ar * (.74 + rnd() * .2));
  if (b.t.length > 20) w = Math.max(w, 66);
  w = Math.min(Math.max(w, 50), 86);
  const z = zones(t);
  const btn = el(opens ? 'button' : 'span', 'ar-book k-' + t.k + (opens ? ' opens' : ' closed'));
  if (opens) btn.type = 'button'; else btn.setAttribute('role', 'img');
  const st = btn.style;
  st.setProperty('--w', w + 'px'); st.setProperty('--h', h + 'px'); st.setProperty('--tex', texURL(t.f));
  st.setProperty('--nt', z.nt); st.setProperty('--tt', z.tt); st.setProperty('--tb', z.tb);
  st.setProperty('--f', 'brightness(' + (.78 + rnd() * .26).toFixed(2) + ') saturate(' + (.8 + rnd() * .3).toFixed(2) + ')');
  if (!opens && rnd() < .14) btn.classList.add('out');
  btn.dataset.i = i;
  btn.setAttribute('aria-label', opens ? b.t + ', take the book down and open it' : b.t);
  btn.innerHTML = '<span class="ar-skin" aria-hidden="true"></span><span class="ar-light" aria-hidden="true"></span><span class="ar-num" aria-hidden="true">' + ROMAN(i + 1) + '</span><span class="ar-ttl" aria-hidden="true"><span>' + esc(b.t) + '</span></span>';
  if (opens) { const s = el('span', 'ar-wax'); s.style.setProperty('--r', ((rnd() * 30 - 15) | 0) + 'deg'); btn.append(s); btn.append(el('span', 'ar-cord')); }
  if (opens) btn.addEventListener('click', () => openBook(i, btn));
  return btn;
}

function buildStacks() {
  const grid = $('.ar-grid'); if (!grid) return;
  let bi = 0;
  PLAN.forEach((p, k) => {
    if (p === 'doll') {
      const d = el('div', 'ar-bay ar-doll lit');
      d.style.setProperty('--lx', '50%');
      d.innerHTML = '<p class="ar-dcap"><b data-lbl="doll">'+esc(LABELS.doll)+'</b>She was put here to be looked at.<br>She looks back.</p><div class="ar-dollimg" role="img" aria-label="A cracked porcelain ballerina under a dusty glass bell, a dried blood tear on her cheek, one candle burning beside her"></div><span class="ar-plate"><span>Sub Vitro</span></span>';
      const m = el('button', 'ar-mark'); m.type = 'button'; m.dataset.mark = 'glass'; m.setAttribute('aria-label', 'A faint mark on the glass'); m.style.cssText = 'left:58%;bottom:70px'; d.append(m);
      grid.append(d); return;
    }
    const bay = el('div', 'ar-bay');
    const latin = p.la;
    if (p.cls) bay.classList.add(p.cls); if (p.shift) bay.classList.add('shift'); if (p.shiftR) bay.classList.add('shift-r');
    if (p.glyph) { const g = el('div', 'ar-glyphs'); g.innerHTML = glyphSVG(); bay.append(g); }
    const books = [];
    for (let j = 0; j < p.n && bi < BOOKS.length; j++) { SHELF[bi] = latin; books.push(makeBook(BOOKS[bi], bi++)); }
    if (p.props.includes('gap')) {
      const gap = el('div', 'ar-gap'); gap.innerHTML = '<div class="ar-peek" aria-hidden="true"></div><button type="button" aria-label="Someone between the books" tabindex="-1"></button>';
      gap.querySelector('button').addEventListener('click', () => { if (!gap.classList.contains('on')) return; whisper(W_PEEK); markFound('eye'); gap.classList.remove('on'); });
      books.splice(2, 0, gap);
    }
    if (p.props.includes('shut')) {
      const s = el('button', 'ar-book k-studded shut');
      s.type = 'button'; s.style.cssText = '--w:80px;--h:320px;--tex:' + texURL('sp-16.webp') + ';--f:brightness(.8)';
      s.setAttribute('aria-label', 'A chained book that will not open');
      s.innerHTML = '<span class="ar-skin" aria-hidden="true"></span><span class="ar-light" aria-hidden="true"></span><span class="ar-wax" style="bottom:44%"></span>';
      s.addEventListener('click', () => { rattle(); whisper(W_SHUT); s.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: RM ? 1 : 260 }); });
      books.push(s);
    }
    const endB = books[books.length - 1];
    if (endB && endB.classList.contains('closed') && p.n <= 4 && rnd() < .5) endB.classList.add('lean');
    // no shelf stands empty: fill what is left with sealed volumes
    grid.append(bay);
    const wide = (bay.clientWidth || 389) - 30;
    const taken = () => books.reduce((a, b) => a + (parseFloat(b.style.getPropertyValue('--w')) || 52) + 2, 0) + (p.relic ? p.rw + 8 : 0) + (p.room || 0);
    let guard = 0;
    while (guard++ < 60) {
      const f = makeFiller(); if (taken() + f._w + 2 > wide) continue;
      books.splice(books.length > 1 && rnd() < .5 ? 1 : books.length, 0, f);
    }
    books.forEach(b => bay.append(b));
    if (p.relic) { const r = el('div', 'ar-relic ' + p.relic); r.style.setProperty('--rw', p.rw + 'px'); r.setAttribute('aria-hidden', 'true'); p.first ? bay.insertBefore(r, books[0]) : bay.append(r); }
    if (p.room) { const g = el('i', 'ar-room'); g.style.cssText = 'flex:none;width:' + p.room + 'px'; bay.append(g); }
    for (const pr of p.props) {
      if (pr === 'candle-r' || pr === 'candle-l') {
        const c = el('div', 'ar-prop ar-candle' + (pr === 'candle-l' ? ' l' : '')); bay.append(c);
        const gl = el('div', 'ar-candle-glow'); gl.style.left = pr === 'candle-l' ? '50px' : 'calc(100% - 50px)'; gl.style.top = '250px'; bay.append(gl);
        bay.classList.add('lit'); bay.style.setProperty('--lx', pr === 'candle-l' ? '12%' : '88%'); bay.dataset.light = pr === 'candle-l' ? 'l' : 'r';
      }
      if (pr === 'keys') bay.append(el('div', 'ar-prop ar-keys'));
      if (pr === 'feather') bay.append(el('div', 'ar-prop ar-feather'));
      if (pr === 'chain') bay.append(el('div', 'ar-prop ar-chain'));
      if (pr === 'hand') bay.append(el('div', 'ar-prop ar-hand'));
      if (pr === 'hog') {
        bay.append(el('div', 'ar-prop ar-hog')); bay.append(el('div', 'ar-candle-glow ar-hog-glow'));
        bay.classList.add('lit'); bay.style.setProperty('--lx', '84%'); bay.dataset.light = 'r';
      }
      if (pr === 'ink') bay.append(el('div', 'ar-prop ar-ink'));
      if (pr === 'moth') bay.append(el('div', 'ar-prop ar-moth'));
    }
    const plate = el('span', 'ar-plate', '<span>' + latin + '</span>'); bay.append(plate);
    if (p.mark) {
      const m = el('button', 'ar-mark'); m.type = 'button'; m.dataset.mark = p.mark; m.setAttribute('aria-label', 'A faint mark');
      m.style.cssText = p.mark === 'plate' ? 'left:calc(50% + 80px);bottom:6px' : p.mark === 'keys' ? 'left:52px;top:150px' : 'left:58%;bottom:42px';
      bay.append(m);
    }
    // eyes in the cold gap beside some bays
    if (k === 1 || k === 8 || k === 11) { const e = el('i', 'ar-gapeyes'); e.style.cssText = 'right:-17px;top:' + (110 + k * 9) + 'px;animation-delay:-' + (k * 3) + 's'; bay.append(e); }
    grid.append(bay);
  });
}

/* ---------- opening a book ---------- */
let lastBook = null;
function openBook(i, btn) {
  const b = BOOKS[i]; if (!btn || !OPEN.has(b.s)) return; lastBook = btn;
  btn.classList.add('pulled'); creak();
  const go = () => {
    const m = $('.ar-modal');
    const cls = b.k.length > 24 ? ' three' : b.k.length > 15 ? ' two' : '';
    m.querySelector('.ar-cover').style.backgroundImage = 'url(images/archive-room/plates/pl-' + b.s + '.webp)';
    m.querySelector('.ar-mskick').textContent = 'Folio ' + ROMAN(i + 1) + ' · ' + (SHELF[i] || '');
    m.querySelector('.ar-mstitle').textContent = b.t;
    m.querySelector('.ar-msmeta').textContent = b.k.length + (b.k.length === 1 ? ' song' : ' songs') + ', bound and waxed shut';
    m.querySelector('.ar-pr').classList.toggle('long', b.k.length > 15);
    const ol = m.querySelector('.ar-songs'); ol.className = 'ar-songs' + cls + (b.k.join('').length / b.k.length > 17 ? ' wide' : ''); ol.innerHTML = b.k.map(t => '<li>' + esc(t) + '</li>').join('');
    m.querySelector('.ar-note').innerHTML = esc(NOTES[i % NOTES.length]) + '<small>, B.</small>';
    m.querySelector('.ar-go').href = 'albums/' + b.s + '.html';
    const pm = m.querySelector('[data-mark="page"]'); pm.hidden = b.s !== 'read-by-the-dead'; if (found.has('page')) pm.classList.add('found');
    m.classList.add('on'); m.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; document.body.classList.add('ar-reading');
    page();
    m.querySelector('.ar-close').focus({ preventScroll: true });
  };
  RM ? go() : setTimeout(go, 420);
}
function closeBook() {
  const m = $('.ar-modal'); if (!m.classList.contains('on')) return;
  m.classList.remove('on'); m.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; document.body.classList.remove('ar-reading');
  if (lastBook) { lastBook.classList.remove('pulled'); lastBook.focus({ preventScroll: true }); }
  creak();
}

/* ---------- she peeks ---------- */
function peeks() {
  const gap = $('.ar-gap'); if (!gap) return;
  const once = () => { gap.classList.add('on'); setTimeout(() => gap.classList.remove('on'), 3400); };
  const loop = () => setTimeout(() => { if (!document.hidden && !$('.ar-modal.on')) once(); loop(); }, 14000 + Math.random() * 26000);
  setTimeout(once, 6000 + Math.random() * 4000); loop();
}

/* ---------- dust in the candle light ---------- */
function dust() {
  const c = $('canvas.ar-dust'); if (!c || RM) return;
  const x = c.getContext('2d'); let W, H, P = [], vis = true;
  const size = () => { const r = c.getBoundingClientRect(); W = c.width = Math.round(r.width); H = c.height = Math.round(r.height); };
  size(); addEventListener('resize', size);
  for (let i = 0; i < 90; i++) P.push({ x: Math.random(), y: Math.random(), r: .4 + Math.random() * 1.4, v: .00004 + Math.random() * .00012, d: Math.random() * 6.28, a: .15 + Math.random() * .45 });
  new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(c);
  const step = t => {
    if (vis) {
      x.clearRect(0, 0, W, H);
      for (const p of P) {
        p.y -= p.v * 16; p.x += Math.sin(t / 3000 + p.d) * .00012; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        const warm = Math.abs(p.x - .5) > .22;
        x.fillStyle = warm ? 'rgba(255,196,130,' + p.a + ')' : 'rgba(170,185,210,' + (p.a * .7) + ')';
        x.beginPath(); x.arc(p.x * W, p.y * H, p.r, 0, 6.283); x.fill();
      }
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- boot ---------- */
function boot() {
  buildStacks();
  document.querySelectorAll('.ar-mark').forEach(bindMark);
  syncSeal();
  const st = $('.ar-sound');
  const syncS = () => { st.setAttribute('aria-pressed', String(soundOn)); st.querySelector('.ar-st').textContent = soundOn ? 'Sound on' : 'Sound off'; };
  st.addEventListener('click', () => { soundOn = !soundOn; SS.set('sound', soundOn); syncS(); if (soundOn) page(); }); syncS();
  $('.ar-sealbox').addEventListener('click', () => { if (!$('.ar-sealed').classList.contains('open')) { rattle(); whisper(W_LOCKED); } });
  const m = $('.ar-modal');
  m.addEventListener('click', e => { if (e.target === m) closeBook(); });
  m.querySelector('.ar-close').addEventListener('click', closeBook);
  addEventListener('keydown', e => { if (e.key === 'Escape') closeBook(); });
  peeks(); dust();
  // debug hooks for the design renders only (no data leaves the page)
  window.__ar = { open: i => openBook(i, document.querySelector('.ar-book[data-i="' + i + '"]')), peek: () => $('.ar-gap').classList.add('on'), close: closeBook };
}
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();

/* ---------- candle glows pinned to the painted candles (cover-fit math) ---------- */
const FL = { wide: { ar: 16 / 9, py: .42, f: [[.166, .507], [.69, .509], [.73, .497], [.74, .634], [.34, .59]], e: [.505, .325] },
             tall: { ar: 9 / 16, py: .30, f: [[.245, .283], [.405, .381], [.769, .398], [.776, .621], [.061, .674]], e: [.505, .46] } };
function placeFlames() {
  const h = $('.ar-hero'); if (!h) return;
  const W = h.clientWidth, H = h.clientHeight, s = innerWidth <= 760 ? FL.tall : FL.wide;
  let iw = W, ih = W / s.ar; if (ih < H) { ih = H; iw = H * s.ar; }
  const ox = (W - iw) / 2, oy = (H - ih) * s.py;
  h.querySelectorAll('.ar-flames i').forEach((n, i) => { const p = s.f[i]; n.style.left = (ox + p[0] * iw) + 'px'; n.style.top = (oy + p[1] * ih) + 'px'; });
  const e = h.querySelector('.ar-eyes'); e.style.left = (ox + s.e[0] * iw) + 'px'; e.style.top = (oy + s.e[1] * ih) + 'px';
}
addEventListener('resize', placeFlames);
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', placeFlames) : placeFlames();



/* ---------- swappable labels (data/LABELS) ---------- */
function applyLabels() {
  const set = (k, v) => $$('[data-lbl="' + k + '"]').forEach(n => { if (v) n.textContent = v; });
  set('stacks', LABELS.stacks); set('sealed', LABELS.sealed);
  LABELS.folia.forEach((t, i) => set('folio' + (i + 1), t));
}
applyLabels();

/* ---------- spine titles: always read in full ---------- */
function fitSpines() {
  $$('.ar-book .ar-ttl').forEach(t => {
    const sp = t.firstElementChild; if (!sp) return;
    const H = t.clientHeight - 8, W = t.clientWidth - 4;
    if (H < 20) return;
    sp.style.fontSize = ''; sp.style.whiteSpace = 'nowrap'; sp.style.maxHeight = 'none';
    const base = parseFloat(getComputedStyle(sp).fontSize);
    let ok = false;
    for (let z = base; z >= 10.5; z -= .5) { sp.style.fontSize = z + 'px'; if (sp.scrollHeight <= H) { ok = true; break; } }
    if (!ok) {
      sp.style.whiteSpace = 'normal'; sp.style.maxHeight = H + 'px';
      for (let z = base; z >= 10; z -= .5) { sp.style.fontSize = z + 'px'; if (sp.scrollWidth <= W && sp.scrollHeight <= H + 1) break; }
    }
  });
}
const doFit = () => requestAnimationFrame(fitSpines);
addEventListener('load', doFit); setTimeout(doFit, 500); setTimeout(doFit, 1600);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(doFit);
let _fitT; addEventListener('resize', () => { clearTimeout(_fitT); _fitT = setTimeout(doFit, 120); });
