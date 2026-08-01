import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useDB } from '../context/DBContext';
import { exportAllData, importAllData } from '../utils/backupRestore';
import MT5SyncModal from './MT5SyncModal';
import AddTradeModal from './AddTradeModal';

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
  hover: 'rgba(212, 175, 55, 0.08)'
};

const NAV_GROUPS = [
  {
    label: 'Analytics',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: '◈' },
      { path: '/calendar', label: 'Calendar', icon: '◫' },
      { path: '/heatmap', label: 'Heatmap', icon: '▣' },
      { path: '/setups', label: 'Setups', icon: '◉' },
    ]
  },
  {
    label: 'Risk & Prop',
    items: [
      { path: '/risk', label: 'Risk Shield', icon: '◭' },
      { path: '/propfirm', label: 'Prop Tracker', icon: '◬' },
      { path: '/ledger', label: 'Ledger', icon: '◊' },
      { path: '/calculator', label: 'Lot Calc', icon: '◯' },
    ]
  }
];

// ── Inline delete button component ──
const AccountDeleteButton = ({ account, onDeleted }) => {
  const { deleteAccount, currentAccount, switchAccount, accounts } = useDB();
  const [confirming, setConfirming] = useState(false);

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }

    const isActive = currentAccount?.id === account.id;
    await deleteAccount(account.id);

    if (isActive && accounts.length > 1) {
      const remaining = accounts.filter(a => a.id !== account.id);
      switchAccount(remaining[0]);
    }

    onDeleted();
  };

  return (
    <button
      onClick={handleDelete}
      style={{
        background: 'none', border: 'none',
        color: confirming ? theme.danger : theme.textMuted,
        fontSize: '12px', cursor: 'pointer', padding: '4px 8px',
        borderRadius: '4px', fontWeight: confirming ? 700 : 400,
        transition: 'color 0.2s'
      }}
      title={confirming ? 'Click again to confirm' : 'Delete account'}
    >
      {confirming ? 'Sure?' : '🗑'}
    </button>
  );
};

