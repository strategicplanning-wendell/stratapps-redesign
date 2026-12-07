/* Light / dark switch. Loaded in <head> (not deferred) so the page paints in the right mode from the start.
   The choice is kept in localStorage; with no choice yet, the device's setting decides. Colours: sa-theme.css. */
(function () {
  var KEY = "sa-theme", root = document.documentElement;
  function saved() { try { var s = localStorage.getItem(KEY); return s === "light" || s === "dark" ? s : null; } catch (e) { return null; } }
  function device() { return window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; }
  function set(mode) { root.setAttribute("data-theme", mode); }
  set(saved() || device());

  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>';
  function label(btn) {
    var light = root.getAttribute("data-theme") === "light";
    btn.innerHTML = light ? MOON : SUN;
    btn.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
    btn.title = btn.getAttribute("aria-label");
  }
  function place() {
    var nav = document.querySelector(".sa-nav");
    if (!nav || nav.querySelector(".sa-mode")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "sa-mode"; label(btn);
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.classList.add("sa-mode-anim"); setTimeout(function () { root.classList.remove("sa-mode-anim"); }, 300);
      set(next); try { localStorage.setItem(KEY, next); } catch (e) {}
      label(btn);
    });
    nav.insertBefore(btn, nav.querySelector(".pj-user, .sa-cta"));
  }
  // follow the device while the user hasn't chosen
  if (window.matchMedia) matchMedia("(prefers-color-scheme: light)").addEventListener("change", function () {
    if (!saved()) { set(device()); var b = document.querySelector(".sa-mode"); if (b) label(b); }
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", place); else place();
})();
