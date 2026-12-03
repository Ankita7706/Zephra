import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  ClipboardCheck,
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Wrench,
  Clock,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MAINTENANCE_STATUSES, updateMaintenanceLog } from '../services/maintenanceService';
import StatCard from '../components/ui/StatCard';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { formatTimestamp } from '../utils/formatters';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/);
  if (!parts[0] || name === 'Unassigned') return '—';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function MaintenanceLogs() {
  const { demoMode, apiBaseUrl, maintenanceLogs, setMaintenanceLogs, addToast } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [sortAsc, setSortAsc] = useState(false);

  const [activeLog, setActiveLog] = useState(null);
  const [editStatus, setEditStatus] = useState('Needs inspection');
  const [editNotes, setEditNotes] = useState('');
  const [retestResult, setRetestResult] = useState('');
  const [confirmRetest, setConfirmRetest] = useState(false);

  const counts = useMemo(() => {
    const map = { All: maintenanceLogs.length };
    MAINTENANCE_STATUSES.forEach((st) => {
      map[st] = maintenanceLogs.filter((l) => l.status === st).length;
    });
    return map;
  }, [maintenanceLogs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...maintenanceLogs]
      .filter((log) => {
        if (statusFilter !== 'All' && log.status !== statusFilter) return false;
        if (severityFilter !== 'All' && log.severity !== severityFilter) return false;
        if (
          q &&
          !log.assetId.toLowerCase().includes(q) &&
          !log.id.toLowerCase().includes(q) &&
          !(log.locationRef || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
        return sortAsc ? diff : -diff;
      });
  }, [maintenanceLogs, search, statusFilter, severityFilter, sortAsc]);

  const openDetail = (log) => {
    setActiveLog(log);
    setEditStatus(log.status);
    setEditNotes(log.notes || '');
    setRetestResult(log.retestResult || '');
    setConfirmRetest(Boolean(log.retestResult));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!activeLog) return;

    if (editStatus === 'Verified' && !retestResult.trim() && !confirmRetest) {
      addToast({
        title: 'Verification requires retest confirmation',
        description:
          'Record a post-repair retest result or check explicit operator confirmation before marking Verified.',
        variant: 'error',
      });
      return;
    }

    const patch = {
      status: editStatus,
      notes: editNotes.trim(),
      retestResult: retestResult.trim() || null,
    };

    try {
      const res = await updateMaintenanceLog({
        demoMode,
        apiBaseUrl,
        id: activeLog.id,
        patch,
      });

      setMaintenanceLogs((prev) =>
        prev.map((item) => (item.id === activeLog.id ? { ...item, ...patch } : item))
      );

      addToast({
        title: `Updated ${activeLog.id}`,
        description: res.persisted
          ? `Saved status "${editStatus}" to backend.`
          : `Demo state updated to "${editStatus}" (not persisted to backend).`,
        variant: 'success',
      });
      setActiveLog(null);
    } catch (err) {
      addToast({
        title: 'Update failed',
        description: err.message || 'Could not update maintenance record.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-5">
      {demoMode && (
        <div className="flex items-start gap-2.5 rounded-xl border-2 border-[#335441] bg-[#00311e] p-3.5 text-xs font-medium text-[#335441] nb-shadow">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-[#335441]" aria-hidden="true" />
          <p>
            <strong>Frontend-Only Demo State:</strong> Status updates, notes, and post-repair retests work interactively
            for demonstration, but are <strong>not persisted</strong> to a backend database in Demo Mode.
          </p>
        </div>
      )}

      {/* Pipeline Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Needs Inspection"
          value={(counts['New'] || 0) + (counts['Needs inspection'] || 0)}
          subtitle="Awaiting field soap-bubble check"
          badge="Open"
          badgeVariant="warning"
          icon={AlertTriangle}
          accent="amber"
        />
        <StatCard
          title="Under Maintenance"
          value={counts['Under maintenance'] || 0}
          subtitle="Assigned to plant technicians"
          badge="In Progress"
          badgeVariant="info"
          icon={Wrench}
          accent="cyan"
        />
        <StatCard
          title="Retest Pending"
          value={(counts['Repaired'] || 0) + (counts['Retest pending'] || 0)}
          subtitle="Awaiting closed-valve hold retest"
          badge="Verification Gate"
          badgeVariant="warning"
          icon={Clock}
          accent="rose"
        />
        <StatCard
          title="Verified Repairs"
          value={counts['Verified'] || 0}
          subtitle="Passed post-repair pressure hold"
          badge="Confirmed"
          badgeVariant="success"
          icon={ShieldCheck}
          accent="emerald"
        />
      </div>

      {/* Status Pipeline Pills & Search Bar */}
      <DataCard>
        <div className="space-y-3.5">
          {/* Quick Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {['All', ...MAINTENANCE_STATUSES].map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#335441] px-3 py-1 text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#335441] text-[#00311e] nb-shadow'
                      : 'bg-white text-[#335441] hover:bg-[#00311e] hover:text-[#fef7e5]'
                  }`}
                >
                  <span>{st}</span>
                  <span
                    className={`rounded-full border border-[#335441] px-1.5 py-0.2 font-mono text-[10px] ${
                      active ? 'bg-[#00311e] text-[#fef7e5]' : 'bg-[#F7E5C1] text-[#335441]'
                    }`}
                  >
                    {counts[st] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#335441]/15 pt-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#335441]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Asset ID, Event ID, or location..."
                aria-label="Search by Asset ID, Event ID, or location"
                className="h-9.5 w-full rounded-xl border-2 border-[#335441] bg-white pl-9 pr-3 text-xs font-medium text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Filter by severity"
                className="h-9.5 rounded-xl border-2 border-[#335441] bg-white px-2.5 text-xs font-bold text-[#335441] focus:outline-none"
              >
                <option value="All">All Severities</option>
                <option value="high">High Severity</option>
                <option value="medium">Medium Severity</option>
                <option value="low">Low Severity</option>
              </select>

              <button
                type="button"
                onClick={() => setSortAsc((v) => !v)}
                className="nb-btn inline-flex h-9.5 items-center gap-1.5 bg-white px-3 text-xs font-bold text-[#335441]"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                {sortAsc ? 'Oldest First' : 'Newest First'}
              </button>
            </div>
          </div>
        </div>
      </DataCard>

      {/* Maintenance Table */}
      <DataCard
        title={`Leak & Anomaly Records (${filteredLogs.length})`}
        subtitle="Click Inspect / Update to change workflow status, add notes, or log a post-repair retest"
        noPadding
      >
        {filteredLogs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching records"
              description="Try clearing your search or status filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#335441] bg-[#00311e] text-[11px] font-extrabold uppercase tracking-wider text-[#335441]">
                <tr>
                  <th className="px-4 py-3">Asset &amp; Location</th>
                  <th className="px-4 py-3">Evidence</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Technician</th>
                  <th className="px-4 py-3">Est. Opportunity</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[#335441]/15">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#00311e] hover:text-[#fef7e5]/30 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold text-[#335441]">{log.assetId}</span>
                        <span className="rounded-md border border-[#335441] bg-[#F7E5C1] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#335441]">
                          {log.id}
                        </span>
                      </div>
                      <span className="mt-0.5 block text-[11px] font-medium text-[#335441]/75">{log.locationRef}</span>
                      <span className="mt-0.5 block font-mono text-[10px] font-bold text-[#335441]/55">
                        {formatTimestamp(log.timestamp)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex w-fit items-center rounded-md border border-[#335441] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#335441]">
                          Acoustic: {log.acousticScore ?? '—'}
                        </span>
                        <span className="inline-flex w-fit items-center rounded-md border border-[#335441] bg-[#F7E5C1] px-2 py-0.5 font-mono text-[10px] font-bold text-[#335441]">
                          Decay: {log.pressureDecayKpaPerMin} kPa/min
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        variant={log.severity === 'high' ? 'danger' : log.severity === 'medium' ? 'warning' : 'neutral'}
                      >
                        {log.severity}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge dot>{log.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#335441] bg-[#00311e] text-[10px] font-extrabold text-[#335441]">
                          {getInitials(log.assignedTechnician)}
                        </span>
                        <span className="font-bold text-[#335441]">{log.assignedTechnician || 'Unassigned'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] font-bold text-[#335441]/80">
                      {log.estimatedSavingsRange || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(log)}
                        className="nb-btn inline-flex items-center gap-1.5 bg-[#00311e] px-3 py-1.5 text-[11px] font-bold text-[#335441]"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Inspect / Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataCard>

      {/* Maintenance Detail & Retest Modal */}
      <Modal
        isOpen={Boolean(activeLog)}
        onClose={() => setActiveLog(null)}
        title={activeLog ? `${activeLog.assetId} (${activeLog.id})` : ''}
        subtitle={activeLog?.locationRef}
        maxWidth="max-w-2xl"
      >
        {activeLog && (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3.5 sm:grid-cols-2">
              <div>
                <span className="font-bold text-[#335441]/65">Acoustic Evidence</span>
                <p className="mt-0.5 font-bold text-[#335441]">
                  Score {activeLog.acousticScore ?? '—'} • Coherence{' '}
                  {activeLog.correlationConfidence !== null
                    ? `${(activeLog.correlationConfidence * 100).toFixed(0)}%`
                    : '—'}
                </p>
              </div>
              <div>
                <span className="font-bold text-[#335441]/65">Pressure Evidence</span>
                <p className="mt-0.5 font-mono font-extrabold text-[#335441]">
                  {activeLog.pressureDecayKpaPerMin} kPa/min
                </p>
              </div>
              <div>
                <span className="font-bold text-[#335441]/65">Est. Savings Range</span>
                <p className="mt-0.5 font-bold text-[#335441]">{activeLog.estimatedSavingsRange || '—'}</p>
              </div>
              <div>
                <span className="font-bold text-[#335441]/65">Repair Cost / Technician</span>
                <p className="mt-0.5 font-bold text-[#335441]">
                  {activeLog.repairCost || '—'} • {activeLog.assignedTechnician || 'Unassigned'}
                </p>
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#335441]">
                Workflow Status
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-2 text-xs font-bold text-[#335441] focus:outline-none"
                >
                  {MAINTENANCE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#335441]/75">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#335441]" />
                Marking &ldquo;Repaired&rdquo; does not automatically verify a fix. Verification requires a post-repair
                retest result or explicit operator confirmation.
              </p>
            </div>

            <div>
              <label className="block font-bold text-[#335441]">
                Post-Repair Retest Result
                <input
                  type="text"
                  value={retestResult}
                  onChange={(e) => setRetestResult(e.target.value)}
                  placeholder="e.g. Passed — 10 min closed-valve hold stable at -0.04 kPa/min"
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-2 text-xs font-medium text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>
            </div>

            {editStatus === 'Verified' && (
              <label className="flex items-center gap-2 rounded-xl border-2 border-[#335441] bg-[#00311e] px-3 py-2.5 text-[11px] font-bold text-[#335441]">
                <input
                  type="checkbox"
                  checked={confirmRetest}
                  onChange={(e) => setConfirmRetest(e.target.checked)}
                  className="h-4 w-4 accent-[#335441]"
                />
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#335441]" />
                <span>Operator confirms post-repair pressure hold &amp; acoustic baseline retest passed.</span>
              </label>
            )}

            <div>
              <label className="block font-bold text-[#335441]">
                Maintenance Notes
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-2 text-xs font-medium text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 border-t-2 border-[#335441]/15 pt-3">
              <button
                type="button"
                onClick={() => setActiveLog(null)}
                className="nb-btn bg-white px-4 py-2 text-xs font-bold text-[#335441]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="nb-btn bg-[#335441] px-5 py-2 text-xs font-bold text-white"
              >
                Save Record
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
