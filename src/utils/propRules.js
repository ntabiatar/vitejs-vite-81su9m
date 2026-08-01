// src/utils/propRules.js
import { safeDiv, round2 } from '../db/dexie';

export const PropRuleStatus = Object.freeze({
  SAFE: 'SAFE',
  WARNING: 'WARNING',
  BREACH: 'BREACH'
});

/* ─── Daily Max Loss ─── */
export function checkDailyMaxLoss(dailyPnl, limit) {
  const drawdown = Math.abs(Math.min(0, dailyPnl));
  const pct = safeDiv(drawdown, limit, 0) * 100;
  if (drawdown >= limit) {
    return { rule: 'Daily Max Loss', status: PropRuleStatus.BREACH, message: `Daily loss $${round2(drawdown)} exceeds $${round2(limit)}`, pct };
  }
  if (pct > 70) {
    return { rule: 'Daily Max Loss', status: PropRuleStatus.WARNING, message: `Daily loss at ${round2(pct)}% of limit`, pct };
  }
  return { rule: 'Daily Max Loss', status: PropRuleStatus.SAFE, message: 'Within limit', pct };
}

/* ─── Trailing Floor ─── */
export function checkTrailingFloor(currentEquity, startingBalance, maxDrawdown) {
  const floor = startingBalance - maxDrawdown;
  const buffer = currentEquity - floor;
  if (buffer <= 0) {
    return { rule: 'Trailing Floor', status: PropRuleStatus.BREACH, message: `Equity $${round2(currentEquity)} below floor $${round2(floor)}`, floor, buffer };
  }
  if (buffer < maxDrawdown * 0.1) {
    return { rule: 'Trailing Floor', status: PropRuleStatus.WARNING, message: `Within $${round2(buffer)} of floor`, floor, buffer };
  }
  return { rule: 'Trailing Floor', status: PropRuleStatus.SAFE, message: 'Floor intact', floor, buffer };
}

/* ─── Consistency Rule ───
   No single day may contribute more than X% of total profit. */
export function checkConsistencyRule(trades, maxSingleDayContributionPct = 30) {
  if (!trades || trades.length < 5) {
    return { rule: 'Consistency', status: PropRuleStatus.SAFE, message: 'Insufficient data' };
  }
  const daily = {};
  let totalProfit = 0;
  for (const t of trades) {
    if (t.status !== 'CLOSED' || !t.closeTime) continue;
    const day = t.closeTime.slice(0, 10);
    if (!daily[day]) daily[day] = 0;
    const pnl = Number(t.netPnl || 0);
    if (pnl > 0) {
      daily[day] += pnl;
      totalProfit += pnl;
    }
  }
  const maxDay = Math.max(...Object.values(daily), 0);
  const contribution = safeDiv(maxDay, totalProfit, 0) * 100;
  if (contribution > maxSingleDayContributionPct) {
    return { rule: 'Consistency', status: PropRuleStatus.BREACH, message: `Single day contributed ${round2(contribution)}% of profit (max ${maxSingleDayContributionPct}%)`, contribution };
  }
  if (contribution > maxSingleDayContributionPct * 0.8) {
    return { rule: 'Consistency', status: PropRuleStatus.WARNING, message: `Single day at ${round2(contribution)}% of profit`, contribution };
  }
  return { rule: 'Consistency', status: PropRuleStatus.SAFE, message: 'Profit distribution balanced', contribution };
}

/* ─── Master Evaluator ─── */
export function evaluatePropRules(account, todayTrades, allTrades) {
  const todayPnl = todayTrades.reduce((s, t) => s + Number(t.netPnl || 0), 0);
  const results = [
    checkDailyMaxLoss(todayPnl, account.maxDailyLoss || 1000),
    checkTrailingFloor(account.currentEquity || 0, account.startingBalance || 0, account.maxOverallLoss || 2500),
    checkConsistencyRule(allTrades, account.consistencyRulePct || 30),
  ];
  const worst = results.some(r => r.status === PropRuleStatus.BREACH) ? PropRuleStatus.BREACH
    : results.some(r => r.status === PropRuleStatus.WARNING) ? PropRuleStatus.WARNING
    : PropRuleStatus.SAFE;
  return { overall: worst, checks: results };
}
