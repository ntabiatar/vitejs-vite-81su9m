const DB_NAME = 'KhoibanTradeHub';
const DB_VERSION = 3; // bumped for ledger store

const STORES = {
  ACCOUNTS: 'accounts',
  TRADES: 'trades',
  SETUPS: 'setups',
  RULES: 'rules',
  SESSIONS: 'sessions',
  SETTINGS: 'settings',
  LEDGER: 'ledger' // ← NEW
};

export const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.ACCOUNTS)) {
        const accountStore = db.createObjectStore(STORES.ACCOUNTS, { keyPath: 'id', autoIncrement: true });
        accountStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.TRADES)) {
        const tradeStore = db.createObjectStore(STORES.TRADES, { keyPath: 'id', autoIncrement: true });
        tradeStore.createIndex('accountId', 'accountId', { unique: false });
        tradeStore.createIndex('date', 'date', { unique: false });
        tradeStore.createIndex('setupTag', 'setupTag', { unique: false });
        tradeStore.createIndex('session', 'session', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.SETUPS)) {
        const setupStore = db.createObjectStore(STORES.SETUPS, { keyPath: 'id', autoIncrement: true });
        setupStore.createIndex('accountId', 'accountId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.RULES)) {
        const ruleStore = db.createObjectStore(STORES.RULES, { keyPath: 'id', autoIncrement: true });
        ruleStore.createIndex('accountId', 'accountId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.SESSIONS)) {
        const sessionStore = db.createObjectStore(STORES.SESSIONS, { keyPath: 'id', autoIncrement: true });
        sessionStore.createIndex('accountId', 'accountId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }

      // NEW: Ledger store for deposits, withdrawals, payouts
      if (!db.objectStoreNames.contains(STORES.LEDGER)) {
        const ledgerStore = db.createObjectStore(STORES.LEDGER, { keyPath: 'id', autoIncrement: true });
        ledgerStore.createIndex('accountId', 'accountId', { unique: false });
        ledgerStore.createIndex('date', 'date', { unique: false });
        ledgerStore.createIndex('type', 'type', { unique: false });
      }
    };
  });
};

const getDB = async () => {
  if (!window._khoibanDB) {
    window._khoibanDB = await initDB();
  }
  return window._khoibanDB;
};

const getStore = async (storeName, mode = 'readonly') => {
  const db = await getDB();
  const transaction = db.transaction(storeName, mode);
  return transaction.objectStore(storeName);
};

export const db = {
  async add(storeName, data) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.add(data);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async put(storeName, data) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(data);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async get(storeName, id) {
    const store = await getStore(storeName);
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getAll(storeName) {
    const store = await getStore(storeName);
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getByIndex(storeName, indexName, value) {
    const store = await getStore(storeName);
    const index = store.index(indexName);
    return new Promise((resolve, reject) => {
      const request = index.getAll(value);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async delete(storeName, id) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async clear(storeName) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
};

export { STORES };
