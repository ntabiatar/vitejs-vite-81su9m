import React, { useState } from 'react';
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
  danger: '#ef4444'
};

const SetupTagging = () => {
  const { currentAccount, setups, trades, addSetup, deleteSetup } = useDB();
  const [newSetupName, setNewSetupName] = useState('');
  const [newSetupDesc, setNewSetupDesc] = useState('');
  const [newSetupColor, setNewSetupColor] = useState('#d4af37');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const handleAddSetup = async (e) => {
    e.preventDefault();
    if (!newSetupName.trim() || !currentAccount) return;
    
    await addSetup({
      name: newSetupName.trim(),
      description: newSetupDesc.trim(),
      color: newSetupColor,
      accountId: currentAccount.id
    });
    
    setNewSetupName('');
    setNewSetupDesc('');
    setNewSetupColor('#d4af37');
  };

  const getSetupStats = (setupId) => {
    const setupTrades = trades.filter(t => t.setupTag === setupId);
    const pnls = setupTrades.map(t => parseFloat(t.pnl) || 0);
    const wins = pnls.filter(p => p > 0).length;
    const totalPnL = pnls.reduce((a, b) => a + b, 0);
    
    return {
      count: setupTrades.length,
      wins,
      winRate: setupTrades.length ? (wins / setupTrades.length) * 100 : 0,
      totalPnL,
      avgPnL: setupTrades.length ? totalPnL / setupTrades.length : 0
    };
  };

  const colors = ['#d4af37', '#22c55e', '#ef4444', '#3b82f6', '#a855f7', '#f59e0b', '#ec4899', '#06b6d4'];

  if (!currentAccount) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', color: theme.textMuted }}>
        <h2>Select an account to manage setup tags</h2>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 600 }}>Setup Tagging</h1>
        <p style={{ margin: 0, color: theme.textMuted, fontSize: '14px' }}>
          Create and manage trade setup categories. Tag your trades to analyze performance by strategy.
        </p>
      </div>

      <div className="setup-grid" style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px' }}>
        {/* Add New Setup Form */}
        <div style={{ 
          background: theme.bgCard, 
          border: `1px solid ${theme.border}`, 
          borderRadius: '12px', 
          padding: '24px',
          height: 'fit-content',
          position: 'sticky',
          top: '88px'
        }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '16px', fontWeight: 600, color: theme.gold }}>New Setup Tag</h3>
          
          <form onSubmit={handleAddSetup} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Setup Name *
              </label>
              <input
                type="text"
                value={newSetupName}
                onChange={e => setNewSetupName(e.target.value)}
                placeholder="e.g. FVG Retracement"
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  background: theme.bgElevated,
                  border: `1px solid ${theme.border}`,
                  borderRadius: '8px',
                  color: theme.text,
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Description
              </label>
              <textarea
                value={newSetupDesc}
                onChange={e => setNewSetupDesc(e.target.value)}
                placeholder="Entry criteria, confluences, timeframe..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  background: theme.bgElevated,
                  border: `1px solid ${theme.border}`,
                  borderRadius: '8px',
                  color: theme.text,
                  fontSize: '14px',
                  outline: 'none',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: theme.textMuted, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Color Tag
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {colors.map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewSetupColor(color)}
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: color,
                      border: newSetupColor === color ? `3px solid ${theme.text}` : '3px solid transparent',
                      cursor: 'pointer',
                      boxShadow: newSetupColor === color ? `0 0 0 2px ${color}66` : 'none',
                      transition: 'all 0.2s'
                    }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              style={{
                width: '100%',
                padding: '12px',
                background: `linear-gradient(135deg, ${theme.gold}, ${theme.goldLight})`,
                border: 'none',
                borderRadius: '8px',
                color: '#0a0a0a',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                marginTop: '8px',
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={e => e.currentTarget.style.opacity = '1'}
            >
              Create Setup Tag
            </button>
          </form>
        </div>

        {/* Setup List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {setups.length === 0 ? (
            <div style={{
              background: theme.bgCard,
              border: `1px solid ${theme.border}`,
              borderRadius: '12px',
              padding: '48px',
              textAlign: 'center',
              color: theme.textMuted
            }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>◉</div>
              <h3 style={{ margin: '0 0 8px', color: theme.text }}>No Setup Tags Yet</h3>
              <p style={{ margin: 0, fontSize: '14px' }}>Create your first setup tag to start categorizing trades.</p>
            </div>
          ) : (
            setups.map(setup => {
              const stats = getSetupStats(setup.id);
              return (
                <div
                  key={setup.id}
                  style={{
                    background: theme.bgCard,
                    border: `1px solid ${theme.border}`,
                    borderRadius: '12px',
                    padding: '20px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '16px',
                    transition: 'border-color 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = theme.gold + '33'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = theme.border}
                >
                  <div style={{ display: 'flex', gap: '14px', flex: 1 }}>
                    <div style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      background: setup.color || theme.gold,
                      marginTop: '4px',
                      flexShrink: 0,
                      boxShadow: `0 0 8px ${setup.color || theme.gold}44`
                    }} />
                    
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                        <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: theme.text }}>
                          {setup.name}
                        </h4>
                        <span style={{
                          fontSize: '11px',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: theme.bgElevated,
                          color: theme.textMuted,
                          border: `1px solid ${theme.border}`
                        }}>
                          {stats.count} trades
                        </span>
                      </div>
                      
                      {setup.description && (
                        <p style={{ margin: '0 0 12px', fontSize: '13px', color: theme.textSecondary, lineHeight: 1.5 }}>
                          {setup.description}
                        </p>
                      )}
                      
                      <div style={{ display: 'flex', gap: '20px', fontSize: '13px' }}>
                        <div>
                          <span style={{ color: theme.textMuted }}>Win Rate: </span>
                          <span style={{ 
                            color: stats.winRate >= 50 ? theme.success : theme.danger,
                            fontWeight: 600 
                          }}>
                            {stats.winRate.toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span style={{ color: theme.textMuted }}>Total P&L: </span>
                          <span style={{ 
                            color: stats.totalPnL >= 0 ? theme.success : theme.danger,
                            fontWeight: 600 
                          }}>
                            {stats.totalPnL >= 0 ? '+' : ''}${stats.totalPnL.toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: theme.textMuted }}>Avg: </span>
                          <span style={{ color: theme.textSecondary, fontWeight: 500 }}>
                            ${stats.avgPnL.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {deleteConfirm === setup.id ? (
                      <>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          style={{
                            padding: '6px 12px',
                            background: 'transparent',
                            border: `1px solid ${theme.border}`,
                            borderRadius: '6px',
                            color: theme.textSecondary,
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={async () => {
                            await deleteSetup(setup.id);
                            setDeleteConfirm(null);
                          }}
                          style={{
                            padding: '6px 12px',
                            background: theme.danger + '15',
                            border: `1px solid ${theme.danger}44`,
                            borderRadius: '6px',
                            color: theme.danger,
                            fontSize: '12px',
                            cursor: 'pointer',
                            fontWeight: 500
                          }}
                        >
                          Confirm
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(setup.id)}
                        style={{
                          padding: '6px 12px',
                          background: 'transparent',
                          border: 'none',
                          color: theme.textMuted,
                          fontSize: '12px',
                          cursor: 'pointer',
                          borderRadius: '6px',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.color = theme.danger;
                          e.currentTarget.style.background = theme.danger + '10';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.color = theme.textMuted;
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <style>{`
        input:focus, textarea:focus {
          border-color: #d4af37 !important;
          box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.15) !important;
        }
        @media (max-width: 768px) {
          .setup-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};

export default SetupTagging;
