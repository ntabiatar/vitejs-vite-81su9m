import React, { useState, useMemo } from 'react';
import { useDB } from '../context/DBContext';

const theme = {
  bg: '#0a0a0a',
  bgElevated: '#111111',
  bgCard: '#141414',
  border: '#2a2a2a',
  gold: '#d4af37',
  goldLight: '#f0d878',
  text: '#e0e0e0',
  textMuted: '#888888',
  textSecondary: '#a0a0a0',
  success: '#22c55e',
  danger: '#ef4444',
  warning: '#f59e0b'
};

const SESSIONS = [
  { id: 'asia', label: 'Asia', hours: '20:00 - 00:00 EST', startHour: 20, endHour: 24 },
  { id: 'london', label: 'London', hours: '03:00 - 08:00 EST', startHour: 3, endHour: 8 },
  { id: 'ny-am', label: 'NY AM', hours: '09:30 - 12:00 EST', startHour: 9, endHour: 12 },
  { id: 'ny-pm', label: 'NY PM', hours: '13:00 - 16:00 EST', startHour: 13, endHour: 16 },
  { id: 'overnight', label: 'Overnight', hours: '00:00 - 03:00 EST', startHour: 0, endHour: 3 }
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const SessionHeatmap = () => {
  const { currentAccount, trades } = useDB();
  const [selectedMetric, setSelectedMetric] = useState('pnl');

  const sessionDayData = useMemo(() => {
    if (!currentAccount) return [];

    const matrix = {};
    SESSIONS.forEach(sess => {
      matrix[sess.id] = {};
      DAYS.forEach(day => {
        matrix[sess.id][day] = { pnl: 0, count: 0, wins: 0, totalR: 0 };
      });
    });

    trades.forEach(trade => {
      if (trade.accountId !== currentAccount.id) return;
      const date = new Date(trade.date);
      const dayName = DAYS[date.getDay() === 0 ? 6 : date.getDay() - 1];
      const hour = date.getHours();
      const session = SESSIONS.find(s => {
        if (s.startHour < s.endHour) {
          return hour >= s.startHour && hour < s.endHour;
        }
        return hour >= s.startHour || hour < s.endHour;
      });

      if (!session) return;

      const pnl = parseFloat(trade.pnl) || 0;
      const rMultiple = parseFloat(trade.rMultiple) || 0;

      matrix[session.id][dayName].pnl += pnl;
      matrix[session.id][dayName].count += 1;
      matrix[session.id][dayName].totalR += rMultiple;
      if (pnl > 0) matrix[session.id][dayName].wins += 1;
    });

    return matrix;
  }, [trades, currentAccount]);

  const getCellValue = (sessionId, day) => {
    const cell = sessionDayData[sessionId]?.[day];
    if (!cell || cell.count === 0) return null;
    
    switch (selectedMetric) {
      case 'pnl': return { value: cell.pnl, display: `$${cell.pnl.toFixed(0)}`, isPositive: cell.pnl >= 0 };
      case 'winrate': return { 
        value: (cell.wins / cell.count) * 100, 
        display: `${((cell.wins / cell.count) * 100).toFixed(0)}%`,
        isPositive: cell.wins / cell.count >= 0.5
      };
      case 'count': return { value: cell.count, display: `${cell.count}`, isPositive: true };
      case 'avgR': return { 
        value: cell.count ? cell.totalR / cell.count : 0, 
        display: `${cell.count ? (cell.totalR / cell.count).toFixed(2) : '0.00'}R`,
        isPositive: cell.totalR >= 0
      };
      default: return null;
    }
  };

  const getIntensity = (sessionId, day) => {
    const values = [];
    SESSIONS.forEach(s => {
      DAYS.forEach(d => {
        const cell = sessionDayData[s.id]?.[d];
        if (cell && cell.count > 0) {
          const v = getCellValue(s.id, d);
          if (v) values.push(Math.abs(v.value));
        }
      });
    });
    const max = Math.max(...values, 1);
    const current = getCellValue(sessionId, day);
    if (!current) return 0;
    return Math.abs(current.value) / max;
  };

  const getCellColor = (sessionId, day) => {
    const cell = getCellValue(sessionId, day);
    if (!cell) return theme.bgElevated;
    const intensity = getIntensity(sessionId, day);
    
    if (selectedMetric === 'count') {
      return `rgba(212, 175, 55, ${0.1 + intensity * 0.5})`;
    }
    
    if (cell.isPositive) {
      return `rgba(34, 197, 94, ${0.1 + intensity * 0.6})`;
    }
    return `rgba(239, 68, 68, ${0.1 + intensity * 0.6})`;
  };

  const getBorderColor = (sessionId, day) => {
    const cell = getCellValue(sessionId, day);
    if (!cell) return theme.border;
    if (selectedMetric === 'count') return `${theme.gold}33`;
    return cell.isPositive ? `${theme.success}44` : `${theme.danger}44`;
  };

  const getTextColor = (sessionId, day) => {
    const cell = getCellValue(sessionId, day);
    if (!cell) return theme.textMuted;
    if (selectedMetric === 'count') return theme.gold;
    return cell.isPositive ? theme.success : theme.danger;
  };

  if (!currentAccount) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', color: theme.textMuted }}>
        <h2>Select an account to view session analytics</h2>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 600 }}>Session Heatmap</h1>
          <p style={{ margin: 0, color: theme.textMuted, fontSize: '14px' }}>
            Visualize your trading performance across market sessions and weekdays.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '6px', background: theme.bgCard, padding: '4px', borderRadius: '8px', border: `1px solid ${theme.border}` }}>
          {[
            { key: 'pnl', label: 'P&L' },
            { key: 'winrate', label: 'Win Rate' },
            { key: 'count', label: 'Trades' },
            { key: 'avgR', label: 'Avg R' }
          ].map(metric => (
            <button
              key={metric.key}
              onClick={() => setSelectedMetric(metric.key)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: selectedMetric === metric.key ? theme.gold : 'transparent',
                color: selectedMetric === metric.key ? '#0a0a0a' : theme.textSecondary,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {metric.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '24px', overflowX: 'auto' }}>
        <div style={{ minWidth: '700px' }}>
          {/* Header Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px repeat(7, 1fr)', gap: '8px', marginBottom: '8px' }}>
            <div style={{ fontSize: '12px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, padding: '8px' }}>
              Session
            </div>
            {DAYS.map(day => (
              <div key={day} style={{ 
                fontSize: '12px', 
                color: theme.textMuted, 
                textTransform: 'uppercase', 
                letterSpacing: '1px', 
                fontWeight: 600,
                textAlign: 'center',
                padding: '8px'
              }}>
                {day.slice(0, 3)}
              </div>
            ))}
          </div>

          {/* Data Rows */}
          {SESSIONS.map(session => (
            <div key={session.id} style={{ display: 'grid', gridTemplateColumns: '140px repeat(7, 1fr)', gap: '8px', marginBottom: '8px' }}>
              <div style={{ 
                padding: '12px 8px', 
                display: 'flex', 
                flexDirection: 'column', 
                justifyContent: 'center' 
              }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: theme.text }}>{session.label}</span>
                <span style={{ fontSize: '11px', color: theme.textMuted, marginTop: '2px' }}>{session.hours}</span>
              </div>
              
              {DAYS.map(day => {
                const cell = getCellValue(session.id, day);
                return (
                  <div
                    key={day}
                    style={{
                      aspectRatio: '1.2',
                      borderRadius: '8px',
                      background: getCellColor(session.id, day),
                      border: `1px solid ${getBorderColor(session.id, day)}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '2px',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      cursor: cell ? 'pointer' : 'default'
                    }}
                    onMouseEnter={e => {
                      if (cell) {
                        e.currentTarget.style.transform = 'scale(1.08)';
                        e.currentTarget.style.boxShadow = `0 4px 12px rgba(0,0,0,0.4)`;
                      }
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                    title={cell ? `${session.label} • ${day}: ${cell.display}` : `${session.label} • ${day}: No data`}
                  >
                    {cell && (
                      <>
                        <span style={{ 
                          fontSize: '14px', 
                          fontWeight: 700, 
                          color: getTextColor(session.id, day)
                        }}>
                          {cell.display}
                        </span>
                        {selectedMetric !== 'count' && (
                          <span style={{ fontSize: '10px', color: theme.textMuted }}>
                            {sessionDayData[session.id][day].count} trades
                          </span>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Session Summary Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '16px', 
        marginTop: '24px' 
      }}>
        {SESSIONS.map(session => {
          const sessionTrades = trades.filter(t => {
            if (t.accountId !== currentAccount.id) return false;
            const date = new Date(t.date);
            const hour = date.getHours();
            if (session.startHour < session.endHour) {
              return hour >= session.startHour && hour < session.endHour;
            }
            return hour >= session.startHour || hour < session.endHour;
          });
          
          const pnls = sessionTrades.map(t => parseFloat(t.pnl) || 0);
          const totalPnL = pnls.reduce((a, b) => a + b, 0);
          const wins = pnls.filter(p => p > 0).length;
          const winRate = sessionTrades.length ? (wins / sessionTrades.length) * 100 : 0;
          
          return (
            <div 
              key={session.id}
              style={{
                background: theme.bgCard,
                border: `1px solid ${theme.border}`,
                borderRadius: '10px',
                padding: '16px',
                transition: 'border-color 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = theme.gold + '33'}
              onMouseLeave={e => e.currentTarget.style.borderColor = theme.border}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: theme.text }}>{session.label}</span>
                <span style={{ fontSize: '11px', color: theme.textMuted }}>{session.hours}</span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: totalPnL >= 0 ? theme.success : theme.danger, marginBottom: '4px' }}>
                {totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(0)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                <span style={{ color: theme.textSecondary }}>{sessionTrades.length} trades</span>
                <span style={{ color: winRate >= 50 ? theme.success : theme.warning }}>{winRate.toFixed(0)}% WR</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SessionHeatmap;
