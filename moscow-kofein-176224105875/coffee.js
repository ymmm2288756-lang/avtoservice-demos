(function () {
  'use strict';

  // Мобильная панель действий появляется, когда главная кнопка героя ушла с экрана,
  // и прячется, когда на экране уже есть другая такая же кнопка (например, в подвале).
  var bar = document.querySelector('.actionbar');
  if (!bar) return;
  var buttons = Array.prototype.slice.call(document.querySelectorAll('main .btn-primary, .site-foot .btn-primary'));
  if (!buttons.length || !('IntersectionObserver' in window)) {
    bar.classList.add('is-visible');
    return;
  }
  var visible = new Set();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    bar.classList.toggle('is-visible', visible.size === 0);
  }, { threshold: 0.35 });
  buttons.forEach(function (b) { io.observe(b); });
})();
