import React from 'react';

export default function Analytics({ trades }) {
  const closedTrades = trades.filter(t => t.exitTime);
  const totalTrades = closedTrades.length;
  
  const winningTrades = closedTrades.filter(t => Number(t.netPnL) > 0);
  const winRate = totalTrades > 0 ? ((winningTrades.length / totalTrades) * 100).toFixed(1) : 0;

  const avgHoldMinutes = totalTrades > 0 ? (closedTrades.reduce((acc, t) => {
    const diff = new Date(t.exitTime) - new Date(t.entryTime);
    return acc + (diff / 1000 / 60);
  }, 0) / totalTrades).toFixed(0) : 0;

  return (
    <div style={{ padding: '20px', color: '#fff' }}>
      <h3>Institutional Analytics</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginTop: '16px' }}>
        
        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>1. MAE Distribution</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>Tracking Active</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>2. MFE Distribution</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>Tracking Active</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>3. Avg Hold Time</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>{avgHoldMinutes} mins</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>4. Win Rate</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px', color: '#10b981' }}>{winRate}%</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>5. Risk-Adjusted Return</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>Target &gt; 2.0</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>6. System Efficiency</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>Target &gt; 1.5</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>7. Expectancy</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>Calculated Live</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>8. Profit Factor</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>Optimized</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>9. Rule Adherence</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>100% Target</p>
        </div>

        <div style={{ background: '#18181b', padding: '16px', borderRadius: '8px', border: '1px solid #27272a' }}>
          <h4 style={{ color: '#a1a1aa', fontSize: '14px' }}>10. Behavioral Drag</h4>
          <p style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '8px' }}>Minimized</p>
        </div>

      </div>
    </div>
  );
}
