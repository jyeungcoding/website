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
  function call(action, data) {
    if (!API) return Promise.reject(unavailable());
    var body = { action: action };
    Object.keys(data || {}).forEach(function (k) { body[k] = data[k]; });
    // Plain text, so the browser doesn't send a CORS preflight, which Apps Script can't answer.
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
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
        btn.disabled = true; var label = btn.textContent; btn.textContent = 'Sending…';
        call('rsvp', data).then(function (res) {
          btn.disabled = false; btn.textContent = label;
          if (res.ok) {
            flashNext[r.event.id] = res.response === 'no' ? 'Thanks for letting me know. If your plans change, you can still say yes while there’s room.'
              : res.response === 'waitlist' && data.response === 'yes' ? 'Sorry, the last spots have just gone, so you’re on the waitlist.' : '';
            return opts.onSaved && opts.onSaved(res);
          }
          if (res.error === 'signed_out') return opts.onSignedOut && opts.onSignedOut();
          var part = res.question && f.querySelector('[data-question="' + res.question + '"]');
          problem(part, message(res.error));
        }, function () { btn.disabled = false; btn.textContent = label; problem(null, message('unavailable')); });
      });
      function problem(part, text) {
        msg.textContent = text; msg.hidden = false;
        if (part) { part.classList.add('g-missing'); var i = part.querySelector('input, textarea'); if (i) i.focus(); }
      }
      node.appendChild(f);
    }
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
    signin: signin, whoami: whoami, rsvp: rsvp, going: going, totals: totals,
    notice: notice, UNAVAILABLE: UNAVAILABLE, message: message,
    el: el, text: text, clear: clear, safeUrl: safeUrl, external: external,
    rows: rows, row: row, groups: groups, dates: dates, daysUntil: daysUntil,
    // For the verify page: the sign-in request waiting in this browser, and where it started.
    pending: function () { return { request: get(REQUEST), back: get(RETURN) }; },
    finish: function (r) { forget(); set(KEY, r.key); set(REQUEST, ''); }
  };
})();
