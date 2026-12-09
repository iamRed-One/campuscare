/* Confirmation: tracking code, status trail and what happens next.
   Replaces the dead-end "Thank you" screen (requirement c). */
document.addEventListener("DOMContentLoaded", function () {
  var ui = CC.ui;
  var report = CC.store.find(ui.param("id"));
  var box = ui.$("#result");

  if (!report) {
    box.innerHTML = '<div class="empty">' + ui.icon("inbox") + "<p>We could not find that report.</p></div>" +
      '<a class="btn btn--primary btn--lg btn--block" href="index.html">Back to home</a>';
    return;
  }

  document.title = "Report sent: " + report.id + " · CampusCare";
  box.innerHTML =
    '<div class="result-mark">' + ui.icon("check") + "</div>" +
    '<h2 class="title center">' + (report.claim ? "Claim started" : "Report sent") + "</h2>" +
    '<p class="lead center">' + (report.claim ? "Your claim has been logged." : "We have it, and you can follow every step here.") + "</p>" +

    '<div class="code-box">' +
      '<p class="code-box__label" id="code-label">Your tracking code</p>' +
      '<p class="code-box__code" aria-describedby="code-label">' + ui.esc(report.id) + "</p>" +
      '<button type="button" class="btn btn--ghost btn--compact" id="copy-code">' + ui.icon("copy", "icon--sm") + "Copy code</button>" +
    "</div>" +

    (report.anon ? '<div class="notice notice--warning notice--spaced" role="note">' + ui.icon("triangle-alert") +
      "<p>You reported anonymously, so this code is the <strong>only</strong> way to check progress. Screenshot it or copy it somewhere safe.</p></div>" : "") +

    '<h2 class="section-title">What happens next</h2>' +
    '<div class="card card--pad">' + ui.trail(report) +
      '<p class="next-note">' + ui.icon("clock") + "<span>" + ui.esc(CC.store.nextStepText(report)) + "</span></p>" +
    "</div>" +

    (report.anon
      ? '<a class="btn btn--primary btn--lg btn--block mt-5" href="track.html?code=' + encodeURIComponent(report.id) + '">View report status</a>'
      : '<a class="btn btn--primary btn--lg btn--block mt-5" href="report.html?id=' + encodeURIComponent(report.id) + '">View report status</a>') +
    '<a class="btn btn--lg btn--block" href="index.html">Back to home</a>';

  ui.announce("Report sent. Tracking code " + report.id.split("").join(" "));

  ui.$("#copy-code").addEventListener("click", function () {
    try { navigator.clipboard.writeText(report.id).catch(function () {}); } catch (e) {}
    ui.toast("Tracking code copied.");
  });
});
