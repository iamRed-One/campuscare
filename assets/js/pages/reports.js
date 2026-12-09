/* My reports: Active and Closed tabs. Anonymous reports are not listed here;
   they are only reachable with their tracking code. Deep link: ?tab=closed */
document.addEventListener("DOMContentLoaded", function () {
  var ui = CC.ui;
  var D = CC.data;
  var tab = ui.param("tab") === "closed" ? "closed" : "active";
  var tabs = ui.$$('[role="tab"]');

  function isClosed(r) { return r.status === 3 || !!r.withdrawn; }

  function row(r) {
    var F = D.FLOWS[r.type];
    var last = r.history[r.history.length - 1];
    return '<a class="card row-card" href="report.html?id=' + encodeURIComponent(r.id) + '">' +
      '<span class="tile tile--sm tile--' + r.type + '">' + ui.icon(F.icon) + "</span>" +
      '<span class="row-card__body"><span class="row-card__title">' + ui.esc(r.title) + "</span>" +
      '<span class="row-card__meta">' + r.id + " · updated " + ui.ago(last.t) +
      (r.fresh ? ' · <span class="row-card__new">New update</span>' : "") + "</span></span>" +
      ui.statusTag(r) + "</a>";
  }

  function render() {
    var mine = CC.store.mine();
    var active = mine.filter(function (r) { return !isClosed(r); });
    var closed = mine.filter(isClosed);
    var list = tab === "active" ? active : closed;

    ui.$("#tab-active").textContent = "Active (" + active.length + ")";
    ui.$("#tab-closed").textContent = "Closed (" + closed.length + ")";
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    var panel = ui.$("#report-list");
    panel.setAttribute("aria-labelledby", "tab-" + tab);
    panel.innerHTML = list.length ? list.map(row).join("") :
      '<div class="empty">' + ui.icon("inbox") + "<p>" +
      (tab === "active" ? "No active reports. Anything you report will appear here with its progress." : "Nothing closed yet.") +
      "</p></div>";
  }

  function select(name, focus) {
    tab = name;
    history.replaceState(null, "", name === "closed" ? "?tab=closed" : location.pathname.split("/").pop());
    render();
    if (focus) ui.$("#tab-" + name).focus();
  }

  tabs.forEach(function (t) {
    t.addEventListener("click", function () { select(t.getAttribute("data-tab")); });
    /* Arrow keys move between tabs (WAI-ARIA tabs pattern) */
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        select(tab === "active" ? "closed" : "active", true);
      }
    });
  });

  render();
  document.addEventListener("cc:change", render);
});
