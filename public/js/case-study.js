/* case-study.js — behaviour for the case study template (work/*.html)
 *
 * 1. Play / pause button on every video inside .cs-media and .cs-cover.
 *    Videos autoplay muted and loop; the button toggles them. Videos also
 *    pause while off screen (to save battery) and resume when they come
 *    back — unless the visitor paused them on purpose.
 *    With "reduce motion" turned on, videos start paused.
 *
 * 2. Next article (.cs-next). Clicking it, or scrolling until its title
 *    lines up with where a page title sits, opens data-next-href.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 1. Video play / pause ---------------- */

  // Pause glyph: Figma "basil:pause-solid" (node 812:39230). Play glyph drawn to match.
  var ICONS =
    '<svg class="cs-play__icon-pause" viewBox="0 0 36 36" aria-hidden="true"><path fill="currentColor" d="M22.3167 12.6573C22.6726 12.7882 22.9091 13.1277 22.9091 13.5074V22.4918C22.9091 22.8715 22.6718 23.211 22.3167 23.3419C21.6428 23.5895 20.9027 23.5895 20.2287 23.3419C20.0552 23.2776 19.9055 23.1617 19.7997 23.01C19.6938 22.8582 19.6368 22.6777 19.6364 22.4926V13.5082C19.6364 13.1285 19.8736 12.789 20.2287 12.6573C20.9027 12.4097 21.6428 12.4097 22.3167 12.6573ZM15.7713 12.6573C16.1272 12.7882 16.3636 13.1277 16.3636 13.5074V22.4918C16.3636 22.8715 16.1264 23.211 15.7713 23.3419C15.0973 23.5895 14.3572 23.5895 13.6833 23.3419C13.5098 23.2776 13.3601 23.1617 13.2542 23.01C13.1483 22.8582 13.0914 22.6777 13.0909 22.4926V13.5082C13.0909 13.1285 13.3282 12.789 13.6833 12.6573C14.3572 12.4097 15.0973 12.4097 15.7713 12.6573Z"/></svg>' +
    '<svg class="cs-play__icon-play" viewBox="0 0 36 36" aria-hidden="true"><path fill="currentColor" d="M14.4 13.1c0-1 1.1-1.6 1.9-1.1l7.9 4.9c.8.5.8 1.7 0 2.2l-7.9 4.9c-.8.5-1.9-.1-1.9-1.1z"/></svg>';

  var videos = document.querySelectorAll('.cs-media video, .cs-cover video');

  function setPlaying(video, btn, playing) {
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
  }

  videos.forEach(function (video) {
    var frame = video.parentElement;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cs-play';
    btn.innerHTML = ICONS;
    frame.appendChild(btn);

    video.muted = true;               // required for autoplay on mobile
    video.dataset.userPaused = reduceMotion ? 'true' : 'false';

    // The observer below decides when videos play, so a video further down
    // the page doesn't start before anyone can see it. Without
    // IntersectionObserver support, keep the browser's own autoplay.
    if (reduceMotion || 'IntersectionObserver' in window) {
      video.autoplay = false;
      video.removeAttribute('autoplay');
      video.pause();
    }

    setPlaying(video, btn, !video.paused && !reduceMotion);

    video.addEventListener('play', function () { setPlaying(video, btn, true); });
    video.addEventListener('pause', function () { setPlaying(video, btn, false); });

    btn.addEventListener('click', function () {
      if (video.paused) {
        video.dataset.userPaused = 'false';
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        video.dataset.userPaused = 'true';
        video.pause();
      }
    });
  });

  // Pause off-screen videos, resume on screen (unless paused by the visitor).
  if ('IntersectionObserver' in window && videos.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          if (v.paused && v.dataset.userPaused !== 'true') {
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          }
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.15 });
    videos.forEach(function (v) { io.observe(v); });
  }

  /* ---------------- 2. Next article ---------------- */

  var next = document.querySelector('.cs-next');
  var href = next && next.getAttribute('data-next-href');
  if (!next || !href) return;

  var leaving = false;

  function go() {
    if (leaving) return;
    leaving = true;
    if (reduceMotion) { window.location.href = href; return; }
    document.body.classList.add('is-leaving');
    setTimeout(function () { window.location.href = href; }, 280);
  }

  next.setAttribute('role', 'link');
  next.setAttribute('tabindex', '0');
  next.addEventListener('click', go);
  next.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') go();
  });

  // Advance once the preview's title reaches the spot a page title sits at,
  // so the next page opens with its header in the same place.
  function headerOffset() {
    var pageHeader = document.querySelector('.cs-article > .cs-header');
    var nextHeader = next.querySelector('.cs-header');
    var pagePad = pageHeader ? parseFloat(getComputedStyle(pageHeader).paddingTop) : 105;
    var nextPad = nextHeader ? parseFloat(getComputedStyle(nextHeader).paddingTop) : 59;
    return Math.max(0, pagePad - nextPad);
  }

  var ticking = false;
  function check() {
    ticking = false;
    if (next.getBoundingClientRect().top <= headerOffset()) go();
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(check); }
  }, { passive: true });

  // Coming back with the browser's Back button: undo the fade.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      leaving = false;
      document.body.classList.remove('is-leaving');
    }
  });
})();
