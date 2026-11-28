// HomeLedger — the app shell: it holds the household state (seeded from
// data.js, kept in memory and mirrored to localStorage when the browser
// allows), routes between the three views by hash, re-renders on every edit,
// and draws the Trends chart after that view mounts.

import { SEED } from './data.js';
import { budgetView, dashboardView, trendsView } from './views.js';
import { HISTORY } from './data.js';

const STORAGE_KEY = 'homeledger-state-v1';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* private mode or a fresh browser: fall through to the seed */ }
  return structuredClone(SEED);
}

let state = loadState();
const viewEl = document.getElementById('view');
document.getElementById('monthLabel').textContent = state.monthLabel;

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* the app still works */ }
}

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  return hash === 'budget' ? 'budget' : hash === 'trends' ? 'trends' : 'dashboard';
}

function render() {
  const route = currentRoute();
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === route);
  });
  if (route === 'budget') {
    viewEl.innerHTML = budgetView(state);
    bindBudgetInputs();
  } else if (route === 'trends') {
    viewEl.innerHTML = trendsView(state);
    drawTrendChart();
  } else {
    viewEl.innerHTML = dashboardView(state);
  }
}

function bindBudgetInputs() {
  const num = (el) => Math.max(0, Number(el.value) || 0);
  viewEl.querySelectorAll('[data-budget]').forEach((el) => {
    el.addEventListener('input', () => { state.budgets[el.dataset.budget] = num(el); save(); refreshTotalsOnly(); });
  });
  viewEl.querySelectorAll('[data-actual]').forEach((el) => {
    el.addEventListener('input', () => { state.actuals[el.dataset.actual] = num(el); save(); refreshTotalsOnly(); });
  });
  viewEl.querySelectorAll('[data-income]').forEach((el) => {
    el.addEventListener('input', () => { state.incomes[Number(el.dataset.income)].amount = num(el); save(); refreshTotalsOnly(); });
  });
}

/** Re-render the budget view without stealing focus from the field being typed in. */
let refreshQueued = false;
function refreshTotalsOnly() {
  if (refreshQueued) return;
  refreshQueued = true;
  setTimeout(() => {
    refreshQueued = false;
    const active = document.activeElement;
    const key = active && active.dataset ? (active.dataset.budget ?? active.dataset.actual ?? active.dataset.income) : null;
    const kind = active && active.dataset ? ('budget' in active.dataset ? 'budget' : 'actual' in active.dataset ? 'actual' : 'income') : null;
    render();
    if (key !== null && kind) {
      const el = viewEl.querySelector(`[data-${kind}="${key}"]`);
      if (el) { el.focus(); el.select(); }
    }
  }, 450);
}

/** The Trends chart: spending bars with a savings line over them, drawn plainly. */
function drawTrendChart() {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const padL = 52, padB = 30, padT = 14, padR = 12;
  const max = 7000;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  ctx.clearRect(0, 0, W, H);
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  // Gridlines and y labels.
  for (let v = 0; v <= max; v += 1750) {
    const y = padT + plotH - (v / max) * plotH;
    ctx.strokeStyle = '#e3dac6';
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    ctx.fillStyle = '#6d7263';
    ctx.textAlign = 'right';
    ctx.fillText('$' + (v / 1000) + 'k', padL - 7, y + 4);
  }
  const step = plotW / HISTORY.length;
  HISTORY.forEach((h, i) => {
    const x = padL + i * step + step * 0.22;
    const w = step * 0.56;
    const bh = (h.spent / max) * plotH;
    ctx.fillStyle = '#c26d1b';
    ctx.fillRect(x, padT + plotH - bh, w, bh);
    ctx.fillStyle = '#22301f';
    ctx.textAlign = 'center';
    ctx.fillText(h.month, x + w / 2, H - 10);
  });
  // The savings line.
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  HISTORY.forEach((h, i) => {
    const x = padL + i * step + step * 0.5;
    const y = padT + plotH - (h.saved / max) * plotH;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.fillStyle = '#2e7d32';
  HISTORY.forEach((h, i) => {
    const x = padL + i * step + step * 0.5;
    const y = padT + plotH - (h.saved / max) * plotH;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  });
}

window.addEventListener('hashchange', render);
render();
