/* AMOS by SmarSoft – scriptul site-ului (fără biblioteci externe) */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ROOT = document.documentElement.getAttribute("data-root") || "";
  var LANG = document.documentElement.getAttribute("data-lang") || "ro";
  var norm = function (s) { return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Meniul Produse ---------- */
  $$("[data-mm]").forEach(function (mm) {
    var btn = $("button", mm), timer;
    var set = function (on) { mm.classList.toggle("on", on); btn.setAttribute("aria-expanded", on ? "true" : "false"); };
    btn.addEventListener("click", function (e) { e.stopPropagation(); set(!mm.classList.contains("on")); });
    if (window.matchMedia("(hover: hover)").matches) {
      mm.addEventListener("mouseenter", function () { clearTimeout(timer); set(true); });
      mm.addEventListener("mouseleave", function () { timer = setTimeout(function () { set(false); }, 180); });
    }
    document.addEventListener("click", function (e) { if (!mm.contains(e.target)) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  });

  /* ---------- Panoul mobil ---------- */
  var drawer = $("[data-drawer]"), veil = $("[data-veil]");
  var openDrawer = function (on) {
    if (!drawer) return;
    drawer.classList.toggle("on", on); veil.classList.toggle("on", on);
    document.body.style.overflow = on ? "hidden" : "";
    if (on) { var f = $("a,button,summary", drawer); if (f) f.focus(); }
  };
  $$("[data-drawer-open]").forEach(function (b) { b.addEventListener("click", function () { openDrawer(true); }); });
  $$("[data-drawer-close]").forEach(function (b) { b.addEventListener("click", function () { openDrawer(false); }); });
  if (veil) veil.addEventListener("click", function () { openDrawer(false); });

  /* ---------- Căutare ---------- */
  var sbox = $("[data-search]"), sin = $("[data-search-input]"), sres = $("[data-search-res]");
  var DATA = window.AMOS_SEARCH || [];
  var sel = -1;
  var openSearch = function (on) {
    if (!sbox) return;
    sbox.classList.toggle("on", on); document.body.style.overflow = on ? "hidden" : "";
    if (on) { sin.value = ""; render(""); setTimeout(function () { sin.focus(); }, 30); }
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var render = function (q) {
    var nq = norm(q).trim(); sel = -1;
    var items = DATA;
    if (nq) {
      var words = nq.split(/\s+/);
      items = DATA.map(function (it) {
        var hay = norm(it.t + " " + it.s + " " + (it.k || "")), score = 0;
        for (var i = 0; i < words.length; i++) {
          var w = words[i], p = hay.indexOf(w);
          if (p < 0) return null;
          score += (norm(it.t).indexOf(w) === 0 ? 6 : norm(it.t).indexOf(w) >= 0 ? 4 : 1);
        }
        return { it: it, sc: score + (it.w || 0) };
      }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc; }).map(function (x) { return x.it; });
    } else {
      items = DATA.filter(function (it) { return it.top; });
    }
    if (!items.length) { sres.innerHTML = '<div class="search-empty">' + esc(sres.getAttribute("data-empty") || "") + "</div>"; return; }
    sres.innerHTML = items.slice(0, 14).map(function (it) {
      var href = /^https?:/.test(it.u) ? it.u : ROOT + it.u;
      return '<a href="' + esc(href) + '"' + (/^https?:/.test(it.u) ? ' target="_blank" rel="noopener"' : "") + '><span class="ty">' + esc(it.y) + "</span><span><b>" + esc(it.t) + "</b><small>" + esc(it.s) + "</small></span></a>";
    }).join("");
  };
  if (sres) sres.setAttribute("data-empty", (window.AMOS_SEARCH_EMPTY || ""));
  $$("[data-search-open]").forEach(function (b) { b.addEventListener("click", function () { openSearch(true); }); });
  $$("[data-search-close]").forEach(function (b) { b.addEventListener("click", function () { openSearch(false); }); });
  if (sbox) sbox.addEventListener("click", function (e) { if (e.target === sbox) openSearch(false); });
  if (sin) {
    sin.addEventListener("input", function () { render(sin.value); });
    sin.addEventListener("keydown", function (e) {
      var links = $$("a", sres);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); if (!links.length) return;
        sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links.forEach(function (a, i) { a.classList.toggle("sel", i === sel); });
        links[sel].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        var a = links[sel >= 0 ? sel : 0]; if (a) { e.preventDefault(); a.click(); }
      }
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { openSearch(false); openDrawer(false); }
    if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); openSearch(true); }
  });

  /* întrebările de pe pagina de suport se deschid din adresă (#q3) */
  var openHash = function () { var d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.tagName === "DETAILS") d.open = true; };
  window.addEventListener("hashchange", openHash); openHash();

  /* ---------- Caruselul din erou ---------- */
  var slides = $$("[data-slide]"), navs = $$("[data-goto]"), cur = 0, iv;
  var go = function (i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle("on", k === cur); s.setAttribute("aria-hidden", k === cur ? "false" : "true"); });
    navs.forEach(function (b, k) { b.classList.toggle("on", k === cur); });
  };
  var play = function () { if (reduced || slides.length < 2) return; clearInterval(iv); iv = setInterval(function () { go(cur + 1); }, 7000); };
  if (slides.length) {
    go(0); play();
    navs.forEach(function (b) { b.addEventListener("click", function () { go(+b.getAttribute("data-goto")); play(); }); });
    var hero = $("[data-slides]");
    hero.addEventListener("mouseenter", function () { clearInterval(iv); });
    hero.addEventListener("mouseleave", play);
    hero.addEventListener("focusin", function () { clearInterval(iv); });
    hero.addEventListener("touchstart", function () { clearInterval(iv); }, { passive: true });
  }

  /* ---------- Pagina de produs ---------- */
  var more = $("[data-more]"), intro = $("[data-intro]");
  if (more && intro) {
    var lbl = more.innerHTML, less = more.getAttribute("data-less");
    more.addEventListener("click", function () {
      var open = intro.classList.toggle("clamp") === false;
      more.innerHTML = open ? less : lbl;
    });
  }
  var mainImg = $("[data-main]");
  $$("[data-thumb]").forEach(function (b) {
    b.addEventListener("click", function () {
      mainImg.src = b.getAttribute("data-thumb");
      $$("[data-thumb]").forEach(function (x) { x.classList.toggle("on", x === b); });
    });
  });
  var sub = $("[data-subnav]");
  if (sub && "IntersectionObserver" in window) {
    var links = $$("a", sub), map = {};
    links.forEach(function (a) { var t = document.getElementById(a.getAttribute("href").slice(1)); if (t) map[t.id] = a; });
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) { links.forEach(function (a) { a.classList.remove("on"); }); map[en.target.id].classList.add("on"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  /* ---------- Descărcări: filtre ---------- */
  var docs = $("[data-docs]");
  if (docs) {
    var tab = "all", fp = $("[data-f-prod]", docs), fl = $("[data-f-lang]", docs), cnt = $("[data-count]", docs);
    var rows = $$(".docs-list .doc", docs), tabs = $$("[data-tab]", docs);
    var apply = function () {
      var p = fp.value, l = fl.value, n = 0;
      rows.forEach(function (r) {
        var ok = (tab === "all" || r.getAttribute("data-type") === tab) &&
                 (!p || (" " + r.getAttribute("data-prods") + " ").indexOf(" " + p + " ") >= 0 || r.getAttribute("data-prods") === "*") &&
                 (!l || r.getAttribute("data-lang") === l || r.getAttribute("data-lang") === "*");
        r.style.display = ok ? "" : "none"; if (ok) n++;
      });
      cnt.textContent = n;
    };
    var setTab = function (t) { tab = t; tabs.forEach(function (b) { var on = b.getAttribute("data-tab") === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); }); apply(); };
    tabs.forEach(function (b) { b.addEventListener("click", function () { setTab(b.getAttribute("data-tab")); }); });
    fp.addEventListener("change", apply); fl.addEventListener("change", apply);
    var hmap = { "#manuale": "manual", "#fise": "fisa", "#diagrame": "diagrama" };
    var fromHash = function () { if (hmap[location.hash]) setTab(hmap[location.hash]); };
    window.addEventListener("hashchange", fromHash); fromHash();
    var qp = new URLSearchParams(location.search).get("produs"); if (qp) { fp.value = qp; apply(); }
  }

  /* ---------- Lista de prețuri: alegerea produselor ---------- */
  var pl = $("[data-pricelist]");
  if (pl) {
    var bar = $("[data-quote-bar]", pl), go2 = $("[data-quote-go]", pl), nEl = $("[data-n]", pl), base = pl.getAttribute("data-contact");
    var upd = function () {
      var codes = $$("[data-pick]:checked", pl).map(function (c) { c.closest("tr").classList.add("sel"); return c.value; });
      $$("[data-pick]:not(:checked)", pl).forEach(function (c) { c.closest("tr").classList.remove("sel"); });
      nEl.textContent = codes.length; bar.classList.toggle("on", codes.length > 0);
      go2.href = base + (codes.length ? "?produse=" + codes.join(",") : "");
    };
    $$("[data-pick]", pl).forEach(function (c) { c.addEventListener("change", upd); });
    upd();
  }

  /* ---------- Cererea de ofertă (deschide aplicația de e-mail) ---------- */
  var form = $("[data-quote]");
  if (form) {
    var L = {}; try { L = JSON.parse(form.getAttribute("data-labels") || "{}"); } catch (e) { L = {}; }
    var pre = (new URLSearchParams(location.search).get("produse") || "").split(",").filter(Boolean);
    var preQ = {}; pre = pre.map(function (x) { var p = x.split(":"); if (p[1] > 1) preQ[p[0]] = parseInt(p[1], 10); return p[0]; });
    $$("input[name=p]", form).forEach(function (c) {
      if (pre.indexOf(c.value) >= 0) { c.checked = true; var q = $("[data-qty]", c.closest("label")); if (q && preQ[c.value]) q.value = preQ[c.value]; }
    });
    var err = $("[data-err]", form), msg = $("[data-msg]", form), src = $("[data-copy-src]", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements, ok = f.nume.value.trim() && /.+@.+\..+/.test(f.email.value.trim()) && f.acord.checked;
      err.classList.toggle("on", !ok);
      if (!ok) { (f.nume.value.trim() ? (/.+@.+\..+/.test(f.email.value.trim()) ? f.acord : f.email) : f.nume).focus(); return; }
      var prods = $$("input[name=p]:checked", form).map(function (c) {
        var q = $("[data-qty]", c.closest("label")); return "- " + c.getAttribute("data-name") + " (" + c.value + ") × " + (q && q.value ? q.value : 1);
      });
      var val = function (lab, v) { return v ? lab + ": " + v : ""; };
      var contact = [
        val(L.nume || "Nume", f.nume.value.trim()), val(L.firma || "Firma", f.firma.value.trim()),
        val(L.email || "E-mail", f.email.value.trim()), val(L.tel || "Telefon", f.tel.value.trim()),
        val(L.tara || "Localitate", f.tara.value.trim()), val(L.vehicul || "Vehicul", f.vehicul.value)
      ].filter(Boolean).join("\n");
      var blocks = [L.salut || "", contact, prods.length ? (L.produse || "Produse") + ":\n" + prods.join("\n") : "", f.mesaj.value.trim()];
      var body = blocks.filter(Boolean).join("\n\n");
      var subj = form.getAttribute("data-subject") + " – " + f.nume.value.trim();
      src.value = (L.subiect || "Subiect") + ": " + subj + "\n\n" + body;
      msg.classList.add("on");
      window.location.href = "mailto:" + form.getAttribute("data-to") + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
    });
    var cp = $("[data-copy]", form);
    if (cp) cp.addEventListener("click", function () {
      src.select();
      var done = function () { cp.textContent = cp.getAttribute("data-done"); };
      if (navigator.clipboard) navigator.clipboard.writeText(src.value).then(done, function () { document.execCommand("copy"); done(); });
      else { document.execCommand("copy"); done(); }
    });
  }
})();
