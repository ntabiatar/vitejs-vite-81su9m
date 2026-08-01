import { useState, useEffect, useCallback } from 'react';
import { db, addTrade, updateTrade, deleteTrade, getTradeWithDetails, seedDefaults } from '../db/dexie';
import { generateId } from '../utils/helpers';

export function useTrades() {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: 'all', symbol: '', setup: '', tag: '', dateFrom: '', dateTo: '' });

  useEffect(() => {
    seedDefaults();
    loadTrades();
  }, []);

  const loadTrades = async () => {
    setLoading(true);
    let query = db.trades.orderBy('closeDate').reverse();
    const all = await query.toArray();
    setTrades(all);
    setLoading(false);
  };

  const filteredTrades = trades.filter(t => {
    if (filter.status !== 'all' && t.status !== filter.status) return false;
    if (filter.symbol && !t.symbol?.toLowerCase().includes(filter.symbol.toLowerCase())) return false;
    if (filter.setup && t.setup !== filter.setup) return false;
    if (filter.tag && !(t.tags || []).includes(filter.tag)) return false;
    if (filter.dateFrom && t.closeDate && t.closeDate < filter.dateFrom) return false;
    if (filter.dateTo && t.closeDate && t.closeDate > filter.dateTo) return false;
    return true;
  });

  const createTrade = async (tradeData) => {
    const id = await addTrade(tradeData);
    await loadTrades();
    return id;
  };

  const editTrade = async (id, tradeData) => {
    await updateTrade(id, tradeData);
    await loadTrades();
  };

  const removeTrade = async (id) => {
    await deleteTrade(id);
    await loadTrades();
  };

  const getTrade = async (id) => {
    return await getTradeWithDetails(id);
  };

  const duplicateTrade = async (id) => {
    const original = await getTradeWithDetails(id);
    if (!original) return;
    const { id: _, ...rest } = original;
    const newTrade = {
      ...rest,
      openDate: new Date().toISOString(),
      closeDate: null,
      status: 'open',
      pnl: 0,
      unrealizedPnL: 0,
    };
    await addTrade({ trade: newTrade, legs: [], screenshots: [] });
    await loadTrades();
  };

  return {
    trades,
    filteredTrades,
    loading,
    filter,
    setFilter,
    createTrade,
    editTrade,
    removeTrade,
    getTrade,
    duplicateTrade,
    refresh: loadTrades,
  };
}
