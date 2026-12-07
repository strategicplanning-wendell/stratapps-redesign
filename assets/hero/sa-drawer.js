/* Side panel (the app's navigation drawer): a menu button before the logo in .sa-nav opens it from the left.
   Items, order and groups are the app's own (Home, Projects, Admin App Guide / admin pages / legal pages).
   Links resolve from this script's own location, so it works at any page depth. */
(function () {
  const me = document.currentScript || document.querySelector('script[src*="sa-drawer.js"]');
  const ROOT = new URL("../../", me.src);                       // .../assets/hero/sa-drawer.js -> site root
  const P = path => new URL("pages/" + path + "/index.html", ROOT).href;
  const ICON = {
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h4v-6h4v6h4V10"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/><path d="M9 8h6M9 11h4"/>',
    stack: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m12 10 1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 12.3l2-.3z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M16 5a3 3 0 0 1 0 6M18 19a5 5 0 0 0-2.5-4.3"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v3.5M12 13.6v.1"/>',
    chart: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16v-3M12 16V8M16 16v-6"/>',
    star: '<rect x="3" y="7" width="4" height="10" rx="1"/><rect x="17" y="7" width="4" height="10" rx="1"/><rect x="8.5" y="4" width="7" height="16" rx="1.5"/>',
    note: '<path d="M12 3 14.2 5l3-.3.6 2.9 2.7 1.4-1.2 2.7 1.2 2.7-2.7 1.4-.6 2.9-3-.3L12 21l-2.2-2-3 .3-.6-2.9-2.7-1.4L4.7 12 3.5 9.3l2.7-1.4.6-2.9 3 .3z"/><path d="M12 8.5v4M12 15.3v.1"/>',
    pulse: '<path d="m3 17 5-6 4 4 4-6 5 5"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/>',
  };
  const GROUPS = [
    [["Home", "home", "home"], ["Projects", "projects", "folder"], ["Admin App Guide", "admin/app-guide", "book"]],
    [["All Projects", "admin/projects", "stack"], ["All Users", "admin/users", "users"], ["Feedback", "admin/feedback", "chat"],
     ["Google Analytics", "admin/google-analytics", "chart"], ["Features", "admin/features", "star"],
     ["Release Notes", "admin/releases", "note"], ["Activity Log", "admin/activity", "pulse"]],
    [["Privacy Policy", "privacy", "shield"], ["Terms of Use", "terms", "info"]],
  ];
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const here = location.pathname.replace(/index\.html$/, "");

  function init() {
    const nav = document.querySelector(".sa-nav");
    if (!nav || nav.querySelector(".sd-open")) return;
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "sd-open"; btn.setAttribute("aria-label", "Open menu");
    btn.setAttribute("aria-controls", "sd-panel"); btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    nav.insertBefore(btn, nav.firstElementChild);

    const logo = new URL("hero/logo-stratapps-light.png", new URL("../", me.src)).href;
    const list = GROUPS.map(g => "<ul>" + g.map(([label, path, ic]) => {
      const href = P(path), cur = new URL(href).pathname.replace(/index\.html$/, "") === here;
      return `<li><a href="${href}"${cur ? ' aria-current="page"' : ""}>${svg(ic)}<span>${label}</span></a></li>`;
    }).join("") + "</ul>").join("");
    const wrap = document.createElement("div");
    wrap.className = "sd"; wrap.hidden = true;
    wrap.innerHTML = `<div class="sd-scrim" data-sd-close></div>
      <aside class="sd-panel" id="sd-panel" role="dialog" aria-modal="true" aria-label="Menu">
        <div class="sd-head"><a class="sd-brand" href="${P("home")}"><img src="${logo}" alt="StratApps"></a>
          <button type="button" class="sd-close" data-sd-close aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <nav class="sd-nav" aria-label="Menu">${list}</nav>
      </aside>`;
    document.body.appendChild(wrap);
    const panel = wrap.querySelector(".sd-panel");

    let timer;
    function open() {
      clearTimeout(timer); wrap.hidden = false; document.documentElement.classList.add("sd-lock");
      requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("is-open")));
      btn.setAttribute("aria-expanded", "true");
      (panel.querySelector("[aria-current]") || panel.querySelector(".sd-nav a")).focus({ preventScroll: true });
    }
    function close() {
      wrap.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false");
      document.documentElement.classList.remove("sd-lock");
      timer = setTimeout(() => { wrap.hidden = true; }, 260); btn.focus({ preventScroll: true });
    }
    btn.addEventListener("click", open);
    wrap.addEventListener("click", ev => { if (ev.target.closest("[data-sd-close]")) close(); });
    document.addEventListener("keydown", ev => {
      if (wrap.hidden) return;
      if (ev.key === "Escape") { ev.preventDefault(); close(); return; }
      if (ev.key === "Tab") {                                     // keep focus inside the panel while it is open
        const f = [...panel.querySelectorAll("a, button")], first = f[0], last = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
