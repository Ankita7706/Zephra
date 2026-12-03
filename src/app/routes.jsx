import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Overview from '../pages/Overview';
import LiveMonitoring from '../pages/LiveMonitoring';
import LeakDetection from '../pages/LeakDetection';
import PressureAnalysis from '../pages/PressureAnalysis';
import EnergyInsights from '../pages/EnergyInsights';
import MaintenanceLogs from '../pages/MaintenanceLogs';
import SystemDevices from '../pages/SystemDevices';
import Settings from '../pages/Settings';

export const ROUTE_META = {
  '/': {
    title: 'Overview',
    description: 'Plant compressed-air health, leak alerts, pressure trend, and energy opportunity summary',
  },
  '/live': {
    title: 'Live Monitoring',
    description: 'Real-time / demo channel status for 4× INMP441 microphones, pressure transducer, and webcam',
  },
  '/leaks': {
    title: 'Leak Detection',
    description: 'GCC-PHAT audible-band directional localization and multi-sensor leak corroboration',
  },
  '/pressure': {
    title: 'Pressure Analysis',
    description: 'Closed-valve hold tests, pressure decay slope, and evidence interpretation',
  },
  '/energy': {
    title: 'Energy Insights',
    description: 'Estimated avoidable future electrical consumption for fixed-speed load/unload compressors',
  },
  '/maintenance': {
    title: 'Maintenance Logs',
    description: 'Operator workflow, inspection tracking, and post-repair verification retests',
  },
  '/devices': {
    title: 'System Devices',
    description: 'Prototype hardware nodes, sensor roles, and connectivity status',
  },
  '/settings': {
    title: 'Settings',
    description: 'Site configuration, display units, Demo Mode, and backend API connection',
  },
};

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Overview />} />
      <Route path="/live" element={<LiveMonitoring />} />
      <Route path="/leaks" element={<LeakDetection />} />
      <Route path="/pressure" element={<PressureAnalysis />} />
      <Route path="/energy" element={<EnergyInsights />} />
      <Route path="/maintenance" element={<MaintenanceLogs />} />
      <Route path="/devices" element={<SystemDevices />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
