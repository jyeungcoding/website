// Landing page for the link in the sign-in email (/events/verify/?t=TOKEN).
// It approves the sign-in request. The page that asked for the email notices within a few seconds and signs in.
// If that request was made in this browser, this page finishes the sign-in itself and links back.
(function () {
  var G = window.Guest, box = document.querySelector('.verify');
  var token = new URLSearchParams(location.search).get('t') || '';
  history.replaceState(null, '', location.pathname); // keep the token out of the address bar and history

  function show(title, text, link) {
    var n = G.notice(box, title, text);
    if (link) { var p = G.el('p'), a = G.el('a', 'g-link', link[0]); a.href = link[1]; p.appendChild(a); n.appendChild(p); }
  }
  if (!token) return show('This link doesn’t look right', 'Please use the link in your most recent sign-in email, or request a new code.', ['Go to Events', '/events/']);

  G.call('approve', { token: token }).then(function (r) {
    if (!r.ok) return show('This link has expired', 'Sign-in links last 10 minutes and work once. Please request a new code.', ['Go to Events', '/events/']);
    var here = G.pending();
    if (!here.request) return show('You’re signed in', 'Go back to the page where you asked to sign in. It will carry on by itself in a few seconds.');
    // The request started in this browser: finish it here.
    G.call('poll', { request: here.request }).then(function (p) {
      if (p.ok && p.key) G.finish(p);
      show('You’re signed in', 'Welcome back' + (p && p.name ? ', ' + p.name : '') + '.', ['Continue', here.back || '/events/']);
    }, function () { show('You’re signed in', '', ['Continue', here.back || '/events/']); });
  }, function () { show(G.UNAVAILABLE.title, 'Sign-in is temporarily unavailable. Please try again later.'); });
})();
