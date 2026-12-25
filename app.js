const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.remove("no-js");

// Loops play only while they are on screen.
const loops = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !calm && !e.target.closest(".theatre.playing")) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: .15 });
$$("video[data-loop]").forEach((v) => loops.observe(v));

// Only one video with sound at a time.
document.addEventListener("play", (e) => { if (!e.target.muted) $$("video").forEach((v) => { if (v !== e.target && !v.muted) v.pause(); }); }, true);

// ---------- Home: slideshow ----------
const slides = $$(".slide");
if (slides.length) {
  const bars = $$(".bar a"), deck = $(".deck"); let now = -1, queued = false, aim = 0, keyed = -1e9;
  const draw = () => {
    queued = false; const y = scrollY; let best = 0;
    slides.forEach((s, i) => { const p = (s.offsetTop - y) / innerHeight; if (Math.abs(p) <= 1.05) s.style.setProperty("--p", (calm ? 0 : Math.max(-1, Math.min(1, p))).toFixed(4)); if (y >= s.offsetTop - innerHeight * .5) best = i; if (p < .45 && p > -1) s.classList.add("on"); });
    if (best !== now) { now = best; deck.dataset.slide = now; bars.forEach((b, i) => { b.style.setProperty("--fill", i <= now ? 1 : 0); if (i === now) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true }); addEventListener("resize", draw); draw();
  const go = (i) => { i = Math.max(0, Math.min(slides.length - 1, i)); scrollTo({ top: slides[i].offsetTop, behavior: calm ? "auto" : "smooth" }); };
  $$('a[href^="#slide-"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); go(+a.hash.slice(7)); }));
  document.addEventListener("click", (e) => { const a = e.target.closest('#hint a[href^="#slide-"]'); if (a) { e.preventDefault(); go(+a.hash.slice(7)); } });
  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target.closest("button, input, a") && (e.key === " " || e.key === "Enter"))) return;
    const fwd = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey), back = ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey);
    if (!fwd && !back) return; e.preventDefault();
    if (performance.now() - keyed > 900) aim = now; keyed = performance.now(); const s = slides[aim], top = s.offsetTop, end = top + s.offsetHeight - innerHeight;
    if (fwd && aim === now && end - scrollY > 12) return scrollTo({ top: Math.min(end, scrollY + innerHeight * .8), behavior: calm ? "auto" : "smooth" });   // slide taller than the window: read on first
    if (back && aim === now && scrollY - top > 12) return scrollTo({ top: Math.max(top, scrollY - innerHeight * .8), behavior: calm ? "auto" : "smooth" });
    if (fwd && aim === slides.length - 1) return;
    aim = Math.max(0, Math.min(slides.length - 1, aim + (fwd ? 1 : -1))); go(aim);
  });
}

// ---------- Home: pump control ----------
const plant = $(".plant");
if (plant) {
  const q = (n) => $(`[data-x="${n}"]`, plant), set = (n, on) => q(n).classList.toggle("live", on);
  let level = 46, pump = false, open = true, stop = false, last = 0, wave = 0, going = false; const LOW = 30, HIGH = 85;
  const btn = { valve: q("valve"), stop: q("stop") };
  btn.valve.onclick = () => { open = !open; paint(); }; btn.stop.onclick = () => { stop = !stop; paint(); }; q("hitvalve").onclick = btn.valve.onclick; q("hitstop").onclick = btn.stop.onclick;
  const paint = () => {
    btn.valve.textContent = open ? "Close the outlet valve" : "Open the outlet valve"; btn.stop.setAttribute("aria-pressed", stop); btn.stop.textContent = stop ? "Release stop" : "Press stop";
  };
  const tick = (t) => {
    if (!going) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    const low = level < LOW, high = level > HIGH; pump = (low || pump) && !high && !stop;
    const out = open && level > .5; level = Math.max(0, Math.min(97, level + (pump ? 15 : 0) * dt - (out ? 8 : 0) * dt)); if (!calm) wave += dt * (pump || out ? 4 : 1.4);
    const top = 236 - level * 2; let d = `M202 236`; for (let x = 202; x <= 418; x += 12) d += `L${x} ${(top + Math.sin(x / 30 + wave) * (level > 1 ? 2.6 : 0)).toFixed(1)}`; q("water").setAttribute("d", d + "L418 236Z");
    q("pct").textContent = Math.round(level) + "%"; q("rotor").setAttribute("transform", `rotate(${pump && !calm ? (t / 2) % 360 : 0} 96 176)`); q("pumpring").setAttribute("stroke", pump ? "#f4c83c" : "#6d7375");
    q("in").classList.toggle("go", pump); q("out").classList.toggle("go", out); q("vfill").setAttribute("fill", open ? "#f4c83c" : "none");
    const feed = low || pump; set("cLow", low); set("cSeal", pump); set("wA", feed); set("cHigh", feed && !high); set("wB", feed && !high); set("cStop", pump); set("wC", pump); q("coil").setAttribute("stroke", pump ? "#f4c83c" : "#6d7375");
    q("state").textContent = stop ? "Stopped by you." : pump ? "Pump on. It stays on until the tank is at 85%." : open ? "Pump off. It starts again below 30%." : "Valve closed. The level holds.";
    requestAnimationFrame(tick);
  };
  paint(); new IntersectionObserver(([e]) => { const g = e.isIntersecting; if (g && !going) { going = true; last = performance.now(); requestAnimationFrame(tick); } else if (!g) going = false; }, { threshold: .1 }).observe(plant);
}

