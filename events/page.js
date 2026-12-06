// Events page: cards from the events database (through /events/guest.js), sign-in, and the filters
// (search, type, when, and Invited). Filters are saved in the address, e.g. /events/?type=holiday&when=past&q=ski,
// so a filtered view can be shared. Defaults are left out of the address.
(function () {
  var G = window.Guest;
  var grid = document.querySelector('.event-cards');
  var empty = document.querySelector('.event-empty');
  var status = document.querySelector('.event-status');
  var filters = document.querySelector('.event-filters');
  var search = document.querySelector('.event-search');
  var bar = document.querySelector('.guest-bar');
  var panel = document.querySelector('.guest-panel');
  var typeRow = document.querySelector('[data-filter="type"]');
  var invitedRow = document.querySelector('[data-filter="invited"]');
  var cards = [];

  var state = { type: 'all', when: 'all', invited: 'all', q: '' };
  var url = new URLSearchParams(location.search);
  ['type', 'when', 'invited'].forEach(function (k) { if (url.get(k)) state[k] = url.get(k).toLowerCase(); });
  state.q = url.get('q') || '';

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // ---- Cards ----
  function card(e) {
    var a = G.el('a', 'card event-card');
    a.href = e.href;
    a.dataset.type = (e.type || 'Other').toLowerCase();
    a.dataset.start = e.start; a.dataset.end = e.end || e.start;
    a.dataset.invited = e.invited ? 'yes' : '';
    var img = G.el('img', 'event-thumb');
    img.alt = ''; img.width = 800; img.height = 500; img.loading = 'lazy';
    img.src = '/events/img/' + encodeURIComponent(pageId(e)) + '.jpg';
    img.addEventListener('error', function () { if (img.src.indexOf('default.jpg') < 0) img.src = '/events/img/default.jpg'; });
    a.appendChild(img);
    var body = G.el('div', 'event-body');
    body.appendChild(G.el('p', 'card-k', [e.type, G.dates(e.start, e.end)].filter(Boolean).join(' · ')));
    body.appendChild(G.el('p', 'card-h', e.title));
    if (e.description) body.appendChild(G.el('p', 'event-desc', e.description));
    if (e.invited) body.appendChild(G.el('p', 'event-badge', e.going ? 'You’re going' : 'You’re invited'));
    a.appendChild(body);
    a.searchText = [e.title, e.type, e.location, e.description].join(' ').toLowerCase();
    return a;
  }

  // An event can share another event's custom page (e.g. the club part of a night out, with its own RSVP and spots).
  // It then shows as one card: the page's own event, with the badges of both. Thumbnails follow the page.
  function pageId(e) { var m = /^\/events\/([^\/?#]+)\/$/.exec(e.href || ''); return m && m[1] !== 'e' ? decodeURIComponent(m[1]) : e.id; }
  function merge(list) {
    var by = {};
    list.forEach(function (e) { by[e.id] = e; });
    return list.filter(function (e) {
      var main = pageId(e) !== e.id && by[pageId(e)];
      if (!main) return true;
      main.invited = main.invited || e.invited;
      main.going = main.going || e.going;
      return false;
    });
  }

  function render(reply) {
    G.clear(grid);
    grid.removeAttribute('aria-busy');
    reply = Object.assign({}, reply, { events: merge((reply.events || []).map(function (e) { return Object.assign({}, e); })) });
    cards = (reply.events || []).slice().sort(function (a, b) { return a.start < b.start ? 1 : a.start > b.start ? -1 : 0; }).map(card);
    cards.forEach(function (c) { grid.appendChild(c); });

    // Type chips from the events' types.
    Array.prototype.slice.call(typeRow.querySelectorAll('.chip')).slice(1).forEach(function (c) { c.remove(); });
    var types = [];
    (reply.events || []).forEach(function (e) { var t = e.type || 'Other'; if (types.indexOf(t) < 0) types.push(t); });
    types.sort().forEach(function (t) {
      var b = G.el('button', 'chip', t); b.type = 'button'; b.dataset.value = t.toLowerCase(); b.setAttribute('aria-pressed', 'false');
      typeRow.appendChild(b);
    });
    invitedRow.hidden = !reply.signed_in;
    if (!reply.signed_in && state.invited !== 'all') state.invited = 'all';
    filters.hidden = !cards.length;
    if (!cards.length) { empty.textContent = 'No events yet.'; empty.hidden = false; } else empty.textContent = 'No events match.';
    apply(false);
    renderBar(reply);
  }

  // ---- Filters ----
  function apply(save) {
    var now = today(), shown = 0, q = state.q.trim().toLowerCase();
    ['type', 'when', 'invited'].forEach(function (k) {
      var row = document.querySelector('[data-filter="' + k + '"]');
      var chips = row.querySelectorAll('.chip'), found = false;
      chips.forEach(function (c) { var on = c.dataset.value === state[k]; found = found || on; c.setAttribute('aria-pressed', String(on)); });
      if (!found) { state[k] = 'all'; chips[0].setAttribute('aria-pressed', 'true'); }
    });
    cards.forEach(function (c) {
      var past = c.dataset.end < now;
      var ok = (state.type === 'all' || c.dataset.type === state.type) &&
        (state.when === 'all' || (state.when === 'past') === past) &&
        (state.invited === 'all' || c.dataset.invited === 'yes') &&
        (!q || c.searchText.indexOf(q) >= 0);
      c.hidden = !ok;
      if (ok) shown++;
    });
    if (cards.length) empty.hidden = shown > 0;
    if (save) {
      var p = new URLSearchParams();
      ['type', 'when', 'invited'].forEach(function (k) { if (state[k] !== 'all') p.set(k, state[k]); });
      if (state.q.trim()) p.set('q', state.q.trim());
      var s = p.toString();
      history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
    }
  }
  filters.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    state[chip.parentNode.dataset.filter] = chip.dataset.value;
    apply(true);
  });
  search.value = state.q;
  search.addEventListener('input', function () { state.q = search.value; apply(true); });

  // ---- Sign-in bar ----
  function renderBar(reply) {
    if (!G.configured || reply === null) { bar.hidden = true; return; }
    bar.hidden = false;
    if (reply.signed_in) {
      panel.hidden = true;
      return G.whoami(bar, reply.name, load);
    }
    G.clear(bar);
    if (G.invite()) { bar.hidden = true; return; } // the invite link is being checked in the panel below
    if (!G.emailSignin()) { bar.appendChild(G.el('p', 'g-who', 'Invited to something? Open your personal invite link to see it here.')); return; }
    var p = G.el('p', 'g-who', 'Invited to something? ');
    var b = G.el('button', 'g-link', 'Sign in'); b.type = 'button';
    b.addEventListener('click', openPanel);
    p.appendChild(b);
    p.appendChild(document.createTextNode(' to see your invitations.'));
    bar.appendChild(p);
  }
  function openPanel() {
    panel.hidden = false;
    G.signin(panel, {
      title: 'Sign in to see your invitations',
      intro: 'Enter the email you signed in with before. I’ll send you a code.',
      onDone: function () { panel.hidden = true; load(); },
      onUnavailable: unavailable
    });
    var input = panel.querySelector('input');
    if (input) input.focus();
  }

  // ---- Loading ----
  function unavailable() {
    panel.hidden = true; bar.hidden = true;
    G.notice(status, G.UNAVAILABLE.title, cards.length ? 'Sign-in is temporarily unavailable, so this list may be out of date. Please try again later.'
      : 'Events are temporarily unavailable. Please try again later.');
    status.hidden = false;
    if (!cards.length) { G.clear(grid); grid.removeAttribute('aria-busy'); }
  }
  function load() {
    var sent = G.key();
    G.call('events', { key: sent }).then(function (r) {
      if (G.key() !== sent) return; // signed in or out meanwhile: a newer request is on its way
      if (!r.ok) throw new Error(r.error);
      if (sent && !r.signed_in) G.forget(); // the browser key has expired
      status.hidden = true;
      G.cache('events', r);
      render(r);
      if (G.invite() && !r.signed_in && panel.hidden) openPanel();
    }).catch(unavailable);
  }

  var saved = G.cached('events');
  if (saved) render(saved);
  if (G.invite() && !(saved && saved.signed_in)) openPanel(); // check the invite link straight away
  load();
})();
