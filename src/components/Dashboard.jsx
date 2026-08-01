import React, { useState, useMemo } from 'react';
import { useDB } from '../context/DBContext';
import { Link } from 'react-router-dom';

const theme = {
  bg: '#0a0a0a',
  bgElevated: '#111111',
  bgCard: '#141414',
  border: '#2a2a2a',
  gold: '#d4af37',
  goldLight: '#f0d878',
  goldDark: '#b8941f',
  text: '#e0e0e0',
  textMuted: '#888888',
  textSecondary: '#a0a0a0',
  success: '#22c55e',
  danger: '#ef4444',
  warning: '#f59e0b'
};

const Dashboard = () => {
  const { accounts, currentAccount, trades, allTrades, rules, setups } = useDB();
  const [timeRange, setTimeRange] = useState('all');

  const accountTrades = useMemo(() => {
    if (!currentAccount) return [];
    return trades.filter(t => t.accountId === currentAccount.id);
  }, [trades, currentAccount]);

  const filteredTrades = useMemo(() => {
    if (timeRange === 'all') return accountTrades;
    const now = new Date();
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
    const cutoff = new Date(now - days * 24 * 60 * 60 * 1000);
    return accountTrades.filter(t => new Date(t.date) >= cutoff);
  }, [accountTrades, timeRange]);

  const stats = useMemo(() => {
    if (filteredTrades.length === 0) return {
      totalPnL: 0,
      winRate: 0,
      profitFactor: 0,
      avgWin: 0,
      avgLoss: 0,
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      bestTrade: 0,
      worstTrade: 0,
      expectancy: 0
    };

    const pnlList = filteredTrades.map(t => parseFloat(t.pnl) || 0);
    const wins = pnlList.filter(p => p > 0);
    const losses = pnlList.filter(p => p < 0);
    const totalPnL = pnlList.reduce((a, b) => a + b, 0);
    const grossProfit = wins.reduce((a, b) => a + b, 0);
    const grossLoss = Math.abs(losses.reduce((a, b) => a + b, 0));
    
    return {
      totalPnL,
      winRate: (wins.length / pnlList.length) * 100,
      profitFactor: grossLoss === 0 ? grossProfit : grossProfit / grossLoss,
      avgWin: wins.length ? grossProfit / wins.length : 0,
      avgLoss: losses.length ? grossLoss / losses.length : 0,
      totalTrades: pnlList.length,
      winningTrades: wins.length,
      losingTrades: losses.length,
      bestTrade: Math.max(...pnlList),
      worstTrade: Math.min(...pnlList),
      expectancy: totalPnL / pnlList.length
    };
  }, [filteredTrades]);

  const setupStats = useMemo(() => {
    const map = new Map();
    setups.forEach(s => map.set(s.id, { ...s, count: 0, wins: 0, pnl: 0 }));
    
    filteredTrades.forEach(trade => {
      if (!trade.setupTag) return;
      const stat = map.get(trade.setupTag);
      if (stat) {
        stat.count += 1;
        const pnl = parseFloat(trade.pnl) || 0;
        stat.pnl += pnl;
        if (pnl > 0) stat.wins += 1;
      }
    });
    
    return Array.from(map.values())
      .filter(s => s.count > 0)
      .sort((a, b) => b.pnl - a.pnl);
  }, [filteredTrades, setups]);

  const weeklyHeatmap = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const data = days.map(day => ({ day, pnl: 0, count: 0 }));
    
    filteredTrades.forEach(trade => {
      const date = new Date(trade.date);
      const dayIndex = date.getDay();
      const pnl = parseFloat(trade.pnl) || 0;
      data[dayIndex].pnl += pnl;
      data[dayIndex].count += 1;
    });
    
    const maxPnL = Math.max(...data.map(d => Math.abs(d.pnl)), 1);
    return data.map(d => ({
      ...d,
      intensity: Math.abs(d.pnl) / maxPnL,
      isPositive: d.pnl >= 0
    }));
  }, [filteredTrades]);

  const ruleStats = useMemo(() => {
    return rules.map(rule => {
      const adherence = rule.totalChecks > 0 
        ? ((rule.totalChecks - rule.violations) / rule.totalChecks) * 100 
        : 100;
      return { ...rule, adherence };
    }).sort((a, b) => a.adherence - b.adherence);
  }, [rules]);

  const StatCard = ({ title, value, subtext, color = theme.text, prefix = '', suffix = '' }) => (
    <div style={{
      background: theme.bgCard,
      border: `1px solid ${theme.border}`,
      borderRadius: '12px',
      padding: '20px',
      transition: 'transform 0.2s, border-color 0.2s'
    }}
    onMouseEnter={e => {
      e.currentTarget.style.borderColor = theme.gold + '44';
      e.currentTarget.style.transform = 'translateY(-2px)';
    }}
    onMouseLeave={e => {
      e.currentTarget.style.borderColor = theme.border;
      e.currentTarget.style.transform = 'translateY(0)';
    }}
    >
      <div style={{ fontSize: '12px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
        {title}
      </div>
      <div style={{ fontSize: '28px', fontWeight: 700, color, letterSpacing: '-0.5px' }}>
        {prefix}{value}{suffix}
      </div>
      {subtext && (
        <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '4px' }}>
          {subtext}
        </div>
      )}
    </div>
  );

  if (!currentAccount) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>◈</div>
        <h2 style={{ color: theme.gold, marginBottom: '8px' }}>No Account Selected</h2>
        <p style={{ color: theme.textMuted }}>Create or select a trading account from the top menu to view your dashboard.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '24px', fontWeight: 600 }}>
            {currentAccount.name}
          </h1>
          <p style={{ margin: 0, color: theme.textMuted, fontSize: '14px' }}>
            {currentAccount.broker} • ${parseFloat(currentAccount.balance).toLocaleString()} {currentAccount.currency}
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', background: theme.bgCard, padding: '4px', borderRadius: '8px', border: `1px solid ${theme.border}` }}>
          {[
            { key: '7d', label: '7D' },
            { key: '30d', label: '30D' },
            { key: '90d', label: '90D' },
            { key: 'all', label: 'ALL' }
          ].map(range => (
            <button
              key={range.key}
              onClick={() => setTimeRange(range.key)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: timeRange === range.key ? theme.gold : 'transparent',
                color: timeRange === range.key ? '#0a0a0a' : theme.textSecondary,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <StatCard 
          title="Net P&L" 
          value={stats.totalPnL.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          prefix="$"
          color={stats.totalPnL >= 0 ? theme.success : theme.danger}
          subtext={`${stats.totalTrades} trades executed`}
        />
        <StatCard 
          title="Win Rate" 
          value={stats.winRate.toFixed(1)}
          suffix="%"
          color={stats.winRate >= 50 ? theme.success : theme.warning}
          subtext={`${stats.winningTrades}W / ${stats.losingTrades}L`}
        />
        <StatCard 
          title="Profit Factor" 
          value={stats.profitFactor.toFixed(2)}
          color={stats.profitFactor >= 1.5 ? theme.success : stats.profitFactor >= 1 ? theme.gold : theme.danger}
          subtext={stats.profitFactor >= 2 ? 'Excellent' : stats.profitFactor >= 1.5 ? 'Good' : 'Needs Work'}
        />
        <StatCard 
          title="Expectancy" 
          value={stats.expectancy.toFixed(2)}
          prefix="$"
          color={stats.expectancy >= 0 ? theme.success : theme.danger}
          subtext="Avg per trade"
        />
        <StatCard 
          title="Avg Win" 
          value={stats.avgWin.toFixed(2)}
          prefix="$"
          color={theme.success}
        />
        <StatCard 
          title="Avg Loss" 
          value={stats.avgLoss.toFixed(2)}
          prefix="$"
          color={theme.danger}
        />
        <StatCard 
          title="Best Trade" 
          value={stats.bestTrade.toFixed(2)}
          prefix="+$"
          color={theme.success}
        />
        <StatCard 
          title="Worst Trade" 
          value={stats.worstTrade.toFixed(2)}
          prefix="$"
          color={theme.danger}
        />
      </div>

      {/* Middle Section: Setup Heatmap & Rule Adherence */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
        {/* Setup Performance */}
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: theme.gold }}>Setup Performance</h3>
            <Link to="/setups" style={{ color: theme.gold, fontSize: '13px', textDecoration: 'none' }}>Manage →</Link>
          </div>
          
          {setupStats.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: theme.textMuted, fontSize: '14px' }}>
              No tagged trades yet. Start tagging your trades to see setup analytics.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {setupStats.map(setup => {
                const winRate = setup.count > 0 ? (setup.wins / setup.count) * 100 : 0;
                return (
                  <div key={setup.id} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '100px', fontSize: '13px', fontWeight: 500, color: theme.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {setup.name}
                    </div>
                    <div style={{ flex: 1, height: '28px', background: theme.bgElevated, borderRadius: '6px', overflow: 'hidden', position: 'relative' }}>
                      <div style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${Math.min(Math.abs(setup.pnl) / Math.max(...setupStats.map(s => Math.abs(s.pnl))) * 100, 100)}%`,
                        background: setup.pnl >= 0 ? `linear-gradient(90deg, ${theme.success}44, ${theme.success})` : `linear-gradient(90deg, ${theme.danger}44, ${theme.danger})`,
                        borderRadius: '6px',
                        transition: 'width 0.5s ease'
                      }} />
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px', fontSize: '12px', fontWeight: 600, color: theme.text }}>
                        <span>{winRate.toFixed(0)}% WR</span>
                        <span style={{ color: setup.pnl >= 0 ? theme.success : theme.danger }}>
                          {setup.pnl >= 0 ? '+' : ''}${setup.pnl.toFixed(0)}
                        </span>
                      </div>
                    </div>
                    <div style={{ width: '40px', textAlign: 'right', fontSize: '12px', color: theme.textMuted }}>
                      {setup.count}tx
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rule Adherence */}
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '24px' }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '16px', fontWeight: 600, color: theme.gold }}>Rule Adherence</h3>
          
          {ruleStats.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: theme.textMuted, fontSize: '14px' }}>
              No trading rules defined yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {ruleStats.map(rule => (
                <div key={rule.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px' }}>
                    <span style={{ color: theme.text, fontWeight: 500 }}>{rule.text}</span>
                    <span style={{ 
                      color: rule.adherence >= 90 ? theme.success : rule.adherence >= 70 ? theme.warning : theme.danger,
                      fontWeight: 600 
                    }}>
                      {rule.adherence.toFixed(0)}%
                    </span>
                  </div>
                  <div style={{ height: '6px', background: theme.bgElevated, borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${rule.adherence}%`,
                      height: '100%',
                      background: rule.adherence >= 90 ? theme.success : rule.adherence >= 70 ? theme.warning : theme.danger,
                      borderRadius: '3px',
                      transition: 'width 0.5s ease',
                      boxShadow: rule.adherence >= 90 ? `0 0 8px ${theme.success}66` : 'none'
                    }} />
                  </div>
                  <div style={{ fontSize: '11px', color: theme.textMuted, marginTop: '4px' }}>
                    {rule.violations} violations / {rule.totalChecks} checks
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Weekly Performance Heatmap */}
      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '24px', marginBottom: '32px' }}>
        <h3 style={{ margin: '0 0 20px', fontSize: '16px', fontWeight: 600, color: theme.gold }}>Weekly Session Heatmap</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
          {weeklyHeatmap.map((day, idx) => (
            <div key={idx} style={{ textAlign: 'center' }}>
              <div style={{ 
                fontSize: '12px', 
                color: theme.textMuted, 
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                {day.day}
              </div>
              <div style={{
                aspectRatio: '1',
                borderRadius: '10px',
                background: day.count === 0 ? theme.bgElevated : day.isPositive 
                  ? `rgba(34, 197, 94, ${0.15 + day.intensity * 0.7})`
                  : `rgba(239, 68, 68, ${0.15 + day.intensity * 0.7})`,
                border: `1px solid ${day.count === 0 ? theme.border : day.isPositive ? theme.success + '44' : theme.danger + '44'}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                transition: 'transform 0.2s',
                cursor: day.count > 0 ? 'pointer' : 'default'
              }}
              onMouseEnter={e => day.count > 0 && (e.currentTarget.style.transform = 'scale(1.05)')}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                {day.count > 0 && (
                  <>
                    <span style={{ 
                      fontSize: '14px', 
                      fontWeight: 700, 
                      color: day.isPositive ? theme.success : theme.danger 
                    }}>
                      {day.isPositive ? '+' : ''}{day.pnl.toFixed(0)}
                    </span>
                    <span style={{ fontSize: '10px', color: theme.textMuted }}>{day.count} trades</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Multi-Account Overview */}
      {accounts.length > 1 && (
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '24px' }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '16px', fontWeight: 600, color: theme.gold }}>All Accounts Overview</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            {accounts.map(account => {
              const accTrades = allTrades.filter(t => t.accountId === account.id);
              const accPnL = accTrades.reduce((sum, t) => sum + (parseFloat(t.pnl) || 0), 0);
              const accWins = accTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;
              const accWinRate = accTrades.length ? (accWins / accTrades.length) * 100 : 0;
              
              return (
                <div 
                  key={account.id} 
                  style={{
                    padding: '16px',
                    background: currentAccount?.id === account.id ? 'rgba(212, 175, 55, 0.06)' : theme.bgElevated,
                    border: `1px solid ${currentAccount?.id === account.id ? theme.gold + '44' : theme.border}`,
                    borderRadius: '10px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = theme.gold + '66'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = currentAccount?.id === account.id ? theme.gold + '44' : theme.border}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 600, fontSize: '14px', color: theme.text }}>{account.name}</span>
                    <span style={{ 
                      fontSize: '12px', 
                      padding: '2px 8px', 
                      borderRadius: '4px',
                      background: accPnL >= 0 ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                      color: accPnL >= 0 ? theme.success : theme.danger,
                      fontWeight: 600
                    }}>
                      {accPnL >= 0 ? '+' : ''}${accPnL.toFixed(0)}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: theme.textMuted, marginBottom: '8px' }}>{account.broker}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: theme.textSecondary }}>{accTrades.length} trades</span>
                    <span style={{ color: accWinRate >= 50 ? theme.success : theme.warning }}>{accWinRate.toFixed(0)}% WR</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