// ---------- Project page: main video and its chapters ----------
const main = $("#main-video");
if (main) {
  const box = main.closest(".theatre"), ch = $$("[data-seek]"), at = ch.map((c) => +c.dataset.seek);
  const start = (t) => { if (t != null) main.currentTime = t; box.classList.add("playing"); main.play().catch(() => {}); };
  $(".cover").addEventListener("click", () => { start(); main.focus(); });
  ch.forEach((c, i) => c.addEventListener("click", () => { start(at[i]); if (main.getBoundingClientRect().top < 0) main.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); }));
  const mark = () => { const t = main.currentTime, end = main.duration || 1e9; ch.forEach((c, i) => { const a = at[i], b = at[i + 1] ?? end; c.style.setProperty("--fill", Math.max(0, Math.min(1, (t - a) / (b - a)))); if (t >= a && t < b && box.classList.contains("playing")) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current"); }); };
  let raf; const run = () => { mark(); raf = requestAnimationFrame(run); };
  const hero = $(".hero video", box); main.addEventListener("play", () => { hero && hero.pause(); box.classList.add("playing"); cancelAnimationFrame(raf); run(); }); main.addEventListener("pause", () => cancelAnimationFrame(raf)); main.addEventListener("seeked", mark);
}
// How it works: pick a step, see its clip. Moves on by itself until you choose one.
$$(".steps").forEach((s) => {
  const bs = $$("button", s), vs = $$("video", s), keys = vs.map((v) => v.nextElementSibling?.matches(".key") ? v.nextElementSibling : null); let i = 0, mine = false, seen = false;
  const show = (n, asked) => { i = n; keys.forEach((k, j) => k && k.classList.toggle("show", j === n)); bs.forEach((b, k) => b.setAttribute("aria-pressed", k === n)); vs.forEach((v, k) => { v.classList.toggle("show", k === n); if (k === n && seen && (!calm || asked)) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); }); };
  bs.forEach((b, n) => { b.addEventListener("click", () => { mine = true; show(n, true); }); b.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && (e.movementX || e.movementY) && n !== i) { mine = true; show(n); } }); });
  vs.forEach((v, n) => v.addEventListener("ended", () => { if (n !== i || !seen) return; if (calm) return; if (mine) { v.currentTime = 0; v.play().catch(() => {}); } else show((n + 1) % vs.length); }));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { if (vs[i].paused) show(i); } else vs.forEach((v) => v.pause()); }, { threshold: .3 }).observe(s); show(0);
});
// Drag to compare two views.
$$(".compare").forEach((c) => {
  const r = $("input", c), cv = $("canvas", c), v = $("video", c); const put = (x) => { r.value = x; c.style.setProperty("--x", x + "%"); }; let live = false;
  const from = (e) => { const b = c.getBoundingClientRect(); put(Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100))); };
  r.addEventListener("input", () => put(+r.value)); c.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) from(e); }); c.addEventListener("pointerdown", from);
  if (!v) return; const g = cv.getContext("2d");                    // one video file holds both views (top and bottom), so they can never drift apart
  const paint = () => {
    const w = v.videoWidth, h = v.videoHeight / 2; if (w && v.readyState > 1) {
      const b = c.getBoundingClientRect(), D = Math.min(devicePixelRatio || 1, 2); if (cv.width !== Math.round(b.width * D)) { cv.width = Math.round(b.width * D); cv.height = Math.round(b.height * D); }
      const k = Math.max(cv.width / w, cv.height / h), sw = cv.width / k, sh = cv.height / k, sx = (w - sw) * (c.dataset.focus || .5), sy = (h - sh) / 2, x = r.value / 100;
      g.drawImage(v, sx, sy, sw, sh, 0, 0, cv.width, cv.height); if (x < 1) g.drawImage(v, sx + sw * x, h + sy, sw * (1 - x), sh, cv.width * x, 0, cv.width * (1 - x), cv.height);
    } if (live) requestAnimationFrame(paint);
  };
  v.addEventListener("loadeddata", paint);
  new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on && !live) { live = true; if (!calm) v.play().catch(() => {}); paint(); } else if (!on) { live = false; v.pause(); } }, { threshold: .1 }).observe(c);
});
