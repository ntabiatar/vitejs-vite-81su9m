import React, { useState } from 'react';
import { useDB } from '../context/DBContext';

const theme = {
  bg: '#0a0a0a', bgElevated: '#111111', bgCard: '#141414', border: '#2a2a2a',
  gold: '#d4af37', goldDark: '#b8941f', text: '#e0e0e0', textMuted: '#888888',
  textSecondary: '#a0a0a0', success: '#22c55e', danger: '#ef4444'
};

const MT5SyncModal = ({ onClose }) => {
  const { accounts, addAccount, addTrade, switchAccount } = useDB();
  const [form, setForm] = useState({ brokerName: '', server: '', loginId: '', password: '' });
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [syncedCount, setSyncedCount] = useState(0);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.server.trim() || !form.loginId.trim() || !form.password.trim()) {
      setStatus('error'); setMessage('Fill all required fields.'); return;
    }

    setStatus('loading'); setMessage('Connecting...');

    try {
      const res = await fetch('/api/sync-mt5', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          server: form.server.trim(),
          loginId: form.loginId.trim(),
          password: form.password,
          brokerName: form.brokerName.trim() || form.server.trim()
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `Server error ${res.status}`);

      const trades = data.trades || [];
      if (trades.length === 0) {
        setStatus('success'); setMessage('Sync complete — no closed trades found.'); return;
      }

      const accountName = `${form.brokerName || form.server} - ${form.loginId}`;
      const safeAccounts = Array.isArray(accounts) ? accounts : [];
      const existingAccount = safeAccounts.find(a => a && (
        a.name === accountName || (a.broker === form.server && a.mt5Login === form.loginId)
      ));

      let targetAccountId;
      let targetAccountObj;

      if (!existingAccount) {
        setMessage('Creating account...');
        targetAccountId = await addAccount({
          name: accountName,
          broker: form.brokerName || form.server,
          mt5Login: form.loginId,
          mt5Server: form.server,
          balance: parseFloat(data.balance) || 0,
          currency: data.currency || 'USD'
        });

        if (!targetAccountId) throw new Error('addAccount returned no ID');

        targetAccountObj = {
          id: targetAccountId,
          name: accountName,
          broker: form.brokerName || form.server,
          mt5Login: form.loginId,
          mt5Server: form.server,
          balance: parseFloat(data.balance) || 0,
          currency: data.currency || 'USD'
        };
      } else {
        targetAccountId = existingAccount.id;
        targetAccountObj = existingAccount;
      }

      if (typeof switchAccount === 'function') {
        switchAccount(targetAccountObj);
      }

      setMessage(`Saving ${trades.length} trades...`);
      let netPnL = 0, imported = 0, failCount = 0;

      for (const t of trades) {
        try {
          await addTrade({
            accountId: targetAccountId,
            ticket: String(t.ticket ?? t.id ?? `unknown-${Date.now()}-${Math.random()}`),
            pair: t.asset || t.symbol || 'UNKNOWN',
            symbol: t.asset || t.symbol || 'UNKNOWN',
            pnl: parseFloat(t.profit ?? t.pnl ?? 0),
            type: t.type || 'BUY',
            lots: parseFloat(t.lots ?? t.volume ?? 0),
            openPrice: parseFloat(t.openPrice ?? 0),
            closePrice: parseFloat(t.closePrice ?? 0),
            swap: parseFloat(t.swap ?? 0),
            commission: parseFloat(t.commission ?? 0),
            date: t.closeTime || t.openTime || new Date().toISOString(),
            openTime: t.openTime || t.closeTime,
            closeTime: t.closeTime || t.openTime,
            source: 'mt5-sync',
            setupTag: null
          });
          netPnL += parseFloat(t.profit ?? t.pnl ?? 0);
          imported++;
        } catch (err) {
          console.error('Trade save failed:', t.ticket, err);
          failCount++;
        }
      }

      setSyncedCount(imported);
      setStatus('success');
      let msg = `Synced ${imported} trade${imported !== 1 ? 's' : ''}`;
      if (failCount) msg += ` • ${failCount} failed`;
      msg += ` • Net P&L: ${netPnL >= 0 ? '+' : ''}$${netPnL.toFixed(2)}`;
      setMessage(msg);

    } catch (err) {
      console.error('Sync error:', err);
      setStatus('error');
      setMessage(err.message || 'Connection failed');
    }
  };

  const inputStyle = {
    width: '100%', padding: '11px 14px', borderRadius: '8px',
    border: `1px solid ${theme.border}`, background: theme.bgCard,
    color: theme.text, fontSize: '14px', outline: 'none', boxSizing: 'border-box'
  };
  const labelStyle = {
    display: 'block', fontSize: '11px', color: theme.textMuted,
    marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 300, display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', padding: '20px'
    }} onClick={e => { if (e.target === e.currentTarget && status !== 'loading') onClose(); }}>
      <div style={{
        width: '100%', maxWidth: '440px', background: theme.bgElevated,
        border: `1px solid ${theme.border}`, borderRadius: '16px',
        padding: '28px', boxShadow: '0 24px 80px rgba(0,0,0,0.9)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: theme.gold, fontWeight: 700 }}>Sync MT5 Account</h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: theme.textMuted }}>Import trades from MetaTrader 5</p>
          </div>
          {status !== 'loading' && (
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: theme.textMuted, fontSize: '22px', cursor: 'pointer', padding: '4px' }}>✕</button>
          )}
        </div>

        {status === 'success' ? (
          <div style={{ borderRadius: '12px', border: `1px solid ${theme.success}33`, background: `${theme.success}0d`, padding: '24px', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: `${theme.success}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '24px', color: theme.success }}>✓</div>
            <p style={{ color: theme.success, fontWeight: 700, margin: 0, fontSize: '16px' }}>Sync Successful</p>
            <p style={{ color: theme.textSecondary, fontSize: '13px', marginTop: '8px' }}>{message}</p>
            <button onClick={onClose} style={{ marginTop: '20px', padding: '11px 28px', borderRadius: '8px', border: 'none', background: `linear-gradient(135deg, ${theme.goldDark}, ${theme.gold})`, color: '#0a0a0a', fontWeight: 700, cursor: 'pointer', fontSize: '14px' }}>Done</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Broker Name</label>
              <input type="text" name="brokerName" placeholder="e.g. IC Markets" value={form.brokerName} onChange={handleChange} disabled={status === 'loading'} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>MT5 Server <span style={{ color: theme.danger }}>*</span></label>
              <input type="text" name="server" placeholder="e.g. ICMarketsSC-Demo" value={form.server} onChange={handleChange} disabled={status === 'loading'} required style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Login ID <span style={{ color: theme.danger }}>*</span></label>
              <input type="text" name="loginId" placeholder="e.g. 12345678" value={form.loginId} onChange={handleChange} disabled={status === 'loading'} required style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Investor Password <span style={{ color: theme.danger }}>*</span></label>
              <input type="password" name="password" placeholder="••••••••" value={form.password} onChange={handleChange} disabled={status === 'loading'} required style={inputStyle} />
            </div>

            {status === 'error' && (
              <div style={{ padding: '12px 14px', borderRadius: '8px', background: `${theme.danger}15`, border: `1px solid ${theme.danger}33`, color: theme.danger, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>⚠</span><span>{message}</span>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
              <button type="button" onClick={onClose} disabled={status === 'loading'} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: `1px solid ${theme.border}`, background: 'transparent', color: theme.textSecondary, fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>Cancel</button>
              <button type="submit" disabled={status === 'loading'} style={{ flex: 2, padding: '12px', borderRadius: '8px', border: 'none', background: status === 'loading' ? theme.border : `linear-gradient(135deg, ${theme.goldDark}, ${theme.gold})`, color: '#0a0a0a', fontWeight: 700, cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {status === 'loading' ? <><span style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid rgba(10,10,10,0.3)', borderTopColor: '#0a0a0a', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />{message || 'Syncing...'}</> : 'Sync Trades'}
              </button>
            </div>
          </form>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default MT5SyncModal;
