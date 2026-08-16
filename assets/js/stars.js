/* SOLSTICE — hero starfield: drifting, twinkling stars + occasional shooting star */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- starfield ---------- */
  var canvas = document.getElementById('starfield');
  if (canvas) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var stars = [];
    var shots = [];
    var w = 0, h = 0, t = 0;

    var TINTS = ['255,255,255', '186,212,255', '127,211,255', '255,217,138'];

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      var count = Math.round((w * h) / 2600);
      count = Math.max(160, Math.min(count, 900));
      stars = [];
      for (var i = 0; i < count; i++) {
        var depth = Math.random();              // 0 = far, 1 = near
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.35 + depth * 1.5,
          base: 0.25 + depth * 0.55,
          // twinkle
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 2.6,
          // slow parallax drift
          vx: (0.02 + depth * 0.09) * (Math.random() < 0.5 ? -1 : 1),
          vy: (0.01 + depth * 0.04),
          tint: TINTS[(Math.random() * TINTS.length) | 0]
        });
      }
    }

    function spawnShot() {
      shots.push({
        x: Math.random() * w * 0.8,
        y: Math.random() * h * 0.45,
        len: 90 + Math.random() * 150,
        speed: 6 + Math.random() * 5,
        life: 1
      });
    }

    function draw(now) {
      t = now / 1000;
      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];

        s.x += s.vx;
        s.y += s.vy;
        if (s.x < -2) s.x = w + 2; else if (s.x > w + 2) s.x = -2;
        if (s.y > h + 2) { s.y = -2; s.x = Math.random() * w; }

        // twinkle: sine wave, sharpened so some stars blink harder than others
        var tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        var a = s.base * (0.2 + tw * tw * 0.95);

        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + s.tint + ',' + a.toFixed(3) + ')';
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        // glow + cross flare for the brightest few
        if (s.r > 1.35 && tw > 0.82) {
          ctx.beginPath();
          ctx.fillStyle = 'rgba(' + s.tint + ',' + (a * 0.13).toFixed(3) + ')';
          ctx.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(' + s.tint + ',' + (a * 0.35).toFixed(3) + ')';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(s.x - s.r * 4, s.y); ctx.lineTo(s.x + s.r * 4, s.y);
          ctx.moveTo(s.x, s.y - s.r * 4); ctx.lineTo(s.x, s.y + s.r * 4);
          ctx.stroke();
        }
      }

      for (var j = shots.length - 1; j >= 0; j--) {
        var sh = shots[j];
        sh.x += sh.speed * 1.6;
        sh.y += sh.speed * 0.62;
        sh.life -= 0.011;
        if (sh.life <= 0 || sh.x > w + sh.len || sh.y > h + sh.len) { shots.splice(j, 1); continue; }

        var g = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.len * 1.6, sh.y - sh.len * 0.62);
        g.addColorStop(0, 'rgba(220,238,255,' + (sh.life * 0.85).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(127,211,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.len * 1.6, sh.y - sh.len * 0.62);
        ctx.stroke();
      }

      if (Math.random() < 0.0022 && shots.length < 2) spawnShot();

      requestAnimationFrame(draw);
    }

    function drawStatic() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + s.tint + ',' + (s.base * 0.8).toFixed(3) + ')';
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { resize(); if (reduced) drawStatic(); }, 180);
    });

    resize();
    if (reduced) drawStatic(); else requestAnimationFrame(draw);
  }

  /* ---------- sticky nav ---------- */
  var nav = document.getElementById('nav');
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('is-stuck', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- reading progress (prologue page) ---------- */
  var bar = document.getElementById('progress');
  if (bar) {
    var tick = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
    };
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
  }

  /* ---------- reveal on scroll ---------- */
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduced) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.style.transitionDelay = (i * 80) + 'ms';
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }
})();
