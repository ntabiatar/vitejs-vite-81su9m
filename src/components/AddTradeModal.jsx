import React, { useState } from 'react';

export default function AddTradeModal({ isOpen, onClose, onSave, activeAccount }) {
  const [isCustomSymbol, setIsCustomSymbol] = useState(false);
  const [formData, setFormData] = useState({
    symbol: '',
    direction: 'BUY',
    entryPrice: '',
    lots: '',
    stopLoss: '',
    takeProfit: '',
    entryTime: new Date().toISOString().slice(0, 16),
    session: 'LONDON',
    exitPrice: '',
    netPnL: '',
    exitTime: '',
    exitReason: 'Target Hit',
    riskPercent: 1,
    commission: 0,
    swap: 0,
    setupTag: 'FVG / Breaker',
    preEmotion: 'Neutral',
    duringEmotion: 'Focused',
    convictionScore: 5,
    marketCondition: 'Trending',
    mistakes: [],
    marketMovement: '',
    notes: ''
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!activeAccount) {
      alert('Please select a trading account first.');
      return;
    }
    onSave({ ...formData, accountId: activeAccount.id });
    onClose();
  };

  return (
    <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
      <div className="modal-content" style={{ background: '#121212', color: '#fff', padding: '24px', borderRadius: '8px', width: '90%', maxWidth: '600px', border: '1px solid #333' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3>Khoiban Trade Hub Journal</h3>
          <button type="button" onClick={onClose} style={{ background: 'transparent', color: '#aaa', border: 'none', fontSize: '18px', cursor: 'pointer' }}>&times;</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          
          {/* Symbol Selection with Custom Toggle */}
          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#aaa' }}>SYMBOL *</label>
            {!isCustomSymbol ? (
              <select 
                className="form-control"
                value={formData.symbol} 
                onChange={(e) => {
                  if (e.target.value === 'CUSTOM') {
                    setIsCustomSymbol(true);
                    setFormData({ ...formData, symbol: '' });
                  } else {
                    setFormData({ ...formData, symbol: e.target.value });
                  }
                }}
                style={{ width: '100%', padding: '10px', background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                required
              >
                <option value="" disabled>Select Symbol</option>
                <option value="XAUUSD">XAUUSD</option>
                <option value="US100">US100</option>
                <option value="US30">US30</option>
                <option value="CUSTOM">+ Add Custom Symbol</option>
              </select>
            ) : (
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="Enter symbol (e.g. GBPJPY)" 
                  value={formData.symbol} 
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })} 
                  style={{ flex: 1, padding: '10px', background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                  required
                  autoFocus
                />
                <button 
                  type="button" 
                  onClick={() => setIsCustomSymbol(false)}
                  style={{ padding: '0 12px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Direction & Pricing */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#aaa' }}>DIRECTION</label>
              <select 
                value={formData.direction} 
                onChange={e => setFormData({...formData, direction: e.target.value})}
                style={{ width: '100%', padding: '10px', background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#aaa' }}>ENTRY PRICE *</label>
              <input 
                type="number" 
                step="any" 
                value={formData.entryPrice} 
                onChange={e => setFormData({...formData, entryPrice: e.target.value})}
                style={{ width: '100%', padding: '10px', background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                required
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={onClose} style={{ padding: '10px 20px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" style={{ padding: '10px 20px', background: '#f59e0b', color: '#000', fontWeight: 'bold', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Save</button>
          </div>

        </form>
      </div>
    </div>
  );
}
