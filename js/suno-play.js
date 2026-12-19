// Click-to-play & inline preview deck: Suno's own player, no audio hosted here.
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
    // Legacy single-track click-to-play (song pages & hooks)
    var b = e.target.closest && e.target.closest('[data-suno-play]');
    if (b) {
      e.preventDefault();
      var box = document.getElementById(b.getAttribute('aria-controls'));
      if (!box) return;
      if (!box.firstChild) box.appendChild(frame(b.getAttribute('data-suno-play'), b.getAttribute('data-title')));
      box.hidden = false;
      b.setAttribute('aria-expanded', 'true');
      b.disabled = true;
      b.textContent = 'Playing below';
      return;
    }

    // Inline preview deck track switcher (home & hooks)
    var pick = e.target.closest && e.target.closest('[data-suno-pick]');
    if (pick) {
      e.preventDefault();
      var deck = pick.closest('[data-suno-deck]');
      if (!deck) return;
      var id = pick.getAttribute('data-suno-pick');
      var title = pick.getAttribute('data-title') || '';
      var album = pick.getAttribute('data-album') || '';
      var stage = deck.querySelector('[data-suno-stage]');
      if (stage) {
        var existing = stage.querySelector('iframe.sp-embed');
        var nextSrc = 'https://suno.com/embed/' + encodeURIComponent(id);
        if (existing) {
          existing.src = nextSrc;
          existing.title = 'Suno player: ' + title;
        } else {
          stage.appendChild(frame(id, title));
        }
        stage.hidden = false;
      }
      deck.querySelectorAll('[data-suno-pick]').forEach(function (btn) {
        var active = btn === pick;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      var now = deck.querySelector('[data-suno-now]');
      if (now) now.textContent = title + (album ? ' · ' + album : '');
      var out = deck.querySelector('[data-suno-out]');
      if (out) out.href = 'https://suno.com/song/' + encodeURIComponent(id);
      return;
    }

    // Suno Vault expand/collapse toggle
    var vt = e.target.closest && e.target.closest('[data-vault-toggle]');
    if (vt) {
      e.preventDefault();
      var sec = vt.closest('[data-vault-root]');
      if (!sec) return;
      var expanded = sec.classList.toggle('is-expanded');
      vt.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      vt.textContent = expanded ? 'Show fewer Vault records' : 'Show all ' + sec.querySelectorAll('[data-vault-item]').length + ' Suno Vault records';
    }
  });

  // Suno Vault live filter
  document.addEventListener('input', function (e) {
    var inp = e.target && e.target.matches && e.target.matches('[data-vault-filter]') ? e.target : null;
    if (!inp) return;
    var sec = inp.closest('[data-vault-root]');
    if (!sec) return;
    var q = inp.value.trim().toLowerCase();
    var items = sec.querySelectorAll('[data-vault-item]');
    var shown = 0;
    items.forEach(function (el) {
      var match = !q || (el.getAttribute('data-vault-item') || '').indexOf(q) !== -1;
      el.hidden = !match;
      if (match) shown++;
    });
    sec.classList.toggle('is-filtering', q.length > 0);
    var countEl = sec.querySelector('[data-vault-count]');
    if (countEl) countEl.textContent = q ? (shown + ' of ' + items.length + ' matching') : (items.length + ' Suno-only records');
  });
})();
