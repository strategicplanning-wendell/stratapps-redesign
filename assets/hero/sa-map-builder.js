/* Site Plan Builder: trace named areas over a plan image, per floor, and download them as GeoJSON. Runs fully in the page. */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";
  const stage = $(".mb-stage"), svg = $(".mb-svg"), view = $(".mb-view"), gImg = $(".mb-imgs"), gShapes = $(".mb-shapes"), gDraft = $(".mb-draft");
  const HINT = {
    polygon: ["Polygon", "Click to place points; click the first point again to close."],
    freehand: ["Freehand", "Press and drag to draw the outline; release to close it."],
    rect: ["Rectangle", "Press and drag from one corner to the opposite corner."],
    circle: ["Circle", "Press at the centre and drag out to the edge."],
    select: ["Select", "Click an area to pick it. Delete removes it."],
    pan: ["Pan", "Drag to move the plan. Scroll to zoom."],
  };
  let floors = [{ name: "Floor 1", images: [], areas: [] }], fi = 0, tool = "polygon", sel = null, nextId = 1;
  let vw = { s: 1, x: 0, y: 0 }, draft = [], drag = null, hover = null;
  const hist = [];
  const F = () => floors[fi];

  // ---- helpers
  const el = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const pathD = (pts, close) => pts.length ? "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + (close ? "Z" : "") : "";
  function world(ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(view.getScreenCTM().inverse()); return [q.x, q.y]; }
  const pxPerUnit = () => view.getScreenCTM().a;
  function applyView() { view.setAttribute("transform", `translate(${vw.x} ${vw.y}) scale(${vw.s})`); $("[data-zoom]").textContent = Math.round(vw.s * 100) + "%"; }
  function snapshot() { hist.push(JSON.stringify({ floors, fi })); if (hist.length > 80) hist.shift(); $("[data-act=undo]").disabled = false; }

  // ---- render
  function render() {
    gImg.replaceChildren(...F().images.map(m => el("image", { href: m.href, x: m.x, y: m.y, width: m.w, height: m.h, preserveAspectRatio: "none" })));
    gShapes.replaceChildren();
    F().areas.forEach(a => {
      const p = el("path", { d: pathD(a.pts, true), class: "mb-shape" + (a.name ? " named" : "") + (a.id === sel ? " on" : ""), "data-id": a.id });
      gShapes.append(p);
      if (a.name) {
        const c = a.pts.reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]).map(v => v / a.pts.length);
        const t = el("text", { x: c[0], y: c[1] + 4 / pxPerUnit(), class: "mb-label", "font-size": 13 / pxPerUnit(), "stroke-width": 3 / pxPerUnit() }); t.textContent = a.name; gShapes.append(t);
      }
    });
    const list = $("[data-areas]");
    list.replaceChildren(...F().areas.map((a, i) => {
      const li = document.createElement("li"); li.className = (a.name ? "named" : "") + (a.id === sel ? " on" : ""); li.dataset.id = a.id;
      li.innerHTML = `<i aria-hidden="true"></i><input type="text" placeholder="Area ${i + 1} name" aria-label="Area ${i + 1} name"><button type="button" class="ww-ib" title="Delete area" aria-label="Delete area"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
      li.querySelector("input").value = a.name || "";
      return li;
    }));
    $("[data-areas-title]").textContent = `Areas (${F().areas.length})`;
    $("[data-none]").hidden = F().areas.length > 0;
    $("[data-empty]").hidden = F().images.length > 0 || F().areas.length > 0 || draft.length > 0;
    $$("[data-floors] .mb-floor").forEach((b, i) => b.setAttribute("aria-pressed", i === fi));
    renderDraft();
  }
  function renderDraft() {
    gDraft.replaceChildren();
    if (!draft.length) { polyButtons(); return; }
    const pts = hover && tool === "polygon" ? [...draft, hover] : draft;
    gDraft.append(el("path", { d: pathD(pts, tool !== "polygon") }));
    if (tool === "polygon") draft.forEach((p, i) => gDraft.append(el("circle", { cx: p[0], cy: p[1], r: 4.5 / vw.s, class: i ? "" : "first" })));
    polyButtons();
  }
  function polyButtons() { $("[data-act=undo-point]").disabled = !(tool === "polygon" && draft.length); $("[data-act=close]").disabled = !(tool === "polygon" && draft.length >= 3); }
  function renderFloors() {
    const box = $("[data-floors]"), add = box.lastElementChild;
    $$(".mb-floor", box).forEach(b => b.remove());
    floors.forEach((f, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "mb-floor"; b.textContent = f.name; b.dataset.floor = i; box.insertBefore(b, add); });
  }

  // ---- areas
  function addArea(pts, kind) {
    if (pts.length < 3) return;
    snapshot(); const a = { id: nextId++, name: "", kind, pts }; F().areas.push(a); sel = a.id; render();
    const inp = $(`[data-areas] li[data-id="${a.id}"] input`); if (inp) inp.focus();
  }
  function closePoly() { const pts = draft; draft = []; hover = null; if (pts.length >= 3) addArea(pts, "polygon"); else render(); }

  // ---- tools
  function setTool(t) {
    tool = t; draft = []; hover = null; stage.dataset.tool = t;
    $$(".mb-rail [data-tool]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tool === t));
    $("[data-tool-name]").textContent = HINT[t][0]; $("[data-tool-hint]").textContent = HINT[t][1];
    $("[data-poly-acts]").hidden = t !== "polygon"; render();
  }
  svg.addEventListener("pointerdown", ev => {
    if (ev.button !== 0) return;
    ev.preventDefault();  // keep focus where addArea puts it (the new area's name field)
    const p = world(ev);
    if (tool === "pan") { drag = { sx: ev.clientX, sy: ev.clientY, x: vw.x, y: vw.y, k: pxPerUnit() / vw.s }; stage.classList.add("is-drag"); svg.setPointerCapture(ev.pointerId); return; }
    if (tool === "select") { const id = +ev.target.dataset.id || null; sel = id; render(); return; }
    if (tool === "polygon") {
      if (draft.length >= 3) { const f = draft[0], d = Math.hypot(f[0] - p[0], f[1] - p[1]) * pxPerUnit(); if (d < 12) return closePoly(); }
      draft.push(p); render(); return;
    }
    drag = { start: p }; draft = [p]; svg.setPointerCapture(ev.pointerId); render();
  });
  svg.addEventListener("pointermove", ev => {
    const p = world(ev);
    if (tool === "pan" && drag) { vw.x = drag.x + (ev.clientX - drag.sx) / drag.k; vw.y = drag.y + (ev.clientY - drag.sy) / drag.k; applyView(); return; }
    if (tool === "polygon") { if (draft.length) { hover = p; renderDraft(); } return; }
    if (!drag) return;
    const s = drag.start;
    if (tool === "freehand") { const l = draft[draft.length - 1]; if (Math.hypot(l[0] - p[0], l[1] - p[1]) * pxPerUnit() > 4) draft.push(p); }
    else if (tool === "rect") draft = [s, [p[0], s[1]], p, [s[0], p[1]]];
    else if (tool === "circle") { const r = Math.hypot(p[0] - s[0], p[1] - s[1]); draft = Array.from({ length: 36 }, (_, i) => [s[0] + r * Math.cos(i * Math.PI / 18), s[1] + r * Math.sin(i * Math.PI / 18)]); }
    renderDraft();
  });
  svg.addEventListener("pointerup", () => {
    if (tool === "pan") { drag = null; stage.classList.remove("is-drag"); return; }
    if (!drag) return; drag = null;
    const pts = draft; draft = [];
    const k = pxPerUnit(), area = Math.abs(pts.reduce((s, q, i) => { const r = pts[(i + 1) % pts.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2 * k * k;
    const big = pts.length >= 3 && area > 150;  // ignore clicks and near-straight strokes
    if (big) addArea(pts, tool); else render();
  });
  svg.addEventListener("wheel", ev => {
    ev.preventDefault();
    const p = world(ev), k = Math.exp(-ev.deltaY * 0.0015), s = Math.min(8, Math.max(0.2, vw.s * k));
    vw.x += p[0] * (vw.s - s); vw.y += p[1] * (vw.s - s); vw.s = s; applyView(); render();
  }, { passive: false });
  function fit() {
    const pts = F().areas.flatMap(a => a.pts).concat(F().images.flatMap(m => [[m.x, m.y], [m.x + m.w, m.y + m.h]]));
    if (!pts.length) { vw = { s: 1, x: 0, y: 0 }; applyView(); render(); return; }
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.min(8, 0.9 * Math.min(1000 / Math.max(1, x1 - x0), 700 / Math.max(1, y1 - y0)));
    vw = { s, x: 500 - s * (x0 + x1) / 2, y: 350 - s * (y0 + y1) / 2 }; applyView(); render();
  }

  // ---- images
  const imgIn = $("[data-img-input]");
  imgIn.addEventListener("change", () => {
    const f = imgIn.files[0]; imgIn.value = ""; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { const im = new Image(); im.onload = () => {
      const s = Math.min(920 / im.width, 640 / im.height), w = im.width * s, h = im.height * s;
      snapshot(); F().images.push({ href: rd.result, x: 500 - w / 2, y: 350 - h / 2, w, h }); fit();
    }; im.src = rd.result; };
    rd.readAsDataURL(f);
  });

  // ---- GeoJSON out / in
  function download() {
    const name = $("[data-plan-name]").value.trim() || "Site plan";
    const out = { type: "FeatureCollection", name, floors: floors.map(f => ({ name: f.name, images: f.images })),
      features: floors.flatMap(f => f.areas.map(a => ({ type: "Feature", properties: { name: a.name, floor: f.name, shape: a.kind },
        geometry: { type: "Polygon", coordinates: [[...a.pts, a.pts[0]].map(q => [+q[0].toFixed(2), +q[1].toFixed(2)])] } }))) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = name.replace(/[\\/:*?"<>|]+/g, "_") + ".geojson.json"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const jsonIn = $("[data-json-input]");
  jsonIn.addEventListener("change", () => {
    const f = jsonIn.files[0]; jsonIn.value = ""; if (!f) return;
    f.text().then(t => {
      let d; try { d = JSON.parse(t); } catch { alert("That file is not valid JSON."); return; }
      const fl = (d.floors && d.floors.length ? d.floors : [{ name: "Floor 1", images: [] }]).map(x => ({ name: x.name, images: x.images || [], areas: [] }));
      (d.features || []).forEach(ft => {
        const ring = ft.geometry && ft.geometry.type === "Polygon" && ft.geometry.coordinates[0]; if (!ring) return;
        const fx = fl.find(x => x.name === (ft.properties || {}).floor) || fl[0];
        fx.areas.push({ id: nextId++, name: (ft.properties || {}).name || "", kind: (ft.properties || {}).shape || "polygon", pts: ring.slice(0, -1) });
      });
      snapshot(); floors = fl; fi = 0; sel = null; if (d.name) $("[data-plan-name]").value = d.name; renderFloors(); fit();
    });
  });

  // ---- buttons, list, keys
  document.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b || !b.closest(".mb")) return;
    if (b.dataset.tool) return setTool(b.dataset.tool);
    if (b.dataset.floor) { fi = +b.dataset.floor; sel = null; draft = []; fit(); return; }
    const act = b.dataset.act;
    if (act === "image") imgIn.click();
    else if (act === "fit") fit();
    else if (act === "undo") { const s = hist.pop(); if (s) { const o = JSON.parse(s); floors = o.floors; fi = o.fi; sel = null; renderFloors(); render(); } $("[data-act=undo]").disabled = !hist.length; }
    else if (act === "undo-point") { draft.pop(); render(); }
    else if (act === "close") closePoly();
    else if (act === "floor") { snapshot(); floors.push({ name: `Floor ${floors.length + 1}`, images: [], areas: [] }); fi = floors.length - 1; sel = null; draft = []; renderFloors(); fit(); }
    else if (act === "download") download();
    else if (act === "open") jsonIn.click();
    else if (b.closest("[data-areas] li")) { const id = +b.closest("li").dataset.id; snapshot(); F().areas = F().areas.filter(a => a.id !== id); if (sel === id) sel = null; render(); }
  });
  const list = $("[data-areas]");
  list.addEventListener("focusin", ev => { const li = ev.target.closest("li"); if (li && sel !== +li.dataset.id) { sel = +li.dataset.id; gShapes.querySelectorAll(".mb-shape").forEach(p => p.classList.toggle("on", +p.dataset.id === sel)); $$("li", list).forEach(x => x.classList.toggle("on", x === li)); } });
  list.addEventListener("change", ev => { const li = ev.target.closest("li"); if (!li) return; snapshot(); const a = F().areas.find(x => x.id === +li.dataset.id); a.name = ev.target.value.trim(); render(); });
  document.addEventListener("keydown", ev => {
    if (ev.target.matches("input, textarea")) return;
    if (ev.key === "Escape" && draft.length) { draft = []; hover = null; render(); }
    else if (ev.key === "Enter" && tool === "polygon" && draft.length >= 3) closePoly();
    else if ((ev.key === "Delete" || ev.key === "Backspace") && sel) { snapshot(); F().areas = F().areas.filter(a => a.id !== sel); sel = null; render(); }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); $("[data-act=undo]").click(); }
  });

  renderFloors(); applyView(); setTool("polygon");
})();
