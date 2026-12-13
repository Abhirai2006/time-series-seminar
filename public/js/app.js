// Presentation engine: 1920x1080 stage scaled to the window, hash navigation, keys, HUD, notes.
import { TEAM, FACULTY } from './team.js';
import { hooks, initScenes } from './scenes.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const stage = $('#stage');
const scenes = $$('.scene');
const N = scenes.length;
let cur = -1;

// ---- cover: names and USN placeholders ----
$('#team').innerHTML = TEAM.map((m, i) =>
  `<li><b>${i + 1}. ${esc(m.name)}</b><span>${m.usn ? esc(m.usn) : 'USN: ________'}</span></li>`).join('');
$('#faculty').textContent = FACULTY;

// ---- scaling ----
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  window.__scale = s;
  Object.values(hooks).forEach(h => h.resize && h.resize());
}
addEventListener('resize', fit);
fit();

// ---- navigation ----
const count = $('#count'), bar = $('#progress span'), panel = $('#notesPanel');

function notesText(i) {
  return $$('.notes p', scenes[i]).map(p => p.textContent).join('\n\n');
}

function go(i, fromHash) {
  i = Math.max(0, Math.min(N - 1, i));
  if (i === cur) return;
  const prev = cur;
  cur = i;
  if (prev >= 0 && hooks[prev + 1] && hooks[prev + 1].leave) hooks[prev + 1].leave(scenes[prev]);
  scenes.forEach((s, k) => { s.classList.toggle('active', k === i); s.classList.toggle('past', k < i); });
  if (hooks[i + 1] && hooks[i + 1].enter) hooks[i + 1].enter(scenes[i], i >= prev ? 1 : -1);
  count.textContent = `${i + 1} / ${N}`;
  bar.style.width = (i / (N - 1) * 100) + '%';
  panel.textContent = notesText(i);
  if (!fromHash) history.replaceState(null, '', '#' + (i + 1));
  document.title = `${i + 1}. ${$('h2, h1', scenes[i]).textContent.replace(/\s+/g, ' ').trim()} | Time Series Seminar`;
}
const next = () => { const h = hooks[cur + 1]; if (h && h.advance && h.advance(scenes[cur], 1)) return; go(cur + 1); };
const prev = () => { const h = hooks[cur + 1]; if (h && h.advance && h.advance(scenes[cur], -1)) return; go(cur - 1); };
window.__go = go;

$('#next').onclick = () => { next(); document.activeElement.blur(); };
$('#prev').onclick = () => { prev(); document.activeElement.blur(); };
$('#fs').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); document.activeElement.blur(); };
$('#nt').onclick = () => { panel.hidden = !panel.hidden; document.activeElement.blur(); };
$('#hp').onclick = () => { $('#help').hidden = !$('#help').hidden; document.activeElement.blur(); };
$('#help').onclick = () => { $('#help').hidden = true; };

document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { go(Number(g.dataset.go) - 1); g.blur(); }
});

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const t = e.target;
  const inRange = t && t.tagName === 'INPUT';
  const k = e.key;
  if (inRange && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return;
  if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ') { e.preventDefault(); if (t && t.blur) t.blur(); next(); }
  else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0);
  else if (k === 'End') go(N - 1);
  else if (k === 'f' || k === 'F') $('#fs').onclick();
  else if (k === 'n' || k === 'N') panel.hidden = !panel.hidden;
  else if (k === '?') $('#help').hidden = !$('#help').hidden;
  else if (k === 'Escape') { panel.hidden = true; $('#help').hidden = true; }
});

addEventListener('hashchange', () => {
  const n = parseInt(location.hash.slice(1), 10);
  if (n) go(n - 1, true);
});

// swipe on touch screens (not on interactive areas)
let sx = null;
document.addEventListener('pointerdown', e => {
  sx = (e.pointerType === 'touch' && !e.target.closest('.three, [data-noswipe], input, button, svg.plot')) ? e.clientX : null;
});
document.addEventListener('pointerup', e => {
  if (sx == null) return;
  const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 90) (dx < 0 ? next : prev)();
});

// HUD fades when the pointer is idle
const hud = $('#hud');
let idleT;
const wake = () => { hud.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => hud.classList.add('idle'), 3500); };
addEventListener('pointermove', wake);
wake();

initScenes(scenes);
const start = parseInt(location.hash.slice(1), 10);
go(start ? start - 1 : 0, true);
if (!start) history.replaceState(null, '', '#1');
