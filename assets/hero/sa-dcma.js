/* Projects Viewer > DCMA Check: open a check to see the activities it flags; switch a check off to take it out of the
   score. The score (points of the checks still in, out of their points), the 85% pass threshold, the Pass / Needs
   Improvement / Fail counts and the verdict are worked out again each time. Data: window.DCMA (one entry per check). */
(function () {
  const D = window.DCMA, P = window.PV; if (!D || !P) return;
  const { $, $$, esc } = P;
  const on = D.map(() => true);
  const C = 2 * Math.PI * 27;

  // open / close a check
  $$("[data-toggle]").forEach(row => row.addEventListener("click", ev => {
    if (ev.target.closest(".dc-ctl")) return;
    const item = row.closest(".dc-item"), det = item.querySelector(".dc-det"), b = row.querySelector(".dc-name button");
    det.hidden = !det.hidden; item.classList.toggle("open", !det.hidden); b.setAttribute("aria-expanded", String(!det.hidden));
  }));

  // include / exclude
  $$("[data-sw]").forEach(sw => sw.addEventListener("click", () => {
    const item = sw.closest(".dc-item"), i = +item.dataset.i; on[i] = !on[i];
    sw.setAttribute("aria-checked", String(on[i])); item.classList.toggle("off", !on[i]);
    sw.dataset.tip = on[i] ? "Exclude from score" : "Include in score"; update();
  }));

  function update() {
    const inc = D.filter((_, i) => on[i]);
    const pts = inc.reduce((s, c) => s + (c.pts || 0), 0), max = inc.reduce((s, c) => s + (c.max || 0), 0);
    const pct = max ? Math.round(100 * pts / max) : 0, thr = Math.ceil(.85 * max), pass = max > 0 && pts >= thr;
    const n = { pass: 0, ni: 0, fail: 0 }; inc.forEach(c => n[c.g]++);
    const col = pass ? "#34D399" : "#F87171";
    $('[data-v="pct"]').innerHTML = `${pct}<small>%</small>`;
    $('[data-v="tot"]').innerHTML = `${pts}<small>/${max}</small>`;
    $('[data-ring="pct"]').setAttribute("stroke-dasharray", `${(C * pct / 100).toFixed(2)} ${C.toFixed(2)}`);
    $('[data-ring="tot"]').setAttribute("stroke-dasharray", `${(C * (max ? pts / max : 0)).toFixed(2)} ${C.toFixed(2)}`);
    $$("[data-ring]").forEach(r => r.setAttribute("stroke", col));
    $("[data-thr1]").textContent = `85% = ${thr}`;
    $("[data-thr2]").textContent = `Pass threshold: ${thr} pts (85%)`;
    Object.entries(n).forEach(([k, v]) => { $(`[data-c="${k}"]`).textContent = v; });
    const bar = $$("[data-bar] i"); bar[0].style.flexGrow = n.pass; bar[1].style.flexGrow = n.ni; bar[2].style.flexGrow = n.fail;

    // verdict, in the original's wording
    const box = $("[data-verdict]"); box.classList.toggle("bad", !pass); box.classList.toggle("good", pass);
    const fails = inc.filter(c => c.g === "fail");
    const worst = fails.filter(c => c.max).sort((a, b) => (b.max - b.pts) - (a.max - a.pts) || b.pct - a.pct).slice(0, 3).map(c => c.name);
    if (!pass) {
      $("[data-vt]").textContent = "Schedule Below the DCMA Standard";
      $("[data-vp]").innerHTML = `The schedule scores <b>${pts}/${max} (${pct}%)</b>, falling <b>${thr - pts} points</b> short of the 85% pass threshold (${thr} pts). ` +
        `${fails.length} check${fails.length === 1 ? " is" : "s are"} failing` + (worst.length ? ` — most critically: <i>${esc(worst.join(", "))}</i>` : "") +
        `. Resolving the top failing checks could recover the required points and achieve a passing score within the next update cycle.`;
    } else {
      $("[data-vt]").textContent = "Schedule Meets the DCMA Standard";
      $("[data-vp]").innerHTML = `The schedule scores <b>${pts}/${max} (${pct}%)</b>, at or above the 85% pass threshold (${thr} pts) with the checks now included.` +
        (fails.length ? ` ${fails.length} included check${fails.length === 1 ? " is" : "s are"} still failing.` : "");
    }
  }
  update();
})();
