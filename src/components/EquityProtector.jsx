import React, { useState, useMemo } from 'react';
import { useDB } from '../context/DBContext';

const theme = {
  bg: '#0a0a0a', bgElevated: '#111111', bgCard: '#141414', border: '#2a2a2a',
  gold: '#d4af37', text: '#e0e0e0', textMuted: '#888888', textSecondary: '#a0a0a0',
  success: '#22c55e', danger: '#ef4444', warning: '#f59e0b'
};

const EquityProtector = () => {
  const { currentAccount, trades } = useDB();
  const [dailyLimit, setDailyLimit] = useState(500);
  const [maxDrawdownPct, setMaxDrawdownPct] = useState(5);

  const stats = useMemo(() => {
    if (!currentAccount) return null;
    const startBalance = parseFloat(currentAccount.balance) || 0;
    const pnls = trades.map(t => parseFloat(t.pnl) || 0);
    const totalPnL = pnls.reduce((a, b) => a + b, 0);
    const currentEquity = startBalance + totalPnL;
    
    // Running balance array to find max drawdown
    let peak = startBalance;
    let maxDD = 0;
    let running = startBalance;
    pnls.forEach(p => {
      running += p;
      if (running > peak) peak = running;
      const dd = ((peak - running) / peak) * 100;
      if (dd > maxDD) maxDD = dd;
    });

    // Today's P&L
    const today = new Date().toISOString().split('T')[0];
    const todayPnL = trades
      .filter(t => t.date && t.date.startsWith(today))
      .reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0);

    const dailyLimitUsed = dailyLimit > 0 ? (Math.abs(todayPnL) / dailyLimit) * 100 : 0;
    const isDailyLimitBreached = todayPnL <= -dailyLimit;

    return {
      startBalance,
      currentEquity,
      totalPnL,
      maxDrawdown: maxDD,
      todayPnL,
      dailyLimitUsed,
      isDailyLimitBreached,
      isMaxDDBreached: maxDD >= maxDrawdownPct
    };
  }, [currentAccount, trades, dailyLimit, maxDrawdownPct]);

  if (!currentAccount || !stats) {
    return <div style={{ padding: '48px 24px', textAlign: 'center', color: theme.textMuted }}><h2>Select an account to monitor risk</h2></div>;
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 600 }}>Equity Protector</h1>
      <p style={{ margin: '0 0 24px', color: theme.textMuted, fontSize: '14px' }}>Drawdown alerts, daily loss limits, and real-time risk monitoring.</p>

      {/* Risk Banner */}
      {(stats.isDailyLimitBreached || stats.isMaxDDBreached) && (
        <div style={{
          background: theme.danger + '15', border: `1px solid ${theme.danger}44`, borderRadius: '10px',
          padding: '16px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px'
        }}>
          <span style={{ fontSize: '24px' }}>⚠</span>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: theme.danger }}>
              {stats.isDailyLimitBreached ? 'Daily Loss Limit Breached' : 'Max Drawdown Threshold Exceeded'}
            </div>
            <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '2px' }}>
              {stats.isDailyLimitBreached ? `Today's loss ($${Math.abs(stats.todayPnL).toFixed(0)}) has exceeded your $${dailyLimit} limit.` : `Current max drawdown (${stats.maxDrawdown.toFixed(1)}%) has exceeded your ${maxDrawdownPct}% threshold.`}
            </div>
          </div>
        </div>
      )}

      {/* Settings */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
          <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Daily Loss Limit ($)</label>
          <input type="number" value={dailyLimit} onChange={e => setDailyLimit(Number(e.target.value))}
            style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
          <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Max Drawdown (%)</label>
          <input type="number" value={maxDrawdownPct} onChange={e => setMaxDrawdownPct(Number(e.target.value))}
            style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '18px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Starting Balance</div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: theme.text }}>${stats.startBalance.toLocaleString()}</div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '18px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Current Equity</div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: stats.currentEquity >= stats.startBalance ? theme.success : theme.danger }}>${stats.currentEquity.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '18px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Max Drawdown</div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: stats.maxDrawdown >= maxDrawdownPct ? theme.danger : theme.warning }}>{stats.maxDrawdown.toFixed(2)}%</div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '18px' }}>
          <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Today's P&L</div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: stats.todayPnL >= 0 ? theme.success : theme.danger }}>{stats.todayPnL >= 0 ? '+' : ''}${stats.todayPnL.toFixed(2)}</div>
        </div>
      </div>

      {/* Daily Limit Progress */}
      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontSize: '13px', fontWeight: 500, color: theme.text }}>Daily Loss Limit Usage</span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: stats.dailyLimitUsed >= 100 ? theme.danger : stats.dailyLimitUsed >= 75 ? theme.warning : theme.success }}>{stats.dailyLimitUsed.toFixed(0)}%</span>
        </div>
        <div style={{ height: '8px', background: theme.bgElevated, borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{
            width: `${Math.min(stats.dailyLimitUsed, 100)}%`, height: '100%',
            background: stats.dailyLimitUsed >= 100 ? theme.danger : stats.dailyLimitUsed >= 75 ? theme.warning : theme.success,
            borderRadius: '4px', transition: 'width 0.4s ease'
          }} />
        </div>
        <div style={{ fontSize: '11px', color: theme.textMuted, marginTop: '8px' }}>
          ${Math.abs(stats.todayPnL).toFixed(2)} used of ${dailyLimit} daily limit
        </div>
      </div>
    </div>
  );
};

export default EquityProtector;
