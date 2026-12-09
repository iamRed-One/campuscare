/* Report detail: status trail with staff notes, who handles it, when to
   expect news, and follow-up actions (add info, close, withdraw, rate). */
document.addEventListener("DOMContentLoaded", function () {
  var ui = CC.ui;
  var store = CC.store;
  var id = ui.param("id");
  var box = ui.$("#detail");

  document.body.setAttribute("data-report-id", id || "");
  ui.renderTools();

  function kv(k, v, stack) { return '<div class="kv__row' + (stack ? " kv__row--stack" : "") + '"><dt>' + k + "</dt><dd>" + v + "</dd></div>"; }

  function render() {
    var r = store.find(id);
    if (!r) {
      box.innerHTML = '<div class="empty">' + ui.icon("inbox") + "<p>We could not find that report.</p></div>" +
        '<a class="btn btn--primary btn--lg btn--block" href="reports.html">See all reports</a>';
      return;
    }
    /* Opening the report marks its update as read; the change event re-renders */
    if (r.fresh) { store.update(r.id, function (x) { x.fresh = false; }); return; }

    var open = r.status < 3 && !r.withdrawn;
    var d = r.details || {};
    document.title = r.title + " · CampusCare";

    box.innerHTML =
      '<a class="btn btn--ghost btn--compact btn--back mb-3" href="reports.html">' + ui.icon("chevron-left", "icon--sm") + "All reports</a>" +
      '<p class="eyebrow">' + ui.typeTag(r.type) + "</p>" +
      '<h2 class="title">' + ui.esc(r.title) + "</h2>" +
      '<p class="lead">' + r.id + " · sent " + ui.fmt(r.created) + (r.anon ? " · anonymous" : "") + "</p>" +

      '<section class="card card--pad" aria-labelledby="h-progress"><h2 class="review__title" id="h-progress">Progress</h2>' + ui.trail(r) + "</section>" +

      '<dl class="card kv mt-3">' +
        kv("Handled by", CC.data.teamFor(r)) +
        (open ? kv("Usual next update", r.type === "safety" ? "Within 4 working hours" : "Within 1 working day") : "") +
        kv("Place", ui.esc(r.loc)) +
        (d.impact ? kv("Seriousness", ui.esc(d.impact)) : "") +
        (d.desc ? kv("Description", ui.esc(d.desc), true) : "") +
      "</dl>" +
      (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.photo || "") ? '<figure class="card card--pad mt-3 report-photo"><img src="' + d.photo + '" alt="Photo sent with this report' + (d.photoName ? ": " + ui.esc(d.photoName) : "") + '"><figcaption>Photo you sent. Staff see it with the report.</figcaption></figure>' : "") +

      (r.status === 3 && !r.rated ?
        '<section class="card card--pad mt-3" aria-labelledby="h-rate"><h2 class="review__title" id="h-rate">Was this handled well?</h2>' +
        '<div class="chips mt-3"><button type="button" class="btn btn--pill" data-rate="up">' + ui.icon("thumbs-up", "icon--sm") + "Yes</button>" +
        '<button type="button" class="btn btn--pill" data-rate="down">' + ui.icon("thumbs-down", "icon--sm") + "Not really</button></div></section>" : "") +
      (r.status === 3 && r.rated ? '<p class="lead mt-3">Thanks for your feedback.</p>' : "") +

      (open ? '<button type="button" class="btn btn--lg btn--block mt-5" data-act="add">' + ui.icon("message-square-plus", "icon--sm") + "Add more information</button>" : "") +
      (open && r.type === "lost" ? '<button type="button" class="btn btn--lg btn--block" data-act="found-self">' + ui.icon("check", "icon--sm") + "I found it myself, close this report</button>" : "") +

      /* Destructive action separated from the others (lecture: Save vs Delete) */
      (!r.withdrawn && r.status < 2 ? '<div class="danger-zone"><button type="button" class="btn btn--danger-text" data-act="withdraw">' + ui.icon("trash-2", "icon--sm") + "Withdraw this report</button></div>" : "");
  }

  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act], [data-rate]");
    if (!b) return;
    var r = store.find(id);

    if (b.hasAttribute("data-rate")) {
      store.update(id, function (x) { x.rated = true; });
      ui.toast(b.getAttribute("data-rate") === "up" ? "Thanks! Glad it was sorted." : "Thanks. A supervisor will review how this was handled.");
      return;
    }

    var act = b.getAttribute("data-act");
    if (act === "add") {
      ui.dialog({
        title: "Add more information",
        body: '<label for="add-text" class="field__label">What would you like to add?</label>' +
          '<textarea id="add-text" class="textarea" rows="5" maxlength="400" aria-describedby="add-err"></textarea>' +
          '<p class="error-msg" id="add-err"></p>',
        actions: [{ label: "Cancel", value: "cancel" }, { label: "Send", value: "send", kind: "primary" }],
        validate: function (v, dlg) {
          if (v !== "send") return true;
          var ta = dlg.querySelector("textarea");
          if (ta.value.trim()) return true;
          ta.setAttribute("aria-invalid", "true");
          dlg.querySelector("#add-err").innerHTML = ui.icon("triangle-alert") + "<span>Type what you would like to add.</span>";
          ta.focus();
          return false;
        }
      }).then(function (res) {
        if (!res || res.value !== "send") return;
        store.update(id, function (x) { x.history.push({ s: x.status, t: Date.now(), note: "You added: " + res.text }); });
        ui.toast("Added to your report.");
      });
    } else if (act === "found-self") {
      var prev = r.status;
      store.update(id, function (x) { x.status = 3; x.history.push({ s: 3, t: Date.now(), note: "Closed by you: item found." }); });
      ui.toast("Glad you found it. Report closed.", { undo: function () {
        store.update(id, function (x) { x.history.pop(); x.status = prev; });
      } });
    } else if (act === "withdraw") {
      ui.dialog({
        title: "Withdraw " + r.id + "?",
        body: "<p>Staff will stop working on it. You can undo this for a few seconds afterwards.</p>",
        actions: [{ label: "Keep it", value: "keep" }, { label: "Withdraw", value: "withdraw", kind: "danger" }]
      }).then(function (res) {
        if (!res || res.value !== "withdraw") return;
        store.update(id, function (x) { x.withdrawn = Date.now(); });
        ui.toast("Report withdrawn.", { undo: function () { store.update(id, function (x) { delete x.withdrawn; }); } });
      });
    }
  });

  /* Listen before the first render: marking an update as read triggers a change event */
  document.addEventListener("cc:change", render);
  render();
});
