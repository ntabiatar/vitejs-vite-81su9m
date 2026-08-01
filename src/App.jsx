import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { DBProvider } from './context/DBContext';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import SetupTagging from './components/SetupTagging';
import SessionHeatmap from './components/SessionHeatmap';
import CalendarView from './components/CalendarView';
import EquityProtector from './components/EquityProtector';
import PropFirmTracker from './components/PropFirmTracker';
import CapitalLedger from './components/CapitalLedger';
import LotSizeCalculator from './components/LotSizeCalculator';
import Analytics from './components/Analytics'; // Added Analytics import
import './App.css';

const App = () => {
  return (
    <DBProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="setups" element={<SetupTagging />} />
            <Route path="heatmap" element={<SessionHeatmap />} />
            <Route path="calendar" element={<CalendarView />} />
            <Route path="risk" element={<EquityProtector />} />
            <Route path="propfirm" element={<PropFirmTracker />} />
            <Route path="ledger" element={<CapitalLedger />} />
            <Route path="calculator" element={<LotSizeCalculator />} />
            <Route path="analytics" element={<Analytics />} /> {/* Added Analytics route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </DBProvider>
  );
};

export default App;
