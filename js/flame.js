/* draft-01 — one living flame. Slow, irregular breathing (layered value-noise, no loop)
   plus rare gutters: the light sinks, hangs, and comes back unevenly.
   Writes --fl (0..1-ish) and --fx (sideways lean, -1..1) on each target.
   Stops entirely under prefers-reduced-motion, when hidden, or off-screen. No network, no storage. */
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, seed) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i + seed) * (1 - u) + hash(i + 1 + seed) * u; }
export function flame(targets, { seed = 1, base = 0.82, depth = 0.34, still = 0.86, onFrame } = {}) {
  targets = targets.filter(Boolean);
  if (!targets.length) return;
  const set = (fl, fx) => { for (const t of targets) { t.style.setProperty('--fl', fl.toFixed(3)); t.style.setProperty('--fx', fx.toFixed(3)); } onFrame && onFrame(fl, fx); };
  if (RM()) { set(still, 0); return; }
  let raf = 0, vis = true, gut = 0, gutT = 0, gutLen = 0, nextGut = 4000 + hash(seed) * 6000;
  const tick = (t) => {
    const s = t / 1000;
    // breathing: three slow octaves with unrelated periods -> never repeats visibly
    let n = vnoise(s * 0.35, seed) * 0.55 + vnoise(s * 0.9, seed + 17) * 0.3 + vnoise(s * 2.3, seed + 41) * 0.15;
    // gutter: a sudden sink that recovers slowly and unevenly
    if (!gut && t > nextGut) { gut = 1; gutT = t; gutLen = 700 + hash(t) * 1600; }
    let g = 0;
    if (gut) { const p = (t - gutT) / gutLen; if (p >= 1) { gut = 0; nextGut = t + 5000 + hash(t + 3) * 9000; } else g = Math.pow(1 - p, 1.8) * (0.55 + 0.25 * vnoise(s * 9, seed + 5)); }
    const fl = Math.max(0.25, base - depth / 2 + n * depth - g * 0.42);
    const fx = (vnoise(s * 0.6, seed + 77) - 0.5) * 2;
    set(fl, fx);
    raf = vis && !document.hidden && !RM() ? requestAnimationFrame(tick) : 0;
  };
  const start = () => { if (!raf && vis && !document.hidden && !RM()) raf = requestAnimationFrame(tick); };
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { vis = es.some((e) => e.isIntersecting); start(); }).observe(targets[0]);
  document.addEventListener('visibilitychange', start);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => { if (RM()) set(still, 0); else start(); });
  set(still, 0); start();
}
