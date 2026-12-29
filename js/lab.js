/* Interactive simulations on the home page. Everything drawn here is simulated live.
   1. Tempered fractional motion, from its moving-average representation
        X(t) = sum over s of [ g(t - s) - g(0 - s) ] dZ(s),   g(u) = exp(-lambda u) u^(H - 1/alpha), u > 0
      with symmetric alpha-stable noise Z (alpha = 2 is Gaussian). The infinite past is cut at 30 time units.
   2. Gradient descent on a two-valley function with Gaussian or tempered heavy-tailed noise. */
const stable = (alpha, v, w) =>                    // Chambers-Mallows-Stuck, v in (-pi/2, pi/2), w ~ Exp(1)
  Math.sin(alpha * v) / Math.cos(v) ** (1 / alpha) * (Math.cos((1 - alpha) * v) / w) ** ((1 - alpha) / alpha);
const drawV = () => (Math.random() - 0.5) * Math.PI * 0.999999;
const drawW = () => -Math.log(1 - Math.random()) + 1e-12;

const N = 500, PAST = 1500, DT = 0.02;             // 10 time units shown, 30 units of history
function freshNoise() { return Array.from({ length: N + PAST }, () => [drawV(), drawW()]); }
function motion(noise, H, lambda, alpha) {
  const d = H - 1 / alpha, z = noise.map(([v, w]) => stable(alpha, v, w) * DT ** (1 / alpha));
  const g = Float64Array.from({ length: N + PAST }, (_, k) => { const u = (k + 0.5) * DT; return Math.exp(-lambda * u) * u ** d; });
  const at = m => { let s = 0; for (let j = 0; j < m; j++) s += g[m - 1 - j] * z[j]; return s; };
  const x0 = at(PAST);
  return Array.from({ length: N + 1 }, (_, i) => at(PAST + i) - x0);
}

const ETA = 0.02, SIGMA = 0.17, STEPS = 5000, CROWD = 60, TAIL = 1.5, TEMPER = 0.5;
const height = x => x ** 4 / 4 - x ** 2 / 2 - 0.12 * x, slope = x => x ** 3 - x - 0.12;
function jump(alpha) {
  const c = SIGMA * ETA ** (1 / alpha);
  for (;;) {
    const j = c * stable(alpha, drawV(), drawW());
    if (alpha === 2 || Math.random() < Math.exp(-TEMPER * Math.abs(j))) return j;
  }
}
const moveAll = (xs, alpha) => { for (let i = 0; i < xs.length; i++) xs[i] = Math.max(-1.75, Math.min(1.75, xs[i] - ETA * slope(xs[i]) + jump(alpha))); };
const escaped = xs => xs.filter(x => x > 0.5).length;

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id), canvas = $('sim'), ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GOLD = '#f1be48', RED = '#ff5f76', GREY = '#8fa0c4';
  let W, Ht, view = 'paths', raf = 0, noise = freshNoise(), path, plain, shown = N;
  let gauss, heavy, step = 0;

  function size() {
    const r = devicePixelRatio || 1; W = canvas.clientWidth; Ht = canvas.clientHeight;
    canvas.width = W * r; canvas.height = Ht * r; ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  function text(s, x, y, color, align = 'left') { ctx.fillStyle = color; ctx.font = '600 13px Inter, sans-serif'; ctx.textAlign = align; ctx.fillText(s, x, y); }

  function drawPaths() {
    ctx.clearRect(0, 0, W, Ht);
    let top = 1e-9; for (const v of [...path, ...plain]) top = Math.max(top, Math.abs(v));
    const X = i => 16 + i / N * (W - 32), Y = v => Ht / 2 - v / top * (Ht / 2 - 34);
    ctx.strokeStyle = '#35456f'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(16, Y(0)); ctx.lineTo(W - 16, Y(0)); ctx.stroke();
    for (const [p, c, w] of [[plain, GREY, 1.4], [path, GOLD, 2.2]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i <= shown; i++) ctx[i ? 'lineTo' : 'moveTo'](X(i), Y(p[i]));
      ctx.stroke();
    }
    text('With tempering', 18, 22, GOLD); text('Same noise, no tempering', W - 18, 22, '#b9c6de', 'right');
  }
  function paths(animate) {
    cancelAnimationFrame(raf);
    const H = +$('H').value, l = +$('L').value, a = +$('A').value;
    $('Ho').value = H.toFixed(2); $('Lo').value = l.toFixed(2); $('Ao').value = a.toFixed(2);
    path = motion(noise, H, l, a); plain = motion(noise, H, 0, a);
    shown = animate && !still ? 0 : N;
    const tick = () => { shown = Math.min(N, shown + 5); drawPaths(); if (shown < N) raf = requestAnimationFrame(tick); };
    shown < N ? tick() : drawPaths();
  }

  function drawEscape() {
    ctx.clearRect(0, 0, W, Ht);
    const X = x => W / 2 + x / 1.8 * (W / 2 - 12), Y = v => Ht - 34 - (v + 0.4) / 1 * (Ht - 80);
    ctx.beginPath(); for (let i = 0; i <= 200; i++) { const x = -1.75 + 3.5 * i / 200; ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(height(x))); }
    ctx.strokeStyle = GREY; ctx.lineWidth = 2; ctx.stroke();
    for (const [xs, c, off] of [[gauss, GOLD, -7], [heavy, RED, -17]]) {
      ctx.fillStyle = c; ctx.globalAlpha = 0.75;
      for (const x of xs) { ctx.beginPath(); ctx.arc(X(x), Y(height(x)) + off, 4, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    text('Shallow valley', X(-0.93), Ht - 12, '#b9c6de', 'center'); text('Deeper valley', X(1.05), Ht - 12, '#b9c6de', 'center');
    $('cg').textContent = escaped(gauss); $('ch').textContent = escaped(heavy); $('cs').textContent = step.toLocaleString('en-US');
  }
  function escape(run) {
    cancelAnimationFrame(raf); raf = 0;
    if (!gauss || (run && step >= STEPS)) { gauss = Array(CROWD).fill(-0.93); heavy = Array(CROWD).fill(-0.93); step = 0; }
    const advance = n => { for (; n-- && step < STEPS; step++) { moveAll(gauss, 2); moveAll(heavy, TAIL); } };
    const label = () => { $('run').textContent = raf ? 'Pause' : step >= STEPS ? 'Run again' : step ? 'Continue' : 'Run'; };
    if (run && still) advance(STEPS);
    const tick = () => { advance(10); drawEscape(); raf = step < STEPS ? requestAnimationFrame(tick) : 0; if (!raf) label(); };
    if (run && !still) raf = requestAnimationFrame(tick); else drawEscape();
    label();
  }

  const show = v => {
    view = v;
    for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-pressed', b.dataset.view === v);
    for (const e of document.querySelectorAll('[data-for]')) e.hidden = e.dataset.for !== v;
    canvas.setAttribute('aria-label', v === 'paths'
      ? 'Simulated sample path of tempered fractional motion, compared with the untempered path built from the same noise.'
      : 'Two groups of simulated particles on a curve with a shallow and a deeper valley. Counts of escaped particles are given below.');
    v === 'paths' ? paths(false) : escape(false);
  };
  for (const id of ['H', 'L', 'A']) $(id).addEventListener('input', () => paths(false));
  $('fresh').addEventListener('click', () => { noise = freshNoise(); paths(true); });
  $('run').addEventListener('click', () => escape(!raf));
  for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => show(b.dataset.view));
  new ResizeObserver(() => { size(); view === 'paths' ? (path ? drawPaths() : paths(true)) : gauss && drawEscape(); }).observe(canvas);
}
