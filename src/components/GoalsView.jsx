// src/components/GoalsView.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { db, safeDiv, round2 } from '../db/dexie';

/* ─── Design Tokens ─── */
const TOKENS = {
  bg: '#0a0a0a',
  surface: '#141417',
  border: '1px solid #2a2a2a',
  borderHover: '#3a3a3a',
  gold: '#d4af37',
  goldHover: '#b89628',
  goldTint: 'rgba(212, 175, 55, 0.15)',
  goldRing: 'rgba(212, 175, 55, 0.3)',
  text: '#e0e0e0',
  muted: '#a1a1aa',
  sub: '#71717a',
  winText: '#4ade80',
  winTint: 'rgba(34, 197, 94, 0.10)',
  winBorder: '1px solid rgba(34, 197, 94, 0.25)',
  lossText: '#f87171',
  lossTint: 'rgba(239, 68, 68, 0.10)',
  lossBorder: '1px solid rgba(239, 68, 68, 0.25)',
  mono: '"SF Mono", Monaco, "Cascadia Code", Consolas, monospace',
};

/* ─── Milestone Engine ─── */
const MILESTONES = [50000, 100000, 250000, 500000, 1000000, 1500000];

function getCurrentMilestone(equity) {
  for (let i = MILESTONES.length - 1; i >= 0; i--) {
    if (equity >= MILESTONES[i]) return { index: i, value: MILESTONES[i] };
  }
  return { index: -1, value: 0 };
}

function getNextMilestone(equity) {
  for (const m of MILESTONES) {
    if (equity < m) return m;
  }
  return MILESTONES[MILESTONES.length - 1];
}

