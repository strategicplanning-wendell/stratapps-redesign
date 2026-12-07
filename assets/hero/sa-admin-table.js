/* Admin tables (All Projects, All Users): search, select filters, sortable columns and the row count.
   Config in window.AT: { cols: [{k, label, type, sub, chip, sort}], rows: [{...}], search: [keys], filters: {selectId: key},
   count: {one, many} (optional), def: {k, dir} (the original's sort; "i" = the original order). */
(function () {
  const C = window.AT, P = window.PV; if (!C || !P) return;
  const { $, $$, esc } = P;
  const ic = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const SORT = ic('<path d="m6 9 6 6 6-6"/>');
  let q = "", sortK = C.def.k, dir = C.def.dir;
  const flt = {};

  // header
  $("[data-head]").innerHTML = "<tr>" + C.cols.map(c => c.sort === false ? `<th>${esc(c.label)}</th>` :
    `<th><button type="button" class="ap-sortb" data-sort="${c.k}">${esc(c.label)}${SORT}</button></th>`).join("") + "</tr>";

  function cell(c, r) {
    const v = r[c.k] ?? "";
    switch (c.type) {
      case "two": return `<td><span>${esc(v)}</span>${r[c.sub] ? `<span class="ap-sub">${esc(r[c.sub])}</span>` : ""}</td>`;
      case "chip": return `<td><span class="ap-chip ${(c.chip && c.chip[v]) || ""}">${esc(v)}</span></td>`;
      case "email": return `<td class="ap-nowrap">${esc(v)}${r.beta ? `<span class="ap-beta" data-tip="${esc(r.beta)}">Beta</span>` : ""}</td>`;
      case "action": return `<td><button type="button" class="ap-sbtn" data-toast="${esc(c.toast)}" aria-label="${esc(v)}: ${esc(r.email || "")}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/></svg>${esc(v)}</button></td>`;
      // approve: shown, but off for anyone who isn't a super admin (c.tip says why)
      case "approve": return `<td><span class="ap-offwrap" data-tip="${esc(c.tip)}"><button type="button" class="ap-sbtn" disabled aria-label="${esc(v)}: ${esc(r.email || "")}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>${esc(v)}</button></span></td>`;
      case "dim": return `<td class="ap-dim${c.nowrap ? " ap-nowrap" : ""}">${esc(v)}</td>`;
      default: return `<td${c.nowrap ? ' class="ap-nowrap"' : ""}>${esc(v)}</td>`;
    }
  }
  function render() {
    const ql = q.toLowerCase();
    let rows = C.rows.filter(r => (!ql || C.search.some(k => String(r[k] ?? "").toLowerCase().includes(ql))) &&
      Object.entries(flt).every(([k, v]) => !v || r[k] === v));
    rows.sort((a, b) => {
      const x = a[sortK], y = b[sortK];
      const d = typeof x === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""), undefined, { numeric: true, sensitivity: "base" });
      return dir === "asc" ? d : -d;
    });
    $("[data-body]").innerHTML = rows.map(r => "<tr>" + C.cols.map(c => cell(c, r)).join("") + "</tr>").join("");
    $("[data-none]").hidden = rows.length > 0;
    const n = $("[data-count]");
    if (n && C.count) n.innerHTML = `<b>${rows.length}</b> ${rows.length === 1 ? C.count.one : C.count.many}`;
    $$("[data-sort]").forEach(b => {
      const k = b.dataset.sort, on = k === sortK || (sortK === "i" && k === C.def.col);
      if (on) b.dataset.dir = sortK === "i" ? (dir === "asc" ? "desc" : "asc") : dir; else delete b.dataset.dir;
      b.closest("th").setAttribute("aria-sort", on ? (b.dataset.dir === "asc" ? "ascending" : "descending") : "none");
    });
    if (C.onRender) C.onRender(rows);
  }
  $$("[data-sort]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.sort;
    if (k === C.def.col) { // the original's default column sorts by the original order
      if (sortK === "i") dir = dir === "asc" ? "desc" : "asc"; else { sortK = "i"; dir = C.def.dir; }
    } else if (sortK === k) dir = dir === "asc" ? "desc" : "asc";
    else { sortK = k; dir = "asc"; }
    render();
  }));
  let qt; const qi = $("[data-q]");
  if (qi) qi.addEventListener("input", ev => { clearTimeout(qt); qt = setTimeout(() => { q = ev.target.value.trim(); render(); }, 100); });
  Object.entries(C.filters || {}).forEach(([id, k]) => { const s = document.getElementById(id); flt[k] = ""; s.addEventListener("change", () => { flt[k] = s.value; render(); }); });
  render();
})();
