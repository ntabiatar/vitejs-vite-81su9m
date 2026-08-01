import React, { useState, useMemo } from 'react';

const theme = {
  bg: '#0a0a0a', bgElevated: '#111111', bgCard: '#141414', border: '#2a2a2a',
  gold: '#d4af37', text: '#e0e0e0', textMuted: '#888888', textSecondary: '#a0a0a0',
  success: '#22c55e', danger: '#ef4444'
};

const INSTRUMENTS = [
  { label: 'XAUUSD (Gold)', tickValue: 1, pipSize: 0.1, defaultSl: 500, defaultTp: 1000 },     // $1 per 0.01
  { label: 'US30 / DJ30', tickValue: 1, pipSize: 1, defaultSl: 200, defaultTp: 400 },        // $1 per point
  { label: 'NAS100 / NQ', tickValue: 1, pipSize: 1, defaultSl: 150, defaultTp: 300 },        // $1 per point
  { label: 'SPX500 / ES', tickValue: 1, pipSize: 1, defaultSl: 100, defaultTp: 200 },        // $1 per point (simplified)
  { label: 'EURUSD', tickValue: 10, pipSize: 0.0001, defaultSl: 15, defaultTp: 30 },         // $10 per pip std lot
  { label: 'GBPUSD', tickValue: 10, pipSize: 0.0001, defaultSl: 20, defaultTp: 40 },
  { label: 'USDJPY', tickValue: 9, pipSize: 0.01, defaultSl: 20, defaultTp: 40 },            // approx
  { label: 'Custom', tickValue: 1, pipSize: 1, defaultSl: 100, defaultTp: 200 }
];

const LotSizeCalculator = () => {
  const [instrumentIdx, setInstrumentIdx] = useState(0);
  const [accountSize, setAccountSize] = useState(50000);
  const [riskPercent, setRiskPercent] = useState(1);
  const [entryPrice, setEntryPrice] = useState('');
  const [slPips, setSlPips] = useState(INSTRUMENTS[0].defaultSl);
  const [tpPips, setTpPips] = useState(INSTRUMENTS[0].defaultTp);
  const [customTick, setCustomTick] = useState(1);

  const inst = INSTRUMENTS[instrumentIdx];
  const tickValue = instrumentIdx === 7 ? customTick : inst.tickValue;

  const result = useMemo(() => {
    const riskAmount = accountSize * (riskPercent / 100);
    const slPoints = parseFloat(slPips) || 1;
    // Standard lot = 100,000 units. 1 pip = tickValue dollars per lot.
    // But for indices/gold, "pips" here are treated as points/ticks.
    // Lot size in standard lots = Risk$ / (SL_points * tickValue)
    const lots = riskAmount / (slPoints * tickValue);
    const minLots = 0.01;
    const finalLots = Math.max(minLots, lots);
    const actualRisk = finalLots * slPoints * tickValue;
    const reward = finalLots * (parseFloat(tpPips) || 0) * tickValue;
    const rr = reward / actualRisk;

    return {
      lots: finalLots,
      units: finalLots * 100000,
      riskAmount: actualRisk,
      reward,
      rr: isFinite(rr) ? rr : 0
    };
  }, [accountSize, riskPercent, slPips, tpPips, tickValue]);

  const handleInstrumentChange = (idx) => {
    setInstrumentIdx(idx);
    setSlPips(INSTRUMENTS[idx].defaultSl);
    setTpPips(INSTRUMENTS[idx].defaultTp);
  };

  return (
    <div style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 600 }}>Lot Size Calculator</h1>
      <p style={{ margin: '0 0 24px', color: theme.textMuted, fontSize: '14px' }}>Position sizing for Gold, Indices, and Forex.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
            <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase' }}>Instrument</label>
            <select value={instrumentIdx} onChange={e => handleInstrumentChange(Number(e.target.value))}
              style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }}>
              {INSTRUMENTS.map((i, idx) => <option key={idx} value={idx}>{i.label}</option>)}
            </select>
          </div>

          {instrumentIdx === 7 && (
            <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
              <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase' }}>Tick Value ($)</label>
              <input type="number" step="0.01" value={customTick} onChange={e => setCustomTick(Number(e.target.value))}
                style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
            </div>
          )}

          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
            <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase' }}>Account Size ($)</label>
            <input type="number" value={accountSize} onChange={e => setAccountSize(Number(e.target.value))}
              style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
          </div>

          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
            <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase' }}>Risk Per Trade (%)</label>
            <input type="number" step="0.1" value={riskPercent} onChange={e => setRiskPercent(Number(e.target.value))}
              style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
            <div style={{ fontSize: '11px', color: theme.textMuted, marginTop: '4px' }}>${(accountSize * (riskPercent / 100)).toFixed(2)} at risk</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
              <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase' }}>Stop Loss (pts/pips)</label>
              <input type="number" value={slPips} onChange={e => setSlPips(e.target.value)}
                style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
            </div>
            <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '16px' }}>
              <label style={{ display: 'block', fontSize: '11px', color: theme.textMuted, marginBottom: '6px', textTransform: 'uppercase' }}>Take Profit (pts/pips)</label>
              <input type="number" value={tpPips} onChange={e => setTpPips(e.target.value)}
                style={{ width: '100%', padding: '10px', background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '6px', color: theme.text, fontSize: '14px', outline: 'none' }} />
            </div>
          </div>
        </div>

        {/* Results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '24px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', marginBottom: '8px' }}>Position Size</div>
            <div style={{ fontSize: '42px', fontWeight: 700, color: theme.gold }}>{result.lots.toFixed(2)}</div>
            <div style={{ fontSize: '13px', color: theme.textSecondary, marginTop: '4px' }}>Standard Lots</div>
          </div>

          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontSize: '13px', color: theme.textSecondary }}>Units</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: theme.text }}>{result.units.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontSize: '13px', color: theme.textSecondary }}>Money at Risk</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: theme.danger }}>${result.riskAmount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontSize: '13px', color: theme.textSecondary }}>Potential Reward</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: theme.success }}>${result.reward.toFixed(2)}</span>
            </div>
            <div style={{ height: '1px', background: theme.border, margin: '10px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', color: theme.textSecondary }}>Risk:Reward</span>
              <span style={{ fontSize: '16px', fontWeight: 700, color: result.rr >= 2 ? theme.success : result.rr >= 1 ? theme.gold : theme.danger }}>1:{result.rr.toFixed(1)}</span>
            </div>
          </div>

          <div style={{ background: theme.bgElevated, border: `1px solid ${theme.border}`, borderRadius: '10px', padding: '14px' }}>
            <div style={{ fontSize: '12px', color: theme.textMuted, lineHeight: 1.6 }}>
              <strong style={{ color: theme.textSecondary }}>Note:</strong> Calculations assume standard lot = 100,000 units.
              For Gold/Indices, points are treated as direct dollar value per lot based on the instrument's tick value.
              Always verify with your broker's contract specifications.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LotSizeCalculator;
