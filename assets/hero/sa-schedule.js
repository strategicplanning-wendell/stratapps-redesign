/* Schedule Explorer: laid out like the original page.
   Top bar: Reports (Look Ahead weeks, Milestones, Delays), Applied Filters, Views (Activity table / Timeline (Gantt)).
   Left: Activity Filters sidebar (same slicers, same order). Right: workspace tabs, toolbar (Paths, Outline, Columns,
   Highlight, Legend, Lines, Export, Full screen) and the Activities & Timeline panel (table + Gantt, synced scroll).
   Data: window.SE (from the original page). */
(function () {
  const D = window.SE; if (!D) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const day = s => { if (!s) return null; const [d, m, y] = s.split("-"); return Date.UTC(2000 + +y, MON[m], +d) / 864e5; };
  const isoDay = s => s ? Date.parse(s + "T00:00:00Z") / 864e5 : null;
  const ROWS = D.rows, byId = {}, kids = {};
  ROWS.forEach((r, i) => { r.i = i; byId[r.id] = r; (kids[r.p] = kids[r.p] || []).push(r);
    r.S = day(r.s); r.F = day(r.f); r.BS = day(r.bs); r.BF = day(r.bf); r.PD = day(r.pd); });
  const ACTS = ROWS.filter(r => !r.g), GROUPS = ROWS.filter(r => r.g), DD = day(D.dataDate), TODAY = Math.floor(Date.now() / 864e5);
  const num = v => (v === "" || v == null) ? null : parseFloat(String(v).replace("%", ""));

  // ------------------------------------------------------------ columns (original order; ticked = original defaults)
  const COLS = [
    ["a", "Activity ID", 64], ["n", "Activity Name", 260], ["dp", "Duration % Complete", 74, 1], ["od", "Original Duration", 70, 1],
    ["rd", "Remaining Duration", 74, 1], ["s", "Start", 86], ["f", "Finish", 86], ["tf", "Total Float", 60, 1], ["bs", "BL Project Start", 90],
    ["bf", "BL Project Finish", 90], ["v", "Variance", 64, 1], ["c", "Critical", 58], ["pc", "Percent Complete", 70, 1], ["st", "Activity Status", 104],
    ["ty", "Activity Type", 110], ["hc", "Hard Constraint", 100], ["sc", "Soft Constraint", 130], ["pd", "Primary Constraint Date", 104],
    ["slack", "UDF: slack", 70], ["zone", "UDF: Zone", 150], ["phase", "UDF: Phase", 120], ["loc", "UDF: Location", 170]];
  const shown = new Set(["a", "n", "dp", "rd", "s", "f", "tf", "bs", "bf", "v", "c", "st", "slack", "zone", "phase", "loc"]);

  // ------------------------------------------------------------ filters (the original slicers, in order)
  const uniq = k => [...new Set(ACTS.map(r => r[k]).filter(Boolean))].sort();
  const FILT = [
    ["a", "Activity ID", "text"], ["n", "Activity Name", "text"], ["s", "Start", "date"], ["f", "Finish", "date"],
    ["bs", "BL Project Start", "date"], ["bf", "BL Project Finish", "date"],
    ["st", "Activity Status", "pill", ["Not Started", "In Progress", "Completed"]], ["ty", "Activity Type", "sel", uniq("ty")],
    ["dp", "Dur % Complete", "num"], ["pc", "% Complete", "num"], ["od", "Orig Duration", "num"], ["rd", "Rem Duration", "num"],
    ["tf", "Total Float", "num"], ["v", "Variance", "num"], ["pd", "Primary Constraint Date", "date"],
    ["sc", "Soft Constraint", "sel", uniq("sc")], ["cal", "Calendar", "sel", uniq("cal")],
    ["c", "Critical Activities", "pill", ["Critical Only"]], ["cp", "Critical Path", "pill", ["Critical Path Only"]],
    ["lp", "Longest Path", "pill", ["Longest Path Only"], true]];
  const OPS = { "=": (a, b) => a === b, "≠": (a, b) => a !== b, "<": (a, b) => a < b, "≤": (a, b) => a <= b, ">": (a, b) => a > b, "≥": (a, b) => a >= b };
  const DK = { s: "S", f: "F", bs: "BS", bf: "BF", pd: "PD" };
  const F = {}; let la = 0; const rep = { ms: false, dl: false };
  function active() {
    const out = [];
    if (la) out.push(["la", `Look Ahead: ${la} Weeks`]);
    if (rep.ms) out.push(["ms", "Milestones"]);
    if (rep.dl) out.push(["dl", "Delays"]);
    FILT.forEach(([k, t, type]) => { const f = F[k]; if (!f) return;
      if ((type === "text" || type === "sel" || type === "pill") && f.v) out.push([k, type === "pill" && f.v.endsWith("Only") ? f.v : `${t}: ${f.v}`]);
      if (type === "num" && f.op && f.val !== "" && f.val != null) out.push([k, `${t} ${f.op} ${f.val}`]);
      if (type === "date" && (f.from || f.to)) out.push([k, `${t}: ${f.from || "…"} → ${f.to || "…"}`]); });
    return out;
  }
  function match(r) {
    if (la) { const end = DD + 7 * la; if (r.st === "Completed" || r.S > end || r.F < DD) return false; }
    if (rep.ms && !(+r.od === 0)) return false;
    if (rep.dl && !(num(r.v) > 0)) return false;
    for (const [k, , type] of FILT) { const f = F[k]; if (!f) continue;
      if (type === "text" && f.v && !String(r[k]).toLowerCase().includes(f.v.toLowerCase())) return false;
      if (type === "sel" && f.v && r[k] !== f.v) return false;
      if (type === "pill" && f.v) { if (k === "c" || k === "cp") { if (r.c !== "Yes") return false; } else if (r[k] !== f.v) return false; }
      if (type === "num" && f.op && f.val !== "" && f.val != null) { const x = num(r[k]); if (x == null || !OPS[f.op](x, +f.val)) return false; }
      if (type === "date" && (f.from || f.to)) { const x = r[DK[k]]; if (x == null) return false;
        if (f.from && x < isoDay(f.from)) return false; if (f.to && x > isoDay(f.to)) return false; } }
    return true;
  }

  // ------------------------------------------------------------ outline state
  const open = new Set(GROUPS.map(r => r.id)); let lvl = null;
  const MAXD = Math.max(...GROUPS.map(r => r.d));
  function visibleRows() {
    const filtering = active().length > 0, keep = new Set();
    if (filtering) ACTS.forEach(r => { if (match(r)) { let p = r; while (p) { keep.add(p.id); p = byId[p.p]; } } });
    const out = [];
    (function walk(pid) { (kids[pid] || []).forEach(r => {
      if (filtering && !keep.has(r.id)) return;
      if (lvl != null && (!r.g || r.d >= lvl)) return;
      out.push(r); if (r.g && (lvl != null || open.has(r.id))) walk(r.id); }); })("root");
    return out;
  }

  // ------------------------------------------------------------ time scale
  const PPD = 1.2;
  const lo0 = Math.min(...ROWS.flatMap(r => [r.S, r.BS]).filter(x => x != null)), hi0 = Math.max(...ROWS.flatMap(r => [r.F, r.BF]).filter(x => x != null));
  const toDate = d => new Date(d * 864e5), lo = (() => { const t = toDate(lo0); return Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) / 864e5; })();
  const hi = (() => { const t = toDate(hi0); return Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) / 864e5; })();
  const MONTHS = []; for (let d = lo; d < hi;) { const t = toDate(d); const n = Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) / 864e5; MONTHS.push([d, n, t]); d = n; }
  const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // ------------------------------------------------------------ render
  const L = { head: $("[data-lhead]"), body: $("[data-lbody]") }, R = { head: $("[data-rhead]"), body: $("[data-rbody]") };
  const split = $(".se-split");
  const tone = (k, v) => k === "v" ? (num(v) > 0 ? "late" : num(v) < 0 ? "early" : "") : k === "tf" ? (num(v) < 0 ? "late" : "") : k === "c" && v === "Yes" ? "late" : "";
  function cell(r, k) {
    const v = r[k] ?? "";
    if (k === "st") return `<span class="se-st s-${String(v).replace(/\s/g, "").toLowerCase()}"><i></i>${esc(v)}</span>`;
    if (k === "n") return `<span class="se-nm" style="padding-left:${r.d * 14 + (r.g ? 0 : 18)}px">${r.g ? `<button type="button" class="se-tg" data-tg="${r.id}" aria-expanded="${lvl == null && open.has(r.id)}" aria-label="${open.has(r.id) ? "Collapse" : "Expand"} ${esc(r.n)}">${lvl == null && open.has(r.id) ? "▾" : "▸"}</button>` : ""}<span>${esc(v)}</span></span>`;
    if (k === "a") return `<span class="se-id">${esc(v)}</span>`;
    return `<span class="${tone(k, v)}">${esc(v)}</span>`;
  }
  function render() {
    const cols = COLS.filter(c => shown.has(c[0])), width = cols.reduce((s, c) => s + c[2], 0);
    const cg = `<colgroup>${cols.map(c => `<col style="width:${c[2]}px">`).join("")}</colgroup>`;
    L.head.innerHTML = `<table style="width:${width}px">${cg}<thead><tr>${cols.map(c => `<th class="${c[3] ? "r" : ""}" title="${esc(c[1])}">${esc(c[1])}</th>`).join("")}</tr></thead></table>`;
    const rows = visibleRows();
    L.body.innerHTML = rows.length ? `<table style="width:${width}px">${cg}<tbody>${rows.map(r =>
      `<tr data-i="${r.i}" class="${r.g ? "g d" + Math.min(r.d, 2) : ""}${r.c === "Yes" ? " crit" : ""}">${cols.map(c => `<td class="${c[3] ? "r" : ""}">${cell(r, c[0])}</td>`).join("")}</tr>`).join("")}</tbody></table>`
      : `<p class="se-none">No activities match these filters.</p>`;
    gantt(rows);
    const act = active(), badge = $("[data-fcount]");
    badge.hidden = !act.length; badge.textContent = act.length;
    $("[data-applied]").innerHTML = act.length ? act.map(([k, t]) => `<button type="button" class="se-fchip" data-clear="${k}">${esc(t)}<span aria-hidden="true">×</span></button>`).join("") + `<button type="button" class="se-link" data-reset>Reset Filters</button>`
      : `<p class="se-muted">No filters applied</p>`;
    syncControls();
  }
  function gantt(rows) {
    const x = d => Math.round((d - lo) * PPD), W = x(hi);
    let yrs = "", mons = "", grid = "";
    MONTHS.forEach(([a, b, t], i) => {
      const w = (b - a) * PPD, m = t.getUTCMonth();
      mons += `<span style="left:${x(a)}px;width:${w}px">${w > 34 ? MN[m] : w > 12 ? MN[m][0] : ""}</span>`;
      grid += `<i style="left:${x(a)}px"${m === 0 ? ' class="y"' : ""}></i>`;
      if (m === 0 || i === 0) { const end = MONTHS.findIndex(([, , u], j) => j > i && u.getUTCMonth() === 0); const b2 = end < 0 ? hi : MONTHS[end][0];
        yrs += `<span style="left:${x(a)}px;width:${x(b2) - x(a)}px">${t.getUTCFullYear()}</span>`; }
    });
    R.head.innerHTML = `<div class="se-scale" style="width:${W}px"><div class="se-yrs">${yrs}</div><div class="se-mons">${mons}</div></div>`;
    const bars = rows.map(r => {
      let h = "";
      if (r.BS != null && r.BF != null) h += `<span class="se-bl" style="left:${x(r.BS)}px;width:${Math.max(2, (r.BF - r.BS + 1) * PPD)}px" data-tip="Baseline: ${esc(r.bs)} → ${esc(r.bf)}"></span>`;
      if (r.S != null && r.F != null) {
        const tip = esc(`${r.a ? r.a + " · " : ""}${r.n}\n${r.s} → ${r.f}${r.st ? " · " + r.st : ""}${r.tf !== "" && r.tf != null ? " · Total Float " + r.tf : ""}${r.v !== "" && r.v != null ? " · Variance " + r.v : ""}`);
        const pct = Math.max(0, Math.min(100, num(r.dp) || 0));
        if (r.g) h += `<span class="se-sum" style="left:${x(r.S)}px;width:${Math.max(3, (r.F - r.S + 1) * PPD)}px" data-tip="${tip}"><i style="width:${pct}%"></i></span>`;
        else if (+r.od === 0 && r.S === r.F) h += `<span class="se-ms${r.st === "Completed" ? " done" : ""}${r.c === "Yes" ? " crit" : ""}" style="left:${x(r.S) - 5}px" data-tip="${tip}"></span>`;
        else h += `<span class="se-gbar${r.c === "Yes" ? " crit" : ""}" style="left:${x(r.S)}px;width:${Math.max(3, (r.F - r.S + 1) * PPD)}px" data-tip="${tip}"><i style="width:${pct}%"></i></span>`;
      }
      return `<div class="se-gr${r.g ? " g" : ""}" data-i="${r.i}">${h}</div>`;
    }).join("");
    R.body.innerHTML = `<div class="se-gant" style="width:${W}px;height:${rows.length * 28}px"><div class="se-grid">${grid}
      <span class="se-dd" style="left:${x(DD)}px" data-tip="Data Date: ${esc(D.dataDate)}"></span>${TODAY >= lo && TODAY <= hi ? `<span class="se-today" style="left:${x(TODAY)}px" data-tip="Today's Date"></span>` : ""}</div>${bars}</div>`;
  }

  // ------------------------------------------------------------ scroll sync + hover + row toggles
  let lock = false;
  L.body.addEventListener("scroll", () => { L.head.scrollLeft = L.body.scrollLeft; if (lock) return; lock = true; R.body.scrollTop = L.body.scrollTop; lock = false; }, { passive: true });
  R.body.addEventListener("scroll", () => { R.head.scrollLeft = R.body.scrollLeft; if (lock) return; lock = true; L.body.scrollTop = R.body.scrollTop; lock = false; }, { passive: true });
  let hov = null;
  function hover(i) { if (hov === i) return; $$(".is-hov").forEach(n => n.classList.remove("is-hov")); hov = i;
    if (i != null) $$(`[data-i="${i}"]`).forEach(n => n.classList.add("is-hov")); }
  [L.body, R.body].forEach(p => { p.addEventListener("mouseover", ev => { const t = ev.target.closest("[data-i]"); hover(t ? t.dataset.i : null); });
    p.addEventListener("mouseleave", () => hover(null)); });
  L.body.addEventListener("click", ev => { const b = ev.target.closest("[data-tg]"); if (!b) return;
    if (lvl != null) { open.clear(); ROWS.forEach(r => { if (r.g && r.d < lvl - 1) open.add(r.id); }); lvl = null; }
    open.has(b.dataset.tg) ? open.delete(b.dataset.tg) : open.add(b.dataset.tg); render(); });

  // ------------------------------------------------------------ menus
  function closePops(except) { $$("[data-pop]").forEach(p => { if (p.dataset.pop !== except) { p.hidden = true; const b = $(`[data-menu="${p.dataset.pop}"]`); if (b) b.setAttribute("aria-expanded", "false"); } }); }
  $$("[data-menu]").forEach(b => b.addEventListener("click", ev => { ev.stopPropagation(); const p = $(`[data-pop="${b.dataset.menu}"]`);
    if (b.dataset.menu === "outline") buildOutline();
    closePops(b.dataset.menu); p.hidden = !p.hidden; b.setAttribute("aria-expanded", String(!p.hidden)); }));
  document.addEventListener("click", ev => { if (!ev.target.closest(".se-menu")) closePops(); });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") closePops(); });

  // Reports: Look Ahead weeks, Milestones, Delays
  $$("[data-la]").forEach(b => b.addEventListener("click", () => { la = +b.dataset.la; render(); }));
  $$("[data-rep]").forEach(b => b.addEventListener("click", () => { rep[b.dataset.rep] = !rep[b.dataset.rep]; render(); }));
  // Paths: Critical Path (same switch as the sidebar's Critical Path slicer)
  $('[data-path="cp"]').addEventListener("click", () => { setF("cp", F.cp && F.cp.v ? "" : "Critical Path Only"); });

  // Outline: Expand / Collapse All, then one entry per WBS level
  function buildOutline() {
    const all = lvl == null && GROUPS.every(r => open.has(r.id));
    let h = `<button type="button" class="se-mi" data-ol="all"><i class="se-mk"></i>${all ? "Collapse All" : "Expand All"}</button><div class="se-div"></div>`;
    for (let o = 1; o <= MAXD + 1; o++) h += `<button type="button" class="se-mi" data-ol="${o}" aria-pressed="${lvl === o}"><i class="se-mk"></i><b class="se-lvl">L${o}</b>Level ${o}</button>`;
    $("[data-outline]").innerHTML = h;
  }
  $("[data-outline]").addEventListener("click", ev => { const b = ev.target.closest("[data-ol]"); if (!b) return;
    if (b.dataset.ol === "all") { const all = lvl == null && GROUPS.every(r => open.has(r.id)); lvl = null; open.clear();
      if (!all) GROUPS.forEach(r => open.add(r.id)); }
    else { const o = +b.dataset.ol; lvl = lvl === o ? null : o; if (lvl == null) GROUPS.forEach(r => open.add(r.id)); }
    closePops(); render(); });

  // Columns
  $("[data-cols]").innerHTML = COLS.map(([k, t]) => `<label class="se-ck"><input type="checkbox" data-col="${k}"${shown.has(k) ? " checked" : ""}${k === "a" || k === "n" ? " disabled" : ""}><span>${esc(t)}</span></label>`).join("");
  $("[data-cols]").addEventListener("change", ev => { const k = ev.target.dataset.col; ev.target.checked ? shown.add(k) : shown.delete(k); render(); });

  // Highlight (cell colouring for status, critical and variance)
  const hl = $("[data-hl]");
  hl.addEventListener("click", () => { const on = hl.getAttribute("aria-pressed") !== "true"; hl.setAttribute("aria-pressed", String(on)); split.classList.toggle("no-hl", !on); });

  // Export (CSV of what is shown)
  $("[data-export]").addEventListener("click", () => {
    const cols = COLS.filter(c => shown.has(c[0])), rows = visibleRows();
    const csv = [cols.map(c => c[1]), ...rows.map(r => cols.map(c => r[c[0]] ?? ""))].map(l => l.map(v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = "schedule-explorer.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000); });

  // Full screen (the workspace card)
  const work = $(".se-work"), fullBtn = $("[data-full]");
  fullBtn.addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else if (work.requestFullscreen) work.requestFullscreen(); });
  document.addEventListener("fullscreenchange", () => { const on = document.fullscreenElement === work;
    fullBtn.setAttribute("aria-label", on ? "Exit full screen" : "Full screen"); fullBtn.dataset.tip = on ? "Exit full screen" : "Full screen"; });

  // Views: Activity table / Timeline (Gantt)
  $$("[data-view]").forEach(c => c.addEventListener("change", () => {
    if (!$$("[data-view]").some(x => x.checked)) { c.checked = true; return; }
    split.classList.toggle("no-table", !$('[data-view="table"]').checked);
    split.classList.toggle("no-gantt", !$('[data-view="gantt"]').checked); }));

  // ------------------------------------------------------------ Activity Filters sidebar
  const fp = $("[data-filters]");
  fp.innerHTML = FILT.map(([k, t, type, opts, off]) => {
    let body;
    if (type === "text") body = `<input type="text" class="se-in" placeholder="Search…" data-f="${k}" data-p="v" aria-label="${t}">`;
    else if (type === "sel") body = `<select class="se-in" data-f="${k}" data-p="v" aria-label="${t}"><option value="">All</option>${opts.map(o => `<option>${esc(o)}</option>`).join("")}</select>`;
    else if (type === "pill") body = `<div class="se-pills" role="group" aria-label="${t}"><button type="button" data-pill="${k}" data-v="" aria-pressed="true">All</button>${opts.map(o => `<button type="button" data-pill="${k}" data-v="${esc(o)}" aria-pressed="false"${off ? ` disabled data-tip="${esc(t)} is not included in this copy"` : ""}>${esc(o)}</button>`).join("")}</div>`;
    else if (type === "num") body = `<div class="se-pair"><select class="se-in" data-f="${k}" data-p="op" aria-label="${t} comparison"><option value="">Any</option>${Object.keys(OPS).map(o => `<option>${o}</option>`).join("")}</select><input type="number" class="se-in" placeholder="Value" data-f="${k}" data-p="val" aria-label="${t} value"></div>`;
    else body = `<div class="se-dates"><span>From</span><input type="date" class="se-in" data-f="${k}" data-p="from" aria-label="${t} from"><span>To</span><input type="date" class="se-in" data-f="${k}" data-p="to" aria-label="${t} to"></div>`;
    const clear = type === "text" || type === "pill" ? "" : `<button type="button" class="se-clr" data-clear="${k}" aria-label="Clear ${t}">✕ clear</button>`;
    return `<div class="se-slicer"><div class="se-slh"><span>${t}</span>${clear}</div>${body}</div>`;
  }).join("") + `<button type="button" class="pj-btn se-reset" data-reset>Reset Filters</button>`;
  function setF(k, v) { (F[k] = F[k] || {}).v = v; render(); }
  fp.addEventListener("input", ev => { const t = ev.target; if (!t.dataset.f) return; (F[t.dataset.f] = F[t.dataset.f] || {})[t.dataset.p] = t.value; render(); });
  fp.addEventListener("click", ev => { const b = ev.target.closest("[data-pill]"); if (b && !b.disabled) setF(b.dataset.pill, b.dataset.v); });

  function syncControls() {
    $$("[data-la]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.la === la)));
    $$("[data-rep]").forEach(b => b.setAttribute("aria-pressed", String(rep[b.dataset.rep])));
    $('[data-path="cp"]').setAttribute("aria-pressed", String(!!(F.cp && F.cp.v)));
    $$("[data-pill]").forEach(b => b.setAttribute("aria-pressed", String(((F[b.dataset.pill] || {}).v || "") === b.dataset.v)));
  }
  function resetAll() { Object.keys(F).forEach(k => delete F[k]); la = 0; rep.ms = rep.dl = false; $$("[data-f]", fp).forEach(i => i.value = ""); render(); }
  function clearOne(k) { if (k === "la") la = 0; else if (k in rep) rep[k] = false; else { delete F[k]; $$(`[data-f="${k}"]`, fp).forEach(i => i.value = ""); } render(); }
  document.addEventListener("click", ev => { if (ev.target.closest("[data-reset]")) resetAll(); const c = ev.target.closest("[data-clear]"); if (c) clearOne(c.dataset.clear); });

  // ------------------------------------------------------------ workspace tabs
  $$("[data-wtab]").forEach(b => b.addEventListener("click", () => { $$("[data-wtab]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    $$("[data-wpanel]").forEach(p => p.hidden = p.dataset.wpanel !== b.dataset.wtab); }));

  // ------------------------------------------------------------ toasts for actions this copy cannot run
  const toast = $("[data-toastbox]"); let tt;
  $$("[data-toast]").forEach(b => b.addEventListener("click", () => { toast.textContent = `${b.dataset.toast} is not available in this copy of the site.`; toast.hidden = false;
    clearTimeout(tt); tt = setTimeout(() => toast.hidden = true, 2600); }));

  // ------------------------------------------------------------ shared tooltip
  const tip = $("[data-tipbox]");
  document.addEventListener("mouseover", ev => { const t = ev.target.closest("[data-tip]"); if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip; tip.hidden = false; });
  document.addEventListener("mousemove", ev => { if (tip.hidden) return; const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(innerWidth - w - 8, ev.clientX + 14) + "px"; tip.style.top = (ev.clientY + 16 + h > innerHeight ? ev.clientY - h - 10 : ev.clientY + 16) + "px"; });
  ["scroll", "click"].forEach(t => addEventListener(t, () => { tip.hidden = true; }, { passive: true, capture: true }));

  render();
  setTimeout(() => { R.body.scrollLeft = Math.max(0, (DD - lo) * PPD - R.body.clientWidth * 0.35); }, 0);
})();
