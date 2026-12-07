/* Admin > Release Notes: search (titles, summaries, ADRs), Kind and Area filters (none picked = all), By month / By app
   grouping (an entry with several apps is listed under each), per-group and all-groups collapse. "#area=<key>" narrows
   to one app on load. Data: window.RN. */
(function () {
  const D = window.RN, P = window.PV; if (!D || !P) return;
  const { $, $$, esc } = P;
  const ic = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = Object.fromEntries([...document.querySelectorAll("[data-kind],[data-area]")].map(b => [b.dataset.kind || b.dataset.area, b.querySelector("svg").innerHTML]));
  const APP = Object.fromEntries(D.apps);
  const KLAB = { new: "New", improved: "Improved", fixed: "Fixed" };
  const CHEV = ic('<path d="m6 9 6 6 6-6"/>');
  let q = "", by = "month";
  const kinds = new Set(), areas = new Set(), shut = new Set();

  const hl = s => { const t = esc(s); if (!q) return t; const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/&/g, "&amp;"), "gi"); return t.replace(re, m => `<mark class="arn-hl">${m}</mark>`); };
  const entry = x => `<article class="arn-e ${x.k}"${x.id ? ` id="${esc(x.id)}"` : ""}><span class="arn-ei">${ic(ICON[x.k])}</span>` +
    `<div class="arn-meta"><b>${KLAB[x.k]}</b> · <time>${esc(x.d)}</time></div><div><h3>${hl(x.t)}</h3></div><div><p class="arn-s">${hl(x.s)}</p></div>` +
    `<div class="arn-tags">${x.a.map(a => `<span class="ap-chip">${ic(ICON[a])}${esc(APP[a])}</span>`).join("")}` +
    `${x.r.map(([id, t]) => `<span class="ap-chip info arn-adr" data-tip="${esc(t)}">${hl(id)}</span>`).join("")}</div></article>`;

  function render() {
    const ql = q.toLowerCase();
    const hits = D.e.filter(x => (!kinds.size || kinds.has(x.k)) && (!areas.size || x.a.some(a => areas.has(a))) &&
      (!ql || x.t.toLowerCase().includes(ql) || x.s.toLowerCase().includes(ql) || x.r.some(([id]) => id.toLowerCase().includes(ql))));
    let groups;
    if (by === "month") groups = D.months.map(m => [m, m, hits.filter(x => x.m === m)]);
    else groups = D.apps.filter(([k]) => !areas.size || areas.has(k)).map(([k, n]) => [k, n, hits.filter(x => x.a.includes(k))]);
    groups = groups.filter(g => g[2].length);
    $("[data-groups]").innerHTML = groups.map(([k, n, xs]) => {
      const open = !shut.has(by + k);
      return `<section class="arn-grp"><button type="button" class="arn-gh" data-g="${esc(k)}" aria-expanded="${open}">${CHEV}<h2>${esc(n)}</h2><span>${xs.length} change${xs.length === 1 ? "" : "s"}</span></button>` +
        (open ? `<div class="arn-list">${xs.map(entry).join("")}</div>` : "") + `</section>`;
    }).join("");
    $("[data-none]").hidden = hits.length > 0;
    $("[data-count]").innerHTML = hits.length === D.e.length ? `<b>${hits.length}</b> changes` : `<b>${hits.length}</b> of ${D.e.length} changes`;
    const all = groups.length && groups.every(([k]) => shut.has(by + k));
    const cb = $("[data-collapse]"); cb.querySelector("span").textContent = all ? "Expand all" : "Collapse all";
    cb.querySelector("svg").innerHTML = all ? '<path d="m7 9 5 5 5-5"/><path d="M5 4h14"/>' : '<path d="m7 15 5-5 5 5"/><path d="M5 20h14"/>';
  }

  let qt; $("[data-q]").addEventListener("input", ev => { clearTimeout(qt); qt = setTimeout(() => { q = ev.target.value.trim(); render(); }, 120); });
  $$("[data-group]").forEach(b => b.addEventListener("click", () => { by = b.dataset.group; $$("[data-group]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); render(); }));
  const toggle = (set, b, v) => { set.has(v) ? set.delete(v) : set.add(v); b.setAttribute("aria-pressed", String(set.has(v))); render(); };
  $$("[data-kind]").forEach(b => b.addEventListener("click", () => toggle(kinds, b, b.dataset.kind)));
  $$("[data-area]").forEach(b => b.addEventListener("click", () => toggle(areas, b, b.dataset.area)));
  $("[data-groups]").addEventListener("click", ev => { const g = ev.target.closest("[data-g]"); if (!g) return; const k = by + g.dataset.g; shut.has(k) ? shut.delete(k) : shut.add(k); render(); });
  $("[data-collapse]").addEventListener("click", () => {
    const keys = by === "month" ? D.months : D.apps.map(([k]) => k);
    const all = keys.every(k => shut.has(by + k));
    keys.forEach(k => all ? shut.delete(by + k) : shut.add(by + k)); render();
  });

  const m = location.hash.match(/area=([\w-]+)/);
  if (m && APP[m[1]]) { areas.add(m[1]); const b = $(`[data-area="${m[1]}"]`); if (b) b.setAttribute("aria-pressed", "true"); }
  render();
})();
