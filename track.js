/* Suivi des visites du catalogue : envoie vers le Google Sheet (via Apps Script).
   Mesure : qui (ID anonyme + lieu/appareil), quand, combien de temps actif, combien de fois, quelles fiches. */
(function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwAB3rQBqS3bBPAwcvfiu3dabe0z16orBrUtTli-cHMCGWwQLiE2c56k8Q6bXk2ksNp/exec';
  try { if (/[?&]track=1/.test(location.search)) localStorage.removeItem('pp_notrack'); } catch (e) {}
  try { if (localStorage.getItem('pp_notrack')) return; } catch (e) {}
  if (/admin/i.test(location.pathname)) return;

  var ls = {};
  try { ls = localStorage; } catch (e) {}
  var vid = ls.pp_vid || (ls.pp_vid = 'v' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36));
  var sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  var active = 0, started = false, info = {};

  function send(o, beacon) {
    try {
      o.sid = sid; o.vid = vid;
      var body = JSON.stringify(o);
      if (beacon && navigator.sendBeacon) { try { if (navigator.sendBeacon(URL, new Blob([body], { type: 'text/plain' }))) return; } catch (e2) {} }
      fetch(URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: body });
    } catch (e) {}
  }

  function ua() {
    var u = navigator.userAgent, b = 'Autre', o = 'Autre';
    if (/Edg\//.test(u)) b = 'Edge'; else if (/OPR\/|Opera/.test(u)) b = 'Opera'; else if (/SamsungBrowser/.test(u)) b = 'Samsung'; else if (/Firefox\//.test(u)) b = 'Firefox'; else if (/Chrome\//.test(u)) b = 'Chrome'; else if (/Safari\//.test(u)) b = 'Safari';
    if (/Windows/.test(u)) o = 'Windows'; else if (/Android/.test(u)) o = 'Android'; else if (/iPhone|iPad|iPod/.test(u)) o = 'iOS'; else if (/Mac OS X/.test(u)) o = 'macOS'; else if (/Linux/.test(u)) o = 'Linux';
    var d = /iPad|Tablet/.test(u) ? 'Tablette' : /Mobi|iPhone|Android/.test(u) ? 'Mobile' : 'Ordinateur';
    return { browser: b, os: o, device: d };
  }

  function pageName() {
    var h = decodeURIComponent(location.hash.replace(/^#\/?/, '')), p = h.split('/');
    try {
      if (p[0] === 'p') { var x = (window.PRODUCTS || []).filter(function (q) { return q.id === p[1]; })[0]; return 'Fiche : ' + (x ? x.n : p[1]); }
      if (p[0] === 'c') { var c = (window.CATS || []).filter(function (q) { return q.id === p[1]; })[0]; return 'Catégorie : ' + (c ? c.t : p[1]); }
      if (p[0] === 's') return 'Recherche : ' + h.slice(2);
    } catch (e) {}
    return p[0] === 'bornes' ? 'Accueil (Bornes)' : p[0] === 'tpe' ? 'Accueil (TPE)' : 'Accueil';
  }

  function start() {
    if (started) return; started = true;
    var a = ua(), ref = '';
    try { ref = document.referrer ? new window.URL(document.referrer).hostname : 'Direct'; } catch (e) { ref = 'Direct'; }
    send({ t: 'start', site: window.PP_SITE || 'catalogue', page: pageName(), ip: info.ip, city: info.city, country: info.country, isp: info.isp, device: a.device, browser: a.browser, os: a.os,
      screen: screen.width + 'x' + screen.height, lang: navigator.language, tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || ''), ref: ref });
  }

  // lieu (pays / ville / IP) via un service gratuit ; si trop lent, on démarre sans
  var t0 = setTimeout(start, 2500);
  try {
    fetch('https://ipwho.is/').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.success !== false) { info = { ip: j.ip, city: j.city, country: j.country, isp: (j.connection && (j.connection.isp || j.connection.org)) || '' }; }
    }).catch(function () {}).then(function () { clearTimeout(t0); start(); });
  } catch (e) { start(); }

  // temps actif : compte uniquement quand l'onglet est visible
  // temps actif mesuré à l'horloge (fiable sur mobile, où les minuteurs sont ralentis en arrière-plan)
  var accT = Date.now(), accV = !document.hidden, accS = 0;
  function acc() { var n = Date.now(); if (accV) accS += (n - accT) / 1000; accT = n; accV = !document.hidden; active = Math.round(accS); }
  setInterval(acc, 1000);
  setInterval(function () { acc(); if (started && !document.hidden) send({ t: 'ping', dur: active }); }, 15000);
  document.addEventListener('visibilitychange', function () { acc(); if (started) send({ t: 'ping', dur: active }, document.hidden); });
  addEventListener('pagehide', function () { acc(); if (started) send({ t: 'ping', dur: active }, true); });

  // chaque page / fiche consultée
  var last = pageName();
  addEventListener('hashchange', function () {
    var n = pageName(); if (n === last) return; last = n;
    if (started) send({ t: 'view', page: n, dur: active });
  });
  // ---- mesures détaillées : envoyées comme évènements « @... » (le tableau de bord les décode) ----
  function ev(x) { acc(); if (started) send({ t: 'view', page: '@' + x, dur: active }, document.hidden); }
  function clean(x) { return String(x == null ? '' : x).replace(/\|/g, '').slice(0, 60); }

  // environnement : thème, connexion, campagne UTM, vitesse de chargement, taille de fenêtre
  setTimeout(function () {
    try {
      var th = (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'sombre' : 'clair';
      var cn = (navigator.connection && navigator.connection.effectiveType) || '?';
      var q = new URLSearchParams(location.search);
      var utm = [q.get('utm_source'), q.get('utm_medium'), q.get('utm_campaign')].filter(Boolean).join('/');
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      var ld = nav ? Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd || 0) : 0;
      ev('env|' + th + '|' + cn + '|' + clean(utm) + '|' + ld + '|' + innerWidth + 'x' + innerHeight);
    } catch (e) {}
  }, 3500);

  // défilement : plus grand % de la page parcouru
  var maxSc = 0, scSent = {}, scTimer = 0, scFinal = -1;
  function scrollPct() {
    var d = document.documentElement, h = Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0);
    return h > 0 ? Math.min(100, Math.round((window.pageYOffset + innerHeight) / h * 100)) : 0;
  }
  function chkScroll() {
    var p = scrollPct(); if (p > maxSc) maxSc = p;
    [10, 25, 50, 75, 95].forEach(function (m) { if (maxSc >= m && !scSent[m]) { scSent[m] = 1; ev('sc|' + m); } });
  }
  addEventListener('scroll', function () { if (!scTimer) scTimer = setTimeout(function () { scTimer = 0; chkScroll(); }, 300); }, { passive: true });
  setTimeout(chkScroll, 4000);

  // temps passé sur chaque page / fiche
  var pgName = pageName(), pgStart = 0;
  function leave() {
    var s = active - pgStart;
    if (started && s >= 2) { ev('t|' + clean(pgName) + '|' + s); pgStart = active; }
  }
  addEventListener('hashchange', function () {
    var n = pageName(); if (n === pgName) return;
    leave(); pgName = n; pgStart = active; setTimeout(chkScroll, 800);
  });
  function flush() {
    leave(); chkScroll();
    if (started && maxSc > 0 && maxSc !== scFinal && !scSent[maxSc]) { scFinal = maxSc; ev('sc|' + maxSc); }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);

  // actions : appel, e-mail, WhatsApp, lien externe, bouton (une fois par action et par visite)
  var acted = {};
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a,button') : null; if (!el) return;
    var h = el.getAttribute('href') || '', label = '';
    if (/^tel:/i.test(h)) label = 'Appel';
    else if (/^mailto:/i.test(h)) label = 'E-mail';
    else if (/wa\.me|whatsapp/i.test(h)) label = 'WhatsApp';
    else if (/^https?:/i.test(h) && h.indexOf(location.host) < 0) { try { label = 'Lien externe : ' + new window.URL(h).hostname; } catch (x) {} }
    else if (h.charAt(0) === '#') return;
    else { var tx = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28); if (tx) label = 'Bouton : ' + tx; }
    label = clean(label);
    if (!label || acted[label]) return; acted[label] = 1; ev('act|' + label);
  }, true);
})();
