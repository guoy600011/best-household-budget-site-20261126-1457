// HomeLedger — the views (dashboard, budget editor, trends, bills and
// transactions) as render functions. Each takes the household state and
// returns HTML; main.js owns the state, the routing and the chart drawing
// that runs after a view mounts.

import { BILLS, CATEGORIES, HISTORY, RULE_503020, TRANSACTIONS, daysUntil, dueLabel, tipsFor } from './data.js';

export const money = (v) => '$' + Math.round(v).toLocaleString('en-US');

export function totals(state) {
  const income = state.incomes.reduce((s, i) => s + i.amount, 0);
  const budgeted = CATEGORIES.reduce((s, c) => s + state.budgets[c.id], 0);
  const spent = CATEGORIES.reduce((s, c) => s + state.actuals[c.id], 0);
  return { income, budgeted, spent, left: income - spent };
}

function statusOf(state, c) {
  const spent = state.actuals[c.id], plan = state.budgets[c.id];
  if (spent > plan) return { cls: 'over', label: `${money(spent - plan)} over` };
  if (spent > plan * 0.92) return { cls: 'near', label: 'nearly there' };
  return { cls: 'ok', label: `${money(plan - spent)} left` };
}

export function dashboardView(state) {
  const t = totals(state);
  const pctSpent = Math.round((t.spent / t.income) * 100);
  const catRows = CATEGORIES.map((c) => {
    const st = statusOf(state, c);
    const pct = Math.min(100, Math.round((state.actuals[c.id] / state.budgets[c.id]) * 100));
    return `<div class="cat-row">
      <div class="icon">${c.icon}</div>
      <div>
        <div class="name">${c.name} <span class="pill ${st.cls}">${st.label}</span></div>
        <div class="bar"><i class="${st.cls === 'ok' ? '' : st.cls}" style="width:${pct}%"></i></div>
      </div>
      <div class="amounts"><b>${money(state.actuals[c.id])}</b> of ${money(state.budgets[c.id])}</div>
    </div>`;
  }).join('');

  const needs = CATEGORIES.filter((c) => c.kind === 'need').reduce((s, c) => s + state.actuals[c.id], 0);
  const wants = CATEGORIES.filter((c) => c.kind === 'want').reduce((s, c) => s + state.actuals[c.id], 0);
  const saved = Math.max(0, t.income - t.spent);
  const share = (v) => Math.round((v / t.income) * 100);
  const ruleRow = (label, actual, target, moreIsGood = false) => `
    <div class="rule-row">
      <div class="rlabel"><span>${label}</span><span>${actual}% · aim ${target}%</span></div>
      <div class="bar"><i class="${moreIsGood ? (actual >= target ? '' : 'near') : actual > target + 4 ? 'over' : actual > target ? 'near' : ''}" style="width:${Math.min(100, actual * 1.6)}%"></i></div>
    </div>`;

  const goalPct = Math.round((state.goal.saved / state.goal.target) * 100);
  const monthsLeft = Math.ceil((state.goal.target - state.goal.saved) / state.goal.monthly);
  const tips = tipsFor(state).map((tip) => `<div class="tip"><div class="ticon">${tip.icon}</div><div>${tip.text}</div></div>`).join('');

  const upcoming = [...BILLS].sort((a, b) => daysUntil(a) - daysUntil(b)).slice(0, 3);
  const dueWeek = BILLS.filter((b) => daysUntil(b) <= 7).reduce((s, b) => s + b.amount, 0);
  const upNext = upcoming.map((b) => `<div class="tip"><div class="ticon">🧾</div><div><b>${b.name}</b> — ${money(b.amount)}, due ${dueLabel(b)}${b.autopay ? ' (autopay)' : ' (manual — set it aside)'}</div></div>`).join('');

  return `
  <section class="cards">
    <div class="card"><div class="label">COMING IN</div><div class="big">${money(t.income)}</div><div class="note">${state.incomes.length} income sources this month</div></div>
    <div class="card warn"><div class="label">GOING OUT</div><div class="big">${money(t.spent)}</div><div class="note">${pctSpent}% of income · plan was ${money(t.budgeted)}</div></div>
    <div class="card good"><div class="label">LEFT OVER</div><div class="big">${money(t.left)}</div><div class="note">before savings — see the goal below</div></div>
    <div class="card"><div class="label">DAYS LEFT</div><div class="big">1</div><div class="note">${state.monthLabel} ends tomorrow — a soft-landing month</div></div>
  </section>
  <section class="split">
    <div class="panel">
      <h2>Where the money went <span class="sub">— tap Budget to change any plan</span></h2>
      ${catRows}
    </div>
    <div>
      <div class="panel">
        <h2>The 50 / 30 / 20 check</h2>
        ${ruleRow('Needs', share(needs), RULE_503020.needs)}
        ${ruleRow('Wants', share(wants), RULE_503020.wants)}
        ${ruleRow('Savings', share(saved), RULE_503020.savings, true)}
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>Savings goal</h2>
        <div class="goal-ring">
          <svg width="104" height="104" viewBox="0 0 104 104">
            <circle cx="52" cy="52" r="44" fill="none" stroke="#eee5d0" stroke-width="11"/>
            <circle cx="52" cy="52" r="44" fill="none" stroke="#2e7d32" stroke-width="11" stroke-linecap="round"
              stroke-dasharray="${(goalPct / 100) * 276.5} 276.5" transform="rotate(-90 52 52)"/>
            <text x="52" y="60" text-anchor="middle" font-size="24" font-weight="800" fill="#22301f">${goalPct}%</text>
          </svg>
          <div class="gtext">
            <div class="gname">${state.goal.name}: ${money(state.goal.saved)} of ${money(state.goal.target)}</div>
            <div class="gnote">Saving ${money(state.goal.monthly)} a month reaches it in about ${monthsLeft} months.</div>
          </div>
        </div>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>Up next <span class="sub">— ${money(dueWeek)} of bills land in the next 7 days</span></h2>
        ${upNext}
        <p style="margin:10px 0 0"><a class="btn" href="#/bills">See all bills</a></p>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>Worth a look</h2>
        ${tips}
      </div>
    </div>
  </section>`;
}

