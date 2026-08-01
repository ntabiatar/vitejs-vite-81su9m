import { parseISO, differenceInSeconds, startOfDay, format } from 'date-fns';

// ==================== CORE METRICS ENGINE ====================

export function computeAllMetrics(trades, initialBalance = 10000) {
  if (!trades || trades.length === 0) {
    return getEmptyMetrics(initialBalance);
  }

  const closed = trades.filter(t => t.status === 'closed');
  const open = trades.filter(t => t.status === 'open');
  const wins = closed.filter(t => t.pnl > 0);
  const losses = closed.filter(t => t.pnl < 0);
  const breakevens = closed.filter(t => t.pnl === 0);

  // Sort by close date for equity curve
  const sorted = [...closed].sort((a, b) => new Date(a.closeDate) - new Date(b.closeDate));

  // Basic counts
  const totalTrades = closed.length;
  const winCount = wins.length;
  const lossCount = losses.length;
  const breakevenCount = breakevens.length;

  // P&L aggregates
  const grossProfit = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));
  const netPnL = grossProfit - grossLoss;
  const totalCommission = trades.reduce((s, t) => s + (t.commission || 0), 0);
  const totalSwap = trades.reduce((s, t) => s + (t.swap || 0), 0);
  const totalFees = totalCommission + totalSwap;
  const netPnLAfterFees = netPnL - totalFees;

  // Win/Loss rates
  const winRate = totalTrades > 0 ? (winCount / totalTrades) * 100 : 0;
  const lossRate = totalTrades > 0 ? (lossCount / totalTrades) * 100 : 0;
  const breakevenRate = totalTrades > 0 ? (breakevenCount / totalTrades) * 100 : 0;

  // Average P&L
  const avgWin = winCount > 0 ? grossProfit / winCount : 0;
  const avgLoss = lossCount > 0 ? grossLoss / lossCount : 0;
  const avgTrade = totalTrades > 0 ? netPnL / totalTrades : 0;
  const avgTradeAfterFees = totalTrades > 0 ? netPnLAfterFees / totalTrades : 0;

  // Largest win/loss
  const largestWin = winCount > 0 ? Math.max(...wins.map(t => t.pnl)) : 0;
  const largestLoss = lossCount > 0 ? Math.min(...losses.map(t => t.pnl)) : 0;

  // Profit Factor
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

  // Payoff Ratio (Avg Win / Avg Loss)
  const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

  // Risk:Reward Ratio
  const riskRewardRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

  // Expectancy
  const expectancy = (winRate / 100) * avgWin - (lossRate / 100) * avgLoss;
  const expectancyPercent = initialBalance > 0 ? (expectancy / initialBalance) * 100 : 0;

  // R-Multiple metrics
  const rMultiples = closed.map(t => {
    const risk = t.initialRisk || Math.abs(t.stopLoss - t.entryPrice) * t.size || 1;
    return t.pnl / risk;
  }).filter(r => isFinite(r));
  const avgRMultiple = rMultiples.length > 0 ? rMultiples.reduce((a, b) => a + b, 0) / rMultiples.length : 0;
  const avgWinR = winCount > 0 ? wins.map(t => {
    const risk = t.initialRisk || Math.abs(t.stopLoss - t.entryPrice) * t.size || 1;
    return t.pnl / risk;
  }).reduce((a, b) => a + b, 0) / winCount : 0;
  const avgLossR = lossCount > 0 ? losses.map(t => {
    const risk = t.initialRisk || Math.abs(t.stopLoss - t.entryPrice) * t.size || 1;
    return Math.abs(t.pnl) / risk;
  }).reduce((a, b) => a + b, 0) / lossCount : 0;

  // Equity curve & drawdown
  let equity = initialBalance;
  let peak = initialBalance;
  let maxDrawdown = 0;
  let maxDrawdownPercent = 0;
  const equityCurve = [];
  const dailyBalances = {};

  sorted.forEach(t => {
    equity += t.pnl - (t.commission || 0) - (t.swap || 0);
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    const ddPct = peak > 0 ? (dd / peak) * 100 : 0;
    if (dd > maxDrawdown) maxDrawdown = dd;
    if (ddPct > maxDrawdownPercent) maxDrawdownPercent = ddPct;

    const day = format(parseISO(t.closeDate), 'yyyy-MM-dd');
    dailyBalances[day] = equity;

    equityCurve.push({
      date: t.closeDate,
      equity,
      pnl: t.pnl,
      drawdown: dd,
      drawdownPercent: ddPct,
    });
  });

  // Recovery Factor
  const recoveryFactor = maxDrawdown > 0 ? netPnLAfterFees / maxDrawdown : netPnLAfterFees > 0 ? Infinity : 0;

  // Consecutive wins/losses
  let maxConsecWins = 0;
  let maxConsecLosses = 0;
  let currentConsecWins = 0;
  let currentConsecLosses = 0;
  sorted.forEach(t => {
    if (t.pnl > 0) {
      currentConsecWins++;
      currentConsecLosses = 0;
      if (currentConsecWins > maxConsecWins) maxConsecWins = currentConsecWins;
    } else if (t.pnl < 0) {
      currentConsecLosses++;
      currentConsecWins = 0;
      if (currentConsecLosses > maxConsecLosses) maxConsecLosses = currentConsecLosses;
    } else {
      currentConsecWins = 0;
      currentConsecLosses = 0;
    }
  });

  // Trade duration stats
  const durations = sorted.map(t => {
    if (!t.openDate || !t.closeDate) return 0;
    return differenceInSeconds(parseISO(t.closeDate), parseISO(t.openDate));
  }).filter(d => d > 0);
  const avgDuration = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  const longestTrade = durations.length > 0 ? Math.max(...durations) : 0;
  const shortestTrade = durations.length > 0 ? Math.min(...durations) : 0;

  // Sharpe-like ratio (simplified, per-trade)
  const returns = sorted.map(t => {
    const risk = t.initialRisk || Math.abs(t.stopLoss - t.entryPrice) * t.size || 1;
    return (t.pnl - (t.commission || 0) - (t.swap || 0)) / risk;
  });
  const avgReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const returnStd = returns.length > 1
    ? Math.sqrt(returns.reduce((s, r) => s + Math.pow(r - avgReturn, 2), 0) / (returns.length - 1))
    : 0;
  const sharpeRatio = returnStd > 0 ? avgReturn / returnStd : 0;

  // Khoiban Performance Index (custom composite)
  // Weights: Profit Factor (30%), Win Rate normalized (20%), Expectancy normalized (25%), Recovery Factor normalized (15%), Sharpe (10%)
  const pfScore = Math.min(profitFactor / 2, 1) * 30;
  const wrScore = Math.min(winRate / 60, 1) * 20;
  const expScore = Math.min(Math.max(expectancyPercent + 2, 0) / 4, 1) * 25;
  const recScore = Math.min(recoveryFactor / 3, 1) * 15;
  const sharpeScore = Math.min(Math.max(sharpeRatio, 0) / 2, 1) * 10;
  const khoibanIndex = Math.min(pfScore + wrScore + expScore + recScore + sharpeScore, 100);

  // Open P&L
  const openPnL = open.reduce((s, t) => s + (t.unrealizedPnL || 0), 0);

  // Total return
  const totalReturnPercent = initialBalance > 0 ? (netPnLAfterFees / initialBalance) * 100 : 0;

  // By direction
  const longTrades = closed.filter(t => t.direction === 'long');
  const shortTrades = closed.filter(t => t.direction === 'short');
  const longWinRate = longTrades.length > 0 ? (longTrades.filter(t => t.pnl > 0).length / longTrades.length) * 100 : 0;
  const shortWinRate = shortTrades.length > 0 ? (shortTrades.filter(t => t.pnl > 0).length / shortTrades.length) * 100 : 0;
  const longPnL = longTrades.reduce((s, t) => s + t.pnl, 0);
  const shortPnL = shortTrades.reduce((s, t) => s + t.pnl, 0);

  return {
    // Basic
    totalTrades,
    winCount,
    lossCount,
    breakevenCount,
    openCount: open.length,

    // P&L
    grossProfit,
    grossLoss,
    netPnL,
    netPnLAfterFees,
    totalCommission,
    totalSwap,
    totalFees,
    openPnL,
    totalReturnPercent,

    // Rates
    winRate,
    lossRate,
    breakevenRate,

    // Averages
    avgWin,
    avgLoss,
    avgTrade,
    avgTradeAfterFees,

    // Extremes
    largestWin,
    largestLoss,
    maxConsecWins,
    maxConsecLosses,

    // Ratios
    profitFactor,
    payoffRatio,
    riskRewardRatio,
    recoveryFactor,
    sharpeRatio,

    // Expectancy
    expectancy,
    expectancyPercent,

    // R-Multiples
    avgRMultiple,
    avgWinR,
    avgLossR,

    // Drawdown
    maxDrawdown,
    maxDrawdownPercent,
    currentEquity: equity,
    peakEquity: peak,

    // Duration
    avgDuration,
    longestTrade,
    shortestTrade,

    // Custom
    khoibanIndex,

    // Direction
    longWinRate,
    shortWinRate,
    longPnL,
    shortPnL,
    longCount: longTrades.length,
    shortCount: shortTrades.length,

    // Raw data
    equityCurve,
    dailyBalances,
    sortedTrades: sorted,
  };
}

