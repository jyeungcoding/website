// Morzine 2027 trip page: countdown and RSVP form. The site bar and section links use /script.js.
(function () {
  // RSVP backend: a Google Apps Script web app.
  // It only ever returns the spot count and,
  // for a valid personal code (?g=...), that one guest's own details.
  var API = 'https://script.google.com/macros/s/AKfycbyJFmjh2gzdyDKGZBIs_NhTZLyeEcalOtYhxB55GBGd6ZLj1_COAXXe3hxKgQy1YdRn/exec';

  // Personal code (?g=...). It's remembered on this device, so a guest who leaves through the
  // site bar (e.g. to Events) and comes back without it still sees their own invite.
  var KEY = 'morzine2027-invite';
  var code = new URLSearchParams(location.search).get('g') || '';
  try {
    if (code) localStorage.setItem(KEY, code);
    else if ((code = localStorage.getItem(KEY) || '')) history.replaceState(null, '', location.pathname + '?g=' + encodeURIComponent(code) + location.hash);
  } catch (e) { /* storage blocked: the code from the link still works */ }
  var state = null;

  function $(id) { return document.getElementById(id); }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function setText(sel, text) { all(sel).forEach(function (el) { el.textContent = text; }); }
  function show(id) { ['loading', 'no-link', 'error', 'rsvp-form', 'waitlist-form', 'done'].forEach(function (x) { $(x).hidden = x !== id; }); }

  // Countdown to departure, worked out from the visitor's date each time the page loads.
  var d = Math.ceil((new Date('2027-03-12T00:00:00') - new Date()) / 864e5);
  $('count').textContent = d > 0 ? d : 0;

  // ---- Spots: the ring at the top and the bar in the RSVP section ----
  var C = 2 * Math.PI * 52, fill = $('ring-fill');
  fill.style.strokeDasharray = C;
  fill.style.strokeDashoffset = C;
  // Visitors without a recognised personal link see the ring, but not how many spots are left.
  function renderSpots(total, taken, guest) {
    var left = Math.max(0, total - taken), full = left <= 0, count = guest || full;
    fill.style.strokeDashoffset = C * (1 - Math.min(taken, total) / total);
    $('ring-num').hidden = !count;
    $('ring-num').textContent = full ? 'Full' : left;
    $('ring-num').classList.toggle('small', full);
    $('ring-sub').classList.toggle('solo', !count);
    $('ring-sub').innerHTML = full ? 'Waitlist<br>open' : count ? 'of ' + total + ' spots<br>left' : 'Limited<br>spots';
    $('ring').setAttribute('aria-label', full ? 'All spots taken' : count ? left + ' of ' + total + ' spots left' : 'Limited spots');
    setText('[data-places-long]', full ? 'All ' + total + ' spots are taken. Join the waitlist and I’ll let you know if one opens up.'
      : left === 1 ? 'Only 1 of ' + total + ' spots left.' : left + ' of ' + total + ' spots left.');
    var meter = $('meter'); meter.innerHTML = '';
    for (var i = 0; i < total; i++) { var dot = document.createElement('i'); if (i < taken) dot.className = 'on'; meter.appendChild(dot); }
  }

  // ---- Ski levels of everyone coming (counts only); colours come from page.css ----
  var LEVELS = [['Beginner', 'lv-beg'], ['Intermediate', 'lv-int'], ['Advanced', 'lv-adv']];
  function renderLevels(levels) {
    var total = 0;
    if (levels) LEVELS.forEach(function (l) { total += levels[l[0]] || 0; });
    $('levels').hidden = !total;
    if (!total) return;
    var bar = $('lv-bar'), key = $('lv-key');
    bar.innerHTML = ''; key.innerHTML = '';
    LEVELS.forEach(function (l) {
      var n = levels[l[0]] || 0;
      if (n) { var seg = document.createElement('i'); seg.style.flex = n; seg.className = l[1]; bar.appendChild(seg); }
      var li = document.createElement('li'), label = document.createElement('span'), dot = document.createElement('i'), b = document.createElement('b');
      dot.className = l[1]; label.appendChild(dot); label.appendChild(document.createTextNode(l[0]));
      b.textContent = n; li.appendChild(label); li.appendChild(b); key.appendChild(li);
    });
  }

  // ---- What the RSVP section shows ----
  function render(s, message) {
    state = s;
    var full = s.left <= 0, g = s.guest;
    renderSpots(s.total, s.taken, !!(code && g));
    // Trip details, the itinerary, and the RSVP info are only shown to guests with a valid personal link.
    all('[data-guest-only]').forEach(function (el) { el.hidden = !(code && g); });
    // The ski-level bar is only for guests who've said yes.
    renderLevels(g && (g.answer === 'yes' || g.answer === 'plus') ? s.levels : null);
    setText('[data-rsvp-title]', full && !(g && (g.answer === 'yes' || g.answer === 'plus')) ? 'Join the waitlist' : 'Are you in?');
    setText('[data-cta]', full ? 'Join the waitlist →' : 'RSVP now →');

    if (!code) { show('no-link'); return; }
    if (!g) { try { localStorage.removeItem(KEY); } catch (e) {} return fail('This link doesn’t look right', 'Please check you’ve used the full personal link Justin sent you, or message him.'); }

    $('hello').textContent = 'Hi ' + g.name + ', you’re invited to the Alps.';
    setText('[data-guest-name]', g.name);

    if (g.answer === 'yes' || g.answer === 'plus') {
      setText('[data-cta]', 'You’re in ✓');
      setText('[data-done-title]', 'Can’t wait to see you in Morzine, ' + g.name + '!');
      setText('[data-done-text]', 'You’re down as ' + (g.answer === 'plus' ? 'coming with a plus one' : 'coming') + '. I’ll be in touch about flights.');
      return show('done');
    }
    if (g.answer === 'wait' || g.answer === 'waitplus') {
      if (s.left >= 1) {
        prepareRsvp(s, g);
        $('said-no').textContent = 'A spot has opened up since you joined the waitlist. Grab it while it’s there!';
        $('said-no').hidden = false;
        return show('rsvp-form');
      }
      setText('[data-done-title]', 'You’re on the waitlist.');
      setText('[data-done-text]', 'I’ll let you know if ' + (g.answer === 'waitplus' ? 'two spots open' : 'a spot opens') + ' up.');
      return show('done');
    }
    if (full) {
      if (message) flash(message);
      return show('waitlist-form');
    }
    prepareRsvp(s, g);
    $('said-no').hidden = g.answer !== 'no';
    $('said-no').textContent = 'You said no last time. If your plans have changed, you can still say yes.';
    if (message) flash(message);
    show('rsvp-form');
  }

  function prepareRsvp(s, g) {
    var noRoomForPlus = s.left < 2;
    $('a-plus').disabled = noRoomForPlus;
    $('plus-hint').hidden = !noRoomForPlus;
    if (noRoomForPlus && $('a-plus').checked) $('a-yes').checked = true;
    if (g.level) all('input[name=level]').forEach(function (r) { r.checked = r.value === g.level; });
    if (g.notes && !$('notes').value) $('notes').value = g.notes;
    updateLevel();
  }

  function flash(text) { $('said-no').textContent = text; $('said-no').hidden = false; }

  function fail(title, text) {
    setText('[data-error-title]', title);
    setText('[data-error-text]', text);
    show('error');
  }

  // Ski level only matters if you're coming; a plus one needs theirs too.
  function updateLevel() {
    var no = $('a-no').checked;
    $('level-group').hidden = no;
    $('plus-level-group').hidden = !$('a-plus').checked;
    $('yes-final').hidden = no;
    $('level-hint').hidden = true;
  }
  all('input[name=answer]').forEach(function (r) { r.addEventListener('change', updateLevel); });
  all('input[name=level], input[name=plevel]').forEach(function (r) { r.addEventListener('change', function () { $('level-hint').hidden = true; }); });

  // ---- Talking to the RSVP backend ----
  function load() {
    if (!API) { renderSpots(8, 0); return fail('RSVPs open soon', 'The RSVP form isn’t switched on yet. Check back shortly.'); }
    fetch(API + '?g=' + encodeURIComponent(code))
      .then(function (r) { return r.json(); })
      .then(function (s) { if (!s.ok && !s.total) throw new Error(s.error); render(s); })
      .catch(function () {
        $('ring-num').textContent = '–';
        fail('Something went wrong', 'The RSVP form couldn’t load. Please try again later, or message Justin.');
      });
  }

  function send(form, answer, level, plusLevel, notes) {
    var button = form.querySelector('button');
    button.disabled = true; button.textContent = 'Sending…';
    // Sent as plain text so the browser doesn't need a CORS preflight, which Apps Script can't answer.
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ code: code, answer: answer, level: level, plusLevel: plusLevel, notes: notes }) })
      .then(function (r) { return r.json(); })
      .then(function (s) {
        button.disabled = false; button.textContent = form.id === 'rsvp-form' ? 'Send RSVP' : 'Join the waitlist';
        if (s.ok) {
          if (answer === 'no') {
            render(s);
            setText('[data-done-title]', 'Thanks for letting me know.');
            setText('[data-done-text]', 'If your plans change, come back to this link and you can still say yes while there’s room.');
            $('done').hidden = false; form.hidden = true;
            setTimeout(function () { render(state); }, 6000);
          } else {
            render(s);
          }
          return;
        }
        if (s.total) {
          render(s, s.error === 'full' ? 'Sorry, those spots have just gone. Here’s what’s left.' : s.error === 'level' ? 'Please choose a ski level for everyone coming.' : null);
        } else {
          fail('Something went wrong', 'Your RSVP couldn’t be saved. Please try again, or message Justin.');
        }
      })
      .catch(function () {
        button.disabled = false; button.textContent = form.id === 'rsvp-form' ? 'Send RSVP' : 'Join the waitlist';
        fail('Something went wrong', 'Your RSVP couldn’t be saved. Please try again, or message Justin.');
      });
  }

  $('rsvp-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var answer = document.querySelector('input[name=answer]:checked').value;
    var picked = document.querySelector('input[name=level]:checked'), plusPicked = document.querySelector('input[name=plevel]:checked');
    if (answer !== 'no' && (!picked || (answer === 'plus' && !plusPicked))) {
      $('level-hint').textContent = !picked ? 'Please choose your ski level.' : 'Please choose your plus one’s ski level.';
      $('level-hint').hidden = false;
      (!picked ? $('l-beg') : $('p-beg')).focus();
      return;
    }
    send(this, answer, answer === 'no' ? '' : picked.value, answer === 'plus' ? plusPicked.value : '', $('notes').value);
  });
  $('waitlist-form').addEventListener('submit', function (e) {
    e.preventDefault();
    send(this, document.querySelector('input[name=wait]:checked').value, '', '', $('wnotes').value);
  });

  load();

})();
