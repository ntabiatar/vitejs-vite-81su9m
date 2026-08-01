// src/utils/export.js
import { db } from '../db/dexie';

const TIMESTAMP = () => new Date().toISOString().replace(/[:.]/g, '-');

/* ─── Full JSON Backup ───
   Pretty-printed (null, 2) so if the user opens it in a text
   editor, it's human-readable. The meta block validates imports.
*/
export async function exportDatabase() {
  const payload = {
    meta: {
      app: 'KhoibanTradeHub',
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
    },
    trades: await db.trades.toArray(),
    accounts: await db.accounts.toArray(),
    goals: await db.goals.toArray(),
    disciplineLogs: await db.disciplineLogs.toArray(),
    sessions: await db.sessions.toArray(),
    rules: await db.rules.toArray(),
    ledger: await db.ledger.toArray(),
    setups: await db.setups.toArray(),
    tags: await db.tags.toArray(),
    mistakes: await db.mistakes.toArray(),
    settings: await db.settings.toArray(),
    dailyBalances: await db.dailyBalances.toArray(),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `khoiban_backup_${TIMESTAMP()}.json`);
  return payload;
}

/* ─── CSV Trade Ledger ───
   WHY CSV: Prop firms and accountants want flat spreadsheets,
   not nested JSON with execution arrays. One row per trade.
*/
export async function exportTradesCSV(accountId) {
  const trades = accountId
    ? await db.trades.where('accountId').equals(accountId).toArray()
    : await db.trades.toArray();

  if (!trades.length) return;

  const headers = [
    'id','accountId','symbol','type','status','openTime','closeTime',
    'totalLots','vwapEntryPrice','vwapExitPrice','grossPnl','commissionsAndSwaps',
    'netPnl','realizedRMultiple','maeUsd','mfeUsd','targetEfficiencyPct',
    'frictionDragPct','holdingDurationMinutes','setup','session','isRevengeTrade'
  ];

  const rows = trades.map(t => headers.map(h => {
    const v = t[h];
    if (v === null || v === undefined) return '';
    if (typeof v === 'string' && v.includes(',')) return `"${v}"`;
    return v;
  }).join(','));

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  triggerDownload(blob, `khoiban_ledger_${accountId || 'all'}_${TIMESTAMP()}.csv`);
}

/* ─── Import / Restore ───
   WHY bulkPut (not bulkAdd): If restoring over an existing DB,
   bulkPut overwrites matching IDs instead of throwing duplicate-key
   errors. Wrapped in a transaction so it's atomic.
*/
export async function importDatabase(file) {
  const text = await file.text();
  const data = JSON.parse(text);

  if (!data.meta || data.meta.app !== 'KhoibanTradeHub') {
    throw new Error('Invalid backup file format. Meta tag missing or app name mismatch.');
  }

  await db.transaction(
    'rw',
    db.trades, db.accounts, db.goals, db.disciplineLogs,
    db.sessions, db.rules, db.ledger, db.setups, db.tags,
    db.mistakes, db.settings, db.dailyBalances,
    async () => {
      if (data.trades?.length) await db.trades.bulkPut(data.trades);
      if (data.accounts?.length) await db.accounts.bulkPut(data.accounts);
      if (data.goals?.length) await db.goals.bulkPut(data.goals);
      if (data.disciplineLogs?.length) await db.disciplineLogs.bulkPut(data.disciplineLogs);
      if (data.sessions?.length) await db.sessions.bulkPut(data.sessions);
      if (data.rules?.length) await db.rules.bulkPut(data.rules);
      if (data.ledger?.length) await db.ledger.bulkPut(data.ledger);
      if (data.setups?.length) await db.setups.bulkPut(data.setups);
      if (data.tags?.length) await db.tags.bulkPut(data.tags);
      if (data.mistakes?.length) await db.mistakes.bulkPut(data.mistakes);
      if (data.settings?.length) await db.settings.bulkPut(data.settings);
      if (data.dailyBalances?.length) await db.dailyBalances.bulkPut(data.dailyBalances);
    }
  );

  return {
    imported: true,
    counts: {
      trades: data.trades?.length || 0,
      accounts: data.accounts?.length || 0,
      goals: data.goals?.length || 0,
      disciplineLogs: data.disciplineLogs?.length || 0,
    },
  };
}

/* ─── Internal: Browser Download Trigger ───
   WHY createObjectURL + revoke: Prevents memory leaks from
   dangling blob URLs in long-running SPAs.
*/
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