function getEmptyMetrics(initialBalance) {
  return {
    totalTrades: 0, winCount: 0, lossCount: 0, breakevenCount: 0, openCount: 0,
    grossProfit: 0, grossLoss: 0, netPnL: 0, netPnLAfterFees: 0,
    totalCommission: 0, totalSwap: 0, totalFees: 0, openPnL: 0, totalReturnPercent: 0,
    winRate: 0, lossRate: 0, breakevenRate: 0,
    avgWin: 0, avgLoss: 0, avgTrade: 0, avgTradeAfterFees: 0,
    largestWin: 0, largestLoss: 0, maxConsecWins: 0, maxConsecLosses: 0,
    profitFactor: 0, payoffRatio: 0, riskRewardRatio: 0, recoveryFactor: 0, sharpeRatio: 0,
    expectancy: 0, expectancyPercent: 0,
    avgRMultiple: 0, avgWinR: 0, avgLossR: 0,
    maxDrawdown: 0, maxDrawdownPercent: 0, currentEquity: initialBalance, peakEquity: initialBalance,
    avgDuration: 0, longestTrade: 0, shortestTrade: 0,
    khoibanIndex: 0,
    longWinRate: 0, shortWinRate: 0, longPnL: 0, shortPnL: 0, longCount: 0, shortCount: 0,
    equityCurve: [], dailyBalances: {}, sortedTrades: [],
  };
}

