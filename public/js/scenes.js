// Interactive parts of each slide. hooks[n] belongs to slide n (1-based):
//   init(el) once, enter(el, dir) / leave(el) when the slide shows or hides,
//   advance(el, dir) returns true when it used the key press for a step on this slide.
import {
  YEARS, SALES, X, C, sum, mean, fx, movingAvg, movingSum, LS, lsAt, SA, sse,
  rng, sleep, tween, frame, pathD, dots, genSeries, spark
} from './data.js';
import { createCover, createBars } from './cover3d.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const put = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; return e; };
const svgWrap = (f, inner) => f.open + inner + '</svg>';
const ticks = (a, b, s) => { const o = []; for (let v = a; v <= b + 1e-9; v += s) o.push(Math.round(v * 100) / 100); return o; };

// small building blocks used by several slides
const dataLayer = (f, o = {}) => {
  const { line = true, r = 9, lineColor = C.navy, dotColor = C.navy, draw = false } = o;
  return (line ? `<path class="ln${draw ? ' draw' : ''}"${draw ? ' pathLength="1"' : ''} d="${pathD(f, YEARS, SALES)}" stroke="${lineColor}" stroke-width="4"/>` : '') +
    `<g${draw ? ' class="fadein"' : ''}>${dots(f, YEARS, SALES, r, dotColor)}</g>`;
};
const valueLabels = (f, xs, ys, dy = -20, cls = 'al') =>
  xs.map((x, i) => ys[i] == null ? '' : `<text class="${cls}" x="${f.sx(x).toFixed(1)}" y="${(f.sy(ys[i]) + dy).toFixed(1)}" text-anchor="middle">${fx(ys[i], Number.isInteger(ys[i]) ? 0 : 2)}</text>`).join('');
