// New Year's Eve 2026 page: fills the page's design with text from the events database (through /events/guest.js).
// The night is two events in the Sheet, each with its own guests, spots, and RSVP: the boat (nye2026) and the club
// (nye2026-club, whose RSVPs can open later). Both share this page; their rows are merged here, in time order.
// Sign-in and the RSVP forms come from guest.js. The site bar and section links use /script.js.
(function () {
  var G = window.Guest, BOAT = 'nye2026', CLUB = 'nye2026-club', START = '2026-12-31';
  var IMG = '/events/nye2026/img/';
  function slot(n) { return document.querySelector('[data-slot="' + n + '"]'); }
  function parts(n) { return document.querySelectorAll('[data-part="' + n + '"]'); }
  function $(id) { return document.getElementById(id); }
  function showSection(id, on) {
    $(id).hidden = !on;
    var link = document.querySelector('.section-nav a[href="#' + id + '"]');
    if (link) link.hidden = !on;
  }
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Header video: the small file on phones; just the still image for reduced motion ----
  (function () {
    var v = document.querySelector('.hero-video');
    if (!v || still) return;
    v.src = IMG + (window.innerWidth <= 900 ? 'hero-sm.mp4' : 'hero.mp4');
    v.autoplay = true;
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* autoplay refused: the poster stays */ });
  })();

  // ---- Countdown ----
  $('count').textContent = G.daysUntil(START);

  // ---- Spots: the double ring at the top (boat outside, club inside) and the bars in the RSVP section ----
  var R = { boat: 52, club: 39 };
  ['boat', 'club'].forEach(function (k) { $('ring-' + k).style.strokeDasharray = 2 * Math.PI * R[k]; });
  // What a reply says about one event's spots: {state: count|full|open|soon|limited, left, total, taken}.
  function spotsOf(r) {
    if (!r || !r.viewer || !r.viewer.invited) return { state: 'limited' };
    var s = r.spots || {};
    if (r.event.status !== 'open') return { state: 'soon', total: s.capacity || 0, taken: 0 };
    if (s.full) return { state: 'full', total: s.capacity, taken: s.capacity };
    if (s.capacity) return { state: 'count', left: s.left, total: s.capacity, taken: Math.min(s.taken || 0, s.capacity) };
    return { state: 'open', taken: s.taken || 0 };
  }
  function ringArc(k, s) {
    var C = 2 * Math.PI * R[k];
    $('ring-' + k).style.strokeDashoffset = s.state === 'count' ? C * (1 - s.taken / s.total)
      : s.state === 'full' ? 0 : s.state === 'soon' ? C : C * 0.35;
  }
  function renderRing(boat, club) {
    ringArc('boat', boat); ringArc('club', club);
    var txt = G.clear($('ring-txt')), ring = $('ring');
    if (boat.state === 'limited' && club.state === 'limited') {
      var solo = G.el('span', 'solo');
      solo.appendChild(document.createTextNode('Limited')); solo.appendChild(G.el('br')); solo.appendChild(document.createTextNode('spots'));
      txt.appendChild(solo);
      ring.setAttribute('aria-label', 'Limited spots');
      return;
    }
    var label = [];
    [['boat', boat], ['club', club]].forEach(function (p) {
      var s = p[1], v = s.state === 'count' ? String(s.left) : s.state === 'full' ? 'Full' : s.state === 'soon' ? 'Soon' : s.state === 'open' ? 'Open' : '';
      if (!v) return;
      var row = G.el('div', 'ring-row ' + p[0]);
      row.appendChild(G.el('i'));
      row.appendChild(G.el('b', s.state === 'count' ? '' : 'word', v));
      row.appendChild(G.el('span', '', p[0]));
      txt.appendChild(row);
      label.push('The ' + p[0] + ': ' + (s.state === 'count' ? s.left + ' of ' + s.total + ' spots left' : s.state === 'full' ? 'full'
        : s.state === 'soon' ? 'RSVPs open soon' : 'open'));
    });
    ring.setAttribute('aria-label', label.join('; '));
  }
  // The bar for one event: a block per spot for up to 16 spots, otherwise one continuous bar.
  function renderBar(k, s) {
    var meter = G.clear(slot('meter-' + k)), places = slot('places-' + k);
    meter.classList.remove('bar');
    meter.hidden = !s.total;
    if (s.total && s.total <= 16) {
      for (var i = 0; i < s.total; i++) meter.appendChild(G.el('i', i < s.taken ? 'on' : ''));
    } else if (s.total) {
      meter.classList.add('bar');
      var fill = G.el('i', 'on'); fill.style.width = (100 * s.taken / s.total) + '%'; meter.appendChild(fill);
    }
    places.textContent = s.state === 'soon' ? 'RSVPs open soon' + (s.total ? ' · ' + s.total + ' spots' : '') + '.'
      : s.state === 'full' ? 'All ' + s.total + ' spots are taken. Join the waitlist and I’ll let you know if one opens up.'
      : s.state === 'count' ? (s.left === 1 ? 'Only 1 of ' + s.total + ' spots left.' : s.left + ' of ' + s.total + ' spots left.')
      : s.taken ? s.taken + ' going so far.' : 'Open to everyone invited.';
  }
  renderRing({ state: 'limited' }, { state: 'limited' });

  // ---- Header and facts (from the boat event) ----
  // The greeting is only for signed-in guests invited to the boat or the club.
  function nameFor(boat, club) {
    var v = (boat && boat.viewer) || (club && club.viewer);
    if (!v) return '';
    return (boat && boat.viewer && boat.viewer.invited) || (club && club.viewer && club.viewer.invited) ? v.name : '';
  }
  function renderHeader(boat, club) {
    var kicker = G.row(boat, 'header', 'Kicker'), greeting = G.row(boat, 'header', 'Greeting'), intro = G.row(boat, 'header', 'Intro');
    if (kicker) slot('kicker').textContent = kicker.text;
    var name = nameFor(boat, club);
    var hello = name ? (greeting ? greeting.text : 'Hi, you’re invited to celebrate NYE.').replace(/^Hi\b/, 'Hi ' + name) : '';
    slot('greeting').textContent = hello; slot('greeting').hidden = !hello;
    if (intro) G.text(slot('intro'), intro.text);
    var facts = G.rows(boat, 'facts');
    if (facts.length) {
      var f = G.clear(slot('facts'));
      facts.forEach(function (d) {
        var w = G.el('div'); w.appendChild(G.el('span', 'label', d.label)); w.appendChild(G.el('b', '', d.value || d.text)); f.appendChild(w);
      });
    }
  }

  // Both events' rows of one section, the boat's first.
  function both(boat, club, section) { return G.rows(boat, section).concat(G.rows(club, section)); }

  // ---- The night: itinerary groups are times ("21:55"), sorted through midnight ----
  // Media for each part, matched by the label of the group's first row. Credits are in the footer.
  var MEDIA = {
    Meet: ['img', 'pier.jpg', '', 'Steps down to the ferries at the pier in Causeway Bay Typhoon Shelter'],
    Boat: ['img', 'yachts.jpg', '', 'Yachts moored in Causeway Bay Typhoon Shelter'],
    Fireworks: ['img', 'fireworks.jpg', '', 'Fireworks over the yachts in Causeway Bay Typhoon Shelter'],
    Transfer: ['img', 'lkf.jpg', '', 'A bar under the neon Lan Kwai Fong street sign at night'],
    Club: ['img', 'upper.jpg', '', 'The neon sign at the entrance to Upper Hong Kong']
  };
  function minutes(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); if (!m) return 9999; var h = +m[1]; return (h < 12 ? h + 24 : h) * 60 + +m[2]; }
  function clock(t, node) { // "21:55" → 9:55 pm, "01:00" → 1 am
    var m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
    if (!m) return false;
    var h = +m[1], h12 = h % 12 || 12;
    node.appendChild(document.createTextNode(h12 + (m[2] === '00' ? '' : ':' + m[2])));
    node.appendChild(G.el('small', '', h < 12 ? 'am' : 'pm'));
    return true;
  }
  function media(h) {
    var m = MEDIA[h.label], photo = G.el('div', 'photo');
    if (m && m[0] === 'video') {
      var v = G.el('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.poster = IMG + m[2]; v.setAttribute('aria-label', m[3]);
      if (still) v.controls = true; else v.autoplay = true;
      v.src = IMG + m[1];
      photo.appendChild(v);
    } else if (m) {
      var img = G.el('img'); img.src = IMG + m[1]; img.alt = m[3]; img.loading = 'lazy'; photo.appendChild(img);
    }
    if (h.label) photo.appendChild(G.el('span', 'tag', h.label));
    return photo;
  }
  function renderNight(boat, club) {
    var days = G.clear(slot('itinerary'));
    G.groups(both(boat, club, 'itinerary')).sort(function (a, b) { return minutes(a.group) - minutes(b.group); }).forEach(function (g) {
      var h = g.head || {}, day = G.el('div', 'day');
      day.appendChild(media(h));
      var text = G.el('div'), num = G.el('div', 'dnum');
      if (clock(g.group, num)) text.appendChild(num);
      if (h.value) text.appendChild(G.el('div', 'dname', h.value));
      if (h.text) text.appendChild(G.el('h3', '', h.text));
      if (g.items.length) {
        var ul = G.el('ul');
        g.items.forEach(function (d) { ul.appendChild(G.text(G.el('li'), d.text)); });
        text.appendChild(ul);
      }
      day.appendChild(text);
      days.appendChild(day);
    });
    showSection('night', days.children.length > 0);
  }

  // ---- Getting there: a map per place ("lat,lng" or an address in value), with Google Maps and Apple Maps ----
  // Rows in the same group without a value are directions, listed under that place's map.
  function renderMaps(boat, club) {
    var box = G.clear(slot('maps')), list = both(boat, club, 'maps'), dirs = {};
    list.forEach(function (d) {
      if (!String(d.value || '').trim() && d.group) (dirs[d.group] = dirs[d.group] || []).push(d);
    });
    list.forEach(function (d) {
      var where = String(d.value || '').trim();
      if (!where) return;
      var coords = /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(where), q = encodeURIComponent(where.replace(/\s+/g, ''));
      var card = G.el('div', 'card map'), frame = G.el('div', 'map-frame'), iframe = G.el('iframe');
      iframe.src = 'https://www.google.com/maps?q=' + (coords ? q : encodeURIComponent(where)) + '&z=17&output=embed';
      iframe.title = 'Map: ' + d.label; iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer';
      frame.appendChild(iframe); card.appendChild(frame);
      var body = G.el('div', 'map-body');
      body.appendChild(G.el('h3', 'map-name', d.label));
      if (d.text) body.appendChild(G.el('p', 'map-addr', d.text));
      if (d.group && dirs[d.group]) {
        var ul = G.el('ul', 'map-dirs');
        dirs[d.group].forEach(function (x) { ul.appendChild(G.text(G.el('li'), x.text)); });
        body.appendChild(ul);
      }
      var links = G.el('div', 'map-links');
      var google = G.safeUrl(d.url) || 'https://www.google.com/maps/search/?api=1&query=' + (coords ? q : encodeURIComponent(where));
      links.appendChild(G.external(G.el('a', '', 'Google Maps ↗'), google));
      links.appendChild(G.external(G.el('a', '', 'Apple Maps ↗'), coords
        ? 'https://maps.apple.com/?ll=' + q + '&q=' + encodeURIComponent(d.label)
        : 'https://maps.apple.com/?q=' + encodeURIComponent(where)));
      body.appendChild(links); card.appendChild(body);
      box.appendChild(card);
    });
    if (box.children.length) box.appendChild(walks());
    showSection('getting-there', box.children.length > 0);
  }

  // Where the pier is: the walk there, filmed at night and by day: plays only when tapped.
  var WALKS = [
    ['walk-night', 'At night', 'Walking along the waterfront to the pier at night'],
    ['walk-day', 'By day', 'Walking along the waterfront to the pier by day']
  ];
  function walks() {
    var card = G.el('div', 'card walks'), body = G.el('div', 'walks-body'), row = G.el('div', 'walks-row');
    body.appendChild(G.el('h3', 'map-name', 'Pier location'));
    body.appendChild(G.el('p', 'map-addr', 'Along the waterfront of the typhoon shelter, filmed at night and by day.'));
    card.appendChild(body);
    WALKS.forEach(function (w) {
      var fig = G.el('figure'), v = G.el('video');
      v.muted = true; v.playsInline = true; v.controls = true; v.preload = 'none';
      v.poster = IMG + w[0] + '.jpg'; v.src = IMG + w[0] + '.mp4'; v.setAttribute('aria-label', w[2]);
      fig.appendChild(v); fig.appendChild(G.el('figcaption', '', w[1]));
      row.appendChild(fig);
    });
    card.appendChild(row);
    return card;
  }

  // ---- Good to know: the dress code, then costs (the club's total and the boat's items) ----
  function cardTitle(text) { return G.el('h3', 'card-title', text); }
  function renderGood(boat, club) {
    var dress = G.row(boat, 'dress', 'Dress code'), list = both(boat, club, 'costs');
    if (!dress && !list.length) return; // keep the fallback
    var box = G.clear(slot('good'));
    if (dress) {
      var dc = G.el('div', 'card dress'), p = G.text(G.el('p', 'dress-text'), dress.text);
      dc.appendChild(cardTitle(dress.label));
      if (dress.value) p.appendChild(G.el('span', '', dress.value));
      dc.appendChild(p); box.appendChild(dc);
    }
    if (!list.length) return;
    var head = list.filter(function (d) { return d.order === 0; })[0], items = list.filter(function (d) { return d !== head; });
    var card = G.el('div', 'card costs' + (head ? '' : ' items-only'));
    card.appendChild(cardTitle(head ? head.label : 'Costs'));
    if (head) {
      var tot = G.el('div', 'tot');
      tot.appendChild(G.el('b', '', head.value)); tot.appendChild(G.text(G.el('p'), head.text));
      card.appendChild(tot);
    }
    if (!items.length) { card.classList.add('total-only'); box.appendChild(card); return; }
    var ul = G.el('ul', 'items');
    items.forEach(function (d) {
      var li = G.el('li');
      li.appendChild(G.el('span', 'n', d.label)); li.appendChild(G.el('span', 'p', d.value)); li.appendChild(G.text(G.el('span', 'd'), d.text));
      ul.appendChild(li);
    });
    card.appendChild(ul);
    box.appendChild(card);
  }

  // ---- Resources (public rows of both events) ----
  var SVG = 'http://www.w3.org/2000/svg';
  function mapIcon() {
    var span = G.el('span', 'res-icon'), svg = document.createElementNS(SVG, 'svg'), path = document.createElementNS(SVG, 'path');
    span.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    path.setAttribute('d', 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14');
    svg.appendChild(path); span.appendChild(svg);
    return span;
  }
  function renderResources(boat, club) {
    var list = both(boat, club, 'resources');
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

  // ---- RSVP: one form per event the guest is invited to ----
  function cta(text) { document.querySelectorAll('[data-cta]').forEach(function (a) { a.hidden = !text; a.textContent = text; }); }
  function showPart(k, on) { parts(k).forEach(function (n) { n.hidden = !on; }); }
  function renderRsvp(boat, club) {
    var who = slot('who'), box = slot('guest'), info = document.querySelector('.rsvp-info');
    var title = document.querySelector('[data-rsvp-title]');
    var onBoat = !!(boat && boat.viewer && boat.viewer.invited), onClub = !!(club && club.viewer && club.viewer.invited);

    // Not signed in, or opened someone's personal invite link: sign in (the panel claims the invite first).
    if (!boat.viewer || G.invite()) {
      info.hidden = true; G.clear(who); showPart('boat', false); showPart('club', false); box.hidden = false;
      G.clear(slot('form')).hidden = true;
      showSection('rsvp', true);
      title.textContent = 'Are you in?';
      cta('RSVP now →');
      var m = G.emailSignin() ? 'signin' : 'link';
      if (box.dataset.mode === m) return;
      box.dataset.mode = m;
      G.signin(box, {
        title: 'Sign in to see the plan and RSVP',
        intro: 'Open the personal link Justin sent you for the plan and to RSVP, or sign in with your email if you’ve signed in before.',
        onDone: function () { box.dataset.mode = ''; load(); },
        onUnavailable: unavailable
      });
      return;
    }
    box.dataset.mode = ''; G.clear(box); box.hidden = true;
    // Signed in but invited to neither: no RSVP section.
    if (!onBoat && !onClub) { showSection('rsvp', false); cta(''); G.clear(slot('form')).hidden = true; return; }

    showSection('rsvp', true);
    info.hidden = false;
    var going = function (r) { return !!(r && r.rsvp && r.rsvp.response === 'yes'); };
    title.textContent = 'Are you in?';
    cta((onBoat ? going(boat) : going(club)) ? 'You’re in ✓' : 'RSVP now →');

    var intro = G.row(boat, 'rsvp', 'Intro');
    G.text(slot('rsvp-intro'), onBoat && intro ? intro.text : ''); slot('rsvp-intro').hidden = !(onBoat && intro);

    // One form for both parts: each has its own Yes / Yes, plus one / No, and one button saves both.
    var anyGoing = false, list = [];
    [['boat', boat, onBoat, 'The boat'], ['club', club, onClub, 'The club']].forEach(function (p) {
      var k = p[0], r = p[1], on = p[2];
      showPart(k, on);
      var g = slot('going-' + k);
      g.hidden = !(on && r.going && G.going(slot('going-' + k + '-list'), r.going));
      anyGoing = anyGoing || !g.hidden;
      if (!on) return;
      renderBar(k, spotsOf(r));
      var opens = G.row(r, 'rsvp', 'Opens'), finalRow = G.row(r, 'rsvp', 'Yes is final');
      list.push({ reply: r, name: p[3], finalNote: finalRow && finalRow.text,
        closedTitle: k === 'club' ? 'Club RSVPs open soon' : '', closedNote: opens ? opens.text : 'I’ll message you when they do.' });
    });
    slot('form').hidden = false;
    G.rsvpAll(slot('form'), list, {
      goingTitle: function (name, parts) {
        var where = parts.map(function (n) { return n === 'The boat' ? 'on the boat' : 'at the club'; }).join(' and ');
        return 'See you ' + where + ', ' + name + '!';
      },
      goingNote: 'I’ll be in touch with more details.',
      onSaved: load, onSignedOut: load
    });
    slot('going').hidden = !anyGoing;
    G.whoami(who, (boat.viewer || club.viewer).name, load);
  }

  function render(d) {
    var boat = d.boat, club = d.club || null;
    renderHeader(boat, club);
    renderRing(spotsOf(boat), spotsOf(club));
    renderNight(boat, club);
    renderMaps(boat, club);
    renderGood(boat, club);
    renderResources(boat, club);
    renderRsvp(boat, club);
  }

  // ---- Loading: the saved copy first, then always the latest ----
  function unavailable() {
    var box = slot('guest');
    box.dataset.mode = ''; box.hidden = false;
    showPart('boat', false); showPart('club', false);
    G.clear(slot('who'));
    G.notice(box, G.UNAVAILABLE.title, G.UNAVAILABLE.text);
    cta('RSVP now →');
  }
  function get(id, key) { return G.call('event', { id: id, key: key }); }
  function load() {
    var sent = G.key();
    Promise.all([get(BOAT, sent), get(CLUB, sent).catch(function () { return null; })]).then(function (rs) {
      var boat = rs[0], club = rs[1];
      if ((!boat.ok && boat.error === 'signed_out') || (club && !club.ok && club.error === 'signed_out')) return load();
      if (G.key() !== sent) return; // signed in or out meanwhile: a newer request is on its way
      if (!boat.ok) throw new Error(boat.error);
      if (club && !club.ok) club = null; // e.g. the club event isn't set up yet
      if (G.key() && !boat.viewer) G.forget(); // the browser key has expired
      var d = { boat: boat, club: club };
      G.cache('event:' + BOAT, d);
      render(d);
    }).catch(unavailable);
  }
  var saved = G.cached('event:' + BOAT);
  if (saved && saved.boat) render(saved);
  load();
})();
