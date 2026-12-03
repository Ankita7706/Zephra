import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Crosshair,
  Gauge,
  Zap,
  ClipboardList,
  Cpu,
  Settings,
  X,
  ShieldAlert,
} from 'lucide-react';
import ZephraLogo from '../ui/ZephraLogo';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/live', label: 'Live Monitoring', icon: Radio },
  { to: '/leaks', label: 'Leak Detection', icon: Crosshair },
  { to: '/pressure', label: 'Pressure Analysis', icon: Gauge },
  { to: '/energy', label: 'Energy Insights', icon: Zap },
  { to: '/maintenance', label: 'Maintenance Logs', icon: ClipboardList },
  { to: '/devices', label: 'System Devices', icon: Cpu },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, onClose }) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#335441]/70 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r-2 border-[#00311e] bg-[#00311e] text-[#fef7e5] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Main Navigation"
      >
        <div className="flex h-20 items-center justify-between border-b-2 border-[#335441] px-5">
          <ZephraLogo size={38} showText theme="dark" />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border-2 border-[#335441] bg-[#fef7e5] p-1 text-[#00311e] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-3.5 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-sm font-bold transition-all ${
                  isActive
                    ? 'border-[#335441] bg-[#fef7e5] text-[#00311e] nb-shadow'
                    : 'border-transparent text-[#AAB883] hover:border-[#335441] hover:bg-[#335441] hover:text-[#fef7e5]'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t-2 border-[#335441] p-3.5">
          <div className="rounded-xl border-2 border-[#335441] bg-[#335441] p-3 text-[11px] leading-relaxed text-[#fef7e5]">
            <div className="flex items-center gap-1.5 font-bold text-[#AAB883]">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Research Prototype</span>
            </div>
            <p className="mt-1">
              Advisory monitoring only. Not a certified industrial safety instrument. Operator approval required.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
