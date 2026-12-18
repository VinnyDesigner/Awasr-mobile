import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudOff,
  Loader2,
  Navigation,
  RefreshCw,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import type { GeoCoordinate, SyncStatus, TaskBusinessStatus, TaskPriority } from '../types/gis';

export const TaskStatusBadge: React.FC<{ status: TaskBusinessStatus }> = ({ status }) => {
  const styles: Record<TaskBusinessStatus, string> = {
    Assigned: 'bg-[#74158C]/10 text-[#74158C] border-[#74158C]/20',
    'In Progress': 'bg-[#009CA6]/12 text-[#007B83] border-[#009CA6]/25',
    Draft: 'bg-slate-100 text-slate-700 border-slate-200',
    Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
    'Under QA Review': 'bg-amber-50 text-amber-800 border-amber-200',
    'Returned for Correction': 'bg-red-50 text-[#DC2626] border-red-200',
    Approved: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
    Completed: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles[status]}`}
    >
      {status === 'Returned for Correction' && <AlertTriangle className="h-3 w-3" />}
      {(status === 'Completed' || status === 'Approved') && <CheckCircle2 className="h-3 w-3" />}
      {status === 'Under QA Review' && <Clock className="h-3 w-3" />}
      {status}
    </span>
  );
};

export const SyncStatusBadge: React.FC<{ status: SyncStatus }> = ({ status }) => {
  const config: Record<SyncStatus, { cls: string; icon: React.ReactNode }> = {
    Synced: {
      cls: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    'Pending Sync': {
      cls: 'bg-amber-50 text-[#D97706] border-amber-200',
      icon: <CloudOff className="h-3 w-3" />,
    },
    Syncing: {
      cls: 'bg-sky-50 text-sky-700 border-sky-200',
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
    },
    'Sync Failed': {
      cls: 'bg-red-50 text-[#DC2626] border-red-200',
      icon: <AlertTriangle className="h-3 w-3" />,
    },
    Conflict: {
      cls: 'bg-rose-50 text-[#DC2626] border-rose-300',
      icon: <ShieldAlert className="h-3 w-3" />,
    },
  };

  const item = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${item.cls}`}
    >
      {item.icon}
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: TaskPriority }> = ({ priority }) => {
  const styles: Record<TaskPriority, string> = {
    Critical: 'bg-[#DC2626] text-white',
    High: 'bg-[#AD008B] text-white',
    Medium: 'bg-[#D97706]/15 text-[#B45309]',
    Low: 'bg-slate-100 text-slate-600',
  };

  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${styles[priority]}`}>
      {priority}
    </span>
  );
};

export const GpsAccuracyIndicator: React.FC<{
  gps: GeoCoordinate | null;
  status: 'idle' | 'acquiring' | 'ready' | 'poor' | 'unavailable' | 'denied';
  thresholdMeters: number;
  onRefresh?: () => void;
}> = ({ gps, status, thresholdMeters, onRefresh }) => {
  const accuracy = gps?.accuracyMeters;
  const isGood = status === 'ready' && (accuracy ?? 99) <= thresholdMeters;

  const badgeTone =
    status === 'acquiring'
      ? 'bg-sky-50 text-sky-700 border-sky-200'
      : status === 'denied' || status === 'unavailable'
        ? 'bg-red-50 text-[#DC2626] border-red-200'
        : isGood
          ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
          : 'bg-amber-50 text-[#D97706] border-amber-200';

  return (
    <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${badgeTone}`}>
      <div className="flex items-center gap-2 min-w-0">
        <Navigation className={`h-4 w-4 shrink-0 ${status === 'acquiring' ? 'animate-pulse' : ''}`} />
        <div className="min-w-0">
          <div className="font-semibold truncate">
            {status === 'acquiring' && 'Acquiring GNSS fix...'}
            {status === 'denied' && 'Location Permission Denied'}
            {status === 'unavailable' && 'GPS Signal Unavailable'}
            {(status === 'ready' || status === 'poor') && gps && (
              <>
                {gps.lat.toFixed(5)}°N, {gps.lng.toFixed(5)}°E{' '}
                <span className="font-bold">(±{accuracy?.toFixed(1) ?? '?'}m)</span>
              </>
            )}
          </div>
          <div className="text-[11px] opacity-85 truncate">
            {gps?.source === 'simulated'
              ? 'Demo Oman GPS • Consumer-grade positioning'
              : gps?.source === 'manual'
                ? 'Manually placed coordinate'
                : gps?.source === 'gps'
                  ? 'Live Device GNSS'
                  : 'Tap refresh to acquire location'}
            {accuracy && accuracy > thresholdMeters ? ` • Exceeds ${thresholdMeters}m threshold` : ''}
          </div>
        </div>
      </div>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          className="touch-target flex items-center justify-center rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] font-bold shadow-xs hover:bg-white active:scale-95 transition"
          aria-label="Reacquire GPS"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1 ${status === 'acquiring' ? 'animate-spin' : ''}`} />
          Fix
        </button>
      )}
    </div>
  );
};

export const OfflineBanner: React.FC<{
  pendingCount: number;
  onOpenSync: () => void;
}> = ({ pendingCount, onOpenSync }) => (
  <div className="flex items-center justify-between gap-2 bg-[#161C30] px-3.5 py-2 text-white border-b border-white/10">
    <div className="flex items-center gap-2 min-w-0">
      <WifiOff className="h-4 w-4 shrink-0 text-[#F59E0B]" />
      <div className="min-w-0">
        <p className="text-[12px] font-bold leading-tight">Offline Field Mode Active</p>
        <p className="text-[10.5px] text-slate-300 truncate">
          Changes save to local storage • {pendingCount} pending sync
        </p>
      </div>
    </div>
    <button
      type="button"
      onClick={onOpenSync}
      className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25"
    >
      Queue
    </button>
  </div>
);
