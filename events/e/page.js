// Standard event page (/events/e/?id=ID): one template for every event without its own page,
// filled from the events database through /events/guest.js. Sections with no rows stay hidden.
(function () {
  var G = window.Guest;
  var id = (new URLSearchParams(location.search).get('id') || '').toLowerCase();
  function slot(name) { return document.querySelector('[data-slot="' + name + '"]'); }
  function showSection(sid, on) {
    document.getElementById(sid).hidden = !on;
    var link = document.querySelector('.section-nav a[href="#' + sid + '"]');
    if (link) link.hidden = !on;
  }
  function dl(node, list) {
    G.clear(node);
    list.forEach(function (d) {
      var wrap = G.el('div');
      wrap.appendChild(G.el('dt', '', d.label));
      var dd = G.el('dd');
      if (d.value) dd.appendChild(G.el('b', '', d.value + (d.text ? ' ' : '')));
      if (d.text) dd.appendChild(G.text(G.el('span'), d.text));
      if (G.safeUrl(d.url)) { dd.appendChild(document.createTextNode(' ')); dd.appendChild(G.external(G.el('a', '', 'Link ↗'), d.url)); }
      wrap.appendChild(dd);
      node.appendChild(wrap);
    });
    node.hidden = !list.length;
    return list.length;
  }

  function render(r) {
    var e = r.event;
    document.title = e.title + ' · Justin Yeung';

    // Header
    var kicker = G.row(r, 'header', 'Kicker'), greeting = G.row(r, 'header', 'Greeting'), intro = G.row(r, 'header', 'Intro');
    slot('kicker').textContent = kicker ? kicker.text : [e.type, G.dates(e.start, e.end), e.location].filter(Boolean).join(' · ');
    slot('title').textContent = e.title;
    var hello = greeting ? greeting.text : '';
    var who = (r.viewer && r.viewer.name) || (!r.viewer && G.inviteName());
    if (who) hello = hello ? hello.replace(/^Hi\b/, 'Hi ' + who) : 'Hi ' + who + ', you’re invited.';
    if (r.viewer && !r.viewer.invited) hello = greeting ? greeting.text.replace(/^Hi\b,?\s*/, '') : '';
    slot('greeting').textContent = hello; slot('greeting').hidden = !hello;
    G.text(slot('intro'), intro ? intro.text : e.description);

    // Photo: the event's thumbnail, if there is one
    var photo = slot('photo');
    photo.onload = function () { photo.hidden = false; };
    photo.onerror = function () { photo.hidden = true; };
    if (photo.getAttribute('src') !== '/events/img/' + encodeURIComponent(e.id) + '.jpg') photo.src = '/events/img/' + encodeURIComponent(e.id) + '.jpg';

    // Facts: the details rows, after the dates and place
    var facts = [{ label: 'Dates', value: G.dates(e.start, e.end) }];
    if (e.location) facts.push({ label: 'Where', value: e.location });
    if (!G.rows(r, 'facts').length && e.start) facts.push({ label: 'Days to go', value: String(G.daysUntil(e.start)) });
    var f = slot('facts'); G.clear(f);
    facts.concat(G.rows(r, 'facts')).forEach(function (d) {
      var w = G.el('div'); w.appendChild(G.el('dt', '', d.label)); w.appendChild(G.el('dd', '', d.value || d.text)); f.appendChild(w);
    });
    f.hidden = false;

    // Itinerary: one block per group; the heading row gives the tag, title, and subtitle
    var days = slot('itinerary'); G.clear(days);
    G.groups(G.rows(r, 'itinerary')).forEach(function (g) {
      var day = G.el('article', 'ev-day'), h = g.head || {};
      if (h.label) day.appendChild(G.el('p', 'card-k', h.label + (h.value ? ' · ' + h.value : '')));
      if (h.text) day.appendChild(G.el('h3', '', h.text));
      var ul = G.el('ul', 'points');
      g.items.forEach(function (d) { ul.appendChild(G.text(G.el('li'), d.text || d.label)); });
      if (ul.children.length) day.appendChild(ul);
      days.appendChild(day);
    });
    showSection('itinerary', days.children.length > 0);

    // Costs: the heading row is the total; the rest are label, price, and note
    var costs = slot('costs'), rowsC = G.rows(r, 'costs'); G.clear(costs);
    var groupsC = G.groups(rowsC);
    groupsC.forEach(function (g) {
      if (g.head) {
        var tot = G.el('p', 'ev-total');
        if (g.head.value) tot.appendChild(G.el('b', '', g.head.value));
        tot.appendChild(G.el('span', '', [g.head.label, g.head.text].filter(Boolean).join('. ')));
        costs.appendChild(tot);
      }
      var list = G.el('dl', 'ev-list'); dl(list, g.items); costs.appendChild(list);
    });
    showSection('costs', rowsC.length > 0);

    showSection('logistics', dl(slot('logistics'), G.rows(r, 'logistics')) > 0);
    showSection('notes', dl(slot('notes'), G.rows(r, 'notes')) > 0);

    // Resources: link cards
    var res = slot('resources'); G.clear(res);
    G.rows(r, 'resources').forEach(function (d) {
      var url = G.safeUrl(d.url);
      var c = url ? G.external(G.el('a', 'card'), url) : G.el('div', 'card');
      if (d.value) c.appendChild(G.el('p', 'card-k', d.value));
      c.appendChild(G.el('p', 'card-h', d.label + (url ? ' ↗' : '')));
      if (d.text) c.appendChild(G.el('p', 'ev-small', d.text));
      res.appendChild(c);
    });
    showSection('resources', res.children.length > 0);

    renderGuest(r);
  }

  // Sign-in prompt, or the RSVP section for invited guests
  function renderGuest(r) {
    var box = slot('guest');
    box.hidden = false;
    // Not signed in, or opened someone's personal invite link: the sign-in panel (it claims the invite first).
    if (!r.viewer || G.invite()) {
      showSection('rsvp', false);
      var m = G.emailSignin() ? 'signin' : 'link'; // redraw if the sign-in mode differs from the saved copy's
      if (box.dataset.mode === m) return; // already showing (e.g. the saved copy rendered first)
      box.dataset.mode = m;
      G.signin(box, { title: 'Sign in to see event details and RSVP', intro: 'Use the email you signed in with before, and I’ll send you a code. Invited? Open the personal link I sent you.',
        onDone: function () { box.dataset.mode = ''; load(); }, onName: function () { render(r); }, onUnavailable: function () { G.notice(box, G.UNAVAILABLE.title, G.UNAVAILABLE.text); } });
      return;
    }
    box.dataset.mode = '';
    G.whoami(box, r.viewer.name, load);
    if (!r.viewer.invited) { showSection('rsvp', false); return; }

    showSection('rsvp', true);
    var intro = G.row(r, 'rsvp', 'Intro');
    G.text(slot('rsvp-intro'), intro ? intro.text : ''); slot('rsvp-intro').hidden = !intro;
    var s = r.spots || {};
    slot('spots').textContent = s.capacity ? (s.full ? 'All ' + s.capacity + ' spots are taken. Join the waitlist and I’ll let you know if one opens up.'
      : s.left === 1 ? 'Only 1 of ' + s.capacity + ' spots left.' : s.left + ' of ' + s.capacity + ' spots left.') : '';
    slot('spots').hidden = !s.capacity;
    var finalRow = G.row(r, 'rsvp', 'Yes is final');
    dl(slot('rsvp-lines'), G.rows(r, 'rsvp').filter(function (d) { return d !== intro && d !== finalRow; }));
    slot('totals').hidden = !(r.going && G.totals(slot('totals'), r.questions, r.question_totals));
    slot('going').hidden = !(r.going && G.going(slot('going-list'), r.going));
    G.rsvp(slot('rsvp-form'), r, { finalNote: finalRow && finalRow.text, onSaved: load, onSignedOut: load });
  }

  function notFound(text) {
    slot('kicker').textContent = 'Events';
    slot('title').textContent = text[0];
    slot('intro').textContent = text[1];
    var a = G.el('a', '', 'See all events'); a.href = '/events/';
    slot('intro').appendChild(document.createTextNode(' ')); slot('intro').appendChild(a);
  }

  function load() {
    if (!id) return notFound(['Event not found', 'This link is missing the event’s name.']);
    var sent = G.key();
    G.call('event', { id: id, key: sent }).then(function (r) {
      if (!r.ok && r.error === 'signed_out') return load();
      if (G.key() !== sent) return; // signed in or out meanwhile: a newer request is on its way
      if (!r.ok) return notFound(['Event not found', G.message(r.error)]);
      if (G.key() && !r.viewer) G.forget();
      G.cache('event:' + id, r);
      render(r);
    }).catch(function () {
      var saved = G.cached('event:' + id);
      if (!saved) return notFound([G.UNAVAILABLE.title, 'This event is temporarily unavailable. Please try again later.']);
      var box = slot('guest'); box.hidden = false;
      box.dataset.mode = '';
      showSection('rsvp', false);
      G.notice(box, G.UNAVAILABLE.title, G.UNAVAILABLE.text);
    });
  }

  var saved = id && G.cached('event:' + id);
  if (saved) render(saved);
  load();
})();
