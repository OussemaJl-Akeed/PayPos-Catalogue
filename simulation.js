/* Simulation catalogue PayPos — rendu de toutes les catégories sur une seule page.
   Intégration : <link href="simulation.css"> + <div id="pp-cat"></div> + data.js + auto.js + simulation.js
   (auto.js doit rester chargé : il complète window.PRODUCTS). */
(function () {
  var ROOT = document.getElementById('pp-cat'); if (!ROOT) return;
  var P = window.PRODUCTS || [], SHOW = 3, CONTACT = 'Pour plus d\'informations, contactez PayPos.';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var CH = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
  var PHONE = '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2M9.5 8.5a3.5 3.5 0 0 1 5 0M8 6.5a5.8 5.8 0 0 1 8 0"/></svg>';
  var MATS = {p01: 'BAP001', p02: 'BAP002', p03: 'CM001', p04: 'BP001', p05: 'CM002', p06: 'BP002', p07: 'BP003', p08: 'DCR001', p09: 'COK001', p10: 'BIP001', p11: 'BP004', p12: 'BAP003', i02: 'BIP002', i04: 'BAP004', i03: 'BIP003', i05: 'BIP004', t01: 'AK-T011', t02: 'AK-T012', t03: 'AK-T013', t04: 'AK-T014', t05: 'AK-T015', t06: 'AK-T016', t07: 'AK-T017', t08: 'AK-T018', t09: 'AK-T019', t10: 'AK-T020', t11: 'AK-T004', t12: 'AK-T005', t13: 'AK-T001', t14: 'AK-T007', t15: 'AK-T003', t16: 'AK-T002', t17: 'AK-T021', t18: 'AK-T022', softpos: 'S5120'};
  var mat = function (p) { return MATS[p.id] || String(p.id).toUpperCase(); };
  // catégorie affichée sous la photo, selon le préfixe du code
  var FAMILLES = { BAP: 'Automatisation des processus', BP: 'Borne de paiement', DCR: 'Dépôt cash retail', COK: 'Cash out kiosk', CM: 'Caisse monnayeur', BIP: 'Borne d’information publicitaire' };
  var famille = function (p) { return FAMILLES[mat(p).replace(/\d+$/, '')] || ''; };
  // PNG détouré (fond transparent) en priorité ; repli automatique sur le JPG d'origine si le PNG n'existe pas
  var imgUrl = function (id, n) { return 'img/' + id + '/' + n + '.png'; };
  var imgFallback = function (e) {
    var t = e.target; if (!t || t.tagName !== 'IMG' || !/\/\d+\.png$/.test(t.src)) return;
    t.src = t.src.replace(/\.png$/, '.jpg');
  };
  ROOT.addEventListener('error', imgFallback, true);
  var size = function (p) { var m = /(\d+(?:\.\d+)?)"/.exec(p.n); return m ? parseFloat(m[1]) : 0; };
  var isTpe = function (p) { return p.c === 'bancaire' || p.c === 'non-bancaire' || p.c === 'unattended'; };

  var SOFTPOS = [{
    id: 'softpos', n: 'TPE Soft POS 6.5" Android 14', s: 'Terminal NFC compatible Soft POS, imprimante 58 mm, 4G / Wi-Fi.',
    tags: ['Android 14', '6.5"', 'NFC', 'Soft POS'], n_img: 1,
    spec: [['Système', 'Android 14 (GMS)'], ['Processeur', 'Quad-core A53 2,0 GHz'], ['Mémoire', '2 Go + 32 Go (carte SD jusqu’à 256 Go)'], ['Écran', '6.5" 1600x720'],
      ['NFC', 'ISO 14443 A/B, Mifare, ISO 15693 — compatible Soft POS / MPoC'], ['Imprimante', 'Thermique 58 mm, 100 mm/s (reçu + étiquette)'], ['Caméra', 'Arrière 5 MP (scan)'],
      ['Connectivité', '4G / 3G / 2G, Wi-Fi 2,4 / 5 GHz, Bluetooth 5, GPS'], ['Batterie', 'Li-ion 7,7 V'], ['Protection', 'IP54, chute 1,2 m']]
  }];

  var DOUBLE = [{
    id: 'p12', c: 'multi', n: 'Borne multifonction double écran 42" + 22"', s: 'Borne personnalisable : écran tactile 22" et écran publicitaire 42".',
    tags: ['42" + 22"', 'Multi-touch', 'Cash en option', 'Personnalisable'], n_img: 3,
    spec: [['Structure', 'Métal, façade en pierre artificielle'], ['Couleurs', 'Large choix de couleurs'], ['Dimensions', '2240 (H) x 800 (930) (L) x 746 (P) mm'], ['Poids', 'Environ 210 kg'],
      ['Écrans', 'LCD tactile multi-touch 22" + écran publicitaire 42"'], ['Documents', 'Scanner de bureau A4 + imprimante A4'], ['Cartes', 'Clavier PIN chiffré (EPP), lecteur carte à puce et sans contact'],
      ['Scan', 'Lecteur QR et code-barres 2D'], ['Signature', 'Tablette de signature'], ['Audio / vidéo', 'Haut-parleurs, caméra Full HD et microphone'],
      ['Options', 'Filtre de confidentialité, paiement cash (pièces et billets), imprimantes, onduleur (UPS), émission de cartes, combiné téléphonique, graphismes sur mesure, Wi-Fi'],
      ['Configuration', 'Modifiable sur demande']]
  }];

  // modèles d'information présentés sur la page bornes (photos sans matricule ; fiche technique à compléter)
  var INFO = [{
    id: 'i02', n: 'Borne d\'information tactile inclinée', s: 'Grand écran tactile incliné sur pied design.', tags: ['Écran tactile', 'Sur pied design'], n_img: 1, spec: []
  }, {
    id: 'i04', n: 'Borne multifonction personnalisable', s: 'Borne personnalisable : écran tactile 22" et écran publicitaire 42".', tags: ['Multi-touch', 'Cash en option', 'Personnalisable'], n_img: 1, spec: []
  }, {
    id: 'i03', n: 'Borne d\'information design galbée', s: 'Écran tactile et haut-parleurs intégrés, bandeaux lumineux.', tags: ['Écran tactile', 'Haut-parleurs', 'Bandeaux lumineux'], n_img: 1, spec: []
  }, {
    id: 'i05', n: 'Borne d\'information sur pied', s: 'Écran tactile vertical incliné sur pied, design épuré.', tags: ['Écran tactile', 'Sur pied design'], n_img: 1, spec: []
  }];
  // bornes d'information : affichage tactile uniquement (ni imprimante, ni scanner, ni combiné)
  var AFFICHAGE = ['Fonction', 'Affichage tactile uniquement : information, orientation et publicité'];
  var INFO_SPEC = {
    i02: [['Écran', 'Grand écran tactile incliné'], ['Structure', 'Pied design, posée au sol'], AFFICHAGE],
    i03: [['Écran', 'Écran tactile'], ['Audio', 'Haut-parleurs intégrés'], ['Design', 'Façade galbée avec bandeaux lumineux'], AFFICHAGE],
    i05: [['Écran', 'Écran tactile vertical incliné'], ['Structure', 'Sur pied, design épuré'], AFFICHAGE]
  };
  INFO.forEach(function (q) { if (INFO_SPEC[q.id]) q.spec = INFO_SPEC[q.id].slice(); });
  // la borne i04 reprend la fiche technique de sa borne sœur B2823
  var REF2 = DOUBLE.filter(function (p) { return p.id === 'p12'; })[0];
  INFO.forEach(function (q) { if (q.id === 'i04' && REF2) q.spec = (REF2.spec || []).slice(); });

  // Utilisation : où chaque produit peut être utilisé (ligne ajoutée à la fiche « Caractéristiques »)
  var USE_ID = {
    p12: 'Banques, assurances, télécoms, administrations et agences : accueil, visioconférence avec un conseiller et opérations en libre-service',
    i04: 'Banques, assurances, télécoms, administrations et agences : accueil, visioconférence avec un conseiller et opérations en libre-service',
    p01: 'Administrations, transport, billetterie, assurances et lieux de service public : paiement de factures, amendes et abonnements',
    p02: 'Stations-service, parkings, gares, centres de services et lieux publics : distribution et paiement en espèces, en libre-service',
    p03: 'Commerces, pharmacies, restaurants et cafés : encaissement en espèces au comptoir, avec rendu de monnaie',
    p04: 'Grandes surfaces et supermarchés, commerces de proximité, pharmacies, boulangeries et pâtisseries, restaurants et cafés, stations-service, hôtels, enseignes de distribution',
    p05: 'Supermarchés, commerces de proximité, restauration rapide et enseignes de distribution : caisse en libre-service',
    p06: 'Commerces, billetterie, parkings et points de vente : paiement en espèces avec rendu de pièces',
    p07: 'Commerces, billetterie, parkings et points de vente : paiement en espèces avec rendu de pièces',
    p08: 'Banques, établissements financiers, microfinance, bureaux de poste et grandes enseignes : dépôt d’espèces sécurisé avec détection des faux billets. Les livreurs peuvent y déposer leurs recettes encaissées',
    p09: 'Banques, sociétés de transport de fonds et entreprises à fort volume d’espèces : dépôt et retrait en liasse',
    p10: 'Administrations, hôpitaux, hôtels, centres commerciaux et établissements d’enseignement : information, orientation et commande',
    p11: 'Stations-service, parkings, gares et espaces extérieurs : paiement et information accessibles en continu',
    i02: 'Halls d’accueil, administrations, hôpitaux et centres commerciaux : information et orientation des visiteurs',
    i03: 'Halls d’accueil, administrations, banques et centres commerciaux : information, orientation et service aux visiteurs',
    i05: 'Halls d’accueil, administrations, hôpitaux et centres commerciaux : information et orientation des visiteurs',
    softpos: 'Solution Soft POS : le smartphone Android devient un terminal de paiement sans contact. Commerçants, livreurs, artisans et agents sur le terrain'
  };
  var USE_C = {
    'bancaire': 'Commerces, restaurants et cafés, pharmacies, hôtels et livraison à domicile : encaissement par carte bancaire',
    'non-bancaire': 'Agents, points de vente et services de proximité : factures, recharges et paiements de services. Utilisable aussi en restauration (restaurants et cafés), pour la gestion des cartes cadeaux et la gestion de wallet (portefeuille électronique)',
    'unattended': 'Distributeurs, bornes, parkings et équipements en libre-service : paiement sans surveillance'
  };
  [P, SOFTPOS, DOUBLE, INFO].forEach(function (list) {
    list.forEach(function (q) {
      var u = USE_ID[q.id] || USE_C[q.c]; if (!u) return;
      q.spec = (q.spec || []).filter(function (r) { return r[0] !== 'Utilisation'; });
      q.spec.push(['Utilisation', u]);
    });
  });

  var SCOPE = ROOT.getAttribute('data-scope') || '';
  var GROUPS = [
    {
      id: 'bornes', t: 'Bornes', d: 'Bornes en libre-service pour encaisser, informer et déposer du cash.', cats: [
        { id: 'multi', t: 'Automatisation des processus', d: 'Paiement, rendu de monnaie billets et pièces, imprimante de tickets et combiné téléphonique.', items: P.filter(function (p) { return p.c === 'multi'; }).concat(DOUBLE) },
        { id: 'info', t: 'Borne d\'information publicitaire', d: 'Écran tactile pour l\'information, la commande et le paiement, en intérieur ou en extérieur.', items: P.filter(function (p) { return p.c === 'tactile'; }) },
        { id: 'depot', t: 'Dépôt cash retail', d: 'Détection de faux billets, comptage et tri.', items: P.filter(function (p) { return p.c === 'depot'; }) },
        { id: 'caisse', t: 'Caisse monnayeur', d: 'Accepteur de billets, monnayeur, rendu de monnaie et imprimante de tickets.', env: 'img/env/caisse.webp', items: P.filter(function (p) { return p.c === 'cash'; }) }
      ]
    },
    {
      id: 'tpe', t: 'TPE', d: 'Terminaux de paiement bancaires, non bancaires, Soft POS et unattended.', cats: [
        { id: 'bancaire', t: 'TPE bancaire', d: 'Terminaux Android certifiés EMV : puce, sans contact, piste magnétique et imprimante intégrée.', items: P.filter(function (p) { return p.c === 'bancaire'; }) },
        { id: 'non-bancaire', t: 'TPE non bancaire', d: 'Terminaux Android pour factures, recharges et services : NFC, imprimante et scan.', items: P.filter(function (p) { return p.c === 'non-bancaire'; }) },
        { id: 'tpe5', t: 'TPE 5 pouces', d: 'Terminaux compacts de 5 à 5,5 pouces.', items: P.filter(function (p) { return (p.c === 'bancaire' || p.c === 'non-bancaire') && size(p) >= 5 && size(p) <= 5.5; }) },
        { id: 'softpos', t: 'Solution Soft POS', d: 'Le smartphone Android devient un terminal de paiement sans contact.', items: SOFTPOS },
        { id: 'unattended', t: 'TPE unattended', d: 'Terminaux de paiement à intégrer dans une borne, un distributeur ou un horodateur.', items: P.filter(function (p) { return p.c === 'unattended'; }) }
      ]
    }
  ];

  if (SCOPE) GROUPS = GROUPS.filter(function (g) { return g.id === SCOPE; });

  // Mode « sélection » (data-curated="1") : un seul modèle / une seule photo par type, sans galerie
  if (ROOT.getAttribute('data-curated')) {
    var ALL = P.concat(SOFTPOS, DOUBLE, INFO);
    var pick = function (ids) {
      return ids.map(function (id) { return ALL.filter(function (p) { return p.id === id; })[0]; })
        .filter(Boolean).map(function (p) { var q = {}; for (var k in p) q[k] = p[k]; q.n_img = 1; return q; });
    };
    GROUPS = [
      {
        id: 'bornes', t: 'Bornes', d: 'Bornes en libre-service pour encaisser, informer et déposer du cash.', cats: [
          { id: 'paiement', t: 'Borne de paiement', d: 'Visioconférence avec un agent, borne sur pied standard et borne anti-vandale.', items: pick(['p12', 'p01', 'p02', 'p04']) },
          { id: 'info', t: 'Borne d\'information publicitaire', d: 'Écran tactile pour l\'information, la commande et le paiement : montage mural, desktop ou sur pied.', items: pick(['p10', 'p11']) },
          { id: 'depot', t: 'Dépôt cash retail', d: 'Détection de faux billets, comptage et tri.', items: pick(['p08']) },
          { id: 'depot-bulk', t: 'Cash out kiosk', d: 'Dépôt de billets en liasse (bulk) avec coffre sécurisé.', items: pick(['p09']) }
        ]
      },
      {
        id: 'tpe', t: 'TPE', d: 'Terminaux de paiement bancaire, non bancaire, Soft POS et unattended.', cats: [
          { id: 'bancaire', t: 'TPE bancaire', d: 'Terminal Android certifié EMV : puce, sans contact, piste magnétique et imprimante intégrée.', items: pick(['t06']) },
          { id: 'non-bancaire', t: 'TPE non bancaire', d: 'Terminal Android pour factures, recharges et services : NFC, imprimante et scan.', items: pick(['t11']) },
          { id: 'softpos', t: 'Solution Soft POS', d: 'Le smartphone Android devient un terminal de paiement sans contact.', items: pick(['softpos']) },
          { id: 'unattended', t: 'TPE unattended', d: 'Terminal de paiement non surveillé, à intégrer dans une borne ou un distributeur.', items: pick(['t17']) }
        ]
      }
    ];
    if (SCOPE) GROUPS = GROUPS.filter(function (g) { return g.id === SCOPE; });
    // une seule grille par groupe ; la catégorie devient une étiquette + un filtre
    SHOW = 99; ROOT.classList.add('ppc-cur');
    GROUPS = GROUPS.map(function (g) {
      var all = [];
      g.cats.forEach(function (c) { c.items.forEach(function (p) { var q = {}; for (var k in p) q[k] = p[k]; q.catId = c.id; q.catT = famille(p) || c.t; all.push(q); }); });
      return { id: g.id, t: g.t, d: g.d, filters: g.cats, cats: [{ id: g.id + '-all', t: g.t, d: g.d, items: all }] };
    });
  }

  function card(p) {
    var ph = p.n_img > 0 ? '<img src="' + imgUrl(p.id, 1) + '" alt="' + esc(p.n) + '" loading="lazy">' : PHONE;
    return '<article class="ppc-card" data-id="' + esc(p.id) + '" data-cat="' + esc(p.catId || '') + '"><div class="ppc-ph">' + (p.nomat ? '' : '<span class="ppc-mat">' + esc(mat(p)) + '</span>') + '' + ph + '</div><div class="ppc-bd">' + (p.catT ? '<span class="ppc-kind">' + esc(p.catT) + '</span>' : '') + '<h4>' + esc(p.n) + '</h4><p>' + esc(p.s) + '</p><div class="ct">' + CONTACT + '</div><div class="bt"><button class="ppc-btn" type="button" data-act="detail" aria-expanded="false">Voir le détail ' + CH + '</button></div></div><div class="ppc-detail" hidden></div></article>';
  }

  function detail(p, maxPhotos) {
    var n = maxPhotos ? Math.min(p.n_img || 0, maxPhotos) : (p.n_img || 0), big = n > 0 ? '<img src="' + imgUrl(p.id, 1) + '" alt="' + esc(p.n) + '">' : PHONE;
    var th = n > 1 ? '<div class="ppc-th">' + Array.from({ length: n }, function (_, i) { return '<button type="button" data-i="' + (i + 1) + '" class="' + (i ? '' : 'on') + '" aria-label="Photo ' + (i + 1) + '"><img src="' + imgUrl(p.id, i + 1) + '" alt=""></button>'; }).join('') + '</div>' : '';
    var tags = '<div class="ppc-tags">' + (p.nomat ? '' : '<span class="mt">Référence ' + esc(mat(p)) + '</span>') + (p.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>';
    var spec = (p.spec || []).length ? '<div class="ppc-spec"><h5>Caractéristiques</h5><dl style="margin:0">' + p.spec.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl></div>' : '';
    return '<div class="ppc-gal"><div class="big">' + big + '</div>' + th + '</div><div>' + tags + spec + '<div class="ppc-info">' + CONTACT + '</div><div class="ppc-actions"><button class="ppc-btn ghost" type="button" data-act="close">Fermer</button></div></div>';
  }

  function section(c) {
    var env = c.env ? '<div class="ppc-env" data-env="' + esc(c.env) + '" hidden></div>' : '';
    var items = c.items || [];
    var body = items.length ? '<div class="ppc-grid">' + items.map(card).join('') + '</div>' + (items.length > SHOW ? '<div class="ppc-more"><button class="ppc-btn ghost" type="button" data-act="more">Voir plus (' + (items.length - SHOW) + ') ' + CH + '</button></div>' : '') : '<div class="ppc-empty">' + esc(c.empty || 'Bientôt disponible.') + '</div>';
    return '<section class="ppc-cat" id="cat-' + c.id + '"><header><h3>' + esc(c.t) + '</h3><p>' + esc(c.d) + '</p>' + (items.length ? '<small>' + items.length + ' modèle' + (items.length > 1 ? 's' : '') + '</small>' : '') + '</header>' + env + body + '</section>';
  }

  var navCur = '<nav class="ppc-nav"><div class="row">' + GROUPS.map(function (g) { return g.filters ? '<button type="button" class="on" data-flt="" data-g="' + g.id + '">Tous</button>' + g.filters.map(function (c) { return '<button type="button" data-flt="' + c.id + '" data-g="' + g.id + '">' + esc(c.t) + '</button>'; }).join('') : ''; }).join('') + '</div></nav>';
  var nav = '<nav class="ppc-nav"><div class="row">' + GROUPS.map(function (g) { return (SCOPE ? '' : '<b>' + esc(g.t) + '</b>') + g.cats.map(function (c) { return '<a href="#cat-' + c.id + '">' + esc(c.t) + '</a>'; }).join(''); }).join('') + '</div></nav>';
  ROOT.className = (ROOT.className + ' ppc').trim();
  var HERO = '<div class="ppc-hero"><div class="tx"><h3>Bornes en libre-service</h3><p>Encaisser, informer, déposer du cash : des bornes adaptées à chaque métier.</p></div><img class="k k1" src="img/hero/red.png" alt=""><img class="k k2" src="img/hero/green.png" alt=""></div>';
  ROOT.innerHTML = (ROOT.classList.contains('ppc-cur') ? navCur : nav) + GROUPS.map(function (g) { return '<div class="ppc-group" id="grp-' + g.id + '">' + (SCOPE ? '' : '<h2>' + esc(g.t) + '</h2><p>' + esc(g.d) + '</p>') + (g.id === 'bornes' && !SCOPE ? HERO : '') + g.cats.map(section).join('') + '</div>'; }).join('');

  // images d'environnement : affichées dès qu'un fichier existe, sinon l'espace réservé reste visible
  Array.prototype.forEach.call(ROOT.querySelectorAll('.ppc-env[data-env]'), function (el) {
    el.dataset.env.split('|').forEach(function (src) {
      var im = new Image(); im.onload = function () { el.hidden = false; el.appendChild(im); }; im.alt = 'Borne installée en caisse'; im.src = src;
    });
  });
  // les articles au-delà des 4 premiers sont masqués jusqu'à « Voir plus »
  Array.prototype.forEach.call(ROOT.querySelectorAll('.ppc-cat'), function (s) {
    Array.prototype.forEach.call(s.querySelectorAll('.ppc-card'), function (c, i) { if (i >= SHOW) c.hidden = true; });
  });

  function closeAll(except, scope) {
    Array.prototype.forEach.call((scope || ROOT).querySelectorAll('.ppc-card.open'), function (c) {
      if (c === except) return;
      c.classList.remove('open'); c.querySelector('.ppc-detail').hidden = true; c.querySelector('[data-act="detail"]').setAttribute('aria-expanded', 'false');
    });
  }
  function toggle(c) {
    var willOpen = !c.classList.contains('open'); closeAll(willOpen ? c : null, c.closest('.ppc') || ROOT);
    var d = c.querySelector('.ppc-detail');
    if (willOpen) {
      if (!d.innerHTML) d.innerHTML = detail(P.concat(SOFTPOS, DOUBLE, INFO).filter(function (p) { return p.id === c.dataset.id; })[0], +(c.closest('[data-photos]') || { dataset: {} }).dataset.photos || 0);
      c.classList.add('open'); d.hidden = false;
      setTimeout(function () { c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 60);
    } else { c.classList.remove('open'); d.hidden = true; }
    c.querySelector('[data-act="detail"]').setAttribute('aria-expanded', String(willOpen));
  }

  function onClick(e) {
    var fb = e.target.closest('.ppc-nav button[data-flt]');
    if (fb) {
      Array.prototype.forEach.call(ROOT.querySelectorAll('.ppc-nav button'), function (b) { b.classList.toggle('on', b === fb); });
      closeAll(null);
      Array.prototype.forEach.call(ROOT.querySelectorAll('.ppc-card'), function (c) { c.hidden = !!fb.dataset.flt && c.dataset.cat !== fb.dataset.flt; });
      return;
    }
    var th = e.target.closest('.ppc-th button');
    if (th) {
      var c = th.closest('.ppc-card'), id = c.dataset.id, g = c.querySelector('.ppc-gal');
      g.querySelector('.big img').src = imgUrl(id, th.dataset.i);
      Array.prototype.forEach.call(g.querySelectorAll('.ppc-th button'), function (b) { b.classList.toggle('on', b === th); });
      return;
    }
    var b = e.target.closest('button[data-act]'); if (!b) return;
    var card_ = b.closest('.ppc-card'), act = b.dataset.act;
    if (act === 'detail') toggle(card_);
    else if (act === 'close') { toggle(card_); card_.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    else if (act === 'more') {
      var s = b.closest('.ppc-cat'), hidden = s.querySelectorAll('.ppc-card[hidden]');
      if (hidden.length) { Array.prototype.forEach.call(hidden, function (c) { c.hidden = false; }); b.firstChild.nodeValue = 'Voir moins '; b.dataset.open = '1'; }
      else {
        closeAll(null);
        Array.prototype.forEach.call(s.querySelectorAll('.ppc-card'), function (c, i) { if (i >= SHOW) c.hidden = true; });
        b.firstChild.nodeValue = 'Voir plus (' + (s.querySelectorAll('.ppc-card').length - SHOW) + ') ';
      }
    }
  }
  ROOT.addEventListener('click', onClick);

  // sélection de modèles mise en avant ailleurs sur la page : <div id="pp-feat" data-ids="p12,p01" data-kind="Borne de paiement"></div>
  Array.prototype.forEach.call(document.querySelectorAll('.pp-feat, #pp-feat'), function (FEAT) {
    var all = P.concat(SOFTPOS, DOUBLE, INFO), kind = FEAT.dataset.kind || '';
    var sel = (FEAT.dataset.ids || '').split(',').map(function (id) { return all.filter(function (p) { return p.id === id.trim(); })[0]; }).filter(Boolean).map(function (p) { var q = {}; for (var k in p) q[k] = p[k]; q.catT = famille(p) || kind; if (FEAT.dataset.photos) q.n_img = Math.min(q.n_img || 0, +FEAT.dataset.photos); return q; });
    FEAT.className = (FEAT.className + ' ppc ppc-feat').trim();
    FEAT.innerHTML = '<div class="ppc-grid">' + sel.map(card).join('') + '</div>';
    FEAT.addEventListener('click', onClick);
    FEAT.addEventListener('error', imgFallback, true);
  });
  // Gammes cliquables : un clic sur la carte ouvre, en dessous, la fiche du modèle (animation) ; Fermer / défilement la referment
  (function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.sol[data-gm]'));
    var cur = null, io = null, busy = false;
    var CHEV = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg>';
    function place(c, p) {
      var kids = Array.prototype.slice.call(c.parentNode.children).filter(function (k) { return k.classList.contains('sol'); });
      var top = c.offsetTop, last = c;
      kids.forEach(function (k) { if (Math.abs(k.offsetTop - top) < 8) last = k; });
      last.parentNode.insertBefore(p, last.nextSibling);
    }
    function openGm(c) {
      var p = document.getElementById(c.dataset.gm); if (!p) return;
      if (cur && cur !== c) closeGm(cur, true);
      var card = p.querySelector('.ppc-card');
      if (card && !card.classList.contains('open')) { busy = true; card.querySelector('[data-act="detail"]').click(); busy = false; }
      p.hidden = false; place(c, p); cur = c;
      c.classList.add('gm-on'); c.setAttribute('aria-expanded', 'true'); p.setAttribute('aria-hidden', 'false');
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        p.classList.add('open');
        setTimeout(function () { p.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
      }); });
      setTimeout(function () {
        if (cur !== c || !('IntersectionObserver' in window)) return;
        io = new IntersectionObserver(function () {
          if (cur !== c) return;
          var r = p.getBoundingClientRect();
          if (r.height > 40 && (r.bottom < 0 || r.top > window.innerHeight)) closeGm(c);
        }, { threshold: [0, 1] });
        io.observe(p);
      }, 1500);
    }
    function closeGm(c, quick) {
      var p = document.getElementById(c.dataset.gm); if (!p) return;
      if (io) { io.disconnect(); io = null; }
      p.classList.remove('open'); p.setAttribute('aria-hidden', 'true');
      c.classList.remove('gm-on'); c.setAttribute('aria-expanded', 'false');
      if (cur === c) cur = null;
      setTimeout(function () { if (!p.classList.contains('open')) p.hidden = true; }, 650);
    }
    cards.forEach(function (c) {
      c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('aria-expanded', 'false');
      var bd = c.querySelector('.bd'); if (bd) bd.insertAdjacentHTML('beforeend', '<span class="gm-hint">Voir le modèle ' + CHEV + '</span>');
      c.addEventListener('click', function () { c.classList.contains('gm-on') ? closeGm(c) : openGm(c); });
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
      var p = document.getElementById(c.dataset.gm);
      if (p) p.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-act="close"], button[data-act="detail"]');
        if (b && !busy) { e.stopPropagation(); closeGm(c); c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }, true);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur) closeGm(cur); });
  })();
})();
