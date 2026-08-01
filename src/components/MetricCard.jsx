import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { fmtCurrency, fmtPercent } from '../utils/helpers';

export default function MetricCard({ title, value, subtitle, type = 'neutral', prefix = '', suffix = '', decimals = 2, icon: Icon }) {
  const colorClass = type === 'profit' ? 'text-trade-profit' : type === 'loss' ? 'text-trade-loss' : 'text-khoiban-text';
  const bgClass = type === 'profit' ? 'bg-trade-profit/5 border-trade-profit/20' : type === 'loss' ? 'bg-trade-loss/5 border-trade-loss/20' : 'bg-khoiban-surface border-khoiban-border';

  const formatValue = () => {
    if (typeof value === 'number') {
      if (prefix === '$') return fmtCurrency(value);
      if (suffix === '%') return fmtPercent(value, decimals);
      if (suffix === 'R') return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}R`;
      return value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }
    return value;
  };

  return (
    <div className={`rounded-xl border p-4 md:p-5 ${bgClass} transition-all hover:shadow-lg hover:shadow-khoiban-gold/5`}>
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium text-khoiban-muted uppercase tracking-wider">{title}</p>
        {Icon && <Icon className={`w-4 h-4 ${colorClass} opacity-60`} />}
      </div>
      <p className={`text-2xl md:text-3xl font-bold font-mono ${colorClass}`}>
        {formatValue()}
      </p>
      {subtitle && (
        <p className="text-xs text-khoiban-muted mt-1">{subtitle}</p>
      )}
    </div>
  );
}
