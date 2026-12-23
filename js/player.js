// Porcelain Ballerina: the house player. Plays only files kept in /audio on this site.
(function () {
  if (window.__pbPlayer) return;
  var me = document.querySelector('script[src*="js/player.js"]');
  var ROOT = new URL('../', me ? me.src : location.href).href;
  // slug, song, album, length in seconds, set, demo. Newest first in each set.
  // Demo rows carry a synthetic placeholder sound. To put a real clip in: add audio/<slug>.mp3,
  // write the song name and the length, and drop the last value.
  var T = [
    ['the-keepers-fall', 'Saxum Ruit', 'The Keepers Fall', 45, 'official'],
    ['sixteen-ways-to-fall', 'Glacies Frangitur', 'Sixteen Ways to Fall', 45, 'official'],
    ['atramentum-custodit', 'The Wood Keeps Answering', 'Atramentum Custodit', 33, 'official'], // the file opens on 3 seconds of silence
    ['chair-cuts', 'Ultrafin', 'Chair Cuts', 30, 'official'],
    ['she-dances-the-sun-down', 'She Dances the Sun Down', 'She Dances the Sun Down', 30, 'official'],
    ['the-angel-over-the-chair', 'The Angel Over the Chair', 'The Angel Over the Chair', 45, 'official'],
    ['so-may-he-rest', 'So May He Rest', 'So May He Rest', 30, 'official'],
    ['read-by-the-dead', 'Read by the Dead', 'Read by the Dead', 30, 'official'],
    ['next-record', 'Not sealed yet', 'Speculum non clauditur', 15, 'teaser'],
    ['thank-me-for-the-hunger', 'Preview slot', 'Thank Me for the Hunger', 20, 'vault', 1],
    ['every-wound-a-mouth', 'Preview slot', 'Every Wound a Mouth', 20, 'vault', 1],
    ['second-sun', 'Preview slot', 'Second Sun', 20, 'vault', 1],
    ['the-hand-strikes-first', 'Preview slot', 'The Hand Strikes First', 20, 'vault', 1],
    ['none-of-your-grip', 'Preview slot', 'None of Your Grip', 20, 'vault', 1],
    ['nobody-tells-you', 'Preview slot', 'Nobody Tells You', 20, 'vault', 1],
    ['ink-and-porcelain', 'Preview slot', 'Ink and Porcelain', 20, 'vault', 1]
  ].map(function (a) { return { slug: a[0], title: a[1], album: a[2], len: a[3], set: a[4], demo: !!a[5], file: 'audio/' + (a[5] ? 'demo/' : '') + a[0] + '.mp3' }; });

  var sel = {}; // every player on a page keeps its own chosen song
  T.forEach(function (t, i) { if (!(t.set in sel)) sel[t.set] = i; });
  var au = new Audio();
  au.preload = 'none';
  var cur = 0, loaded = -1, want = null, scrubbing = false, failed = false;
  var heard = 0, lastT = 0, counted = false;
  var canVol = (function () { var v = au.volume; au.volume = 0.5; var ok = au.volume === 0.5; au.volume = v; return ok; })(); // iOS keeps volume on the hardware keys

  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>'; }
  var ST = ' fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"';
  var I = {
    main: svg('<path class="i-play" d="M8 5.2v13.6L19 12z"/><path class="i-pause" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>'),
    prev: svg('<path d="M6 5.5h2.2v13H6zM18.5 5.5v13L9 12z"/>'),
    next: svg('<path d="M15.8 5.5H18v13h-2.2zM5.5 5.5v13L15 12z"/>'),
    vol: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="i-wave" d="M15 9c1.7 1.7 1.7 4.3 0 6M17.500 6.500c3.100 3.100 3.100 7.900 0 11"' + ST + '/><path class="i-cross" d="M15.500 9.500l5 5M20.500 9.500l-5 5"' + ST + '/>')
  };
  function each(l, f) { Array.prototype.forEach.call(l, f); }
  function all(q, f) { each(document.querySelectorAll(q), f); }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function dur(i) { return loaded === i && isFinite(au.duration) && au.duration > 0 ? au.duration : T[i].len; }
  function find(slug) { for (var i = 0; i < T.length; i++) if (T[i].slug === slug) return i; return -1; }
  function setOf(b) { return b.closest('.pbp').getAttribute('data-set') || 'official'; }
  function mates(set) { var r = []; T.forEach(function (t, i) { if (t.set === set) r.push(i); }); return r; }
  function step(set, d) { var m = mates(set); return m[(m.indexOf(sel[set]) + d + m.length) % m.length]; }
  function art(t) { return ROOT + (t.set === 'teaser' ? 'images/threshold/glass.webp' : 'images/albums/' + t.slug + '-phone.webp'); }

  // Anonymous play counts: a start and a full play, per record. No cookie, no id, nothing about the listener.
  var TEST = /^(purecoinn-blip\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname);
  function tell(kind) {
    var t = T[loaded]; if (!t) return;
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: kind + '/' + t.set + '/' + t.slug, title: t.album, event: true }); } catch (_) {}
    if (!TEST) return; // only the test site keeps a tally, and only in this browser
    try {
      var o = JSON.parse(localStorage.getItem('pb_test_plays') || '{}'), r = o[t.slug] || (o[t.slug] = [0, 0]);
      r[kind === 'play_start' ? 0 : 1]++;
      localStorage.setItem('pb_test_plays', JSON.stringify(o));
    } catch (_) {}
  }

  function load() {
    if (loaded === cur) return;
    failed = false; heard = 0; lastT = 0; counted = false;
    au.src = ROOT + T[cur].file;
    loaded = cur;
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: T[cur].title, artist: 'Porcelain Ballerina', album: T[cur].album, artwork: [{ src: art(T[cur]) }] });
    }
  }
  function play() {
    load();
    all('video', function (v) { if (!v.paused && !v.muted) v.pause(); });
    var p = au.play();
    if (p && p.catch) p.catch(function () { paint(); });
  }
  function use(i) { sel[T[i].set] = i; if (i !== cur) { au.pause(); cur = i; want = null; } }
  function pick(i, start) {
    if (start) { use(i); play(); }
    else if (T[i].set === T[cur].set || au.paused) use(i);
    else sel[T[i].set] = i;
    paint();
  }
  function toggle(set) { if (cur === sel[set] && !au.paused) au.pause(); else pick(sel[set], true); }
  function seek(set, s) {
    use(sel[set]);
    if (loaded === cur && au.readyState > 0) au.currentTime = s;
    else { want = s; load(); au.preload = 'auto'; au.load(); }
  }

  function build(box) {
    box.dataset.pbReady = '1';
    var set = setOf(box), m = mates(set), solo = m.length < 2;
    var open = box.hasAttribute('data-open') && window.matchMedia('(min-width:901px)').matches;
    if (solo) box.classList.add('is-solo');
    var el = document.createElement('div');
    el.className = 'pbp-in';
    el.innerHTML =
      '<div class="pbp-top"><img class="pbp-art" alt="" width="76" height="76"><div class="pbp-now"><p class="pbp-k"></p><p class="pbp-t"></p><p class="pbp-a"></p></div></div>' +
      '<div class="pbp-bar"><span class="pbp-e">0:00</span><input class="pbp-r" type="range" min="0" max="1000" value="0" step="1" aria-label="Position in the song"><span class="pbp-d"></span></div>' +
      '<div class="pbp-ctl"><button type="button" class="pbp-b" data-pbp="prev" aria-label="Previous song">' + I.prev + '</button>' +
      '<button type="button" class="pbp-main" data-pbp="toggle" aria-label="Play">' + I.main + '</button>' +
      '<button type="button" class="pbp-b" data-pbp="next" aria-label="Next song">' + I.next + '</button>' +
      '<span class="pbp-vol"><button type="button" class="pbp-b pbp-m" data-pbp="mute" aria-label="Mute">' + I.vol + '</button>' +
      (canVol ? '<input class="pbp-v" type="range" min="0" max="100" value="100" aria-label="Volume">' : '') + '</span></div>' +
      '<p class="pbp-err" role="status" hidden>It would not open. Take another.</p>' +
      (solo ? '' : '<details class="pbp-list"' + (open ? ' open' : '') + '><summary>' + (set === 'vault' ? 'Choose a record' : 'Choose a song') + '</summary><ol>' + m.map(function (i, n) {
        var t = T[i];
        return '<li><button type="button" data-pbp-pick="' + i + '"><span class="pbp-n">' + (n + 1) + '</span><span class="pbp-lt">' + (t.demo ? t.album : t.title) + '</span><span class="pbp-la">' + (t.demo ? '' : t.album === t.title ? 'Title song' : t.album) + '</span></button></li>';
      }).join('') + '</ol></details>');
    box.insertBefore(el, box.firstChild);
  }

  function paintTime() {
    all('.pbp[data-pb-ready]', function (b) {
      var r = b.querySelector('.pbp-r'), e = b.querySelector('.pbp-e'), i = sel[setOf(b)], d = dur(i);
      var t = i !== cur ? 0 : want !== null ? want : loaded === i ? au.currentTime : 0;
      if (!scrubbing) { r.value = String(Math.round(t / d * 1000)); e.textContent = fmt(t); }
      r.style.setProperty('--p', (r.value / 10) + '%');
      r.setAttribute('aria-valuetext', e.textContent + ' of ' + fmt(d));
      b.querySelector('.pbp-d').textContent = fmt(d);
    });
  }
  function paint() {
    var live = !au.paused;
    all('.pbp[data-pb-ready]', function (b) {
      var i = sel[setOf(b)], t = T[i], on = live && i === cur, im = b.querySelector('.pbp-art'), src = art(t), v = b.querySelector('.pbp-v');
      b.classList.toggle('is-playing', on);
      b.classList.toggle('is-muted', au.muted || au.volume === 0);
      if (im.src !== src) im.src = src;
      b.querySelector('.pbp-k').textContent = t.demo ? 'Placeholder sound' : 'Official excerpt';
      b.querySelector('.pbp-t').textContent = t.title;
      b.querySelector('.pbp-a').textContent = t.album;
      b.querySelector('.pbp-main').setAttribute('aria-label', on ? 'Pause' : 'Play');
      b.querySelector('.pbp-m').setAttribute('aria-label', au.muted ? 'Unmute' : 'Mute');
      b.querySelector('.pbp-err').hidden = !(failed && i === cur);
      if (v) { v.value = String(au.muted ? 0 : Math.round(au.volume * 100)); v.style.setProperty('--p', v.value + '%'); }
      each(b.querySelectorAll('[data-pbp-pick]'), function (x) {
        if (+x.getAttribute('data-pbp-pick') === i) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current');
      });
    });
    all('[data-pb-play]', function (x) {
      var i = find(x.getAttribute('data-pb-play')); if (i < 0) return;
      var on = live && i === cur;
      x.classList.toggle('is-playing', on);
      x.textContent = on ? 'Pause' : 'Play';
      x.setAttribute('aria-label', (on ? 'Pause ' : 'Play ') + T[i].title + ' from ' + T[i].album);
    });
    all('[data-pb-glass]', function (x) { // the glass on Home: no play button, the pane itself is the trigger
      var i = find(x.getAttribute('data-pb-glass')), s = x.querySelector('.th-say'); if (i < 0 || !s) return;
      var on = live && i === cur;
      x.classList.toggle('is-open', on);
      if (on) x.classList.add('is-broken');
      s.textContent = s.getAttribute(on ? 'data-open' : failed && i === cur ? 'data-dead' : 'data-shut');
    });
    paintTime();
  }

  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t || !t.closest) return;
    if ((b = t.closest('[data-pb-play],[data-pb-glass]'))) {
      var i = find(b.getAttribute('data-pb-play') || b.getAttribute('data-pb-glass')); if (i < 0) return;
      if (i === cur && !au.paused) au.pause(); else pick(i, true);
    } else if ((b = t.closest('[data-pbp-pick]'))) pick(+b.getAttribute('data-pbp-pick'), true);
    else if ((b = t.closest('[data-pbp]'))) {
      var a = b.getAttribute('data-pbp'), set = setOf(b);
      if (a === 'toggle') toggle(set);
      else if (a === 'mute') { au.muted = !au.muted; if (!au.muted && au.volume === 0) au.volume = 1; }
      else pick(step(set, a === 'next' ? 1 : -1), !au.paused && cur === sel[set]);
    }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.classList.contains('pbp-r')) {
      scrubbing = true;
      t.closest('.pbp').querySelector('.pbp-e').textContent = fmt(t.value / 1000 * dur(sel[setOf(t)]));
      t.style.setProperty('--p', (t.value / 10) + '%');
    } else if (t.classList.contains('pbp-v')) { au.volume = t.value / 100; au.muted = false; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.classList.contains('pbp-r')) return;
    var set = setOf(t), d = dur(sel[set]);
    scrubbing = false; seek(set, Math.min(t.value / 1000 * d, d - 0.2)); paint();
  });
  document.addEventListener('play', function (e) { if (e.target.tagName === 'VIDEO' && !e.target.muted) au.pause(); }, true);

  au.addEventListener('loadedmetadata', function () { if (want !== null) { au.currentTime = want; want = null; } paintTime(); });
  au.addEventListener('playing', function () { if (!counted) { counted = true; tell('play_start'); } });
  au.addEventListener('timeupdate', function () {
    var d = au.currentTime - lastT; if (d > 0 && d < 1.5) heard += d; lastT = au.currentTime; // skipping ahead is not listening
    paintTime();
  });
  ['play', 'pause', 'volumechange'].forEach(function (n) { au.addEventListener(n, paint); });
  au.addEventListener('ended', function () {
    if (heard >= dur(cur) * 0.9) tell('play_full');
    heard = 0; lastT = 0; counted = false;
    var m = mates(T[cur].set), at = m.indexOf(cur);
    if (at < m.length - 1) pick(m[at + 1], true); else { au.currentTime = 0; paint(); }
  });
  au.addEventListener('error', function () { failed = true; loaded = -1; paint(); });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', play);
      navigator.mediaSession.setActionHandler('pause', function () { au.pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', function () { pick(step(T[cur].set, -1), true); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { pick(step(T[cur].set, 1), true); });
    } catch (_) {}
  }

  function scan() {
    all('.pbp:not([data-pb-ready])', function (b) {
      build(b);
      var i = find(b.getAttribute('data-album'));
      if (i > -1 && (au.paused || T[i].set !== T[cur].set)) { sel[T[i].set] = i; if (au.paused) { cur = i; want = null; } }
    });
    paint();
  }
  window.__pbPlayer = { audio: au, tracks: T };
  scan();
  var sw = document.getElementById('swap');
  if (sw) new MutationObserver(scan).observe(sw, { childList: true });
})();
