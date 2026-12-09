/* Dashboard: unfinished drafts, recent reports and the two-question path helper */
document.addEventListener("DOMContentLoaded", function () {
  var ui = CC.ui;

  function renderDrafts() {
    var drafts = CC.store.drafts();
    ui.$("#drafts").innerHTML = Object.keys(drafts).map(function (flow) {
      var F = CC.data.FLOWS[flow];
      return '<div class="notice notice--warning notice--stacked">' + ui.icon("file-pen") +
        "<div><p>You have an unfinished <strong>" + F.label.toLowerCase() + "</strong> report.</p>" +
        '<div class="notice__actions">' +
        '<a class="btn btn--primary btn--compact" href="' + F.page + '?resume=1">Continue</a>' +
        '<button type="button" class="btn btn--ghost btn--compact" data-discard="' + flow + '">Discard</button>' +
        "</div></div></div>";
    }).join("");
  }

  /* Latest three reports, newest first, with their current status */
  function renderRecent() {
    var list = CC.store.mine().slice().sort(function (a, b) { return b.created - a.created; }).slice(0, 3);
    ui.$("#recent").innerHTML = list.length
      ? '<ul class="mini-list" role="list">' + list.map(function (r) {
          var F = CC.data.FLOWS[r.type];
          return '<li><a class="mini-list__item" href="report.html?id=' + r.id + '">' +
            '<span class="tile tile--' + r.type + ' tile--sm">' + ui.icon(F.icon) + "</span>" +
            '<span class="mini-list__body"><span class="mini-list__title">' + ui.esc(r.title) + "</span>" +
            '<span class="mini-list__meta">' + r.id + " · " + ui.ago(r.created) + (r.fresh ? " · <strong>New update</strong>" : "") + "</span></span>" +
            ui.statusTag(r) + "</a></li>";
        }).join("") + "</ul>"
      : '<p class="card__body">No reports yet. When you send one, its progress shows here.</p>';
  }

  /* Discarding is reversible for 7 seconds */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-discard]");
    if (!b) return;
    var flow = b.getAttribute("data-discard");
    var old = CC.store.getDraft(flow);
    CC.store.deleteDraft(flow);
    ui.toast("Draft discarded.", { undo: function () { CC.store.restoreDraft(flow, old); } });
  });

  var toggle = ui.$("#helper-toggle");
  toggle.addEventListener("click", function () {
    var open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    ui.$("#helper-q1").hidden = open;
    ui.$("#helper-q2").hidden = true;
  });
  ui.$("#helper-item").addEventListener("click", function () {
    ui.$("#helper-q1").hidden = true;
    var q2 = ui.$("#helper-q2");
    q2.hidden = false;
    q2.querySelector("a").focus();
  });

  function render() { renderDrafts(); renderRecent(); }
  render();
  document.addEventListener("cc:change", render);
});
