// Small enhancements: mobile menu, current page in the site bar, section highlighting, footer year.
// The site works without this file; it only adds polish.
(function () {
  // ----- Mobile menu -----
  var menuBtn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    function setOpen(open) {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    menuBtn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  // ----- Site bar: mark the link for the current page -----
  if (nav) {
    var here = location.pathname.replace(/index\.html$/, '');
    nav.querySelectorAll('a[href^="/"]').forEach(function (a) {
      var href = a.getAttribute('href');
      // The exact page, or a section it contains (e.g. Events on /events/morzine2027/).
      if (href === here || (href !== '/' && here.indexOf(href) === 0)) a.setAttribute('aria-current', 'page');
    });
  }

  // ----- Section links: highlight the section in view -----
  var sectionNav = document.querySelector('.section-nav');
  var links = sectionNav ? Array.prototype.slice.call(sectionNav.querySelectorAll('a[href^="#"]')) : [];
  var sections = links
    .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
    .filter(Boolean);
  function setActive(id) {
    links.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('active', on);
      // On phones the strip scrolls sideways: keep the active link in view.
      if (on && sectionNav.scrollWidth > sectionNav.clientWidth) {
        sectionNav.scrollTo({ left: a.offsetLeft - sectionNav.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
      }
    });
  }
  if (sections.length && 'IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { observer.observe(s); });
    // A short last section may never reach the middle of the screen: at the bottom, highlight it.
    window.addEventListener('scroll', function () {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) setActive(sections[sections.length - 1].id);
    }, { passive: true });
  }

  // ----- Footer year -----
  var year = document.querySelector('.year');
  if (year) year.textContent = new Date().getFullYear();
})();
