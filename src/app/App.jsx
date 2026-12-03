import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from '../context/AppContext';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';
import ToastContainer from '../components/ui/Toast';
import AppRoutes, { ROUTE_META } from './routes';
import AuthPortal from '../pages/AuthPortal';

function DashboardShell() {
  const { user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const meta = ROUTE_META[pathname] || ROUTE_META['/'];

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          title={meta.title}
          description={meta.description}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <PageContainer>
          <AppRoutes />
        </PageContainer>
      </div>
    </div>
  );
}

function RootRouter() {
  const { user } = useApp();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <AuthPortal initialMode="login" />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <AuthPortal initialMode="register" />}
      />
      <Route path="/*" element={<DashboardShell />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <RootRouter />
        <ToastContainer />
      </AppProvider>
    </BrowserRouter>
  );
}
