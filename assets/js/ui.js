/* ==========================================================================
   UI helpers shared by every page:
   formatting, icons, announcements, toasts, dialogs, the status trail,
   the My reports badge and the facilitator controls.
   ========================================================================== */
(function () {
  var FLASH_KEY = "campuscare:flash";
  var THEME_KEY = "campuscare:theme";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function icon(name, extra) {
    return '<span class="icon i-' + name + (extra ? " " + extra : "") + '" aria-hidden="true"></span>';
  }

  function fmt(t) {
    return new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  function ago(t) {
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    var h = Math.round(m / 60);
    if (h < 24) return h + " h ago";
    var d = Math.round(h / 24);
    return d + (d === 1 ? " day ago" : " days ago");
  }

  function param(name) { return new URLSearchParams(location.search).get(name); }

  /* Screen reader announcement through a polite live region */
  function announce(msg) {
    var live = $("#announcer");
    if (!live) return;
    live.textContent = "";
    setTimeout(function () { live.textContent = msg; }, 40);
  }

  /* ---------- Toasts ----------
     3 seconds, or 7 when they offer Undo. They never steal focus. */
  var toastTimer = null;

  function clearToast() {
    clearTimeout(toastTimer);
    var region = $("#toasts");
    if (region) region.innerHTML = "";
  }

  function toast(msg, opts) {
    opts = opts || {};
    var region = $("#toasts");
    if (!region) return;
    clearToast();
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.innerHTML = "<span>" + msg + "</span>" +
      (opts.undo ? '<button type="button" class="toast__action">Undo</button>' : "");
    region.appendChild(el);
    if (opts.undo) {
      el.querySelector(".toast__action").addEventListener("click", function () {
        opts.undo();
        clearToast();
      });
    }
    toastTimer = setTimeout(function () {
      el.classList.add("is-leaving");
      setTimeout(clearToast, 150);
    }, opts.undo ? 7000 : 3000);
  }

  /* Show a toast on the next page (e.g. "Draft saved" after Save & exit) */
  function flash(msg) {
    try { sessionStorage.setItem(FLASH_KEY, msg); } catch (e) {}
  }
  function showFlash() {
    try {
      var msg = sessionStorage.getItem(FLASH_KEY);
      if (msg) { sessionStorage.removeItem(FLASH_KEY); toast(msg); }
    } catch (e) {}
  }

  /* ---------- Dialog ----------
     Native <dialog>: focus is trapped, Escape closes it, and the page
     behind is inert. Resolves with { value, text } or null if dismissed.
     options: title, body (HTML), actions [{label, value, kind}],
              extra {label, value}, validate(value, dialogEl) -> boolean */
  function dialog(options) {
    return new Promise(function (resolve) {
      var d = document.createElement("dialog");
      d.className = "sheet" + (options.wide ? " sheet--wide" : "");
      d.setAttribute("aria-labelledby", "sheet-title");
      var actions = (options.actions || []).map(function (a) {
        return '<button type="button" class="btn ' + (a.kind ? "btn--" + a.kind : "") + '" data-value="' + esc(a.value) + '">' + a.label + "</button>";
      }).join("");
      d.innerHTML =
        '<h2 class="sheet__title" id="sheet-title">' + options.title + "</h2>" +
        '<div class="sheet__body">' + (options.body || "") + "</div>" +
        '<div class="sheet__actions">' + actions + "</div>" +
        (options.extra ? '<button type="button" class="btn btn--ghost btn--block sheet__extra" data-value="' + esc(options.extra.value) + '">' + options.extra.label + "</button>" : "");
      document.body.appendChild(d);

      var result = null;
      d.addEventListener("click", function (e) {
        var b = e.target.closest("[data-value]");
        if (b) {
          var value = b.getAttribute("data-value");
          if (options.validate && options.validate(value, d) === false) return;
          var ta = d.querySelector("textarea");
          result = { value: value, text: ta ? ta.value.trim() : "" };
          d.close();
        } else if (e.target === d) {
          d.close(); /* tap on the backdrop */
        }
      });
      d.addEventListener("close", function () {
        d.remove();
        resolve(result);
      });
      d.showModal();
      var first = d.querySelector("textarea, [data-autofocus]");
      if (first) first.focus();
    });
  }

  /* ---------- Handed-in items ---------- */
  /* Small square picture for lists: the photo if there is one, else the category icon */
  function itemThumb(x, big) {
    var cls = "item-thumb" + (big ? " item-thumb--big" : "");
    if (x.photo) return '<span class="' + cls + '"><img src="' + esc(x.photo) + '" alt="" loading="lazy"></span>';
    var c = CC.data.ITEM_CATEGORIES[x.cat];
    return '<span class="' + cls + ' item-thumb--icon">' + icon(c ? c.icon : "package") + "</span>";
  }

  /* Full details of one handed-in item in a sheet. Resolves with {value:"claim"} if claimed. */
  function itemSheet(x, opts) {
    opts = opts || {};
    var photo = x.photo
      ? '<figure class="item-sheet__photo"><img src="' + esc(x.photo) + '" alt="Photo of the ' + esc(x.name.toLowerCase()) + ', taken by the finder"></figure>'
      : '<div class="item-sheet__photo item-sheet__photo--none">' + icon(CC.data.ITEM_CATEGORIES[x.cat] ? CC.data.ITEM_CATEGORIES[x.cat].icon : "package") + "<span>The finder did not add a photo</span></div>";
    var rows = [["Type", x.cat], ["Found at", x.loc], ["When", x.when], ["Held at", x.desk], ["Reference", x.id]];
    var body = '<div class="item-sheet">' + photo + '<div class="item-sheet__info">' +
      '<dl class="kv item-sheet__kv">' + rows.map(function (r) { return '<div class="kv__row"><dt>' + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" +
      (x.note ? '<p class="item-sheet__note">' + esc(x.note) + "</p>" : "") +
      (x.mine
        ? "<p>You handed this item in. The owner can see it here.</p>"
        : "<p>To collect it, go to <strong>" + esc(x.desk) + "</strong> with your AFIT ID. Staff will ask one question only the owner can answer.</p>") +
      "</div></div>";
    var actions = x.mine
      ? [{ label: "View my report", value: "report", kind: "primary" }, { label: "Close", value: "close" }]
      : [{ label: opts.claimLabel || "This is mine", value: "claim", kind: "primary" }, { label: "Close", value: "close" }];
    return dialog({ title: esc(x.name), body: body, actions: actions, wide: true }).then(function (r) {
      if (r && r.value === "report") location.href = "report.html?id=" + encodeURIComponent(x.id);
      return r;
    });
  }

  /* ---------- Tags ---------- */
  function typeTag(type) {
    var F = CC.data.FLOWS[type];
    return '<span class="tag tag--' + type + '">' + F.label + "</span>";
  }

  function statusTag(report) {
    if (report.withdrawn) return '<span class="tag">Withdrawn</span>';
    return '<span class="tag tag--status-' + report.status + '">' + CC.data.STATUS[report.status] + "</span>";
  }

  /* ---------- Status trail ---------- */
  function trail(report) {
    if (report.withdrawn) {
      return '<p class="mt-3">' + '<span class="tag">Withdrawn</span> You withdrew this report ' + ago(report.withdrawn) + ".</p>";
    }
    var items = CC.data.STATUS.map(function (name, i) {
      var done = i < report.status || (i === 3 && report.status === 3);
      var current = i === report.status && !done;
      var state = done ? "is-done" : current ? "is-current" : "is-upcoming";
      var notes = report.history.filter(function (h) { return h.s === i; });
      var marker = done ? icon("check") : String(i + 1);
      var body = notes.length
        ? notes.map(function (h) {
            return '<span class="trail__meta">' + fmt(h.t) + '</span><p class="trail__note">' + esc(h.note) + "</p>";
          }).join("")
        : '<span class="trail__meta">' + (i === report.status + 1 ? "Next step" : "Waiting") + "</span>";
      return '<li class="trail__step ' + state + '"' + (current ? ' aria-current="step"' : "") + ">" +
        '<span class="trail__marker">' + marker + "</span>" +
        "<div><span class=\"trail__name\">" + name + "</span>" +
        (current ? ' <span class="tag tag--small">Current</span>' : "") +
        '<span class="sr-only">' + (done ? ", done" : current ? ", current step" : ", not yet") + "</span>" +
        body + "</div></li>";
    }).join("");
    return '<ol class="trail" role="list" aria-label="Report progress">' + items + "</ol>";
  }

  /* ---------- Shell: My reports badge ---------- */
  /* Unread updates show on the sidebar link and the header bell */
  function renderBadge() {
    var n = CC.store.unreadCount();
    var label = "My reports" + (n ? ", " + n + (n === 1 ? " new update" : " new updates") : "");
    $$("[data-badge]").forEach(function (link) {
      var badge = link.querySelector(".nav-badge");
      if (badge) badge.remove();
      if (n) link.insertAdjacentHTML("beforeend", '<span class="nav-badge" aria-hidden="true">' + n + "</span>");
      link.setAttribute("aria-label", label);
    });
  }

  /* ---------- Sidebar drawer (phones and tablets) ---------- */
  function initNav() {
    var sidebar = $("#sidebar");
    var openBtn = $("[data-nav-open]");
    if (!sidebar || !openBtn) return;
    var desktop = window.matchMedia("(min-width: 992px)");

    function close(restore) {
      if (!sidebar.classList.contains("is-open")) return;
      sidebar.classList.remove("is-open");
      openBtn.setAttribute("aria-expanded", "false");
      var scrim = $(".sidebar-scrim");
      if (scrim) scrim.remove();
      document.removeEventListener("keydown", onKey);
      if (restore) openBtn.focus();
    }
    function onKey(e) {
      if (e.key === "Escape") close(true);
      if (e.key === "Tab") {
        /* Keep focus inside the open drawer */
        var f = $$("a[href], button:not([disabled])", sidebar);
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    openBtn.addEventListener("click", function () {
      sidebar.classList.add("is-open");
      openBtn.setAttribute("aria-expanded", "true");
      document.body.insertAdjacentHTML("beforeend", '<div class="sidebar-scrim"></div>');
      $(".sidebar-scrim").addEventListener("click", function () { close(true); });
      document.addEventListener("keydown", onKey);
      var cur = $('[aria-current="page"]', sidebar) || $(".sidebar__link", sidebar);
      cur.focus();
    });
    $("[data-nav-close]").addEventListener("click", function () { close(true); });
    desktop.addEventListener("change", function () { close(false); });
  }

  /* ---------- Theme ---------- */
  function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }
  function setTheme(value) {
    try { localStorage.setItem(THEME_KEY, value); } catch (e) {}
    if (value === "dark") document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    renderThemeToggle();
  }
  /* Top-bar toggle: a pressed button means dark mode is on */
  function renderThemeToggle() {
    var b = $("[data-theme-toggle]");
    if (!b) return;
    var dark = isDark();
    b.setAttribute("aria-pressed", String(dark));
    b.innerHTML = icon(dark ? "sun" : "moon");
    b.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }

  /* ---------- Facilitator controls ----------
     Not part of the student interface. The person running a usability test
     uses them to play the staff side and to cause faults on purpose. */
  function toolsPanel(id) {
    var flags = CC.store.flags();
    var onDetail = !!document.body.getAttribute("data-report-id");
    return '<div class="card tools-panel">' +
      '<h2 class="tools-panel__title">' + icon("settings-2") + "Facilitator controls</h2>" +
      '<p class="tools-panel__note">Not part of the student interface. Used during usability tests to play the staff side and to cause faults on purpose.</p>' +
      '<button type="button" class="btn btn--primary" data-tool="advance">Staff: move ' + (onDetail ? "this" : "latest") + " report forward</button>" +
      '<label class="switch mt-3"><input type="checkbox" role="switch" data-flag="netFail"' + (flags.netFail ? " checked" : "") + ">Lost connection on submit</label>" +
      '<label class="switch"><input type="checkbox" role="switch" data-flag="bigPhoto"' + (flags.bigPhoto ? " checked" : "") + ">Next photo is too large (25 MB)</label>" +
      '<button type="button" class="btn" data-tool="reset">Reset demo data</button>' +
      "</div>";
  }

  function renderTools() {
    if (!$(".tools-fab")) {
      document.body.insertAdjacentHTML("beforeend",
        '<div class="tools-fab"><button type="button" class="btn btn--round" popovertarget="tools-pop" aria-label="Facilitator test controls">' + icon("settings-2", "icon--sm") + "</button></div>" +
        '<div id="tools-pop" class="tools-popover" popover></div>');
    }
    var pop = $("#tools-pop");
    if (pop) pop.innerHTML = toolsPanel("pop");
  }

  function bindTools() {
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-tool]");
      if (!b || b.tagName === "SELECT") return;
      var tool = b.getAttribute("data-tool");
      if (tool === "advance") {
        var res = CC.store.advance(document.body.getAttribute("data-report-id"));
        if (res.error) toast(res.error);
        else toast("Update on " + res.report.id + ": " + CC.data.STATUS[res.report.status]);
      } else if (tool === "reset") {
        CC.store.reset();
        flash("Demo data reset.");
        location.href = "index.html";
      }
    });
    document.addEventListener("change", function (e) {
      var t = e.target;
      if (t.hasAttribute("data-flag")) {
        CC.store.setFlag(t.getAttribute("data-flag"), t.checked);
        renderTools();
      }
    });
  }

  function initShell() {
    renderBadge();
    initNav();
    renderThemeToggle();
    var tt = $("[data-theme-toggle]");
    if (tt) tt.addEventListener("click", function () {
      setTheme(isDark() ? "light" : "dark");
      announce(isDark() ? "Dark mode on" : "Light mode on");
    });
    renderTools();
    bindTools();
    showFlash();
    document.addEventListener("cc:change", function () { renderBadge(); renderTools(); });
  }

  CC.ui = {
    $: $, $$: $$, esc: esc, icon: icon, fmt: fmt, ago: ago, param: param,
    announce: announce, toast: toast, clearToast: clearToast, flash: flash,
    dialog: dialog, itemThumb: itemThumb, itemSheet: itemSheet, typeTag: typeTag, statusTag: statusTag, trail: trail,
    renderTools: renderTools
  };

  document.addEventListener("DOMContentLoaded", initShell);
})();