const lineXY = (f, x0, y0, x1, y1, color, w = 5, dash = '') =>
  `<line x1="${f.sx(x0).toFixed(1)}" y1="${f.sy(y0).toFixed(1)}" x2="${f.sx(x1).toFixed(1)}" y2="${f.sy(y1).toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const diamond = (f, x, y, color, r = 13) => {
  const cx = f.sx(x), cy = f.sy(y);
  return `<path d="M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z" fill="${color}" stroke="#fff" stroke-width="3"/>`;
};
const salesFrame = (w, h, o = {}) => frame({
  w, h, x: [2015.5, 2024.5], y: [30, 70], xt: YEARS, yt: [30, 40, 50, 60, 70], xlab: 'Year', ylab: 'Sales (Rs. lakh)', ...o
});

export const hooks = {};

// ====================================================================== 1 cover
let cover;
hooks[1] = {
  init() { try { cover = createCover($('#hero3d')); } catch (e) { console.warn('3D cover unavailable:', e); } },
  enter() { cover && cover.start(); },
  leave() { cover && cover.stop(); },
  resize() { cover && cover.resize(); }
};
window.__still = { cover: p => cover && cover.still(p), bars: p => bars && bars.still(p) };

// ====================================================================== 3 order matters
{
  const PERM = [3, 7, 2, 8, 0, 6, 5, 1, 4];
  const shuffled = PERM.map(i => SALES[i]);
  let cur = SALES.slice(), cancel = null;
  const draw = (vals, anim) => {
    const f = salesFrame(928, 470, { y: [30, 70] });
    put('c3', svgWrap(f,
      f.grid +
      `<path d="${pathD(f, YEARS, vals)}L${f.sx(2024)} ${f.sy(30)}L${f.sx(2016)} ${f.sy(30)}Z" fill="${C.orange}" opacity=".08"/>` +
      `<path class="ln${anim ? ' draw' : ''}"${anim ? ' pathLength="1"' : ''} d="${pathD(f, YEARS, vals)}" stroke="${C.orange}" stroke-width="5"/>` +
      `<g${anim ? ' class="fadein"' : ''}>${dots(f, YEARS, vals, 10, C.orange)}</g>` +
      `<g${anim ? ' class="fadein"' : ''}>${valueLabels(f, YEARS, vals.map(v => Math.round(v)))}</g>`));
  };
  const move = (to, msg, cls) => {
    cancel && cancel();
    const from = cur.slice();
    cancel = tween(750, p => { cur = from.map((v, i) => v + (to[i] - v) * p); draw(cur, false); });
    const m = $('#m3'); m.textContent = msg; m.className = 'msg ' + cls;
  };
  hooks[3] = {
    init() {
      draw(SALES, true);
      $('#b3shuf').onclick = () => move(shuffled, 'The same nine numbers, but the rising pattern has gone. The order carries the information.', 'bad');
      $('#b3rest').onclick = () => move(SALES, 'Original order: sales rise from 41 to 63 over the nine years.', 'ok');
    },
    enter() { cancel && cancel(); cur = SALES.slice(); draw(SALES, true); const m = $('#m3'); m.textContent = ''; m.className = 'msg'; }
  };
}

// ====================================================================== 4 and 6 sparklines
const SPARK_KINDS = {
  stock: () => genSeries('stock'), power: () => genSeries('power'), science: () => genSeries('science'),
  weather: () => genSeries('weather'), ecg: () => genSeries('ecg', 80), sales: () => genSeries('sales')
};
hooks[4] = {
  init() {
    $$('[data-spark]').forEach(el => {
      el.innerHTML = spark(SPARK_KINDS[el.dataset.spark](), { w: 480, h: 150, color: el.dataset.color, sw: 5 });
    });
  }
};

function charSpark(kind, color) {
  const w = 420, h = 130, R = rng(5 + kind.length);
  const open = `<svg class="plot" viewBox="0 0 ${w} ${h}">`;
  const P = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  if (kind === 'order') {
    let s = '';
    for (let i = 0; i < 8; i++) {
      const x = 30 + i * 52, y = 65 + Math.sin(i * .9) * 22;
      if (i) { const px = 30 + (i - 1) * 52, py = 65 + Math.sin((i - 1) * .9) * 22; s += `<path class="ln draw" pathLength="1" d="M${px + 14} ${py}L${x - 14} ${y}" stroke="${C.grey}" stroke-width="3"/>`; }
      s += `<circle cx="${x}" cy="${y}" r="15" fill="${color}"/><text x="${x}" y="${y + 6}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:18px">${i + 1}</text>`;
    }
    return open + s + '</svg>';
  }
  if (kind === 'auto') {
    let s = `<line x1="40" y1="115" x2="400" y2="115" stroke="${C.ink}" stroke-width="2.5"/><line x1="40" y1="12" x2="40" y2="115" stroke="${C.ink}" stroke-width="2.5"/>`;
    s += `<path class="ln draw" pathLength="1" d="M50 108L392 20" stroke="${C.orange}" stroke-width="3"/>`;
    for (let i = 0; i < 34; i++) { const t = R(), x = 55 + t * 330, y = 108 - t * 84 + (R() - .5) * 26; s += `<circle cx="${x.toFixed(1)}" cy="${Math.max(16, Math.min(110, y)).toFixed(1)}" r="6" fill="${color}" opacity=".85"/>`; }
    return open + s + `<text x="410" y="108" text-anchor="end" style="font-size:17px">value today</text><text x="48" y="14" style="font-size:17px">value tomorrow</text></svg>`;
  }
  if (kind === 'large') {
    const pts = []; let v = 0;
    for (let i = 0; i < 260; i++) { v += (R() - .5) * 6; pts.push(v); }
    return spark(pts, { w, h, color, sw: 2 });
  }
  if (kind === 'noise') {
    const sm = [], no = [];
    for (let i = 0; i < 60; i++) { const y = 65 - 28 * Math.sin(i / 9); sm.push([10 + i * 6.8, y]); no.push([10 + i * 6.8, y + (R() - .5) * 26]); }
    return open + `<path class="ln" d="${P(sm)}" stroke="${C.grey}" stroke-width="3" stroke-dasharray="8 7"/><path class="ln draw" pathLength="1" d="${P(no)}" stroke="${color}" stroke-width="3.5"/></svg>`;
  }
  if (kind === 'missing') {
    const a = [], b = [];
    for (let i = 0; i < 24; i++) { const y = 80 - i * 1.4 + Math.sin(i / 2.2) * 14; if (i < 11) a.push([10 + i * 17, y]); else if (i > 15) b.push([10 + i * 17, y]); }
    return open + `<path class="ln draw" pathLength="1" d="${P(a)}" stroke="${color}" stroke-width="4"/><path class="ln draw" pathLength="1" d="${P(b)}" stroke="${color}" stroke-width="4"/>` +
      [12, 13, 14, 15].map(i => `<circle cx="${10 + i * 17}" cy="${65}" r="8" fill="none" stroke="${C.grey}" stroke-width="3" stroke-dasharray="4 4"/>`).join('') + '</svg>';
  }
  const pts = [];
  for (let i = 0; i < 72; i++) pts.push(20 + i * .55 + 4 * Math.sin(i / 12 * 2 * Math.PI) + 3 * Math.sin(i / 30 * 2 * Math.PI) + (R() - .5) * 3);
  return spark(pts, { w, h, color, sw: 4 });
}
const COLOR6 = { order: C.navy, auto: C.blue, large: C.teal, noise: C.orange, missing: C.red, mixed: C.orange };
hooks[6] = { init() { $$('[data-spark6]').forEach(el => { el.innerHTML = charSpark(el.dataset.spark6, COLOR6[el.dataset.spark6]); }); } };

// ====================================================================== 5 types
{
  const W = 520, H = 200;
  const lineSvg = (series, extra = '') => {
    let s = `<line x1="14" y1="${H - 16}" x2="${W - 10}" y2="${H - 16}" stroke="${C.ink}" stroke-width="2.5"/><line x1="14" y1="10" x2="14" y2="${H - 16}" stroke="${C.ink}" stroke-width="2.5"/>`;
    series.forEach(se => {
      const d = 'M' + se.pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
      s += `<path class="ln" d="${d}" stroke="${se.color}" stroke-width="${se.w || 4}"${se.dash ? ` stroke-dasharray="${se.dash}"` : ''}/>`;
      if (se.dots) s += se.pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6.5" fill="${se.color}" stroke="#fff" stroke-width="2"/>`).join('');
    });
    return `<svg class="plot" viewBox="0 0 ${W} ${H}">${s}${extra}</svg>`;
  };
  const gen = (n, fn) => Array.from({ length: n }, (_, i) => [24 + i * (W - 44) / (n - 1), fn(i)]);
  const VIZ = {
    vars: [
      () => { const R = rng(3); return lineSvg([{ color: C.blue, pts: gen(30, i => 110 + Math.sin(i / 3.5) * 36 + (R() - .5) * 12) }]); },
      () => { const R = rng(4); return lineSvg([
        { color: C.orange, pts: gen(30, i => 70 + Math.sin(i / 3.5) * 30 + (R() - .5) * 8) },
        { color: C.blue, pts: gen(30, i => 110 + Math.cos(i / 4) * 24 + (R() - .5) * 8) },
        { color: C.green, pts: gen(30, i => 150 - i * 1.5 + Math.sin(i / 2.5) * 10 + (R() - .5) * 6) }]); }
    ],
    behav: [
      () => { const R = rng(6); return lineSvg([{ color: C.grey, w: 3, dash: '9 7', pts: gen(2, () => 100) }, { color: C.blue, pts: gen(36, () => 100 + (R() - .5) * 60) }]); },
      () => { const R = rng(6); return lineSvg([{ color: C.grey, w: 3, dash: '9 7', pts: [[24, 160], [W - 20, 40]] }, { color: C.orange, pts: gen(36, i => 160 - i * 3.4 + (R() - .5) * 40) }]); }
    ],
    rec: [
      () => { const R = rng(8); const pts = gen(14, () => 100 + (R() - .5) * 50).map((p, i) => [24 + i * 36, p[1]]);
        const tk = pts.map(p => `<line x1="${p[0]}" x2="${p[0]}" y1="${H - 16}" y2="${H - 6}" stroke="${C.ink}" stroke-width="2.5"/>`).join('');
        return lineSvg([{ color: C.blue, dots: true, pts }], tk); },
      () => { const R = rng(8); const xs = [24, 52, 70, 158, 182, 200, 296, 340, 360, 382, 470, 494];
        const pts = xs.map(x => [x, 100 + (R() - .5) * 50]);
        const tk = pts.map(p => `<line x1="${p[0]}" x2="${p[0]}" y1="${H - 16}" y2="${H - 6}" stroke="${C.ink}" stroke-width="2.5"/>`).join('');
        return lineSvg([{ color: C.orange, dots: true, pts }], tk); }
    ]
  };
  const DESC = {
    vars: ['Univariate: one variable recorded over time.', 'Multivariate: several variables recorded together.'],
    behav: ['Stationary: the average stays stable.', 'Non-stationary: the average changes, for example with a trend.'],
    rec: ['Readings at equal gaps. A series can be continuous or discrete.', 'Readings with unequal gaps. Continuous or discrete still applies.']
  };
  hooks[5] = {
    init(el) {
      $$('.tcol', el).forEach(col => {
        const kind = col.dataset.kind;
        const show = v => {
          $$('.seg button', col).forEach(b => b.classList.toggle('on', b.dataset.v === String(v)));
          $('.viz', col).innerHTML = VIZ[kind][v]();
          $('.desc', col).textContent = DESC[kind][v];
        };
        $$('.seg button', col).forEach(b => b.onclick = () => show(Number(b.dataset.v)));
        show(0);
      });
    }
  };
}