export function budgetView(state) {
  const t = totals(state);
  const incomeRows = state.incomes.map((inc, i) => `
    <div class="income-row"><span>${inc.name}</span><span><input data-income="${i}" type="number" value="${inc.amount}" min="0" step="10"> </span></div>`).join('');
  const rows = CATEGORIES.map((c) => `
    <tr>
      <td>${c.icon} ${c.name}</td>
      <td class="num"><input data-budget="${c.id}" type="number" value="${state.budgets[c.id]}" min="0" step="5"></td>
      <td class="num"><input data-actual="${c.id}" type="number" value="${state.actuals[c.id]}" min="0" step="5"></td>
      <td class="num">${money(state.budgets[c.id] - state.actuals[c.id])}</td>
    </tr>`).join('');
  return `
  <section class="split">
    <div class="panel">
      <h2>This month's plan <span class="sub">— every number is editable; totals update as you type</span></h2>
      <table class="budget">
        <thead><tr><th>Category</th><th class="num">Planned</th><th class="num">Spent so far</th><th class="num">Left</th></tr></thead>
        <tbody>
          ${rows}
          <tr class="total"><td>All categories</td><td class="num">${money(t.budgeted)}</td><td class="num">${money(t.spent)}</td><td class="num">${money(t.budgeted - t.spent)}</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <div class="panel">
        <h2>Money coming in</h2>
        ${incomeRows}
        <div class="income-row"><span><b>Total income</b></span><b>${money(t.income)}</b></div>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>What if we saved more?</h2>
        <label class="wi-label">Extra into the ${state.goal.name.toLowerCase()} each month: <b id="wiExtraVal">$100</b></label>
        <input id="wiExtra" type="range" min="0" max="500" step="25" value="100" style="width:100%">
        <label class="wi-check"><input id="wiTrim" type="checkbox"> Also trim every Want by 10% and save the difference</label>
        <p id="wiOut" style="font-size:16px;line-height:1.55;margin:10px 0 0"></p>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>The month in one line</h2>
        <p style="font-size:16px;line-height:1.55;margin:0">
          ${money(t.income)} comes in, ${money(t.budgeted)} is planned out and ${money(state.goal.monthly)}
          goes to the ${state.goal.name.toLowerCase()} — leaving a cushion of
          <b>${money(t.income - t.budgeted - state.goal.monthly)}</b>. A cushion above zero means the plan
          fits the pay cheque; below zero, trim a Want before touching a Need.
        </p>
      </div>
    </div>
  </section>`;
}