// ==================== FILTERED METRICS ====================

export function computeMetricsBySetup(trades) {
  const bySetup = {};
  trades.filter(t => t.status === 'closed').forEach(t => {
    const key = t.setup || 'No Setup';
    if (!bySetup[key]) bySetup[key] = [];
    bySetup[key].push(t);
  });
  return Object.entries(bySetup).map(([setup, ts]) => ({
    setup,
    ...computeAllMetrics(ts),
  }));
}

export function computeMetricsBySymbol(trades) {
  const bySymbol = {};
  trades.filter(t => t.status === 'closed').forEach(t => {
    const key = t.symbol || 'Unknown';
    if (!bySymbol[key]) bySymbol[key] = [];
    bySymbol[key].push(t);
  });
  return Object.entries(bySymbol).map(([symbol, ts]) => ({
    symbol,
    ...computeAllMetrics(ts),
  }));
}

export function computeMetricsByTag(trades) {
  const byTag = {};
  trades.filter(t => t.status === 'closed').forEach(t => {
    const tags = t.tags || [];
    tags.forEach(tag => {
      if (!byTag[tag]) byTag[tag] = [];
      byTag[tag].push(t);
    });
  });
  return Object.entries(byTag).map(([tag, ts]) => ({
    tag,
    ...computeAllMetrics(ts),
  }));
}

export function computeMetricsByMonth(trades) {
  const byMonth = {};
  trades.filter(t => t.status === 'closed' && t.closeDate).forEach(t => {
    const month = format(parseISO(t.closeDate), 'yyyy-MM');
    if (!byMonth[month]) byMonth[month] = [];
    byMonth[month].push(t);
  });
  return Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, ts]) => ({
      month,
      ...computeAllMetrics(ts),
    }));
}

export function computeMetricsByDayOfWeek(trades) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const byDay = {};
  trades.filter(t => t.status === 'closed' && t.closeDate).forEach(t => {
    const day = days[new Date(t.closeDate).getDay()];
    if (!byDay[day]) byDay[day] = [];
    byDay[day].push(t);
  });
  return Object.entries(byDay).map(([day, ts]) => ({
    day,
    ...computeAllMetrics(ts),
  }));
}

export function computeMetricsByHour(trades) {
  const byHour = {};
  trades.filter(t => t.status === 'closed' && t.closeDate).forEach(t => {
    const hour = new Date(t.closeDate).getHours();
    const label = `${hour.toString().padStart(2, '0')}:00`;
    if (!byHour[label]) byHour[label] = [];
    byHour[label].push(t);
  });
  return Object.entries(byHour)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, ts]) => ({
      hour,
      ...computeAllMetrics(ts),
    }));
}
