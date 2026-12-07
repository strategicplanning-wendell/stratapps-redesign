/* Projects Viewer > Comparison: the WBS tree with one column per selected date, showing the chosen field.
   Field picker, All Activities / Critical Path Only, CHANGED / ADDED / REMOVED filters (click again to clear), the date
   chip (click to take the date out of the comparison, again to put it back), per-group and all-rows collapse. With a
   single date nothing can differ, so the three counters stay at 0, as in the original. Data: window.CMP. */
(function () {
  const D = window.CMP, P = window.PV; if (!D || !P) return;
  const { $, $$, esc } = P;
  const ic = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const CARET = ic('<path d="m7 10 5 5 5-5"/>'), FOLDER = ic('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>');
  let field = D.start, scope = "all", only = null, dateOn = true;
  const closed = new Set();                                  // indexes of collapsed group rows
  const isG = r => r.length === 2;
  const counts = { changed: 0, added: 0, removed: 0 };       // one date: nothing to compare against

  function render() {
    const out = [], stack = [];                              // stack: [depth, index, closed?] of open ancestor groups
    // which groups hold at least one activity in scope
    const keepG = new Set(); const anc = [];
    D.rows.forEach((r, i) => {
      while (anc.length && anc[anc.length - 1][0] >= r[0]) anc.pop();
      if (isG(r)) anc.push([r[0], i]);
      else if (scope === "all" || r[3]) anc.forEach(a => keepG.add(a[1]));
    });
    let shown = 0;
    D.rows.forEach((r, i) => {
      while (stack.length && stack[stack.length - 1][0] >= r[0]) stack.pop();
      const hiddenByParent = stack.some(s => s[2]);
      if (isG(r)) {
        if (scope === "all" || keepG.has(i)) {
          if (!hiddenByParent && !only) out.push(`<tr class="g" data-g="${i}"><td colspan="2" style="--d:${r[0]}"><button type="button" class="cmp-tw${closed.has(i) ? " shut" : ""}" aria-expanded="${!closed.has(i)}" aria-label="${closed.has(i) ? "Expand" : "Collapse"} ${esc(r[1])}">${CARET}</button>${FOLDER}<span>${esc(r[1])}</span></td>${dateOn ? "<td></td>" : ""}</tr>`);
        }
        stack.push([r[0], i, closed.has(i)]);
        return;
      }
      if (scope === "crit" && !r[3]) return;
      if (only && !counts[only]) return;
      if (hiddenByParent) return;
      const v = r[4][field];
      shown++;
      out.push(`<tr><td class="cmp-id" style="--d:${r[0]}" data-tip="${esc(r[1])}">${esc(r[1])}</td><td class="cmp-nm" data-tip="${esc(r[2])}">${esc(r[2])}</td>${dateOn ? `<td class="cmp-dt">${v === null ? '<span class="na">—</span>' : esc(v)}</td>` : ""}</tr>`);
    });
    $("[data-rows]").innerHTML = out.join("");
    $("[data-none]").hidden = out.length > 0;
    $("[data-datecol]").hidden = !dateOn;
    const missing = D.rows.find(r => !isG(r)) [4][field] === null;
    const note = $("[data-note]"); note.hidden = !missing;
    if (missing) note.textContent = `This copy has no ${D.fields[field]} values, so its cells show a dash.`;
  }

  $("[data-field]").addEventListener("change", ev => { field = +ev.target.value; render(); });
  $("[data-scope]").addEventListener("change", ev => { scope = ev.target.value; render(); });
  $$("[data-only]").forEach(b => b.addEventListener("click", () => {
    only = only === b.dataset.only ? null : b.dataset.only;
    $$("[data-only]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.only === only))); render(); }));
  $("[data-date]").addEventListener("click", ev => {
    dateOn = !dateOn; const b = ev.currentTarget; b.classList.toggle("on", dateOn); b.setAttribute("aria-pressed", String(dateOn));
    b.dataset.tip = dateOn ? "Click to remove this date from the comparison" : "Click to add this date back to the comparison"; render(); });
  $$("[data-dscroll]").forEach(b => b.addEventListener("click", () => $("[data-track]").scrollBy({ left: +b.dataset.dscroll * 160, behavior: "smooth" })));
  $("[data-rows]").addEventListener("click", ev => {
    const t = ev.target.closest(".cmp-tw"); if (!t) return;
    const i = +t.closest("tr").dataset.g; closed.has(i) ? closed.delete(i) : closed.add(i); render(); });

  // Collapse all rows (keeps the project row open so the top WBS levels stay visible) / Expand all
  const cb = $("[data-collapse]");
  cb.addEventListener("click", () => {
    const shut = closed.size === 0;
    closed.clear();
    if (shut) D.rows.forEach((r, i) => { if (isG(r) && r[0] > 0) closed.add(i); });
    cb.querySelector("span").textContent = shut ? "Expand" : "Collapse";
    cb.dataset.tip = shut ? "Expand all rows" : "Collapse all rows";
    cb.querySelector("svg").innerHTML = shut ? '<path d="m7 9 5 5 5-5"/><path d="M5 4h14"/>' : '<path d="m7 15 5-5 5 5"/><path d="M5 20h14"/>';
    render();
  });

  Object.entries(counts).forEach(([k, n]) => { $(`[data-n="${k}"]`).textContent = n; });
  render();
})();
