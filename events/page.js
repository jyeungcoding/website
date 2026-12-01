/* Events page: search, type and when filters. Without this script every card simply shows. */
(function () {
  var form = document.querySelector('.event-filters');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.event-card'));
  var empty = document.querySelector('.event-empty');
  if (!form || !cards.length) return;

  var today = new Date().toISOString().slice(0, 10);
  var state = { q: '', type: 'all', when: 'all' };

  // Type chips come from the cards themselves, so a new type appears as soon as a card uses it.
  var typeRow = form.querySelector('[data-filter="type"]');
  var types = [];
  cards.forEach(function (c) { if (types.indexOf(c.dataset.type) < 0) types.push(c.dataset.type); });
  types.sort().forEach(function (t) {
    var b = document.createElement('button');
    b.className = 'chip'; b.type = 'button'; b.dataset.value = t; b.textContent = t;
    b.setAttribute('aria-pressed', 'false');
    typeRow.appendChild(b);
  });

  function isPast(c) { return (c.dataset.end || c.dataset.start) < today; }

  // Newest first, by start date.
  var grid = cards[0].parentNode;
  cards.sort(function (a, b) { return b.dataset.start.localeCompare(a.dataset.start); })
    .forEach(function (c) { grid.appendChild(c); });

  // Filters live in the address (e.g. ?type=holiday&when=past&q=ski), so a filtered view can be shared.
  var params = new URLSearchParams(location.search);
  var search = form.querySelector('.event-search');
  state.q = search.value = params.get('q') || '';
  ['type', 'when'].forEach(function (f) {
    var want = (params.get(f) || 'all').toLowerCase();
    var row = form.querySelector('[data-filter="' + f + '"]');
    var chip = Array.prototype.filter.call(row.children, function (b) { return b.dataset.value.toLowerCase() === want; })[0];
    if (chip) select(chip);
  });

  function select(chip) {
    var row = chip.parentNode;
    state[row.dataset.filter] = chip.dataset.value;
    Array.prototype.forEach.call(row.children, function (b) { b.setAttribute('aria-pressed', String(b === chip)); });
  }

  function saveToAddress() {
    var p = new URLSearchParams();
    if (state.type !== 'all') p.set('type', state.type.toLowerCase());
    if (state.when !== 'all') p.set('when', state.when);
    if (state.q.trim()) p.set('q', state.q.trim());
    var qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }

  function apply() {
    var q = state.q.trim().toLowerCase(), shown = 0;
    cards.forEach(function (c) {
      var ok = (state.type === 'all' || c.dataset.type === state.type) &&
        (state.when === 'all' || (state.when === 'past') === isPast(c)) &&
        (!q || c.textContent.toLowerCase().indexOf(q) >= 0);
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
    saveToAddress();
  }

  search.addEventListener('input', function (e) { state.q = e.target.value; apply(); });
  form.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    select(chip);
    apply();
  });

  form.hidden = false;
  apply();
})();
