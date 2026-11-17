/* nav-island.js — floating bottom-left nav (css/nav-island.css).
 *
 * The breadcrumb opens the Menu panel, Contact opens the Contact panel.
 * Only one is open at a time; both grow upward inside the same island.
 * Closes on Escape, on a click outside, or by pressing the same button again.
 */
(function () {
  'use strict';

  var nav = document.querySelector('.nav-island');
  if (!nav) return;

  var OPEN_WIDTH = 328;                       // Figma: open island is 328px wide
  var crumb = nav.querySelector('.ni-crumb');
  var contact = nav.querySelector('.ni-contact');
  var contactLabel = contact.querySelector('.ni-contact__label');
  var panels = {
    menu: document.getElementById(crumb.getAttribute('aria-controls')),
    contact: document.getElementById(contact.getAttribute('aria-controls'))
  };

  var closedWidth = 0;
  function measureClosed() {
    if (nav.classList.contains('is-open')) return;
    nav.style.width = '';
    closedWidth = nav.offsetWidth;
    nav.style.width = closedWidth + 'px';
  }

  function current() { return nav.getAttribute('data-open') || ''; }

  function setOpen(which) {
    var was = current();
    if (which === was) which = '';            // pressing the same button closes

    nav.setAttribute('data-open', which);
    nav.classList.toggle('is-open', !!which);

    crumb.setAttribute('aria-expanded', which === 'menu' ? 'true' : 'false');
    contact.setAttribute('aria-expanded', which === 'contact' ? 'true' : 'false');
    contactLabel.textContent = which === 'contact' ? 'Close' : 'Contact';

    // Show only the chosen panel. When closing, keep the last one visible
    // so it can fold away instead of vanishing.
    if (which) {
      panels.menu.hidden = which !== 'menu';
      panels.contact.hidden = which !== 'contact';
    }

    var target = which ? Math.min(OPEN_WIDTH, window.innerWidth - 32) : closedWidth;
    nav.style.width = target + 'px';
  }

  crumb.addEventListener('click', function () { setOpen('menu'); });
  contact.addEventListener('click', function () { setOpen('contact'); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current()) {
      var focusBack = current() === 'menu' ? crumb : contact;
      setOpen('');
      focusBack.focus();
    }
  });

  document.addEventListener('click', function (e) {
    if (current() && !nav.contains(e.target)) setOpen('');
  });

  /* ---------- Light / dark toggle ----------
   * No saved choice: follow the system setting (CSS handles it).
   * Clicking sets data-theme on <html> to the opposite of what's showing
   * and remembers it. The <head> script re-applies it on the next page. */
  var themeBtn = nav.querySelector('.ni-theme');
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function shownTheme() {
    var set = document.documentElement.getAttribute('data-theme');
    if (set === 'light' || set === 'dark') return set;
    return systemDark.matches ? 'dark' : 'light';
  }

  function labelThemeButton() {
    if (!themeBtn) return;
    themeBtn.setAttribute('aria-label',
      shownTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var nextTheme = shownTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', nextTheme);
      try { localStorage.setItem('theme', nextTheme); } catch (e) {}
      labelThemeButton();
    });
    if (systemDark.addEventListener) systemDark.addEventListener('change', labelThemeButton);
    labelThemeButton();
  }

  // Closed width depends on the font, so measure once it has loaded.
  measureClosed();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureClosed);
  window.addEventListener('resize', function () {
    if (current()) nav.style.width = Math.min(OPEN_WIDTH, window.innerWidth - 32) + 'px';
    else measureClosed();
  });
})();
