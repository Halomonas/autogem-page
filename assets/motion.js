(function () {
  'use strict';

  function init() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var revealSelectors = [
      '.hero-copy', '.hero-panel', '.page-head', '.run-visual', '.help-visual',
      '.section-head', '.stage', '.engine-card', '.result-card', '.output',
      '.runtime-item', '.step', '.doc-section', '.option', '.summary', '.cta-band'
    ].join(',');

    var items = Array.prototype.slice.call(document.querySelectorAll(revealSelectors));

    function showImmediately(el) {
      el.classList.add('is-revealed', 'is-shown');
    }

    if ('IntersectionObserver' in window && !reduce) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var siblings = el.parentElement
            ? Array.prototype.slice.call(el.parentElement.children)
            : [];
          var index = siblings.indexOf(el);
          if (index > 0) el.style.animationDelay = Math.min(index, 6) * 30 + 'ms';
          el.classList.remove('is-pending');
          el.classList.add('is-revealed');
          observer.unobserve(el);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

      // Anything already on screen is shown at once. Hiding it after the first paint and
      // fading it back in reads as a flash on every load, so only content still below the
      // fold waits for the scroll reveal.
      var viewport = window.innerHeight || document.documentElement.clientHeight;
      items.forEach(function (el) {
        if (el.getBoundingClientRect().top < viewport) {
          showImmediately(el);
        } else {
          el.classList.add('is-pending');
          observer.observe(el);
        }
      });
    } else {
      items.forEach(showImmediately);
    }

    var layers = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    var canParallax = !reduce && window.matchMedia &&
      window.matchMedia('(min-width: 901px)').matches && layers.length;

    if (!canParallax) return;

    var ticking = false;

    function update() {
      var viewport = window.innerHeight || document.documentElement.clientHeight;
      layers.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.05;
        var center = rect.top + rect.height / 2;
        var offset = (center - viewport / 2) * speed;
        var clamped = Math.max(-64, Math.min(64, offset));
        el.style.setProperty('--py', Math.round(clamped * 100) / 100 + 'px');
      });
      ticking = false;
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    update();
  }

  // What counts as "on screen" can only be measured once the page is drawn, and the page
  // is held back until its language is applied and its fonts are in.
  var inited = false;
  function start() {
    if (inited) return;
    inited = true;
    init();
  }

  if (window.AG_REVEALED) start();
  else {
    document.addEventListener('ag:revealed', start, { once: true });
    window.addEventListener('load', function () {
      if (!window.AG_REVEALED && !document.documentElement.hasAttribute('data-ag-pending')) start();
    });
  }
})();
