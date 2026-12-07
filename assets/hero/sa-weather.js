/* WeatherWise page: graph/table switch, expand, series toggles, section tabs. Static copy, so nothing is saved. */
(function () {
  const main = document.querySelector(".ww");
  if (!main) return;

  // graph / table
  main.querySelectorAll(".ww-chart").forEach(card => {
    const btns = [...card.querySelectorAll(".ww-seg button")];
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(o => o.setAttribute("aria-pressed", o === b ? "true" : "false"));
      card.querySelector(".ww-graph").hidden = b.dataset.v !== "graph";
      card.querySelector(".ww-table").hidden = b.dataset.v !== "table";
    }));
    // expand / close
    const ex = card.querySelector("[data-expand]"), label = ex.getAttribute("aria-label");
    const set = on => {
      card.classList.toggle("is-full", on); document.body.classList.toggle("ww-lock", on);
      ex.setAttribute("aria-label", on ? "Close" : label); ex.title = on ? "Close" : "Expand";
      ex.innerHTML = on ? '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' : ex.dataset.icon;
    };
    ex.dataset.icon = ex.innerHTML;
    ex.addEventListener("click", () => set(!card.classList.contains("is-full")));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && card.classList.contains("is-full")) set(false); });
    // legend: show / hide a series
    card.querySelectorAll(".ww-legend button").forEach(b => b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      card.querySelectorAll(`rect[data-s="${b.dataset.s}"]`).forEach(r => r.classList.toggle("off", !on));
    }));
  });

  // recommender: the chosen activity names the (not yet cloned) month ratings
  const pick = main.querySelector("[data-activity]"), name = main.querySelector("[data-rec-name]");
  if (pick && name) pick.addEventListener("change", () => { name.textContent = pick.value; });

  // section tabs: highlight the section in view
  const links = [...main.querySelectorAll(".ww-tabs a")];
  const secs = links.map(a => document.querySelector(a.getAttribute("href")));
  function spy() {
    let k = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < 140) k = i; });
    links.forEach((a, i) => a.classList.toggle("on", i === k));
  }
  window.addEventListener("scroll", spy, { passive: true });
  document.body.addEventListener("scroll", spy, { passive: true });
  spy();
})();
