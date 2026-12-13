// Shared data, maths and small SVG helpers.
// The sales figures below are a SAMPLE dataset made for this seminar. They are not real data.

export const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];
export const SALES = [41, 42, 39, 46, 53, 50, 56, 60, 63];
export const X = YEARS.map(y => y - 2020);

export const C = {
  bg: '#FAF8F3', ink: '#0F1A2E', navy: '#13294B', orange: '#EA580C', blue: '#2F6DB5', teal: '#2A7F86',
  green: '#2E7D4F', red: '#B03A2E', gold: '#E09B24', grey: '#8A94A3', line: '#DDD7C8', muted: '#6B7280'
};

export const sum = a => a.reduce((s, v) => s + v, 0);
export const mean = a => sum(a) / a.length;
export const fx = (v, d = 2) => Number(v).toFixed(d);

// k-period centred moving average (k odd). Ends are null.
export function movingAvg(arr, k) {
  const h = (k - 1) / 2;
  return arr.map((_, i) => (i - h < 0 || i + h >= arr.length) ? null : mean(arr.slice(i - h, i + h + 1)));
}
export function movingSum(arr, k) {
  const h = (k - 1) / 2;
  return arr.map((_, i) => (i - h < 0 || i + h >= arr.length) ? null : sum(arr.slice(i - h, i + h + 1)));
}

export function leastSquares(xs, ys) {
  const n = xs.length, sx = sum(xs), sy = sum(ys);
  const sxy = sum(xs.map((x, i) => x * ys[i])), sxx = sum(xs.map(x => x * x));
  const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { a: (sy - b * sx) / n, b };
}
export const LS = leastSquares(X, SALES);                   // a = 50, b = 3 (x = year - 2020)
export const lsAt = year => LS.a + LS.b * (year - 2020);

// Semi-average: 9 years, so 2016-2019 and 2021-2024, middle year left out.
export const SA = (() => {
  const m1 = mean(SALES.slice(0, 4)), m2 = mean(SALES.slice(5, 9));
  const slope = (m2 - m1) / 5;
  return { m1, m2, c1: 2017.5, c2: 2022.5, slope, at: t => m1 + slope * (t - 2017.5) };
})();

export const sse = (a, b) => sum(X.map((x, i) => (SALES[i] - (a + b * x)) ** 2));

// ---------- seeded random numbers ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- timing ----------
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export function tween(ms, fn, done) {
  let raf, t0 = performance.now();
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const step = now => {
    const p = Math.min(1, (now - t0) / ms);
    fn(ease(p));
    if (p < 1) raf = requestAnimationFrame(step); else if (done) done();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

// ---------- SVG helpers ----------
// frame() lays out a plot area and returns scales plus ready-made grid, ticks and axes markup.
export function frame(o) {
  const { w, h, l = 64, r = 22, t = 18, b = 66, x, y, xt = [], yt = [], xf = v => v, yf = v => v, xlab = '', ylab = '' } = o;
  const iw = w - l - r, ih = h - t - b;
  const sx = v => l + (v - x[0]) / (x[1] - x[0]) * iw;
  const sy = v => t + ih - (v - y[0]) / (y[1] - y[0]) * ih;
  let g = '<g class="grid">';
  yt.forEach(v => { g += `<line x1="${l}" x2="${w - r}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}"/>`; });
  g += '</g>';
  yt.forEach(v => { g += `<text x="${l - 12}" y="${(sy(v) + 7).toFixed(1)}" text-anchor="end">${yf(v)}</text>`; });
  xt.forEach(v => { g += `<text x="${sx(v).toFixed(1)}" y="${t + ih + 30}" text-anchor="middle">${xf(v)}</text>`; });
  g += `<line class="ax" x1="${l}" x2="${w - r}" y1="${t + ih}" y2="${t + ih}"/><line class="ax" x1="${l}" x2="${l}" y1="${t}" y2="${t + ih}"/>`;
  if (xlab) g += `<text class="al" x="${l + iw / 2}" y="${h - 8}" text-anchor="middle">${xlab}</text>`;
  if (ylab) g += `<text class="al" transform="translate(20 ${t + ih / 2}) rotate(-90)" text-anchor="middle">${ylab}</text>`;
  return {
    w, h, l, r, t, b, iw, ih, sx, sy, grid: g,
    ix: px => x[0] + (px - l) / iw * (x[1] - x[0]),
    iy: py => y[0] + (t + ih - py) / ih * (y[1] - y[0]),
    open: `<svg class="plot" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`
  };
}
export function pathD(f, xs, ys) {
  let d = '', pen = false;
  xs.forEach((x, i) => {
    const y = ys[i];
    if (y == null || Number.isNaN(y)) { pen = false; return; }
    d += (pen ? 'L' : 'M') + f.sx(x).toFixed(1) + ' ' + f.sy(y).toFixed(1);
    pen = true;
  });
  return d;
}
export function dots(f, xs, ys, r, fill, stroke = '#fff', sw = 3) {
  return xs.map((x, i) => ys[i] == null ? '' :
    `<circle cx="${f.sx(x).toFixed(1)}" cy="${f.sy(ys[i]).toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`).join('');
}

// ---------- illustrative series (not real data) ----------
export function genSeries(kind, n = 64, seed = 7) {
  const R = rng(seed + kind.length * 31);
  const out = [];
  if (kind === 'stock') {
    let v = 100;
    for (let i = 0; i < n; i++) { v += (R() - .46) * 6; out.push(v); }
  } else if (kind === 'power') {
    for (let i = 0; i < n; i++) out.push(60 + 22 * Math.sin(i / 24 * 2 * Math.PI - 1.2) + (R() - .5) * 8);
  } else if (kind === 'science') {
    for (let i = 0; i < n; i++) out.push(10 + 60 * Math.exp(-i / 22) * Math.cos(i / 4.2) + (R() - .5) * 4);
  } else if (kind === 'weather') {
    for (let i = 0; i < n; i++) out.push(24 + 9 * Math.sin(i / n * 2 * Math.PI * 1.6) + (R() - .5) * 4 + i * .03);
  } else if (kind === 'ecg') {
    for (let i = 0; i < n; i++) {
      const p = (i % 16) / 16;
      let v = 0;
      if (p > .10 && p < .22) v = 7 * Math.sin((p - .10) / .12 * Math.PI);
      if (p > .30 && p < .34) v = -9;
      if (p >= .34 && p < .40) v = 48;
      if (p >= .40 && p < .46) v = -14;
      if (p > .58 && p < .80) v = 12 * Math.sin((p - .58) / .22 * Math.PI);
      out.push(v + (R() - .5) * 1.4);
    }
  } else if (kind === 'sales') {
    for (let i = 0; i < n; i++) out.push(30 + i * .75 + 7 * Math.sin(i / 12 * 2 * Math.PI) + (R() - .5) * 5);
  }
  return out;
}

export function spark(vals, { w = 420, h = 130, color = C.orange, sw = 4, pad = 8 } = {}) {
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const pts = vals.map((v, i) => [pad + i / (vals.length - 1) * (w - 2 * pad), h - pad - (v - lo) / (hi - lo || 1) * (h - 2 * pad)]);
  const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  return `<svg class="plot" viewBox="0 0 ${w} ${h}"><path class="ln draw" pathLength="1" d="${d}" stroke="${color}" stroke-width="${sw}"/></svg>`;
}
