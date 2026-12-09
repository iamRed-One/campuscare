/* Track by code: works for anonymous reports. The form is a normal GET form,
   so track.html?code=SAF-2033 is a shareable deep link. */
document.addEventListener("DOMContentLoaded", function () {
  var ui = CC.ui;
  var form = ui.$("#track-form");
  var input = ui.$("#f-code");
  var out = ui.$("#track-result");
  var err = ui.$("#err-code");

  function setError(msg) {
    err.innerHTML = msg ? ui.icon("triangle-alert") + "<span>" + msg + "</span>" : "";
    if (msg) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  function check(code) {
    code = (code || "").trim().toUpperCase();
    if (!code) {
      out.innerHTML = "";
      setError("Enter your code. It looks like SAF-2033.");
      input.focus();
      return;
    }
    setError("");
    input.value = code;
    history.replaceState(null, "", "?code=" + encodeURIComponent(code));
    var r = CC.store.find(code);
    out.innerHTML = r
      ? '<section class="card card--pad" aria-label="Report ' + r.id + '"><h2 class="review__title">' + ui.esc(r.title) + "</h2>" +
        '<p class="row-card__meta">' + r.id + " · handled by " + ui.esc(CC.data.teamFor(r)) + "</p>" + ui.trail(r) + "</section>"
      : '<div class="notice notice--danger" role="alert">' + ui.icon("triangle-alert") +
        "<p>No report found for <strong>" + ui.esc(code) + "</strong>. Check for typing errors: the code has three letters, a dash, then four numbers.</p></div>";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    check(input.value);
  });
  input.addEventListener("input", function () { if (input.getAttribute("aria-invalid")) setError(""); });

  var initial = ui.param("code");
  if (initial) check(initial);

  /* Staff updates made with the facilitator controls show up immediately */
  document.addEventListener("cc:change", function () { if (out.innerHTML && input.value) check(input.value); });
});
