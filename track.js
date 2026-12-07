/* Suivi des visites du catalogue : envoie vers le Google Sheet (via Apps Script).
   Mesure : qui (ID anonyme + lieu/appareil), quand, combien de temps actif, combien de fois, quelles fiches. */
(function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwAB3rQBqS3bBPAwcvfiu3dabe0z16orBrUtTli-cHMCGWwQLiE2c56k8Q6bXk2ksNp/exec';
  try { if (localStorage.getItem('pp_notrack')) return; } catch (e) {}
  if (/admin/i.test(location.pathname)) return;

  var ls = {};
  try { ls = localStorage; } catch (e) {}
  var vid = ls.pp_vid || (ls.pp_vid = 'v' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36));
  var sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  var active = 0, started = false, info = {};

  function send(o) {
    try {
      o.sid = sid; o.vid = vid;
      fetch(URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o) });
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
    send({ t: 'start', site: 'catalogue', page: pageName(), ip: info.ip, city: info.city, country: info.country, isp: info.isp, device: a.device, browser: a.browser, os: a.os,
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
  setInterval(function () { if (!document.hidden) active++; }, 1000);
  setInterval(function () { if (started && !document.hidden) send({ t: 'ping', dur: active }); }, 15000);
  document.addEventListener('visibilitychange', function () { if (started) send({ t: 'ping', dur: active }); });
  addEventListener('pagehide', function () { if (started) send({ t: 'ping', dur: active }); });

  // chaque page / fiche consultée
  var last = pageName();
  addEventListener('hashchange', function () {
    var n = pageName(); if (n === last) return; last = n;
    if (started) send({ t: 'view', page: n, dur: active });
  });
})();