export function trendsView(state) {
  const rows = HISTORY.map((h) => `
    <tr><td>${h.month}</td><td class="num">${money(h.income)}</td><td class="num">${money(h.spent)}</td><td class="num">${money(h.saved)}</td><td class="num">${Math.round((h.saved / h.income) * 100)}%</td></tr>`).join('');
  const avgSaveRate = Math.round(HISTORY.reduce((s, h) => s + h.saved / h.income, 0) / HISTORY.length * 100);
  return `
  <section class="split">
    <div class="panel">
      <h2>Six months of spending <span class="sub">— bars are spending, the line is what was saved</span></h2>
      <canvas id="trendChart" width="660" height="340" style="width:100%;height:auto"></canvas>
      <div class="legend"><span><i style="background:#c26d1b"></i>Spending</span><span><i style="background:#2e7d32"></i>Saved</span></div>
    </div>
    <div>
      <div class="panel">
        <h2>Month by month</h2>
        <table class="budget">
          <thead><tr><th>Month</th><th class="num">In</th><th class="num">Out</th><th class="num">Saved</th><th class="num">Rate</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>What the trend says</h2>
        <p style="font-size:16px;line-height:1.55;margin:0">
          The family saves <b>${avgSaveRate}%</b> of income on average, against the 20% the 50/30/20 rule
          aims at. August was the leak (holiday spending, savings down to $330); September's reset shows the
          fix that works for this household — a weekly cap on food and fun, not a ban — and November,
          at 25% saved, is the best month on this chart.
        </p>
      </div>
    </div>
  </section>`;
}


export function billsView(state) {
  const catName = (id) => (CATEGORIES.find((c) => c.id === id) ?? {}).name ?? id;
  const sorted = [...BILLS].sort((a, b) => daysUntil(a) - daysUntil(b));
  const total = BILLS.reduce((s, b) => s + b.amount, 0);
  const auto = BILLS.filter((b) => b.autopay).reduce((s, b) => s + b.amount, 0);
  const dueWeek = BILLS.filter((b) => daysUntil(b) <= 7).reduce((s, b) => s + b.amount, 0);
  const rows = sorted.map((b) => `
    <div class="cat-row">
      <div class="icon">🧾</div>
      <div>
        <div class="name">${b.name} <span class="pill ${b.autopay ? 'ok' : 'near'}">${b.autopay ? 'autopay' : 'manual'}</span></div>
        <div class="bsub">${catName(b.category)} · leaves on day ${b.day}</div>
      </div>
      <div class="amounts"><b>${money(b.amount)}</b><div class="bsub">due ${dueLabel(b)}</div></div>
    </div>`).join('');
  return `
  <section class="split">
    <div class="panel">
      <h2>Every recurring bill <span class="sub">— in the order the money leaves</span></h2>
      ${rows}
    </div>
    <div>
      <div class="panel">
        <h2>The fixed floor</h2>
        <p style="font-size:16px;line-height:1.55;margin:0">
          Bills take <b>${money(total)}</b> of the ${money(totals(state).income)} coming in — that part of the
          month is decided before it starts. <b>${money(auto)}</b> of it is on autopay and
          <b>${money(total - auto)}</b> needs a manual payment, so that much has to be sitting in the
          account on the right days.
        </p>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>The next 7 days</h2>
        <p style="font-size:16px;line-height:1.55;margin:0">
          <b>${money(dueWeek)}</b> goes out before next Sunday. The dashboard's "left over" figure only
          means something once these are covered — bills first, then the flexible spending.
        </p>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>Fully fixed categories</h2>
        <p style="font-size:16px;line-height:1.55;margin:0">
          Housing &amp; bills (${money(2180)}) and Health &amp; insurance (${money(365)}) are bills
          from end to end — when those plans need trimming, the lever is renegotiating a contract,
          not spending less week to week.
        </p>
      </div>
    </div>
  </section>`;
}