// ====================================================================== 7 preparing the data
{
  const R = rng(21), N = 20, MISS = new Set([5, 6, 13]);
  const base = Array.from({ length: N }, (_, t) => 20 + t * 1.15 + 4 * Math.sin(t / 2.3) + (R() - .5) * 7);
  const jit = Array.from({ length: N }, () => (R() - .5) * 1.1);
  const st = { fill: false, smooth: false, norm: false, resamp: false };
  const render = () => {
    const xs = [], ys = [], filled = [];
    for (let t = 0; t < N; t++) {
      xs.push(st.resamp ? t : t + jit[t]);
      if (!MISS.has(t)) ys.push(base[t]);
      else if (st.fill) {
        let a = t - 1; while (MISS.has(a)) a--;
        let b = t + 1; while (MISS.has(b)) b++;
        ys.push(base[a] + (base[b] - base[a]) * (t - a) / (b - a)); filled.push(t);
      } else ys.push(null);
    }
    const known = ys.filter(v => v != null);
    const lo = Math.min(...known), hi = Math.max(...known);
    const nm = v => v == null ? null : (st.norm ? (v - lo) / (hi - lo) : v);
    const Y = ys.map(nm);
    // 3-point moving average over the points that exist
    const idx = ys.map((v, i) => v == null ? -1 : i).filter(i => i >= 0);
    const sm = ys.map(() => null);
    idx.forEach((i, k) => { const nb = idx.slice(Math.max(0, k - 1), k + 2); sm[i] = nm(mean(nb.map(j => ys[j]))); });
    const f = frame({
      w: 968, h: 540, l: 78, x: [-.8, N - .2], y: st.norm ? [-.05, 1.05] : [10, 55], xt: ticks(0, 19, 3), yt: st.norm ? [0, .25, .5, .75, 1] : [10, 20, 30, 40, 50],
      yf: v => st.norm ? v.toFixed(2) : v, xlab: 'Time', ylab: st.norm ? 'Scaled value (0 to 1)' : 'Value'
    });
    let s = f.grid;
    s += [...MISS].filter(t => !st.fill).map(t => `<line x1="${f.sx(t)}" x2="${f.sx(t)}" y1="${f.t}" y2="${f.t + f.ih}" stroke="${C.red}" stroke-width="2" stroke-dasharray="3 7" opacity=".55"/><text x="${f.sx(t)}" y="${f.t + 22}" text-anchor="middle" style="fill:${C.red};font-weight:700">gap</text>`).join('');
    s += `<path class="ln" d="${pathD(f, xs, Y)}" stroke="${st.smooth ? C.grey : C.blue}" stroke-width="${st.smooth ? 3 : 4.5}" ${st.smooth ? 'opacity=".8"' : ''}/>`;
    if (st.smooth) s += `<path class="ln" d="${pathD(f, xs, sm)}" stroke="${C.orange}" stroke-width="6"/>`;
    s += dots(f, xs, Y.map((v, i) => filled.includes(i) ? null : v), 7, st.smooth ? C.grey : C.blue);
    s += filled.map(t => `<circle cx="${f.sx(xs[t]).toFixed(1)}" cy="${f.sy(Y[t]).toFixed(1)}" r="9" fill="#fff" stroke="${C.orange}" stroke-width="4"/>`).join('');
    put('c7', svgWrap(f, s));
    const on = [st.fill && 'gaps filled', st.smooth && 'smoothed', st.norm && 'scaled to 0 to 1', st.resamp && 'equal intervals'].filter(Boolean);
    put('l7', on.length ? 'Sample series (illustrative): ' + on.join(', ') : 'Sample series (illustrative): irregular readings, missing values and noise');
    $$('#tg7 .tog').forEach(b => { const on2 = st[b.dataset.p]; b.classList.toggle('on', on2); });
  };
  hooks[7] = {
    init() {
      $$('#tg7 .tog').forEach(b => b.onclick = () => { st[b.dataset.p] = !st[b.dataset.p]; render(); b.blur(); });
      render();
    },
    enter() { Object.keys(st).forEach(k => st[k] = false); render(); }
  };
}

