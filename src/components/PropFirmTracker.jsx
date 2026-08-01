import React, { useState, useMemo } from 'react';
import { useDB } from '../context/DBContext';

const theme = {
  bg: '#0a0a0a', bgElevated: '#111111', bgCard: '#141414', border: '#2a2a2a',
  gold: '#d4af37', text: '#e0e0e0', textMuted: '#888888', textSecondary: '#a0a0a0',
  success: '#22c55e', danger: '#ef4444', warning: '#f59e0b'
};

const PropFirmTracker = () => {
  const { currentAccount, trades } = useDB();
  const [profitTarget, setProfitTarget] = useState(10);
  const [maxDailyLoss, setMaxDailyLoss] = useState(5);
  const [maxTotalLoss, setMaxTotalLoss] = useState(10);
  const [minTradingDays, setMinTradingDays] = useState(4);

  const stats = useMemo(() => {
    if (!currentAccount) return null;
    const startBalance = parseFloat(currentAccount.balance) || 0;
    const totalPnL = trades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0);
    const profitPct = (totalPnL / startBalance) * 100;

    // Daily aggregation
    const dayMap = new Map();
    trades.forEach(t => {
      const d = t.date ? t.date.split('T')[0] : 'unknown';
      if (!dayMap.has(d)) dayMap.set(d, 0);
      dayMap.set(d, dayMap.get(d) + (parseFloat(t.pnl) || 0));
    });

    const tradingDays = dayMap.size;
    const dailyPnLs = Array.from(dayMap.values());
    const bestDay = dailyPnLs.length ? Math.max(...dailyPnLs) : 0;
    const worstDay = dailyPnLs.length ? Math.min(...dailyPnLs) : 0;

    // Consistency: no single day > 30% of total profit (prop firm rule proxy)
    const consistencyScore = profitPct > 0 && bestDay > 0
      ? Math.max(0, 100 - ((bestDay / totalPnL) * 100 - 30))
      : 100;

    // Days breached
    const daysBreached = dailyPnLs.filter(p => p <= -(startBalance * (maxDailyLoss / 100))).length;
    const totalLossPct = Math.abs(Math.min(0, profitPct));

    return {
      startBalance,
      totalPnL,
      profitPct,
      tradingDays,
      bestDay,
      worstDay,
      consistencyScore,
      daysBreached,
      totalLossPct,
      targetReached: profitPct >= profitTarget,
      totalLossBreached: totalLossPct >= maxTotalLoss
    };
  }, [currentAccount, trades, maxDailyLoss, maxTotalLoss, profitTarget]);

  if (!currentAccount || !stats) {
    return <div style={{ padding: '48px 24px', textAlign: 'center', color: theme.textMuted }}><h2>Select an account to track prop firm progress</h2></div>;
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 600 }}>Prop Firm Tracker</h1>
      <p style={{ margin: '0 0 24px', color: theme.textMuted, fontSize: '14px' }}>Monitor profit targets, consistency, and drawdown rules.</p>

      {/* Target Banner */}
      {stats.targetReached && (
        <div style={{ background: theme.success + '15', border: `1px solid ${theme.success}44`, borderRadius: '10px', padding: '14px 18px', marginBottom: '20px', color: theme.success, fontWeight: 600, fontSize: '14px' }}>
          🎯 Profit target reached! {stats.profitPct.toFixed(2)}% gained.
        </div>
      )}
      {stats.totalLossBreached && (
        <div style={{ background: theme.danger + '15', border: `1px solid ${theme.danger}44`, borderRadius: '10px', padding: '14px 18px', marginBottom: '20px', color: theme.danger, fontWeight: 600, fontSize: '14px' }}>
          🛑 Maximum loss limit breached ({stats.totalLossPct.toFixed(1)}%).
        </div>
      )}

      {/* Config */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
        {[
          { label: 'Profit Target (%)', value: profitTarget, setter: setProfitTarget },
          { label: 'Max Daily Loss (%)', value: maxDailyLoss, setter: setMaxDailyLoss },
          { label: 'Max Total Loss (%)', value: maxTotalLoss, setter: setMaxTotalLoss },
          { label: 'Min Trading Days', value: minTradingDays, setter: setMinTradingDays }
        ].map(cfg => (
          <div key={cfg.label} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', padding: '12px' }}>
            <label style={{ display: 'block', fontSize: '10px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase' }}>{cfg.label}</label>
            <input type="number" value={cfg.value} onChange={e => cfg.setter(Number(e.target.value))}
              style={{ width: '100%', padding: '8px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
          </div>
        ))}
      </div>

      {/* Progress Bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        {/* Profit Target */}
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', color: theme.text }}>Profit Target Progress</span>
            <span style={{ fontSize: '13px', fontWeight: 600, color: stats.profitPct >= profitTarget ? theme.success : theme.gold }}>{stats.profitPct.toFixed(2)}% / {profitTarget}%</span>
          </div>
          <div style={{ height: '10px', background: theme.bgElevated, borderRadius: '5px', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min((stats.profitPct / profitTarget) * 100, 100)}%`, height: '100%', background: stats.profitPct >= profitTarget ? theme.success : `linear-gradient(90deg, ${theme.goldDark}, ${theme.gold})`, borderRadius: '5px', transition: 'width 0.5s' }} />
          </div>
        </div>

        {/* Consistency Score */}
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', color: theme.text }}>Consistency Score</span>
            <span style={{ fontSize: '13px', fontWeight: 600, color: stats.consistencyScore >= 70 ? theme.success : stats.consistencyScore >= 50 ? theme.warning : theme.danger }}>{stats.consistencyScore.toFixed(0)}%</span>
          </div>
          <div style={{ height: '10px', background: theme.bgElevated, borderRadius: '5px', overflow: 'hidden' }}>
            <div style={{ width: `${stats.consistencyScore}%`, height: '100%', background: stats.consistencyScore >= 70 ? theme.success : stats.consistencyScore >= 50 ? theme.warning : theme.danger, borderRadius: '5px', transition: 'width 0.5s' }} />
          </div>
          <div style={{ fontSize: '11px', color: theme.textMuted, marginTop: '6px' }}>
            Best day should not exceed 30% of total profit. Best: +${stats.bestDay.toFixed(0)}
          </div>
        </div>

        {/* Trading Days */}
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', color: theme.text }}>Trading Days</span>
            <span style={{ fontSize: '13px', fontWeight: 600, color: stats.tradingDays >= minTradingDays ? theme.success : theme.text }}>{stats.tradingDays} / {minTradingDays}</span>
          </div>
          <div style={{ height: '10px', background: theme.bgElevated, borderRadius: '5px', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min((stats.tradingDays / minTradingDays) * 100, 100)}%`, height: '100%', background: stats.tradingDays >= minTradingDays ? theme.success : theme.gold, borderRadius: '5px', transition: 'width 0.5s' }} />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', padding: '14px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted }}>Total P&L</div>
          <div style={{ fontSize: '18px', fontWeight: 700, color: stats.totalPnL >= 0 ? theme.success : theme.danger, marginTop: '4px' }}>{stats.totalPnL >= 0 ? '+' : ''}${stats.totalPnL.toFixed(2)}</div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', padding: '14px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted }}>Best Day</div>
          <div style={{ fontSize: '18px', fontWeight: 700, color: theme.success, marginTop: '4px' }}>+${stats.bestDay.toFixed(2)}</div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', padding: '14px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted }}>Worst Day</div>
          <div style={{ fontSize: '18px', fontWeight: 700, color: theme.danger, marginTop: '4px' }}>${stats.worstDay.toFixed(2)}</div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', padding: '14px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted }}>Days Breached</div>
          <div style={{ fontSize: '18px', fontWeight: 700, color: stats.daysBreached > 0 ? theme.danger : theme.success, marginTop: '4px' }}>{stats.daysBreached}</div>
        </div>
      </div>
    </div>
  );
};

export default PropFirmTracker;
