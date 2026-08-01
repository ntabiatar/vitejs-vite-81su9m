// src/db/dexie.js
import Dexie from 'dexie';

/* ───────────────────────────────────────────────
   KHOIBAN TRADE HUB — Dexie Schema v2
   Consolidates legacy tables + new ps-v1-001 refactor
   ─────────────────────────────────────────────── */

export const db = new Dexie('KhoibanTradeHub');

/* ─── ID Generator ───
   Why: The prompt demands string IDs like "trade_uuid_v2".
   crypto.randomUUID() is native in all modern browsers.
*/
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

/* ─── Schema v2 ───
   WHY each store:
   • trades        → execution vectors, MFE/MAE, friction drag (prompt §3)
   • accounts      → multi-account equity tracking (prompt §1 milestones)
   • goals         → payout pacing & discipline targets (prompt §1)
   • disciplineLogs→ daily compliance scoring (prompt §1)
   • sessions      → session heatmap breakdown (absorbed from native db.js)
   • rules         → prop-firm rule engine (absorbed from native db.js)
   • ledger        → deposits/withdrawals/payouts (absorbed from native db.js)
   • tradeLegs     → LEGACY preserved until you migrate to executions[]
   • screenshots, tags, setups, mistakes, journalEntries, syncQueue, settings, dailyBalances → LEGACY preserved
*/
db.version(2).stores({
  // NEW / REFACTORED CORE
  trades: 'id, accountId, symbol, type, status, openTime, closeTime, isRevengeTrade, session, setup, [accountId+closeTime]',
  accounts: 'id, name, startingBalance, currentEquity, targetMilestone, payoutThreshold, createdAt',
  goals: 'id, category, title, targetValue, currentValue, deadline, createdAt',
  disciplineLogs: 'id, date, accountId, revengeTrades, stopLossRemovals, ruleViolations, winStreakDays, complianceScore',
  sessions: 'id, name, startTime, endTime, timezone',
  rules: '++id, accountId',
  ledger: '++id, accountId, date, type',

  // LEGACY TABLES (preserved — your UI still uses these)
  tradeLegs: '++id, tradeId, type, price, size, timestamp',
  screenshots: '++id, tradeId, blob, caption, timestamp',
  tags: '++id, name, category, color',
  setups: '++id, name, description, winCount, lossCount',
  mistakes: '++id, name, description, occurrenceCount',
  journalEntries: '++id, tradeId, content, mood, timestamp',
  syncQueue: '++id, table, action, payload, timestamp, synced',
  settings: 'key, value',
  dailyBalances: 'date, balance, equity',
}).upgrade(async (tx) => {
  /* ─── Optional Migration ───
     If you have LIVE v1 trades with numeric ++id, uncomment this
     block to convert them to string IDs and map old fields to new.
     Otherwise, old numeric-ID trades will simply be ignored by the
     new components until you migrate.
  */
  // await tx.table('trades').toCollection().modify((trade) => {
  //   if (typeof trade.id === 'number') {
  //     trade.id = `trade_legacy_${trade.id}`;
  //   }
  //   trade.accountId = trade.accountId || 'default_account';
  //   trade.type = trade.direction || 'BUY';
  //   trade.openTime = trade.openDate || new Date().toISOString();
  //   trade.closeTime = trade.closeDate || new Date().toISOString();
  //   trade.netPnl = trade.pnl || 0;
  //   trade.grossPnl = trade.pnl || 0;
  //   trade.executions = trade.executions || [];
  // });
});

/* ─── Typed Enums ───
   WHY Object.freeze: Prevents typos like TradeStatus.CLOESD
   that silently break filters. Gives you IDE autocomplete.
*/
export const TradeStatus = Object.freeze({ OPEN: 'OPEN', CLOSED: 'CLOSED', LOCKED: 'LOCKED' });
export const TradeType = Object.freeze({ BUY: 'BUY', SELL: 'SELL' });
export const ExecutionType = Object.freeze({ ENTRY: 'ENTRY', SCALE_IN: 'SCALE_IN', SCALE_OUT: 'SCALE_OUT', EXIT: 'EXIT' });

