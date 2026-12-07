/* Admin > Feedback: Status / Category filters, List View / Grid View, long descriptions open in place, snapshots open
   full size, and the four status actions (the current one disabled) change a submission's status on this page only.
   Data: window.FB. */
(function () {
  const D = window.FB, P = window.PV; if (!D || !P) return;
  const { $, $$, esc } = P;
  const ic = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const I = {
    received: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>', progress: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9"/>',
    resolved: '<path d="m5 12 5 5L20 7"/>', closed: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
    img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m21 16-5-5-9 8"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>' };
  const TONE = { received: "info", progress: "warn", resolved: "ok", closed: "" };
  let st = "", cat = "", grid = false;
  const open = new Set();

  const chip = r => `<span class="ap-chip ${TONE[r.st]}">${esc(D.label[r.st])}</span>`;
  const catc = r => `<span class="ap-chip out">${esc(r.cat)}</span>`;
  const acts = r => `<div class="ap-acts afb-acts">${Object.keys(I).slice(0, 4).map(k =>
    `<button type="button" class="ap-ib s-${k}" data-set="${k}" data-row="${r.i}" aria-label="Set to ${esc(D.names[k])}" data-tip="Set to ${esc(D.names[k])}"${r.st === k ? " disabled" : ""}>${ic(I[k])}</button>`).join("")}</div>`;
  const thumb = r => r.img ? `<button type="button" class="afb-thumb" data-snap="${r.i}" aria-label="Open snapshot from ${esc(r.email)}"><img src="${esc(r.img)}" alt="" loading="lazy"></button>` : "";
  const desc = r => {
    const long = r.desc.length > 110;
    return `<div class="afb-desc${open.has(r.i) ? " open" : ""}">${esc(r.desc).replace(/\n/g, "<br>")}</div>` +
      (long ? `<button type="button" class="afb-more" data-more="${r.i}">${open.has(r.i) ? "Show less" : "Show more"}</button>` : "");
  };

  function render() {
    const rows = D.rows.filter(r => (!st || r.st === st) && (!cat || r.cat === cat));
    const box = $("[data-list]");
    if (!grid) box.innerHTML = `<div class="ap-scroll"><table class="ap-table"><thead><tr><th>Status</th><th>Category</th><th>Description</th><th>Email</th><th>Model Reference</th><th>Submitted</th><th>Snapshot</th><th>Actions</th></tr></thead><tbody>${
      rows.map(r => `<tr><td>${chip(r)}</td><td>${catc(r)}</td><td>${desc(r)}</td><td class="ap-nowrap">${esc(r.email)}</td><td class="ap-dim ap-nowrap">${esc(r.ref)}</td><td class="ap-dim ap-nowrap">${esc(r.at)}</td><td>${thumb(r) || '<span class="ap-dim">—</span>'}</td><td>${acts(r)}</td></tr>`).join("")}</tbody></table></div>`;
    else box.innerHTML = `<div class="afb-cards">${rows.map(r => `<article class="afb-card">${thumb(r) || `<div class="afb-noimg">${ic(I.img)}No snapshot</div>`}<div class="afb-cb"><div class="afb-ch">${chip(r)}${catc(r)}</div>${desc(r)}<p class="afb-cm">${esc(r.email)} · ${esc(r.at)}${r.ref && r.ref !== "-" ? ` · ${esc(r.ref)}` : ""}</p></div>${acts(r)}</article>`).join("")}</div>`;
    $("[data-none]").hidden = rows.length > 0;
    $("[data-count]").innerHTML = `<b>${rows.length}</b> of ${D.rows.length}`;
  }

  $("#f-st").addEventListener("change", ev => { st = ev.target.value; render(); });
  $("#f-cat").addEventListener("change", ev => { cat = ev.target.value; render(); });
  const vb = $("[data-view]");
  vb.addEventListener("click", () => { grid = !grid; vb.setAttribute("aria-pressed", String(grid));
    vb.innerHTML = grid ? `${ic(I.list)}<span>List View</span>` : `${ic(I.grid)}<span>Grid View</span>`; render(); });

  const lb = $("[data-lb]"), lbi = $("[data-lbimg]"); let last = null;
  const closeLb = () => { lb.hidden = true; lbi.src = ""; if (last) last.focus(); };
  $("[data-list]").addEventListener("click", ev => {
    const s = ev.target.closest("[data-set]");
    if (s) { const r = D.rows[+s.dataset.row]; r.st = s.dataset.set; render();
      P.toast(`Status set to ${D.names[r.st]} on this page only.`); return; }
    const m = ev.target.closest("[data-more]");
    if (m) { const i = +m.dataset.more; open.has(i) ? open.delete(i) : open.add(i); render(); return; }
    const t = ev.target.closest("[data-snap]");
    if (t) { const r = D.rows[+t.dataset.snap]; last = t; lbi.src = r.img; $("[data-lbcap]").textContent = `${r.email} · ${r.at}`; lb.hidden = false; $("[data-lbx]").focus(); }
  });
  $("[data-lbx]").addEventListener("click", closeLb);
  lb.addEventListener("click", ev => { if (ev.target === lb) closeLb(); });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && !lb.hidden) closeLb(); });
  render();
})();
