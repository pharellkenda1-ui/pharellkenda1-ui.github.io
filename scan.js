// Opening slide: a small six-legged robot walks in the dark. Its LiDAR beams draw the name, and a yellow toy is hidden.
// Once the name is drawn, the letters fill with real footage of the robot.
(() => {
  const cv = document.getElementById("scan"); if (!cv) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const g = cv.getContext("2d"), layer = document.createElement("canvas"), lg = layer.getContext("2d");
  const hint = document.getElementById("hint"), GREEN = "#2fae3c", YEL = "#f4c83c";
  let W, H, D, mask, seen, fresh = [], spin = 0, last = 0, running = false, touched = -1e9, started = 0;
  const bot = { x: 0, y: 0, a: 0, tx: 0, ty: 0, feet: [] }, toy = { x: 0, y: 0, lit: 0, found: 0 };
  const HIPS = [[15, -12], [0, -15], [-15, -12], [15, 12], [0, 15], [-15, 12]], REST = [[31, -31], [0, -42], [-31, -31], [31, 31], [0, 42], [-31, 31]];
  let route = [], box, letters, fillc, fg, fillAt = 0, shot = -1, tick = 0, hold = 0, last2 = null, under = 0, born = 0, said = "", ask = "";
  const film = document.createElement("video"); film.muted = film.loop = film.playsInline = true; film.preload = "auto"; if (!calm) film.src = "media/hero-hexapod.mp4";
  const small = () => W < 800 || H < 460, room = () => { const q = cv.parentElement.querySelectorAll(".in > *"); return Math.min(...[...q].map((x) => x.getBoundingClientRect().top)) - cv.getBoundingClientRect().top; };

  function setup() {
    D = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    for (const c of [cv, layer]) { c.width = W * D; c.height = H * D; }
    const o = document.createElement("canvas"); o.width = W; o.height = H; const c = o.getContext("2d", { willReadFrequently: true });
    const lines = W > H * 1.05 ? ["Pharell Kenda"] : ["Pharell", "Kenda"];
    const pad = Math.max(20, Math.min(72, W * .04));
    c.font = "700 100px 'Source Sans Pro'"; const wide = Math.max(...lines.map((l) => c.measureText(l).width));
    const n = lines.length, free = room() - 60, lane = small() ? 58 : 84;                    // height between the menu and the text, minus a lane for the robot to walk in
    const size = Math.max(40, Math.min((W - 2 * pad) / wide * 104, (free - lane) / (n > 1 ? 1.62 : .78), H * .42));
    c.font = `700 ${size}px 'Source Sans Pro'`; try { c.letterSpacing = -size * .03 + "px"; } catch (e) {}
    c.textBaseline = "alphabetic"; c.fillStyle = "#fff";
    const lh = size * .86, tall = size * (n > 1 ? 1.56 : .72), top = 60 + Math.max(0, Math.min((free - lane - tall) * .5, H * .12)) + size * .7;
    lines.forEach((l, i) => c.fillText(l, pad - size * .05, top + i * lh));
    box = { x0: pad, x1: pad + wide * size / 100, y0: top - size * .7, y1: top + (lines.length - 1) * lh + size * .05 };
    const px = c.getImageData(0, 0, W, H).data; mask = new Uint8Array(W * H); seen = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) mask[i] = px[i * 4 + 3] > 120 ? 1 : 0;
    letters = document.createElement("canvas"); fillc = document.createElement("canvas"); fg = fillc.getContext("2d");
    const bw = Math.ceil((box.x1 - box.x0 + 30) * D), bh = Math.ceil((box.y1 - box.y0 + size * .3) * D); for (const q of [letters, fillc]) { q.width = bw; q.height = bh; }
    const l = letters.getContext("2d"); l.setTransform(D, 0, 0, D, -(box.x0 - 10) * D, -box.y0 * D); l.font = c.font; try { l.letterSpacing = c.letterSpacing; } catch (e) {} l.fillStyle = "#fff"; lines.forEach((t, i) => l.fillText(t, pad - size * .05, top + i * lh));
    fillAt = fillAt ? 1 : 0; shot = -1; lg.setTransform(D, 0, 0, D, 0, 0); lg.fillStyle = "#fff"; fresh = [];
    if (calm) { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (mask[y * W + x] && !(mask[y * W + x - 1] && mask[y * W + x + 1] && mask[(y - 1) * W + x] && mask[(y + 1) * W + x])) lg.fillRect(x, y, 1.4, 1.4); }
    under = Math.min(box.y1 + (small() ? 36 : 52), room() - (small() ? 40 : 56)); const mid = (box.y0 + box.y1) / 2;
    route = [[box.x1 * .55, under], [box.x1 - 40, under], [box.x1 - 10, mid], [box.x1 * .5, mid], [box.x0 + 30, under]];
    bot.x = box.x0 + 40; bot.y = under; [bot.tx, bot.ty] = route[0]; bot.a = 0;
    bot.feet = REST.map((r) => ({ x: bot.x + r[0], y: bot.y + r[1], t: 1 }));
    born = performance.now(); hide();
  }
  function hide() {                                                 // anywhere that is free of text, away from the robot and from the last place
    const o = cv.getBoundingClientRect(), pad = small() ? 34 : 56, words = [...cv.parentElement.querySelectorAll(".job, .looking, .links a, .hint")].map((w) => { const r = document.createRange(); r.selectNodeContents(w); const q = r.getBoundingClientRect(); return [q.left - o.left, q.top - o.top, q.right - o.left, q.bottom - o.top]; });
    words.push([box.x0, box.y0, box.x1, box.y1]); const free = [];
    for (let y = 104; y < H - (small() ? 48 : 90); y += 22) for (let x = 40; x < W - 34; x += 30) if (!words.some((r) => x > r[0] - pad && x < r[2] + pad && y > r[1] - 34 && y < r[3] + 34)) free.push([x, y]);
    const away = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) > d, need = Math.min(W * .3, 420), good = free.filter((p) => away(p, [bot.x, bot.y], need) && (!last2 || away(p, last2, need * .7)));
    const pick = good.length ? good : free.length ? free.sort((p, q) => Math.hypot(q[0] - bot.x, q[1] - bot.y) - Math.hypot(p[0] - bot.x, p[1] - bot.y)).slice(0, 6) : [[W * .85, box.y1 + 50]];
    last2 = pick[Math.floor(Math.random() * pick.length)]; toy.x = last2[0]; toy.y = last2[1]; toy.lit = 0; toy.found = 0; started = performance.now();
  }
  const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? mask[(y | 0) * W + (x | 0)] : 0;
  function beam(ang, now, draw) {
    const cx = Math.cos(ang), sy = Math.sin(ang), R = Math.max(420, W * .42); let was = solid(bot.x + cx * 26, bot.y + sy * 26), cross = 0, hx = 0, hy = 0;
    for (let r = 26; r < R; r += 3) {                                 // long steps; at an edge, half a step back keeps the outline just as sharp
      let x = bot.x + cx * r, y = bot.y + sy * r; if (x < 0 || y < 0 || x >= W || y >= H) break;
      const s = mask[(y | 0) * W + (x | 0)];
      if (s !== was) {
        const bx = x - cx * 1.5, by = y - sy * 1.5; if (solid(bx, by) === s) { x = bx; y = by; }
        was = s; cross++; hx = x; hy = y; const k = (y | 0) * W + (x | 0);
        if (!seen[k]) { seen[k] = 1; lg.fillRect(x - .8, y - .8, 1.7, 1.7); }
        if (fresh.length < 2600) fresh.push(x, y, now);
        if (cross > 7) break;
      }
    }
    if (draw && cross) { g.moveTo(bot.x, bot.y); g.lineTo(hx, hy); }
  }
  function leg(i, now) {
    const c = Math.cos(bot.a), s = Math.sin(bot.a), h = HIPS[i], hx = bot.x + h[0] * c - h[1] * s, hy = bot.y + h[0] * s + h[1] * c, f = bot.feet[i];
    let x = f.x, y = f.y, lift = 0;
    if (f.t < 1) { const u = f.t; x = f.fx + (f.nx - f.fx) * u; y = f.fy + (f.ny - f.fy) * u; lift = Math.sin(u * Math.PI) * 4; }
    const dx = x - hx, dy = y - hy, d = Math.max(1, Math.hypot(dx, dy)), side = h[1] < 0 ? -1 : 1, fwd = h[0] === 0 ? 0 : Math.sign(h[0]);
    const bend = 9 + lift, kx = hx + dx * .55 - dy / d * bend * (fwd || .3) * side * -1, ky = hy + dy * .55 + dx / d * bend * (fwd || .3) * side * -1;
    g.lineCap = "round"; g.strokeStyle = "#3a4040"; g.lineWidth = 7; g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.stroke();
    g.strokeStyle = GREEN; g.lineWidth = 5; g.beginPath(); g.moveTo(kx, ky); g.lineTo(x, y); g.stroke();
  }
  function step(dt) {
    const moving = Math.hypot(bot.vx || 0, bot.vy || 0), c = Math.cos(bot.a), s = Math.sin(bot.a);
    bot.feet.forEach((f, i) => {
      if (f.t < 1) { f.t = Math.min(1, f.t + dt * Math.max(8.5, moving / 20)); if (f.t === 1) { f.x = f.nx; f.y = f.ny; } }
    });
    for (const grp of bot.turn ? [[3, 1, 5], [0, 4, 2]] : [[0, 4, 2], [3, 1, 5]]) {              // two groups of three legs, always taking turns
      const other = grp[0] === 0 ? [3, 1, 5] : [0, 4, 2]; if (other.some((i) => bot.feet[i].t < 1)) continue;
      const need = grp.some((i) => { const r = REST[i], f = bot.feet[i]; return Math.hypot(bot.x + r[0] * c - r[1] * s - f.x, bot.y + r[0] * s + r[1] * c - f.y) > (moving > 8 ? 15 : 5); });
      if (need && grp.every((i) => bot.feet[i].t >= 1)) { grp.forEach((i) => { const r = REST[i], f = bot.feet[i]; f.fx = f.x; f.fy = f.y; f.nx = bot.x + r[0] * c - r[1] * s + (bot.vx || 0) * .07; f.ny = bot.y + r[0] * s + r[1] * c + (bot.vy || 0) * .07; f.t = 0; }); bot.turn = grp[0] === 0; break; }
    }
    bot.feet.forEach((f) => { for (const [a, b] of [["x", "y"], ["nx", "ny"], ["fx", "fy"]]) { const dx = f[a] - bot.x, dy = f[b] - bot.y, d = Math.hypot(dx, dy); if (d > 54) { f[a] = bot.x + dx / d * 54; f[b] = bot.y + dy / d * 54; } } });   // a leg can only reach so far
  }
  // Quiet help. Before anyone steers: a ring around the robot, and the toy peeks out now and then.
  // While searching: words say how close you are, then a glimmer shows the place, clearer with time, then the toy peeks out.
  const cue = { glow: 0, peek: 0, ring: 0 };
  function help(now, td) {
    cue.glow = cue.peek = cue.ring = 0; if (toy.found || route.length > 1 && touched < 0) return;
    const pop = (t, every, len) => { const q = t % every; return q < len ? Math.min(1, Math.sin(Math.PI * q / len) * 1.5) : 0; };
    if (touched < 0) { const t = now - born - 5500; if (t > 0) { cue.ring = (t % 2600) / 2600; cue.peek = pop(t, 5200, 1500); cue.glow = cue.peek * .4; } return; }
    if (now - touched > 6000) { cue.peek = pop(now - touched - 6000, 8000, 1500); cue.glow = cue.peek * .4; if (said) { said = ""; hint.innerHTML = ask; } return; }      // they stopped: go quiet again
    const s = (now - started) / 1000;
    if (s > 2.5) cue.glow = Math.min(.75, .2 + (s - 2.5) * .05) * (.5 + .5 * Math.sin((s - 2.5) * 2.6 - 1.57));
    if (s > 9) cue.peek = pop(now - started - 9000, 3600, 1500);
    const words = td < Math.max(230, W * .2) ? "Very close." : td < Math.max(330, W * .38) ? "Getting closer." : "Not here yet.";
    if (words !== said && s > .8) { said = words; hint.innerHTML = `Find <b>the yellow toy</b>.<br class="mouse"> ${words}`; }
  }
  function drawHelp() {
    if (cue.ring) { g.globalAlpha = .55 * (1 - cue.ring); g.strokeStyle = YEL; g.lineWidth = 1.5; g.beginPath(); g.arc(bot.x, bot.y, (small() ? 30 : 42) + cue.ring * 34, 0, 7); g.stroke(); }
    if (cue.glow > .01) {
      const r = small() ? 44 : 60, q = g.createRadialGradient(toy.x, toy.y, 0, toy.x, toy.y, r); q.addColorStop(0, "rgba(244,200,60,.55)"); q.addColorStop(1, "rgba(244,200,60,0)");
      g.globalAlpha = cue.glow; g.fillStyle = q; g.beginPath(); g.arc(toy.x, toy.y, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  function drawToy(now) {
    if (cue.peek > .02 && toy.lit < .5) {                             // comes up from behind an edge, then ducks again
      g.save(); g.beginPath(); g.rect(toy.x - 30, toy.y - 40, 60, 50); g.clip(); const keep = [toy.lit, toy.y]; toy.y += (1 - cue.peek) * 34; toy.lit = .95; body(now); [toy.lit, toy.y] = keep; g.restore(); return;
    }
    body(now);
  }
  function body(now) {
    if (toy.lit <= 0) return; const j = toy.found ? Math.abs(Math.sin((now - toy.found) / 130)) * Math.max(0, 14 - (now - toy.found) / 90) : 0, x = toy.x, y = toy.y - j;
    g.globalAlpha = Math.min(1, toy.lit); g.fillStyle = YEL; g.beginPath(); g.ellipse(x, y, 15, 13, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x - 15, y - 2, 5, 10, .5, 0, 7); g.ellipse(x + 15, y - 2, 5, 10, -.5, 0, 7); g.fill();
    g.fillStyle = "#3f62c4"; g.beginPath(); g.ellipse(x, y - 13, 8, 5, 0, 0, 7); g.fill();
    g.fillStyle = "#000"; g.beginPath(); g.arc(x - 5, y - 1, 1.7, 0, 7); g.arc(x + 5, y - 1, 1.7, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  function footage(now) {
    if (!fillAt && (route.length < 2 || now - born > 5000) && film.readyState > 2) { fillAt = now; } if (!fillAt || film.readyState < 2) return;
    const u = Math.min(1, (now - fillAt) / 1100), w = fillc.width, h = fillc.height, vw = film.videoWidth, vh = film.videoHeight, k = Math.max(w / vw, h / vh), sw = w / k, sh = h / k;
    if (film.currentTime !== shot) { shot = film.currentTime; fg.globalCompositeOperation = "copy"; fg.drawImage(film, (vw - sw) * .42, (vh - sh) * .42, sw, sh, 0, 0, w, h); fg.globalCompositeOperation = "destination-in"; fg.drawImage(letters, 0, 0); }                 // only when the film has a new picture
    g.save(); g.beginPath(); g.rect(box.x0 - 10, box.y0, (w / D) * (1 - Math.pow(1 - u, 3)), h / D); g.clip(); g.globalAlpha = .92; g.drawImage(fillc, box.x0 - 10, box.y0, w / D, h / D); g.restore();
  }
  function frame(now) {
    if (!running) return; const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
    if (now < hold) { bot.tx = bot.x; bot.ty = bot.y; }
    else if (now - touched > 5000) {                                   // nobody is steering: follow the route, then wander
      if (Math.hypot(bot.tx - bot.x, bot.ty - bot.y) < 24) {
        const n = route.shift() || [box.x0 + Math.random() * (box.x1 - box.x0), under]; [bot.tx, bot.ty] = n;
      }
    }
    const dx = bot.tx - bot.x, dy = bot.ty - bot.y, d = Math.hypot(dx, dy), top = route.length ? Math.max(330, W * .3) : now - touched < 5000 ? Math.max(400, W * .34) : 90, v = Math.min(top, d * 4);
    bot.vx = d > 3 ? dx / d * v : 0; bot.vy = d > 3 ? dy / d * v : 0; bot.x += bot.vx * dt; bot.y += bot.vy * dt;
    if (v > 20) { let e = Math.atan2(dy, dx) - bot.a; e = Math.atan2(Math.sin(e), Math.cos(e)); bot.a += e * Math.min(1, dt * 7); }
    step(dt);
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); footage(now); g.drawImage(layer, 0, 0, W, H);
    g.beginPath(); for (let i = 0; i < 100; i++) { spin += 2.399963; beam(spin, now, i % 7 === 0); } g.strokeStyle = "rgba(244,200,60,.17)"; g.lineWidth = 1; g.stroke();
    let k = 0, was = -1; g.fillStyle = YEL; for (let i = 0; i < fresh.length; i += 3) { const age = now - fresh[i + 2]; if (age > 420) continue; const a = Math.ceil((1 - age / 420) * 10) / 10; if (a !== was) g.globalAlpha = was = a; g.fillRect(fresh[i] - 1.3, fresh[i + 1] - 1.3, 2.6, 2.6); fresh[k++] = fresh[i]; fresh[k++] = fresh[i + 1]; fresh[k++] = fresh[i + 2]; } fresh.length = k; g.globalAlpha = 1;
    const td = Math.hypot(toy.x - bot.x, toy.y - bot.y); toy.lit += ((toy.found || (touched > 0 && td < (small() ? 130 : Math.max(220, W * .15))) ? 1 : 0) - toy.lit) * dt * 5;
    if (!toy.found && td < (small() ? 74 : 92) && now - touched < 6000) {
      toy.found = now; hold = now + 2200; const s = Math.max(1, Math.round((now - started) / 1000));
      hint.innerHTML = `<b>Found in ${s} s.</b> The real robot took 5&nbsp;min&nbsp;50&nbsp;s. <a href="#slide-1">Watch it</a> or <button type="button" id="again">hide it again</button>`;
      document.getElementById("again").onclick = () => { hide(); said = ""; hint.innerHTML = "Hidden again. Go find it."; };
    }
    help(now, td); drawHelp();
    const K = small() ? .74 : 1; g.save(); g.translate(bot.x, bot.y); g.scale(K, K); g.translate(-bot.x, -bot.y); for (let i = 0; i < 6; i++) leg(i, now);
    g.translate(bot.x, bot.y); g.rotate(bot.a); g.fillStyle = "#1d2222"; g.strokeStyle = GREEN; g.lineWidth = 3; g.beginPath(); g.moveTo(22, -9); g.lineTo(22, 9); g.lineTo(12, 17); g.lineTo(-16, 17); g.lineTo(-22, 9); g.lineTo(-22, -9); g.lineTo(-16, -17); g.lineTo(12, -17); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#e9ecea"; g.fillRect(16, -8, 5, 16); g.fillStyle = "#4a5151"; g.beginPath(); g.arc(-2, 0, 9, 0, 7); g.fill(); g.strokeStyle = YEL; g.lineWidth = 2; g.beginPath(); g.arc(-2, 0, 9, now / 90, now / 90 + 1.1); g.stroke(); g.restore(); drawToy(now);
    tick = requestAnimationFrame(frame);
  }
  const steer = (e) => { if (touched < 0) started = performance.now(); const r = cv.getBoundingClientRect(); bot.tx = Math.max(30, Math.min(W - 30, e.clientX - r.left)); bot.ty = Math.max(40, Math.min(H - 30, e.clientY - r.top)); touched = performance.now(); };
  const host = cv.parentElement; host.addEventListener("pointermove", steer); host.addEventListener("pointerdown", steer);
  document.fonts.load("700 100px 'Source Sans Pro'").finally(() => {
    ask = hint.innerHTML; setup(); hint.style.minHeight = hint.offsetHeight + "px"; if (calm) { hint.remove(); g.setTransform(D, 0, 0, D, 0, 0); g.drawImage(layer, 0, 0, W, H); return; }
    // Rest while the page is moving, and once most of this slide is gone. The film also rests as soon as the next slide's film plays.
    let near = false, moving = false, still; const next = document.querySelector("#slide-1 video");
    const run = () => {
      if (near && (!next || next.paused)) film.play().catch(() => {}); else film.pause();
      const go = near && !moving; if (go && !running) { running = true; last = performance.now(); cancelAnimationFrame(tick); tick = requestAnimationFrame(frame); } else if (!go) running = false;
    };
    new IntersectionObserver((es) => { near = es[es.length - 1].intersectionRatio >= .38; run(); }, { threshold: .38 }).observe(cv);
    addEventListener("scroll", () => { clearTimeout(still); still = setTimeout(() => { moving = false; run(); }, 120); if (!moving) { moving = true; running = false; } }, { passive: true });
    if (next) for (const t of ["play", "pause"]) next.addEventListener(t, run);
    // if the browser drops the drawing surface, show the name in the menu, then draw everything again
    for (const c of [cv, layer]) { c.addEventListener("contextlost", () => document.body.classList.add("lost")); c.addEventListener("contextrestored", () => setTimeout(() => { setup(); document.body.classList.remove("lost"); }, 60)); }
    let w = innerWidth, t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== w || Math.abs(cv.clientHeight - H) > 120) { w = innerWidth; setup(); } }, 200); });
  });
})();
