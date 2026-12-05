import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Crosshair,
  Gauge,
  Zap,
  ClipboardList,
  Cpu,
  Thermometer,
  AudioWaveform,
  Activity,
  Brain,
  Database,
  Wrench,
  Settings,
  X,
  ShieldAlert,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ZephraLogo from '../ui/ZephraLogo';

export const NAV_GROUPS = [
  {
    label: 'Monitoring',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/live', label: 'Live Monitoring', icon: Radio, pulse: true },
      { to: '/leaks', label: 'Leak Detection', icon: Crosshair, badgeKey: 'openLeaks' },
      { to: '/pressure', label: 'Pressure Analysis', icon: Gauge },
      { to: '/thermal', label: 'Thermal Monitoring', icon: Thermometer },
      { to: '/acoustics', label: 'Acoustic Analytics', icon: AudioWaveform },
      { to: '/sensors', label: 'Sensor Monitoring', icon: Activity },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/energy', label: 'Energy Insights', icon: Zap },
      { to: '/maintenance', label: 'Maintenance Logs', icon: ClipboardList, badgeKey: 'activeWorkflow' },
      { to: '/hardware', label: 'Hardware Diagnostics', icon: Wrench },
      { to: '/ml', label: 'Machine Learning', icon: Brain },
      { to: '/datasets', label: 'Dataset Management', icon: Database },
      { to: '/devices', label: 'System Devices', icon: Cpu },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { maintenanceLogs, demoMode, selectedPlant } = useApp();
  const [collapsed, setCollapsed] = useState(false);

  const openLeaks = maintenanceLogs.filter((l) => ['New', 'Needs inspection'].includes(l.status)).length;
  const activeWorkflow = maintenanceLogs.filter((l) =>
    ['Needs inspection', 'Under maintenance', 'Retest pending'].includes(l.status)
  ).length;

  const badgeCounts = { openLeaks, activeWorkflow };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#00311e]/70 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r-2 border-[#335441] bg-[#00311e] text-[#fef7e5] transition-all duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-20' : 'w-64'}`}
        aria-label="Main Navigation"
      >
        {/* Brand Header */}
        <div className="flex h-18 items-center justify-between border-b-2 border-[#335441] px-4">
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="mx-auto hidden lg:flex items-center justify-center"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ZephraLogo size={36} showText={false} theme="dark" />
            </button>
          ) : (
            <ZephraLogo size={36} showText theme="dark" />
          )}

          {/* Mobile Close */}
          <button
            type="button"
            onClick={onClose}
            className="nb-btn flex h-8 w-8 items-center justify-center bg-[#fef7e5] text-[#00311e] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Desktop Collapse Button */}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="hidden h-8 w-8 items-center justify-center rounded-lg border-2 border-[#335441] bg-[#335441] text-[#fef7e5] transition-colors hover:bg-[#AAB883] hover:text-[#00311e] lg:inline-flex"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Active Plant Mini-Card */}
        {!collapsed ? (
          <div className="mx-3 mt-3 rounded-xl border-2 border-[#335441] bg-[#335441] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#AAB883]">
                Active Site
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#AAB883]/40 bg-[#00311e] px-2 py-0.5 text-[10px] font-bold text-[#fef7e5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#AAB883]" />
                {demoMode ? 'Demo' : 'Live'}
              </span>
            </div>
            <p className="mt-1 truncate text-xs font-bold text-[#fef7e5]">{selectedPlant.shortName}</p>
          </div>
        ) : (
          <div className="hidden justify-center border-b-2 border-[#335441] py-2 lg:flex">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#335441] bg-[#335441] text-[#fef7e5] transition-colors hover:bg-[#AAB883] hover:text-[#00311e]"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1.5">
              {!collapsed && (
                <p className="px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-[#AAB883]/85">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon, end, pulse, badgeKey }) => {
                  const badgeVal = badgeKey ? badgeCounts[badgeKey] : 0;
                  return (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      onClick={onClose}
                      title={collapsed ? label : undefined}
                      className={({ isActive }) =>
                        `group relative flex items-center ${
                          collapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                        } rounded-xl border-2 py-2 text-xs font-bold transition-all duration-150 ${
                          isActive
                            ? 'border-[#335441] bg-[#fef7e5] text-[#00311e] nb-shadow'
                            : 'border-transparent text-[#fef7e5]/85 hover:border-[#335441] hover:bg-[#335441] hover:text-[#fef7e5]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                isActive
                                  ? 'border-[#00311e] bg-[#AAB883] text-[#00311e]'
                                  : 'border-[#335441] bg-[#335441] text-[#AAB883] group-hover:bg-[#00311e] group-hover:text-[#fef7e5]'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            {!collapsed && <span className="truncate">{label}</span>}
                          </div>

                          {!collapsed && (
                            <div className="flex items-center gap-1.5">
                              {pulse && (
                                <span className="relative flex h-2 w-2" title={demoMode ? 'Demo feed' : 'Live feed'}>
                                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#AAB883] opacity-75" />
                                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#AAB883]" />
                                </span>
                              )}
                              {badgeVal > 0 && (
                                <span
                                  className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-extrabold leading-none ${
                                    isActive
                                      ? 'border-[#00311e] bg-[#00311e] text-[#fef7e5]'
                                      : 'border-[#335441] bg-[#AAB883] text-[#00311e]'
                                  }`}
                                >
                                  {badgeVal}
                                </span>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Compact Prototype Footer */}
        <div className="border-t-2 border-[#335441] p-3">
          {collapsed ? (
            <div
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#335441] text-[#AAB883]"
              title="Research Prototype — Advisory monitoring only"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#335441] bg-[#335441] px-3 py-2 text-[11px] font-bold text-[#AAB883]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Prototype Only</span>
              </span>
              <span className="rounded-full border border-[#AAB883]/40 bg-[#00311e] px-2 py-0.5 font-mono text-[9px] text-[#fef7e5]">
                {demoMode ? 'DEMO' : 'API'}
              </span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
