/* Fireworks for the winner. The times match sound/win.mp3; places, colours and shapes are new every time. */
(function () {
  // launch, flight, size, crackle
  const ROCKETS = [[0.0, 0.75, 0.85, 1], [1.15, 0.7, 0.8, 0], [2.2, 0.75, 1.0, 1], [3.3, 0.65, 0.75, 0], [3.75, 0.7, 0.85, 1], [5.2, 0.7, 0.9, 0], [5.9, 0.65, 0.8, 1], [7.1, 0.55, 0.8, 0], [7.3, 0.55, 0.8, 0], [7.5, 0.55, 0.8, 0], [7.7, 0.55, 0.85, 0], [7.75, 0.85, 1.35, 1]], LADI = [1.5, 1.538, 1.611, 1.637, 1.679, 1.77, 1.821, 1.904, 1.933, 1.957, 2.006, 2.065, 2.1, 2.134, 2.174, 2.199, 2.22, 2.261, 2.294, 2.348, 2.367, 2.377, 2.406, 2.44, 2.53, 2.539, 2.617, 2.653, 2.685, 2.762, 2.771, 2.794, 2.853, 2.88, 2.915, 3.072, 3.098, 3.13, 3.161, 3.226, 3.331, 3.352, 3.4, 3.418, 3.581, 3.603, 3.673, 3.699, 3.79, 3.853, 3.865, 3.879, 3.89, 3.975, 4.029, 4.052, 4.099, 4.207, 4.238, 4.324, 4.361, 4.412, 4.46, 4.535, 4.587, 4.6, 4.67, 4.774, 4.853, 4.859, 4.875, 4.893], ANAR = [4.5, 8.4], BOMB = 5.35, END = 11.5, LAST = 7;
  const FEST = ["#ffd36b", "#ff5a4d", "#6fd3ff", "#7dff8a", "#ff8df0", "#ffb03a", "#a68bff", "#5cf0d6"], rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  const lift = c => { const n = parseInt(c.slice(1), 16); return "rgb(" + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (255 - v) * .42)).join() + ")"; }; // family colours are dark, so brighten them for the sky
  window.MythosFire = function (cv, families, clock) {
    const x = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches, fam = families.length ? families.map(lift) : FEST;
    let W, H, last = performance.now(), t0 = last, glow = 0, glowC = "#fff", parts = [], done = new Set(), lane = [];
    const wipe = () => { x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.fillStyle = "#05060f"; x.fillRect(0, 0, W, H); };
    const size = () => { const D = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); wipe(); };
    const show = ROCKETS.map(([t, w, s, k], i) => { if (!lane.length) lane = [.14, .3, .5, .7, .86].sort(() => Math.random() - .5); return { t, w, s, k, x: i === ROCKETS.length - 1 ? .5 : lane.pop() + rnd(-.05, .05), y: rnd(.15, .32), c: i >= LAST ? fam[i % fam.length] : any(FEST), k2: any(FEST), shape: i === ROCKETS.length - 1 ? "round" : any(["round", "round", "ring", "willow"]) }; });
    const add = (px, py, vx, vy, life, c, r, g, tw) => { if (parts.length < 1600) parts.push({ x: px, y: py, vx, vy, a: 0, life, c, r, g, tw }); };
    const burst = q => {
      const R = Math.min(W, H) * .55 * q.s, n = Math.round((q.shape === "willow" ? 70 : 92) * q.s), px = q.x * W, py = q.y * H;
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + rnd(-.04, .04), inner = q.shape !== "willow" && i % 3 === 0, v = R * (q.shape === "ring" ? (inner ? rnd(.38, .46) : rnd(.95, 1.02)) : inner ? rnd(.4, .7) : rnd(.8, 1.05)) * (q.shape === "willow" ? .8 : 1);
        add(px, py, Math.cos(a) * v, Math.sin(a) * v, q.shape === "willow" ? rnd(2, 2.9) : rnd(1.3, 2.1), q.shape === "ring" && inner ? q.k2 : i % 4 === 0 ? "#fff3cf" : q.shape === "willow" ? "#ffcf6b" : q.c, rnd(1.5, 2.6), q.shape === "willow" ? 95 : 60, q.k);
      }
      if (q.s > 1.2) { glow = .3; glowC = q.c; } // only two soft glows in the whole show: fast flashing can harm some people
    };
    const once = (id, f) => { if (!done.has(id)) { done.add(id); f(); } };
    const step = (t, dt) => {
      x.globalCompositeOperation = "source-over"; x.fillStyle = `rgba(5,6,15,${Math.min(1, dt * 7.5)})`; x.fillRect(0, 0, W, H);
      if (glow > .01) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, glowC); g.addColorStop(1, "transparent"); x.globalAlpha = glow * .35; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; glow *= Math.exp(-dt * 7); }
      x.globalCompositeOperation = "lighter";
      show.forEach((q, i) => {
        const u = (t - q.t) / q.w;
        if (u > 0 && u < 1) { const e = 1 - (1 - u) ** 1.7, px = (q.x + (.5 - q.x) * .12 * (1 - e)) * W + Math.sin(u * 20) * 2, py = H - (H - q.y * H) * e; x.fillStyle = "#ffe2a0"; x.beginPath(); x.arc(px, py, 2.4, 0, 7); x.fill(); add(px, py, rnd(-14, 14), rnd(20, 70), .45, "#ffb04a", 1.3, 40, 0); }
        if (u >= 1 && t < q.t + q.w + .4) once("r" + i, () => burst(q));
      });
      LADI.forEach((at, i) => { if (t >= at && t < at + .3) once("l" + i, () => { const px = W * (.04 + .26 * i / LADI.length), py = H - rnd(8, 26); for (let j = 0; j < 7; j++) add(px, py, rnd(-120, 120), rnd(-150, 30), rnd(.12, .3), j % 2 ? "#fff" : "#ffb23e", rnd(1.5, 3.2), 200, 0); }); });
      if (t > ANAR[0] && t < ANAR[1]) { const h = Math.min(1, (t - ANAR[0]) / .8) * Math.min(1, (ANAR[1] - t) / .8); for (let j = 0; j < Math.ceil(dt * 230 * h); j++) add(W * .87, H - 6, rnd(-60, 60), -rnd(.5, 1) * H * .62 * h, rnd(.7, 1.3), Math.random() < .5 ? "#ffd36b" : "#fff0c0", rnd(1, 2.2), H * .62, 1); }
      if (t >= BOMB && t < BOMB + .4) once("b", () => { glow = .45; glowC = "#fff6dc"; for (let j = 0; j < 110; j++) { const a = rnd(3.14, 6.28), v = rnd(100, 520); add(W * .45, H - 10, Math.cos(a) * v, Math.sin(a) * v, rnd(.3, .8), j % 3 ? "#ffcf70" : "#fff", rnd(1.5, 3.5), 300, 0); } });
      parts = parts.filter(p => {
        p.a += dt; if (p.a >= p.life) return false; const d = Math.exp(-dt * (p.g > 250 ? .4 : 2.1)); p.vx *= d; p.vy = p.vy * d + p.g * dt; const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - p.a / p.life;
        x.globalAlpha = p.tw && f < .55 ? (Math.random() < .45 ? 1 : .12) * f * 1.6 : Math.min(1, f * 1.5); x.strokeStyle = p.c; x.lineWidth = p.r; x.beginPath(); x.moveTo(ox, oy); x.lineTo(p.x, p.y + .1); x.stroke(); return true;
      });
      x.globalAlpha = 1;
    };
    size(); addEventListener("resize", function f() { if (!cv.isConnected) return removeEventListener("resize", f); size(); });
    if (still) { show.slice(0, 5).forEach(burst); for (let i = 0; i < 24; i++) step(-9, .03); return; }
    (function loop(n) {
      if (!cv.isConnected) return; n = n || performance.now(); const t = clock ? clock() : (n - t0) / 1000, dt = Math.min(.05, Math.max(0, (n - last) / 1000)); last = n;
      if (t > END + 1) return wipe(); step(t, dt); requestAnimationFrame(loop);
    })();
  };
})();
