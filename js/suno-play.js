// Click-to-play: Suno's own player is loaded only after the visitor presses Play.
// Nothing is requested from Suno before that click, and no audio is hosted here.
(function () {
  function frame(id, title) {
    var f = document.createElement('iframe');
    f.className = 'sp-embed';
    f.src = 'https://suno.com/embed/' + encodeURIComponent(id);
    f.title = 'Suno player: ' + (title || 'song');
    f.allow = 'autoplay; encrypted-media; fullscreen';
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer';
    return f;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-suno-play]');
    if (!b) return;
    e.preventDefault();
    var box = document.getElementById(b.getAttribute('aria-controls'));
    if (!box) return;
    if (!box.firstChild) box.appendChild(frame(b.getAttribute('data-suno-play'), b.getAttribute('data-title')));
    box.hidden = false;
    b.setAttribute('aria-expanded', 'true');
    b.disabled = true;
    b.textContent = 'Playing below';
  });
})();
