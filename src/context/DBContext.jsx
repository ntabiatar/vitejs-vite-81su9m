import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { db, STORES } from '../db/db';

const DBContext = createContext(null);

export const useDB = () => {
  const context = useContext(DBContext);
  if (!context) throw new Error('useDB must be used within DBProvider');
  return context;
};

export const DBProvider = ({ children }) => {
  const [accounts, setAccounts] = useState([]);
  const [currentAccount, setCurrentAccount] = useState(null);
  const [trades, setTrades] = useState([]);
  const [allTrades, setAllTrades] = useState([]);
  const [setups, setSetups] = useState([]);
  const [rules, setRules] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [isReady, setIsReady] = useState(false);

  const loadAccounts = useCallback(async () => {
    const data = await db.getAll(STORES.ACCOUNTS);
    setAccounts(data);
    if (data.length > 0 && !currentAccount) {
      const saved = await db.get(STORES.SETTINGS, 'lastAccountId');
      const found = data.find(a => a.id === saved?.value);
      setCurrentAccount(found || data[0]);
    }
  }, [currentAccount]);

  const loadTrades = useCallback(async () => {
    if (!currentAccount) return;
    const data = await db.getByIndex(STORES.TRADES, 'accountId', currentAccount.id);
    setTrades(data.sort((a, b) => new Date(b.date) - new Date(a.date)));
  }, [currentAccount]);

  const loadAllTrades = useCallback(async () => {
    const data = await db.getAll(STORES.TRADES);
    setAllTrades(data);
  }, []);

  const loadSetups = useCallback(async () => {
    if (!currentAccount) return;
    const data = await db.getByIndex(STORES.SETUPS, 'accountId', currentAccount.id);
    setSetups(data);
  }, [currentAccount]);

  const loadRules = useCallback(async () => {
    if (!currentAccount) return;
    const data = await db.getByIndex(STORES.RULES, 'accountId', currentAccount.id);
    setRules(data);
  }, [currentAccount]);

  const loadSessions = useCallback(async () => {
    if (!currentAccount) return;
    const data = await db.getByIndex(STORES.SESSIONS, 'accountId', currentAccount.id);
    setSessions(data);
  }, [currentAccount]);

  const loadLedger = useCallback(async () => {
    if (!currentAccount) return;
    const data = await db.getByIndex(STORES.LEDGER, 'accountId', currentAccount.id);
    setLedger(data.sort((a, b) => new Date(b.date) - new Date(a.date)));
  }, [currentAccount]);

  useEffect(() => {
    const init = async () => {
      await loadAccounts();
      await loadAllTrades();
      setIsReady(true);
    };
    init();
  }, [loadAccounts, loadAllTrades]);

  useEffect(() => {
    if (currentAccount) {
      loadTrades();
      loadSetups();
      loadRules();
      loadSessions();
      loadLedger();
      db.put(STORES.SETTINGS, { key: 'lastAccountId', value: currentAccount.id });
    }
  }, [currentAccount, loadTrades, loadSetups, loadRules, loadSessions, loadLedger]);

  const refreshAll = useCallback(async () => {
    await loadAccounts();
    await loadAllTrades();
    await loadTrades();
    await loadSetups();
    await loadRules();
    await loadSessions();
    await loadLedger();
  }, [loadAccounts, loadAllTrades, loadTrades, loadSetups, loadRules, loadSessions, loadLedger]);

  const switchAccount = useCallback((account) => {
    setCurrentAccount(account);
  }, []);

  const addAccount = useCallback(async (accountData) => {
    const id = await db.add(STORES.ACCOUNTS, {
      ...accountData,
      createdAt: new Date().toISOString(),
      balance: accountData.balance || 0
    });
    await loadAccounts();
    return id;
  }, [loadAccounts]);

  const updateAccount = useCallback(async (id, updates) => {
    const existing = await db.get(STORES.ACCOUNTS, id);
    await db.put(STORES.ACCOUNTS, { ...existing, ...updates });
    await loadAccounts();
  }, [loadAccounts]);

  const deleteAccount = useCallback(async (id) => {
    await db.delete(STORES.ACCOUNTS, id);
    const tradesToDelete = await db.getByIndex(STORES.TRADES, 'accountId', id);
    await Promise.all(tradesToDelete.map(t => db.delete(STORES.TRADES, t.id)));
    const ledgerToDelete = await db.getByIndex(STORES.LEDGER, 'accountId', id);
    await Promise.all(ledgerToDelete.map(l => db.delete(STORES.LEDGER, l.id)));
    if (currentAccount?.id === id) setCurrentAccount(null);
    await loadAccounts();
    await loadAllTrades();
  }, [currentAccount, loadAccounts, loadAllTrades]);

  // ── FIXED: respects accountId passed from MT5SyncModal ──
  const addTrade = useCallback(async (tradeData) => {
    const id = await db.add(STORES.TRADES, {
      ...tradeData,
      accountId: tradeData.accountId || currentAccount?.id,
      createdAt: new Date().toISOString()
    });
    await loadTrades();
    await loadAllTrades();
    return id;
  }, [currentAccount, loadTrades, loadAllTrades]);

  const updateTrade = useCallback(async (id, updates) => {
    const existing = await db.get(STORES.TRADES, id);
    await db.put(STORES.TRADES, { ...existing, ...updates });
    await loadTrades();
    await loadAllTrades();
  }, [loadTrades, loadAllTrades]);

  const deleteTrade = useCallback(async (id) => {
    await db.delete(STORES.TRADES, id);
    await loadTrades();
    await loadAllTrades();
  }, [loadTrades, loadAllTrades]);

  const addSetup = useCallback(async (setupData) => {
    const id = await db.add(STORES.SETUPS, {
      ...setupData,
      accountId: currentAccount.id,
      createdAt: new Date().toISOString()
    });
    await loadSetups();
    return id;
  }, [currentAccount, loadSetups]);

  const deleteSetup = useCallback(async (id) => {
    await db.delete(STORES.SETUPS, id);
    await loadSetups();
  }, [loadSetups]);

  const addRule = useCallback(async (ruleData) => {
    const id = await db.add(STORES.RULES, {
      ...ruleData,
      accountId: currentAccount.id,
      createdAt: new Date().toISOString(),
      violations: 0,
      totalChecks: 0
    });
    await loadRules();
    return id;
  }, [currentAccount, loadRules]);

  const updateRule = useCallback(async (id, updates) => {
    const existing = await db.get(STORES.RULES, id);
    await db.put(STORES.RULES, { ...existing, ...updates });
    await loadRules();
  }, [loadRules]);

  const deleteRule = useCallback(async (id) => {
    await db.delete(STORES.RULES, id);
    await loadRules();
  }, [loadRules]);

  const addLedgerEntry = useCallback(async (entryData) => {
    const id = await db.add(STORES.LEDGER, {
      ...entryData,
      accountId: currentAccount.id,
      createdAt: new Date().toISOString()
    });
    await loadLedger();
    return id;
  }, [currentAccount, loadLedger]);

  const deleteLedgerEntry = useCallback(async (id) => {
    await db.delete(STORES.LEDGER, id);
    await loadLedger();
  }, [loadLedger]);

  const value = {
    accounts,
    currentAccount,
    trades,
    allTrades,
    setups,
    rules,
    sessions,
    ledger,
    isReady,
    switchAccount,
    addAccount,
    updateAccount,
    deleteAccount,
    removeAccount: deleteAccount, // alias
    addTrade,
    updateTrade,
    deleteTrade,
    addSetup,
    deleteSetup,
    addRule,
    updateRule,
    deleteRule,
    addLedgerEntry,
    deleteLedgerEntry,
    refreshAll,
    setCurrentAccount
  };

  return <DBContext.Provider value={value}>{children}</DBContext.Provider>;
};
