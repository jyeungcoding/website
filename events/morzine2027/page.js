// Morzine 2027 trip page: fills the page's own design with text from the events database
// (through /events/guest.js), plus the countdown, the spots ring, the ski-level bar, and who's going.
// Sign-in and the RSVP form come from guest.js. The site bar and section links use /script.js.
(function () {
  var G = window.Guest, ID = 'morzine2027';
  function slot(n) { return document.querySelector('[data-slot="' + n + '"]'); }
  function $(id) { return document.getElementById(id); }
  function showSection(id, on) {
    $(id).hidden = !on;
    var link = document.querySelector('.section-nav a[href="#' + id + '"]');
    if (link) link.hidden = !on;
  }

  // Itinerary photos, in the order of the days in the Sheet. Credits are in the footer.
  var PHOTOS = [
    ['fri.jpg', 'An easyJet plane on the runway at Geneva Airport'],
    ['sat.jpg', 'Les Gets in the snow at dusk'],
    ['piste.jpg', 'A freshly groomed piste below a snowy peak in the Portes du Soleil'],
    ['sun.jpg', 'Avoriaz ski resort under fresh snow'],
    ['home.jpg', 'Sunset over the runway at Geneva Airport']
  ];

  // Guests who still have their personal code saved from the old version of this page carry on with it.
  var OLD = 'morzine2027-invite';
  try {
    var old = localStorage.getItem(OLD);
    if (old && G.key()) localStorage.removeItem(OLD);
    else if (old && !G.invite()) G.useInvite(old);
  } catch (e) { /* storage blocked */ }

  // ---- Countdown ----
  function countdown(start) { $('count').textContent = G.daysUntil(start || '2027-03-12'); }
  countdown();

  // ---- Spots: the ring at the top and the bar in the RSVP section ----
  var C = 2 * Math.PI * 52, fill = $('ring-fill');
  fill.style.strokeDasharray = C;
  // Visitors who aren't invited see "Limited spots" (or "Full"), not the count.
  // `waitlist`: the event keeps a waitlist (the Sheet's `waitlist` tick; only invited guests are told). If it
  // doesn't, or the visitor isn't told, "Full" says nothing about a waitlist.
  function renderSpots(s, waitlist) {
    s = s || {};
    var counts = !!s.capacity, full = !!s.full, total = s.capacity || 0, taken = Math.min(s.taken || 0, total);
    fill.style.strokeDashoffset = counts ? C * (1 - taken / total) : full ? 0 : C * 0.35;
    var num = $('ring-num'), sub = $('ring-sub');
    num.hidden = !(counts || full);
    num.textContent = full ? 'Full' : s.left;
    num.classList.toggle('small', full);
    sub.classList.toggle('solo', !(counts || full));
    G.clear(sub);
    var lines = full ? (waitlist ? ['Waitlist', 'open'] : ['All spots', 'taken']) : counts ? ['of ' + total + ' spots', 'left'] : ['Limited', 'spots'];
    sub.appendChild(document.createTextNode(lines[0])); sub.appendChild(G.el('br')); sub.appendChild(document.createTextNode(lines[1]));
    $('ring').setAttribute('aria-label', full ? 'All spots taken' : counts ? s.left + ' of ' + total + ' spots left' : 'Limited spots');
    if (!counts) return;
    slot('places').textContent = full ? 'All ' + total + ' spots are taken.' + (waitlist ? ' Join the waitlist and I’ll let you know if one opens up.' : '')
      : s.left === 1 ? 'Only 1 of ' + total + ' spots left.' : s.left + ' of ' + total + ' spots left.';
    var meter = G.clear($('meter'));
    for (var i = 0; i < total; i++) meter.appendChild(G.el('i', i < taken ? 'on' : ''));
  }
  renderSpots(null);
  // Only invited guests get `rules`; the script keeps a waitlist unless the event's `waitlist` is unticked.
  function hasWaitlist(r) { return !!(r && r.rules) && r.rules.waitlist !== false; }

  // ---- Ski levels of everyone going (counts only); colours come from page.css ----
  var SHADES = ['lv-beg', 'lv-int', 'lv-adv'];
  function renderLevels(r) {
    var q = (r.questions || []).filter(function (x) { return x.show_totals; })[0];
    var counts = q && r.question_totals && r.question_totals[q.id];
    var total = 0;
    if (counts) Object.keys(counts).forEach(function (k) { total += counts[k]; });
    $('levels').hidden = !total;
    if (!total) return;
    slot('levels-title').textContent = q.label + 's';
    var bar = G.clear($('lv-bar')), key = G.clear($('lv-key'));
    q.options.forEach(function (o, i) {
      var n = counts[o] || 0, cls = SHADES[i % SHADES.length];
      if (n) { var seg = G.el('i', cls); seg.style.flex = n; bar.appendChild(seg); }
      var li = G.el('li'), label = G.el('span');
      label.appendChild(G.el('i', cls)); label.appendChild(document.createTextNode(o));
      li.appendChild(label); li.appendChild(G.el('b', '', String(n))); key.appendChild(li);
    });
  }

  // ---- Header and facts ----
  function renderHeader(r) {
    var kicker = G.row(r, 'header', 'Kicker'), greeting = G.row(r, 'header', 'Greeting'), intro = G.row(r, 'header', 'Intro');
    if (kicker) slot('kicker').textContent = kicker.text;
    // The greeting ("Hi Sam, you’re invited to the Alps.") is only for signed-in, invited guests.
    var invited = !!(r.viewer && r.viewer.invited);
    var hello = invited ? (greeting ? greeting.text : 'Hi, you’re invited to the Alps.').replace(/^Hi\b/, 'Hi ' + r.viewer.name) : '';
    slot('greeting').textContent = hello; slot('greeting').hidden = !hello;
    if (intro) G.text(slot('intro'), intro.text);
    var facts = G.rows(r, 'facts');
    if (facts.length) {
      var f = G.clear(slot('facts'));
      facts.forEach(function (d) {
        var w = G.el('div'); w.appendChild(G.el('span', 'label', d.label)); w.appendChild(G.el('b', '', d.value || d.text)); f.appendChild(w);
      });
    }
    countdown(r.event.start);
  }

  // ---- Trip details: flights, stay, and costs ----
  function cardTitle(text) { return G.el('h3', 'card-title', text); }
  function flights(r) {
    var gs = G.groups(G.rows(r, 'flights'));
    if (!gs.length) return null;
    var card = G.el('div', 'card flights'), legs = G.el('div', 'legs');
    gs.forEach(function (g) {
      if (!g.group) { if (g.head) card.appendChild(cardTitle(g.head.label)); return; }
      var bp = G.el('div', 'bp');
      if (g.head) bp.appendChild(G.el('span', 'label when', g.head.label));
      function place(d, cls) { var w = G.el('div', cls); w.appendChild(G.el('div', 'iata', d.value)); w.appendChild(G.el('div', 'city', d.text)); return w; }
      g.items.forEach(function (d) {
        if (d.label === 'From') { bp.appendChild(place(d, '')); bp.appendChild(G.el('div', 'plane', '✈')); }
        else if (d.label === 'To') bp.appendChild(place(d, 'r'));
        else {
          var row = G.el('div', 'row'), a = G.el('span', '', d.label + ' '), b = G.el('span');
          a.appendChild(G.el('b', '', d.text));
          String(d.value).split(' → ').forEach(function (t, i) { if (i) b.appendChild(document.createTextNode(' → ')); b.appendChild(G.el('b', '', t)); });
          row.appendChild(a); row.appendChild(b); bp.appendChild(row);
        }
      });
      legs.appendChild(bp);
    });
    card.appendChild(legs);
    return card;
  }
  function stay(r) {
    var g = G.groups(G.rows(r, 'stay'))[0];
    if (!g) return null;
    var card = G.el('div', 'card stay');
    card.appendChild(cardTitle(g.head ? g.head.label : 'Where we’re staying'));
    var photo = G.el('div', 'stay-photo'), img = G.el('img');
    img.src = '/events/morzine2027/img/chalet.jpg'; img.loading = 'lazy';
    img.alt = 'The chalet’s open-plan living room, with a long dining table, wooden beams, and a wood-burning stove';
    photo.appendChild(img); card.appendChild(photo);
    var body = G.el('div', 'stay-body');
    if (g.head && g.head.text) body.appendChild(G.el('p', 'stay-name', g.head.text));
    var facts = G.el('div', 'stay-facts');
    g.items.forEach(function (d) {
      if (d.value) { var w = G.el('div'); w.appendChild(G.el('span', 'label', d.label)); w.appendChild(G.el('b', '', d.value)); facts.appendChild(w); }
    });
    if (facts.children.length) body.appendChild(facts);
    g.items.forEach(function (d) {
      if (d.value) return;
      if (G.safeUrl(d.url)) body.appendChild(G.external(G.el('a', 'link', d.text + ' ↗'), d.url));
      else if (d.label === 'Features') {
        var chips = G.el('div', 'chips');
        d.text.split(/,\s*/).forEach(function (t) { chips.appendChild(G.el('span', '', t)); });
        body.appendChild(chips);
      } else body.appendChild(G.text(G.el('p', 'beds'), d.text));
    });
    card.appendChild(body);
    return card;
  }
  function costs(r) {
    var g = G.groups(G.rows(r, 'costs'))[0];
    if (!g) return null;
    var card = G.el('div', 'card costs');
    card.appendChild(cardTitle(g.head ? g.head.label : 'Estimated cost per person'));
    var tot = G.el('div', 'tot');
    if (g.head) { tot.appendChild(G.el('b', '', g.head.value)); tot.appendChild(G.el('p', '', g.head.text)); }
    card.appendChild(tot);
    var ul = G.el('ul', 'items');
    g.items.forEach(function (d) {
      var li = G.el('li');
      li.appendChild(G.el('span', 'n', d.label)); li.appendChild(G.el('span', 'p', d.value)); li.appendChild(G.text(G.el('span', 'd'), d.text));
      ul.appendChild(li);
    });
    card.appendChild(ul);
    return card;
  }
  function renderDetails(r) {
    var info = G.clear(slot('details'));
    [flights(r), stay(r), costs(r)].forEach(function (c) { if (c) info.appendChild(c); });
    showSection('details', info.children.length > 0);
  }

  // ---- Itinerary ----
  function renderItinerary(r) {
    var days = G.clear(slot('itinerary'));
    G.groups(G.rows(r, 'itinerary')).forEach(function (g, i) {
      var h = g.head || {}, day = G.el('div', 'day'), photo = G.el('div', 'photo');
      if (PHOTOS[i]) { var img = G.el('img'); img.src = '/events/morzine2027/img/' + PHOTOS[i][0]; img.alt = PHOTOS[i][1]; img.loading = 'lazy'; photo.appendChild(img); }
      if (h.label) photo.appendChild(G.el('span', 'tag', h.label));
      day.appendChild(photo);
      var text = G.el('div'), m = /-(\d{2})$/.exec(g.group);
      if (m) text.appendChild(G.el('div', 'dnum', String(+m[1])));
      if (h.value) text.appendChild(G.el('div', 'dname', h.value));
      if (h.text) text.appendChild(G.el('h3', '', h.text));
      var ul = G.el('ul');
      g.items.forEach(function (d) { ul.appendChild(G.text(G.el('li'), d.text)); });
      text.appendChild(ul);
      day.appendChild(text);
      days.appendChild(day);
    });
    showSection('itinerary', days.children.length > 0);
  }

  // ---- Resources ----
  var SVG = 'http://www.w3.org/2000/svg';
  function mapIcon() {
    var span = G.el('span', 'res-icon'), svg = document.createElementNS(SVG, 'svg'), path = document.createElementNS(SVG, 'path');
    span.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    path.setAttribute('d', 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14');
    svg.appendChild(path); span.appendChild(svg);
    return span;
  }
  function renderResources(r) {
    var list = G.rows(r, 'resources');
    if (!list.length) return;
    var res = G.clear(slot('resources'));
    list.forEach(function (d) {
      var url = G.safeUrl(d.url), a = url ? G.external(G.el('a', 'card res-item'), url) : G.el('div', 'card res-item');
      a.appendChild(mapIcon());
      var t = G.el('span', 'res-text');
      t.appendChild(G.el('b', '', d.label));
      if (d.value) t.appendChild(G.el('span', '', d.value));
      a.appendChild(t);
      a.appendChild(G.el('span', 'res-tag', (d.text || 'Link') + (url ? ' ↗' : '')));
      res.appendChild(a);
    });
  }

  // ---- RSVP section ----
  function cta(text) { document.querySelectorAll('[data-cta]').forEach(function (a) { a.hidden = !text; a.textContent = text; }); }
  function renderRsvp(r) {
    var who = slot('who'), box = slot('guest'), info = document.querySelector('.rsvp-info');
    var title = document.querySelector('[data-rsvp-title]');

    // Not signed in, or opened someone's personal invite link: sign in (the panel claims the invite first).
    if (!r.viewer || G.invite()) {
      info.hidden = true; G.clear(who);
      showSection('rsvp', true);
      title.textContent = 'Are you in?';
      cta('RSVP now →'); // the sign-in panel is in the RSVP section it links to
      var m = G.emailSignin() ? 'signin' : 'link'; // redraw if the sign-in mode differs from the saved copy's
      if (box.dataset.mode === m) return; // already showing (e.g. the saved copy rendered first)
      box.dataset.mode = m;
      G.signin(box, {
        title: 'Sign in to see trip details and RSVP',
        intro: 'Open the personal link Justin sent you for the full trip details and to RSVP, or sign in with your email if you’ve signed in before.',
        onDone: function () { box.dataset.mode = ''; load(); },
        onUnavailable: unavailable
      });
      return;
    }
    box.dataset.mode = '';
    // Signed in but not invited: no RSVP section.
    if (!r.viewer.invited) { showSection('rsvp', false); cta(''); return; }

    showSection('rsvp', true);
    info.hidden = false;
    var me = r.rsvp, going = me && me.response === 'yes', waiting = me && me.response === 'waitlist';
    var full = r.spots && r.spots.full, wl = hasWaitlist(r);
    title.textContent = waiting ? 'You’re on the waitlist' : full && !going && wl ? 'Join the waitlist' : 'Are you in?'; // with no waitlist the box below says "Sorry, we’re full!"
    cta(going ? 'You’re in ✓' : waiting ? 'You’re on the waitlist' : full ? (wl ? 'Join the waitlist →' : 'Full') : 'RSVP now →');

    var intro = G.row(r, 'rsvp', 'Intro'), finalRow = G.row(r, 'rsvp', 'Yes is final');
    G.text(slot('rsvp-intro'), intro ? intro.text : ''); slot('rsvp-intro').hidden = !intro;
    var dl = G.clear(slot('deadlines'));
    G.rows(r, 'rsvp').filter(function (d) { return d.value; }).forEach(function (d) {
      var w = G.el('div'); w.appendChild(G.el('span', '', d.label)); w.appendChild(G.el('b', '', d.value)); dl.appendChild(w);
    });
    dl.hidden = !dl.children.length;
    renderLevels(r);
    slot('going').hidden = !(r.going && G.going(slot('going-list'), r.going));

    G.whoami(who, r.viewer.name, load);
    G.rsvp(box, r, {
      finalNote: finalRow && finalRow.text,
      goingTitle: function (name) { return 'Can’t wait to see you in Morzine, ' + name + '!'; },
      goingNote: 'I’ll be in touch with more details.',
      onSaved: load, onSignedOut: load
    });
  }

  function render(r) {
    renderHeader(r);
    renderSpots(r.spots, hasWaitlist(r));
    renderDetails(r);
    renderItinerary(r);
    renderResources(r);
    renderRsvp(r);
  }

  // ---- Loading: the saved copy first, then always the latest ----
  function unavailable() {
    var box = slot('guest');
    box.dataset.mode = '';
    G.clear(slot('who'));
    G.notice(box, G.UNAVAILABLE.title, G.UNAVAILABLE.text);
    cta('RSVP now →');
  }
  function load() {
    var sent = G.key();
    G.call('event', { id: ID, key: sent }).then(function (r) {
      if (!r.ok && r.error === 'signed_out') return load();
      if (G.key() !== sent) return; // signed in or out meanwhile: a newer request is on its way
      if (!r.ok) throw new Error(r.error);
      if (G.key() && !r.viewer) G.forget(); // the browser key has expired
      if (G.key()) { try { localStorage.removeItem(OLD); } catch (e) { /* blocked */ } }
      G.cache('event:' + ID, r);
      render(r);
    }).catch(unavailable);
  }
  var saved = G.cached('event:' + ID);
  if (saved) render(saved);
  load();
})();
