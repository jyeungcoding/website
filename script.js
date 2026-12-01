// Small enhancements: mobile menu, active nav link, footer year.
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

  // ----- Highlight the nav link for the section in view (home page only) -----
  var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="/#"]')) : [];
  var sections = links
    .map(function (a) { return document.getElementById(a.getAttribute('href').slice(2)); })
    .filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '/#' + entry.target.id);
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { observer.observe(s); });
  }

  // ----- Footer year -----
  var year = document.querySelector('.year');
  if (year) year.textContent = new Date().getFullYear();
})();
