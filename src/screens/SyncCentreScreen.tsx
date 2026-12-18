import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Download,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { SyncStatusBadge } from '../components/StatusBadges';
import { EmptyState, ErrorState } from '../components/CommonStates';
import { useFieldApp } from '../context/FieldAppContext';

export const SyncCentreScreen: React.FC = () => {
  const {
    isOnline,
    settings,
    updateSettings,
    offlineAreas,
    downloadOfflineArea,
    removeOfflineArea,
    syncQueue,
    pendingSyncCount,
    conflictCount,
    lastSyncAt,
    isSyncing,
    runSyncNow,
    resolveConflict,
  } = useFieldApp();

  const [tab, setTab] = useState<'queue' | 'maps' | 'conflicts'>(conflictCount > 0 ? 'queue' : 'queue');
  const [simulateStorageFull, setSimulateStorageFull] = useState(false);

  const usedStorageMb = useMemo(() => {
    const areaMb = offlineAreas.filter((a) => a.downloaded).reduce((acc, a) => acc + a.estimatedSizeMb, 0);
    return Number((areaMb + syncQueue.length * 1.4).toFixed(1));
  }, [offlineAreas, syncQueue.length]);

  const storagePct = Math.min(100, Math.round((usedStorageMb / settings.offlineStorageQuotaMb) * 100));

  const conflicts = useMemo(() => syncQueue.filter((q) => q.status === 'Conflict'), [syncQueue]);

  return (
    <MobileShell title="Offline & Sync" showBack>
      <div className="space-y-4 pb-6">
        {/* Connectivity & Quick Sync Summary Card */}
        <section className="crystal-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  isOnline ? 'bg-emerald-50 text-[#16A34A]' : 'bg-amber-50 text-[#D97706]'
                }`}
              >
                {isOnline ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
              </div>
              <div>
                <h2 className="text-[15.5px] font-bold text-[#172033]">
                  {isOnline ? 'Enterprise Sync Connected' : 'Offline Mode Active'}
                </h2>
                <p className="text-[11.5px] text-[#64748B]">
                  Last sync: {lastSyncAt.slice(0, 16).replace('T', ' ')}Z
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void updateSettings({ simulateOfflineMode: !settings.simulateOfflineMode })}
              className={`rounded-xl px-3 py-1.5 text-[11.5px] font-bold border ${
                settings.simulateOfflineMode
                  ? 'border-amber-300 bg-amber-50 text-[#D97706]'
                  : 'border-slate-200 bg-slate-50 text-[#172033]'
              }`}
            >
              {settings.simulateOfflineMode ? 'Go Online' : 'Test Offline'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F5F7FB] p-2.5 text-center">
            <div>
              <span className="block text-[10.5px] font-semibold uppercase text-[#64748B]">Pending</span>
              <span className="text-[16px] font-extrabold text-[#74158C]">{pendingSyncCount}</span>
            </div>
            <div>
              <span className="block text-[10.5px] font-semibold uppercase text-[#64748B]">Conflicts</span>
              <span className="text-[16px] font-extrabold text-[#DC2626]">{conflictCount}</span>
            </div>
            <div>
              <span className="block text-[10.5px] font-semibold uppercase text-[#64748B]">Storage</span>
              <span className="text-[14px] font-extrabold text-[#009CA6]">{usedStorageMb} MB</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isSyncing || !isOnline}
              onClick={() => void runSyncNow(false)}
              className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-3 py-2.5 text-[13.5px] font-bold text-white disabled:opacity-45 active:scale-95 transition"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync Now'}
            </button>
            <button
              type="button"
              disabled={isSyncing || !isOnline}
              onClick={() => void runSyncNow(true)}
              className="touch-target rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[12.5px] font-bold text-[#172033] disabled:opacity-45"
            >
              Test Partial Fail
            </button>
          </div>
        </section>

        {/* Sub-Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/70 p-1">
          {[
            { id: 'queue', label: `Queue (${syncQueue.length})` },
            { id: 'conflicts', label: `Conflicts (${conflictCount})` },
            { id: 'maps', label: `Maps (${offlineAreas.filter((a) => a.downloaded).length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`min-h-[38px] rounded-xl text-[12.5px] font-bold transition ${
                tab === t.id ? 'bg-white text-[#74158C] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Synchronization Queue */}
        {tab === 'queue' && (
          <section className="space-y-2.5">
            {syncQueue.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-[#16A34A]" />}
                title="All Field Records Synchronized"
                description="No pending assets, surveys, or photographs remain in your offline queue."
              />
            ) : (
              syncQueue.map((item) => (
                <div key={item.id} className="crystal-card rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#009CA6]">
                        {item.recordType.replace('_', ' ')}
                      </span>
                      <h3 className="text-[14.5px] font-bold text-[#172033] truncate">{item.title}</h3>
                      <p className="text-[12px] text-[#64748B] truncate">{item.subtitle}</p>
                    </div>
                    <SyncStatusBadge status={item.status} />
                  </div>

                  {item.reconciledEnterpriseId && (
                    <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-[11.5px] font-semibold text-[#16A34A]">
                      Reconciled {item.tempLocalId} → <strong>{item.reconciledEnterpriseId}</strong> (Under QA Review)
                    </div>
                  )}

                  {item.errorMessage && (
                    <div className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-[11.5px] text-[#991B1B]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                      <span>{item.errorMessage}</span>
                    </div>
                  )}

                  {item.status === 'Conflict' && (
                    <button
                      type="button"
                      onClick={() => setTab('conflicts')}
                      className="w-full rounded-xl bg-[#DC2626] py-2 text-[12.5px] font-bold text-white"
                    >
                      Resolve Version Conflict →
                    </button>
                  )}

                  {item.status === 'Sync Failed' && (
                    <button
                      type="button"
                      onClick={() => void runSyncNow(false)}
                      className="w-full rounded-xl border border-[#74158C] py-2 text-[12.5px] font-bold text-[#74158C]"
                    >
                      Retry Failed Record
                    </button>
                  )}
                </div>
              ))
            )}
          </section>
        )}

        {/* Tab 2: Conflict Resolution */}
        {tab === 'conflicts' && (
          <section className="space-y-3">
            {conflicts.length === 0 ? (
              <EmptyState
                icon={<ShieldAlert className="h-6 w-6 text-[#009CA6]" />}
                title="No Active Version Conflicts"
                description="All local field drafts align cleanly with Enterprise GIS server versions."
              />
            ) : (
              conflicts.map((item) => (
                <div key={item.id} className="crystal-card rounded-2xl border-red-200/80 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase text-[#DC2626]">Record Version Conflict</span>
                      <h3 className="text-[15.5px] font-extrabold text-[#172033]">{item.title}</h3>
                      <p className="text-[12px] text-[#64748B]">{item.conflict?.explanation}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F5F7FB] p-2.5 text-center text-[12px]">
                    <div>
                      <span className="block text-[10.5px] text-[#64748B]">Local Draft Version</span>
                      <strong className="text-[#74158C]">v{item.conflict?.localVersion}</strong>
                    </div>
                    <div>
                      <span className="block text-[10.5px] text-[#64748B]">Enterprise Server</span>
                      <strong className="text-[#009CA6]">v{item.conflict?.serverVersion}</strong>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {item.conflict?.changedFields.map((cf) => (
                      <div key={cf.field} className="rounded-xl border border-slate-200 p-2.5 text-[12px]">
                        <div className="font-bold text-[#172033]">{cf.field}</div>
                        <div className="mt-1 grid grid-cols-2 gap-2 text-[11.5px]">
                          <div className="rounded-lg bg-[#74158C]/8 p-1.5">
                            <span className="block font-bold text-[#74158C]">Local:</span>
                            {cf.localValue}
                          </div>
                          <div className="rounded-lg bg-[#009CA6]/10 p-1.5">
                            <span className="block font-bold text-[#007B83]">Server:</span>
                            {cf.serverValue}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void resolveConflict(item.id, 'keep_local_draft')}
                      className="touch-target w-full rounded-xl bg-[#74158C] py-2.5 text-[13px] font-bold text-white"
                    >
                      Preserve Local Draft & Retry
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void resolveConflict(item.id, 'accept_server')}
                        className="touch-target rounded-xl border border-slate-300 bg-white py-2 text-[12px] font-bold text-[#172033]"
                      >
                        Accept Server v{item.conflict?.serverVersion}
                      </button>
                      <button
                        type="button"
                        onClick={() => void resolveConflict(item.id, 'submitted_for_admin_review')}
                        className="touch-target rounded-xl border border-[#009CA6] bg-[#009CA6]/10 py-2 text-[12px] font-bold text-[#007B83]"
                      >
                        Admin Review
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* Tab 3: Offline Map Management */}
        {tab === 'maps' && (
          <section className="space-y-3">
            <div className="crystal-card rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-[12.5px] font-bold text-[#172033]">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-[#009CA6]" />
                  Offline Storage ({usedStorageMb} / {settings.offlineStorageQuotaMb} MB)
                </span>
                <button
                  type="button"
                  onClick={() => setSimulateStorageFull((v) => !v)}
                  className="text-[11px] font-bold text-[#74158C]"
                >
                  {simulateStorageFull ? 'Clear Full Error' : 'Test Storage Full'}
                </button>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${simulateStorageFull ? 'bg-[#DC2626]' : 'bg-[#009CA6]'}`}
                  style={{ width: `${simulateStorageFull ? 100 : storagePct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                Uses authorized bundled Oman vector datasets — never scrapes restricted third-party tiles.
              </p>
            </div>

            {simulateStorageFull && (
              <ErrorState
                title="Offline Storage Quota Full"
                description="Device offline cache reached 250 MB limit. Remove an unused map region before downloading new packages."
                actionLabel="Manage Areas"
                onAction={() => setSimulateStorageFull(false)}
              />
            )}

            {offlineAreas.map((area) => (
              <div key={area.id} className="crystal-card rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-[#009CA6]">{area.region}</span>
                    <h3 className="text-[15px] font-bold text-[#172033]">{area.name}</h3>
                    <p className="text-[11.5px] text-[#64748B]">
                      {area.estimatedSizeMb} MB • {area.assetCount} GIS features • {area.includedLayers.length} layers
                    </p>
                  </div>
                  {area.downloaded ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#16A34A]">
                      Cached
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-[#64748B]">
                      Available
                    </span>
                  )}
                </div>

                {area.downloadProgress > 0 && area.downloadProgress < 100 && (
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#74158C] transition-all"
                      style={{ width: `${area.downloadProgress}%` }}
                    />
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={simulateStorageFull || (!isOnline && !area.downloaded)}
                    onClick={() => void downloadOfflineArea(area.id)}
                    className="touch-target flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-3 py-2 text-[12.5px] font-bold text-white disabled:opacity-45"
                  >
                    <Download className="h-4 w-4" />
                    {area.downloaded ? 'Update Area' : 'Download Offline Map'}
                  </button>
                  {area.downloaded && (
                    <button
                      type="button"
                      onClick={() => void removeOfflineArea(area.id)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#DC2626]"
                      aria-label="Remove offline area"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {offlineAreas.every((a) => !a.downloaded) && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900">
                <CloudOff className="h-4 w-4 shrink-0 text-[#D97706]" />
                <span>No offline map areas downloaded. Download Seeb & Al Hail before entering low-signal zones.</span>
              </div>
            )}
          </section>
        )}
      </div>
    </MobileShell>
  );
};
