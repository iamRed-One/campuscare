/* Light is the default. If the student switched to dark with the top-bar
   toggle, apply it before the page paints so there is no flash. */
(function () {
  try {
    if (localStorage.getItem("campuscare:theme") === "dark") document.documentElement.setAttribute("data-theme", "dark");
  } catch (e) {}
})();
