/* Projects Viewer file list: type chips, search, sort (Custom order / Name / Upload date, with direction), Grid/List View,
   rows per page and paging. Each file's Analyze link and each group's Load Group link go to that project's Project Summary
   (the address comes with the data in window.FL). Actions this copy cannot run show a short message. */
(function () {
  const D = window.FL; if (!D) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ICON = {
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', play: '<path d="M8 5v14l11-7z"/>',
    down: '<path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9"/><path d="M12 11v9m-3-3 3 3 3-3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>' };
  const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const dmy = s => { const [d, m, y] = s.split("/"); return +y * 1e4 + +m * 100 + +d; };
  let type = "ALL", q = "", sort = "custom", asc = true, view = "list", per = 10, page = 0;

  function rows() {
    let r = D.files.filter(f => (type === "ALL" || f.type === type) && f.name.toLowerCase().includes(q.toLowerCase()));
    if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "date") r.sort((a, b) => dmy(a.up) - dmy(b.up));
    else r.sort((a, b) => a.order - b.order);
    if (sort !== "custom" && !asc) r.reverse();
    return r;
  }
  const acts = f => `<div class="fl-acts"><a class="fl-ib" href="${esc(f.href)}" aria-label="Analyze ${esc(f.name)}" data-tip="Analyze">${icon("play")}</a>` +
    `<button type="button" class="fl-ib" data-toast="Download" aria-label="Download ${esc(f.name)}" data-tip="Download">${icon("down")}</button>` +
    `<button type="button" class="fl-ib" data-toast="Delete" aria-label="Delete ${esc(f.name)}" data-tip="Delete">${icon("trash")}</button></div>`;
  function render() {
    const all = rows(), pages = Math.max(1, Math.ceil(all.length / per)); page = Math.min(page, pages - 1);
    const shown = all.slice(page * per, page * per + per), box = $("[data-list]");
    if (!shown.length) box.innerHTML = `<p class="fl-none">No files match.</p>`;
    else if (view === "list") box.innerHTML = `<div class="fl-tablewrap"><table class="fl-table"><thead><tr><th class="ck"><input type="checkbox" aria-label="Select all files" data-all></th><th>Name</th><th>Type</th><th>Version</th><th>Uploaded</th><th>Actions</th></tr></thead><tbody>${
      shown.map(f => `<tr><td class="ck"><input type="checkbox" aria-label="Select ${esc(f.name)}" data-pick></td><td><a class="fl-name" href="${esc(f.href)}">${icon("file")}${esc(f.name)}</a></td><td><span class="fl-type">${esc(f.type)}</span></td><td>${esc(f.ver)}</td><td>${esc(f.up)}</td><td>${acts(f)}</td></tr>`).join("")}</tbody></table></div>`;
    else box.innerHTML = `<div class="fl-cards">${shown.map(f => `<div class="fl-card"><a class="fl-name" href="${esc(f.href)}">${icon("file")}${esc(f.name)}</a><div class="fl-cmeta"><span class="fl-type">${esc(f.type)}</span>${esc(f.ver)} · ${esc(f.up)}</div>${acts(f)}</div>`).join("")}</div>`;
    $("[data-range]").textContent = all.length ? `${page * per + 1}–${page * per + shown.length} of ${all.length}` : "0–0 of 0";
    $('[data-page="-1"]').disabled = page === 0; $('[data-page="1"]').disabled = page >= pages - 1;
  }

  $$("[data-type]").forEach(b => b.addEventListener("click", () => { type = b.dataset.type; page = 0;
    $$("[data-type]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); render(); }));
  let qt; $("[data-q]").addEventListener("input", ev => { clearTimeout(qt); qt = setTimeout(() => { q = ev.target.value.trim(); page = 0; render(); }, 120); });
  const dir = $("[data-dir]");
  $("[data-sort]").addEventListener("change", ev => { sort = ev.target.value; dir.hidden = sort === "custom"; render(); });
  dir.addEventListener("click", () => { asc = !asc; dir.classList.toggle("desc", !asc); const t = asc ? "Ascending" : "Descending"; dir.setAttribute("aria-label", t); dir.dataset.tip = t; render(); });
  const vb = $("[data-view]");
  vb.addEventListener("click", () => { view = view === "list" ? "grid" : "list";
    vb.innerHTML = view === "grid" ? `${icon("list")}<span>List View</span>` : `${icon("grid")}<span>Grid View</span>`; render(); });
  $("[data-per]").addEventListener("change", ev => { per = +ev.target.value; page = 0; render(); });
  $$("[data-page]").forEach(b => b.addEventListener("click", () => { page += +b.dataset.page; render(); }));
  $("[data-list]").addEventListener("change", ev => { if (ev.target.matches("[data-all]")) $$("[data-pick]").forEach(c => { c.checked = ev.target.checked; }); });

  // toasts for actions this copy cannot run
  const toast = $("[data-toastbox]"); let tt;
  document.addEventListener("click", ev => { const b = ev.target.closest("[data-toast]"); if (!b) return;
    toast.textContent = `${b.dataset.toast} is not available in this copy of the site.`; toast.hidden = false; clearTimeout(tt); tt = setTimeout(() => toast.hidden = true, 2600); });

  // tooltip
  const tip = $("[data-tipbox]");
  document.addEventListener("mouseover", ev => { const t = ev.target.closest("[data-tip]"); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; });
  document.addEventListener("mousemove", ev => { if (tip.hidden) return; const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(innerWidth - w - 8, ev.clientX + 14) + "px"; tip.style.top = (ev.clientY + 16 + h > innerHeight ? ev.clientY - h - 10 : ev.clientY + 16) + "px"; });
  ["scroll", "click"].forEach(t => addEventListener(t, () => { tip.hidden = true; }, { passive: true, capture: true }));

  render();
})();
