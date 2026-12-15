import { flame } from './flame.js';   // draft-01: one living candle for the shelf
// Mockup · "Its folios" as a bookshelf. Reads the folio cards already on the page (title, number, link, sealed note)
// and stands them up as spines. Pull one out to read it, put it back when done. Touch, mouse and keyboard.
(() => {
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/1999/xhtml';
  let ST = null; // the single reader stage, shared
  const DIM = [[50, 269], [40, 279], [37, 265], [40, 268], [44, 261], [37, 239], [52, 271], [46, 234], [43, 243], [36, 239], [41, 247], [49, 259], [39, 223], [47, 245], [41, 241], [42, 244], [44, 256], [38, 253], [49, 276], [37, 261], [49, 236], [45, 261], [41, 232], [39, 258], [46, 258], [38, 266], [37, 277], [48, 249], [43, 257], [45, 272], [47, 261], [36, 260], [42, 238], [42, 245]]; // css px of each rendered spine (images are 2x)
  const FLAT = [[32, 190], [27, 200], [32, 196], [39, 189], [26, 196], [36, 186]]; // lying books (thickness, length)
  const pad2 = (n) => String(n).padStart(2, '0');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // runs a Web Animation; always resolves (on finish, cancel, or a safety timeout) so nothing can get stuck waiting on a slow frame
  const run = (node, kf, opt) => {
    if (RM() || !node.animate) return Promise.resolve(); let a;
    try { a = node.animate(kf, Object.assign({ fill: 'both' }, opt)); } catch (_) { return Promise.resolve(); }
    (ST ? ST.anims : []).push(a);
    const cap = (opt.duration || 0) + (opt.delay || 0) + 700;
    return Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, cap))]);
  };
  const cancelAnims = () => { if (!ST) return; ST.anims.splice(0).forEach((a) => { try { a.cancel(); } catch (_) {} }); };

  function build(host) {
    const src = host.querySelector('.pa-births'); if (!src || host.querySelector('.fs')) return;
    const items = [...src.querySelectorAll('.pa-birth')].map((a, i) => {
      const folio = (a.querySelector('.pb-folio')?.textContent || '').trim();
      const link = a.querySelector('.pb-title a');
      const sealed = (a.querySelector('.pb-sealed')?.textContent || '').trim();
      const wt = (a.querySelector('.pb-wait')?.textContent || '').trim();
      return { i, folio, num: folio.replace(/^Folio\s+/i, ''), title: (link?.textContent || '').trim(), href: link?.getAttribute('href') || '#', sealed, wait: wt };
    });
    if (!items.length) return;
    const root = el('div', 'fs');
    root.innerHTML = '<p class="fs-hint">Pull a folio from the shelf to read it. Touch a spine, or use the arrow keys and Enter.</p><div class="fs-case"></div>';
    const cas = root.querySelector('.fs-case');
    items.forEach((it) => {
      const d = DIM[it.i] || [42, 240], f = pad2(it.i + 1);
      const li = el('div', 'fs-slot'); li.setAttribute('role', 'listitem');
      const b = el('button', 'fs-spine');
      b.type = 'button'; b.dataset.i = it.i; b.tabIndex = it.i === 0 ? 0 : -1;
      b.setAttribute('aria-haspopup', 'dialog');
      b.setAttribute('aria-label', `${it.folio}: ${it.title}. Pull out`);
      b.style.setProperty('--w', d[0]); b.style.setProperty('--h', d[1]);
      b.innerHTML = `<img class="fs-img" src="images/archive/shelf/spine-${f}-w.webp" width="${d[0]}" height="${d[1]}" alt="" draggable="false" decoding="async"><i class="fs-gilt" style="-webkit-mask-image:url(images/archive/shelf/gilt-${f}.webp);mask-image:url(images/archive/shelf/gilt-${f}.webp)"></i><i class="fs-rake"></i>`;
      it.cover = `images/archive/shelf/cover-${f}.webp`;
      li.appendChild(b); it.slot = li; it.btn = b;
    });
    // draft-01: one volume that does not open. Not a button, no link, no text inside; it only stands on the shelf.
    const sl = el('div', 'fs-slot fs-slot-sealed'); sl.setAttribute('role', 'listitem');
    const sb = el('span', 'fs-sealed'); sb.setAttribute('role', 'img');
    sb.setAttribute('aria-label', 'Words Kept Shut: a closed volume, strapped and locked. It does not open.');
    sb.innerHTML = '<img class="fs-img" src="images/archive/shelf/sealed-spine.webp" width="52" height="282" alt="" draggable="false" decoding="async"><i class="fs-sealed-glint"></i><i class="fs-rake"></i>';
    sl.appendChild(sb);
    src.classList.add('fs-src'); src.after(root);
    const state = { items, root, cas, cur: -1, rows: [], sealed: sl };
    root._fs = state;
    flame([root], { seed: 3, base: .8, depth: .36 });
    layout(state);
    let lastW = cas.clientWidth;
    new ResizeObserver(() => { if (Math.abs(cas.clientWidth - lastW) > 8) { lastW = cas.clientWidth; layout(state); } }).observe(cas);
    root.addEventListener('click', (e) => { const b = e.target.closest('.fs-spine'); if (b) pull(state, +b.dataset.i, b); });
    root.addEventListener('keydown', (e) => shelfKeys(state, e));
    const warm = (e) => { const b = e.target.closest && e.target.closest('.fs-spine'); if (b && !b.dataset.warm) { b.dataset.warm = '1'; const im = new Image(); im.src = items[+b.dataset.i].cover; } };
    root.addEventListener('pointerover', warm); root.addEventListener('focusin', warm);
  }

  function layout(s) {
    const k = parseFloat(getComputedStyle(s.root).getPropertyValue('--k')) || 1, w = (s.cas.clientWidth || 320) - 24, maxPer = Math.max(4, Math.floor(w / (45 * k + 2))), seq = s.items.map((it) => it.slot), rowsN0 = 0;
    if (s.sealed) seq.splice(Math.min(4, seq.length), 0, s.sealed);   // draft-01: the closed volume stands fifth on the top shelf
    const rowsN = Math.ceil(seq.length / maxPer), per = Math.ceil(seq.length / rowsN);
    const fa = document.activeElement; const keep = fa && fa.classList && fa.classList.contains('fs-spine') ? fa : null;
    s.cas.textContent = ''; s.rows = [];
    for (let i = 0; i < seq.length; i += per) {
      const shelf = el('div', 'fs-shelf'), row = el('div', 'fs-row'); row.setAttribute('role', 'list');
      row.setAttribute('aria-label', `Shelf ${s.rows.length + 1}`);
      const part = seq.slice(i, i + per); part.forEach((slot) => row.appendChild(slot));
      if (s.cas.clientWidth > 560 && !part.includes(s.sealed)) {   // draft-01: the closed volume's shelf has no flat stack // a small stack of unlettered books lying flat at one end of each shelf
        const st = el('div', 'fs-stack'); st.setAttribute('aria-hidden', 'true'); const r0 = s.rows.length;
        [0, 1, 2].forEach((k) => { const n = (r0 * 3 + k) % FLAT.length, d = FLAT[n]; const im = el('img', 'fs-flat'); im.src = `images/archive/shelf/flat-${n + 1}.webp`; im.alt = ''; im.width = d[1]; im.height = d[0]; im.style.setProperty('--dx', ((k * 7 + r0 * 5) % 13 - 6) + 'px'); st.appendChild(im); });
        if (r0 % 2) row.prepend(st); else row.appendChild(st);
      }
      shelf.appendChild(row); shelf.appendChild(el('div', 'fs-board')); s.cas.appendChild(shelf); s.rows.push(row);
    }
    s.cas.appendChild(el('div', 'fs-shade')); s.cas.appendChild(el('div', 'fs-dark')); s.cas.appendChild(el('div', 'fs-glow'));
    const dc = el('canvas', 'fs-dust'); dc.setAttribute('aria-hidden', 'true'); s.cas.appendChild(dc);
    s.cas.appendChild(el('div', 'fs-grain'));
    requestAnimationFrame(() => litSpines(s)); dust(s, dc);
    s.per = per; if (keep) keep.focus({ preventScroll: true });
  }

  // draft-01: how much of the candle each spine receives (candle stands just off the case, upper left)
  const CANDLE = { x: .28, y: .08 };
  function litSpines(s) {
    const r = s.cas.getBoundingClientRect(); if (!r.width) return;
    const all = s.items.map((it) => it.btn); if (s.sealed) all.push(s.sealed.firstChild);
    for (const btn of all) {
      const b = btn.getBoundingClientRect();
      const dx = ((b.left + b.width / 2) - r.left) / r.width - CANDLE.x, dy = ((b.top + b.height / 2) - r.top) / r.height - CANDLE.y;
      const d = Math.hypot(dx * 1.0, dy * .6);
      btn.style.setProperty('--lit', Math.max(.14, 1 - d * 1.05).toFixed(3));
    }
  }
  // draft-01: dust turning slowly in the candle's reach
  function dust(s, cv) {
    const ctx = cv.getContext && cv.getContext('2d'); if (!ctx) return;
    let W = 0, H = 0, raf = 0, seed = 11; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const motes = []; for (let i = 0; i < 90; i++) motes.push({ x: R(), y: R(), z: .25 + R() * .75, vx: (R() - .45) * .0006, vy: (R() - .6) * .0005, ph: R() * 6.28 });
    function size() { const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function frame(t) {
      ctx.clearRect(0, 0, W, H);
      const fl = parseFloat(s.root.style.getPropertyValue('--fl')) || .86, still = RM();
      for (const m of motes) {
        if (!still) { m.x += m.vx + Math.sin(t / 3100 + m.ph) * .00018; m.y += m.vy + Math.cos(t / 2700 + m.ph) * .00012; if (m.x < 0 || m.x > 1 || m.y < 0 || m.y > 1) { m.x = R() * .7; m.y = R(); } }
        const d = Math.hypot((m.x - CANDLE.x) * 1.1, (m.y - CANDLE.y) * .8), near = Math.max(0, 1 - d * 1.5);
        const a = near * near * (.5 + .5 * Math.sin(t / 1100 + m.ph * 2)) * m.z * (.3 + fl * .8);
        if (a < .02) continue;
        const rad = (.5 + m.z * 1.3) * Math.max(1, W / 900);
        const g = ctx.createRadialGradient(m.x * W, m.y * H, 0, m.x * W, m.y * H, rad * 2.4);
        g.addColorStop(0, `rgba(255,222,168,${Math.min(.85, a)})`); g.addColorStop(1, 'rgba(255,180,110,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x * W, m.y * H, rad * 2.4, 0, 6.283); ctx.fill();
      }
      raf = !still && !document.hidden && cv.isConnected ? requestAnimationFrame(frame) : 0;
    }
    size(); frame(0);
    if (!s._dustRO) { s._dustRO = 1; addEventListener('resize', () => { litSpines(s); }); }
    new ResizeObserver(size).observe(cv);
    document.addEventListener('visibilitychange', () => { if (!raf && !document.hidden && !RM() && cv.isConnected) raf = requestAnimationFrame(frame); });
  }

  function shelfKeys(s, e) {
    const b = e.target.closest('.fs-spine'); if (!b) return;
    const i = +b.dataset.i, n = s.items.length; let j = null;
    if (e.key === 'ArrowRight') j = Math.min(n - 1, i + 1);
    else if (e.key === 'ArrowLeft') j = Math.max(0, i - 1);
    else if (e.key === 'ArrowDown') j = Math.min(n - 1, i + s.per);
    else if (e.key === 'ArrowUp') j = Math.max(0, i - s.per);
    else if (e.key === 'Home') j = i - (i % s.per);
    else if (e.key === 'End') j = Math.min(n - 1, i - (i % s.per) + s.per - 1);
    if (j === null) return;
    e.preventDefault(); s.items.forEach((it) => { it.btn.tabIndex = -1; }); s.items[j].btn.tabIndex = 0; s.items[j].btn.focus();
  }

  // ---------- the reader stage ----------
  function stage() {
    if (ST) return ST;
    const e = el('div', 'fs-stage'); e.hidden = true; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-labelledby', 'fs-st-title');
    e.innerHTML = `<div class="fs-back" data-fs-close></div>
      <div class="fs-wrap">
        <div class="fs-bar"><p class="fs-kick" id="fs-st-kick"></p><button type="button" class="fs-x" data-fs-close aria-label="Put the folio back on the shelf">&times;</button></div>
        <div class="fs-book" id="fs-book">
          <div class="fs-leaves">
            <section class="fs-leaf fs-la" aria-label="Title page"></section>
            <section class="fs-leaf fs-lb" aria-label="Buried pages"></section>
          </div>
          <div class="fs-cover" aria-hidden="true"></div>
        </div>
        <div class="fs-nav">
          <button type="button" class="fs-btn fs-prev"><span aria-hidden="true">&lsaquo;</span> <span class="fs-lbl">Previous folio</span></button>
          <button type="button" class="fs-btn fs-turn" aria-controls="fs-book"><span class="fs-lbl">Turn the page</span> <span aria-hidden="true">&rsaquo;</span></button>
          <button type="button" class="fs-btn fs-back-btn" data-fs-close>Put it back</button>
          <button type="button" class="fs-btn fs-next"><span class="fs-lbl">Next folio</span> <span aria-hidden="true">&rsaquo;</span></button>
        </div>
        <p class="fs-dots" aria-hidden="true"><i class="on"></i><i></i></p>
        <p class="fs-tip" aria-hidden="true">&larr; &rarr; other folios &middot; Esc puts it back</p>
      </div>`;
    document.body.appendChild(e);
    ST = { el: e, book: e.querySelector('.fs-book'), cover: e.querySelector('.fs-cover'), la: e.querySelector('.fs-la'), lb: e.querySelector('.fs-lb'), kick: e.querySelector('#fs-st-kick'), wrap: e.querySelector('.fs-wrap'),
      turn: e.querySelector('.fs-turn'), dots: [...e.querySelectorAll('.fs-dots i')], anims: [], open: false, busy: false, s: null, page: 0, tok: 0 };
    e.addEventListener('click', (ev) => { if (ev.target.closest('[data-fs-close]')) putBack(); });
    e.querySelector('.fs-prev').addEventListener('click', () => go(-1));
    e.querySelector('.fs-next').addEventListener('click', () => go(1));
    ST.turn.addEventListener('click', () => setPage(ST.page ? 0 : 1, true));
    document.addEventListener('keydown', (ev) => {
      if (!ST.open) return;
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); putBack(); return; }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); go(1); return; }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(-1); return; }
      if (ev.key === 'Tab') {
        const f = [...e.querySelectorAll('button')].filter((x) => x.offsetParent !== null && !x.disabled), a = document.activeElement;
        if (!f.length) return;
        if (!e.contains(a)) { ev.preventDefault(); f[0].focus(); }
        else if (ev.shiftKey && a === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
        else if (!ev.shiftKey && a === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
      }
    }, true);
    // swipe: sideways turns the page (phones), downwards from the top puts the folio back
    let x0 = null, y0 = null;
    ST.book.addEventListener('touchstart', (ev) => { if (ev.touches.length === 1) { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; } else x0 = null; }, { passive: true });
    ST.book.addEventListener('touchend', (ev) => {
      if (x0 === null) return; const t = ev.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && matchMedia('(max-width:760px)').matches) setPage(dx < 0 ? 1 : 0, true);
    }, { passive: true });
    return ST;
  }

  function fill(s, i) {
    const it = s.items[i], n = s.items.length; ST.cur = i;
    ST.book.className = 'fs-book'; ST.book.style.setProperty('--cover', `url("${new URL(it.cover, document.baseURI).href}")`);
    ST.kick.innerHTML = `${esc(it.folio)} <span>of ${n}</span>`;
    ST.la.innerHTML = `<p class="fl-k">${esc(it.folio)}</p><h3 class="fl-t" id="fs-st-title">${esc(it.title)}</h3><span class="fl-orn" aria-hidden="true"><i></i></span><p class="fl-s">${esc(it.sealed)}</p><p class="fl-n">A record of the house, kept in the diary of Morrow Ash.</p><p class="fl-go"><a href="${esc(it.href)}">Go to this record</a></p><span class="fl-big" aria-hidden="true">${esc(it.num)}</span><span class="fl-seal" aria-hidden="true"></span>`;
    ST.lb.innerHTML = `<p class="fl-k">Its pages</p><div class="fl-ghost" aria-hidden="true">${'<i></i>'.repeat(11)}</div><p class="fl-wait">${esc(it.wait || 'These pages will open in time.')}</p><span class="fl-seal fl-seal-b" aria-hidden="true"></span>`;
    const prev = s.items[i - 1], next = s.items[i + 1], pb = ST.el.querySelector('.fs-prev'), nb = ST.el.querySelector('.fs-next');
    pb.disabled = !prev; nb.disabled = !next;
    pb.querySelector('.fs-lbl').textContent = 'Previous';
    nb.querySelector('.fs-lbl').textContent = 'Next';
    pb.title = prev ? prev.title : ''; nb.title = next ? next.title : '';
    pb.setAttribute('aria-label', prev ? 'Previous folio: ' + prev.title : 'Previous folio (this is the first)'); nb.setAttribute('aria-label', next ? 'Next folio: ' + next.title : 'Next folio (this is the last)');
    setPage(0, false);
  }
  function setPage(p, anim) {
    ST.page = p; ST.el.dataset.page = p;
    ST.dots.forEach((d, k) => d.classList.toggle('on', k === p));
    ST.turn.querySelector('.fs-lbl').textContent = p ? 'Back to the title page' : 'Turn the page';
    const ar = ST.turn.querySelector('span[aria-hidden]'); if (ar) ar.textContent = p ? '' : '\u203a';
    if (p) ST.turn.querySelector('.fs-lbl').textContent = '\u2039 Back to the title page';
    if (anim && !RM()) { const L = p ? ST.lb : ST.la; run(L, [{ opacity: 0, transform: 'translateX(' + (p ? 24 : -24) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); }
    (p ? ST.lb : ST.la).scrollTop = 0;
  }

  const rectOf = (n) => n.getBoundingClientRect();
  async function pull(s, i, btn) {
    const st = stage(); if (st.open || st.busy) return;
    st.busy = true; st.s = s; st.open = true; st.opener = btn; const tok = ++st.tok;
    s.items.forEach((it) => { it.btn.tabIndex = it === s.items[i] ? 0 : -1; });
    fill(s, i); st.la.style.opacity = st.lb.style.opacity = '';
    { const im = new Image(); im.src = s.items[i].cover; await Promise.race([im.decode().catch(() => {}), wait(450)]); if (tok !== st.tok) return; }
    st.el.hidden = false; st.el.classList.remove('is-closing'); document.documentElement.classList.add('fs-lock');
    st.cover.style.display = ''; st.cover.style.transform = ''; st.cover.style.opacity = '';
    st.el.classList.add('is-open');
    const from = rectOf(btn);
    btn.classList.add('is-pulled');
    if (!RM()) {
      st.el.classList.add('is-pulling');
      await wait(190); if (tok !== st.tok) return;
      const to = rectOf(st.book);
      btn.classList.add('is-out');
      const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
      run(st.el.querySelector('.fs-back'), [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      run(st.wrap.querySelector('.fs-bar'), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 300 });
      run(st.wrap.querySelector('.fs-nav'), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 600 });
      st.la.style.opacity = st.lb.style.opacity = '0';
      await run(st.book, [{ transform: `translate(${dx}px,${dy}px) scale(${from.width / to.width},${from.height / to.height})`, opacity: .95 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (tok !== st.tok) return;
      st.la.style.opacity = st.lb.style.opacity = '';
      run(st.la, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 }); run(st.lb, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 120 });
      await run(st.cover, [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: 'rotateY(-112deg)', opacity: 1, offset: .6 }, { transform: 'rotateY(-128deg)', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.5,0,.3,1)' });
      if (tok !== st.tok) return;
      st.cover.style.display = 'none'; st.el.classList.remove('is-pulling');
    } else { btn.classList.add('is-out'); st.cover.style.display = 'none'; }
    st.busy = false;
    st.el.querySelector('.fs-back-btn').focus({ preventScroll: true });
  }

  async function putBack() {
    const st = ST; if (!st || !st.open) return;
    const tok = ++st.tok; st.open = false; st.busy = true; cancelAnims();
    const s = st.s, it = s.items[st.cur], btn = it.btn;
    document.documentElement.classList.remove('fs-lock');
    st.el.classList.remove('is-pulling');
    const finish = () => { btn.classList.remove('is-out', 'is-pulled'); st.el.hidden = true; st.el.classList.remove('is-open', 'is-closing'); st.busy = false; try { btn.tabIndex = 0; btn.focus({ preventScroll: true }); } catch (_) {} };
    if (RM()) { finish(); return; }
    st.el.classList.add('is-closing');
    const to = rectOf(btn), from = rectOf(st.book);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    run(st.wrap.querySelector('.fs-bar'), [{ opacity: 1 }, { opacity: 0 }], { duration: 180 }); run(st.wrap.querySelector('.fs-nav'), [{ opacity: 1 }, { opacity: 0 }], { duration: 180 });
    st.cover.style.display = '';
    await run(st.cover, [{ transform: 'rotateY(-128deg)', opacity: 0 }, { transform: 'rotateY(-30deg)', opacity: 1, offset: .5 }, { transform: 'rotateY(0deg)', opacity: 1 }], { duration: 380, easing: 'ease-in' });
    if (tok !== st.tok) return;
    run(st.el.querySelector('.fs-back'), [{ opacity: 1 }, { opacity: 0 }], { duration: 440 });
    await run(st.book, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${to.width / from.width},${to.height / from.height})`, opacity: .9 }], { duration: 460, easing: 'cubic-bezier(.5,0,.7,.3)' });
    if (tok !== st.tok) return;
    cancelAnims(); btn.classList.remove('is-out');
    btn.classList.add('is-landing'); setTimeout(() => btn.classList.remove('is-landing', 'is-pulled'), 380);
    st.el.hidden = true; st.el.classList.remove('is-open', 'is-closing'); st.busy = false;
    try { btn.tabIndex = 0; btn.focus({ preventScroll: true }); } catch (_) {}
  }

  async function go(d) {
    const st = ST; if (!st || !st.open || st.busy) return;
    const s = st.s, j = st.cur + d; if (j < 0 || j >= s.items.length) return;
    st.busy = true;
    const old = s.items[st.cur], nxt = s.items[j];
    await run(st.book, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 40}px) rotate(${-d * 2}deg)` }], { duration: 170, easing: 'ease-in' });
    cancelAnims();
    old.btn.classList.remove('is-out'); old.btn.classList.add('is-landing'); setTimeout(() => old.btn.classList.remove('is-landing', 'is-pulled'), 380); old.btn.tabIndex = -1;
    nxt.btn.classList.add('is-pulled', 'is-out'); nxt.btn.tabIndex = 0; st.opener = nxt.btn;
    fill(s, j); st.cover.style.display = 'none';
    await run(st.book, [{ opacity: 0, transform: `translateX(${d * 40}px) rotate(${d * 2}deg)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    cancelAnims(); st.book.style.opacity = ''; st.busy = false;
  }

  function init() {
    const root = document.getElementById('swap') || document;
    if (ST && ST.open) { ST.tok++; ST.open = false; ST.el.hidden = true; document.documentElement.classList.remove('fs-lock'); }
    root.querySelectorAll('.pa-drawer').forEach((d) => { if (d.querySelector('.pa-births')) build(d); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  document.addEventListener('pb:page', init);
})();
