(function () {
  'use strict';

  var el = document.querySelector('[data-map]');
  if (!el) return;

  var lat = parseFloat(el.getAttribute('data-lat'));
  var lon = parseFloat(el.getAttribute('data-lon'));
  var zooms = (el.getAttribute('data-zooms') || '17').split(',').map(Number).filter(function (n) { return !isNaN(n); });
  if (!isFinite(lat) || !isFinite(lon) || !zooms.length) return;

  var TS = 256;
  var R = parseInt(el.getAttribute('data-radius') || '3', 10);
  var SPAN = R * 2 + 1;
  var canvas = el.querySelector('[data-canvas]');
  var layer = el.querySelector('[data-layer]');
  var cta = el.querySelector('.map-cta');
  if (!canvas || !layer) return;

  var zi = Math.min(1, zooms.length - 1);
  var offX = 0, offY = 0, minOffX = 0, minOffY = 0, size = 0;
  var moved = 0;
  var loaded = 0, total = 0;

  function project(z) {
    var scale = TS * Math.pow(2, z);
    var x = ((lon + 180) / 360) * scale;
    var rad = (lat * Math.PI) / 180;
    var y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * scale;
    return { x: x, y: y };
  }

  function clamp() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    minOffX = Math.min(0, w - size);
    minOffY = Math.min(0, h - size);
    if (offX > 0) offX = 0;
    if (offX < minOffX) offX = minOffX;
    if (offY > 0) offY = 0;
    if (offY < minOffY) offY = minOffY;
  }

  function apply() {
    layer.style.transform = 'translate3d(' + offX + 'px,' + offY + 'px,0)';
  }

  function setup(keepCenter) {
    var z = zooms[zi];
    var p = project(z);
    var cx = Math.floor(p.x / TS);
    var cy = Math.floor(p.y / TS);
    var minTx = cx - R;
    var minTy = cy - R;
    var prevSize = size;
    size = SPAN * TS;

    var relX = keepCenter && prevSize ? (canvas.clientWidth / 2 - offX) / prevSize : 0.5;
    var relY = keepCenter && prevSize ? (canvas.clientHeight / 2 - offY) / prevSize : 0.5;

    layer.style.width = size + 'px';
    layer.style.height = size + 'px';
    layer.innerHTML = '';
    loaded = 0;

    var frag = document.createDocumentFragment();
    var queue = [];
    for (var dx = 0; dx < SPAN; dx++) {
      for (var dy = 0; dy < SPAN; dy++) {
        var img = new Image(TS, TS);
        img.className = 'map-tile';
        img.alt = '';
        img.draggable = false;
        img.decoding = 'async';
        img.dataset.src = 'img/tiles/' + z + '/' + (minTx + dx) + '_' + (minTy + dy) + '.png';
        img.style.left = dx * TS + 'px';
        img.style.top = dy * TS + 'px';
        queue.push(img);
        frag.appendChild(img);
      }
    }
    total = queue.length;

    // Грузим тайлы небольшими порциями: сервер предпросмотра не любит 49 запросов сразу
    var next = 0, active = 0;
    function pump() {
      while (active < 6 && next < queue.length) {
        start(queue[next++]);
      }
    }
    function start(img) {
      active++;
      var tries = 0;
      function done(ok) {
        active--;
        if (ok) {
          loaded++;
          img.classList.add('is-loaded');
          if (loaded >= total) el.classList.add('is-ready');
        } else {
          img.classList.add('is-missing');
        }
        pump();
      }
      function attempt() {
        var src = img.dataset.src + (tries ? '?r=' + tries : '');
        img.onload = function () { done(true); };
        img.onerror = function () {
          tries++;
          if (tries < 2) { attempt(); } else { done(false); }
        };
        img.src = src;
      }
      attempt();
    }
    pump();

    var pin = document.createElement('div');
    pin.className = 'map-pin';
    pin.style.left = (p.x - minTx * TS) + 'px';
    pin.style.top = (p.y - minTy * TS) + 'px';
    frag.appendChild(pin);
    layer.appendChild(frag);

    if (keepCenter) {
      offX = canvas.clientWidth / 2 - relX * size;
      offY = canvas.clientHeight / 2 - relY * size;
    } else {
      offX = canvas.clientWidth / 2 - (p.x - minTx * TS);
      offY = canvas.clientHeight / 2 - (p.y - minTy * TS);
    }
    clamp();
    apply();
  }

  function zoomBy(dir) {
    var next = zi + dir;
    if (next < 0 || next >= zooms.length) return;
    zi = next;
    setup(true);
  }

  var pointers = {};
  var pinchStart = 0;
  var dragging = false;
  var startX = 0, startY = 0, baseX = 0, baseY = 0;

  function countPointers() {
    return Object.keys(pointers).length;
  }

  function dist() {
    var keys = Object.keys(pointers);
    var a = pointers[keys[0]], b = pointers[keys[1]];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  canvas.addEventListener('pointerdown', function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); } catch (err) {}
    if (countPointers() === 2) {
      pinchStart = dist();
      dragging = false;
      return;
    }
    dragging = true;
    moved = 0;
    startX = e.clientX;
    startY = e.clientY;
    baseX = offX;
    baseY = offY;
    canvas.classList.add('is-drag');
  });

  canvas.addEventListener('pointermove', function (e) {
    if (pointers[e.pointerId]) {
      pointers[e.pointerId].x = e.clientX;
      pointers[e.pointerId].y = e.clientY;
    }

    if (countPointers() >= 2 && pinchStart > 0) {
      var d = dist();
      var ratio = d / pinchStart;
      if (ratio > 1.45 || ratio < 0.68) {
        zoomBy(ratio > 1 ? 1 : -1);
        pinchStart = d;
      }
      return;
    }

    if (!dragging) return;
    var dx = e.clientX - startX;
    var dy = e.clientY - startY;
    moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    offX = baseX + dx;
    offY = baseY + dy;
    clamp();
    apply();
  });

  function release(e) {
    if (pointers[e.pointerId]) delete pointers[e.pointerId];
    if (countPointers() < 2) pinchStart = 0;
    if (!countPointers()) {
      dragging = false;
      canvas.classList.remove('is-drag');
    }
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', function (e) {
    if (e.buttons === 0) release(e);
  });

  canvas.addEventListener('click', function (e) {
    if (moved > 8 && cta && cta.contains(e.target)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  canvas.addEventListener('dblclick', function (e) {
    if (cta && cta.contains(e.target)) return;
    zoomBy(1);
  });

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    zoomBy(e.deltaY > 0 ? -1 : 1);
  }, { passive: false });

  if (zooms.length < 2) {
    var ui = el.querySelector('.map-ui');
    if (ui) ui.style.display = 'none';
  }

  Array.prototype.forEach.call(el.querySelectorAll('[data-zoom]'), function (btn) {
    btn.addEventListener('click', function () {
      zoomBy(btn.getAttribute('data-zoom') === 'in' ? 1 : -1);
    });
  });

  el.setAttribute('tabindex', '0');
  el.addEventListener('keydown', function (e) {
    var step = 90;
    if (e.key === 'ArrowLeft') { offX += step; }
    else if (e.key === 'ArrowRight') { offX -= step; }
    else if (e.key === 'ArrowUp') { offY += step; }
    else if (e.key === 'ArrowDown') { offY -= step; }
    else if (e.key === '+' || e.key === '=') { zoomBy(1); e.preventDefault(); return; }
    else if (e.key === '-') { zoomBy(-1); e.preventDefault(); return; }
    else return;
    e.preventDefault();
    clamp();
    apply();
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      clamp();
      apply();
    }, 120);
  });

  if (canvas.clientWidth && canvas.clientHeight) setup(false);
  else window.addEventListener('load', function () { setup(false); });
})();
