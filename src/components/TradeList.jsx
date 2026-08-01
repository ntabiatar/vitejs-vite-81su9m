import { useState } from 'react';
import { Plus, Search, Filter, ArrowUpDown, Trash2, Copy, Eye, X } from 'lucide-react';
import { fmtCurrency, fmtDate, fmtDuration } from '../utils/helpers';
import { calculateTradeDuration } from '../utils/helpers';

export default function TradeList({ trades, filteredTrades, filter, setFilter, onAdd, onEdit, onDelete, onDuplicate }) {
  const [sortConfig, setSortConfig] = useState({ key: 'closeDate', direction: 'desc' });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const sortedTrades = [...filteredTrades].sort((a, b) => {
    const aVal = a[sortConfig.key] || 0;
    const bVal = b[sortConfig.key] || 0;
    if (sortConfig.direction === 'asc') return aVal > bVal ? 1 : -1;
    return aVal < bVal ? 1 : -1;
  });

  const searchedTrades = sortedTrades.filter(t =>
    !searchQuery ||
    t.symbol?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.setup?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.notes?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = async (id) => {
    if (deleteConfirm === id) {
      await onDelete(id);
      setDeleteConfirm(null);
    } else {
      setDeleteConfirm(id);
      setTimeout(() => setDeleteConfirm(null), 3000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-khoiban-text">Trades</h2>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-khoiban-gold text-khoiban-bg font-semibold text-sm rounded-lg hover:bg-khoiban-gold/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Trade</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-khoiban-surface rounded-xl border border-khoiban-border p-3 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-khoiban-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search trades..."
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg pl-9 pr-3 py-2.5 text-sm text-khoiban-text placeholder-khoiban-muted/50 focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-3 py-2.5 rounded-lg border transition-colors ${showFilters ? 'bg-khoiban-gold/10 border-khoiban-gold/30 text-khoiban-gold' : 'bg-khoiban-bg border-khoiban-border text-khoiban-muted'}`}
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-khoiban-border">
            <select
              value={filter.status}
              onChange={e => setFilter(p => ({ ...p, status: e.target.value }))}
              className="bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2 text-xs text-khoiban-text"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
            <input
              type="text"
              value={filter.symbol}
              onChange={e => setFilter(p => ({ ...p, symbol: e.target.value }))}
              placeholder="Symbol filter"
              className="bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2 text-xs text-khoiban-text placeholder-khoiban-muted/50"
            />
            <input
              type="date"
              value={filter.dateFrom}
              onChange={e => setFilter(p => ({ ...p, dateFrom: e.target.value }))}
              className="bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2 text-xs text-khoiban-text"
            />
            <input
              type="date"
              value={filter.dateTo}
              onChange={e => setFilter(p => ({ ...p, dateTo: e.target.value }))}
              className="bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2 text-xs text-khoiban-text"
            />
          </div>
        )}
      </div>

      {/* Trade Count */}
      <p className="text-xs text-khoiban-muted">
        Showing {searchedTrades.length} of {trades.length} trades
      </p>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {searchedTrades.map(trade => (
          <div key={trade.id} className="bg-khoiban-surface rounded-xl border border-khoiban-border p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-khoiban-text">{trade.symbol}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  trade.direction === 'long' ? 'bg-trade-profit/10 text-trade-profit' : 'bg-trade-loss/10 text-trade-loss'
                }`}>
                  {trade.direction?.toUpperCase()}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  trade.status === 'open' ? 'bg-khoiban-blue/10 text-khoiban-blue' : 'bg-khoiban-muted/10 text-khoiban-muted'
                }`}>
                  {trade.status}
                </span>
              </div>
              <span className={`text-sm font-bold font-mono ${trade.pnl > 0 ? 'text-trade-profit' : trade.pnl < 0 ? 'text-trade-loss' : 'text-khoiban-muted'}`}>
                {fmtCurrency(trade.pnl)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-khoiban-muted mb-3">
              <div>Entry: {trade.entryPrice}</div>
              <div>Exit: {trade.exitPrice || '-'}</div>
              <div>Size: {trade.size}</div>
              <div>{fmtDate(trade.closeDate || trade.openDate, 'MMM dd')}</div>
            </div>
            {trade.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-3">
                {trade.tags.map(tag => (
                  <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-khoiban-bg border border-khoiban-border text-khoiban-muted">
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => onEdit(trade.id)} className="flex-1 py-2 text-xs font-medium text-khoiban-gold bg-khoiban-gold/10 rounded-lg">
                Edit
              </button>
              <button onClick={() => onDuplicate(trade.id)} className="p-2 text-khoiban-muted hover:text-khoiban-text bg-khoiban-bg rounded-lg">
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => handleDelete(trade.id)} className={`p-2 rounded-lg transition-colors ${deleteConfirm === trade.id ? 'bg-trade-loss text-white' : 'text-trade-loss hover:bg-trade-loss/10 bg-khoiban-bg'}`}>
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-khoiban-surface rounded-xl border border-khoiban-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-khoiban-border bg-khoiban-bg/50">
                {[
                  { key: 'symbol', label: 'Symbol' },
                  { key: 'direction', label: 'Dir' },
                  { key: 'status', label: 'Status' },
                  { key: 'entryPrice', label: 'Entry' },
                  { key: 'exitPrice', label: 'Exit' },
                  { key: 'size', label: 'Size' },
                  { key: 'pnl', label: 'P&L' },
                  { key: 'closeDate', label: 'Date' },
                  { key: 'setup', label: 'Setup' },
                ].map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className="px-4 py-3 text-left text-xs font-medium text-khoiban-muted uppercase tracking-wider cursor-pointer hover:text-khoiban-text transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      <ArrowUpDown className="w-3 h-3 opacity-40" />
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3 text-right text-xs font-medium text-khoiban-muted uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {searchedTrades.map(trade => (
                <tr key={trade.id} className="border-b border-khoiban-border/50 hover:bg-khoiban-bg/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-sm font-semibold text-khoiban-text">{trade.symbol}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      trade.direction === 'long' ? 'bg-trade-profit/10 text-trade-profit' : 'bg-trade-loss/10 text-trade-loss'
                    }`}>
                      {trade.direction?.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      trade.status === 'open' ? 'bg-khoiban-blue/10 text-khoiban-blue' : 'bg-khoiban-muted/10 text-khoiban-muted'
                    }`}>
                      {trade.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-khoiban-text">{trade.entryPrice}</td>
                  <td className="px-4 py-3 text-sm font-mono text-khoiban-text">{trade.exitPrice || '-'}</td>
                  <td className="px-4 py-3 text-sm text-khoiban-muted">{trade.size}</td>
                  <td className="px-4 py-3">
                    <span className={`text-sm font-mono font-bold ${trade.pnl > 0 ? 'text-trade-profit' : trade.pnl < 0 ? 'text-trade-loss' : 'text-khoiban-muted'}`}>
                      {fmtCurrency(trade.pnl)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-khoiban-muted">
                    {fmtDate(trade.closeDate || trade.openDate, 'MMM dd, HH:mm')}
                  </td>
                  <td className="px-4 py-3">
                    {trade.setup && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-khoiban-gold/10 text-khoiban-gold border border-khoiban-gold/20">
                        {trade.setup}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => onEdit(trade.id)} className="p-1.5 text-khoiban-muted hover:text-khoiban-gold rounded-lg hover:bg-khoiban-gold/10 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => onDuplicate(trade.id)} className="p-1.5 text-khoiban-muted hover:text-khoiban-text rounded-lg hover:bg-khoiban-bg transition-colors">
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(trade.id)}
                        className={`p-1.5 rounded-lg transition-colors ${deleteConfirm === trade.id ? 'bg-trade-loss text-white' : 'text-trade-loss hover:bg-trade-loss/10'}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {searchedTrades.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-khoiban-muted text-sm">No trades match your filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
