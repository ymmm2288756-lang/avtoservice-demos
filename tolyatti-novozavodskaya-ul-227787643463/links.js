(function () {
  'use strict';

  // Внешние ссылки: пробуем новую вкладку, а если браузер/предпросмотр её блокирует —
  // открываем в текущей, чтобы клик никогда не оставался «мёртвым».
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (a.target !== '_blank') return;

    var href = a.getAttribute('href');
    if (!href || !/^https?:\/\//i.test(href)) return;

    var win = null;
    try {
      win = window.open(href, '_blank');
    } catch (err) {
      win = null;
    }

    if (win && !win.closed) {
      try { win.opener = null; } catch (err) {}
      try { win.focus(); } catch (err) {}
      e.preventDefault();
      return;
    }

    // Новая вкладка запрещена — ведём в текущей.
    e.preventDefault();
    window.location.href = href;
  });
})();
