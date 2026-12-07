/* StratApps scroll-scrubbed hero.
   Scroll position inside #sa-hero maps to one of 760 rendered frames (image sequence on a canvas),
   and drives the copy beats, the stage rail and the build counter. Works forwards and backwards. */
(function () {
  const hero = document.getElementById("sa-hero");
  if (!hero) return;
  const FRAMES = 760;
  const base = hero.dataset.seq;                                   // e.g. ../../assets/hero
  const wide = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2) > 1300;
  const dir = base + (wide ? "/seq-1600/" : "/seq-960/");
  const src = i => `${dir}hero_${String(i + 1).padStart(4, "0")}.webp?v=story1`;   // bump when the frames are re-rendered
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = () => innerWidth <= 900;
  const PORTRAIT_X = 0.5;   // horizontal crop position on portrait screens (0 = left edge, 1 = right edge)

  const canvas = hero.querySelector("canvas"), ctx = canvas.getContext("2d");
  const beats = [...hero.querySelectorAll(".sa-beat")];
  const rail = [...hero.querySelectorAll(".sa-rail div")], railBox = hero.querySelector(".sa-rail");
  const hud = hero.querySelector(".sa-hud"), hudN = hud.querySelector("[data-n]"), hudL = hud.querySelector("[data-l]");
  const cue = hero.querySelector(".sa-cue"), loader = hero.querySelector(".sa-loader");
  const nav = document.querySelector(".sa-nav");
  const HUD = window.SA_HERO_HUD || null;

  // ---------- image sequence: frame 0 first, then coarse-to-fine so scrubbing works before everything loads
  const imgs = new Array(FRAMES), ok = new Uint8Array(FRAMES);
  let loaded = 0, want = 0, drawn = -1;
  function load(i) {
    if (imgs[i]) return;
    const im = new Image(); im.decoding = "async"; im.src = src(i); imgs[i] = im;
    im.onload = () => { ok[i] = 1; loaded++; if (loader) loader.style.width = (100 * loaded / FRAMES) + "%";
      if (loaded === FRAMES && loader) loader.style.opacity = 0; if (Math.abs(i - want) < Math.abs(drawn - want) || drawn < 0) paint(); };
    im.onerror = () => { loaded++; };
  }
  function nearest(i) {
    if (ok[i]) return i;
    for (let d = 1; d < FRAMES; d++) { if (i - d >= 0 && ok[i - d]) return i - d; if (i + d < FRAMES && ok[i + d]) return i + d; }
    return -1;
  }
  function size() {
    const r = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * r); canvas.height = Math.round(canvas.clientHeight * r); drawn = -1;
  }
  function paint() {
    const i = nearest(want); if (i < 0 || i === drawn) return;
    const im = imgs[i], cw = canvas.width, ch = canvas.height;
    ctx.fillStyle = "#0D0D10"; ctx.fillRect(0, 0, cw, ch);
    if (cw / ch < 0.9) {
      // portrait: the frame fills the whole screen (sides cropped); a dark fade at the bottom keeps the copy readable
      const s = Math.max(ch / im.naturalHeight, cw / im.naturalWidth), w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.drawImage(im, (cw - w) * PORTRAIT_X, ch - h, w, h);
      const g = ctx.createLinearGradient(0, ch * 0.42, 0, ch);
      g.addColorStop(0, "rgba(13,13,16,0)"); g.addColorStop(0.55, "rgba(13,13,16,.72)"); g.addColorStop(1, "rgba(13,13,16,.92)");
      ctx.fillStyle = g; ctx.fillRect(0, ch * 0.42, cw, ch * 0.58 + 1);
    } else {
      const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
    }
    drawn = i;
  }

  // ---------- scroll -> frame -> overlays
  // Copy beats are not faded in/out: each one travels up the screen at the page's own scroll speed,
  // centred on screen at its data-c frame, so it reads like ordinary content scrolling over the pinned video.
  // The closing beat (data-hold) rises in and then stays. Only a soft fade as a block slides under the nav.
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const NAV = 84;
  const big = hero.querySelector("[data-big]"), bigLvl = hero.querySelector("[data-biglvl]");
  const clock = hero.querySelector("[data-clock]"), ampm = hero.querySelector("[data-ampm]");
  // weather over the scene while "Then it meets the real world" plays: a passing shower that clears to sun (scroll-linked)
  const rainCv = hero.querySelector(".sa-rain"), rctx = rainCv && rainCv.getContext("2d"), glow = hero.querySelector(".sa-sunglow");
  const wx = hero.querySelector("[data-wx]"), wxIcon = hero.querySelector("[data-wxicon]");
  const W_RAIN = [338, 362, 410, 440], W_SUN = [425, 455, 520, 560];   // frames: fade in, full, full until, gone
  const ramp = (f, [a, b, c, d]) => f <= a || f >= d ? 0 : f < b ? (f - a) / (b - a) : f <= c ? 1 : 1 - (f - c) / (d - c);
  const drops = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), l: 0.6 + Math.random() * 0.8, s: 0.7 + Math.random() * 0.6, a: 0.25 + Math.random() * 0.45 }));
  let rainI = 0, rainLoop = false, rainT = performance.now();
  function rainFrame(now) {
    const dt = Math.min(0.05, (now - rainT) / 1000); rainT = now;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = rainCv.clientWidth * dpr, h = rainCv.clientHeight * dpr;
    if (rainCv.width !== w || rainCv.height !== h) { rainCv.width = w; rainCv.height = h; }
    rctx.clearRect(0, 0, w, h);
    if (rainI <= 0.002) { rainLoop = false; return; }
    const n = Math.round(drops.length * rainI), len = 26 * dpr;
    rctx.lineWidth = 1.1 * dpr; rctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const d = drops[i];
      d.y += d.s * dt * 1.6; d.x -= d.s * dt * 0.12;
      if (d.y > 1.05) { d.y -= 1.1; d.x = Math.random() * 1.1; }
      if (d.x < -0.05) d.x += 1.1;
      const x = d.x * w, y = d.y * h;
      rctx.strokeStyle = `rgba(200,220,240,${(d.a * rainI).toFixed(3)})`;
      rctx.beginPath(); rctx.moveTo(x, y); rctx.lineTo(x + 0.12 * len * d.l, y - len * d.l); rctx.stroke();
    }
    requestAnimationFrame(rainFrame);
  }
  function weather(f) {
    if (!rainCv) return;
    rainI = ramp(f, W_RAIN); const sunI = ramp(f, W_SUN);
    rainCv.parentNode.style.setProperty("--overcast", (rainI * 0.32).toFixed(3));
    glow.style.opacity = sunI.toFixed(3);
    if (rainI > 0.002 && !rainLoop) { rainLoop = true; rainT = performance.now(); requestAnimationFrame(rainFrame); }
    if (wx) {
      const state = f < 418 ? ["rain", "Light rain, 13°C"] : f < 446 ? ["cloud", "Clearing, 15°C"] : ["sun", "Sunny, 18°C"];
      if (wx.textContent !== state[1]) { wx.textContent = state[1]; wxIcon.className = state[0]; }
    }
  }
  const T0 = 10 * 60 + 40, T1 = 17 * 60 + 55, TF0 = 330, TF1 = FRAMES - 1;   // site clock: 10:40 am -> 5:55 pm, follows the sun
  let heights = [], lastStage = -1, lastRight = false;
  function measure() { heights = beats.map(b => b.offsetHeight); }
  function progress() {
    const r = hero.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight), 0, 1);
  }
  function update() {
    const r = hero.getBoundingClientRect();
    if (nav) nav.classList.toggle("is-solid", r.bottom < 90);
    if (reduced) return;
    const f = progress() * (FRAMES - 1);
    want = Math.round(f); paint();
    const vh = innerHeight, ppf = (r.height - vh) / (FRAMES - 1);   // scroll pixels per frame
    const mob = mobile();
    let stage = lastStage, best = Infinity, rightSide = lastRight;   // between two beats: hold the previous one
    // first pass: where every beat sits, so a beat can step aside when the next one reaches it
    const geo = beats.map((b, k) => {
      const c = +b.dataset.c, h = heights[k] || b.offsetHeight;
      let y = (c - f) * ppf;
      // closing beat rests centred, but never higher than just under the nav (short, wide screens)
      const rest = mob ? 0 : Math.max(0, NAV + 16 - (vh / 2 - h / 2));
      const hold = b.dataset.hold !== undefined;
      if (hold) y = Math.max(rest, y);
      // top edge of the block on screen (desktop: vertically centred; mobile: resting above the bottom)
      const top = mob ? vh - 64 - h + y : vh / 2 - h / 2 + y;
      return { c, h, y, rest, hold, top };
    });
    let prevO = 0;
    beats.forEach((b, k) => {
      const { c, h, y, rest, hold, top } = geo[k];
      const fadeAt = mob ? Math.min(vh * 0.45, vh - 64 - h - 24) : NAV;   // phones: clear the building quickly, but never while a beat rests
      let o = (hold && y === rest) ? 1 : clamp((top - fadeAt) / (h * (mob ? 0.5 : 0.4)) + 1, 0, 1) * (top < vh ? 1 : 0);
      const pv = geo[k - 1];                                         // never overlap: a beat that arrives under a still-visible one
      if (pv && pv.top + pv.h > top - 40) o *= 1 - prevO;            // waits, and crossfades in as that one clears
      prevO = o;
      b.style.opacity = o.toFixed(3);
      if (b.dataset.fx) {                                            // per-headline effect: 0 at the bottom edge, 1 shortly before its resting spot
        const topRest = mob ? vh - 64 - h : vh / 2 - h / 2;
        const p = clamp((vh - top) / ((vh - topRest) * 0.85), 0, 1);
        b.style.setProperty("--p", p.toFixed(3));
        b.style.setProperty("--p1", clamp(p * 1.7, 0, 1).toFixed(3));
        b.style.setProperty("--p2", clamp(p * 1.7 - 0.7, 0, 1).toFixed(3));
        const p3 = clamp(p * 2.2 - 1.2, 0, 1);                       // app icon: enters last, once the copy has landed
        b.style.setProperty("--p3", p3.toFixed(3)); b.style.setProperty("--p3s", (Math.ceil(p3 * 6) / 6).toFixed(3));   // stepped: built line by line
      }
      b.style.transform = mob ? `translate3d(0, ${y.toFixed(1)}px, 0)` : `translate3d(0, calc(-50% + ${y.toFixed(1)}px), 0)`;
      const live = o > 0.4 && top < vh - 40;
      b.classList.toggle("is-live", live);
      const d = Math.abs(top + h / 2 - vh / 2);
      if (o > 0.15 && top < vh - 60 && d < best) {                  // the beat nearest the middle of the screen leads
        best = d; rightSide = b.classList.contains("r"); stage = b.dataset.stage !== undefined ? +b.dataset.stage : -1;
      }
    });
    lastStage = stage; lastRight = rightSide;
    hero.classList.toggle("sa-right", rightSide);
    const last = beats[beats.length - 1], finished = f >= +last.dataset.c - 60;
    if (finished) stage = -1;
    rail.forEach((d, k) => { d.className = finished || k < stage ? "done" : k === stage ? "on" : ""; });
    hud.style.opacity = 0;                                          // the count now lives in the "Every piece" headline
    if (HUD && big) { big.textContent = HUD.count[want].toLocaleString("en-NZ"); bigLvl.textContent = HUD.level[want]; }
    if (clock) {
      const m = Math.round(T0 + clamp((f - TF0) / (TF1 - TF0), 0, 1) * (T1 - T0)), hh = Math.floor(m / 60), mm = m % 60;
      clock.textContent = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")}`; ampm.textContent = hh < 12 ? "am" : "pm";
    }
    weather(f);
    if (cue) cue.style.opacity = f < 20 ? 1 : 0;
  }

  let ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); } }
  // capture phase on document: catches window scrolling AND this site's layout, where <body> is the scroller
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  addEventListener("resize", () => { size(); measure(); update(); });
  size(); measure();
  if (document.fonts) document.fonts.ready.then(() => { measure(); update(); });

  if (reduced) {                                                   // static final frame + closing copy only
    want = FRAMES - 1; load(FRAMES - 1);
    beats.forEach((b, k) => { const last = k === beats.length - 1; b.style.opacity = last ? 1 : 0; b.classList.toggle("is-live", last); });
    update(); return;
  }
  load(0); update();
  const order = [];
  for (const step of [32, 16, 8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
  let q = 0;
  (function pump() {                                               // keep ~6 requests in flight
    let n = 0;
    while (q < order.length && n < 6) { load(order[q++]); n++; }
    if (q < order.length) setTimeout(pump, 60);
  })();
})();
