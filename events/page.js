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

  // Upcoming soonest first, then past most recent first.
  var grid = cards[0].parentNode;
  cards.sort(function (a, b) {
    var pa = isPast(a), pb = isPast(b);
    if (pa !== pb) return pa ? 1 : -1;
    return pa ? b.dataset.start.localeCompare(a.dataset.start) : a.dataset.start.localeCompare(b.dataset.start);
  }).forEach(function (c) { grid.appendChild(c); });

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
  }

  form.querySelector('.event-search').addEventListener('input', function (e) { state.q = e.target.value; apply(); });
  form.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    var row = chip.parentNode;
    state[row.dataset.filter] = chip.dataset.value;
    Array.prototype.forEach.call(row.children, function (b) { b.setAttribute('aria-pressed', String(b === chip)); });
    apply();
  });

  form.hidden = false;
  apply();
})();
