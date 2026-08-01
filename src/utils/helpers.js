import { format, parseISO, differenceInSeconds } from 'date-fns';

export const fmtCurrency = (val, currency = '$') => {
  if (val === null || val === undefined) return `${currency}0.00`;
  const num = Number(val);
  const sign = num < 0 ? '-' : '';
  return `${sign}${currency}${Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const fmtPercent = (val, decimals = 1) => {
  if (val === null || val === undefined || !isFinite(val)) return '0.0%';
  return `${val >= 0 ? '+' : ''}${val.toFixed(decimals)}%`;
};

export const fmtDate = (d, pattern = 'MMM dd, yyyy HH:mm') => {
  if (!d) return '-';
  try {
    const date = typeof d === 'string' ? parseISO(d) : d;
    return format(date, pattern);
  } catch {
    return '-';
  }
};

export const fmtDuration = (seconds) => {
  if (!seconds || seconds < 0) return '0s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

export const calculateTradeDuration = (openDate, closeDate) => {
  if (!openDate || !closeDate) return 0;
  try {
    return differenceInSeconds(parseISO(closeDate), parseISO(openDate));
  } catch {
    return 0;
  }
};

export const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const debounce = (fn, ms = 300) => {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
};

export const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

export const exportToJSON = (data, filename = 'khoiban-export.json') => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const importFromJSON = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      resolve(JSON.parse(e.target.result));
    } catch (err) {
      reject(err);
    }
  };
  reader.onerror = reject;
  reader.readAsText(file);
});