/* ─── Zero-Safe Math ───
   WHY: Trading metrics divide by zero constantly (win rate with
   0 trades, R-multiple with no risk). Raw JS division returns
   Infinity or NaN and crashes React renders.
*/
export const safeDiv = (num, den, fallback = 0) => {
  const n = Number(num);
  const d = Number(den);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return fallback;
  return n / d;
};

export const round2 = (n) => Number(Number(n).toFixed(2));
export const round4 = (n) => Number(Number(n).toFixed(4));

/* ─── Range Query Helper ───
   WHY compound index [accountId+closeTime]:
   Without it, "all trades for account X in July" scans the
   ENTIRE table. With it, Dexie jumps to the range in O(log n).
   Essential for CalendarView monthly heatmap queries.
*/
export async function getTradesByDateRange(accountId, startISO, endISO) {
  return db.trades
    .where('[accountId+closeTime]')
    .between([accountId, startISO], [accountId, endISO], true, true)
    .toArray();
}

/* ─── Daily Aggregation Engine ───
   WHY: CalendarView needs 30 daily summary cards. Computing
   this inside React would be O(n) on every hover. We compute
   once when the month loads and return a Map<YYYY-MM-DD, data>.
   
   Handles: zero-division, infinite sentinel values, missing
   optional fields in legacy data.
*/
export async function getDailyAggregates(accountId, monthStart, monthEnd) {
  const trades = await getTradesByDateRange(
    accountId,
    monthStart.toISOString(),
    monthEnd.toISOString()
  );
  const map = new Map();

  for (const t of trades) {
    if (t.status !== TradeStatus.CLOSED || !t.closeTime) continue;
    const dayKey = t.closeTime.slice(0, 10); // "2026-07-15"

    if (!map.has(dayKey)) {
      map.set(dayKey, {
        date: dayKey,
        trades: [],
        netPnl: 0,
        grossPnl: 0,
        totalLots: 0,
        totalCommissions: 0,
        totalSlippage: 0,
        winners: 0,
        losers: 0,
        bestTrade: -Infinity,
        worstTrade: Infinity,
        revengeCount: 0,
        realizedR: 0,
        mfeSum: 0,
        maeSum: 0,
        targetEffSum: 0,
        effCount: 0,
      });
    }

    const d = map.get(dayKey);
    d.trades.push(t);
    d.netPnl += Number(t.netPnl || 0);
    d.grossPnl += Number(t.grossPnl || 0);
    d.totalLots += Number(t.totalLots || 0);
    d.totalCommissions += Number(t.commissionsAndSwaps || 0);
    d.totalSlippage += Number(t.totalSlippageUsd || 0);

    if (Number(t.netPnl) > 0) d.winners += 1;
    else if (Number(t.netPnl) < 0) d.losers += 1;

    d.bestTrade = Math.max(d.bestTrade, Number(t.netPnl || 0));
    d.worstTrade = Math.min(d.worstTrade, Number(t.netPnl || 0));

    if (t.isRevengeTrade) d.revengeCount += 1;
    d.realizedR += Number(t.realizedRMultiple || 0);
    d.mfeSum += Number(t.mfeUsd || 0);
    d.maeSum += Number(t.maeUsd || 0);

    if (Number.isFinite(t.targetEfficiencyPct)) {
      d.targetEffSum += t.targetEfficiencyPct;
      d.effCount += 1;
    }
  }

  // Finalize derived fields — all zero-safe
  for (const d of map.values()) {
    d.winRate = safeDiv(d.winners, d.winners + d.losers, 0) * 100;
    d.avgTargetEff = safeDiv(d.targetEffSum, d.effCount, 0);
    d.avgRealizedR = safeDiv(d.realizedR, d.trades.length, 0);
    d.executionCount = d.trades.length;
    if (!Number.isFinite(d.bestTrade)) d.bestTrade = 0;
    if (!Number.isFinite(d.worstTrade)) d.worstTrade = 0;
  }

  return map;
}

/* ─── LEGACY HELPERS (preserved, slightly hardened) ─── */

