/* ── Subbi Clothes - Home reviews carousel ──
   Adds prev/next buttons and a progress bar to the scroll-snap list. */
(function () {
  var track = document.getElementById('reviews-track');
  var controls = document.getElementById('reviews-controls');
  var bar = document.getElementById('reviews-progress');
  var prev = document.getElementById('reviews-prev');
  var next = document.getElementById('reviews-next');
  if (!track || !controls) return;

  var LABELS = {
    en: ['Previous reviews', 'Next reviews'],
    es: ['Reseñas anteriores', 'Reseñas siguientes']
  };

  function update() {
    var max = track.scrollWidth - track.clientWidth;
    var x = track.scrollLeft;
    var shown = track.clientWidth / track.scrollWidth;
    prev.disabled = x <= 2;
    next.disabled = x >= max - 2;
    bar.style.width = Math.min(1, shown + (max > 0 ? x / max : 0) * (1 - shown)) * 100 + '%';
  }

  /* Moves by as many whole cards as fit in view */
  function page(dir) {
    var step = track.children[1].offsetLeft - track.children[0].offsetLeft;
    var count = Math.max(1, Math.round(track.clientWidth / step));
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: dir * count * step, behavior: calm ? 'auto' : 'smooth' });
  }

  function label() {
    var l = LABELS[document.documentElement.lang] || LABELS.en;
    prev.setAttribute('aria-label', l[0]);
    next.setAttribute('aria-label', l[1]);
  }

  prev.addEventListener('click', function () { page(-1); });
  next.addEventListener('click', function () { page(1); });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  controls.hidden = false;
  track.classList.add('is-ready');
  label();
  update();
})();
