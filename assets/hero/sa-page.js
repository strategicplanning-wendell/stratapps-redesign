/* Fade-up reveal for the home page sections (skipped when the visitor prefers reduced motion). */
(function () {
  const els = document.querySelectorAll(".sa-rv");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    els.forEach(e => e.classList.add("in")); return;
  }
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  els.forEach((e, i) => { e.style.transitionDelay = (e.dataset.d || 0) + "ms"; io.observe(e); });
})();

/* Overview video: plays only after a click, in a lightbox; Esc, the close button or the backdrop closes it. */
(function () {
  const thumb = document.querySelector(".sa-ov-thumb"), modal = document.querySelector(".sa-ov-modal");
  if (!thumb || !modal) return;
  const frame = modal.querySelector(".sa-ov-frame"), miss = modal.querySelector(".sa-ov-miss"), close = modal.querySelector(".sa-ov-close");
  let video = null, lastFocus = null;
  function open() {
    lastFocus = document.activeElement; miss.hidden = true;
    video = document.createElement("video");
    Object.assign(video, { src: thumb.dataset.video, poster: thumb.dataset.poster, controls: true, autoplay: true, playsInline: true, preload: "auto" });
    video.title = "StratApps platform overview";
    video.addEventListener("error", () => { miss.hidden = false; video.remove(); });
    frame.prepend(video);
    modal.hidden = false; requestAnimationFrame(() => modal.classList.add("open"));
    document.body.style.overflow = "hidden"; close.focus();
    const p = video.play(); if (p && p.catch) p.catch(() => {});
  }
  function shut() {
    if (modal.hidden) return;
    if (video) { video.pause(); video.removeAttribute("src"); video.load(); video.remove(); video = null; }
    modal.classList.remove("open"); modal.hidden = true; document.body.style.overflow = "";
    (lastFocus || thumb).focus();
  }
  document.querySelectorAll("[data-ov-open]").forEach(b => b.addEventListener("click", open));   // thumbnail and the text button
  close.addEventListener("click", shut);
  modal.addEventListener("click", e => { if (e.target === modal) shut(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") shut(); });
  modal.addEventListener("keydown", e => { if (e.key === "Tab") { e.preventDefault(); (video && document.activeElement === close ? video : close).focus(); } });
})();

/* How it works: the timeline fills as the section scrolls through the middle of the screen; passed steps light up. */
(function () {
  const tl = document.querySelector(".sa-tl");
  if (!tl) return;
  const steps = [...tl.querySelectorAll(".sa-tl-step")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function update() {
    const vh = innerHeight, line = vh * 0.6;                       // the "reading line", 60% down the screen
    const marks = steps.map(s => s.querySelector(".sa-tl-mark").getBoundingClientRect());
    const vertical = getComputedStyle(tl).gridTemplateColumns.split(" ").length === 1;
    let k = -1;
    marks.forEach((m, i) => { if (still || m.top + m.height / 2 < line) k = i; });
    steps.forEach((s, i) => s.classList.toggle("on", i <= k));
    let t;
    if (still) t = 1;
    else if (vertical) {                                          // fill down to the reading line
      const a = marks[0].top + marks[0].height / 2, b = marks[marks.length - 1].top + marks[marks.length - 1].height / 2;
      t = (line - a) / (b - a);
      tl.style.setProperty("--span", (b - a) + "px");
    } else t = Math.max(0, k) / (steps.length - 1);               // across: jump marker to marker
    tl.style.setProperty("--tl", Math.min(1, Math.max(0, t)).toFixed(3));
  }
  addEventListener("scroll", update, { passive: true }); document.body.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update); update();
})();
