// Home-page hero: an animated wireframe seafloor with drifting microplastic particles.
// Draws one still frame when the visitor prefers reduced motion, and pauses off-screen.
(() => {
  const cv = document.getElementById("abyss");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, dpr = 1, running = true, t0 = performance.now();

  // seeded random so the scene looks the same on every visit
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // bathymetry: a few smooth ridges and a canyon, slowly shifting
  const depth = (x, z, t) =>
    0.55 * Math.sin(x * 1.3 + z * 0.55 + t * 0.12) +
    0.35 * Math.sin(x * 2.7 - z * 1.1 + 1.7) * Math.cos(z * 0.8 + t * 0.08) +
    0.18 * Math.sin(x * 5.1 + z * 2.3 - t * 0.2) +
    -0.9 * Math.exp(-Math.pow((x - 0.6 - 0.25 * Math.sin(z * 0.6)) * 1.6, 2)) +
    0.25 * z * 0.12;

  const NX = 54, NZ = 34;
  const particles = Array.from({ length: 150 }, () => ({
    x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.7, s: 0.004 + rnd() * 0.012,
    ph: rnd() * Math.PI * 2, plastic: rnd() < 0.28
  }));
  const floaters = Array.from({ length: 9 }, () => ({ x: rnd(), w: 3 + rnd() * 9, ph: rnd() * 6 }));

  function size() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now) {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    const narrow = W < 760;

    // light from the surface
    const g = ctx.createRadialGradient(W * 0.72, -H * 0.1, 0, W * 0.72, -H * 0.1, H * 1.1);
    g.addColorStop(0, "rgba(120,215,235,0.20)"); g.addColorStop(1, "rgba(120,215,235,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // sea surface: a thin glowing swell with floating litter on it
    const sy = narrow ? 16 : H * 0.1;
    const surf = x => sy + Math.sin(x / W * 14 + t * 0.9) * 3 + Math.sin(x / W * 31 - t * 1.3) * 1.2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 6) x ? ctx.lineTo(x, surf(x)) : ctx.moveTo(x, surf(x));
    ctx.strokeStyle = "rgba(160,232,245,0.55)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "rgba(233,194,94,0.95)";
    floaters.forEach(f => {
      const x = ((f.x + t * 0.006) % 1) * W, y = surf(x) - 1.5;
      ctx.fillRect(x - f.w / 2, y - 1.5 + Math.sin(t + f.ph), f.w, 3);
    });

    // wireframe seafloor in perspective
    const horizon = H * (narrow ? 0.8 : 0.5), f = W * (narrow ? 0.9 : 0.62), cx = W * (narrow ? 0.5 : 0.62);
    const P = [];
    for (let j = 0; j < NZ; j++) {
      const z = 1.2 + j * 0.28;
      const row = [];
      for (let i = 0; i < NX; i++) {
        const x = -4.2 + i * (8.4 / (NX - 1));
        const y = -1.15 + depth(x, z, t) * 0.32;
        row.push([cx + (x / z) * f, horizon - (y / z) * f * 0.9]);
      }
      P.push(row);
    }
    ctx.lineWidth = 1;
    for (let j = NZ - 1; j >= 0; j--) {
      const a = 0.06 + 0.5 * Math.pow(1 - j / NZ, 1.6);
      ctx.strokeStyle = `rgba(95,211,230,${a.toFixed(3)})`;
      ctx.beginPath();
      P[j].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    for (let i = 0; i < NX; i += 2) {
      ctx.beginPath();
      for (let j = 0; j < NZ; j++) {
        const [x, y] = P[j][i];
        j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      const grd = ctx.createLinearGradient(0, P[0][i][1], 0, P[NZ - 1][i][1]);
      grd.addColorStop(0, "rgba(95,211,230,0.32)"); grd.addColorStop(1, "rgba(95,211,230,0.02)");
      ctx.strokeStyle = grd; ctx.stroke();
    }
    // glowing nodes at the nearest crests
    for (let i = 3; i < NX; i += 7) {
      const [x, y] = P[2 + (i % 5)][i];
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + i);
      ctx.fillStyle = `rgba(160,240,255,${(0.35 + 0.5 * pulse).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + pulse, 0, 7); ctx.fill();
    }

    // drifting particles: cyan plankton-like specks and amber microplastics
    particles.forEach(p => {
      const y = ((p.y - t * p.s * 0.25) % 1 + 1) % 1;
      const x = p.x * W + Math.sin(t * 0.4 + p.ph) * 8;
      const yy = sy + 10 + y * (H * 0.82);
      const tw = 0.45 + 0.55 * Math.sin(t * 1.7 + p.ph);
      ctx.fillStyle = p.plastic ? `rgba(233,194,94,${(0.45 + 0.5 * tw).toFixed(2)})` : `rgba(170,230,245,${(0.15 + 0.4 * tw).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x, yy, p.plastic ? p.r + 0.4 : p.r * 0.8, 0, 7); ctx.fill();
    });

    if (running && !still) requestAnimationFrame(frame);
  }

  // light-coloured depth gauge while it overlaps this dark band
  const gauge = document.querySelector(".gauge");
  const checkGauge = () => {
    if (!gauge) return;
    const r = cv.getBoundingClientRect(), g = gauge.getBoundingClientRect();
    gauge.classList.toggle("on-dark", r.bottom > g.top + g.height / 2);
  };
  addEventListener("scroll", checkGauge, { passive: true });
  checkGauge();

  size();
  addEventListener("resize", () => { size(); if (still || !running) frame(performance.now()); });
  if (still) { frame(t0 + 8000); return; }
  new IntersectionObserver(([e]) => {
    const was = running; running = e.isIntersecting;
    if (running && !was) requestAnimationFrame(frame);
  }).observe(cv);
  requestAnimationFrame(frame);
})();
