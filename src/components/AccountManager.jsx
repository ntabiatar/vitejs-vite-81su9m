import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3, Wallet, Building2, TrendingUp, AlertCircle } from 'lucide-react';
import { getAllItems, addItem, updateItem, deleteItem } from '../db';

const ACCOUNT_TYPES = ['Personal', 'Prop Firm', 'Funded', 'Demo'];

export default function AccountManager() {
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({ name: '', broker: '', type: 'Personal', balance: '', currency: 'USD', note: '' });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { loadAccounts(); }, []);

  const loadAccounts = async () => {
    const data = await getAllItems('accounts');
    setAccounts(data.sort((a, b) => b.balance - a.balance));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, balance: parseFloat(form.balance) || 0, updatedAt: Date.now() };
    if (editingId) {
      await updateItem('accounts', { ...payload, id: editingId });
    } else {
      await addItem('accounts', { ...payload, createdAt: Date.now() });
    }
    setForm({ name: '', broker: '', type: 'Personal', balance: '', currency: 'USD', note: '' });
    setEditingId(null);
    setShowForm(false);
    loadAccounts();
  };

  const handleEdit = (acc) => {
    setForm({ name: acc.name, broker: acc.broker, type: acc.type, balance: acc.balance, currency: acc.currency, note: acc.note || '' });
    setEditingId(acc.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this account and all associated trade references?')) return;
    await deleteItem('accounts', id);
    loadAccounts();
  };

  const totalBalance = accounts.reduce((sum, a) => sum + (a.balance || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Wallet className="w-6 h-6 text-amber-400" /> Account Manager
        </h2>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); setForm({ name: '', broker: '', type: 'Personal', balance: '', currency: 'USD', note: '' }); }}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : 'Add Account'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-slate-800 border border-slate-700 rounded-xl p-6 space-y-4 shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Account Name</label>
              <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 outline-none" placeholder="Main FTMO" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Broker / Prop Firm</label>
              <input required value={form.broker} onChange={e => setForm({...form, broker: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 outline-none" placeholder="FTMO, Oanda..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Type</label>
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 outline-none">
                {ACCOUNT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Balance</label>
              <input type="number" step="0.01" required value={form.balance} onChange={e => setForm({...form, balance: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 outline-none" placeholder="50000" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Currency</label>
              <input value={form.currency} onChange={e => setForm({...form, currency: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 outline-none" placeholder="USD" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Note</label>
              <input value={form.note} onChange={e => setForm({...form, note: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 outline-none" placeholder="Phase 1, 10% target..." />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-6 py-2 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-lg transition-colors">
              {editingId ? 'Update Account' : 'Create Account'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map(acc => (
          <div key={acc.id} className="bg-slate-800 border border-slate-700 rounded-xl p-5 hover:border-amber-500/50 transition-colors group relative">
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-500/10 rounded-lg">
                  <Building2 className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100">{acc.name}</h3>
                  <p className="text-xs text-slate-400">{acc.broker} • {acc.type}</p>
                </div>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => handleEdit(acc)} className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-amber-400"><Edit3 className="w-4 h-4" /></button>
                <button onClick={() => handleDelete(acc.id)} className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex items-end gap-2 mb-2">
              <span className="text-2xl font-bold text-amber-400">${acc.balance?.toLocaleString()}</span>
              <span className="text-sm text-slate-500 mb-1">{acc.currency}</span>
            </div>
            {acc.note && <p className="text-xs text-slate-500 bg-slate-900/50 rounded px-2 py-1 inline-block">{acc.note}</p>}
          </div>
        ))}

        <div className="bg-slate-800/50 border border-dashed border-slate-700 rounded-xl p-5 flex flex-col items-center justify-center text-slate-500">
          <TrendingUp className="w-8 h-8 mb-2 text-slate-600" />
          <p className="font-semibold">Total AUM</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">${totalBalance.toLocaleString()}</p>
        </div>
      </div>

      {accounts.length === 0 && !showForm && (
        <div className="text-center py-12 text-slate-500">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <p>No accounts found. Add your first trading account to get started.</p>
        </div>
      )}
    </div>
  );
}
