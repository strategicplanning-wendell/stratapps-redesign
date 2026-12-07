/* Projects Viewer reports: sort a table by a column, search and quick filters over the rows on show, and the WBS tree
   (a group row folds its rows; Expand all / Collapse all). Messages and tooltips come from sa-pv.js. */
(function () {
  const num = s => { const t = s.replace(/[^\d.\-−]/g, "").replace("−", "-"); return t === "" || isNaN(+t) ? null : +t; };
  const date = s => { const m = s.match(/^(\d{1,2})[- ]([A-Z][a-z]{2})[- ](\d{2,4})$/); return m ? Date.parse(`${m[1]} ${m[2]} ${m[3].length === 2 ? "20" + m[3] : m[3]}`) : null; };
  const key = s => { const d = date(s); if (d !== null) return d; const n = num(s); return n !== null ? n : s.toLowerCase(); };

  document.querySelectorAll("[data-rr-sort]").forEach(b => b.addEventListener("click", () => {
    const tb = b.closest("table").tBodies[0], col = +b.dataset.rrSort, rows = [...tb.rows];
    const dir = b.dataset.dir === "asc" ? "desc" : "asc";
    b.closest("tr").querySelectorAll("[data-rr-sort]").forEach(x => { delete x.dataset.dir; x.closest("th").removeAttribute("aria-sort"); x.textContent = x.textContent.replace(/ [▲▼]$/, ""); });
    b.dataset.dir = dir; b.closest("th").setAttribute("aria-sort", dir === "asc" ? "ascending" : "descending"); b.textContent += dir === "asc" ? " ▲" : " ▼";
    rows.sort((a, z) => { const x = key(a.cells[col].textContent.trim()), y = key(z.cells[col].textContent.trim());
      return (typeof x === typeof y ? (x < y ? -1 : x > y ? 1 : 0) : typeof x === "number" ? -1 : 1) * (dir === "asc" ? 1 : -1); });
    rows.forEach(r => tb.appendChild(r));
  }));

  // search + quick filters act on the table in the same card
  document.querySelectorAll(".rr-card").forEach(card => {
    const tb = card.querySelector(".rr-tbl tbody"); if (!tb) return;
    const q = card.querySelector("[data-rr-search]"), togs = [...card.querySelectorAll("[data-rr-tog]")];
    const count = card.querySelector(".rr-count"), base = count && count.textContent;
    const dur = [...card.querySelectorAll(".rr-tbl th")].findIndex(th => /^Duration/.test(th.textContent.trim()));   // milestones run 0 days
    function apply() {
      const s = q ? q.value.trim().toLowerCase() : "", on = togs.filter(t => t.getAttribute("aria-pressed") === "true").map(t => t.dataset.rrTog);
      let shown = 0;
      [...tb.rows].forEach(r => {
        const t = r.textContent.toLowerCase(), chips = [...r.querySelectorAll(".rr-chip")].map(c => c.textContent);
        const ok = (!s || t.includes(s)) && (!on.length || on.every(o => o === "Milestones only" ? dur >= 0 && r.cells[dur] && r.cells[dur].textContent.trim() === "0" : chips.includes(o)));
        r.hidden = !ok; if (ok) shown++;
      });
      if (count) count.textContent = s || on.length ? `${shown} shown on this page · ${base}` : base;
    }
    if (q) q.addEventListener("input", apply);
    togs.forEach(t => t.addEventListener("click", () => { t.setAttribute("aria-pressed", t.getAttribute("aria-pressed") === "true" ? "false" : "true"); apply(); }));
    const clr = card.querySelector("[data-rr-clear]");
    if (clr) clr.addEventListener("click", () => { if (q) q.value = ""; togs.forEach(t => t.setAttribute("aria-pressed", "false")); apply(); });
  });

  // WBS tree: a group row folds the rows under it (up to the next group)
  const tree = document.querySelector(".rr-tree");
  if (tree) {
    const leavesOf = g => { const out = []; let r = g.nextElementSibling; while (r && r.classList.contains("rr-leaf")) { out.push(r); r = r.nextElementSibling; } return out; };
    const set = (g, shut) => { g.classList.toggle("shut", shut); g.setAttribute("aria-expanded", String(!shut)); leavesOf(g).forEach(r => r.hidden = shut); };
    tree.querySelectorAll(".rr-grp").forEach(g => { g.tabIndex = 0; g.setAttribute("aria-expanded", "true");
      g.addEventListener("click", () => set(g, !g.classList.contains("shut")));
      g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); set(g, !g.classList.contains("shut")); } }); });
    const all = shut => tree.querySelectorAll(".rr-grp").forEach(g => set(g, shut));
    document.querySelectorAll("[data-rr-expand]").forEach(b => b.addEventListener("click", () => all(false)));
    document.querySelectorAll("[data-rr-collapse]").forEach(b => b.addEventListener("click", () => all(true)));
  }
})();
