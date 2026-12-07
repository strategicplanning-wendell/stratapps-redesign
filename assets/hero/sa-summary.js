/* Project Summary: hide cards (×) and bring them back from Views, drag a card by its grip to reorder, Reset restores
   the default arrangement, Export PDF prints the page, plus the shared tooltip, toasts and the WBS "today" line. */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const grid = $("[data-grid]"), DEFAULT = $$("[data-card]", grid).map(c => c.dataset.card);
  const card = k => $(`[data-card="${k}"]`, grid);

  // ---- show / hide
  function sync() {
    const vis = $$("[data-card]", grid).filter(c => !c.hidden);
    $("[data-vcount]").textContent = vis.length;
    $$("[data-view]").forEach(i => { i.checked = !card(i.dataset.view).hidden; });
    $("[data-none]").hidden = vis.length > 0;
  }
  grid.addEventListener("click", ev => { const b = ev.target.closest("[data-hide]"); if (!b) return; card(b.dataset.hide).hidden = true; sync();
    const next = $$("[data-card]", grid).find(c => !c.hidden); if (next) $(".ps-x", next).focus({ preventScroll: true }); });
  $$("[data-view]").forEach(i => i.addEventListener("change", () => { card(i.dataset.view).hidden = !i.checked; sync(); }));
  $("[data-reset-layout]").addEventListener("click", () => { DEFAULT.forEach(k => { const c = card(k); c.hidden = false; grid.appendChild(c); }); sync(); });

  // ---- drag to reorder (by the grip)
  let drag = null;
  grid.addEventListener("pointerdown", ev => { const g = ev.target.closest(".ps-grip"); if (g) g.closest("[data-card]").draggable = true; });
  grid.addEventListener("dragstart", ev => { drag = ev.target.closest("[data-card]"); if (!drag) return; drag.classList.add("is-drag");
    ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", drag.dataset.card); });
  grid.addEventListener("dragover", ev => { if (!drag) return; const t = ev.target.closest("[data-card]"); if (!t || t === drag) return; ev.preventDefault();
    $$(".is-over", grid).forEach(n => n.classList.remove("is-over")); t.classList.add("is-over"); });
  grid.addEventListener("drop", ev => { if (!drag) return; const t = ev.target.closest("[data-card]"); if (!t || t === drag) return; ev.preventDefault();
    const list = $$("[data-card]", grid); grid.insertBefore(drag, list.indexOf(drag) < list.indexOf(t) ? t.nextSibling : t); });
  grid.addEventListener("dragend", () => { if (!drag) return; drag.classList.remove("is-drag"); drag.draggable = false; drag = null;
    $$(".is-over", grid).forEach(n => n.classList.remove("is-over")); });

  // ---- menus
  function closePops(except) { $$("[data-pop]").forEach(p => { if (p.dataset.pop !== except) { p.hidden = true; const b = $(`[data-menu="${p.dataset.pop}"]`); if (b) b.setAttribute("aria-expanded", "false"); } }); }
  $$("[data-menu]").forEach(b => b.addEventListener("click", ev => { ev.stopPropagation(); const p = $(`[data-pop="${b.dataset.menu}"]`);
    closePops(b.dataset.menu); p.hidden = !p.hidden; b.setAttribute("aria-expanded", String(!p.hidden)); }));
  document.addEventListener("click", ev => { if (!ev.target.closest(".se-menu")) closePops(); });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") closePops(); });

  // ---- Export PDF (the browser's print dialog; choose "Save as PDF")
  $("[data-pdf]").addEventListener("click", () => window.print());

  // ---- toasts for actions this copy cannot run
  const toast = $("[data-toastbox]"); let tt;
  $$("[data-toast]").forEach(b => b.addEventListener("click", () => { toast.textContent = `${b.dataset.toast} is not available in this copy of the site.`; toast.hidden = false;
    clearTimeout(tt); tt = setTimeout(() => toast.hidden = true, 2600); }));

  // ---- shared tooltip
  const tip = $("[data-tipbox]");
  document.addEventListener("mouseover", ev => { const t = ev.target.closest("[data-tip]"); if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip; tip.hidden = false; });
  document.addEventListener("mousemove", ev => { if (tip.hidden) return; const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(innerWidth - w - 8, ev.clientX + 14) + "px"; tip.style.top = (ev.clientY + 16 + h > innerHeight ? ev.clientY - h - 10 : ev.clientY + 16) + "px"; });
  ["scroll", "click"].forEach(t => addEventListener(t, () => { tip.hidden = true; }, { passive: true, capture: true }));

  // ---- WBS timeline: today line
  const wb = $(".ps-wbs"), tl = $("[data-today]");
  if (wb && tl) { const d = s => Date.parse(s + "T00:00:00Z"), a = d(wb.dataset.a), b = d(wb.dataset.b) + 864e5, p = (Date.now() - a) / (b - a);
    if (p >= 0 && p <= 1) { tl.style.left = (100 * p).toFixed(2) + "%"; tl.dataset.tip = "Today"; } else tl.remove(); }

  sync();
})();