/* ─── Component ─── */
export default function GoalsView({ accountId = 'equity_edge_50k' }) {
  const [account, setAccount] = useState(null);
  const [trades, setTrades] = useState([]);
  const [discipline, setDiscipline] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [acc, trd, disc, gls] = await Promise.all([
        db.accounts.get(accountId),
        db.trades.where('accountId').equals(accountId).and(t => t.status === 'CLOSED').toArray(),
        db.disciplineLogs.where('accountId').equals(accountId').toArray(),
        db.goals.toArray(),
      ]);
      setAccount(acc || { id: accountId, name: 'EquityEdge 50K', startingBalance: 50000, currentEquity: 50000, payoutThreshold: 2500 });
      setTrades(trd);
      setDiscipline(disc);
      setGoals(gls);
      setLoading(false);
    }
    load();
  }, [accountId]);

  /* ─── Derived Metrics ─── */
  const metrics = useMemo(() => {
    if (!account) return null;

    const equity = Number(account.currentEquity || account.startingBalance || 50000);
    const startBal = Number(account.startingBalance || 50000);
    const totalProfit = equity - startBal;

    // Milestones
    const currMs = getCurrentMilestone(equity);
    const nextMsVal = getNextMilestone(equity);
    const msProgress = safeDiv(equity - (currMs.value || startBal), nextMsVal - (currMs.value || startBal), 0) * 100;

    // Payout pacing
    const payoutThreshold = Number(account.payoutThreshold || 2500);
    const daysInPeriod = 30;
    const profitVelocity = safeDiv(totalProfit, Math.max(trades.length, 1), 0); // avg profit per trade as proxy
    // Better: daily velocity
    const tradeDays = new Set(trades.map(t => t.closeTime?.slice(0, 10))).size || 1;
    const dailyVelocity = safeDiv(totalProfit, tradeDays, 0);
    const daysToPayout = dailyVelocity > 0
      ? Math.ceil(Math.max(0, payoutThreshold - totalProfit) / dailyVelocity)
      : Infinity;

    // Discipline
    const recentLogs = discipline.slice(-30);
    const avgCompliance = recentLogs.length
      ? recentLogs.reduce((s, d) => s + Number(d.complianceScore || 0), 0) / recentLogs.length
      : 0;

    const maxWinStreak = recentLogs.reduce((max, log) => {
      const streak = Number(log.winStreakDays || 0);
      return streak > max ? streak : max;
    }, 0);

    const totalViolations = recentLogs.reduce((s, d) => s + (d.revengeTrades || 0) + (d.stopLossRemovals || 0) + (d.ruleViolations || 0), 0);

    // R-multiple stats
    const rMultiples = trades.map(t => Number(t.realizedRMultiple || 0)).filter(Number.isFinite);
    const avgR = rMultiples.length ? rMultiples.reduce((a, b) => a + b, 0) / rMultiples.length : 0;

    return {
      equity, startBal, totalProfit,
      currMs, nextMsVal, msProgress,
      payoutThreshold, dailyVelocity, daysToPayout,
      avgCompliance, maxWinStreak, totalViolations,
      avgR, tradeDays,
    };
  }, [account, trades, discipline]);

  if (loading || !metrics) {
    return <div style={{ color: TOKENS.muted, padding: 32, fontFamily: TOKENS.mono }}>Loading goals engine…</div>;
  }

  const { equity, totalProfit, currMs, nextMsVal, msProgress, payoutThreshold, dailyVelocity, daysToPayout, avgCompliance, maxWinStreak, totalViolations, avgR, tradeDays } = metrics;

  return (
    <div style={{
      background: TOKENS.bg,
      color: TOKENS.text,
      minHeight: '100vh',
      padding: '24px 32px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      <header style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px', margin: 0, color: TOKENS.gold }}>
          Goals & Pacing Engine
        </h1>
        <p style={{ color: TOKENS.sub, fontSize: 13, margin: '6px 0 0' }}>
          Account: <span style={{ color: TOKENS.muted, fontFamily: TOKENS.mono }}>{account?.name || accountId}</span>
        </p>
      </header>

      {/* ─── CAPITAL PROGRESSION ─── */}
      <section style={{ marginBottom: 32 }}>
        <SectionTitle icon="◆" label="Macro Capital Progression" />
        <div style={{
          background: TOKENS.surface,
          border: TOKENS.border,
          borderRadius: 10,
          padding: '22px 26px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 12, color: TOKENS.sub, textTransform: 'uppercase', letterSpacing: '0.8px' }}>Current Equity</div>
              <div style={{ fontSize: 32, fontWeight: 800, fontFamily: TOKENS.mono, marginTop: 4, color: TOKENS.gold }}>
                ${equity.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: TOKENS.sub, textTransform: 'uppercase', letterSpacing: '0.8px' }}>Total Profit</div>
              <div style={{
                fontSize: 22, fontWeight: 700, fontFamily: TOKENS.mono, marginTop: 4,
                color: totalProfit >= 0 ? TOKENS.winText : TOKENS.lossText
              }}>
                {totalProfit >= 0 ? '+' : ''}${totalProfit.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Milestone Track */}
          <div style={{ position: 'relative', marginBottom: 20 }}>
            <div style={{ height: 10, background: '#1a1a1d', borderRadius: 5, overflow: 'hidden', border: '1px solid #222' }}>
              <div style={{
                width: `${Math.min(msProgress, 100)}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${TOKENS.goldHover}, ${TOKENS.gold})`,
                borderRadius: 5,
                transition: 'width 1.2s cubic-bezier(0.22, 1, 0.36, 1)',
                boxShadow: `0 0 14px ${TOKENS.goldRing}`,
              }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <span style={{ fontSize: 11, color: TOKENS.sub, fontFamily: TOKENS.mono }}>
                {currMs.value ? `$${(currMs.value / 1000).toFixed(0)}k` : 'Start'}
              </span>
              <span style={{ fontSize: 11, color: TOKENS.gold, fontFamily: TOKENS.mono, fontWeight: 700 }}>
                Next: ${(nextMsVal / 1000).toFixed(0)}k
              </span>
            </div>
          </div>

          {/* Milestone Badges */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {MILESTONES.map((m, i) => {
              const achieved = equity >= m;
              return (
                <div key={m} style={{
                  padding: '6px 14px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  fontFamily: TOKENS.mono,
                  border: achieved ? `1px solid ${TOKENS.gold}` : TOKENS.border,
                  background: achieved ? TOKENS.goldTint : 'transparent',
                  color: achieved ? TOKENS.gold : TOKENS.sub,
                }}>
                  {achieved ? '✓ ' : ''}${(m / 1000).toFixed(0)}k
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── PAYOUT PACING ─── */}
      <section style={{ marginBottom: 32 }}>
        <SectionTitle icon="◈" label="Payout Pacing Widget" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          <MetricCard
            label="Payout Threshold"
            value={`$${payoutThreshold.toLocaleString()}`}
            accent={TOKENS.gold}
          />
          <MetricCard
            label="Daily Profit Velocity"
            value={`$${round2(dailyVelocity)}/day`}
            accent={dailyVelocity >= 0 ? TOKENS.winText : TOKENS.lossText}
            sub={`Across ${tradeDays} active day${tradeDays !== 1 ? 's' : ''}`}
          />
          <MetricCard
            label="Days to Payout"
            value={Number.isFinite(daysToPayout) ? `${daysToPayout} days` : '—'}
            accent={daysToPayout <= 10 ? TOKENS.winText : TOKENS.muted}
            sub={dailyVelocity <= 0 ? 'Velocity stalled — review execution' : undefined}
          />
          <MetricCard
            label="Required Velocity"
            value={`$${round2(safeDiv(Math.max(0, payoutThreshold - totalProfit), 30, 0))}/day`}
            accent={TOKENS.gold}
            sub="To hit threshold in 30 days"
          />
        </div>
      </section>

      {/* ─── PROCESS DISCIPLINE ─── */}
      <section style={{ marginBottom: 32 }}>
        <SectionTitle icon="◉" label="Process Discipline Goals" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <DisciplineCard
            label="Rule Compliance Score"
            value={`${round2(avgCompliance)}%`}
            progress={avgCompliance}
            good={avgCompliance >= 85}
          />
          <DisciplineCard
            label="Max Win Streak (Days)"
            value={`${maxWinStreak} day${maxWinStreak !== 1 ? 's' : ''}`}
            progress={safeDiv(maxWinStreak, 30, 0) * 100}
            good={maxWinStreak >= 5}
          />
          <DisciplineCard
            label="30-Day Violations"
            value={totalViolations}
            progress={Math.max(0, 100 - totalViolations * 10)}
            good={totalViolations === 0}
            invert
          />
          <DisciplineCard
            label="Avg Realized R"
            value={`${round2(avgR)}R`}
            progress={Math.min(safeDiv(avgR, 3, 0) * 100, 100)}
            good={avgR >= 2}
          />
        </div>
      </section>

      {/* ─── CUSTOM GOALS LIST ─── */}
      <section>
        <SectionTitle icon="◇" label="Active Goals" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {goals.length === 0 && (
            <div style={{ color: TOKENS.sub, fontSize: 13, padding: '12px 0' }}>No custom goals set.</div>
          )}
          {goals.map(g => {
            const pct = safeDiv(g.currentValue, g.targetValue, 0) * 100;
            return (
              <div key={g.id} style={{
                background: TOKENS.surface,
                border: TOKENS.border,
                borderRadius: 8,
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 18,
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: TOKENS.text }}>{g.title}</div>
                  <div style={{ fontSize: 11, color: TOKENS.sub, marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.6px' }}>{g.category}</div>
                </div>
                <div style={{ width: 160 }}>
                  <div style={{ height: 6, background: '#1a1a1d', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(pct, 100)}%`,
                      height: '100%',
                      background: TOKENS.gold,
                      borderRadius: 3,
                    }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                    <span style={{ fontSize: 10, color: TOKENS.sub, fontFamily: TOKENS.mono }}>{round2(pct)}%</span>
                    <span style={{ fontSize: 10, color: TOKENS.muted, fontFamily: TOKENS.mono }}>
                      {g.currentValue} / {g.targetValue}
                    </span>
                  </div>
                </div>
                {g.deadline && (
                  <div style={{ fontSize: 11, color: TOKENS.sub, fontFamily: TOKENS.mono, whiteSpace: 'nowrap' }}>
                    {g.deadline}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ─── Sub-Components ─── */
function SectionTitle({ icon, label }) {
  return (
    <h2 style={{
      fontSize: 13,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '1.2px',
      color: TOKENS.muted,
      margin: '0 0 14px',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
    }}>
      <span style={{ color: TOKENS.gold }}>{icon}</span>
      {label}
    </h2>
  );
}

function MetricCard({ label, value, accent, sub }) {
  return (
    <div style={{
      background: TOKENS.surface,
      border: TOKENS.border,
      borderRadius: 10,
      padding: '18px 20px',
      transition: 'border-color 0.2s',
    }} onMouseEnter={e => e.currentTarget.style.borderColor = '#3a3a3a'}
      onMouseLeave={e => e.currentTarget.style.borderColor = '#2a2a2a'}
    >
      <div style={{ fontSize: 11, color: TOKENS.sub, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 800, fontFamily: TOKENS.mono, color: accent }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 11, color: TOKENS.sub, marginTop: 6, fontFamily: TOKENS.mono }}>
          {sub}
        </div>
      )}
    </div>
  );
}

function DisciplineCard({ label, value, progress, good, invert }) {
  const barColor = invert
    ? (good ? TOKENS.winText : TOKENS.lossText)
    : (good ? TOKENS.winText : TOKENS.lossText);
  return (
    <div style={{
      background: TOKENS.surface,
      border: good ? `1px solid ${barColor.replace(')', ', 0.25)').replace('rgb', 'rgba')}` : TOKENS.border,
      borderRadius: 10,
      padding: '18px 20px',
    }}>
      <div style={{ fontSize: 11, color: TOKENS.sub, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10 }}>
        {label}
      </div>
      <div style={{ fontSize: 26, fontWeight: 800, fontFamily: TOKENS.mono, color: barColor, marginBottom: 12 }}>
        {value}
      </div>
      <div style={{ height: 5, background: '#1a1a1d', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          width: `${Math.min(progress, 100)}%`,
          height: '100%',
          background: barColor,
          borderRadius: 3,
          opacity: 0.85,
        }} />
      </div>
    </div>
  );
}
