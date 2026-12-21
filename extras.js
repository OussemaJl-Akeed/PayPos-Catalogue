/* Akeed · extras : (1) tri des tableaux en cliquant sur l'en-tête (produit, prix, statut...) (2) assistant déplaçable.
 * Fichier autonome : fonctionne sur le site Fournisseurs et sur le tableau de bord admin. */
(function () {
  /* ---------- 1. tri des tableaux ---------- */
  var css = document.createElement("style");
  css.textContent =
    "th.xsort{cursor:pointer;user-select:none}th.xsort:hover{color:var(--ink,#0f1a2b)}" +
    "th.xsort::after{content:' \\2195';opacity:.35;font-size:11px}th.xsort[data-dir=asc]::after{content:' \\25B2';opacity:1;color:#2f7bd6}th.xsort[data-dir=desc]::after{content:' \\25BC';opacity:1;color:#2f7bd6}" +
    ".bot-head,.bot-fab{touch-action:none}.bot-head{cursor:move}.bot-fab{cursor:grab}";
  document.head.appendChild(css);

  var state = new WeakMap(); // table -> {i, dir}
  function num(s) {
    var m = String(s).replace(/[\u00a0\s]/g, "").replace(",", ".").match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }
  function cellText(r, i) { var c = r.cells[i]; return c ? c.innerText.replace(/\s+/g, " ").trim() : ""; }
  function sortedRows(t, st) {
    var body = t.tBodies[0], rows = Array.prototype.slice.call(body.rows);
    var keys = rows.map(function (r) { return cellText(r, st.i); });
    var nums = keys.map(num), withNum = nums.filter(function (n) { return n !== null; }).length;
    var numeric = withNum > 0 && withNum >= keys.length * 0.5;
    var k = rows.map(function (r, j) { return { r: r, t: keys[j], n: nums[j], empty: numeric ? nums[j] === null : keys[j] === "" || keys[j] === "—" }; });
    k.sort(function (a, b) {
      if (a.empty !== b.empty) return a.empty ? 1 : -1; // les cellules vides (ex. « prix non reçu ») restent en bas
      var d = numeric ? a.n - b.n : a.t.localeCompare(b.t, "fr", { numeric: true, sensitivity: "base" });
      return st.dir === "asc" ? d : -d;
    });
    return k.map(function (x) { return x.r; });
  }
  function apply(t) {
    var st = state.get(t); if (!st || !t.tBodies[0]) return;
    var rows = sortedRows(t, st), body = t.tBodies[0], cur = Array.prototype.slice.call(body.rows), same = rows.every(function (r, j) { return r === cur[j]; });
    if (!same) rows.forEach(function (r) { body.appendChild(r); });
    var ths = t.tHead.rows[0].cells;
    for (var j = 0; j < ths.length; j++) { if (j === st.i) ths[j].dataset.dir = st.dir; else delete ths[j].dataset.dir; }
  }
  function decorate(t) {
    if (t._xs || !t.tHead || !t.tHead.rows[0] || !t.tBodies[0]) return;
    var ths = t.tHead.rows[0].cells; if (ths.length < 2) return;
    t._xs = 1;
    Array.prototype.forEach.call(ths, function (th, i) {
      th.classList.add("xsort");
      th.title = "Cliquer pour trier";
      th.addEventListener("click", function () {
        var st = state.get(t), dir = st && st.i === i && st.dir === "asc" ? "desc" : "asc";
        state.set(t, { i: i, dir: dir }); apply(t);
      });
    });
  }
  var timer;
  function scan() {
    document.querySelectorAll("table").forEach(function (t) {
      // tableaux avec lignes de groupe (colspan) : on ne les trie pas
      var b = t.tBodies[0]; if (!b || !t.tHead) return;
      var n = t.tHead.rows[0] ? t.tHead.rows[0].cells.length : 0;
      var ok = n > 1 && Array.prototype.every.call(b.rows, function (r) { return r.cells.length === n; });
      if (!ok) return;
      decorate(t); apply(t);
    });
  }
  new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(scan, 80); }).observe(document.documentElement, { childList: true, subtree: true });
  scan();

  /* ---------- 2. assistant déplaçable (bouton rond et fenêtre) ---------- */
  function drag(el, handle, key) {
    if (!el || !handle) return;
    function put(x, y) {
      var w = el.offsetWidth || 60, h = el.offsetHeight || 60;
      x = Math.max(4, Math.min(window.innerWidth - w - 4, x)); y = Math.max(4, Math.min(window.innerHeight - h - 4, y));
      el.style.left = x + "px"; el.style.top = y + "px"; el.style.right = "auto"; el.style.bottom = "auto";
      return [x, y];
    }
    try { var s = JSON.parse(localStorage.getItem(key) || "null"); if (s) put(s[0], s[1]); } catch (e) {}
    var sx, sy, ox, oy, moved, down;
    handle.addEventListener("pointerdown", function (e) {
      if (e.button > 0 || e.target.closest("#botClose")) return;
      var r = el.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; moved = false; down = true;
      try { handle.setPointerCapture(e.pointerId); } catch (x) {}
    });
    handle.addEventListener("pointermove", function (e) {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 6) return;
      moved = true; put(ox + e.clientX - sx, oy + e.clientY - sy);
    });
    function up() {
      if (!down) return; down = false;
      if (moved) { var r = el.getBoundingClientRect(); try { localStorage.setItem(key, JSON.stringify([r.left, r.top])); } catch (e) {} }
    }
    handle.addEventListener("pointerup", up); handle.addEventListener("pointercancel", up);
    // un glissement ne doit pas ouvrir / fermer l'assistant
    handle.addEventListener("click", function (e) { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } }, true);
    window.addEventListener("resize", function () { var r = el.getBoundingClientRect(); if (el.style.left) put(r.left, r.top); });
  }
  function initBot() {
    var fab = document.getElementById("botFab"), bot = document.getElementById("bot");
    if (!fab || !bot) return;
    drag(fab, fab, "akeed_botfab_pos");
    drag(bot, bot.querySelector(".bot-head"), "akeed_botwin_pos");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initBot); else initBot();
})();