const Layout = () => {
  const { accounts, currentAccount, switchAccount, refreshAll, addAccount } = useDB();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showMT5Sync, setShowMT5Sync] = useState(false);
  const [showAddTrade, setShowAddTrade] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountBroker, setNewAccountBroker] = useState('');
  const [newAccountBalance, setNewAccountBalance] = useState('');
  const location = useLocation();
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddAccount = async (e) => {
    e.preventDefault();
    if (!newAccountName.trim()) return;
    
    await addAccount({
      name: newAccountName.trim(),
      broker: newAccountBroker.trim() || 'Unknown',
      balance: parseFloat(newAccountBalance) || 0,
      currency: 'USD'
    });
    
    setNewAccountName('');
    setNewAccountBroker('');
    setNewAccountBalance('');
    setShowAddAccount(false);
  };

  const handleExport = async () => {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `khoiban-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await importAllData(data);
      await refreshAll();
      alert('Data restored successfully.');
    } catch (err) {
      alert('Import failed: ' + err.message);
    }
    e.target.value = '';
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, color: theme.text, fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif" }}>
      {/* Top Navbar */}
      <nav style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '64px',
        background: `${theme.bgElevated}ee`,
        backdropFilter: 'blur(12px)',
        borderBottom: `1px solid ${theme.border}`,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px'
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            background: `linear-gradient(135deg, ${theme.goldDark}, ${theme.gold})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            color: theme.bg,
            fontSize: '18px'
          }}>
            K
          </div>
          <span style={{ fontSize: '18px', fontWeight: 600, letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>
            Khoiban <span style={{ color: theme.gold }}>Trade Hub</span>
          </span>
        </div>

        {/* Desktop Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflowX: 'auto', margin: '0 16px' }} className="desktop-nav">
          {NAV_GROUPS.map(group => (
            <React.Fragment key={group.label}>
              {group.items.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    color: isActive(item.path) ? theme.gold : theme.textSecondary,
                    background: isActive(item.path) ? 'rgba(212, 175, 55, 0.1)' : 'transparent',
                    fontSize: '13px',
                    fontWeight: 500,
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    border: isActive(item.path) ? `1px solid ${theme.gold}33` : '1px solid transparent',
                    whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={e => { if (!isActive(item.path)) e.currentTarget.style.background = theme.hover; }}
                  onMouseLeave={e => { if (!isActive(item.path)) e.currentTarget.style.background = 'transparent'; }}
                >
                  <span style={{ fontSize: '11px' }}>{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </React.Fragment>
          ))}
        </div>

        {/* Right Section */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} className="backup-controls">
            <button onClick={handleExport} style={{
              padding: '5px 10px', background: 'transparent', border: `1px solid ${theme.border}`,
              color: theme.textSecondary, borderRadius: '6px', fontSize: '11px', cursor: 'pointer'
            }}>Export</button>
            <label style={{
              padding: '5px 10px', background: 'transparent', border: `1px solid ${theme.border}`,
              color: theme.textSecondary, borderRadius: '6px', fontSize: '11px', cursor: 'pointer', display: 'inline-block'
            }}>
              Import
              <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
            </label>
            <button
              onClick={() => setShowAddTrade(true)}
              style={{
                padding: '5px 10px', background: `linear-gradient(135deg, ${theme.goldDark}, ${theme.gold})`,
                border: 'none', color: '#0a0a0a', borderRadius: '6px', fontSize: '11px',
                fontWeight: 700, cursor: 'pointer'
              }}
            >
              + Add Trade
            </button>
            <button
              onClick={() => setShowMT5Sync(true)}
              style={{
                padding: '5px 10px', background: 'transparent', border: `1px solid ${theme.border}`,
                color: theme.textSecondary, borderRadius: '6px', fontSize: '11px', cursor: 'pointer'
              }}
            >
              MT5 Sync
            </button>
          </div>

          {/* Account Switcher */}
          <div style={{ position: 'relative' }} ref={accountMenuRef}>
            <button onClick={() => setAccountMenuOpen(!accountMenuOpen)} style={{
              display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 14px',
              background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px',
              color: theme.text, cursor: 'pointer', fontSize: '13px', fontWeight: 500
            }}>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: theme.gold }} />
              {currentAccount ? currentAccount.name : 'Account'}
              <span style={{ fontSize: '9px', color: theme.textMuted }}>▼</span>
            </button>

            {accountMenuOpen && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 6px)', right: 0, width: '280px',
                background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '12px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.6)', overflow: 'hidden', zIndex: 200
              }}>
                <div style={{ padding: '10px 14px', borderBottom: `1px solid ${theme.border}` }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', color: theme.textMuted, fontWeight: 600 }}>
                    Trading Accounts
                  </span>
                </div>
                {accounts.map(account => (
                  <div key={account.id} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '10px 14px', borderBottom: `1px solid ${theme.border}`,
                    background: currentAccount?.id === account.id ? 'rgba(212, 175, 55, 0.08)' : 'transparent'
                  }}>
                    <button onClick={() => { switchAccount(account); setAccountMenuOpen(false); }}
                      style={{
                        flex: 1, background: 'none', border: 'none', color: theme.text,
                        textAlign: 'left', cursor: 'pointer', padding: 0
                      }}>
                      <div style={{ fontSize: '13px', fontWeight: 500 }}>{account.name}</div>
                      <div style={{ fontSize: '11px', color: theme.textMuted }}>{account.broker} • ${parseFloat(account.balance).toLocaleString()}</div>
                    </button>
                    <AccountDeleteButton account={account} onDeleted={() => setAccountMenuOpen(false)} />
                  </div>
                ))}
                <button onClick={() => { setAccountMenuOpen(false); setShowAddAccount(true); }}
                  style={{ width: '100%', padding: '10px 14px', background: 'transparent', border: 'none', color: theme.gold, textAlign: 'left', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>
                  + Add New Account
                </button>
              </div>
            )}
          </div>

          <button className="mobile-menu-btn" onClick={() => setMobileOpen(!mobileOpen)} style={{
            display: 'none', background: 'none', border: 'none', color: theme.text, fontSize: '22px', cursor: 'pointer'
          }}>
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div style={{
          position: 'fixed', top: '64px', left: 0, right: 0, bottom: 0,
          background: `${theme.bgElevated}fa`, backdropFilter: 'blur(16px)', zIndex: 99,
          padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto'
        }} className="mobile-drawer">
          {NAV_GROUPS.map(group => (
            <div key={group.label}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', color: theme.textMuted, marginBottom: '8px', fontWeight: 600 }}>
                {group.label}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {group.items.map(item => (
                  <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)} style={{
                    padding: '12px 14px', borderRadius: '8px', textDecoration: 'none',
                    color: isActive(item.path) ? theme.gold : theme.text,
                    background: isActive(item.path) ? 'rgba(212, 175, 55, 0.1)' : theme.bgCard,
                    fontSize: '15px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '10px',
                    border: `1px solid ${isActive(item.path) ? theme.gold + '44' : theme.border}`
                  }}>
                    <span style={{ fontSize: '18px' }}>{item.icon}</span>
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: `1px solid ${theme.border}`, display: 'flex', gap: '8px' }}>
            <button onClick={() => { handleExport(); setMobileOpen(false); }} style={{
              flex: 1, padding: '12px', background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: '8px', color: theme.textSecondary, fontSize: '13px', cursor: 'pointer'
            }}>Export</button>
            <label style={{
              flex: 1, padding: '12px', background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: '8px', color: theme.textSecondary, fontSize: '13px', cursor: 'pointer',
              display: 'block', textAlign: 'center'
            }}>
              Import
              <input type="file" accept=".json" onChange={(e) => { handleImport(e); setMobileOpen(false); }} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      )}

      {/* Add Account Modal */}
      {showAddAccount && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: '24px' }}>
          <div style={{ background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '400px' }}>
            <h2 style={{ margin: '0 0 20px', fontSize: '18px', color: theme.gold }}>New Trading Account</h2>
            <form onSubmit={handleAddAccount} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Account Name</label>
                <input type="text" value={newAccountName} onChange={e => setNewAccountName(e.target.value)} placeholder="Prop Firm Challenge" required
                  style={{ width: '100%', padding: '10px 12px', background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', color: theme.text, fontSize: '14px', outline: 'none' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Broker</label>
                <input type="text" value={newAccountBroker} onChange={e => setNewAccountBroker(e.target.value)} placeholder="FTMO, Topstep"
                  style={{ width: '100%', padding: '10px 12px', background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', color: theme.text, fontSize: '14px', outline: 'none' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Starting Balance</label>
                <input type="number" value={newAccountBalance} onChange={e => setNewAccountBalance(e.target.value)} placeholder="50000"
                  style={{ width: '100%', padding: '10px 12px', background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '8px', color: theme.text, fontSize: '14px', outline: 'none' }} />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowAddAccount(false)} style={{ flex: 1, padding: '10px', background: 'transparent', border: `1px solid ${theme.border}`, borderRadius: '8px', color: theme.textSecondary, cursor: 'pointer', fontSize: '13px' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '10px', background: `linear-gradient(135deg, ${theme.goldDark}, ${theme.gold})`, border: 'none', borderRadius: '8px', color: '#0a0a0a', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Trade Modal */}
      {showAddTrade && <AddTradeModal onClose={() => setShowAddTrade(false)} />}

      {/* MT5 Sync Modal */}
      {showMT5Sync && (
        <MT5SyncModal
          onClose={() => setShowMT5Sync(false)}
          onSyncComplete={(trades) => {
            console.log('Received trades:', trades);
          }}
        />
      )}

      {/* Main Content */}
      <main style={{ paddingTop: '64px', minHeight: '100vh' }}>
        <Outlet />
      </main>

      <style>{`
        @media (max-width: 900px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: block !important; }
          .backup-controls { display: none !important; }
        }
        @media (min-width: 901px) {
          .mobile-drawer { display: none !important; }
        }
        input:focus { border-color: #d4af37 !important; box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.15) !important; }
      `}</style>
    </div>
  );
};

export default Layout;