// ====================================================================== 8 DTW picture
hooks[8] = {
  init() {
    const w = 520, h = 90, n = 40;
    const A = [], B = [];
    for (let i = 0; i < n; i++) { A.push([10 + i * (w - 20) / (n - 1), 20 - 11 * Math.sin(i / 4)]); B.push([10 + i * (w - 20) / (n - 1), 70 - 11 * Math.sin((i - 5 - 3 * Math.sin(i / 8)) / 4)]); }
    const P = a => 'M' + a.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    let s = '';
    for (let i = 2; i < n - 2; i += 3) { const j = Math.max(0, Math.min(n - 1, Math.round(i + 5 + 3 * Math.sin(i / 8)))); s += `<line x1="${A[i][0]}" y1="${A[i][1]}" x2="${B[j][0]}" y2="${B[j][1]}" stroke="${C.grey}" stroke-width="1.5" opacity=".7"/>`; }
    put('c8', `<svg class="plot" viewBox="0 0 ${w} ${h}">${s}<path class="ln" d="${P(A)}" stroke="${C.blue}" stroke-width="3.5"/><path class="ln" d="${P(B)}" stroke="${C.orange}" stroke-width="3.5"/></svg>`);
  }
};

// ====================================================================== 9 components builder
{
  const n = 48, R = rng(77), noise = Array.from({ length: n }, () => R() - .5);
  const idx = Array.from({ length: n }, (_, i) => i);
  const Tt = idx.map(i => 40 + .55 * i);
  const comp = {
    add: { T: Tt, C: idx.map(i => 5 * Math.sin(2 * Math.PI * i / 26)), S: idx.map(i => 4.5 * Math.sin(2 * Math.PI * i / 12 - 1)), I: noise.map(v => v * 4) },
    mul: { T: Tt, C: idx.map(i => 1 + .09 * Math.sin(2 * Math.PI * i / 26)), S: idx.map(i => 1 + .12 * Math.sin(2 * Math.PI * i / 12 - 1)), I: noise.map(v => 1 + v * .06) }
  };
  const st = { T: true, C: true, S: true, I: true }; let mode = 'add', shown = null, cancel = null;
  const target = () => idx.map(i => {
    const m = comp[mode];
    if (mode === 'add') return (st.T ? m.T[i] : 52) + (st.C ? m.C[i] : 0) + (st.S ? m.S[i] : 0) + (st.I ? m.I[i] : 0);
    return (st.T ? m.T[i] : 52) * (st.C ? m.C[i] : 1) * (st.S ? m.S[i] : 1) * (st.I ? m.I[i] : 1);
  });
  const drawMain = Y => {
    const f = frame({ w: 1030, h: 480, l: 66, x: [0, 47], y: [20, 90], xt: [0, 12, 24, 36], yt: [20, 40, 60, 80], xf: v => 'Month ' + v, xlab: 'Time', ylab: 'Value' });
    let s = f.grid;
    if (st.T && (st.C || st.S || st.I)) s += `<path class="ln" d="${pathD(f, idx, comp[mode].T)}" stroke="${C.orange}" stroke-width="4" stroke-dasharray="10 8" opacity=".75"/>`;
    s += `<path class="ln" d="${pathD(f, idx, Y)}" stroke="${C.navy}" stroke-width="5"/>`;
    put('c9', svgWrap(f, s));
  };
  const panels = () => {
    const col = { T: C.orange, C: C.blue, S: C.green, I: C.grey };
    $$('#p9 .pan').forEach(p => {
      const c = p.dataset.c, v = comp[mode][c];
      p.querySelector('.pv').innerHTML = spark(v, { w: 220, h: 96, color: col[c], sw: 4, pad: 8 }).replace('class="ln draw"', 'class="ln"');
      p.style.opacity = st[c] ? 1 : .35;
    });
  };
  const formula = () => {
    const L = k => st[k] ? k : `<span style="opacity:.3;text-decoration:line-through">${k}</span>`;
    const op = mode === 'add' ? ' + ' : ' &times; ';
    put('f9', `Y = ${['T', 'C', 'S', 'I'].map(L).join(op)}`);
  };
  const update = () => {
    cancel && cancel();
    const from = shown || target(), to = target();
    cancel = tween(450, p => { shown = from.map((v, i) => v + (to[i] - v) * p); drawMain(shown); });
    panels(); formula();
    $$('#tg9 .tog').forEach(b => { const o = st[b.dataset.c]; b.classList.toggle('on', o); b.classList.toggle('off', !o); });
    $$('#mode9 button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  };
  hooks[9] = {
    init() {
      $$('#tg9 .tog').forEach(b => b.onclick = () => { st[b.dataset.c] = !st[b.dataset.c]; update(); b.blur(); });
      $$('#mode9 button').forEach(b => b.onclick = () => { mode = b.dataset.m; update(); b.blur(); });
      shown = target(); drawMain(shown); panels(); formula();
    }
  };
}

// ====================================================================== 10 models
{
  const n = 36, idx = Array.from({ length: n }, (_, i) => i), S0 = idx.map(i => Math.sin(2 * Math.PI * i / 12 - 1));
  const make = (id, fn, slope) => {
    const f = frame({ w: 760, h: 330, l: 58, t: 14, b: 44, x: [0, 35], y: [0, 130], xt: [0, 12, 24], yt: [0, 40, 80, 120], xf: v => 'Month ' + v });
    const Y = idx.map(i => fn(30 + slope * i, S0[i]));
    const T = idx.map(i => 30 + slope * i);
    put(id, svgWrap(f, f.grid + `<path class="ln" d="${pathD(f, idx, T)}" stroke="${C.orange}" stroke-width="4" stroke-dasharray="10 8" opacity=".8"/><path class="ln" d="${pathD(f, idx, Y)}" stroke="${C.navy}" stroke-width="5"/>`));
  };
  const render = () => {
    const sl = Number($('#r10').value);
    $('#o10').textContent = sl.toFixed(2);
    make('c10a', (t, s) => t + 8 * s, sl);
    make('c10b', (t, s) => t * (1 + 0.267 * s), sl);
  };
  hooks[10] = { init() { $('#r10').oninput = render; render(); } };
}

// ====================================================================== 11 what is trend analysis
{
  let mode = 'understand';
  const MSG = {
    understand: ['Sales and the trend line', 'The orange line shows the long-term direction. The small dips of 2018 and 2021 are short-term variation around it.'],
    forecast: ['Sales, trend line and forecast', 'Extending the same line forward gives 65 lakh for 2025 and 68 lakh for 2026.'],
    detrend: ['Data minus trend (what is left)', 'Residual = data minus trend. What remains is the cyclic, seasonal and irregular part of the series.']
  };
  const render = () => {
    const res = YEARS.map((y, i) => SALES[i] - lsAt(y));
    let f, s;
    if (mode === 'detrend') {
      f = frame({ w: 968, h: 470, l: 70, x: [2015.5, 2026.5], y: [-8, 8], xt: ticks(2016, 2026, 1), yt: [-8, -4, 0, 4, 8], xlab: 'Year', ylab: 'Data minus trend' });
      s = f.grid + lineXY(f, 2015.5, 0, 2026.5, 0, C.ink, 3);
      s += YEARS.map((y, i) => `<line x1="${f.sx(y)}" x2="${f.sx(y)}" y1="${f.sy(0)}" y2="${f.sy(res[i])}" stroke="${res[i] >= 0 ? C.green : C.red}" stroke-width="12" stroke-linecap="round" opacity=".85"/>`).join('');
      s += valueLabels(f, YEARS, res, -16);
    } else {
      f = frame({ w: 968, h: 470, l: 70, x: [2015.5, 2026.5], y: [30, 75], xt: ticks(2016, 2026, 1), yt: [30, 40, 50, 60, 70], xlab: 'Year', ylab: 'Sales (Rs. lakh)' });
      s = f.grid + dataLayer(f) + lineXY(f, 2015.5, lsAt(2015.5), 2024.4, lsAt(2024.4), C.orange, 6);
      if (mode === 'forecast') {
        s += lineXY(f, 2024.4, lsAt(2024.4), 2026.3, lsAt(2026.3), C.orange, 6, '4 12');
        s += [2025, 2026].map(y => `<circle cx="${f.sx(y)}" cy="${f.sy(lsAt(y))}" r="11" fill="#fff" stroke="${C.gold}" stroke-width="6"/><text class="al" x="${f.sx(y)}" y="${f.sy(lsAt(y)) - 22}" text-anchor="middle">${lsAt(y)}</text>`).join('');
      }
    }
    put('c11', svgWrap(f, s));
    put('l11', MSG[mode][0]); put('m11', MSG[mode][1]);
    $$('[data-mode]').forEach(b => { b.style.borderColor = b.dataset.mode === mode ? C.ink : ''; });
  };
  hooks[11] = {
    init() { $$('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; render(); b.blur(); }); render(); },
    enter() { mode = 'understand'; render(); }
  };
}

// ====================================================================== 12 four methods + 3D bars
let bars;
hooks[12] = {
  init() {
    $('#t12').innerHTML = `<tr><th>Year</th>${YEARS.map(y => `<th>${y}</th>`).join('')}</tr><tr><td>Sales</td>${SALES.map(v => `<td>${v}</td>`).join('')}</tr>`;
    try { bars = createBars($('#bars3d')); } catch (e) { console.warn('3D bars unavailable:', e); }
  },
  enter() { bars && bars.start(); },
  leave() { bars && bars.stop(); },
  resize() { bars && bars.resize(); }
};

// ====================================================================== 13 freehand
{
  const f = frame({ w: 978, h: 610, l: 70, x: [2015.5, 2025.7], y: [30, 75], xt: ticks(2016, 2025, 1), yt: [30, 40, 50, 60, 70], xlab: 'Year', ylab: 'Sales (Rs. lakh)' });
  let stroke = [], drawing = false, userF = null;
  const INTRO = 'Draw a smooth line through the points with your mouse or finger, from left to right, and carry it on to 2025.';
  const base = () => svgWrap(f,
    `<defs><clipPath id="clip13"><rect x="${f.l}" y="${f.t}" width="${f.iw}" height="${f.ih}"/></clipPath></defs>` + f.grid +
    `<line x1="${f.sx(2025)}" x2="${f.sx(2025)}" y1="${f.t}" y2="${f.t + f.ih}" stroke="${C.gold}" stroke-width="3" stroke-dasharray="3 9"/><text class="al" x="${f.sx(2025)}" y="${f.t + 24}" text-anchor="middle" style="fill:${C.gold}">2025?</text>` +
    `<rect id="hit13" x="${f.l}" y="${f.t}" width="${f.iw}" height="${f.ih}" fill="transparent"/>` +
    `<path id="ls13" class="ln" d="" stroke="${C.orange}" stroke-width="6" clip-path="url(#clip13)" pointer-events="none"/>` +
    `<path id="ex13" class="ln" d="" stroke="${C.gold}" stroke-width="6" stroke-dasharray="14 10" clip-path="url(#clip13)" pointer-events="none"/>` +
    `<path id="us13" class="ln" d="" stroke="${C.gold}" stroke-width="7" clip-path="url(#clip13)" pointer-events="none"/>` +
    `<g pointer-events="none">${dataLayer(f, { line: false, r: 10 })}</g><g id="mk13" pointer-events="none"></g>`);
  const setD = (id, d) => { const e = document.getElementById(id); if (e) e.setAttribute('d', d); };
  const pt = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const smoothPts = pts => pts.map((p, i) => { const nb = pts.slice(Math.max(0, i - 4), i + 5); return [mean(nb.map(q => q[0])), mean(nb.map(q => q[1]))]; });
  const toD = pts => pts.length ? 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') : '';
  const msg = (t, cls = '') => { const m = $('#m13'); m.className = 'msg ' + cls; m.textContent = t; };
  const mark = (x, y) => { const e = document.getElementById('mk13'); e.innerHTML = x == null ? '' : diamond(f, x, y, C.gold, 15) + `<text class="al" x="${f.sx(x) - 22}" y="${f.sy(y) - 20}" text-anchor="end">${fx(y, 1)}</text>`; };
  const readAt2025 = () => {
    const pts = stroke.map(p => [f.ix(p[0]), f.iy(p[1])]).sort((a, b) => a[0] - b[0]);
    if (pts.length < 8) return null;
    const maxX = pts[pts.length - 1][0];
    if (maxX < 2024.4) return { short: true };
    if (maxX >= 2024.9) {
      let best = pts[0]; pts.forEach(p => { if (Math.abs(p[0] - 2025) < Math.abs(best[0] - 2025)) best = p; });
      return { y: best[1] };
    }
    const tail = pts.filter(p => p[0] >= 2022.5);
    const mx = mean(tail.map(p => p[0])), my = mean(tail.map(p => p[1]));
    let n = 0, d = 0; tail.forEach(p => { n += (p[0] - mx) * (p[1] - my); d += (p[0] - mx) ** 2; });
    return { y: my + (n / (d || 1)) * (2025 - mx) };
  };
  const clear = () => { stroke = []; userF = null; setD('us13', ''); setD('ex13', ''); setD('ls13', ''); mark(); msg(INTRO); };
  hooks[13] = {
    init() {
      put('c13', base());
      const svg = $('#c13 svg'); svg.id = 'drawBoard'; svg.setAttribute('data-noswipe', '');
      svg.addEventListener('pointerdown', e => {
        if (e.target.id !== 'hit13') return;
        svg.setPointerCapture(e.pointerId); drawing = true; stroke = []; userF = null;
        setD('ex13', ''); setD('ls13', ''); mark();
        const p = pt(svg, e); stroke.push([p.x, p.y]); setD('us13', toD(stroke));
      });
      svg.addEventListener('pointermove', e => {
        if (!drawing) return;
        const p = pt(svg, e);
        stroke.push([Math.max(f.l, Math.min(f.l + f.iw, p.x)), Math.max(f.t, Math.min(f.t + f.ih, p.y))]);
        setD('us13', toD(stroke));
      });
      const end = () => {
        if (!drawing) return; drawing = false;
        stroke = smoothPts(stroke); setD('us13', toD(stroke));
        const r = readAt2025();
        if (!r) { msg(INTRO); return; }
        if (r.short) { msg('Carry your line on to 2025 to read a forecast from it.'); return; }
        userF = r.y; mark(2025, userF);
        msg(`Your line reads about ${fx(userF, 1)} lakh for 2025. Press "Show least squares" to compare.`, 'ok');
      };
      svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
      $('#b13clear').onclick = () => { clear(); $('#b13clear').blur(); };
      $('#b13ex').onclick = () => {
        stroke = []; userF = null; setD('us13', ''); setD('ls13', ''); mark();
        setD('ex13', `M${f.sx(2015.7)} ${f.sy(38)}L${f.sx(2025)} ${f.sy(64)}`);
        mark(2025, 64);
        msg('An example line drawn by eye. It reads about 64.0 lakh for 2025. Another person could easily draw a different line.');
        $('#b13ex').blur();
      };
      $('#b13rev').onclick = () => {
        setD('ls13', `M${f.sx(2015.5)} ${f.sy(lsAt(2015.5))}L${f.sx(2025.7)} ${f.sy(lsAt(2025.7))}`);
        const ex = document.getElementById('ex13').getAttribute('d');
        if (userF != null) msg(`Your line: ${fx(userF, 1)} lakh. Least squares: 65.00 lakh. The gap is ${fx(Math.abs(userF - 65), 1)} lakh, which is why freehand is called subjective.`, 'ok');
        else if (ex) msg('Example by eye: about 64.0 lakh. Least squares: 65.00 lakh. Two people can read two different values from the same points.', 'ok');
        else msg('Least squares gives 65.00 lakh for 2025. Draw your own line first to compare it with this one.', 'ok');
        $('#b13rev').blur();
      };
      clear();
    },
    enter() { clear(); }
  };
}

// ====================================================================== 14 semi-average stepper
{
  let step = 0; const MAX = 4;
  const render = () => {
    const f = frame({ w: 978, h: 540, l: 70, x: [2015.5, 2025.5], y: [30, 75], xt: ticks(2016, 2025, 1), yt: [30, 40, 50, 60, 70], xlab: 'Year', ylab: 'Sales (Rs. lakh)' });
    let s = f.grid;
    const band = (x0, x1, c, label) => `<rect x="${f.sx(x0)}" y="${f.t}" width="${f.sx(x1) - f.sx(x0)}" height="${f.ih}" fill="${c}" opacity=".16" rx="14"/><text class="al" x="${(f.sx(x0) + f.sx(x1)) / 2}" y="${f.t + 30}" text-anchor="middle" style="fill:${c};font-weight:700;font-size:23px">${label}</text>`;
    if (step >= 1) s += band(2015.6, 2019.4, C.orange, 'Group 1') + band(2019.6, 2020.4, C.grey, 'left out') + band(2020.6, 2024.4, C.blue, 'Group 2');
    s += dataLayer(f, { lineColor: '#C9CED8', r: 10 });
    if (step >= 2) {
      s += lineXY(f, 2015.5, SA.m1, 2017.5, SA.m1, C.orange, 2.5, '6 8') + lineXY(f, 2015.5, SA.m2, 2022.5, SA.m2, C.blue, 2.5, '6 8');
      s += diamond(f, SA.c1, SA.m1, C.orange, 17) + diamond(f, SA.c2, SA.m2, C.blue, 17);
      s += `<text class="al" x="${f.sx(SA.c1)}" y="${f.sy(SA.m1) + 44}" text-anchor="middle" style="fill:${C.orange};font-weight:700">42.00</text><text class="al" x="${f.sx(SA.c2)}" y="${f.sy(SA.m2) + 44}" text-anchor="middle" style="fill:${C.blue};font-weight:700">57.25</text>`;
    }
    if (step >= 3) s += lineXY(f, 2015.6, SA.at(2015.6), 2024.4, SA.at(2024.4), C.navy, 6);
    if (step >= 4) {
      s += lineXY(f, 2024.4, SA.at(2024.4), 2025.4, SA.at(2025.4), C.navy, 6, '4 12');
      s += `<circle cx="${f.sx(2025)}" cy="${f.sy(SA.at(2025))}" r="12" fill="#fff" stroke="${C.gold}" stroke-width="6"/><text class="al" x="${f.sx(2025)}" y="${f.sy(SA.at(2025)) - 24}" text-anchor="middle" style="fill:${C.ink};font-weight:700">64.88</text>`;
    }
    put('c14', svgWrap(f, s));
    $$('#s14 .calc').forEach(c => c.classList.toggle('show', step >= Number(c.dataset.s)));
    $('#st14').textContent = step ? `Step ${step} of ${MAX}` : 'Press Next step or Space';
    $('#b14prev').disabled = step === 0; $('#b14next').disabled = step === MAX;
  };
  hooks[14] = {
    init() { $('#b14next').onclick = () => { if (step < MAX) { step++; render(); } $('#b14next').blur(); }; $('#b14prev').onclick = () => { if (step > 0) { step--; render(); } $('#b14prev').blur(); }; render(); },
    enter(el, dir) { step = dir < 0 ? MAX : 0; render(); },
    advance(el, dir) { if (dir > 0 && step < MAX) { step++; render(); return true; } if (dir < 0 && step > 0) { step--; render(); return true; } return false; }
  };
}

// ====================================================================== 15 sliding window
{
  let token = 0;
  const boxW = 170, gap = 16;
  const reset = () => {
    $$('#r15 div').forEach(d => { d.textContent = ''; d.classList.remove('on'); });
    const win = $('#win15'); win.style.opacity = 0; $('#ev15').innerHTML = '&nbsp;';
  };
  const play = async () => {
    const my = ++token; reset();
    const win = $('#win15');
    win.style.transition = 'none'; win.style.left = '-6px'; win.style.width = (3 * boxW + 2 * gap + 12) + 'px';
    await sleep(60); if (my !== token) return;
    win.style.transition = ''; win.style.opacity = 1;
    for (let p = 0; p <= 6; p++) {
      win.style.left = (p * (boxW + gap) - 6) + 'px';
      await sleep(650); if (my !== token) return;
      const w3 = SALES.slice(p, p + 3), v = mean(w3);
      $('#ev15').textContent = `(${w3.join(' + ')}) / 3 = ${fx(v)} at ${YEARS[p + 1]}`;
      const slot = $$('#r15 div')[p + 1]; slot.textContent = fx(v); slot.classList.add('on');
      await sleep(850); if (my !== token) return;
    }
  };
  hooks[15] = {
    init() {
      put('w15', YEARS.map((y, i) => `<div class="wb"><small>${y}</small><b>${SALES[i]}</b></div>`).join('') + '<div class="wwin" id="win15" style="opacity:0"></div>');
      put('r15', YEARS.map((y, i) => `<div style="${i === 0 || i === 8 ? 'visibility:hidden' : ''}"></div>`).join(''));
      $('#b15play').onclick = () => { play(); $('#b15play').blur(); };
    },
    enter() { setTimeout(play, 700); },
    leave() { token++; }
  };
}

// ====================================================================== 16 moving average table + k slider
{
  let k = 3;
  const render = () => {
    const tot = movingSum(SALES, k), avg = movingAvg(SALES, k);
    $('#t16').innerHTML = `<tr><th>Year</th><th>Sales</th><th>${k}-year total</th><th>${k}-year average</th></tr>` +
      YEARS.map((y, i) => `<tr><td>${y}</td><td>${SALES[i]}</td><td>${tot[i] == null ? '-' : tot[i]}</td><td class="hl">${avg[i] == null ? '-' : fx(avg[i])}</td></tr>`).join('');
    $('#k16a').textContent = k; $('#k16b').textContent = k; $('#o16').textContent = k;
    const f = salesFrame(844, 430, { l: 66, y: [30, 70] });
    put('c16', svgWrap(f, f.grid + dataLayer(f, { lineColor: '#C2C9D6', r: 8 }) +
      `<path class="ln" d="${pathD(f, YEARS, avg)}" stroke="${C.orange}" stroke-width="7"/>` + dots(f, YEARS, avg, 9, C.orange)));
  };
  hooks[16] = { init() { $('#r16').oninput = e => { k = Number(e.target.value); render(); }; render(); }, enter() { k = 3; $('#r16').value = 3; render(); } };
}

// ====================================================================== 17 SSE explorer
{
  const render = () => {
    const a = Number($('#ra17').value), b = Number($('#rb17').value);
    $('#oa17').textContent = fx(a, 1); $('#ob17').textContent = fx(b, 1);
    const f = frame({ w: 978, h: 530, l: 70, x: [2015.5, 2024.5], y: [30, 75], xt: YEARS, yt: [30, 40, 50, 60, 70], xlab: 'Year', ylab: 'Sales (Rs. lakh)' });
    let s = f.grid;
    YEARS.forEach((y, i) => {
      const yh = a + b * X[i], py = f.sy(SALES[i]), ph = f.sy(yh), side = Math.abs(py - ph), px = f.sx(y);
      const left = px + side > f.w - f.r - 4;
      s += `<rect x="${(left ? px - side : px).toFixed(1)}" y="${Math.min(py, ph).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" fill="${C.red}" opacity=".16" stroke="${C.red}" stroke-width="2"/>`;
      s += `<line x1="${px}" x2="${px}" y1="${py}" y2="${ph}" stroke="${C.red}" stroke-width="5"/>`;
    });
    s += lineXY(f, 2015.5, a + b * -4.5, 2024.5, a + b * 4.5, C.orange, 7) + dots(f, YEARS, SALES, 10, C.navy);
    put('c17', svgWrap(f, s));
    const v = sse(a, b);
    $('#kv17').textContent = fx(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1);
    const best = v <= 56.0001;
    $('#k17').className = 'kpi' + (best ? ' good' : '');
    $('#k17 .l').textContent = best ? 'Smallest possible sum of squared errors' : 'Sum of squared errors';
  };
  let cancel = null;
  hooks[17] = {
    init() {
      $('#ra17').oninput = render; $('#rb17').oninput = render;
      $('#b17best').onclick = () => {
        cancel && cancel();
        const a0 = Number($('#ra17').value), b0 = Number($('#rb17').value);
        cancel = tween(900, p => { $('#ra17').value = a0 + (50 - a0) * p; $('#rb17').value = b0 + (3 - b0) * p; render(); }, () => { $('#ra17').value = 50; $('#rb17').value = 3; render(); });
        $('#b17best').blur();
      };
      render();
    },
    enter() { cancel && cancel(); $('#ra17').value = 40; $('#rb17').value = 1; render(); }
  };
}

// ====================================================================== 18 least squares worked example
{
  let step = 0; const MAX = 7;
  const x2 = X.map(x => x * x), xy = X.map((x, i) => x * SALES[i]);
  const render = () => {
    const rowShow = i => step >= Math.floor(i / 3) + 1;
    $('#t18').innerHTML = '<tr><th>Year</th><th>x</th><th>Y</th><th>x&sup2;</th><th>xY</th></tr>' +
      YEARS.map((y, i) => `<tr class="${rowShow(i) ? '' : 'hide'}"><td>${y}</td><td>${X[i]}</td><td>${SALES[i]}</td><td>${x2[i]}</td><td>${xy[i]}</td></tr>`).join('') +
      `<tr class="tot ${step >= 4 ? '' : 'hide'}"><td>Total</td><td>${sum(X)}</td><td>${sum(SALES)}</td><td>${sum(x2)}</td><td>${sum(xy)}</td></tr>`;
    put('h18', 'x = year - 2020, so the middle year 2020 is the origin and the x values add up to 0.');
    const f = frame({ w: 840, h: 336, l: 62, t: 12, b: 62, x: [2015.5, 2026.5], y: [30, 75], xt: ticks(2016, 2026, 2), yt: [30, 40, 50, 60, 70], xlab: 'Year' });
    let s = f.grid + dataLayer(f, { lineColor: '#C9CED8', r: 8 });
    if (step >= 6) s += lineXY(f, 2015.5, lsAt(2015.5), 2024.4, lsAt(2024.4), C.orange, 6);
    if (step >= 7) {
      s += lineXY(f, 2024.4, lsAt(2024.4), 2026.3, lsAt(2026.3), C.orange, 6, '4 12');
      s += [2025, 2026].map(y => `<circle cx="${f.sx(y)}" cy="${f.sy(lsAt(y))}" r="10" fill="#fff" stroke="${C.gold}" stroke-width="5"/><text class="al" x="${f.sx(y)}" y="${f.sy(lsAt(y)) - 20}" text-anchor="middle">${lsAt(y)}</text>`).join('');
    }
    put('c18', svgWrap(f, s));
    $$('#s18 .calc').forEach(c => c.classList.toggle('show', step >= Number(c.dataset.s)));
    $('#st18').textContent = step ? `Step ${step} of ${MAX}` : 'Press Next step or Space';
    $('#b18prev').disabled = step === 0; $('#b18next').disabled = step === MAX;
  };
  hooks[18] = {
    init() { $('#b18next').onclick = () => { if (step < MAX) { step++; render(); } $('#b18next').blur(); }; $('#b18prev').onclick = () => { if (step > 0) { step--; render(); } $('#b18prev').blur(); }; render(); },
    enter(el, dir) { step = dir < 0 ? MAX : 0; render(); },
    advance(el, dir) { if (dir > 0 && step < MAX) { step++; render(); return true; } if (dir < 0 && step > 0) { step--; render(); return true; } return false; }
  };
}

// ====================================================================== 19 comparison
{
  const on = { data: true, free: false, semi: true, ma: false, ls: true };
  const DEF = [['data', 'Sales data', C.navy], ['free', 'Freehand (example)', C.gold], ['semi', 'Semi-average', C.blue], ['ma', 'Moving average (3-year)', C.teal], ['ls', 'Least squares', C.orange]];
  const render = () => {
    const f = frame({ w: 848, h: 480, l: 64, x: [2015.5, 2025.7], y: [30, 75], xt: ticks(2016, 2025, 1), yt: [30, 40, 50, 60, 70], xlab: 'Year', ylab: 'Sales (Rs. lakh)' });
    let s = f.grid;
    if (on.free) s += lineXY(f, 2015.7, 38, 2025, 64, C.gold, 5, '14 10');
    if (on.semi) { s += lineXY(f, 2015.5, SA.at(2015.5), 2025.5, SA.at(2025.5), C.blue, 6); s += diamond(f, 2025, SA.at(2025), C.blue, 13); }
    if (on.ma) s += `<path class="ln" d="${pathD(f, YEARS, movingAvg(SALES, 3))}" stroke="${C.teal}" stroke-width="6"/>`;
    if (on.ls) { s += lineXY(f, 2015.5, lsAt(2015.5), 2025.5, lsAt(2025.5), C.orange, 6); s += diamond(f, 2025, lsAt(2025), C.orange, 13); }
    if (on.data) s += dataLayer(f, { lineColor: '#C9CED8', r: 8 });
    put('c19', svgWrap(f, s));
    put('lg19', DEF.map(d => `<button class="chip${on[d[0]] ? '' : ' off'}" data-k="${d[0]}"><i style="background:${d[2]}"></i>${d[1]}</button>`).join(''));
    $$('#lg19 .chip').forEach(b => { b.onclick = () => { on[b.dataset.k] = !on[b.dataset.k]; render(); }; });
  };
  hooks[19] = { init() { render(); } };
}

// ====================================================================== wiring
export function initScenes(scenes) {
  scenes.forEach((el, i) => {
    const h = hooks[i + 1];
    if (h && h.init) { try { h.init(el); } catch (e) { console.error('init failed for slide', i + 1, e); } }
  });
}
