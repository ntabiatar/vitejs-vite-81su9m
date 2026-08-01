import { db, STORES } from '../db/db';

const STORE_KEYS = Object.values(STORES);

export const exportAllData = async () => {
  const exportData = {
    version: 2,
    exportedAt: new Date().toISOString(),
    data: {}
  };

  for (const storeName of STORE_KEYS) {
    try {
      const records = await db.getAll(storeName);
      exportData.data[storeName] = records;
    } catch (err) {
      console.warn(`Failed to export store ${storeName}:`, err);
      exportData.data[storeName] = [];
    }
  }

  return exportData;
};

export const importAllData = async (importData) => {
  if (!importData || typeof importData !== 'object') {
    throw new Error('Invalid import file: expected JSON object');
  }

  if (!importData.data || typeof importData.data !== 'object') {
    throw new Error('Invalid import format: missing data object');
  }

  // Validate version if present
  if (importData.version && typeof importData.version !== 'number') {
    throw new Error('Invalid import format: version must be a number');
  }

  const requiredStores = [STORES.ACCOUNTS, STORES.TRADES, STORES.SETUPS, STORES.RULES, STORES.SESSIONS, STORES.SETTINGS];
  const missingStores = requiredStores.filter(s => !Array.isArray(importData.data[s]));
  
  if (missingStores.length > 0) {
    throw new Error(`Invalid import format: missing stores [${missingStores.join(', ')}]`);
  }

  // Clear all existing data first
  for (const storeName of STORE_KEYS) {
    try {
      await db.clear(storeName);
    } catch (err) {
      console.warn(`Failed to clear store ${storeName}:`, err);
    }
  }

  // Import data store by store
  for (const storeName of STORE_KEYS) {
    const records = importData.data[storeName] || [];
    for (const record of records) {
      try {
        await db.put(storeName, record);
      } catch (err) {
        console.warn(`Failed to import record into ${storeName}:`, err);
      }
    }
  }

  return { success: true, importedStores: STORE_KEYS, recordCounts: Object.fromEntries(
    STORE_KEYS.map(s => [s, (importData.data[s] || []).length])
  )};
};

export const exportAccountData = async (accountId) => {
  if (!accountId) throw new Error('Account ID is required');

  const fullExport = await exportAllData();
  
  const filtered = {
    version: fullExport.version,
    exportedAt: fullExport.exportedAt,
    data: {
      [STORES.ACCOUNTS]: fullExport.data[STORES.ACCOUNTS].filter(a => a.id === accountId),
      [STORES.TRADES]: fullExport.data[STORES.TRADES].filter(t => t.accountId === accountId),
      [STORES.SETUPS]: fullExport.data[STORES.SETUPS].filter(s => s.accountId === accountId),
      [STORES.RULES]: fullExport.data[STORES.RULES].filter(r => r.accountId === accountId),
      [STORES.SESSIONS]: fullExport.data[STORES.SESSIONS].filter(s => s.accountId === accountId),
      [STORES.SETTINGS]: fullExport.data[STORES.SETTINGS]
    }
  };

  return filtered;
};

export const validateBackup = (data) => {
  try {
    if (!data || typeof data !== 'object') return { valid: false, error: 'Not a valid object' };
    if (!data.data) return { valid: false, error: 'Missing data property' };
    if (!Array.isArray(data.data[STORES.ACCOUNTS])) return { valid: false, error: 'Missing accounts array' };
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err.message };
  }
};
