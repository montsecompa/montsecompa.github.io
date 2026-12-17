// Home-page hero: a light, animated Mediterranean scene in the site palette.
// Posidonia meadow, gorgonian and sponges on a rock, fish schools, jellyfish,
// the invasive blue crab and drifting microplastics, over faint bathymetry lines.
// Draws one still frame for reduced motion and pauses when off-screen.
(() => {
  const cv = document.getElementById("reef");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = { deep: "#46788E", sea: "#78B7C9", sand: "#F6E093", coral: "#E58B7B", green: "#97B319" };
  let W = 0, H = 0, running = true;
  const t0 = performance.now();

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // --- fixed scene pieces (positions as fractions of the busy part of the canvas) ---
  const blades = [];
  [[0.08, 14], [0.2, 9], [0.45, 16], [0.56, 10], [0.9, 16], [0.99, 8]].forEach(([cx, n]) => {
    for (let i = 0; i < n; i++) blades.push({
      x: cx + (rnd() - 0.5) * 0.08, h: 0.1 + rnd() * 0.15, w: 3 + rnd() * 2.5,
      ph: rnd() * 6, tone: [C.green, "#86A017", "#A9C63A", "#7E9A14"][Math.floor(rnd() * 4)]
    });
  });
  const fan = [];
  (function grow(x, y, ang, len, depth) {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    fan.push([x, y, x2, y2, depth]);
    if (depth > 6) return;
    const n = depth < 2 ? 3 : 2;
    for (let i = 0; i < n; i++) grow(x2, y2, ang + (i - (n - 1) / 2) * (0.42 + rnd() * 0.25), len * (0.68 + rnd() * 0.12), depth + 1);
  })(0, 0, -Math.PI / 2, 32, 0);
  const sponges = [[-48, 30, 1], [-32, 44, 0.85], [-16, 24, 0.7]];
  const fishA = Array.from({ length: 16 }, () => ({ dx: rnd() * 150 - 75, dy: rnd() * 60 - 30, ph: rnd() * 6, s: 0.85 + rnd() * 0.3 }));
  const fishB = Array.from({ length: 11 }, () => ({ dx: rnd() * 110 - 55, dy: rnd() * 40 - 20, ph: rnd() * 6, s: 0.8 + rnd() * 0.3 }));
  const jellies = [[0.42, 0.3, 1], [0.6, 0.5, 0.7], [0.92, 0.22, 0.85]].map(([x, y, s]) => ({ x, y, s, ph: rnd() * 6 }));
  const bits = Array.from({ length: 46 }, () => ({
    x: rnd(), y: rnd(), r: 1.6 + rnd() * 2.6, rot: rnd() * 6, sp: 0.006 + rnd() * 0.012,
    col: [C.coral, C.sand, C.sea, C.deep, C.green][Math.floor(rnd() * 5)], tri: rnd() < 0.4
  }));
  const floaters = Array.from({ length: 7 }, () => ({ x: rnd(), w: 6 + rnd() * 12, col: rnd() < 0.5 ? C.coral : C.sand }));

  function size() {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const floorY = x => H * 0.87 + Math.sin(x / W * 5) * H * 0.02 + Math.sin(x / W * 13 + 1) * H * 0.008;

  function fish(x, y, len, col, dir, wag) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, len / 2, len / 5.2, 0, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(-len * 0.72, -len * 0.2 + wag); ctx.lineTo(-len * 0.72, len * 0.2 + wag);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(len * 0.3, -len * 0.04, Math.max(1, len * 0.05), 0, 7); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    const t = (now - t0) / 1000;
    const narrow = W < 760;
    const L = narrow ? 0 : W * 0.46;            // where the busy part of the scene starts
    const span = W - L;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (!narrow) { ctx.beginPath(); ctx.rect(L, 0, W - L, H); ctx.clip(); }

    // faint bathymetry contours
    ctx.lineWidth = 1;
    for (let k = 0; k < 8; k++) {
      ctx.strokeStyle = `rgba(120,183,201,${(0.14 + k * 0.012).toFixed(3)})`;
      ctx.beginPath();
      const cx = L + span * 0.6, cy = H * 0.36, rx = span * (0.1 + k * 0.055), ry = H * (0.06 + k * 0.034);
      for (let a = 0; a <= 72; a++) {
        const th = a / 72 * Math.PI * 2;
        const wob = 1 + 0.08 * Math.sin(th * 3 + k * 0.7) + 0.05 * Math.sin(th * 5 - k);
        const x = cx + Math.cos(th) * rx * wob, y = cy + Math.sin(th) * ry * wob;
        a ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // sea surface with floating litter
    const sy = narrow ? 16 : H * 0.11;
    const surf = x => sy + Math.sin(x / W * 12 + t * 0.8) * 3 + Math.sin(x / W * 29 - t * 1.2) * 1.2;
    ctx.strokeStyle = C.sea; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = L; x <= W + 6; x += 6) x === L ? ctx.moveTo(x, surf(x)) : ctx.lineTo(x, surf(x));
    ctx.stroke();
    floaters.forEach(f => {
      const x = L + ((f.x + t * 0.008) % 1) * span;
      ctx.fillStyle = f.col; ctx.fillRect(x - f.w / 2, surf(x) - 3, f.w, 4);
    });

    // seafloor
    ctx.fillStyle = "#F3F7F8";
    ctx.beginPath(); ctx.moveTo(L, H);
    for (let x = L; x <= W + 8; x += 8) ctx.lineTo(x, floorY(x));
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(70,120,142,0.35)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); for (let x = L; x <= W + 8; x += 8) x === L ? ctx.moveTo(x, floorY(x)) : ctx.lineTo(x, floorY(x)); ctx.stroke();

    // rock with gorgonian and sponges
    const rx = L + span * 0.74, ry = floorY(rx);
    ctx.fillStyle = "#DCE6EA";
    ctx.beginPath(); ctx.ellipse(rx, ry, 74, 30, 0, Math.PI, 0); ctx.fill();
    ctx.save(); ctx.translate(rx + 20, ry - 26); ctx.rotate(Math.sin(t * 0.6) * 0.035);
    ctx.strokeStyle = C.coral; ctx.lineCap = "round";
    fan.forEach(([x1, y1, x2, y2, d]) => { ctx.lineWidth = Math.max(1, 4.2 - d * 0.55); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
    ctx.restore();
    sponges.forEach(([dx, h, s]) => {
      const x = rx + dx, top = ry - 22 - h;
      ctx.fillStyle = C.sand;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - 8 * s, top, 16 * s, h + 12, [8 * s, 8 * s, 2, 2]); else ctx.rect(x - 8 * s, top, 16 * s, h + 12);
      ctx.fill();
      ctx.fillStyle = "#D9BF5E"; ctx.beginPath(); ctx.ellipse(x, top + 3, 5 * s, 2.2, 0, 0, 7); ctx.fill();
    });

    // Posidonia meadow
    blades.forEach(b => {
      const x = L + b.x * span;
      const base = floorY(x) + 2, h = b.h * H, sway = Math.sin(t * 0.9 + b.ph + x * 0.01) * h * 0.16;
      ctx.fillStyle = b.tone;
      ctx.beginPath();
      ctx.moveTo(x - b.w / 2, base);
      ctx.quadraticCurveTo(x - b.w / 2 + sway * 0.4, base - h * 0.55, x + sway, base - h);
      ctx.quadraticCurveTo(x + b.w / 2 + sway * 0.4, base - h * 0.55, x + b.w / 2, base);
      ctx.closePath(); ctx.fill();
    });

    // invasive blue crab walking sideways
    const cxr = L + span * (0.3 + 0.05 * Math.sin(t * 0.35)), cyr = floorY(cxr) - 5;
    ctx.fillStyle = C.deep; ctx.strokeStyle = C.deep; ctx.lineCap = "round";
    ctx.beginPath(); ctx.ellipse(cxr, cyr, 15, 7, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cxr - 14, cyr); ctx.lineTo(cxr - 26, cyr - 5); ctx.moveTo(cxr + 14, cyr); ctx.lineTo(cxr + 26, cyr - 5); ctx.stroke();
    ctx.beginPath(); ctx.arc(cxr - 27, cyr - 6, 3, 0, 7); ctx.arc(cxr + 27, cyr - 6, 3, 0, 7); ctx.fill();
    for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 3; j++) {
      const lx = cxr + k * (5 + j * 4), step = Math.sin(t * 6 + j) * 1.5;
      ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(lx, cyr + 3); ctx.lineTo(lx + k * 4, cyr + 9 + step); ctx.stroke();
    }

    // jellyfish
    jellies.forEach(j => {
      const x = L + span * j.x, y = H * j.y + Math.sin(t * 0.5 + j.ph) * 14, s = j.s * (narrow ? 0.8 : 1);
      const pulse = 1 + 0.07 * Math.sin(t * 2.2 + j.ph);
      ctx.fillStyle = "rgba(229,139,123,0.6)";
      ctx.beginPath(); ctx.ellipse(x, y, 16 * s * pulse, 13 * s / pulse, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(229,139,123,0.55)"; ctx.lineWidth = 1.3;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath(); ctx.moveTo(x + k * 5 * s, y);
        for (let q = 1; q <= 6; q++) ctx.lineTo(x + k * 5 * s + Math.sin(t * 2 + q + k) * 2.2, y + q * 5.5 * s);
        ctx.stroke();
      }
    });

    // fish schools and a lone larger fish
    const ax = L + ((0.95 - (t * 0.018) % 1.3 + 1.3) % 1.3 - 0.15) * span, ay = H * 0.44;
    fishA.forEach(f => fish(ax + f.dx, ay + f.dy + Math.sin(t * 1.1 + f.ph) * 3, 18 * f.s, C.deep, -1, Math.sin(t * 6 + f.ph) * 2));
    const bx = L + (((t * 0.024) % 1.3) - 0.15) * span, by = H * 0.64;
    fishB.forEach(f => fish(bx + f.dx, by + f.dy + Math.sin(t * 1.3 + f.ph) * 3, 14 * f.s, C.sea, 1, Math.sin(t * 7 + f.ph) * 1.6));
    const gx = L + span * (0.6 + 0.16 * Math.sin(t * 0.12)), gy = H * 0.25 + Math.sin(t * 0.4) * 10;
    fish(gx, gy, 46, C.sea, Math.cos(t * 0.12) >= 0 ? 1 : -1, Math.sin(t * 3) * 3);

    // microplastic fragments drifting down
    bits.forEach(p => {
      const x = L + p.x * span + Math.sin(t * 0.5 + p.rot) * 10;
      const y = sy + 14 + (((p.y + t * p.sp * 0.3) % 1) * (H * 0.72));
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + t * 0.4);
      ctx.fillStyle = p.col;
      if (p.tri) { ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.lineTo(p.r, p.r); ctx.lineTo(-p.r, p.r * 0.6); ctx.closePath(); ctx.fill(); }
      else ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    });

    ctx.restore();
    // soften the scene's left edge into the white page
    if (!narrow) {
      const fade = ctx.createLinearGradient(L, 0, L + 120, 0);
      fade.addColorStop(0, "rgba(255,255,255,1)"); fade.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = fade; ctx.fillRect(L, 0, 120, H);
    }
    if (running && !still) requestAnimationFrame(frame);
  }

  size();
  addEventListener("resize", () => { size(); if (still || !running) frame(performance.now()); });
  if (still) { frame(t0 + 20000); return; }
  new IntersectionObserver(([e]) => {
    const was = running; running = e.isIntersecting;
    if (running && !was) requestAnimationFrame(frame);
  }).observe(cv);
  requestAnimationFrame(frame);
})();
