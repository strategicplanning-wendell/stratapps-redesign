/* Shared behaviour for the Projects Viewer pages built with pv_common.py: drop-down menus ([data-menu] / [data-pop]),
   short messages for actions this copy cannot run ([data-toast]), the shared tooltip ([data-tip]) and full screen
   ([data-full] = selector of the element to show full screen). Page scripts load after this one and use window.PV. */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---- menus
  function closePops(except) {
    $$("[data-pop]").forEach(p => { if (p.dataset.pop !== except) { p.hidden = true; const b = $(`[data-menu="${p.dataset.pop}"]`); if (b) b.setAttribute("aria-expanded", "false"); } });
  }
  document.addEventListener("click", ev => {
    const b = ev.target.closest("[data-menu]");
    if (b) { ev.stopPropagation(); const p = $(`[data-pop="${b.dataset.menu}"]`); closePops(b.dataset.menu); p.hidden = !p.hidden; b.setAttribute("aria-expanded", String(!p.hidden)); return; }
    if (!ev.target.closest(".se-pop")) closePops();
  });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") closePops(); });

  // ---- toasts
  const toastBox = $("[data-toastbox]"); let tt;
  function toast(msg) { toastBox.textContent = msg; toastBox.hidden = false; clearTimeout(tt); tt = setTimeout(() => toastBox.hidden = true, 2600); }
  document.addEventListener("click", ev => { const b = ev.target.closest("[data-toast]"); if (b) toast(`${b.dataset.toast} is not available in this copy of the site.`); });

  // ---- tooltip
  const tip = $("[data-tipbox]");
  document.addEventListener("mouseover", ev => { const t = ev.target.closest("[data-tip]"); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; });
  document.addEventListener("mousemove", ev => { if (tip.hidden) return; const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, ev.clientX + 14)) + "px"; tip.style.top = (ev.clientY + 16 + h > innerHeight ? ev.clientY - h - 10 : ev.clientY + 16) + "px"; });
  ["scroll", "click"].forEach(t => addEventListener(t, () => { tip.hidden = true; }, { passive: true, capture: true }));

  // ---- full screen
  document.addEventListener("click", ev => {
    const b = ev.target.closest("[data-full]"); if (!b) return;
    const el = $(b.dataset.full);
    if (document.fullscreenElement) document.exitFullscreen(); else if (el && el.requestFullscreen) el.requestFullscreen();
  });

  window.PV = { $, $$, esc, toast };
})();
