import React, { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  HardDriveDownload,
  MapPin,
  MessageSquareWarning,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { OmanGisMap } from '../components/OmanGisMap';
import { EmptyState } from '../components/CommonStates';
import { BottomSheetPicker } from '../components/BottomSheetPicker';
import { PriorityBadge, SyncStatusBadge, TaskStatusBadge } from '../components/StatusBadges';
import { useFieldApp } from '../context/FieldAppContext';
import type { TaskCategory, TaskPriority } from '../types/gis';

const STATUS_TABS = [
  'All',
  'Assigned',
  'In Progress',
  'Pending Sync',
  'Submitted',
  'Returned for Correction',
  'Completed',
] as const;

export const TasksListScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialFilter = searchParams.get('filter') === 'Returned' ? 'Returned for Correction' : searchParams.get('status') || 'All';

  const { tasks } = useFieldApp();
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<string>(initialFilter);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<TaskCategory | 'All'>('All');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [activeSheet, setActiveSheet] = useState<'priority' | 'type' | 'region' | null>(null);

  const regions = useMemo(() => ['All', ...Array.from(new Set(tasks.map((t) => t.region)))], [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusTab === 'Pending Sync') {
        if (t.syncStatus === 'Synced') return false;
      } else if (statusTab === 'Submitted') {
        if (t.status !== 'Submitted' && t.status !== 'Under QA Review') return false;
      } else if (statusTab !== 'All' && t.status !== statusTab) {
        return false;
      }
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (typeFilter !== 'All' && t.taskType !== typeFilter) return false;
      if (regionFilter !== 'All' && t.region !== regionFilter) return false;
      if (q) {
        const hit =
          t.workOrderId.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.assetId.toLowerCase().includes(q) ||
          t.locationLabel.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [priorityFilter, regionFilter, search, statusTab, tasks, typeFilter]);

  const filterSheets = (
    <>
      <BottomSheetPicker
        open={activeSheet === 'priority'}
        title="Filter by Priority"
        subtitle="Select work order urgency level"
        value={priorityFilter}
        options={[
          { value: 'All', label: 'All Priorities' },
          { value: 'Critical', label: 'Critical', description: 'Immediate field response' },
          { value: 'High', label: 'High', description: 'Same-day / next-day target' },
          { value: 'Medium', label: 'Medium', description: 'Scheduled operational window' },
          { value: 'Low', label: 'Low', description: 'Routine audit / maintenance' },
        ]}
        onSelect={(v) => setPriorityFilter(v as TaskPriority | 'All')}
        onClose={() => setActiveSheet(null)}
      />
      <BottomSheetPicker
        open={activeSheet === 'type'}
        title="Filter by Task Type"
        subtitle="Select field operation workflow"
        value={typeFilter}
        options={[
          { value: 'All', label: 'All Task Types' },
          { value: 'Asset Verification', label: 'Asset Verification' },
          { value: 'Field Survey', label: 'Field Survey' },
          { value: 'As-Built Collection', label: 'As-Built Collection' },
          { value: 'Site Inspection', label: 'Site Inspection' },
        ]}
        onSelect={(v) => setTypeFilter(v as TaskCategory | 'All')}
        onClose={() => setActiveSheet(null)}
      />
      <BottomSheetPicker
        open={activeSheet === 'region'}
        title="Filter by Region"
        subtitle="Oman operating governorate & wilayat"
        value={regionFilter}
        options={regions.map((r) => ({
          value: r,
          label: r === 'All' ? 'All Oman Regions' : r,
        }))}
        onSelect={(v) => setRegionFilter(v)}
        onClose={() => setActiveSheet(null)}
      />
    </>
  );

  return (
    <MobileShell title="My Assignments" overlay={filterSheets}>
      <div className="space-y-3 pb-4">
        {/* Search Input */}
        <div className="crystal-card flex items-center gap-2 rounded-2xl px-3 py-1.5">
          <Search className="h-4 w-4 shrink-0 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search WO, asset ID, Seeb, Bawshar..."
            className="min-h-[36px] w-full bg-transparent text-[13.5px] text-[#172033] outline-none"
          />
        </div>

        {/* Status Chips */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold transition ${
                statusTab === tab
                  ? 'bg-[#74158C] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-[#64748B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Compact Filter Pills (Open Crystal Glass Bottom Sheets) */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSheet('priority')}
            aria-label="Filter by priority"
            className={`flex min-h-[40px] items-center justify-between gap-1 rounded-xl border px-2.5 text-[11.5px] font-bold transition active:scale-95 ${
              priorityFilter !== 'All'
                ? 'border-[#74158C] bg-[#74158C]/10 text-[#74158C]'
                : 'crystal-pill text-[#172033]'
            }`}
          >
            <span className="truncate">
              {priorityFilter === 'All' ? 'Priority: All' : priorityFilter}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('type')}
            aria-label="Filter by task type"
            className={`flex min-h-[40px] items-center justify-between gap-1 rounded-xl border px-2.5 text-[11.5px] font-bold transition active:scale-95 ${
              typeFilter !== 'All'
                ? 'border-[#74158C] bg-[#74158C]/10 text-[#74158C]'
                : 'crystal-pill text-[#172033]'
            }`}
          >
            <span className="truncate">
              {typeFilter === 'All'
                ? 'Type: All'
                : typeFilter === 'Asset Verification'
                  ? 'Verification'
                  : typeFilter === 'As-Built Collection'
                    ? 'As-Built'
                    : typeFilter}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('region')}
            aria-label="Filter by region"
            className={`flex min-h-[40px] items-center justify-between gap-1 rounded-xl border px-2.5 text-[11.5px] font-bold transition active:scale-95 ${
              regionFilter !== 'All'
                ? 'border-[#74158C] bg-[#74158C]/10 text-[#74158C]'
                : 'crystal-pill text-[#172033]'
            }`}
          >
            <span className="truncate">
              {regionFilter === 'All' ? 'Region: All' : regionFilter.replace('Muscat – ', '')}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
          </button>
        </div>

        {/* Task Cards */}
        {filteredTasks.length === 0 ? (
          <EmptyState
            title="No Assigned Tasks Match"
            description="Adjust your search or status filter to view other Oman field assignments."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setStatusTab('All');
              setPriorityFilter('All');
              setTypeFilter('All');
              setRegionFilter('All');
            }}
          />
        ) : (
          <div className="space-y-2.5">
            {filteredTasks.map((task) => (
              <button
                key={task.workOrderId}
                type="button"
                onClick={() => navigate(`/tasks/${task.workOrderId}`)}
                className="w-full rounded-2xl crystal-card p-3.5 text-left hover:border-[#74158C]/40 active:scale-[0.99] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[12px] font-extrabold text-[#74158C]">{task.workOrderId}</span>
                    <span className="text-[11px] font-semibold text-[#64748B]">• {task.taskType}</span>
                  </div>
                  <PriorityBadge priority={task.priority} />
                </div>

                <h3 className="mt-1.5 text-[15.5px] font-bold text-[#172033] leading-snug">{task.title}</h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#64748B]">
                  <span className="font-semibold text-[#172033]">{task.assetId}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#009CA6]" />
                    {task.locationLabel}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TaskStatusBadge status={task.status} />
                    {task.syncStatus !== 'Synced' && <SyncStatusBadge status={task.syncStatus} />}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                    {task.offlineAvailable && (
                      <span className="inline-flex items-center gap-0.5 text-[#009CA6] font-semibold">
                        <HardDriveDownload className="h-3 w-3" /> Offline
                      </span>
                    )}
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="h-3 w-3" /> {task.dueDate}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </MobileShell>
  );
};

export const TaskDetailScreen: React.FC = () => {
  const { workOrderId } = useParams<{ workOrderId: string }>();
  const navigate = useNavigate();
  const { tasks, assets, currentGps, isOnline, updateTaskStatus, pushToast } = useFieldApp();

  const task = useMemo(() => tasks.find((t) => t.workOrderId === workOrderId), [tasks, workOrderId]);
  const asset = useMemo(() => assets.find((a) => a.id === task?.assetId), [assets, task?.assetId]);

  if (!task) {
    return (
      <MobileShell title="Task Details" showBack hideBottomNav>
        <EmptyState
          title="Work Order Not Found"
          description="This assignment could not be located in offline storage."
          actionLabel="Back to Tasks"
          onAction={() => navigate('/tasks')}
        />
      </MobileShell>
    );
  }

  const handleStartTask = async () => {
    await updateTaskStatus(task.workOrderId, 'In Progress', 'Field engineer started assignment on site.');
    pushToast({
      title: `${task.workOrderId} is now In Progress`,
      description: 'Transitioned from Assigned. Ready for field execution.',
      tone: 'success',
    });
  };

  const handleExecuteWorkflow = () => {
    if (task.taskType === 'Field Survey' && task.surveyId) {
      navigate(`/surveys/${task.surveyId}`);
    } else if (task.taskType === 'As-Built Collection') {
      navigate(`/capture/as-built?workOrderId=${task.workOrderId}`);
    } else {
      navigate(`/assets/${task.assetId}?mode=verify`);
    }
  };

  const footerActions =
    task.status === 'Assigned' ? (
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => navigate(`/map?asset=${task.assetId}`)}
          className="crystal-pill touch-target rounded-xl px-3 py-2.5 text-[13.5px] font-bold text-[#172033] active:scale-95 transition"
        >
          Open on Map
        </button>
        <button
          type="button"
          onClick={() => void handleStartTask()}
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-3 py-2.5 text-[14px] font-bold text-white shadow-sm active:scale-95 transition"
        >
          <Play className="h-4 w-4 fill-current" />
          Start Task
        </button>
      </div>
    ) : (
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            void updateTaskStatus(task.workOrderId, task.status, 'Saved intermediate field progress.');
            pushToast({ title: 'Progress Saved', description: `${task.workOrderId} cached locally.`, tone: 'info' });
          }}
          className="crystal-pill touch-target rounded-xl px-3 py-2.5 text-[13.5px] font-bold text-[#172033] active:scale-95 transition"
        >
          Save Progress
        </button>
        <button
          type="button"
          onClick={handleExecuteWorkflow}
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#009CA6] px-3 py-2.5 text-[14px] font-bold text-white shadow-sm active:scale-95 transition"
        >
          <Sparkles className="h-4 w-4" />
          {task.status === 'Returned for Correction' ? 'Correct & Resubmit' : 'Continue Task'}
        </button>
      </div>
    );

  return (
    <MobileShell title={task.workOrderId} showBack hideBottomNav footer={footerActions}>
      <div className="space-y-4 pb-4">
        {/* Header Card */}
        <section className="crystal-card rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <TaskStatusBadge status={task.status} />
              <SyncStatusBadge status={task.syncStatus} />
            </div>
            <PriorityBadge priority={task.priority} />
          </div>

          <h2 className="mt-2.5 text-[18px] font-extrabold text-[#172033] leading-snug">{task.title}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[#64748B]">{task.description}</p>

          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F5F7FB] p-3 text-[12px]">
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Workflow / Project</span>
              <p className="font-bold text-[#172033]">{task.workflowId} • {task.projectId}</p>
            </div>
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Assigned Asset</span>
              <p className="font-bold text-[#74158C]">{task.assetId}</p>
            </div>
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Location</span>
              <p className="font-semibold text-[#172033]">{task.locationLabel}</p>
            </div>
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Due Date</span>
              <p className="font-semibold text-[#172033]">{task.dueDate}</p>
            </div>
          </div>
        </section>

        {/* Supervisor Returned Comments (if any) */}
        {task.supervisorComments && (
          <section className="rounded-2xl border border-red-200 bg-red-50 p-3.5">
            <div className="flex items-start gap-2.5">
              <MessageSquareWarning className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
              <div>
                <h3 className="text-[13.5px] font-bold text-[#991B1B]">Supervisor / QA Return Comments</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#7F1D1D]">{task.supervisorComments}</p>
              </div>
            </div>
          </section>
        )}

        {/* Map Preview */}
        <section className="crystal-card overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100">
            <h3 className="text-[13.5px] font-bold text-[#172033]">Assignment Location</h3>
            <button
              type="button"
              onClick={() => navigate(`/map?asset=${task.assetId}`)}
              className="text-[12px] font-bold text-[#74158C]"
            >
              Open on Map →
            </button>
          </div>
          <div className="h-36 w-full">
            <OmanGisMap
              assets={asset ? [asset] : []}
              selectedAssetId={task.assetId}
              currentGps={currentGps}
              center={task.coordinates}
              zoom={15.8}
              isOnline={isOnline}
            />
          </div>
        </section>

        {/* Required Activities & Evidence */}
        <section className="crystal-card rounded-2xl p-3.5 space-y-3">
          <div>
            <h3 className="text-[14px] font-bold text-[#172033]">Required Inspection Activities</h3>
            <ul className="mt-1.5 space-y-1.5">
              {task.requiredActivities.map((act) => (
                <li key={act} className="flex items-start gap-2 text-[12.5px] text-[#172033]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009CA6]" />
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-slate-100 pt-2.5">
            <h4 className="text-[12.5px] font-bold uppercase tracking-wide text-[#64748B]">Required Evidence</h4>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {task.requiredEvidence.map((ev) => (
                <span key={ev} className="rounded-full bg-[#74158C]/10 px-2.5 py-1 text-[11.5px] font-semibold text-[#74158C]">
                  {ev}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Existing Asset Snapshot */}
        {asset && (
          <section className="crystal-card rounded-2xl p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-[#172033]">Existing Asset Information</h3>
              <button
                type="button"
                onClick={() => navigate(`/assets/${asset.id}`)}
                className="text-[12px] font-bold text-[#009CA6]"
              >
                Full Record →
              </button>
            </div>
            <p className="mt-1 text-[12.5px] text-[#64748B]">
              {asset.name} ({asset.subtype}) • Condition: <strong>{asset.condition}</strong> • Capacity:{' '}
              <strong>{asset.capacity || 'N/A'}</strong>
            </p>
          </section>
        )}

        {/* Supporting Documents */}
        {task.documents.length > 0 && (
          <section className="crystal-card rounded-2xl p-3.5">
            <h3 className="mb-2 text-[14px] font-bold text-[#172033]">Supporting Documents</h3>
            <div className="space-y-1.5">
              {task.documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[12px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-[#74158C]" />
                    <span className="truncate font-medium text-[#172033]">{doc.title}</span>
                  </div>
                  <span className="ml-2 shrink-0 text-[11px] font-semibold text-[#16A34A]">
                    {doc.cachedOffline ? 'Offline Ready' : doc.sizeLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Workflow History */}
        <section className="crystal-card rounded-2xl p-3.5">
          <h3 className="mb-2 text-[14px] font-bold text-[#172033]">Workflow History</h3>
          <div className="space-y-2.5">
            {task.history.map((h) => (
              <div key={h.id} className="border-l-2 border-[#74158C]/40 pl-3 text-[12px]">
                <div className="font-bold text-[#172033]">
                  {h.action} ({h.statusTo})
                </div>
                <div className="text-[11px] text-[#64748B]">
                  {h.actor} • {h.role} • {h.timestamp.slice(0, 16).replace('T', ' ')}Z
                </div>
                {h.note && <p className="mt-0.5 text-[11.5px] text-[#172033] italic">“{h.note}”</p>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </MobileShell>
  );
};
