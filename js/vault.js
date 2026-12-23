// The vault shelf: show more, and live filter.
(function () {
  document.addEventListener('click', function (e) {
    var vt = e.target.closest && e.target.closest('[data-vault-toggle]');
    if (vt) {
      e.preventDefault();
      var sec = vt.closest('[data-vault-root]');
      if (!sec) return;
      var expanded = sec.classList.toggle('is-expanded');
      vt.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      vt.textContent = expanded ? 'Show fewer vault records' : 'Show all ' + sec.querySelectorAll('[data-vault-item]').length + ' vault records';
    }
  });

  // live filter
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
    if (countEl) countEl.textContent = q ? (shown + ' of ' + items.length + ' matching') : (items.length + ' vault records');
  });
})();
