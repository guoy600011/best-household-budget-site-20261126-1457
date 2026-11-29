// HomeLedger — the seed data and the budget rules the app runs on.
//
// The demo household is the Alvarez family: two incomes, one home, and a plan to
// save for a house deposit. Every number starts here so the app opens on a real,
// fully worked example; the family can then edit every line on the Budget page.

/** Expense categories, in the order the dashboard shows them. */
export const CATEGORIES = [
  { id: 'housing', name: 'Housing & bills', icon: '🏠', kind: 'need' },
  { id: 'food', name: 'Groceries & food', icon: '🛒', kind: 'need' },
  { id: 'transport', name: 'Transport', icon: '🚗', kind: 'need' },
  { id: 'health', name: 'Health & insurance', icon: '🩺', kind: 'need' },
  { id: 'kids', name: 'Kids & school', icon: '🎒', kind: 'need' },
  { id: 'fun', name: 'Eating out & fun', icon: '🎬', kind: 'want' },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', kind: 'want' },
  { id: 'subs', name: 'Subscriptions', icon: '📺', kind: 'want' },
];

/** The demo month: planned (budget) and actual spending per category, in dollars. */
export const SEED = {
  monthLabel: 'November 2026',
  incomes: [
    { name: 'Maya — salary', amount: 3850 },
    { name: 'Tom — salary', amount: 2640 },
    { name: 'Weekend tutoring', amount: 320 },
  ],
  budgets: { housing: 2180, food: 940, transport: 430, health: 365, kids: 390, fun: 340, shopping: 260, subs: 86 },
  actuals: { housing: 2180, food: 1012, transport: 388, health: 365, kids: 342, fun: 402, shopping: 318, subs: 86 },
  goal: { name: 'House deposit', target: 40000, saved: 27450, monthly: 900 },
};

/** The last six months, for the Trends page: income, spending and saving per month. */
export const HISTORY = [
  { month: 'Jun', income: 6640, spent: 5960, saved: 680 },
  { month: 'Jul', income: 6640, spent: 6215, saved: 425 },
  { month: 'Aug', income: 6810, spent: 6480, saved: 330 },
  { month: 'Sep', income: 6810, spent: 5740, saved: 1070 },
  { month: 'Oct', income: 6810, spent: 5885, saved: 925 },
  { month: 'Nov', income: 6810, spent: 5093, saved: 1717 },
];

/** The 50/30/20 rule: the shares of take-home pay a balanced budget aims at. */
export const RULE_503020 = { needs: 50, wants: 30, savings: 20 };

/** Plain-language tips keyed to what the numbers are doing. */
export function tipsFor(state) {
  const tips = [];
  const over = CATEGORIES.filter((c) => state.actuals[c.id] > state.budgets[c.id]);
  for (const c of over) {
    const diff = state.actuals[c.id] - state.budgets[c.id];
    tips.push({ icon: '⚠️', text: `${c.name} is $${diff} over plan this month. One fix: cap it weekly — $${Math.round(state.budgets[c.id] / 4)} a week keeps it on track.` });
  }
  const unspent = CATEGORIES.filter((c) => state.actuals[c.id] < state.budgets[c.id] * 0.9);
  if (unspent.length > 0) {
    const total = unspent.reduce((s, c) => s + (state.budgets[c.id] - state.actuals[c.id]), 0);
    tips.push({ icon: '💡', text: `${unspent.map((c) => c.name).join(' and ')} came in under plan — $${total} could move straight into the ${state.goal.name.toLowerCase()} fund.` });
  }
  const monthsLeft = Math.ceil((state.goal.target - state.goal.saved) / state.goal.monthly);
  tips.push({ icon: '🎯', text: `At $${state.goal.monthly} a month, the ${state.goal.name.toLowerCase()} lands in about ${monthsLeft} months. Adding $100 a month brings it forward by roughly ${Math.max(1, Math.round(monthsLeft - (state.goal.target - state.goal.saved) / (state.goal.monthly + 100)))} months.` });
  return tips;
}


/** Recurring bills: the fixed part of the budget. `day` is the day of the month
 *  the money leaves; the demo "today" is 29 November 2026 (the dashboard's
 *  "1 day left" month), so due dates roll into December. Housing and health
 *  bills add up to exactly those categories' plans — they are fully fixed. */
export const BILLS = [
  { name: 'Rent', category: 'housing', amount: 1850, day: 1, autopay: true },
  { name: 'Health insurance', category: 'health', amount: 289, day: 1, autopay: true },
  { name: 'School lunch plan', category: 'kids', amount: 120, day: 3, autopay: false },
  { name: 'Car insurance', category: 'transport', amount: 142, day: 5, autopay: true },
  { name: 'Internet', category: 'housing', amount: 65, day: 8, autopay: true },
  { name: 'Netflix', category: 'subs', amount: 23, day: 11, autopay: true },
  { name: 'Electricity', category: 'housing', amount: 96, day: 12, autopay: false },
  { name: 'Life insurance', category: 'health', amount: 76, day: 15, autopay: false },
  { name: 'Water', category: 'housing', amount: 48, day: 18, autopay: false },
  { name: 'Spotify', category: 'subs', amount: 17, day: 19, autopay: true },
  { name: 'Phones (2 lines)', category: 'housing', amount: 121, day: 21, autopay: true },
  { name: 'Cloud storage', category: 'subs', amount: 10, day: 24, autopay: true },
];

/** Days from 29 Nov until the bill's next due date (30-day November). */
export function daysUntil(bill) {
  return (bill.day - 29 + 30) % 30;
}
export function dueLabel(bill) {
  const d = daysUntil(bill);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  const month = bill.day >= 29 ? 'Nov' : 'Dec';
  return `${month} ${bill.day} · in ${d} days`;
}