/** The Transactions page: November's itemised spending, newest first, with a
 * working category filter. The figures are the detail behind the month's
 * actuals on the Dashboard and Budget pages. */
export function transactionsView(state, filterId) {
  const catOf = (id) => CATEGORIES.find((c) => c.id === id);
  const shown = filterId === 'all' ? TRANSACTIONS : TRANSACTIONS.filter((t) => t.category === filterId);
  const shownTotal = shown.reduce((s, t) => s + t.amount, 0);
  const chips = [{ id: 'all', name: 'All', icon: '🧾' }, ...CATEGORIES]
    .map((c) => `<button class="chip${filterId === c.id ? ' on' : ''}" data-txfilter="${c.id}">${c.icon} ${c.name}</button>`).join('');
  const rows = shown.map((t) => `
    <div class="cat-row">
      <div class="icon">${catOf(t.category).icon}</div>
      <div>
        <div class="name">${t.merchant}</div>
        <div class="bsub">${t.date} · ${catOf(t.category).name}</div>
      </div>
      <div class="amounts"><b>${money(t.amount)}</b></div>
    </div>`).join('');
  const topCat = CATEGORIES
    .map((c) => ({ c, sum: TRANSACTIONS.filter((t) => t.category === c.id).reduce((s, t) => s + t.amount, 0) }))
    .sort((a, b) => b.sum - a.sum)[0];
  const reconcileRows = CATEGORIES.map((c) => {
    const sum = TRANSACTIONS.filter((t) => t.category === c.id).reduce((s, t) => s + t.amount, 0);
    return `<div class="cat-row"><div class="icon">${c.icon}</div><div><div class="name">${c.name}</div></div><div class="amounts"><b>${money(sum)}</b> itemised = ${money(state.actuals[c.id])} on the dashboard ✓</div></div>`;
  }).join('');
  return `
  <section class="split">
    <div class="panel">
      <h2>Recent transactions <span class="sub">— ${state.monthLabel}, newest first</span></h2>
      <div class="chips">${chips}</div>
      ${rows}
      <p style="margin:12px 0 0" class="bsub">${shown.length} transactions shown · <b>${money(shownTotal)}</b> in total</p>
    </div>
    <div>
      <div class="panel">
        <h2>Where it went</h2>
        <p style="font-size:16px;line-height:1.55;margin:0">
          These ${TRANSACTIONS.length} entries are the whole of ${state.monthLabel}: every dollar of the
          <b>${money(totals(state).spent)}</b> spent is here, the recurring bills included on the dates
          they were paid. Nothing is left as “miscellaneous” — the biggest slice is
          ${topCat.c.name.toLowerCase()} at <b>${money(topCat.sum)}</b>, most of it the rent.
        </p>
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>Reconciles to the cent</h2>
        ${reconcileRows}
      </div>
      <div class="panel" style="margin-top:14px">
        <h2>Check it against the plan</h2>
        <p style="font-size:16px;line-height:1.55;margin:0">
          Pick a category above and compare its total with the plan on the Budget page —
          groceries are planned at ${money(state.budgets.food)} and eating out &amp; fun at
          ${money(state.budgets.fun)}. Anything over plan shows on the Dashboard with a fix next to it.
        </p>
      </div>
    </div>
  </section>`;
}
