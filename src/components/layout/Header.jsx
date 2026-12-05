import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Search,
  ArrowRight,
  X,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatusBadge from '../ui/StatusBadge';
import ThemeToggle from '../ui/ThemeToggle';
import { formatRelativeTime } from '../../utils/formatters';

const QUICK_PAGES = [
  { to: '/', label: 'Overview', group: 'Monitoring' },
  { to: '/live', label: 'Live Monitoring', group: 'Monitoring' },
  { to: '/leaks', label: 'Leak Detection', group: 'Monitoring' },
  { to: '/pressure', label: 'Pressure Analysis', group: 'Monitoring' },
  { to: '/energy', label: 'Energy Insights', group: 'Operations' },
  { to: '/maintenance', label: 'Maintenance Logs', group: 'Operations' },
  { to: '/devices', label: 'System Devices', group: 'Operations' },
  { to: '/thermal', label: 'Thermal Monitoring', group: 'Monitoring' },
  { to: '/acoustics', label: 'Acoustic Analytics', group: 'Monitoring' },
  { to: '/sensors', label: 'Sensor Monitoring', group: 'Monitoring' },
  { to: '/hardware', label: 'Hardware Diagnostics', group: 'Operations' },
  { to: '/ml', label: 'Machine Learning', group: 'Operations' },
  { to: '/datasets', label: 'Dataset Management', group: 'Operations' },
  { to: '/settings', label: 'Settings', group: 'Operations' },
];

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
    maintenanceLogs,
    addToast,
  } = useApp();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [plantOpen, setPlantOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const plantRef = useRef(null);
  const searchInputRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (plantRef.current && !plantRef.current.contains(e.target)) setPlantOpen(false);
    };
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 25);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setPlantOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = QUICK_PAGES.filter(
      (p) => !q || p.label.toLowerCase().includes(q) || p.group.toLowerCase().includes(q)
    ).map((p) => ({
      id: `page-${p.to}`,
      title: p.label,
      subtitle: `${p.group} Page`,
      to: p.to,
      tag: 'Page',
    }));

    const assets = q
      ? maintenanceLogs
          .filter(
            (l) =>
              l.assetId.toLowerCase().includes(q) ||
              l.id.toLowerCase().includes(q) ||
              (l.locationRef || '').toLowerCase().includes(q)
          )
          .slice(0, 4)
          .map((l) => ({
            id: `asset-${l.id}`,
            title: l.assetId,
            subtitle: `${l.id} • ${l.status}`,
            to: '/maintenance',
            tag: 'Asset',
          }))
      : [];

    return [...pages, ...assets].slice(0, 8);
  }, [query, maintenanceLogs]);

  const badgeVariant =
    connectionStatus === 'Online' ? 'success' : connectionStatus === 'Demo Mode' ? 'info' : 'danger';

  return (
    <>
      <header className="sticky top-0 z-30 border-b-2 border-[#335441] bg-white">
        <div className="flex h-18 items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Mobile Menu + Clean Page Title & Subtitle */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="nb-btn flex h-9 w-9 shrink-0 items-center justify-center bg-[#fef7e5] text-[#00311e] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display truncate text-xl font-extrabold leading-tight text-[#00311e]">
                {title}
              </h1>
            </div>
          </div>

          {/* Right: Balanced, Uncluttered Controls */}
          <div className="flex items-center gap-2.5">
            {/* Compact Quick Jump Trigger */}
            <button
              type="button"
              onClick={() => {
                setPaletteOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 25);
              }}
              className="nb-btn hidden h-9 items-center gap-2 bg-[#fef7e5] px-3 text-xs font-bold text-[#00311e] lg:inline-flex"
              aria-label="Quick jump (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search</span>
              <kbd className="rounded border border-[#335441]/40 bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#335441]">
                Ctrl K
              </kbd>
            </button>

            {/* Custom Plant / Site Selector Dropdown */}
            <div className="relative hidden sm:block" ref={plantRef}>
              <button
                type="button"
                onClick={() => setPlantOpen((v) => !v)}
                className="nb-btn flex h-9 items-center gap-2 bg-[#fef7e5] px-3 text-xs font-bold text-[#00311e]"
                aria-label="Select Plant or Site"
                aria-expanded={plantOpen}
              >
                <Building2 className="h-3.5 w-3.5 text-[#00311e]" aria-hidden="true" />
                <span>{(plants.find((p) => p.id === selectedPlantId) || plants[0])?.shortName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#00311e]" aria-hidden="true" />
              </button>

              {plantOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border-2 border-[#335441] bg-white py-1.5 nb-shadow-lg">
                  <div className="border-b-2 border-[#335441]/15 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-wider text-[#335441]/75">
                    Select Monitoring Site
                  </div>
                  <div className="p-1.5 space-y-1">
                    {plants.map((plant) => {
                      const active = plant.id === selectedPlantId;
                      return (
                        <button
                          key={plant.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlantId(plant.id);
                            setPlantOpen(false);
                            addToast({
                              title: 'Site switched',
                              description: plant.name,
                              variant: 'info',
                            });
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'bg-[#AAB883] text-[#00311e] font-extrabold'
                              : 'text-[#335441] font-bold hover:bg-[#fef7e5] hover:text-[#00311e]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate">{plant.shortName}</p>
                            <p className="truncate text-[10px] font-medium opacity-80">{plant.location}</p>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#00311e]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Connection Status */}
            <StatusBadge variant={badgeVariant} dot className="hidden md:inline-flex h-9 px-3">
              {connectionStatus}
            </StatusBadge>

            <ThemeToggle />

            {/* Notifications Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="nb-btn relative flex h-9 w-9 items-center justify-center bg-[#fef7e5] text-[#00311e]"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-[#335441] bg-[#AAB883] px-1 text-[10px] font-extrabold text-[#00311e]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border-2 border-[#335441] bg-white nb-shadow-lg">
                  <div className="flex items-center justify-between border-b-2 border-[#335441] bg-[#00311e] px-4 py-2.5 text-[#fef7e5] rounded-t-[10px]">
                    <span className="font-display text-xs font-extrabold">System Notifications</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#AAB883] underline hover:text-[#fef7e5]"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 divide-y-2 divide-[#335441]/10 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(n.type === 'leak' ? '/leaks' : '/maintenance');
                        }}
                        className={`block w-full px-4 py-2.5 text-left transition-colors hover:bg-[#AAB883]/25 ${
                          n.read ? 'bg-white' : 'bg-[#fef7e5]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-[#00311e]">{n.title}</p>
                          {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#00311e]" />}
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-[#335441]/80">{n.detail}</p>
                        <p className="mt-1 font-mono text-[10px] text-[#335441]/60">{formatRelativeTime(n.timestamp)}</p>
                      </button>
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
                className="nb-btn flex h-9 items-center gap-2 bg-[#00311e] px-3 text-xs font-bold text-[#fef7e5]"
                aria-expanded={profileOpen}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md border border-[#335441] bg-[#AAB883] text-[#00311e]">
                  <User className="h-3 w-3" />
                </span>
                <span className="hidden sm:inline">{user?.name || 'Plant Operator'}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#AAB883]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border-2 border-[#335441] bg-white py-1.5 nb-shadow-lg">
                  <div className="border-b-2 border-[#335441]/15 px-3.5 py-2">
                    <p className="font-display text-xs font-extrabold text-[#00311e]">{user?.name || 'Operator Session'}</p>
                    <p className="text-[11px] font-medium text-[#335441]/75">{user?.role || 'Maintenance & Energy Team'}</p>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#335441] hover:bg-[#fef7e5] hover:text-[#00311e]"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Settings &amp; API Connection
                  </Link>
                  <Link
                    to="/devices"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#335441] hover:bg-[#fef7e5] hover:text-[#00311e]"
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
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs font-bold text-[#00311e] hover:bg-[#00311e] hover:text-[#fef7e5]"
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

      {/* Quick Jump Command Palette Modal */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#00311e]/70 px-4 pt-24"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Jump Navigation"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border-2 border-[#335441] bg-white nb-shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b-2 border-[#335441] bg-[#fef7e5] px-4 py-3">
              <Search className="h-4 w-4 text-[#00311e]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to page or search asset ID (e.g. TYRE-SURR-VALVE-01)..."
                className="flex-1 bg-transparent text-xs font-bold text-[#00311e] placeholder:text-[#335441]/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded-lg border border-[#335441] bg-white p-1 text-[#00311e] hover:bg-[#AAB883]"
                aria-label="Close quick jump"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-72 divide-y divide-[#335441]/10 overflow-y-auto p-2">
              {searchResults.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs font-medium text-[#335441]/70">
                  No matching pages or assets found.
                </p>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPaletteOpen(false);
                      setQuery('');
                      navigate(item.to);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-[#fef7e5] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#00311e]">{item.title}</p>
                      <p className="truncate text-[11px] font-medium text-[#335441]/75">{item.subtitle}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#335441] bg-[#AAB883] px-2 py-0.5 text-[10px] font-bold text-[#00311e]">
                      {item.tag}
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
