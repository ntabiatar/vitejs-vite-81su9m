# Khoiban Trade Hub

A production-ready, offline-first trading journal and analytics dashboard built with React and IndexedDB. No backend required — all data persists locally in your browser.

## Features

- **Multi-Account Support** — Switch between prop firm, personal, and demo accounts instantly
- **Setup Tagging** — Categorize trades by strategy and analyze win rates per setup
- **Session Heatmaps** — Visualize P&L performance across market sessions and weekdays
- **Interactive Calendar** — Click any day to view trades and daily P&L
- **Equity Protector** — Real-time drawdown alerts and daily loss limit monitoring
- **Prop Firm Tracker** — Profit target progress, consistency scoring, and rule compliance
- **Capital Ledger** — Track deposits, withdrawals, payouts, and fees with running balance
- **Lot Size Calculator** — Position sizing for Gold (XAUUSD), Indices, and FX pairs
- **Backup & Restore** — Export/import your entire database as JSON
- **Dark Theme** — Gold-accented UI optimized for late-night trading sessions

## Tech Stack

- React 18 + React Router
- IndexedDB (native browser storage)
- Context API for state management
- Zero external database dependencies

## Getting Started

```bash
npm install
npm run dev
