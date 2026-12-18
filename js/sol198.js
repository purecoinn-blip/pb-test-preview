/* SOL-198 (2026-12-18): tarot-card motifs in the margins that fade in while scrolling,
   and the scroll-reveal letter. Decoration only. Test site only. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var M = 'images/tarot/motifs/';
  // [motif, side ('l'|'r'), top as fraction of page height, width px, opacity, rotation deg, desktop only]
  var home = [
    ['moon', 'l', 0.035, 120, .42, -8, true],
    ['stars', 'r', 0.075, 130, .40, 6, true],
    ['lantern', 'l', 0.30, 105, .46, 0, false],
    ['moth', 'r', 0.40, 150, .44, 4, false],
    ['sun', 'l', 0.52, 125, .44, 0, false],
    ['moon', 'r', 0.63, 115, .42, 10, false],
    ['stars', 'l', 0.74, 135, .40, -5, false],
    ['lantern', 'r', 0.86, 100, .44, 0, false],
    ['moth', 'l', 0.93, 140, .40, -3, true]
  ];
  var lm = [
    ['stars', 'l', 0.02, 130, .42, -6, true],
    ['moon', 'r', 0.045, 115, .44, 8, true],
    ['lantern', 'l', 0.16, 100, .46, 0, false],
    ['moth', 'r', 0.24, 150, .44, 3, false],
    ['sun', 'l', 0.34, 125, .44, 0, false],
    ['moon', 'r', 0.43, 115, .42, -9, false],
    ['stars', 'l', 0.53, 135, .40, 5, false],
    ['lantern', 'r', 0.62, 100, .44, 0, false],
    ['moth', 'l', 0.71, 145, .42, -4, false],
    ['sun', 'r', 0.80, 120, .42, 0, false],
    ['moon', 'l', 0.89, 110, .42, 7, false],
    ['stars', 'r', 0.95, 130, .38, -4, true]
  ];
  var page = document.body.getAttribute('data-page');
  var list = page === 'home' ? home : (document.querySelector('.lm-room') ? lm : null);
  var host = document.querySelector('main') || document.body;
  if (list) {
    var layer = document.createElement('div');
    layer.className = 'sol-motifs';
    layer.setAttribute('aria-hidden', 'true');
    list.forEach(function (m) {
      var s = document.createElement('span');
      s.className = 'sol-motif' + (m[6] ? ' sol-desk-only' : '');
      s.style.top = (m[2] * 100).toFixed(2) + '%';
      if (m[1] === 'l') s.style.left = 'clamp(4px, 2.2vw, 46px)'; else s.style.right = 'clamp(4px, 2.2vw, 46px)';
      s.style.setProperty('--w', m[3] + 'px');
      s.style.setProperty('--o', String(m[4]));
      s.style.setProperty('--r', m[5] + 'deg');
      var img = document.createElement('img');
      img.src = M + m[0] + '.webp'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
      s.appendChild(img);
      layer.appendChild(s);
    });
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.insertBefore(layer, host.firstChild);
  }
  var targets = document.querySelectorAll('.sol-motif, .sol-reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(function (t) { t.classList.add('is-in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  targets.forEach(function (t) { io.observe(t); });
})();
