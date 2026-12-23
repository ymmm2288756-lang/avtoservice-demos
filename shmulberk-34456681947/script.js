(function () {
  'use strict';

  var pad = function (n) {
    return n < 10 ? '0' + n : String(n);
  };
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

  /* ---------- Catalog: tabs + wheel + service card ---------- */

  var CATALOG = [
    {
      id: 'bake',
      title: 'Выпечка и десерты',
      services: [
        {
          name: 'Вишневый пирог',
          shortName: 'Вишневый пирог',
          description: 'Позиция из меню на Яндекс Картах. Меню давно не обновлялось, поэтому наличие и цену лучше уточнить в кофейне.',
          price: '350 ₽',
          unit: 'за позицию из меню',
          image: 'img/06.jpg'
        },
        {
          name: 'Чизкейк ванильный',
          shortName: 'Чизкейк ванильный',
          description: 'Сладкая позиция из опубликованного меню. Состав и наличие стоит уточнить у «Шмульберка»: меню давно не обновлялось.',
          price: '350 ₽',
          unit: 'за позицию из меню',
          image: 'img/04.jpg'
        }
      ]
    },
    {
      id: 'breakfast',
      title: 'Завтраки',
      services: [
        {
          name: 'Каша манная по-гурьевски',
          shortName: 'Каша манная',
          description: 'Завтрак из меню на Яндекс Картах: манная каша по-гурьевски. Порцию и наличие лучше уточнить заранее.',
          price: '410 ₽',
          unit: 'за позицию из меню',
          image: 'img/02.jpg'
        }
      ]
    },
    {
      id: 'coffee',
      title: 'Кофе',
      services: [
        {
          name: 'Капучино',
          shortName: 'Капучино',
          description: 'Кофе из меню: капучино за 220–320 ₽. Средний счёт по данным Яндекс Карт — 300–1000 ₽.',
          price: '220–320 ₽',
          unit: 'за чашку',
          image: 'img/02.jpg'
        }
      ]
    }
  ];

  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var wheelPane = document.getElementById('wheelPane');
  var wheelList = document.getElementById('wheelList');
  var wheelDial = document.getElementById('wheelDial');
  var wheelPrev = document.getElementById('wheelPrev');
  var wheelNext = document.getElementById('wheelNext');
  var wheelCount = document.getElementById('wheelCount');
  var wheelHint = document.getElementById('wheelHint');
  var cardHost = document.getElementById('serviceCardHost');
  var panel = document.getElementById('servicePanel');

  if (tabs.length && wheelPane && wheelList && wheelDial && wheelPrev && wheelNext && wheelCount && wheelHint && cardHost) {
    var catIndex = 0;
    var itemIndex = 0;
    var wheelOptions = [];

    for (var ti = 0; ti < 72; ti++) {
      var tick = document.createElement('span');
      tick.className = 'wheel-tick' + (ti % 3 === 0 ? ' is-major' : '');
      tick.style.setProperty('--i', ti);
      wheelDial.appendChild(tick);
    }

    var currentCat = function () {
      return CATALOG[catIndex];
    };
    var currentItems = function () {
      return currentCat().services;
    };

    var renderWheelOptions = function () {
      var cat = currentCat();
      wheelList.innerHTML = cat.services.map(function (service, i) {
        return (
          '<div class="wheel-option" role="option" id="opt-' + catIndex + '-' + i + '" aria-selected="false" data-index="' + i + '">' +
            '<span class="wheel-option-num">' + pad(i + 1) + '</span>' +
            '<span class="wheel-option-name">' + service.shortName + '</span>' +
            '<svg class="wheel-option-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</div>'
        );
      }).join('');
      wheelOptions = Array.prototype.slice.call(wheelList.querySelectorAll('.wheel-option'));
      wheelOptions.forEach(function (option, i) {
        option.addEventListener('click', function () {
          selectItem(i);
        });
      });
    };

    var updateWheel = function () {
      var count = currentItems().length;
      wheelOptions.forEach(function (option, i) {
        var offset = i - itemIndex;
        var abs = Math.abs(offset);
        option.style.transform =
          'translate3d(' + (-abs * 28) + 'px, ' + (offset * 92) + 'px, 0) rotate(' + (offset * 4) + 'deg)';
        option.classList.toggle('is-active', offset === 0);
        option.classList.toggle('is-near', abs === 2);
        option.classList.toggle('is-far', abs > 2);
        option.setAttribute('aria-selected', offset === 0 ? 'true' : 'false');
      });
      wheelDial.style.transform = 'rotate(' + (-itemIndex * 24) + 'deg)';
      wheelPrev.disabled = itemIndex <= 0;
      wheelNext.disabled = itemIndex >= count - 1;
      wheelCount.textContent = pad(itemIndex + 1) + ' / ' + pad(count);
      wheelHint.textContent = count === 1 ? 'Одна позиция в этой категории' : 'Прокрутите, чтобы выбрать позицию';
      wheelList.setAttribute('aria-activedescendant', 'opt-' + catIndex + '-' + itemIndex);
    };

    var renderCard = function () {
      var cat = currentCat();
      var item = currentItems()[itemIndex];
      var total = currentItems().length;
      var serviceNumber = pad(itemIndex + 1);
      var catNumber = pad(catIndex + 1);
      cardHost.innerHTML =
        '<article class="service-card">' +
          '<div class="service-visual">' +
            '<div class="service-frame">' +
              '<img src="' + item.image + '" alt="Фото кофейни Шмульберк: атмосфера заведения" width="960" height="1280" loading="lazy" decoding="async">' +
              '<span class="corner corner-tl" aria-hidden="true"></span>' +
              '<span class="corner corner-tr" aria-hidden="true"></span>' +
              '<span class="corner corner-bl" aria-hidden="true"></span>' +
              '<span class="corner corner-br" aria-hidden="true"></span>' +
            '</div>' +
            '<span class="service-mark">Шмульберк / 02.' + catNumber + '</span>' +
          '</div>' +
          '<div class="service-info">' +
            '<div class="service-meta"><span>' + cat.title + '</span><span>' + serviceNumber + ' — ' + pad(total) + '</span></div>' +
            '<h3 class="service-name">' + item.name + '</h3>' +
            '<p class="service-desc">' + item.description + '</p>' +
            '<div class="service-price-row">' +
              '<span class="service-price">' + item.price + '</span>' +
              '<span class="service-unit">' + item.unit + '</span>' +
            '</div>' +
          '</div>' +
        '</article>';
    };

    var selectItem = function (index) {
      var count = currentItems().length;
      var next = clamp(index, 0, count - 1);
      if (next === itemIndex) return;
      itemIndex = next;
      updateWheel();
      renderCard();
    };

    var selectCategory = function (index) {
      catIndex = clamp(index, 0, CATALOG.length - 1);
      itemIndex = 0;
      tabs.forEach(function (tab, i) {
        var active = i === catIndex;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;
      });
      if (panel) panel.setAttribute('aria-labelledby', 'tab-' + currentCat().id);
      renderWheelOptions();
      updateWheel();
      renderCard();
    };

    selectCategory(0);

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        if (i !== catIndex) selectCategory(i);
      });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        tabs[next].focus();
        if (next !== catIndex) selectCategory(next);
      });
    });

    wheelPrev.addEventListener('click', function () {
      selectItem(itemIndex - 1);
    });
    wheelNext.addEventListener('click', function () {
      selectItem(itemIndex + 1);
    });

    wheelList.addEventListener('keydown', function (event) {
      var next = itemIndex;
      var count = currentItems().length;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = itemIndex + 1;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = itemIndex - 1;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = count - 1;
      else return;
      event.preventDefault();
      selectItem(clamp(next, 0, count - 1));
    });

    // Mouse wheel: one item per gesture, hand scrolling back to the page at either end.
    var wheelAcc = 0;
    var wheelLockUntil = 0;
    var wheelResetTimer = 0;
    wheelPane.addEventListener('wheel', function (event) {
      if (event.ctrlKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      wheelAcc += event.deltaY;
      window.clearTimeout(wheelResetTimer);
      wheelResetTimer = window.setTimeout(function () {
        wheelAcc = 0;
      }, 160);

      var count = currentItems().length;
      var dir = wheelAcc > 0 ? 1 : -1;
      var canStep = (dir > 0 && itemIndex < count - 1) || (dir < 0 && itemIndex > 0);
      if (!canStep) return;

      event.preventDefault();
      var now = Date.now();
      if (now < wheelLockUntil) return;
      if (Math.abs(wheelAcc) < 36) return;
      wheelAcc = 0;
      wheelLockUntil = now + 320;
      selectItem(itemIndex + dir);
    }, { passive: false });

    // Swipe / drag: vertical gesture > 32px steps once; mouse and touch handled separately.
    var pointerStart = null;
    var touchStart = null;
    var suppressClick = false;
    var suppressClickTimer = 0;

    var stepFromSwipe = function (dx, dy) {
      if (Math.abs(dy) <= 32 || Math.abs(dy) <= Math.abs(dx)) return false;
      var dir = dy < 0 ? 1 : -1;
      var count = currentItems().length;
      var next = clamp(itemIndex + dir, 0, count - 1);
      if (next === itemIndex) return false;
      suppressClick = true;
      window.clearTimeout(suppressClickTimer);
      suppressClickTimer = window.setTimeout(function () {
        suppressClick = false;
      }, 80);
      selectItem(next);
      return true;
    };

    wheelPane.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'touch') return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pointerStart = { x: event.clientX, y: event.clientY };
    });
    wheelPane.addEventListener('pointerup', function (event) {
      if (!pointerStart) return;
      var dx = event.clientX - pointerStart.x;
      var dy = event.clientY - pointerStart.y;
      pointerStart = null;
      stepFromSwipe(dx, dy);
    });
    wheelPane.addEventListener('pointercancel', function () {
      pointerStart = null;
    });

    wheelPane.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1) {
        touchStart = null;
        return;
      }
      touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    wheelPane.addEventListener('touchend', function (event) {
      if (!touchStart || !event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - touchStart.x;
      var dy = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      stepFromSwipe(dx, dy);
    }, { passive: true });
    wheelPane.addEventListener('touchcancel', function () {
      touchStart = null;
    });

    wheelPane.addEventListener('click', function (event) {
      if (!suppressClick) return;
      suppressClick = false;
      window.clearTimeout(suppressClickTimer);
      event.preventDefault();
      event.stopPropagation();
    }, true);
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
