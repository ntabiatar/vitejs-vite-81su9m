import { useState, useEffect, useMemo } from 'react';
import { computeAllMetrics, computeMetricsBySetup, computeMetricsBySymbol, computeMetricsByTag, computeMetricsByMonth, computeMetricsByDayOfWeek, computeMetricsByHour } from '../utils/metrics';

export function useMetrics(trades, initialBalance = 10000) {
  const [balance, setBalance] = useState(initialBalance);

  useEffect(() => {
    const saved = localStorage.getItem('khoiban_initial_balance');
    if (saved) setBalance(Number(saved));
  }, []);

  const saveBalance = (val) => {
    setBalance(val);
    localStorage.setItem('khoiban_initial_balance', String(val));
  };

  const metrics = useMemo(() => computeAllMetrics(trades, balance), [trades, balance]);
  const bySetup = useMemo(() => computeMetricsBySetup(trades), [trades]);
  const bySymbol = useMemo(() => computeMetricsBySymbol(trades), [trades]);
  const byTag = useMemo(() => computeMetricsByTag(trades), [trades]);
  const byMonth = useMemo(() => computeMetricsByMonth(trades), [trades]);
  const byDayOfWeek = useMemo(() => computeMetricsByDayOfWeek(trades), [trades]);
  const byHour = useMemo(() => computeMetricsByHour(trades), [trades]);

  return {
    metrics,
    bySetup,
    bySymbol,
    byTag,
    byMonth,
    byDayOfWeek,
    byHour,
    balance,
    saveBalance,
  };
}
