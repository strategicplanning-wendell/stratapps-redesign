/* Projects dashboard: search, tenant filter, list / grid layout. Static copy, so nothing is saved. */
(function () {
  const main = document.querySelector(".pj");
  if (!main) return;
  const rows = [...main.querySelectorAll(".pj-row")], none = main.querySelector(".pj-none");
  const search = main.querySelector(".pj-search input");

  // search: hide rows that do not match; update each group's count
  function filter() {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    main.querySelectorAll(".pj-group").forEach(g => {
      const rs = [...g.querySelectorAll(".pj-row")]; if (!rs.length) return;
      let n = 0; rs.forEach(r => { const ok = !q || r.dataset.q.includes(q); r.hidden = !ok; if (ok) n++; });
      g.querySelector("[data-count]").textContent = n + (n === 1 ? " project" : " projects");
      g.hidden = q && !n; shown += n;
      if (q && n) setOpen(g, true);                 // a match inside a folded group opens it
    });
    none.hidden = !(q && !shown);
  }
  search.addEventListener("input", filter);

  // tenants: the tenant's own server projects show under "My server"
  const tabs = [...main.querySelectorAll(".pj-tabs [data-tenant]")];
  const server = main.querySelector("[data-server]"), serverCount = main.querySelector("[data-server-count]");
  tabs.forEach(t => t.addEventListener("click", () => {
    tabs.forEach(o => o.setAttribute("aria-selected", o === t ? "true" : "false"));
    const n = +t.querySelector("span").textContent, all = t.dataset.tenant === "all";
    serverCount.textContent = all ? "0 items" : n + (n === 1 ? " item" : " items");
    setOpen(server.closest(".pj-group"), !all);
    server.textContent = all ? "Pick a tenant above to see the projects on its server."
      : t.firstChild.textContent.trim() + " has " + n + (n === 1 ? " project" : " projects") + " on its server.";
  }));

  // fold / unfold a group from its header band
  function setOpen(g, open) {
    const b = g.querySelector(".pj-band button"); b.setAttribute("aria-expanded", open ? "true" : "false");
    g.querySelector(".pj-gbody").hidden = !open;
  }
  main.querySelectorAll(".pj-group").forEach(g => g.querySelector(".pj-band button").addEventListener("click", e => {
    setOpen(g, e.currentTarget.getAttribute("aria-expanded") !== "true");
  }));

  // layout
  const views = [...main.querySelectorAll(".pj-view [data-view]")];
  views.forEach(b => b.addEventListener("click", () => {
    views.forEach(o => o.setAttribute("aria-pressed", o === b ? "true" : "false"));
    main.classList.toggle("is-grid", b.dataset.view === "grid");
  }));
})();
