// Shared guest logic for every events page: the backend address, sign-in, text from the Sheet, the RSVP form,
// and who's going. Pages call it through window.Guest. Its styles are in /events/guest.css.
// The design (requests, replies, and error codes) is in the private architecture document.
(function () {
  // The Apps Script web app address. While it's empty, or the script doesn't answer,
  // pages show a "temporarily unavailable" message instead of sign-in and RSVPs.
  var API = 'https://script.google.com/macros/s/AKfycbw0c9TQ2Ic_BNUBkrYu5R751jq1F-g8S3j24o2-8l6ceInUku-v7b9LeP-a-v_cFdSN/exec';

  var KEY = 'yj-key', CACHE = 'yj-cache:', INVITE = 'yj-invite', INVITE_NAME = 'yj-invite-name', REQUEST = 'yj-request', RETURN = 'yj-return';

  // ---- Storage: wrapped, because it can be blocked (private browsing, strict settings) ----
  function get(k, s) { try { return (s || localStorage).getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v, s) { try { if (v) (s || localStorage).setItem(k, v); else (s || localStorage).removeItem(k); } catch (e) { /* blocked */ } }
  var session = (function () { try { return sessionStorage; } catch (e) { return null; } })();

  // ---- Personal invite code (?g=CODE): kept for this tab only and removed from the address bar ----
  var params = new URLSearchParams(location.search);
  if (params.get('g')) {
    set(INVITE, params.get('g'), session);
    params.delete('g');
    var rest = params.toString();
    history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
  }

  function key() { return get(KEY); }

  // Sign-in mode, from the script's replies: email sign-in, or personal invite links only (email_signin in Settings).
  // Until a reply says otherwise, email sign-in is assumed.
  var emailSignin = true;
  function mode(r) { if (r && typeof r.email_signin === 'boolean') emailSignin = r.email_signin; return r; }
  function clearCache() {
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(CACHE) === 0) localStorage.removeItem(k); }); } catch (e) { /* blocked */ }
  }
  function forget() { set(KEY, ''); set(INVITE_NAME, '', session); clearCache(); }

  // ---- Talking to the script ----
  // Resolves with the reply ({ok: true, ...} or {ok: false, error}). Rejects with an error whose
  // `unavailable` is true when the script isn't set up, can't be reached, or crashes.
  function unavailable() { var e = new Error('unavailable'); e.unavailable = true; return e; }
  // `event` calls wait while an RSVP left over from a closed page is being sent again (see RSVPs below).
  function call(action, data, keep) {
    if (action === 'event' && replaying) return replaying.then(function () { return send(action, data, keep); });
    return send(action, data, keep);
  }
  // `keep`: send with keepalive, so the browser finishes sending the request even if the page is closed.
  function send(action, data, keep) {
    if (!API) return Promise.reject(unavailable());
    var body = { action: action };
    Object.keys(data || {}).forEach(function (k) { body[k] = data[k]; });
    // Plain text, so the browser doesn't send a CORS preflight, which Apps Script can't answer.
    function go(k) { return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), keepalive: k }); }
    // A browser that refuses keepalive gets an ordinary request (an RSVP sent twice simply saves the same reply).
    return go(!!keep).catch(function (e) { if (keep) return go(false); throw e; })
      .then(function (r) { return r.json(); }, function () { throw unavailable(); })
      .then(function (r) {
        if (!r || typeof r !== 'object' || r.error === 'server_error') throw unavailable();
        if (r.error === 'signed_out') forget();
        return mode(r);
      }, function (e) { throw e.unavailable ? e : unavailable(); });
  }

  // The last reply for a page, shown instantly on the next visit while fresh data loads.
  function cached(name) { try { return mode(JSON.parse(get(CACHE + name))) || null; } catch (e) { return null; } }
  function cache(name, reply) { try { set(CACHE + name, JSON.stringify(reply)); } catch (e) { /* full or blocked */ } }

  // A short description of this browser, shown in the Sheet next to the person's sign-in.
  function browser() {
    var u = navigator.userAgent;
    var device = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Computer';
    var app = /Edg\//.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'browser';
    return device + ' ' + app;
  }

  // ---- Messages for the script's error codes ----
  var MESSAGES = {
    not_recognised: 'Sorry, we don’t recognise that email.',
    invalid_email: 'Please enter a valid email.',
    email_in_use: 'That email is already used by someone else. Please message Justin.',
    too_many_emails: 'Too many attempts. Please try again in an hour.',
    wrong_code: 'That code isn’t right.',
    too_many_tries: 'That code has expired. Please request a new one.',
    expired: 'That code has expired. Please request a new one.',
    not_found: 'This event doesn’t exist.',
    not_invited: 'You’re not on the guest list for this event.',
    closed: 'RSVPs are closed.',
    answer_required: 'Please answer every question.',
    invalid_answer: 'Please choose one of the options.',
    plus_one_not_allowed: 'There’s no room for a plus one.',
    no_room_for_plus_one: 'There’s no room for a plus one.',
    yes_is_final: 'A yes is final. Please message Justin to change it.',
    email_signin_off: 'Please use the personal invite link I sent you.',
    unavailable: 'Something went wrong. Please try again later.'
  };
  function message(code) { return MESSAGES[code] || MESSAGES.unavailable; }
  var UNAVAILABLE = { title: 'Temporarily unavailable', text: 'Sign-in and RSVPs are temporarily unavailable. Please try again later.' };

  // ---- Building the page safely: text only, never HTML from the Sheet ----
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function safeUrl(u) { return /^https:\/\/[^\s]+$/i.test(String(u || '')) ? String(u) : ''; }
  function external(a, url) { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  // Fills an element with text, turning [words](https://...) into links and **words** into bold.
  function text(node, s) {
    node.textContent = '';
    s = String(s || '');
    var re = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*/g, last = 0, m;
    while ((m = re.exec(s))) {
      node.appendChild(document.createTextNode(s.slice(last, m.index)));
      node.appendChild(m[3] ? el('b', '', m[3]) : external(el('a', '', m[1]), m[2]));
      last = re.lastIndex;
    }
    node.appendChild(document.createTextNode(s.slice(last)));
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }

  // ---- Details rows ----
  function rows(reply, section) { return ((reply && reply.details) || []).filter(function (d) { return d.section === section; }); }
  function row(reply, section, label) { return rows(reply, section).filter(function (d) { return d.label === label; })[0] || null; }
  // Groups a section's rows in order: [{group, head (the order-0 row or null), items}].
  function groups(list) {
    var out = [], by = {};
    list.forEach(function (d) {
      var g = by[d.group];
      if (!g) { g = by[d.group] = { group: d.group, head: null, items: [] }; out.push(g); }
      if (d.order === 0 && !g.head) g.head = d; else g.items.push(d);
    });
    return out;
  }

  // ---- Dates: "12–16 Mar 2027", "28 Feb – 2 Mar 2027", "12 Mar 2027" ----
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function parts(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; }
  function dates(start, end) {
    var a = parts(start), b = parts(end) || a;
    if (!a) return '';
    if (a.y === b.y && a.m === b.m) return (a.d === b.d ? a.d : a.d + '–' + b.d) + ' ' + MONTHS[a.m] + ' ' + a.y;
    if (a.y === b.y) return a.d + ' ' + MONTHS[a.m] + ' – ' + b.d + ' ' + MONTHS[b.m] + ' ' + a.y;
    return a.d + ' ' + MONTHS[a.m] + ' ' + a.y + ' – ' + b.d + ' ' + MONTHS[b.m] + ' ' + b.y;
  }
  function daysUntil(start) {
    var a = parts(start);
    return a ? Math.max(0, Math.ceil((new Date(a.y, a.m, a.d) - new Date()) / 864e5)) : 0;
  }

  // ---- A notice box: title and text ----
  function notice(node, title, body) {
    clear(node);
    var box = el('div', 'g-notice');
    if (title) box.appendChild(el('h3', 'g-title', title));
    if (body) box.appendChild(typeof body === 'string' ? el('p', '', body) : body);
    node.appendChild(box);
    return box;
  }

  // ---- Sign-in ----
  // Renders the sign-in panel into `node`. With a personal invite code from the link, it claims the
  // invite first. opts: {title, intro, onDone(name), onName(name) (who the invite is for), onUnavailable()}.
  function signin(node, opts) {
    opts = opts || {};
    var request = '', timer = null, verifying = false, finished = false;
    // Every sign-in heading says why, e.g. "Sign in to see event details and RSVP".
    var TITLE = opts.title || 'Sign in to see event details and RSVP';

    function done(name) {
      finished = true;
      stop();
      set(INVITE, '', session);
      set(REQUEST, ''); set(RETURN, '');
      clear(node);
      if (opts.onDone) opts.onDone(name);
    }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    function down() { stop(); if (opts.onUnavailable) opts.onUnavailable(); else notice(node, UNAVAILABLE.title, UNAVAILABLE.text); }
    function signedIn(r) { forget(); set(KEY, r.key); done(r.name); }

    function form(cls, fields, button, onSubmit) {
      var f = el('form', 'g-form ' + cls);
      f.noValidate = true;
      fields.forEach(function (x) { f.appendChild(x); });
      var msg = el('p', 'g-msg'); msg.setAttribute('role', 'alert'); msg.hidden = true;
      var btn = el('button', 'g-btn', button); btn.type = 'submit';
      f.appendChild(msg); f.appendChild(btn);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (btn.disabled) return;
        msg.hidden = true;
        btn.disabled = true;
        var label = btn.textContent; btn.textContent = 'One moment…';
        onSubmit(function (err) { btn.disabled = false; btn.textContent = label; if (err) { msg.textContent = err; msg.hidden = false; } });
      });
      return f;
    }

    // Invite links only: there's nothing to type, so just say how to get in.
    function linkStep(error) {
      stop();
      clear(node);
      var box = el('div', 'g-panel');
      box.appendChild(el('h3', 'g-title', TITLE.replace(/^Sign in\b/, 'Open your invite link')));
      box.appendChild(el('p', 'g-intro', 'Tap the personal link I sent you. It signs you in on this device.'));
      if (error) { var m = el('p', 'g-msg', error); m.setAttribute('role', 'alert'); box.appendChild(m); }
      node.appendChild(box);
    }
    // The first step without a usable invite: email sign-in, or the invite-link message.
    function start(title, intro, error) { return emailSignin ? emailStep(title, intro, error) : linkStep(error); }

    // Step 1: email. `claiming` sends it with the invite code (first visit, no email on record yet).
    function emailStep(title, intro, error, claiming) {
      stop();
      clear(node);
      var box = el('div', 'g-panel');
      box.appendChild(el('h3', 'g-title', title || TITLE));
      if (intro || opts.intro) box.appendChild(el('p', 'g-intro', intro || opts.intro));
      var input = el('input', 'g-input');
      input.type = 'email'; input.autocomplete = 'email'; input.required = true; input.placeholder = 'you@example.com';
      var f = form('g-email', [textField('Email', input)], 'Email me a code', function (finish) {
        var email = input.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return finish(message('invalid_email'));
        var data = { email: email, browser: browser() };
        if (claiming) { data.invite = get(INVITE, session); data.key = key(); }
        call(claiming ? 'claim' : 'signin', data).then(function (r) {
          if (r.ok && r.sent) return codeStep(r);
          if (r.ok && r.signed_in) return done(r.name);
          finish(message(r.error));
        }, function () { finish(); down(); });
      });
      box.appendChild(f);
      node.appendChild(box);
      if (error) { var m = f.querySelector('.g-msg'); m.textContent = error; m.hidden = false; }
    }

    // Step 2: the emailed code, or the link in the email (this page keeps checking in the background).
    function codeStep(r) {
      request = r.request;
      before = key();
      set(REQUEST, request); set(RETURN, location.pathname + location.search + location.hash);
      clear(node);
      var box = el('div', 'g-panel');
      box.appendChild(el('h3', 'g-title', 'Check your email'));
      var p = el('p', 'g-intro', 'I’ve sent a code to ');
      p.appendChild(el('b', '', r.masked_email || 'your email'));
      p.appendChild(document.createTextNode('. Enter it below, or tap the link in the email. Both expire in ' + (r.minutes || 10) + ' minutes.'));
      box.appendChild(p);
      var input = el('input', 'g-input g-code');
      input.type = 'text'; input.inputMode = 'numeric'; input.autocomplete = 'one-time-code'; input.maxLength = 6; input.placeholder = '123456';
      box.appendChild(form('g-verify', [textField('Code', input)], 'Sign in', function (finish) {
        var code = input.value.replace(/\D/g, '');
        if (code.length !== 6) return finish('Please enter the 6-digit code.');
        verifying = true; // pause the background check, so it can't report the request as used while this succeeds
        call('verify', { request: request, code: code }).then(function (v) {
          verifying = false;
          if (v.ok && v.key) return signedIn(v);
          if (v.error === 'wrong_code') return finish(message('wrong_code') + (v.tries_left ? ' ' + v.tries_left + (v.tries_left === 1 ? ' try' : ' tries') + ' left.' : ''));
          if (v.error === 'too_many_tries' || v.error === 'expired') return emailStep('', '', message(v.error));
          finish(message(v.error));
        }, function () { verifying = false; finish(); down(); });
      }));
      var again = el('button', 'g-link', 'Use a different email');
      again.type = 'button';
      again.addEventListener('click', function () { emailStep(); });
      box.appendChild(again);
      node.appendChild(box);
      input.focus();
      timer = setInterval(poll, 3000);
    }

    // The link in the email may be opened on another device or in an email app's own browser:
    // checking every few seconds signs this page in either way.
    var before = '';
    function poll() {
      if (document.hidden || verifying || finished) return;
      var asked = request;
      call('poll', { request: asked }).then(function (r) {
        if (verifying || finished || asked !== request) return; // the code was entered meanwhile, or a new request started
        if (r.ok && r.key) return signedIn(r);
        if (r.error === 'expired') {
          // The verify page in this browser may have just finished the sign-in: give it a moment to save the key.
          stop();
          setTimeout(function () {
            if (finished) return;
            if (key() && key() !== before) return done('');
            emailStep('', '', message('expired'));
          }, 2000);
        }
      }, function () { /* try again next time */ });
    }

    // With an invite code from the link, claim it first.
    var invite = get(INVITE, session);
    if (!invite) return start();
    notice(node, '', 'Checking your invite…');
    call('claim', { invite: invite, key: key(), browser: browser() }).then(function (r) {
      // The invite link says who it's for, so the page can greet them by name before they sign in.
      if (r.ok && r.name) { set(INVITE_NAME, r.name, session); if (opts.onName) opts.onName(r.name); }
      if (r.ok && r.key) return signedIn(r); // invite links only: the link itself signs this browser in
      if (r.ok && r.signed_in) return done(r.name);
      if (r.ok && r.sent) return codeStep(r);
      if (r.ok && r.needs_email) return emailStep('Hi ' + r.name, 'Enter your email to see the event details and RSVP. I’ll send you a code to confirm it.', '', true);
      set(INVITE, '', session);
      if (r.ok && r.claimed) return start('', 'This invite has already been set up. Sign in with your email to continue.');
      start('', '', r.error === 'not_recognised' ? 'This link doesn’t look right. Please message Justin.' : message(r.error));
    }, down);
  }

  function signout() {
    var k = key();
    forget();
    if (k) call('signout', { key: k }).catch(function () { /* already signed out here */ });
  }

  // "Signed in as Sam · Not you? Sign out"
  function whoami(node, name, onSignOut) {
    clear(node);
    var p = el('p', 'g-who');
    p.appendChild(document.createTextNode('Signed in as '));
    p.appendChild(el('b', '', name));
    p.appendChild(document.createTextNode(' · Not you? '));
    var b = el('button', 'g-link', 'Sign out'); b.type = 'button';
    b.addEventListener('click', function () { signout(); if (onSignOut) onSignOut(); });
    p.appendChild(b);
    node.appendChild(p);
  }

  // ---- Sending RSVPs, even if the page is closed straight after ----
  // Each RSVP is sent with keepalive and also kept in this browser until the script answers. If the page was closed
  // before then, the next visit to any events page checks the Sheet and sends it again, unless the Sheet already
  // has it or a newer reply (e.g. from another device). Closing the page while sending also asks the guest to wait.
  var PENDING = 'yj-pending', sending = 0, replaying = null;
  function pendingRsvps() { try { return JSON.parse(get(PENDING)) || {}; } catch (e) { return {}; } }
  function setPending(id, item) {
    var p = pendingRsvps();
    if (item) p[id] = item; else delete p[id];
    set(PENDING, Object.keys(p).length ? JSON.stringify(p) : '');
  }
  window.addEventListener('beforeunload', function (e) { if (sending) { e.preventDefault(); e.returnValue = ''; } });
  function sendRsvp(data) {
    setPending(data.event, { at: Date.now(), data: data });
    sending++;
    return send('rsvp', data, true).then(function (r) {
      sending--;
      if (r.ok || r.error !== 'signed_out') setPending(data.event, null);
      return r;
    }, function (e) { sending--; throw e; });
  }
  function sameRsvp(m, d) {
    if (!(m.response === d.response || (m.response === 'waitlist' && d.response === 'yes'))) return false;
    if (d.response === 'no') return true;
    var a = m.answers || {};
    return (m.plus_one_name || '') === (d.plus_one_name || '') && (m.note || '') === (d.note || '') &&
      Object.keys(d.answers || {}).every(function (q) { return a[q] === d.answers[q]; });
  }
  function replay() {
    var p = pendingRsvps(), k = key(), ids = Object.keys(p);
    if (!ids.length) return null;
    return ids.reduce(function (chain, id) {
      return chain.then(function () {
        var item = p[id], d = item && item.data;
        if (!d || d.key !== k || !(Date.now() - item.at < 3 * 864e5)) return;
        return send('event', { id: id, key: k }).then(function (r) {
          var m = r.ok && r.viewer && r.viewer.invited ? r.rsvp : undefined;
          if (m === undefined || (m && sameRsvp(m, d))) return;
          if (m && Date.parse(m.updated_at) > item.at + 120000) return; // changed since, elsewhere
          return send('rsvp', d, true);
        });
      }).catch(function () { /* tried once: give up */ }).then(function () { setPending(id, null); });
    }, Promise.resolve());
  }
  if (key()) replaying = replay();

  // ---- RSVP form ----
  // Renders the RSVP for an invited guest into `node` from an `event` reply. A page may show several (one per event).
  // opts: {finalNote (text for "a yes is final"), goingTitle(name), goingNote (added after "You’re down as coming."),
  // closedTitle, closedNote (shown instead of "RSVPs are closed.", e.g. for RSVPs that open later),
  // onSaved() (reload the page), onSignedOut()}.
  var flashNext = {}; // a message to show once, per event, after its form is saved
  function rsvp(node, r, opts) {
    opts = opts || {};
    clear(node);
    var me = r.rsvp, spots = r.spots || {}, name = (r.viewer && r.viewer.name) || '';
    var closed = r.event.status !== 'open', final = !!(r.rules && r.rules.yes_is_final);
    var plusAllowed = !!(r.invite && r.invite.plus_one_allowed);
    var flash = flashNext[r.event.id] || ''; delete flashNext[r.event.id];
    var ids = r.event.id; // keeps the form's ids unique when a page shows several

    function box(title, lines, action) {
      var b = notice(node, title, null);
      b.classList.add('g-done');
      lines.forEach(function (t) { if (t) b.appendChild(el('p', '', t)); });
      if (action) { var a = el('button', 'g-link', action); a.type = 'button'; a.addEventListener('click', function () { showForm(); }); b.appendChild(a); }
    }

    if (me && me.response === 'yes') {
      return box(opts.goingTitle ? opts.goingTitle(name) : 'You’re going, ' + name + '!',
        [flash, (me.plus_one_name ? 'You’re down as coming with ' + me.plus_one_name + '.' : 'You’re down as coming.') + (opts.goingNote ? ' ' + opts.goingNote : ''),
          final && !opts.goingNote ? 'A yes is final. Please message Justin if your plans change.' : ''],
        !final && !closed ? 'Change your reply' : '');
    }
    if (closed && opts.closedTitle && !me) return box(opts.closedTitle, [opts.closedNote || ''], '');
    if (closed) return box('RSVPs are closed.', [me && me.response === 'no' ? 'You said you can’t make it.' : me && me.response === 'waitlist' ? 'You’re on the waitlist. I’ll let you know if a spot opens up.' : ''], '');
    if (me && me.response === 'waitlist' && !(spots.left >= (me.plus_one_name ? 2 : 1))) {
      return box('You’re on the waitlist.', [flash, 'I’ll let you know if ' + (me.plus_one_name ? 'two spots open' : 'a spot opens') + ' up.'], 'Change your reply');
    }
    showForm();

    function showForm() {
      clear(node);
      var f = el('form', 'g-form g-rsvp');
      f.noValidate = true;
      var note = flash || (me && me.response === 'waitlist' ? 'A spot has opened up since you joined the waitlist. Grab it while it’s there!'
        : me && me.response === 'no' ? 'You said no last time. If your plans have changed, you can still say yes.'
        : spots.full ? 'All spots are taken. Say yes to join the waitlist, and I’ll let you know if one opens up.' : '');
      if (note) f.appendChild(el('p', 'g-flash', note));

      // Are you coming?
      var answers = [['yes', 'Yes']].concat(plusAllowed ? [['plus', 'Yes, plus one']] : []).concat([['no', 'No']]);
      var current = me && me.response === 'no' ? 'no' : me && me.plus_one_name ? 'plus' : 'yes';
      var noRoom = spots.left === 1;
      if (noRoom && current === 'plus') current = 'yes';
      f.appendChild(choice('answer', 'Are you coming?', answers, current, noRoom ? 'plus' : '', ids));
      var plusHint = el('p', 'g-hint', 'Only one spot left, so there’s no room for a plus one.');
      plusHint.hidden = !(plusAllowed && noRoom);
      f.appendChild(plusHint);

      var plusName = el('input', 'g-input'); plusName.maxLength = 60; plusName.autocomplete = 'off';
      plusName.value = (me && me.plus_one_name) || '';
      var plusField = textField('Your plus one’s name', plusName);
      plusField.dataset.when = 'plus';
      f.appendChild(plusField);

      // The event's own questions, for the guest and (where asked) their plus one.
      var given = (me && me.answers) || {};
      (r.questions || []).forEach(function (q) {
        [['', 'Your '], ['plus_one.', 'Your plus one’s ']].forEach(function (who) {
          if (who[0] && !q.ask_plus_one) return;
          var id = who[0] + q.id, label = who[1] + q.label.charAt(0).toLowerCase() + q.label.slice(1), part;
          if (q.type === 'text') {
            var input = el('input', 'g-input'); input.maxLength = 200; input.value = given[id] || '';
            part = textField(label, input);
          } else {
            var opts2 = q.type === 'yesno' ? [['yes', 'Yes'], ['no', 'No']] : q.options.map(function (o) { return [o, o]; });
            part = choice(id, label, opts2, given[id] || '', '', ids);
          }
          part.dataset.question = id;
          part.dataset.required = q.required ? '1' : '';
          part.dataset.when = who[0] ? 'plus' : 'yes';
          f.appendChild(part);
        });
      });

      var notes = el('textarea', 'g-input g-notes'); notes.maxLength = 500; notes.placeholder = 'Anything I should know?';
      notes.value = (me && me.note) || '';
      f.appendChild(textField('Notes', notes));

      var finalHint = el('p', 'g-hint', opts.finalNote || 'A yes is final.');
      finalHint.dataset.when = 'yes';
      if (final) f.appendChild(finalHint);

      var msg = el('p', 'g-msg'); msg.setAttribute('role', 'alert'); msg.hidden = true;
      var btn = el('button', 'g-btn'); btn.type = 'submit';
      f.appendChild(msg); f.appendChild(btn);

      function answer() { var c = f.querySelector('input[name=answer]:checked'); return c ? c.value : 'yes'; }
      function update() {
        var a = answer();
        Array.prototype.forEach.call(f.querySelectorAll('[data-when]'), function (x) {
          x.hidden = x.dataset.when === 'plus' ? a !== 'plus' : a === 'no';
        });
        btn.textContent = a !== 'no' && spots.full && !(me && me.response === 'yes') ? 'Join the waitlist' : 'Send RSVP';
        msg.hidden = true;
        f.querySelectorAll('.g-missing').forEach(function (x) { x.classList.remove('g-missing'); });
      }
      f.addEventListener('change', update);
      update();

      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (btn.disabled) return;
        var a = answer(), data = { key: key(), event: r.event.id, response: a === 'no' ? 'no' : 'yes', answers: {}, note: notes.value.trim() };
        if (a === 'plus') {
          data.plus_one_name = plusName.value.trim();
          if (!data.plus_one_name) return problem(plusField, 'Please add your plus one’s name.');
        }
        var missing = null;
        Array.prototype.forEach.call(f.querySelectorAll('[data-question]'), function (part) {
          if (part.hidden) return;
          var picked = part.querySelector('input:checked') || part.querySelector('input[type=text], input:not([type])');
          var v = picked ? (picked.type === 'radio' ? picked.value : picked.value.trim()) : '';
          if (v) data.answers[part.dataset.question] = v;
          else if (part.dataset.required && !missing) missing = part;
        });
        if (missing) return problem(missing, message('answer_required'));
        var busy = sendingState(f, btn);
        sendRsvp(data).then(function (res) {
          if (res.ok) {
            busy.saved();
            flashNext[r.event.id] = res.response === 'no' ? 'Thanks for letting me know. If your plans change, you can still say yes while there’s room.'
              : res.response === 'waitlist' && data.response === 'yes' ? 'Sorry, the last spots have just gone, so you’re on the waitlist.' : '';
            return opts.onSaved && opts.onSaved(res);
          }
          busy.done();
          if (res.error === 'signed_out') return opts.onSignedOut && opts.onSignedOut();
          var part = res.question && f.querySelector('[data-question="' + res.question + '"]');
          problem(part, message(res.error));
        }, function () { busy.done(); problem(null, message('unavailable')); });
      });
      function problem(part, text) {
        msg.textContent = text; msg.hidden = false;
        if (part) { part.classList.add('g-missing'); var i = part.querySelector('input, textarea'); if (i) i.focus(); }
      }
      node.appendChild(f);
    }
  }

  // ---- One RSVP form for several linked events (e.g. a boat and a club on one page) ----
  // `list`: one entry per event the guest is invited to, in order: {reply (the `event` reply), name ("The boat"),
  // closedTitle, closedNote (shown while its RSVPs aren't open), finalNote}. Each event gets its own Yes / Yes, plus one / No;
  // the plus one's name and the notes are asked once and sent with each. One button saves a separate RSVP per event.
  // opts: {goingTitle(name, names of the parts they're going to), goingNote, onSaved(), onSignedOut()}.
  function rsvpAll(node, list, opts) {
    opts = opts || {};
    clear(node);
    var name = '', flash = flashNext.all || ''; delete flashNext.all;
    var parts = list.map(function (p, i) {
      var r = p.reply, me = r.rsvp, spots = r.spots || {};
      if (!name && r.viewer) name = r.viewer.name || '';
      var closed = r.event.status !== 'open', final = !!(r.rules && r.rules.yes_is_final);
      var room = me && me.response === 'waitlist' && spots.left >= (me.plus_one_name ? 2 : 1);
      return { i: i, p: p, r: r, me: me, spots: spots, id: r.event.id, closed: closed, final: final, room: room,
        plusAllowed: !!(r.invite && r.invite.plus_one_allowed),
        locked: closed || (final && !!me && me.response === 'yes'),
        open: !closed && (!me || room) };
    });
    var lead = function (pt) { return pt.p.name; };
    function line(pt) {
      var m = pt.me;
      if (m && m.response === 'yes') return 'You’re going' + (m.plus_one_name ? ', with ' + m.plus_one_name : '') + '.';
      if (m && m.response === 'waitlist') return pt.room ? 'A spot has opened up since you joined the waitlist.' : 'You’re on the waitlist. I’ll let you know if a spot opens up.';
      if (m && m.response === 'no') return 'You can’t make it.';
      if (pt.closed) return pt.p.closedNote || pt.p.closedTitle || 'RSVPs are closed.';
      return '';
    }

    // Everything answered (or not open yet): a summary, with "Change your reply" while anything can still change.
    if (!parts.some(function (pt) { return pt.open; })) return summary();
    showForm();

    function summary() {
      var going = parts.filter(function (pt) { return pt.me && pt.me.response === 'yes'; });
      var title = !parts.some(function (pt) { return pt.me; }) ? parts[0].p.closedTitle || 'RSVPs are closed.'
        : going.length ? (opts.goingTitle ? opts.goingTitle(name, going.map(lead)) : 'You’re going, ' + name + '!')
        : parts.some(function (pt) { return pt.me && pt.me.response === 'waitlist'; }) ? 'You’re on the waitlist, ' + name + '.'
        : 'Thanks for letting me know, ' + name + '.';
      var b = notice(node, title, null);
      b.classList.add('g-done');
      if (flash) b.appendChild(el('p', '', flash));
      var ul = el('ul', 'g-summary');
      parts.forEach(function (pt) { var li = el('li'); li.appendChild(el('b', '', pt.p.name)); li.appendChild(el('span', '', line(pt))); ul.appendChild(li); });
      b.appendChild(ul);
      if (going.length && opts.goingNote) b.appendChild(el('p', '', opts.goingNote));
      if (parts.some(function (pt) { return !pt.locked; })) {
        var a = el('button', 'g-link', 'Change your reply'); a.type = 'button';
        a.addEventListener('click', function () { flash = ''; showForm(); });
        b.appendChild(a);
      }
    }

    function showForm() {
      clear(node);
      var f = el('form', 'g-form g-rsvp g-rsvp-all');
      f.noValidate = true;
      if (flash) f.appendChild(el('p', 'g-flash', flash));
      var plusOne = '';
      parts.forEach(function (pt) {
        var m = pt.me;
        if (m && m.plus_one_name && !plusOne) plusOne = m.plus_one_name;
        if (pt.locked) {
          var box = el('div', 'g-locked');
          box.appendChild(el('p', 'g-legend', pt.p.name));
          box.appendChild(el('p', '', line(pt) || 'RSVPs are closed.'));
          f.appendChild(box);
          return;
        }
        var note = pt.room ? 'A spot has opened up since you joined the waitlist. Grab it while it’s there!'
          : pt.spots.full && !(m && m.response === 'yes') ? 'All spots are taken. Say yes to join the waitlist, and I’ll let you know if one opens up.' : '';
        var answers = [['yes', 'Yes']].concat(pt.plusAllowed ? [['plus', 'Yes, plus one']] : []).concat([['no', 'No']]);
        var current = m && m.response === 'no' ? 'no' : m && m.plus_one_name && pt.plusAllowed ? 'plus' : 'yes';
        var noRoom = pt.spots.left === 1;
        if (noRoom && current === 'plus') current = 'yes';
        var fs = choice('answer-' + pt.i, pt.p.name, answers, current, noRoom ? 'plus' : '', pt.id);
        fs.dataset.part = pt.i;
        f.appendChild(fs);
        if (note) { var n = el('p', 'g-hint', note); f.appendChild(n); }
        if (pt.plusAllowed && noRoom) f.appendChild(el('p', 'g-hint', 'Only one spot left, so there’s no room for a plus one.'));
        // The event's own questions, for the guest and (where asked) their plus one.
        var given = (m && m.answers) || {};
        (pt.r.questions || []).forEach(function (q) {
          [['', 'Your '], ['plus_one.', 'Your plus one’s ']].forEach(function (who) {
            if (who[0] && !q.ask_plus_one) return;
            var qid = who[0] + q.id, label = pt.p.name + ': ' + who[1] + q.label.charAt(0).toLowerCase() + q.label.slice(1), part;
            if (q.type === 'text') {
              var input = el('input', 'g-input'); input.maxLength = 200; input.value = given[qid] || '';
              part = textField(label, input);
            } else {
              var o2 = q.type === 'yesno' ? [['yes', 'Yes'], ['no', 'No']] : q.options.map(function (o) { return [o, o]; });
              part = choice(qid, label, o2, given[qid] || '', '', pt.id);
            }
            part.dataset.question = qid; part.dataset.of = pt.i;
            part.dataset.required = q.required ? '1' : '';
            part.dataset.when = who[0] ? 'plus' : 'yes';
            f.appendChild(part);
          });
        });
      });
      var live = parts.filter(function (pt) { return !pt.locked; });

      var plusName = el('input', 'g-input'); plusName.maxLength = 60; plusName.autocomplete = 'off'; plusName.value = plusOne;
      var plusField = textField('Your plus one’s name', plusName);
      f.appendChild(plusField);

      var notes = el('textarea', 'g-input g-notes'); notes.maxLength = 500; notes.placeholder = 'Anything I should know?';
      notes.value = (parts.filter(function (pt) { return pt.me && pt.me.note; })[0] || { me: {} }).me.note || '';
      f.appendChild(textField('Notes', notes));

      var finalPart = live.filter(function (pt) { return pt.final; })[0];
      var finalHint = el('p', 'g-hint', (finalPart && finalPart.p.finalNote) || 'A yes is final.');
      if (finalPart) f.appendChild(finalHint);

      var msg = el('p', 'g-msg'); msg.setAttribute('role', 'alert'); msg.hidden = true;
      var btn = el('button', 'g-btn'); btn.type = 'submit';
      f.appendChild(msg); f.appendChild(btn);

      function answer(pt) { var c = f.querySelector('input[name="answer-' + pt.i + '"]:checked'); return c ? c.value : 'yes'; }
      function update() {
        var a = {};
        live.forEach(function (pt) { a[pt.i] = answer(pt); });
        Array.prototype.forEach.call(f.querySelectorAll('[data-of]'), function (x) {
          var v = a[x.dataset.of];
          x.hidden = x.dataset.when === 'plus' ? v !== 'plus' : v === 'no';
        });
        plusField.hidden = !live.some(function (pt) { return a[pt.i] === 'plus'; });
        finalHint.hidden = !live.some(function (pt) { return pt.final && a[pt.i] !== 'no'; });
        var yes = live.filter(function (pt) { return a[pt.i] !== 'no'; });
        btn.textContent = yes.length && yes.every(function (pt) { return pt.spots.full && !(pt.me && pt.me.response === 'yes'); }) ? 'Join the waitlist' : 'Send RSVP';
        msg.hidden = true;
        f.querySelectorAll('.g-missing').forEach(function (x) { x.classList.remove('g-missing'); });
      }
      f.addEventListener('change', update);
      update();

      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (btn.disabled || !live.length) return;
        var requests = [], missing = null;
        live.forEach(function (pt) {
          var a = answer(pt), data = { key: key(), event: pt.id, response: a === 'no' ? 'no' : 'yes', answers: {}, note: notes.value.trim() };
          if (a === 'plus') data.plus_one_name = plusName.value.trim();
          Array.prototype.forEach.call(f.querySelectorAll('[data-of="' + pt.i + '"]'), function (part) {
            if (part.hidden) return;
            var picked = part.querySelector('input:checked') || part.querySelector('input[type=text], input:not([type])');
            var v = picked ? (picked.type === 'radio' ? picked.value : picked.value.trim()) : '';
            if (v) data.answers[part.dataset.question] = v;
            else if (part.dataset.required && !missing) missing = part;
          });
          requests.push({ pt: pt, data: data });
        });
        if (!plusField.hidden && !plusName.value.trim()) return problem(plusField, 'Please add your plus one’s name.');
        if (missing) return problem(missing, message('answer_required'));
        var busy = sendingState(f, btn);
        // Sent together; each is saved (or not) on its own.
        Promise.all(requests.map(function (q) {
          return sendRsvp(q.data).then(function (res) { q.res = res; }, function () { q.res = { ok: false, error: 'unavailable' }; });
        })).then(function () {
          if (requests.some(function (q) { return q.res.error === 'signed_out'; })) { busy.done(); return opts.onSignedOut && opts.onSignedOut(); }
          var failed = requests.filter(function (q) { return !q.res.ok; });
          if (failed.length === requests.length) {
            busy.done();
            var q0 = failed[0], part = q0.res.question && f.querySelector('[data-of="' + q0.pt.i + '"][data-question="' + q0.res.question + '"]');
            return problem(part, (requests.length > 1 ? q0.pt.p.name + ': ' : '') + message(q0.res.error));
          }
          busy.saved();
          var notes2 = [];
          if (requests.every(function (q) { return q.data.response === 'no'; })) notes2.push('Thanks for letting me know. If your plans change, you can still say yes while there’s room.');
          requests.forEach(function (q) {
            if (q.res.ok && q.res.response === 'waitlist' && q.data.response === 'yes') notes2.push('Sorry, the last spots for ' + q.pt.p.name.replace(/^The /, 'the ') + ' have just gone, so you’re on the waitlist.');
          });
          failed.forEach(function (q) { notes2.push(q.pt.p.name + ': your reply wasn’t saved. ' + message(q.res.error) + ' Please try that part again.'); });
          flashNext.all = notes2.join(' ');
          if (opts.onSaved) opts.onSaved();
        });
      });
      function problem(part, text) {
        msg.textContent = text; msg.hidden = false;
        if (part) { part.classList.add('g-missing'); var i = part.querySelector('input, textarea'); if (i) i.focus(); }
      }
      node.appendChild(f);
    }
  }

  // The send button while an RSVP is on its way: "Sending…" and a note to keep the page open, then
  // "Saved ✓" until the page refreshes (or back to normal if it failed).
  function sendingState(f, btn) {
    var label = btn.textContent, wait = el('p', 'g-hint g-wait', 'Saving your reply. Please keep this page open.');
    btn.disabled = true; btn.textContent = 'Sending…';
    f.appendChild(wait);
    return {
      saved: function () { btn.textContent = 'Saved ✓'; wait.textContent = 'Saved. Updating the page…'; },
      done: function () { btn.disabled = false; btn.textContent = label; if (wait.parentNode) wait.parentNode.removeChild(wait); }
    };
  }

  // A row of segmented radio buttons. `scope` (e.g. the event's ID) keeps ids unique when a page has several forms.
  function choice(name, legend, options, value, disabled, scope) {
    var fs = el('fieldset', 'g-seg');
    fs.appendChild(el('legend', 'g-legend', legend));
    fs.dataset.n = options.length;
    options.forEach(function (o, i) {
      var id = 'g-' + (scope ? String(scope).replace(/\W/g, '-') + '-' : '') + name.replace(/\W/g, '-') + '-' + i;
      var input = el('input'); input.type = 'radio'; input.name = name; input.value = o[0]; input.id = id;
      input.checked = o[0] === value; input.disabled = o[0] === disabled;
      var label = el('label', '', o[1]); label.htmlFor = id;
      fs.appendChild(input); fs.appendChild(label);
    });
    return fs;
  }
  function textField(label, input) {
    var wrap = el('div', 'g-field'), id = 'g-' + Math.random().toString(36).slice(2, 8);
    var l = el('label', '', label); l.htmlFor = id; input.id = id;
    wrap.appendChild(l); wrap.appendChild(input);
    return wrap;
  }

  // ---- Who's going: "Sam", "Alex (Sam’s guest)" ----
  function going(node, list) {
    clear(node);
    var ul = el('ul', 'g-going');
    (list || []).forEach(function (g) {
      if (!g.name) return;
      ul.appendChild(el('li', '', g.name));
      if (g.plus_one) ul.appendChild(el('li', 'g-plus', g.plus_one + ' (' + g.name.split(' ')[0] + '’s guest)'));
    });
    node.appendChild(ul);
    return ul.children.length;
  }

  // ---- Answer totals for questions marked show_totals: "Beginner 2" ----
  function totals(node, questions, counts) {
    clear(node);
    var n = 0;
    (questions || []).forEach(function (q) {
      var c = counts && counts[q.id];
      if (!c) return;
      var block = el('div', 'g-totals');
      block.appendChild(el('p', 'g-legend', q.label));
      var ul = el('ul');
      Object.keys(c).forEach(function (o) {
        var li = el('li'); li.appendChild(el('span', '', o)); li.appendChild(el('b', '', String(c[o]))); ul.appendChild(li);
      });
      block.appendChild(ul); node.appendChild(block); n++;
    });
    return n;
  }

  window.Guest = {
    configured: !!API,
    call: call, key: key, forget: forget, signout: signout,
    invite: function () { return get(INVITE, session); },
    emailSignin: function () { return emailSignin; },
    // The first name an invite link in this tab belongs to (from the script), for greetings before sign-in.
    inviteName: function () { return get(INVITE_NAME, session); },
    useInvite: function (code) { set(INVITE, code, session); },
    cached: cached, cache: cache,
    signin: signin, whoami: whoami, rsvp: rsvp, rsvpAll: rsvpAll, going: going, totals: totals,
    notice: notice, UNAVAILABLE: UNAVAILABLE, message: message,
    el: el, text: text, clear: clear, safeUrl: safeUrl, external: external,
    rows: rows, row: row, groups: groups, dates: dates, daysUntil: daysUntil,
    // For the verify page: the sign-in request waiting in this browser, and where it started.
    pending: function () { return { request: get(REQUEST), back: get(RETURN) }; },
    finish: function (r) { forget(); set(KEY, r.key); set(REQUEST, ''); }
  };
})();
