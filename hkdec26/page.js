// /hkdec26/: who's free for lunch and dinner in Hong Kong (Hong Kong time).
// The dates and public holidays come from the Sheet's Settings tab (through the script), so changing
// them needs no change here.
// Everyone in the group opens the same private link (?k=KEY). The key is kept in this browser and
// removed from the address bar; the script checks it on every call. Names and ticks live in a
// private Google Sheet, never in this repo.
(function () {
  'use strict';

  // The web app address of the Sheet's Apps Script (public by design; the key protects the data).
  var API = 'https://script.google.com/macros/s/AKfycbxP4o07ZSxmRRB-XomvRJV_0D_gMFMZC02BWW-nz0yMcFcef9lV2bHtng-1RhGFncCQJA/exec';

  var KEY_STORE = 'hkdec26-key', ME_STORE = 'hkdec26-me', CACHE = 'hkdec26-cache';
  // Only for older versions of the script, which send no dates: their fixed ranges end on 10 Jan
  // (version 1 starts on 21 Dec, version 2 on 14 Dec) and they send no holidays.
  var OLD_END = '2027-01-10';
  var OLD_HOLIDAYS = { '2026-12-25': 'Christmas Day', '2026-12-26': 'Boxing Day', '2027-01-01': 'New Year’s Day' };
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var POLL = 15000;

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    message: $('hk-message'), app: $('hk-app'), me: $('hk-me'), grid: $('hk-grid'), scroll: $('hk-scroll'),
    who: $('hk-who'), status: $('hk-status'), addOpen: $('hk-add-open'), add: $('hk-add'),
    addName: $('hk-add-name'), addCancel: $('hk-add-cancel'), tools: $('hk-tools'),
    rename: $('hk-rename'), remove: $('hk-remove'), kicker: $('hk-kicker')
  };

  function store(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* blocked */ } }
  function read(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

  // ---- Dates (set by each reply) ----
  var days = [], SLOTS = 0;
  function toTime(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function setRange(start, end, holidays) {
    days = [];
    for (var t = toTime(start); t <= toTime(end) && days.length < 120; t += 864e5) {
      var d = new Date(t), iso = d.toISOString().slice(0, 10);
      days.push({ iso: iso, day: d.getUTCDate(), wd: WD[d.getUTCDay()], mon: MON[d.getUTCMonth()], sunday: d.getUTCDay() === 0, holiday: (holidays || {})[iso] || '' });
    }
    SLOTS = days.length * 2;
    if (days.length && els.kicker) {
      var a = days[0], b = days[days.length - 1];
      els.kicker.textContent = 'Hong Kong · ' + a.day + ' ' + a.mon + ' – ' + b.day + ' ' + b.mon;
    }
  }
  function slotLabel(s) { var d = days[s >> 1]; return d.wd + ' ' + d.day + ' ' + d.mon + ' ' + (s % 2 ? 'dinner' : 'lunch'); }
  var todayHK = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10); // Hong Kong is UTC+8 all year

  // ---- The key from the private link ----
  var params = new URLSearchParams(location.search);
  if (params.get('k')) {
    store(KEY_STORE, params.get('k').trim());
    params.delete('k');
    var q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
  }
  var key = read(KEY_STORE);

  // ---- State ----
  var people = [];         // [{name, slots: '0101…'}]
  var me = read(ME_STORE);
  var shownSlot = -1;      // the Free cell whose names are listed under the grid
  var pending = 0;         // writes still on their way: replies to older reads are ignored meanwhile
  var version = 0;         // bumps on every local change
  var current = false;     // true when the script sends its dates (version 3 and later)

  function message(text) {
    els.message.textContent = text;
    els.message.hidden = false;
    els.app.hidden = true;
  }
  function status(text, error) {
    els.status.textContent = text || '';
    els.status.classList.toggle('is-error', !!error);
  }

  // ---- Talking to the script ----
  function call(action, data) {
    if (!API) return Promise.reject(new Error('unavailable'));
    // api: 3 asks for the dates from Settings; v: 2 keeps an older version 2 script on 14 Dec.
    var body = { action: action, k: key, v: 2, api: 3 };
    Object.keys(data || {}).forEach(function (k) { body[k] = data[k]; });
    // Plain text, so the browser doesn't send a CORS preflight, which Apps Script can't answer.
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r || typeof r !== 'object') throw new Error('unavailable');
        if (r.error === 'bad_key') {
          store(KEY_STORE, ''); store(CACHE, '');
          key = '';
          message('That link doesn’t work any more. Please ask for the latest link in the group chat.');
          throw new Error('bad_key');
        }
        return r;
      });
  }

  // Takes a reply and draws it. Current replies carry start, end, and holidays; older ones carry only
  // people, whose slots run from a fixed start to 10 Jan (42 slots from 21 Dec, or 56 from 14 Dec).
  function accept(r) {
    if (!r || !Array.isArray(r.people)) return;
    var list = r.people.filter(function (p) { return p && typeof p.name === 'string' && typeof p.slots === 'string'; });
    current = typeof r.start === 'string' && typeof r.end === 'string';
    if (current) {
      setRange(r.start, r.end, r.holidays);
    } else {
      var n = list.length ? list[0].slots.length : (r.version === 2 ? 56 : 42);
      setRange(new Date(toTime(OLD_END) - (n / 2 - 1) * 864e5).toISOString().slice(0, 10), OLD_END, OLD_HOLIDAYS);
    }
    var blank = new Array(SLOTS + 1).join('0');
    people = list.map(function (p) { return { name: p.name, slots: (p.slots + blank).slice(0, SLOTS) }; });
    if (shownSlot >= SLOTS) shownSlot = -1;
    store(CACHE, JSON.stringify(r));
    render();
  }

  function load(first) {
    var asked = version;
    return call('get').then(function (r) {
      if (r.ok && pending === 0 && asked === version) accept(r);
      if (first) status('');
    }, function (e) {
      if (e.message === 'bad_key') return;
      if (first && !people.length) message('Temporarily unavailable. Please try again in a few minutes.');
      else if (first) status('Showing the last saved copy: couldn’t reach the server.', true);
    });
  }

  // Sends a change; the page has already been updated. On failure, fetch the truth again.
  function save(action, data, failText) {
    pending++;
    version++;
    return call(action, data).then(function (r) {
      pending--;
      if (r.ok) { if (pending === 0) accept(r); status(''); return true; }
      var msgs = {
        name_taken: 'That name is already on the list.',
        bad_name: 'Please enter a name.',
        too_many: 'The list is full.',
        no_such_name: 'Someone just removed or renamed that person.'
      };
      status(msgs[r.error] || failText, true);
      if (r.people && pending === 0) accept(r); else if (pending === 0) load();
      return false;
    }, function (e) {
      pending--;
      if (e.message !== 'bad_key') { status(failText + ' Check your connection and try again.', true); if (pending === 0) load(); }
      return false;
    });
  }

  // ---- Drawing ----
  function person(name) {
    var lower = (name || '').toLowerCase();
    for (var i = 0; i < people.length; i++) if (people[i].name.toLowerCase() === lower) return people[i];
    return null;
  }
  function free(s) { return people.filter(function (p) { return p.slots.charAt(s) === '1'; }); }
  function listNames(ps) {
    var n = ps.map(function (p) { return p.name; });
    if (n.length < 3) return n.join(' and ');
    return n.slice(0, -1).join(', ') + ', and ' + n[n.length - 1];
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function render() {
    els.message.hidden = true;
    els.app.hidden = false;
    if (me && !person(me)) me = '';
    if (me) me = person(me).name;
    store(ME_STORE, me);

    // Editing-as menu
    els.me.textContent = '';
    var none = el('option', '', people.length ? 'Choose your name' : 'Add your name first');
    none.value = '';
    els.me.appendChild(none);
    people.forEach(function (p) { var o = el('option', '', p.name); o.value = p.name; els.me.appendChild(o); });
    els.me.value = me;
    els.tools.hidden = !me;

    // Grid
    var scrollLeft = els.scroll.scrollLeft;
    var t = els.grid;
    t.textContent = '';
    var head = el('thead'), r1 = el('tr'), r2 = el('tr');
    var corner = el('th', 'hk-n');
    corner.rowSpan = 2;
    corner.appendChild(el('span', 'hk-sr', 'Name'));
    r1.appendChild(corner);
    days.forEach(function (d, i) {
      var th = el('th', 'hk-d' + (d.sunday ? ' wk' : '') + (d.iso === todayHK ? ' is-today' : ''));
      th.colSpan = 2;
      th.scope = 'colgroup';
      th.id = 'hk-day-' + i;
      th.appendChild(document.createTextNode(d.day + (i === 0 || d.day === 1 ? ' ' + d.mon : '')));
      var small = el('small', '', d.iso === todayHK ? 'Today' : d.wd);
      if (d.holiday) {
        var star = el('span', 'hk-star', ' ★');
        star.title = d.holiday;
        small.appendChild(star);
      }
      th.appendChild(small);
      r1.appendChild(th);
      [['L', 'Lunch', ''], ['D', 'Dinner', d.sunday ? ' wk' : '']].forEach(function (m) {
        var mh = el('th', 'hk-m' + m[2]);
        var ab = el('abbr', '', m[0]);
        ab.title = m[1];
        mh.appendChild(ab);
        r2.appendChild(mh);
      });
    });
    head.appendChild(r1);
    head.appendChild(r2);
    t.appendChild(head);

    var body = el('tbody');
    var mineIndex = -1;
    people.forEach(function (p, pi) {
      var mine = p.name === me;
      if (mine) mineIndex = pi;
      var tr = el('tr', mine ? 'mine' : '');
      var nameCell = el('th', 'hk-n');
      nameCell.scope = 'row';
      var nb = el('button', '', p.name);
      nb.type = 'button';
      nb.title = mine ? 'You’re editing ' + p.name + '’s row' : 'Edit ' + p.name + '’s row';
      nb.dataset.name = p.name;
      nameCell.appendChild(nb);
      tr.appendChild(nameCell);
      for (var s = 0; s < SLOTS; s++) {
        var on = p.slots.charAt(s) === '1';
        var td = el('td', 'hk-c' + (on ? ' on' : '') + (s % 2 && days[s >> 1].sunday ? ' wk' : ''));
        var b = el('button');
        b.type = 'button';
        b.dataset.name = p.name;
        b.dataset.slot = s;
        b.setAttribute('aria-label', p.name + ', ' + slotLabel(s) + (on ? ': free' : ': not free'));
        if (mine) b.setAttribute('aria-pressed', String(on));
        td.appendChild(b);
        tr.appendChild(td);
      }
      body.appendChild(tr);
    });
    if (mineIndex > 0) body.children[mineIndex - 1].classList.add('above-mine');
    if (!people.length) {
      var er = el('tr', 'hk-empty'), ec = el('td');
      ec.appendChild(el('span', '', 'No one yet. Add your name to start.'));
      ec.colSpan = SLOTS + 1;
      er.appendChild(ec);
      body.appendChild(er);
    }

    // Free row
    var tot = el('tr', 'tot');
    var tl = el('th', 'hk-n', 'Free');
    tl.scope = 'row';
    tot.appendChild(tl);
    for (var s2 = 0; s2 < SLOTS; s2++) {
      var n = free(s2).length;
      var level = !people.length || !n ? 0 : Math.max(1, Math.round(n / people.length * 5));
      var tc = el('td', 'hk-t' + (level ? ' h' + level : '') + (s2 % 2 && days[s2 >> 1].sunday ? ' wk' : ''));
      var tb = el('button', '', String(n));
      tb.type = 'button';
      tb.dataset.total = s2;
      tb.setAttribute('aria-label', slotLabel(s2) + ': ' + n + ' free');
      tb.setAttribute('aria-pressed', String(s2 === shownSlot));
      tc.appendChild(tb);
      tot.appendChild(tc);
    }
    body.appendChild(tot);
    t.appendChild(body);
    els.scroll.scrollLeft = scrollLeft;
    showWho();
  }

  function showWho() {
    if (shownSlot < 0) { els.who.textContent = 'Tap a number in the Free row to see who’s free.'; return; }
    var ps = free(shownSlot);
    els.who.textContent = '';
    els.who.appendChild(el('strong', '', slotLabel(shownSlot).replace(/ (lunch|dinner)$/, ', $1') + ': '));
    els.who.appendChild(document.createTextNode(ps.length ? listNames(ps) + ' (' + ps.length + ' of ' + people.length + ')' : 'no one yet'));
  }

  function setMe(name) {
    me = name || '';
    store(ME_STORE, me);
    render();
  }

  // ---- Actions ----
  els.grid.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.total != null) {
      var s = Number(b.dataset.total);
      shownSlot = shownSlot === s ? -1 : s;
      render();
      return;
    }
    var name = b.dataset.name;
    if (b.dataset.slot == null || name !== me) {
      setMe(name);
      status('Now editing ' + name + '’s row. Tap the squares to tick the meals they’re free for.');
      return;
    }
    var p = person(name), slot = Number(b.dataset.slot);
    var on = p.slots.charAt(slot) !== '1';
    p.slots = p.slots.slice(0, slot) + (on ? '1' : '0') + p.slots.slice(slot + 1);
    render();
    var where = current ? { date: days[slot >> 1].iso, meal: slot % 2 ? 'dinner' : 'lunch' } : { slot: slot };
    save('set', Object.assign({ name: name, on: on }, where), 'Couldn’t save that tick.');
  });

  els.me.addEventListener('change', function () { setMe(els.me.value); status(''); });

  function openAdd(open) {
    els.add.hidden = !open;
    els.addOpen.hidden = open;
    if (open) { els.addName.value = ''; els.addName.focus(); }
  }
  els.addOpen.addEventListener('click', function () { openAdd(true); });
  els.addCancel.addEventListener('click', function () { openAdd(false); });
  els.add.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = els.addName.value.replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!name) { els.addName.focus(); return; }
    if (person(name)) { status('That name is already on the list.', true); setMe(person(name).name); openAdd(false); return; }
    people.push({ name: name, slots: new Array(SLOTS + 1).join('0') });
    openAdd(false);
    setMe(name);
    status('Added ' + name + '. Now tap the squares in your row for the meals you’re free for.');
    save('add', { name: name }, 'Couldn’t add that name.');
  });

  els.rename.addEventListener('click', function () {
    if (!me) return;
    var to = (window.prompt('Rename ' + me + ' to:', me) || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!to || to === me) return;
    var other = person(to);
    if (other && other.name !== me) { status('That name is already on the list.', true); return; }
    var from = me;
    person(from).name = to;
    setMe(to);
    save('rename', { name: from, to: to }, 'Couldn’t rename.');
  });

  els.remove.addEventListener('click', function () {
    if (!me || !window.confirm('Remove ' + me + ' and all their ticks? This can’t be undone.')) return;
    var gone = me;
    people = people.filter(function (p) { return p.name !== gone; });
    setMe('');
    status('Removed ' + gone + '.');
    save('remove', { name: gone }, 'Couldn’t remove that name.');
  });

  // ---- Start ----
  if (!key) {
    message('This page is for a private group. Please open it from the link shared in the group chat.');
    return;
  }
  try { var saved = JSON.parse(read(CACHE)); accept(Array.isArray(saved) ? { people: saved } : saved); } catch (e) { /* none */ }
  if (!API) { if (!people.length) message('Temporarily unavailable. Please try again in a few minutes.'); return; }
  load(true).then(function () {
    // On the first visit, scroll today (or Christmas week) into view.
    var idx = days.findIndex(function (d) { return d.iso === todayHK; });
    var th = idx > 0 && $('hk-day-' + idx);
    if (th) els.scroll.scrollLeft = th.offsetLeft - els.scroll.clientWidth / 3;
  });
  setInterval(function () { if (!document.hidden && pending === 0) load(); }, POLL);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && pending === 0) load(); });
})();
