import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  Compass,
  HardDriveDownload,
  Map as MapIcon,
  MapPin,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { OmanGisMap } from '../components/OmanGisMap';
import { PriorityBadge, TaskStatusBadge } from '../components/StatusBadges';
import { useFieldApp } from '../context/FieldAppContext';

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    tasks,
    assets,
    offlineAreas,
    auditEvents,
    isOnline,
    pendingSyncCount,
    currentGps,
    runSyncNow,
    isSyncing,
  } = useFieldApp();

  const stats = useMemo(() => {
    const inProgress = tasks.filter((t) => t.status === 'In Progress');
    const completed = tasks.filter((t) => t.status === 'Completed' || t.status === 'Approved');
    const highPriority = tasks.filter(
      (t) => (t.priority === 'High' || t.priority === 'Critical') && t.status !== 'Completed'
    );
    const returned = tasks.filter((t) => t.status === 'Returned for Correction');
    const activeTask = inProgress[0] || tasks.find((t) => t.status === 'Assigned');
    return {
      todayCount: tasks.filter((t) => t.status !== 'Completed').length,
      inProgressCount: inProgress.length,
      completedCount: completed.length,
      highPriorityCount: highPriority.length,
      returnedCount: returned.length,
      activeTask,
    };
  }, [tasks]);

  const downloadedAreas = offlineAreas.filter((a) => a.downloaded);
  const assignedAssetIds = useMemo(() => new Set(tasks.map((t) => t.assetId)), [tasks]);

  const todayFormatted = new Intl.DateTimeFormat('en-OM', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date('2026-12-18T11:30:00+04:00'));

  return (
    <MobileShell>
      <div className="space-y-4 pb-3">
        {/* Personalized Crystal Glass Field Greeting Card */}
        <section className="crystal-dark relative overflow-hidden rounded-2xl p-4 text-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5EEAD4]">
                {todayFormatted} • {session?.region || 'Muscat – Seeb'}
              </p>
              <h2 className="mt-1 text-[21px] font-extrabold leading-tight">
                Marhaba, {session?.name || 'Field Engineer 01'}
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-200">
                Connected Field Operations • Demonstration Dataset
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                isOnline ? 'bg-emerald-500/20 text-emerald-200' : 'bg-amber-500/25 text-amber-200'
              }`}
            >
              {isOnline ? 'Connected' : 'Offline Ready'}
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-4 gap-2 border-t border-white/15 pt-3 text-center">
            <MetricPill label="Today" value={stats.todayCount} onClick={() => navigate('/tasks')} />
            <MetricPill label="Active" value={stats.inProgressCount} onClick={() => navigate('/tasks?status=In%20Progress')} />
            <MetricPill label="Priority" value={stats.highPriorityCount} highlight onClick={() => navigate('/tasks')} />
            <MetricPill label="Done" value={stats.completedCount} onClick={() => navigate('/tasks?status=Completed')} />
          </div>
        </section>

        {/* Returned / Sync Alert Banner */}
        {stats.returnedCount > 0 && (
          <button
            type="button"
            onClick={() => navigate('/tasks/WO-2026-0139')}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-3 text-left active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
                <AlertTriangle className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#991B1B]">
                  {stats.returnedCount} Assignment Returned for Correction
                </p>
                <p className="text-[11.5px] text-[#7F1D1D] truncate">
                  Tap to review QA comments on WO-2026-0139
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#DC2626]" />
          </button>
        )}

        {/* Continue Active Task */}
        {stats.activeTask && (
          <section className="crystal-card rounded-2xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#009CA6]">
                {stats.activeTask.status === 'In Progress' ? 'Continue Active Task' : 'Next Priority Assignment'}
              </span>
              <PriorityBadge priority={stats.activeTask.priority} />
            </div>
            <div className="mt-1.5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-[15.5px] font-bold text-[#172033] truncate">{stats.activeTask.title}</h3>
                <p className="text-[12px] text-[#64748B] truncate">
                  {stats.activeTask.workOrderId} • {stats.activeTask.assetId} • {stats.activeTask.locationLabel}
                </p>
              </div>
              <TaskStatusBadge status={stats.activeTask.status} />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => navigate(`/tasks/${stats.activeTask!.workOrderId}`)}
                className="touch-target flex-1 rounded-xl bg-[#74158C] px-3 py-2 text-[13.5px] font-semibold text-white active:scale-95 transition"
              >
                {stats.activeTask.status === 'In Progress' ? 'Continue Task' : 'Open Assignment'}
              </button>
              <button
                type="button"
                onClick={() => navigate(`/map?asset=${stats.activeTask!.assetId}`)}
                className="touch-target flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[13px] font-semibold text-[#172033]"
              >
                <MapPin className="h-4 w-4 text-[#009CA6]" />
              </button>
            </div>
          </section>
        )}

        {/* Quick Actions Grid */}
        <section>
          <h3 className="mb-2 text-[14px] font-bold text-[#172033]">Quick Field Actions</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <QuickActionCard
              icon={<ClipboardList className="h-5 w-5 text-[#74158C]" />}
              title="View My Tasks"
              subtitle={`${stats.todayCount} open work orders`}
              onClick={() => navigate('/tasks')}
            />
            <QuickActionCard
              icon={<MapIcon className="h-5 w-5 text-[#009CA6]" />}
              title="Open Field Map"
              subtitle="Oman GIS layers"
              onClick={() => navigate('/map')}
            />
            <QuickActionCard
              icon={<PlusCircle className="h-5 w-5 text-[#AD008B]" />}
              title="Capture Asset"
              subtitle="GPS-enabled workflow"
              onClick={() => navigate('/capture/asset')}
            />
            <QuickActionCard
              icon={<Compass className="h-5 w-5 text-[#D97706]" />}
              title="Start Survey"
              subtitle="SURV-2026-041 active"
              onClick={() => navigate('/surveys/SURV-2026-041')}
            />
          </div>
          <button
            type="button"
            onClick={() => (pendingSyncCount > 0 && isOnline ? void runSyncNow() : navigate('/sync'))}
            className="crystal-card mt-2.5 flex w-full min-h-[46px] items-center justify-between rounded-2xl px-3.5 py-2.5 text-left active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#009CA6]/10 text-[#009CA6]">
                <RefreshCw className={`h-4.5 w-4.5 ${isSyncing ? 'animate-spin' : ''}`} />
              </div>
              <div>
                <p className="text-[13.5px] font-bold text-[#172033]">Synchronize Data</p>
                <p className="text-[11.5px] text-[#64748B]">
                  {pendingSyncCount} pending item(s) • Offline maps: {downloadedAreas.length}/{offlineAreas.length} cached
                </p>
              </div>
            </div>
            <span className="rounded-lg bg-[#74158C]/10 px-2.5 py-1 text-[11.5px] font-bold text-[#74158C]">
              {isOnline && pendingSyncCount > 0 ? 'Sync Now' : 'Manage'}
            </span>
          </button>
        </section>

        {/* Compact Nearby Assets ArcGIS Map */}
        <section className="crystal-card overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100">
            <div>
              <h3 className="text-[14px] font-bold text-[#172033]">Nearby Assigned Assets</h3>
              <p className="text-[11px] text-[#64748B]">Seeb, Muscat Governorate • {assets.length} GIS features</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/map')}
              className="text-[12px] font-bold text-[#74158C]"
            >
              Full Map →
            </button>
          </div>
          <div className="relative h-44 w-full">
            <OmanGisMap
              assets={assets}
              assignedAssetIds={assignedAssetIds}
              currentGps={currentGps}
              zoom={15.6}
              isOnline={isOnline}
              onSelectAsset={(a) => navigate(`/assets/${a.id}`)}
            />
            <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-semibold text-[#172033] shadow-xs">
              <HardDriveDownload className="mr-1 inline h-3 w-3 text-[#009CA6]" />
              {downloadedAreas[0]?.name || 'No offline area'} cached
            </div>
          </div>
        </section>

        {/* Recent Field Activity */}
        <section className="crystal-card rounded-2xl p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#172033]">Recent Activity</h3>
            <button
              type="button"
              onClick={() => navigate('/capture/evidence')}
              className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#009CA6]"
            >
              <Camera className="h-3.5 w-3.5" /> Quick Photo
            </button>
          </div>
          <div className="space-y-2">
            {auditEvents.slice(0, 3).map((evt) => (
              <div key={evt.id} className="flex items-start gap-2.5 text-[12px]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#009CA6]" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#172033] truncate">{evt.targetId}: {evt.action}</p>
                  <p className="text-[11px] text-[#64748B] truncate">{evt.details}</p>
                </div>
              </div>
            ))}
            {auditEvents.length === 0 && (
              <p className="text-[12px] text-[#64748B]">
                Start WO-2026-0148 or capture a field asset to record operational activity.
              </p>
            )}
          </div>
        </section>
      </div>
    </MobileShell>
  );
};

const MetricPill: React.FC<{ label: string; value: number; highlight?: boolean; onClick: () => void }> = ({
  label,
  value,
  highlight,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="rounded-xl bg-white/10 px-1.5 py-1.5 hover:bg-white/20 active:scale-95 transition"
  >
    <div className={`text-[18px] font-extrabold leading-none ${highlight ? 'text-[#FDE047]' : 'text-white'}`}>
      {value}
    </div>
    <div className="mt-1 text-[10.5px] font-medium text-slate-200">{label}</div>
  </button>
);

const QuickActionCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="crystal-card flex min-h-[76px] flex-col justify-between rounded-2xl p-3 text-left hover:border-[#74158C]/40 active:scale-[0.98] transition"
  >
    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5F7FB]">{icon}</div>
    <div className="mt-2">
      <div className="text-[13.5px] font-bold text-[#172033]">{title}</div>
      <div className="text-[11px] text-[#64748B]">{subtitle}</div>
    </div>
  </button>
);
