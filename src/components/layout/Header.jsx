import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Menu,
  User,
  CheckCheck,
  Building2,
  Settings,
  Info,
  LogOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatusBadge from '../ui/StatusBadge';
import { formatRelativeTime } from '../../utils/formatters';

export default function Header({ title, description, onOpenMobileMenu }) {
  const {
    user,
    logout,
    plants,
    selectedPlantId,
    setSelectedPlantId,
    connectionStatus,
    notifications,
    markAllNotificationsRead,
    addToast,
  } = useApp();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const badgeVariant =
    connectionStatus === 'Online' ? 'success' : connectionStatus === 'Demo Mode' ? 'info' : 'danger';

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#335441] bg-[#00311e]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="nb-btn flex h-9 w-9 items-center justify-center bg-[#fef7e5] text-[#00311e] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display truncate text-xl font-extrabold text-[#fef7e5]">{title}</h1>
            {description && <p className="truncate text-xs font-medium text-[#AAB883]">{description}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Plant / Site Selector */}
          <div className="relative flex items-center">
            <Building2 className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#335441]" aria-hidden="true" />
            <label htmlFor="plant-selector" className="sr-only">
              Select Plant or Site
            </label>
            <select
              id="plant-selector"
              value={selectedPlantId}
              onChange={(e) => {
                setSelectedPlantId(e.target.value);
                const chosen = plants.find((p) => p.id === e.target.value);
                addToast({
                  title: 'Site switched',
                  description: chosen?.name || 'Updated active monitoring site',
                  variant: 'info',
                });
              }}
              className="h-9 rounded-xl border-2 border-[#335441] bg-white pl-8 pr-7 text-xs font-bold text-[#335441] nb-shadow focus:outline-none"
            >
              {plants.map((plant) => (
                <option key={plant.id} value={plant.id}>
                  {plant.shortName}
                </option>
              ))}
            </select>
          </div>

          {/* Connection Status */}
          <StatusBadge variant={badgeVariant} dot>
            {connectionStatus}
          </StatusBadge>

          {/* Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="nb-btn relative flex h-9 w-9 items-center justify-center bg-white text-[#335441]"
              aria-label="Notifications"
              aria-expanded={notifOpen}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-[#335441] bg-[#335441] px-1 text-[10px] font-bold text-[#00311e]">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border-2 border-[#335441] bg-white nb-shadow-lg">
                <div className="flex items-center justify-between border-b-2 border-[#335441] bg-[#00311e] px-4 py-2.5 rounded-t-[10px]">
                  <span className="font-display text-xs font-extrabold text-[#335441]">System Notifications</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#335441] underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 divide-y-2 divide-[#335441]/10 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className={`px-4 py-2.5 ${n.read ? 'bg-white' : 'bg-[#00311e]/35'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-[#335441]">{n.title}</p>
                        {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#335441]" />}
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-[#335441]/75">{n.detail}</p>
                      <p className="mt-1 font-mono text-[10px] text-[#335441]/55">{formatRelativeTime(n.timestamp)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="nb-btn flex h-9 items-center gap-2 bg-[#335441] px-3 text-xs font-bold text-white"
              aria-expanded={profileOpen}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-md border border-[#335441] bg-[#00311e] text-[#fef7e5]">
                <User className="h-3 w-3" />
              </span>
              <span className="hidden sm:inline">{user?.name || 'Plant Operator'}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#00311e]" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border-2 border-[#335441] bg-white py-1.5 nb-shadow-lg">
                <div className="border-b-2 border-[#335441]/15 px-3.5 py-2">
                  <p className="font-display text-xs font-extrabold text-[#335441]">{user?.name || 'Operator Session'}</p>
                  <p className="text-[11px] font-medium text-[#335441]/70">{user?.role || 'Maintenance & Energy Team'}</p>
                </div>
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#335441] hover:bg-[#00311e] hover:text-[#fef7e5]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Settings &amp; API Connection
                </Link>
                <Link
                  to="/devices"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#335441] hover:bg-[#00311e] hover:text-[#fef7e5]"
                >
                  <Info className="h-3.5 w-3.5" />
                  Hardware &amp; Prototype Scope
                </Link>
                <div className="my-1 border-t-2 border-[#335441]/15" />
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                    addToast({ title: 'Signed out', description: 'Operator session ended.', variant: 'info' });
                    navigate('/login', { replace: true });
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs font-bold text-[#335441] hover:bg-[#335441] hover:text-[#00311e]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
