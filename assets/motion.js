(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealSelectors = [
    '.hero-copy', '.hero-panel', '.page-head', '.run-visual', '.help-visual',
    '.section-head', '.stage', '.engine-card', '.result-card', '.output',
    '.runtime-item', '.step', '.doc-section', '.option', '.summary', '.cta-band'
  ].join(',');

  var items = Array.prototype.slice.call(document.querySelectorAll(revealSelectors));

  if ('IntersectionObserver' in window && !reduce) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = el.parentElement
          ? Array.prototype.slice.call(el.parentElement.children)
          : [];
        var index = siblings.indexOf(el);
        if (index > 0) el.style.animationDelay = Math.min(index, 6) * 40 + 'ms';
        el.classList.add('is-revealed');
        observer.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

    items.forEach(function (el) { observer.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-revealed'); });
  }

  initPipeline();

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

  function initPipeline() {
    var svg = document.querySelector('.hero-graph');
    if (!svg || reduce) return;
    var path = svg.querySelector('.pipe-path');
    var progress = svg.querySelector('.pipe-progress');
    var dot = svg.querySelector('.pipe-dot');
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('.pipe-node'));
    var labels = Array.prototype.slice.call(svg.querySelectorAll('.pipe-label'));
    var caption = document.querySelector('.page-home .hero-visual-caption');
    if (!path || !progress || !dot || !nodes.length || !path.getTotalLength) return;

    var total = path.getTotalLength();
    var samples = 240;
    var nodeLengths = nodes.map(function (node) {
      var cx = parseFloat(node.getAttribute('cx')) || 0;
      var cy = parseFloat(node.getAttribute('cy')) || 0;
      var best = 0;
      var bestDist = Infinity;
      for (var i = 0; i <= samples; i += 1) {
        var len = total * i / samples;
        var point = path.getPointAtLength(len);
        var dx = point.x - cx;
        var dy = point.y - cy;
        var dist = dx * dx + dy * dy;
        if (dist < bestDist) { bestDist = dist; best = len; }
      }
      return best;
    });
    nodeLengths.sort(function (a, b) { return a - b; });

    progress.style.strokeDasharray = total + ' ' + total;
    progress.style.strokeDashoffset = String(total);
    var startPoint = path.getPointAtLength(0);
    dot.setAttribute('cx', startPoint.x);
    dot.setAttribute('cy', startPoint.y);

    var names = [
      ['注释', 'ANNOTATE'], ['草稿', 'DRAFTS'], ['组装', 'ASSEMBLE'], ['增补', 'AUGMENT'],
      ['后处理', 'POSTPROCESS'], ['平衡', 'BALANCE'], ['报告', 'REPORT'],
      ['参数预测', 'KCAT'], ['酶约束', 'ECMODEL']
    ];
    var STAGE_MS = 850;
    var HOLD_MS = 900;
    var cycle = STAGE_MS * nodes.length + HOLD_MS;
    var started = null;
    var active = -1;

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function setStage(stage) {
      if (stage === active) return;
      active = stage;
      nodes.forEach(function (node, i) {
        node.classList.toggle('is-active', i === stage);
        node.classList.toggle('is-visited', i < stage);
      });
      labels.forEach(function (label, i) {
        label.classList.toggle('is-active', i === stage);
        label.classList.toggle('is-visited', i < stage);
      });
      if (caption) {
        var name = names[stage] || ['', ''];
        caption.textContent = pad(stage + 1) + ' / ' + pad(nodes.length) + ' · ' + name[0] + ' ' + name[1];
      }
    }

    function frame(now) {
      if (started === null) started = now;
      var local = (now - started) % cycle;
      var stage = Math.min(nodes.length - 1, Math.floor(local / STAGE_MS));
      var stageT = Math.min(1, (local - stage * STAGE_MS) / STAGE_MS);
      var from = nodeLengths[stage];
      var to = nodeLengths[Math.min(stage + 1, nodes.length - 1)];
      var len = from + (to - from) * stageT;
      var point = path.getPointAtLength(len);
      dot.setAttribute('cx', point.x);
      dot.setAttribute('cy', point.y);
      progress.style.strokeDashoffset = String(total - len);
      setStage(stage);
      window.requestAnimationFrame(frame);
    }

    svg.classList.add('is-animated');
    window.requestAnimationFrame(frame);
  }
})();
