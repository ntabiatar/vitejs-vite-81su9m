import { useState, useEffect } from 'react';
import { Download, Upload, Trash2, AlertTriangle, Database, Cloud, Save } from 'lucide-react';
import { db } from '../db/dexie';
import { exportToJSON, importFromJSON } from '../utils/helpers';

export default function Settings({ balance, saveBalance }) {
  const [localBalance, setLocalBalance] = useState(balance);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [importStatus, setImportStatus] = useState('');

  useEffect(() => {
    setLocalBalance(balance);
  }, [balance]);

  const handleExport = async () => {
    const data = {
      trades: await db.trades.toArray(),
      tradeLegs: await db.tradeLegs.toArray(),
      screenshots: await db.screenshots.toArray(),
      tags: await db.tags.toArray(),
      setups: await db.setups.toArray(),
      mistakes: await db.mistakes.toArray(),
      journalEntries: await db.journalEntries.toArray(),
      settings: await db.settings.toArray(),
      exportedAt: new Date().toISOString(),
    };
    exportToJSON(data, `khoiban-backup-${new Date().toISOString().slice(0, 10)}.json`);
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = await importFromJSON(file);
      if (data.trades) await db.trades.bulkPut(data.trades);
      if (data.tradeLegs) await db.tradeLegs.bulkPut(data.tradeLegs);
      if (data.screenshots) await db.screenshots.bulkPut(data.screenshots);
      if (data.tags) await db.tags.bulkPut(data.tags);
      if (data.setups) await db.setups.bulkPut(data.setups);
      if (data.mistakes) await db.mistakes.bulkPut(data.mistakes);
      if (data.journalEntries) await db.journalEntries.bulkPut(data.journalEntries);
      setImportStatus('Import successful! Refresh the app.');
      setTimeout(() => setImportStatus(''), 3000);
    } catch (err) {
      setImportStatus('Import failed: ' + err.message);
    }
  };

  const handleDeleteAll = async () => {
    await db.delete();
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-khoiban-text">Settings</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-khoiban-surface rounded-2xl border border-khoiban-border p-5 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <Database className="w-5 h-5 text-khoiban-gold" />
            <h3 className="text-sm font-semibold text-khoiban-text uppercase tracking-wider">Account Balance</h3>
          </div>
          <p className="text-xs text-khoiban-muted">Used as baseline for return calculations and equity curve</p>
          <div className="flex gap-2">
            <input
              type="number"
              value={localBalance}
              onChange={e => setLocalBalance(Number(e.target.value))}
              className="flex-1 bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
            <button
              onClick={() => saveBalance(localBalance)}
              className="px-4 py-2.5 bg-khoiban-gold text-khoiban-bg font-semibold text-sm rounded-lg hover:bg-khoiban-gold/90 transition-colors"
            >
              <Save className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-khoiban-surface rounded-2xl border border-khoiban-border p-5 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <Cloud className="w-5 h-5 text-khoiban-blue" />
            <h3 className="text-sm font-semibold text-khoiban-text uppercase tracking-wider">Data Management</h3>
          </div>
          <div className="space-y-3">
            <button
              onClick={handleExport}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-khoiban-bg border border-khoiban-border rounded-lg text-sm font-medium text-khoiban-text hover:border-khoiban-gold/50 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export All Data (JSON)
            </button>
            <label className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-khoiban-bg border border-khoiban-border rounded-lg text-sm font-medium text-khoiban-text hover:border-khoiban-gold/50 transition-colors cursor-pointer">
              <Upload className="w-4 h-4" />
              Import Data (JSON)
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
            {importStatus && (
              <p className={`text-xs text-center ${importStatus.includes('failed') ? 'text-trade-loss' : 'text-trade-profit'}`}>
                {importStatus}
              </p>
            )}
          </div>
        </div>

        <div className="md:col-span-2 bg-khoiban-surface rounded-2xl border border-trade-loss/20 p-5 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="w-5 h-5 text-trade-loss" />
            <h3 className="text-sm font-semibold text-trade-loss uppercase tracking-wider">Danger Zone</h3>
          </div>
          <p className="text-xs text-khoiban-muted">This will permanently delete all trades, screenshots, journal entries, and settings from your local device.</p>
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-trade-loss/10 text-trade-loss border border-trade-loss/20 rounded-lg text-sm font-medium hover:bg-trade-loss/20 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete All Data
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={handleDeleteAll}
                className="px-4 py-2.5 bg-trade-loss text-white rounded-lg text-sm font-semibold hover:bg-trade-loss/90 transition-colors"
              >
                Confirm Delete Everything
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2.5 text-khoiban-muted text-sm hover:text-khoiban-text transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
