export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { server, loginId, password, brokerName } = req.body || {};

  if (!server || !loginId || !password) {
    return res.status(400).json({ error: 'Missing credentials' });
  }

  // ── MOCK FALLBACK (only if no MetaApi token) ──
  if (!process.env.META_API_TOKEN) {
    const mockedTrades = [];
    const symbols = ['XAUUSD', 'US30', 'EURUSD', 'GBPUSD', 'NAS100'];
    const now = new Date('2026-07-31T14:00:00Z');
    
    for (let i = 0; i < 150; i++) {
      const profit = (Math.random() * 400 - 100).toFixed(2);
      const dayOffset = Math.floor(Math.random() * 60);
      const date = new Date(now);
      date.setDate(date.getDate() - dayOffset);
      
      mockedTrades.push({
        ticket: 100000000 + i,
        asset: symbols[i % symbols.length],
        symbol: symbols[i % symbols.length],
        profit: parseFloat(profit),
        openTime: date.toISOString(),
        closeTime: date.toISOString(),
        type: Math.random() > 0.5 ? 'BUY' : 'SELL',
        lots: parseFloat((Math.random() * 2 + 0.1).toFixed(2)),
        openPrice: parseFloat((2300 + Math.random() * 100).toFixed(2)),
        closePrice: parseFloat((2300 + Math.random() * 100).toFixed(2)),
        swap: parseFloat((Math.random() * -2).toFixed(2)),
        commission: -7.0
      });
    }
    
    return res.status(200).json({
      success: true,
      trades: mockedTrades,
      balance: 10000,
      currency: 'USD',
      account: { server, loginId, brokerName: brokerName || server }
    });
  }

  // ── REAL METAAPI INTEGRATION ──
  try {
    const MetaApi = require('metaapi.cloud-sdk');
    const client = new MetaApi.default(process.env.META_API_TOKEN);
    
    const accounts = await client.metatraderAccountApi.getAccounts();
    let account = accounts.find(a => 
      String(a.login) === String(loginId) && 
      a.server.toLowerCase() === server.toLowerCase()
    );
    
    if (!account) {
      account = await client.metatraderAccountApi.createAccount({
        name: `Khoiban-${loginId}`,
        type: 'cloud',
        login: loginId,
        password: password,
        server: server,
        platform: 'mt5',
        application: 'MetaApi',
        magic: 0
      });
    }

    const connection = await account.connect();
    await connection.waitSynchronized();
    
    // Force MetaApi to pull latest history from broker
    try {
      await connection.refreshHistory();
    } catch (e) {
      console.log('Refresh skipped:', e.message);
    }

    // CRITICAL: Use DEALS (executed trades with P&L), not ORDERS
    const fromDate = new Date('2000-01-01T00:00:00Z');
    const toDate = new Date();
    
    const deals = await connection.getDealsByTimeRange(fromDate, toDate);
    console.log(`MetaApi returned ${deals.length} raw deals`);

    // ── Reconstruct complete trades from MT5 deal flow ──
    const positions = {};
    
    for (const deal of deals) {
      const posId = deal.positionId || deal.id;
      if (!positions[posId]) {
        positions[posId] = { in: null, out: null, all: [] };
      }
      positions[posId].all.push(deal);
      
      if (deal.entryType === 'DEAL_ENTRY_IN') {
        positions[posId].in = deal;
      } else if (
        deal.entryType === 'DEAL_ENTRY_OUT' || 
        deal.entryType === 'DEAL_ENTRY_INOUT' ||
        deal.entryType === 'DEAL_ENTRY_OUT_BY'
      ) {
        positions[posId].out = deal;
      }
    }

    const trades = [];
    for (const [posId, pos] of Object.entries(positions)) {
      if (!pos.out) continue;
      
      const entry = pos.in || pos.all[0];
      const exit = pos.out;
      
      trades.push({
        ticket: String(exit.id || posId),
        asset: exit.symbol,
        symbol: exit.symbol,
        profit: (parseFloat(exit.profit) || 0) + (parseFloat(exit.swap) || 0) + (parseFloat(exit.commission) || 0),
        openTime: entry?.time || exit.time,
        closeTime: exit.time,
        type: (entry?.type || 'BUY').replace('DEAL_TYPE_', ''),
        lots: parseFloat(entry?.volume || exit.volume || 0),
        openPrice: parseFloat(entry?.price || 0),
        closePrice: parseFloat(exit.price || 0),
        swap: parseFloat(exit.swap) || 0,
        commission: parseFloat(exit.commission) || 0
      });
    }

    trades.sort((a, b) => new Date(b.closeTime) - new Date(a.closeTime));

    console.log(`Returning ${trades.length} closed trades`);

    return res.status(200).json({ 
      success: true, 
      trades,
      balance: account.balance || 0,
      currency: account.currency || 'USD',
      account: { server, loginId, brokerName: brokerName || account.broker || server }
    });

  } catch (error) {
    console.error('MT5 Sync Error:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to fetch MT5 data' 
    });
  }
}
