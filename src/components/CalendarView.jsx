import React from 'react';

export default function CalendarView({ trades }) {
  // Map your Dexie database trades into date-indexed events
  const tradeEvents = trades.map(trade => {
    const tradeDate = trade.entryTime ? trade.entryTime.split('T')[0] : '';
    const isWin = Number(trade.netPnL || 0) >= 0;

    return {
      id: trade.id,
      date: tradeDate,
      title: `${trade.symbol} (${trade.direction}) - $${Number(trade.netPnL || 0).toFixed(2)}`,
      color: isWin ? '#10b981' : '#ef4444', // Green for wins, red for losses
      ...trade
    };
  });

  return (
    <div style={{ padding: '20px', color: '#fff' }}>
      <h3>Trade Execution Calendar</h3>
      <p style={{ color: '#888', marginBottom: '20px' }}>
        Total scheduled trade markers loaded: {tradeEvents.length}
      </p>

      {/* Calendar Grid Container */}
      <div style={{ background: '#18181b', padding: '20px', borderRadius: '8px', border: '1px solid #27272a' }}>
        {tradeEvents.length === 0 ? (
          <p style={{ color: '#71717a', textAlign: 'center', padding: '40px 0' }}>
            No trade logs found for calendar mapping. Add a trade to populate dates.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {tradeEvents.map((event) => (
              <div 
                key={event.id} 
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '12px 16px', 
                  background: '#27272a', 
                  borderRadius: '6px',
                  borderLeft: `4px solid ${event.color}`
                }}
              >
                <div>
                  <span style={{ fontWeight: 'bold', marginRight: '10px', color: '#f59e0b' }}>{event.date}</span>
                  <span>{event.symbol}</span> 
                  <span style={{ fontSize: '12px', color: '#a1a1aa', marginLeft: '8px' }}>({event.direction})</span>
                </div>
                <div style={{ fontWeight: 'bold', color: event.color }}>
                  ${Number(event.netPnL || 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