export async function seedDefaults() {
  const count = await db.tags.count();
  if (count > 0) return;

  await db.tags.bulkAdd([
    { name: 'Breakout', category: 'setup', color: '#D4AF37' },
    { name: 'Pullback', category: 'setup', color: '#2563EB' },
    { name: 'Reversal', category: 'setup', color: '#10B981' },
    { name: 'Trend Following', category: 'setup', color: '#8B5CF6' },
    { name: 'FOMO Entry', category: 'mistake', color: '#EF4444' },
    { name: 'No Stop Loss', category: 'mistake', color: '#EF4444' },
    { name: 'Overleveraged', category: 'mistake', color: '#EF4444' },
    { name: 'Revenge Trading', category: 'mistake', color: '#EF4444' },
    { name: 'Early Exit', category: 'mistake', color: '#F59E0B' },
    { name: 'Choppy Market', category: 'condition', color: '#94A3B8' },
    { name: 'High Volatility', category: 'condition', color: '#94A3B8' },
    { name: 'News Event', category: 'condition', color: '#94A3B8' },
  ]);

  await db.setups.bulkAdd([
    { name: 'Support Bounce', description: 'Price bouncing off established support', winCount: 0, lossCount: 0 },
    { name: 'Resistance Break', description: 'Clean break above resistance with volume', winCount: 0, lossCount: 0 },
    { name: 'Moving Average Cross', description: 'Golden/Death cross on key MAs', winCount: 0, lossCount: 0 },
    { name: 'Supply/Demand Zone', description: 'Entry at institutional supply/demand', winCount: 0, lossCount: 0 },
  ]);

  await db.mistakes.bulkAdd([
    { name: 'Chasing Price', description: 'Entering after extended move', occurrenceCount: 0 },
    { name: 'Ignoring Risk Management', description: 'Risking more than planned', occurrenceCount: 0 },
    { name: 'Trading Without Plan', description: 'No predefined entry/exit rules', occurrenceCount: 0 },
    { name: 'Emotional Trading', description: 'Decisions driven by fear/greed', occurrenceCount: 0 },
  ]);
}

/* ─── addTrade ───
   WHY updated: Now generates a string UUID if none provided,
   so it works with the new `id` primary key. Also writes to
   syncQueue for offline resilience.
*/
export async function addTrade(tradeData) {
  const trade = {
    id: tradeData.trade?.id || generateId(),
    accountId: tradeData.trade?.accountId || 'default_account',
    ...tradeData.trade,
  };

  await db.trades.put(trade); // put = insert or overwrite

  if (tradeData.legs?.length) {
    await db.tradeLegs.bulkAdd(tradeData.legs.map(l => ({ ...l, tradeId: trade.id })));
  }
  if (tradeData.screenshots?.length) {
    await db.screenshots.bulkAdd(tradeData.screenshots.map(s => ({ ...s, tradeId: trade.id })));
  }

  await db.syncQueue.add({
    table: 'trades',
    action: 'create',
    payload: trade,
    timestamp: Date.now(),
    synced: 0,
  });

  return trade.id;
}

export async function updateTrade(id, tradeData) {
  await db.trades.update(id, tradeData.trade);
  if (tradeData.legs?.length) {
    await db.tradeLegs.where('tradeId').equals(id).delete();
    await db.tradeLegs.bulkAdd(tradeData.legs.map(l => ({ ...l, tradeId: id })));
  }
  await db.syncQueue.add({
    table: 'trades',
    action: 'update',
    payload: { ...tradeData.trade, id },
    timestamp: Date.now(),
    synced: 0,
  });
}

export async function deleteTrade(id) {
  await db.tradeLegs.where('tradeId').equals(id).delete();
  await db.screenshots.where('tradeId').equals(id).delete();
  await db.journalEntries.where('tradeId').equals(id).delete();
  await db.trades.delete(id);
  await db.syncQueue.add({
    table: 'trades',
    action: 'delete',
    payload: { id },
    timestamp: Date.now(),
    synced: 0,
  });
}

export async function getTradeWithDetails(id) {
  const trade = await db.trades.get(id);
  if (!trade) return null;
  const legs = await db.tradeLegs.where('tradeId').equals(id).toArray();
  const screenshots = await db.screenshots.where('tradeId').equals(id).toArray();
  const journal = await db.journalEntries.where('tradeId').equals(id).toArray();
  return { ...trade, legs, screenshots, journal };
}

/* ─── NEW: Account / Goal helpers ─── */
export async function upsertAccount(account) {
  return db.accounts.put(account);
}

export async function getAccount(id) {
  return db.accounts.get(id);
}

export default db;
