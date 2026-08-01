import React, { useState } from 'react';
import { useDB } from '../context/DBContext';

const theme = {
  bg: '#0a0a0a', bgElevated: '#111111', bgCard: '#141414', border: '#2a2a2a',
  gold: '#d4af37', text: '#e0e0e0', textMuted: '#888888', textSecondary: '#a0a0a0',
  success: '#22c55e', danger: '#ef4444'
};

const TYPES = [
  { key: 'deposit', label: 'Deposit', color: theme.success },
  { key: 'withdrawal', label: 'Withdrawal', color: theme.danger },
  { key: 'payout', label: 'Payout', color: theme.gold },
  { key: 'fee', label: 'Fee', color: theme.textMuted }
];

const CapitalLedger = () => {
  const { currentAccount, ledger, addLedgerEntry, deleteLedgerEntry } = useDB();
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState('deposit');
  const [formAmount, setFormAmount] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formNote, setFormNote] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formAmount || !currentAccount) return;
    await addLedgerEntry({
      type: formType,
      amount: parseFloat(formAmount),
      date: formDate,
      note: formNote.trim()
    });
    setFormAmount('');
    setFormNote('');
    setShowForm(false);
  };

  const runningBalance = React.useMemo(() => {
    let bal = parseFloat(currentAccount?.balance || 0);
    // Reverse to chronological for running calc, then reverse back
    const chronological = [...ledger].reverse();
    const withBal = chronological.map(entry => {
      const amt = parseFloat(entry.amount) || 0;
      if (entry.type === 'deposit') bal += amt;
      else if (entry.type === 'withdrawal' || entry.type === 'payout' || entry.type === 'fee') bal -= amt;
      return { ...entry, balanceAfter: bal };
    });
    return withBal.reverse();
  }, [ledger, currentAccount]);

  const totals = React.useMemo(() => {
    return ledger.reduce((acc, entry) => {
      const amt = parseFloat(entry.amount) || 0;
      if (entry.type === 'deposit') acc.deposits += amt;
      else if (entry.type === 'withdrawal') acc.withdrawals += amt;
      else if (entry.type === 'payout') acc.payouts += amt;
      else if (entry.type === 'fee') acc.fees += amt;
      return acc;
    }, { deposits: 0, withdrawals: 0, payouts: 0, fees: 0 });
  }, [ledger]);

  if (!currentAccount) {
    return <div style={{ padding: '48px 24px', textAlign: 'center', color: theme.textMuted }}><h2>Select an account to view ledger</h2></div>;
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: 600 }}>Capital Ledger</h1>
          <p style={{ margin: 0, color: theme.textMuted, fontSize: '14px' }}>Deposits, withdrawals, payouts, and fees.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{
          padding: '10px 18px', background: `linear-gradient(135deg, ${theme.gold}, #b8941f)`, border: 'none',
          borderRadius: '8px', color: '#0a0a0a', fontWeight: 600, cursor: 'pointer', fontSize: '13px'
        }}>
          {showForm ? 'Cancel' : '+ Add Entry'}
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '24px' }}>
        {[
          { label: 'Deposits', value: totals.deposits, color: theme.success },
          { label: 'Withdrawals', value: totals.withdrawals, color: theme.danger },
          { label: 'Payouts', value: totals.payouts, color: theme.gold },
          { label: 'Fees', value: totals.fees, color: theme.textMuted }
        ].map(item => (
          <div key={item.label} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{item.label}</div>
            <div style={{ fontSize: '20px', fontWeight: 700, color: item.color, marginTop: '4px' }}>${item.value.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
          </div>
        ))}
      </div>

      {/* Add Form */}
      {showForm && (
        <form onSubmit={handleSubmit} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px', marginBottom: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase' }}>Type</label>
            <select value={formType} onChange={e => setFormType(e.target.value)} style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }}>
              {TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase' }}>Amount ($)</label>
            <input type="number" step="0.01" value={formAmount} onChange={e => setFormAmount(e.target.value)} required
              style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase' }}>Date</label>
            <input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} required
              style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '5px', textTransform: 'uppercase' }}>Note</label>
            <input type="text" value={formNote} onChange={e => setFormNote(e.target.value)} placeholder="Optional"
              style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" style={{ padding: '10px 24px', background: theme.success, border: 'none', borderRadius: '8px', color: '#0a0a0a', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}>Save Entry</button>
          </div>
        </form>
      )}

      {/* Ledger Table */}
      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr 120px 140px 50px', padding: '12px 16px', borderBottom: `1px solid ${theme.border}`, fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
          <div>Date</div>
          <div>Note</div>
          <div style={{ textAlign: 'right' }}>Amount</div>
          <div style={{ textAlign: 'right' }}>Balance</div>
          <div></div>
        </div>
        {runningBalance.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: theme.textMuted, fontSize: '14px' }}>No ledger entries yet.</div>
        ) : (
          runningBalance.map(entry => {
            const typeConfig = TYPES.find(t => t.key === entry.type) || TYPES[0];
            return (
              <div key={entry.id} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 120px 140px 50px', padding: '12px 16px', borderBottom: `1px solid ${theme.border}`, alignItems: 'center', fontSize: '13px' }}>
                <div style={{ color: theme.textSecondary }}>{entry.date}</div>
                <div style={{ color: theme.text, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: typeConfig.color }} />
                  <span>{entry.note || typeConfig.label}</span>
                </div>
                <div style={{ textAlign: 'right', fontWeight: 600, color: typeConfig.color }}>
                  {entry.type === 'deposit' ? '+' : '-'}${parseFloat(entry.amount).toFixed(2)}
                </div>
                <div style={{ textAlign: 'right', color: theme.textSecondary, fontFamily: 'monospace' }}>
                  ${entry.balanceAfter.toLocaleString(undefined, {minimumFractionDigits: 2})}
                </div>
                <div style={{ textAlign: 'center' }}>
                  <button onClick={() => deleteLedgerEntry(entry.id)} style={{ background: 'none', border: 'none', color: theme.textMuted, cursor: 'pointer', fontSize: '16px' }}>🗑</button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default CapitalLedger;
