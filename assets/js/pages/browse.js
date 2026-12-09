/* Handed-in items: a photo gallery with search and type filters.
   ?q=phone filters, ?item=FND-1032 opens that item's details. */
document.addEventListener("DOMContentLoaded", function () {
  var ui = CC.ui;
  var store = CC.store;
  var input = ui.$("#f-q");
  var items = store.handedIn();
  var cat = "";

  /* Type filter chips: only the types that have items */
  var cats = items.map(function (x) { return x.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
  ui.$("#cat-filter").innerHTML = ["All"].concat(cats).map(function (c) {
    var v = c === "All" ? "" : c;
    return '<button type="button" class="chip-btn" data-cat="' + ui.esc(v) + '" aria-pressed="' + (v === cat) + '">' + ui.esc(c) + "</button>";
  }).join("");

  function card(x) {
    return '<article class="card found-card">' +
      '<button type="button" class="found-card__open" data-item="' + ui.esc(x.id) + '" aria-label="View ' + ui.esc(x.name) + '">' +
        '<span class="found-card__media">' + (x.photo
          ? '<img src="' + ui.esc(x.photo) + '" alt="" loading="lazy">'
          : '<span class="found-card__noimg">' + ui.icon(CC.data.ITEM_CATEGORIES[x.cat] ? CC.data.ITEM_CATEGORIES[x.cat].icon : "package") + "<span>No photo</span></span>") +
        '<span class="tag tag--found found-card__cat">' + ui.esc(x.cat) + "</span>" +
        (x.mine ? '<span class="tag found-card__mine">Handed in by you</span>' : "") +
        "</span>" +
        '<span class="found-card__body">' +
          '<span class="found-card__name">' + ui.esc(x.name) + "</span>" +
          '<span class="found-card__meta">' + ui.icon("map-pin", "icon--sm") + ui.esc(x.loc) + " · " + ui.esc(x.when) + "</span>" +
          '<span class="found-card__meta">' + ui.icon("shield-check", "icon--sm") + "Held at " + ui.esc(x.desk) + "</span>" +
          '<span class="found-card__more">View details' + ui.icon("arrow-right", "icon--sm") + "</span>" +
        "</span>" +
      "</button></article>";
  }

  function render() {
    var q = input.value.trim().toLowerCase();
    var list = items.filter(function (x) {
      return (!cat || x.cat === cat) && (!q || (x.name + " " + x.cat + " " + x.loc + " " + (x.note || "")).toLowerCase().indexOf(q) > -1);
    });
    ui.$("#item-list").innerHTML = list.length
      ? list.map(card).join("")
      : '<div class="empty">' + ui.icon("package-search") + "<p>No items match" + (q ? " “" + ui.esc(input.value.trim()) + "”" : "") + ". Try a shorter word or another type.</p></div>";
    ui.$("#result-count").textContent = list.length + (list.length === 1 ? " item" : " items") + (q || cat ? " match" : " held right now");
  }

  function syncUrl() {
    var q = input.value.trim();
    history.replaceState(null, "", q ? "?q=" + encodeURIComponent(q) : location.pathname.split("/").pop());
  }

  function open(id) {
    var x = items.find(function (f) { return f.id === id; });
    if (!x) return;
    ui.itemSheet(x).then(function (r) {
      if (!r || r.value !== "claim") return;
      ui.dialog({
        title: "Claim this item?",
        body: "<p><strong>" + ui.esc(x.name) + "</strong> is held at <strong>" + ui.esc(x.desk) + "</strong>.</p>" +
          "<p>Bring your student ID. Staff will ask you a question only the owner can answer before handing it over.</p>",
        actions: [{ label: "Yes, start claim", value: "ok", kind: "primary" }, { label: "Go back", value: "stay" }]
      }).then(function (c) {
        if (!c || c.value !== "ok") return;
        var report = store.claim(x);
        location.href = "submitted.html?id=" + encodeURIComponent(report.id);
      });
    });
  }

  ui.$("#item-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-item]");
    if (b) open(b.getAttribute("data-item"));
  });
  ui.$("#cat-filter").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cat]");
    if (!b) return;
    cat = b.getAttribute("data-cat");
    ui.$$("#cat-filter [data-cat]").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
    render();
  });
  input.closest("form").addEventListener("submit", function (e) { e.preventDefault(); });
  input.addEventListener("input", function () { syncUrl(); render(); });

  input.value = ui.param("q") || "";
  render();
  if (ui.param("item")) open(ui.param("item"));
});
