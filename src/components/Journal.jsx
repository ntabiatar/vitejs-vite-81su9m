import React from 'react';

export default function Journal({ trades }) {
  return (
    <div className="journal-container" style={{ padding: '20px', color: '#fff' }}>
      <h3>Trade Journal Review</h3>
      {trades.length === 0 ? (
        <p style={{ color: '#888' }}>No trades logged yet.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '15px', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #333', color: '#f59e0b' }}>
              <th style={{ padding: '10px' }}>Date</th>
              <th style={{ padding: '10px' }}>Symbol</th>
              <th style={{ padding: '10px' }}>Direction</th>
              <th style={{ padding: '10px' }}>Entry</th>
              <th style={{ padding: '10px' }}>Net P&L</th>
              <th style={{ padding: '10px' }}>Setup</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((trade) => (
              <tr key={trade.id} style={{ borderBottom: '1px solid #222' }}>
                <td style={{ padding: '10px' }}>{new Date(trade.entryTime).toLocaleDateString()}</td>
                <td style={{ padding: '10px' }}>{trade.symbol}</td>
                <td style={{ padding: '10px' }}>
                  <span style={{ color: trade.direction === 'BUY' ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>
                    {trade.direction}
                  </span>
                </td>
                <td style={{ padding: '10px' }}>{trade.entryPrice}</td>
                <td style={{ padding: '10px', color: Number(trade.netPnL) >= 0 ? '#10b981' : '#ef4444' }}>
                  ${Number(trade.netPnL || 0).toFixed(2)}
                </td>
                <td style={{ padding: '10px' }}>{trade.setupTag}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
