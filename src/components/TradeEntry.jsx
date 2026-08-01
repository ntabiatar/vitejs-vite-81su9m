import { useState, useRef, useEffect } from 'react';
import { X, Plus, Camera, Trash2, Save, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { db } from '../db/dexie';
import { fileToBase64, generateId } from '../utils/helpers';

const defaultTrade = {
  symbol: '',
  direction: 'long',
  status: 'closed',
  openDate: new Date().toISOString().slice(0, 16),
  closeDate: new Date().toISOString().slice(0, 16),
  entryPrice: '',
  exitPrice: '',
  size: '',
  stopLoss: '',
  takeProfit1: '',
  takeProfit2: '',
  takeProfit3: '',
  commission: '',
  swap: '',
  pnl: '',
  initialRisk: '',
  setup: '',
  mistake: '',
  tags: [],
  notes: '',
  mood: 'neutral',
  compliance: 5,
};

const defaultLeg = {
  id: '',
  type: 'entry',
  price: '',
  size: '',
  timestamp: new Date().toISOString().slice(0, 16),
};

const moods = [
  { value: 'confident', label: 'Confident', color: '#10B981' },
  { value: 'neutral', label: 'Neutral', color: '#94A3B8' },
  { value: 'anxious', label: 'Anxious', color: '#F59E0B' },
  { value: 'revenge', label: 'Revenge', color: '#EF4444' },
  { value: 'fomo', label: 'FOMO', color: '#8B5CF6' },
];

export default function TradeEntry({ tradeId, onSave, onCancel }) {
  const [trade, setTrade] = useState({ ...defaultTrade });
  const [legs, setLegs] = useState([{ ...defaultLeg, id: generateId() }]);
  const [screenshots, setScreenshots] = useState([]);
  const [tags, setTags] = useState([]);
  const [setups, setSetups] = useState([]);
  const [mistakes, setMistakes] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadMetadata();
    if (tradeId) loadTrade();
  }, [tradeId]);

  const loadMetadata = async () => {
    const [t, s, m] = await Promise.all([
      db.tags.toArray(),
      db.setups.toArray(),
      db.mistakes.toArray(),
    ]);
    setTags(t);
    setSetups(s);
    setMistakes(m);
  };

  const loadTrade = async () => {
    const t = await db.trades.get(tradeId);
    if (!t) return;
    setTrade({
      ...defaultTrade,
      ...t,
      openDate: t.openDate ? t.openDate.slice(0, 16) : '',
      closeDate: t.closeDate ? t.closeDate.slice(0, 16) : '',
      tags: t.tags || [],
    });
    const ls = await db.tradeLegs.where('tradeId').equals(tradeId).toArray();
    setLegs(ls.length > 0 ? ls.map(l => ({ ...l, timestamp: l.timestamp?.slice(0, 16) || '' })) : [{ ...defaultLeg, id: generateId() }]);
    const ss = await db.screenshots.where('tradeId').equals(tradeId).toArray();
    setScreenshots(ss);
  };

  const updateField = (field, value) => {
    setTrade(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const updateLeg = (index, field, value) => {
    setLegs(prev => prev.map((l, i) => i === index ? { ...l, [field]: value } : l));
  };

  const addLeg = () => {
    setLegs(prev => [...prev, { ...defaultLeg, id: generateId() }]);
  };

  const removeLeg = (index) => {
    if (legs.length <= 1) return;
    setLegs(prev => prev.filter((_, i) => i !== index));
  };

  const handleScreenshot = async (e) => {
    const files = Array.from(e.target.files);
    const newScreenshots = await Promise.all(
      files.map(async (file) => ({
        id: generateId(),
        blob: await fileToBase64(file),
        caption: '',
        timestamp: new Date().toISOString(),
      }))
    );
    setScreenshots(prev => [...prev, ...newScreenshots]);
  };

  const removeScreenshot = (id) => {
    setScreenshots(prev => prev.filter(s => s.id !== id));
  };

  const toggleTag = (tagName) => {
    setTrade(prev => ({
      ...prev,
      tags: prev.tags.includes(tagName)
        ? prev.tags.filter(t => t !== tagName)
        : [...prev.tags, tagName],
    }));
  };

  const validate = () => {
    const errs = {};
    if (!trade.symbol.trim()) errs.symbol = 'Symbol is required';
    if (!trade.openDate) errs.openDate = 'Open date is required';
    if (trade.status === 'closed' && !trade.closeDate) errs.closeDate = 'Close date is required for closed trades';
    if (!trade.entryPrice) errs.entryPrice = 'Entry price is required';
    if (trade.status === 'closed' && !trade.exitPrice) errs.exitPrice = 'Exit price required for closed trades';
    if (!trade.size) errs.size = 'Position size is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    const tradePayload = {
      ...trade,
      symbol: trade.symbol.toUpperCase(),
      entryPrice: Number(trade.entryPrice) || 0,
      exitPrice: Number(trade.exitPrice) || 0,
      size: Number(trade.size) || 0,
      stopLoss: Number(trade.stopLoss) || 0,
      takeProfit1: Number(trade.takeProfit1) || 0,
      takeProfit2: Number(trade.takeProfit2) || 0,
      takeProfit3: Number(trade.takeProfit3) || 0,
      commission: Number(trade.commission) || 0,
      swap: Number(trade.swap) || 0,
      pnl: Number(trade.pnl) || 0,
      initialRisk: Number(trade.initialRisk) || 0,
      openDate: trade.openDate ? new Date(trade.openDate).toISOString() : new Date().toISOString(),
      closeDate: trade.closeDate ? new Date(trade.closeDate).toISOString() : null,
    };

    if (tradePayload.status === 'closed' && tradePayload.pnl === 0 && tradePayload.exitPrice > 0) {
      const direction = tradePayload.direction === 'long' ? 1 : -1;
      tradePayload.pnl = (tradePayload.exitPrice - tradePayload.entryPrice) * tradePayload.size * direction;
    }

    const legsPayload = legs
      .filter(l => l.price && l.size)
      .map(l => ({
        ...l,
        price: Number(l.price),
        size: Number(l.size),
        timestamp: l.timestamp ? new Date(l.timestamp).toISOString() : new Date().toISOString(),
      }));

    const screenshotsPayload = screenshots.map(s => ({
      ...s,
      tradeId: tradeId || undefined,
    }));

    onSave({
      trade: tradePayload,
      legs: legsPayload,
      screenshots: screenshotsPayload,
    });
  };

  const autoCalculatePnL = () => {
    const entry = Number(trade.entryPrice) || 0;
    const exit = Number(trade.exitPrice) || 0;
    const size = Number(trade.size) || 0;
    if (entry > 0 && exit > 0 && size > 0) {
      const direction = trade.direction === 'long' ? 1 : -1;
      const rawPnL = (exit - entry) * size * direction;
      const fees = (Number(trade.commission) || 0) + (Number(trade.swap) || 0);
      updateField('pnl', (rawPnL - fees).toFixed(2));
    }
  };

  return (
    <div className="bg-khoiban-surface rounded-2xl border border-khoiban-border overflow-hidden">
      <div className="p-4 md:p-6 border-b border-khoiban-border flex items-center justify-between">
        <h3 className="text-lg font-bold text-khoiban-text">
          {tradeId ? 'Edit Trade' : 'New Trade'}
        </h3>
        <button onClick={onCancel} className="p-2 hover:bg-khoiban-border/30 rounded-lg transition-colors">
          <X className="w-5 h-5 text-khoiban-muted" />
        </button>
      </div>

      <div className="p-4 md:p-6 space-y-6 max-h-[80vh] overflow-y-auto">
        {/* Basic Info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="col-span-2 md:col-span-1">
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Symbol *</label>
            <input
              type="text"
              value={trade.symbol}
              onChange={e => updateField('symbol', e.target.value)}
              placeholder="EURUSD"
              className={`w-full bg-khoiban-bg border rounded-lg px-3 py-2.5 text-sm text-khoiban-text placeholder-khoiban-muted/50 focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 ${errors.symbol ? 'border-trade-loss' : 'border-khoiban-border'}`}
            />
            {errors.symbol && <p className="text-xs text-trade-loss mt-1">{errors.symbol}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Direction</label>
            <div className="flex bg-khoiban-bg border border-khoiban-border rounded-lg p-1">
              <button
                onClick={() => updateField('direction', 'long')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all ${trade.direction === 'long' ? 'bg-trade-profit text-white' : 'text-khoiban-muted'}`}
              >
                LONG
              </button>
              <button
                onClick={() => updateField('direction', 'short')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all ${trade.direction === 'short' ? 'bg-trade-loss text-white' : 'text-khoiban-muted'}`}
              >
                SHORT
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Status</label>
            <select
              value={trade.status}
              onChange={e => updateField('status', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            >
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Mood</label>
            <select
              value={trade.mood}
              onChange={e => updateField('mood', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            >
              {moods.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Open Date *</label>
            <input
              type="datetime-local"
              value={trade.openDate}
              onChange={e => updateField('openDate', e.target.value)}
              className={`w-full bg-khoiban-bg border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 ${errors.openDate ? 'border-trade-loss' : 'border-khoiban-border'}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Close Date {trade.status === 'closed' && '*'}</label>
            <input
              type="datetime-local"
              value={trade.closeDate}
              onChange={e => updateField('closeDate', e.target.value)}
              disabled={trade.status === 'open'}
              className={`w-full bg-khoiban-bg border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 disabled:opacity-40 ${errors.closeDate ? 'border-trade-loss' : 'border-khoiban-border'}`}
            />
          </div>
        </div>

        {/* Prices & Size */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Entry Price *</label>
            <input
              type="number"
              step="0.00001"
              value={trade.entryPrice}
              onChange={e => updateField('entryPrice', e.target.value)}
              className={`w-full bg-khoiban-bg border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 ${errors.entryPrice ? 'border-trade-loss' : 'border-khoiban-border'}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Exit Price {trade.status === 'closed' && '*'}</label>
            <input
              type="number"
              step="0.00001"
              value={trade.exitPrice}
              onChange={e => updateField('exitPrice', e.target.value)}
              disabled={trade.status === 'open'}
              className={`w-full bg-khoiban-bg border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 disabled:opacity-40 ${errors.exitPrice ? 'border-trade-loss' : 'border-khoiban-border'}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Size *</label>
            <input
              type="number"
              step="0.01"
              value={trade.size}
              onChange={e => updateField('size', e.target.value)}
              className={`w-full bg-khoiban-bg border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 ${errors.size ? 'border-trade-loss' : 'border-khoiban-border'}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Stop Loss</label>
            <input
              type="number"
              step="0.00001"
              value={trade.stopLoss}
              onChange={e => updateField('stopLoss', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Initial Risk ($)</label>
            <input
              type="number"
              step="0.01"
              value={trade.initialRisk}
              onChange={e => updateField('initialRisk', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
        </div>

        {/* Take Profits */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">TP 1</label>
            <input
              type="number"
              step="0.00001"
              value={trade.takeProfit1}
              onChange={e => updateField('takeProfit1', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">TP 2</label>
            <input
              type="number"
              step="0.00001"
              value={trade.takeProfit2}
              onChange={e => updateField('takeProfit2', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">TP 3</label>
            <input
              type="number"
              step="0.00001"
              value={trade.takeProfit3}
              onChange={e => updateField('takeProfit3', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
        </div>

        {/* Fees & P&L */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Commission</label>
            <input
              type="number"
              step="0.01"
              value={trade.commission}
              onChange={e => updateField('commission', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Swap/Fees</label>
            <input
              type="number"
              step="0.01"
              value={trade.swap}
              onChange={e => updateField('swap', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            />
          </div>
          <div className="col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-khoiban-muted">P&L {trade.status === 'closed' && '*'}</label>
              <button
                type="button"
                onClick={autoCalculatePnL}
                className="text-xs text-khoiban-gold hover:text-khoiban-gold/80 font-medium"
              >
                Auto-calculate
              </button>
            </div>
            <input
              type="number"
              step="0.01"
              value={trade.pnl}
              onChange={e => updateField('pnl', e.target.value)}
              disabled={trade.status === 'open'}
              className={`w-full bg-khoiban-bg border rounded-lg px-3 py-2.5 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 disabled:opacity-40 ${Number(trade.pnl) > 0 ? 'text-trade-profit border-trade-profit/30' : Number(trade.pnl) < 0 ? 'text-trade-loss border-trade-loss/30' : 'text-khoiban-text border-khoiban-border'}`}
            />
          </div>
        </div>

        {/* Multi-leg Entries */}
        <div>
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 text-sm font-medium text-khoiban-gold hover:text-khoiban-gold/80 transition-colors mb-3"
          >
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            Multi-leg Scale-ins / Partial Exits ({legs.length} legs)
          </button>

          {showAdvanced && (
            <div className="space-y-3 bg-khoiban-bg rounded-xl p-4 border border-khoiban-border">
              {legs.map((leg, i) => (
                <div key={leg.id} className="grid grid-cols-5 gap-2 items-end">
                  <div>
                    <label className="text-xs text-khoiban-muted">Type</label>
                    <select
                      value={leg.type}
                      onChange={e => updateLeg(i, 'type', e.target.value)}
                      className="w-full bg-khoiban-surface border border-khoiban-border rounded-lg px-2 py-2 text-xs text-khoiban-text"
                    >
                      <option value="entry">Entry</option>
                      <option value="add">Scale In</option>
                      <option value="reduce">Partial Exit</option>
                      <option value="close">Full Close</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-khoiban-muted">Price</label>
                    <input
                      type="number"
                      step="0.00001"
                      value={leg.price}
                      onChange={e => updateLeg(i, 'price', e.target.value)}
                      className="w-full bg-khoiban-surface border border-khoiban-border rounded-lg px-2 py-2 text-xs text-khoiban-text"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-khoiban-muted">Size</label>
                    <input
                      type="number"
                      step="0.01"
                      value={leg.size}
                      onChange={e => updateLeg(i, 'size', e.target.value)}
                      className="w-full bg-khoiban-surface border border-khoiban-border rounded-lg px-2 py-2 text-xs text-khoiban-text"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-khoiban-muted">Time</label>
                    <input
                      type="datetime-local"
                      value={leg.timestamp}
                      onChange={e => updateLeg(i, 'timestamp', e.target.value)}
                      className="w-full bg-khoiban-surface border border-khoiban-border rounded-lg px-2 py-2 text-xs text-khoiban-text"
                    />
                  </div>
                  <button
                    onClick={() => removeLeg(i)}
                    className="p-2 text-trade-loss hover:bg-trade-loss/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                onClick={addLeg}
                className="flex items-center gap-2 text-xs font-medium text-khoiban-gold hover:text-khoiban-gold/80 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Leg
              </button>
            </div>
          )}
        </div>

        {/* Setup & Mistake */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Setup</label>
            <select
              value={trade.setup}
              onChange={e => updateField('setup', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            >
              <option value="">Select setup...</option>
              {setups.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Mistake</label>
            <select
              value={trade.mistake}
              onChange={e => updateField('mistake', e.target.value)}
              className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30"
            >
              <option value="">Select mistake...</option>
              {mistakes.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
            </select>
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-xs font-medium text-khoiban-muted mb-2">Tags</label>
          <div className="flex flex-wrap gap-2">
            {tags.map(tag => (
              <button
                key={tag.id}
                onClick={() => toggleTag(tag.name)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                  trade.tags.includes(tag.name)
                    ? 'bg-khoiban-gold/20 text-khoiban-gold border-khoiban-gold/30'
                    : 'bg-khoiban-bg text-khoiban-muted border-khoiban-border hover:border-khoiban-muted/50'
                }`}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>

        {/* Compliance Slider */}
        <div>
          <label className="block text-xs font-medium text-khoiban-muted mb-2">
            Plan Compliance: {trade.compliance}/10
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={trade.compliance}
            onChange={e => updateField('compliance', Number(e.target.value))}
            className="w-full accent-khoiban-gold"
          />
          <div className="flex justify-between text-xs text-khoiban-muted mt-1">
            <span>Ignored plan</span>
            <span>Followed perfectly</span>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-khoiban-muted mb-1.5">Trade Notes</label>
          <textarea
            value={trade.notes}
            onChange={e => updateField('notes', e.target.value)}
            rows={4}
            placeholder="What was your analysis? What did you learn?"
            className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text placeholder-khoiban-muted/50 focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 resize-none"
          />
        </div>

        {/* Screenshots */}
        <div>
          <label className="block text-xs font-medium text-khoiban-muted mb-2">Screenshots</label>
          <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
            {screenshots.map((ss, i) => (
              <div key={ss.id} className="relative group aspect-video bg-khoiban-bg rounded-lg border border-khoiban-border overflow-hidden">
                <img src={ss.blob} alt={`Screenshot ${i + 1}`} className="w-full h-full object-cover" />
                <button
                  onClick={() => removeScreenshot(ss.id)}
                  className="absolute top-1 right-1 p-1 bg-khoiban-bg/80 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-3 h-3 text-trade-loss" />
                </button>
              </div>
            ))}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="aspect-video bg-khoiban-bg rounded-lg border border-dashed border-khoiban-border flex flex-col items-center justify-center gap-1 hover:border-khoiban-gold/50 transition-colors"
            >
              <Camera className="w-5 h-5 text-khoiban-muted" />
              <span className="text-xs text-khoiban-muted">Add</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleScreenshot}
            className="hidden"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 md:p-6 border-t border-khoiban-border flex items-center justify-between bg-khoiban-bg/50">
        <div className="flex items-center gap-2 text-xs text-khoiban-muted">
          <AlertCircle className="w-4 h-4" />
          <span>All data stored locally on your device</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2.5 text-sm font-medium text-khoiban-muted hover:text-khoiban-text transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-6 py-2.5 bg-khoiban-gold text-khoiban-bg font-semibold text-sm rounded-lg hover:bg-khoiban-gold/90 transition-colors"
          >
            <Save className="w-4 h-4" />
            {tradeId ? 'Update Trade' : 'Save Trade'}
          </button>
        </div>
      </div>
    </div>
  );
}
