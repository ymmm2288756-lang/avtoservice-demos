(function () {
  'use strict';

  var clamp = function (v, min, max) {
    return Math.max(min, Math.min(max, v));
  };

  /* ---------- Hero: pinned scene, floating cards, scroll progress ---------- */

  var hero = document.querySelector('.hero');
  if (hero) {
    var heroTitle = hero.querySelector('.hero-title');
    var heroSlogan = hero.querySelector('.hero-slogan');
    var heroProgress = hero.querySelector('.hero-progress');
    var capsuleText = hero.querySelector('[data-capsule]');
    var heroObjects = Array.prototype.slice.call(hero.querySelectorAll('.hero-object'));
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var objectData = heroObjects.map(function (el) {
      return {
        el: el,
        x: parseFloat(el.getAttribute('data-x')) || 0,
        y: parseFloat(el.getAttribute('data-y')) || 0,
        rot: parseFloat(el.getAttribute('data-rot')) || 0,
        op: parseFloat(el.getAttribute('data-op')) || 1
      };
    });
    var heroActive = !reduceMotion.matches;
    var heroTicking = false;
    var capsuleIdle = capsuleText ? capsuleText.textContent : '';

    var resetHeroMotion = function () {
      if (heroTitle) heroTitle.style.transform = '';
      if (heroSlogan) {
        heroSlogan.style.opacity = '';
        heroSlogan.style.visibility = '';
        heroSlogan.style.transform = '';
      }
      if (heroProgress) heroProgress.style.transform = '';
      if (capsuleText) capsuleText.textContent = capsuleIdle;
      objectData.forEach(function (o) {
        o.el.style.transform = '';
        o.el.style.opacity = '';
      });
    };

    var updateHero = function () {
      if (!heroActive) return;
      var rect = hero.getBoundingClientRect();
      var p = clamp(-rect.top / Math.max(1, rect.height - window.innerHeight), 0, 1);
      var vh = window.innerHeight;

      if (heroTitle) {
        heroTitle.style.transform =
          'translate(-50%, calc(-50% - ' + (p * 0.3 * vh).toFixed(1) + 'px)) scale(' + (1 - p * 0.34).toFixed(3) + ')';
      }

      objectData.forEach(function (o) {
        var fade = 1 - clamp((p - 0.45) / 0.35, 0, 1);
        o.el.style.opacity = String(o.op * fade);
        o.el.style.transform =
          'translate(-50%, -50%) translate3d(' +
          (o.x * p * 130).toFixed(2) + 'vw, ' +
          (o.y * p * 75).toFixed(2) + 'vh, 0) scale(' +
          (1 + p * 3.5).toFixed(3) + ') rotate(' +
          (o.rot + p * 12).toFixed(2) + 'deg)';
      });

      var r = clamp((p - 0.4) / 0.35, 0, 1);
      if (heroSlogan) {
        heroSlogan.style.opacity = r.toFixed(3);
        heroSlogan.style.visibility = r === 0 ? 'hidden' : 'visible';
        heroSlogan.style.transform = 'translateY(' + ((1 - r) * 40).toFixed(1) + 'px)';
      }
      if (heroProgress) {
        heroProgress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      if (capsuleText) {
        capsuleText.textContent = p >= 0.5 ? 'Загляните в меню' : capsuleIdle;
      }
    };

    var requestHeroUpdate = function () {
      if (heroTicking) return;
      heroTicking = true;
      window.requestAnimationFrame(function () {
        heroTicking = false;
        updateHero();
      });
    };

    var syncHeroMotion = function () {
      heroActive = !reduceMotion.matches;
      if (heroActive) {
        requestHeroUpdate();
      } else {
        resetHeroMotion();
      }
    };

    window.addEventListener('scroll', requestHeroUpdate, { passive: true });
    window.addEventListener('resize', requestHeroUpdate);
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', syncHeroMotion);
    } else if (reduceMotion.addListener) {
      reduceMotion.addListener(syncHeroMotion);
    }
    syncHeroMotion();
  }

  /* ---------- FAQ: one answer open at a time ---------- */

  var faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));
  if (faqItems.length) {
    var closeAllFaq = function () {
      faqItems.forEach(function (item) {
        item.classList.remove('is-open');
        var btn = item.querySelector('.faq-q');
        var answer = item.querySelector('.faq-a');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        if (answer) answer.hidden = true;
      });
    };

    faqItems.forEach(function (item) {
      var btn = item.querySelector('.faq-q');
      var answer = item.querySelector('.faq-a');
      if (!btn || !answer) return;
      btn.addEventListener('click', function () {
        var wasOpen = item.classList.contains('is-open');
        closeAllFaq();
        if (!wasOpen) {
          item.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          answer.hidden = false;
        }
      });
    });
  }

  /* ---------- Rating bars: fill once when scrolled into view ---------- */

  var ratingBars = document.getElementById('ratingBars');
  if (ratingBars) {
    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var ratingFills = Array.prototype.slice.call(ratingBars.querySelectorAll('.rating-fill'));
    if (!motionQuery.matches && 'IntersectionObserver' in window) {
      ratingFills.forEach(function (fill) {
        var row = fill.closest('.rating-row');
        fill.dataset.target = row ? row.style.getPropertyValue('--val').trim() : '0';
        fill.style.width = '0%';
      });
      var ratingObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          ratingFills.forEach(function (fill, i) {
            window.setTimeout(function () {
              fill.style.width = fill.dataset.target + '%';
            }, i * 55);
          });
          observer.disconnect();
        });
      }, { threshold: 0.2 });
      ratingObserver.observe(ratingBars);
    }
  }
})();
