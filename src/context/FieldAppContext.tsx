import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  AsBuiltSubmission,
  AuditEvent,
  FieldSurvey,
  FieldTask,
  GeoCoordinate,
  GeotaggedPhoto,
  NetworkAsset,
  OfflineMapArea,
  SyncConflictInfo,
  SyncQueueItem,
  TaskBusinessStatus,
  UserSession,
  VerificationSubmission,
} from '../types/gis';
import {
  DEFAULT_SETTINGS,
  loadAllState,
  putRecord,
  resetDemoDatabase,
  setMeta,
} from '../services/offlineDb';
import { acquireFieldLocation, type GpsReadResult } from '../services/deviceAdapters';
import { executeSyncBatch, type SyncRunSummary } from '../services/syncEngine';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface FieldAppContextValue {
  ready: boolean;
  isOnline: boolean;
  browserOnline: boolean;
  session: UserSession | null;
  settings: AppSettings;
  assets: NetworkAsset[];
  tasks: FieldTask[];
  surveys: FieldSurvey[];
  offlineAreas: OfflineMapArea[];
  syncQueue: SyncQueueItem[];
  verifications: VerificationSubmission[];
  asBuilts: AsBuiltSubmission[];
  photos: GeotaggedPhoto[];
  auditEvents: AuditEvent[];
  lastSyncAt: string;
  isSyncing: boolean;
  pendingSyncCount: number;
  conflictCount: number;
  currentGps: GeoCoordinate | null;
  gpsStatus: 'idle' | 'acquiring' | 'ready' | 'poor' | 'unavailable' | 'denied';
  gpsError?: string;
  captureSheetOpen: boolean;
  setCaptureSheetOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Auth
  loginWithSso: (params: { email: string; mfaCode: string }) => Promise<{ ok: boolean; error?: string }>;
  expireSessionForDemo: () => Promise<void>;
  signOut: () => Promise<void>;

  // Settings & Connectivity
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  refreshGps: (anchor?: [number, number]) => Promise<GpsReadResult>;
  recordAudit: (action: string, targetId: string, details: string) => Promise<void>;

  // Tasks & Workflows
  updateTaskStatus: (workOrderId: string, nextStatus: TaskBusinessStatus, note?: string) => Promise<void>;
  submitVerification: (submission: VerificationSubmission, mode: 'draft' | 'submit') => Promise<void>;
  createCapturedAsset: (
    asset: NetworkAsset,
    photos: GeotaggedPhoto[],
    mode: 'draft' | 'offline' | 'submit'
  ) => Promise<void>;
  saveSurveyProgress: (survey: FieldSurvey, mode: 'draft' | 'submit') => Promise<void>;
  submitAsBuiltRecord: (record: AsBuiltSubmission, mode: 'offline' | 'submit') => Promise<void>;
  saveStandalonePhoto: (photo: GeotaggedPhoto) => Promise<void>;

  // Offline Maps & Sync
  downloadOfflineArea: (areaId: string) => Promise<void>;
  removeOfflineArea: (areaId: string) => Promise<void>;
  runSyncNow: (simulatePartialFailure?: boolean) => Promise<SyncRunSummary | null>;
  resolveConflict: (
    queueItemId: string,
    resolution: NonNullable<SyncConflictInfo['resolution']>
  ) => Promise<void>;
  resetAllDemoData: () => Promise<void>;
}

const FieldAppContext = createContext<FieldAppContextValue | null>(null);

export const FieldAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [session, setSession] = useState<UserSession | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [assets, setAssets] = useState<NetworkAsset[]>([]);
  const [tasks, setTasks] = useState<FieldTask[]>([]);
  const [surveys, setSurveys] = useState<FieldSurvey[]>([]);
  const [offlineAreas, setOfflineAreas] = useState<OfflineMapArea[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [verifications, setVerifications] = useState<VerificationSubmission[]>([]);
  const [asBuilts, setAsBuilts] = useState<AsBuiltSubmission[]>([]);
  const [photos, setPhotos] = useState<GeotaggedPhoto[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [lastSyncAt, setLastSyncAt] = useState<string>('2026-12-18T05:10:00Z');
  const [isSyncing, setIsSyncing] = useState(false);
  const [captureSheetOpen, setCaptureSheetOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [currentGps, setCurrentGps] = useState<GeoCoordinate | null>({
    lat: 23.6703,
    lng: 58.1899,
    accuracyMeters: 4.2,
    altitudeMeters: 14,
    capturedAt: '2026-12-18T05:55:00Z',
    source: 'simulated',
  });
  const [gpsStatus, setGpsStatus] = useState<FieldAppContextValue['gpsStatus']>('ready');
  const [gpsError, setGpsError] = useState<string | undefined>(undefined);

  const isOnline = browserOnline && !settings.simulateOfflineMode;

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load persisted IndexedDB state
  useEffect(() => {
    loadAllState().then((state) => {
      setAssets(state.assets);
      setTasks(state.tasks);
      setSurveys(state.surveys);
      setOfflineAreas(state.offlineAreas);
      setSyncQueue(state.syncQueue);
      setVerifications(state.verifications);
      setAsBuilts(state.asBuilts);
      setPhotos(state.photos);
      setAuditEvents(state.auditEvents);
      setSettings(state.settings);
      setSession(state.session);
      setLastSyncAt(state.lastSyncAt);
      setReady(true);
    });
  }, []);

  // Browser online/offline listeners
  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const recordAudit = useCallback(
    async (action: string, targetId: string, details: string) => {
      const evt: AuditEvent = {
        id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        actor: session?.name || 'Field Engineer 01',
        action,
        targetId,
        details,
        connectivity: isOnline ? 'online' : 'offline',
      };
      setAuditEvents((prev) => [evt, ...prev].slice(0, 100));
      await putRecord('auditEvents', evt);
    },
    [isOnline, session?.name]
  );

  const loginWithSso = useCallback(
    async ({ email, mfaCode }: { email: string; mfaCode: string }) => {
      if (!isOnline && !session?.offlineAuthorized) {
        return {
          ok: false,
          error: 'First-time Enterprise SSO sign-in requires network connectivity under AWASR security policy.',
        };
      }
      if (!email.toLowerCase().endsWith('@awasr.om')) {
        return {
          ok: false,
          error: 'Use an authorized @awasr.om enterprise identity (e.g., engineer01@awasr.om).',
        };
      }
      if (mfaCode.trim() !== '482910' && mfaCode.trim().length !== 6) {
        return {
          ok: false,
          error: 'Invalid 6-digit MFA verification code. Enter 482910 for demonstration.',
        };
      }

      const newSession: UserSession = {
        authenticated: true,
        userId: 'USR-FE-01',
        name: 'Field Engineer 01',
        role: 'Field Engineer',
        region: 'Muscat – Seeb',
        email,
        offlineAuthorized: true,
        mfaVerified: true,
        sessionExpiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      };
      setSession(newSession);
      await setMeta('session', newSession);
      await recordAudit('SSO_LOGIN', newSession.userId, `Authenticated via Enterprise SSO + MFA (${email})`);
      return { ok: true };
    },
    [isOnline, recordAudit, session?.offlineAuthorized]
  );

  const expireSessionForDemo = useCallback(async () => {
    if (!session) return;
    const expired: UserSession = {
      ...session,
      authenticated: false,
      sessionExpiresAt: new Date(Date.now() - 60000).toISOString(),
    };
    setSession(expired);
    await setMeta('session', expired);
  }, [session]);

  const signOut = useCallback(async () => {
    await recordAudit('SIGN_OUT', session?.userId || 'USR-FE-01', 'User signed out and cleared active session token');
    setSession(null);
    await setMeta('session', null);
  }, [recordAudit, session?.userId]);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void setMeta('settings', next);
      return next;
    });
  }, []);

  const refreshGps = useCallback(
    async (anchor?: [number, number]): Promise<GpsReadResult> => {
      setGpsStatus('acquiring');
      setGpsError(undefined);
      const res = await acquireFieldLocation(settings, anchor);
      if (!res.ok || !res.coordinate) {
        setGpsStatus(res.errorCode === 'PERMISSION_DENIED' ? 'denied' : 'unavailable');
        setGpsError(res.errorMessage);
        return res;
      }
      setCurrentGps(res.coordinate);
      const acc = res.coordinate.accuracyMeters ?? 99;
      setGpsStatus(acc > settings.gpsAccuracyThresholdMeters ? 'poor' : 'ready');
      return res;
    },
    [settings]
  );

  const enqueueSyncItem = useCallback(async (item: SyncQueueItem) => {
    setSyncQueue((prev) => {
      const existsIdx = prev.findIndex((x) => x.id === item.id || (x.referenceId === item.referenceId && x.recordType === item.recordType && x.status !== 'Synced'));
      let next: SyncQueueItem[];
      if (existsIdx >= 0) {
        next = [...prev];
        next[existsIdx] = item;
      } else {
        next = [item, ...prev];
      }
      return next;
    });
    await putRecord('syncQueue', item);
  }, []);

  const updateTaskStatus = useCallback(
    async (workOrderId: string, nextStatus: TaskBusinessStatus, note?: string) => {
      const target = tasks.find((t) => t.workOrderId === workOrderId);
      if (!target) return;

      const updated: FieldTask = {
        ...target,
        status: nextStatus,
        syncStatus: isOnline ? 'Synced' : 'Pending Sync',
        updatedAt: new Date().toISOString(),
        version: target.version + 1,
        history: [
          ...target.history,
          {
            id: `H-${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: session?.name || 'Field Engineer 01',
            role: session?.role || 'Field Engineer',
            action: note || `Task status changed to ${nextStatus}`,
            statusFrom: target.status,
            statusTo: nextStatus,
            note,
          },
        ],
      };

      setTasks((prev) => prev.map((t) => (t.workOrderId === workOrderId ? updated : t)));
      await putRecord('tasks', updated);

      if (!isOnline) {
        await enqueueSyncItem({
          id: `SYNC-TASK-${workOrderId}`,
          recordType: 'task_status',
          referenceId: workOrderId,
          title: `${workOrderId} Status -> ${nextStatus}`,
          subtitle: `${target.title} • Offline queue`,
          payload: { workOrderId, nextStatus, note },
          status: 'Pending Sync',
          attempts: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      await recordAudit('TASK_STATUS_UPDATE', workOrderId, `${target.status} -> ${nextStatus}`);
    },
    [enqueueSyncItem, isOnline, recordAudit, session?.name, session?.role, tasks]
  );

  const submitVerification = useCallback(
    async (submission: VerificationSubmission, mode: 'draft' | 'submit') => {
      const businessStatus: TaskBusinessStatus = mode === 'draft' ? 'Draft' : 'Submitted';
      const syncStatus = mode === 'draft' ? 'Pending Sync' : isOnline ? 'Synced' : 'Pending Sync';
      const finalized: VerificationSubmission = {
        ...submission,
        businessStatus,
        syncStatus,
      };

      setVerifications((prev) => [finalized, ...prev.filter((v) => v.id !== finalized.id)]);
      await putRecord('verifications', finalized);

      for (const p of finalized.photos) {
        setPhotos((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
        await putRecord('photos', p);
      }

      // Update asset verification state locally (Pending QA, never auto-Verified on server)
      const asset = assets.find((a) => a.id === finalized.assetId);
      if (asset && mode === 'submit') {
        const updatedAsset: NetworkAsset = {
          ...asset,
          verificationStatus:
            finalized.observedDiscrepancy || finalized.attributeAccuracy !== 'Accurate'
              ? 'Discrepancy Reported'
              : 'Pending QA',
          condition: finalized.observedCondition === 'Damaged' ? 'Poor' : finalized.observedCondition,
          lastVerifiedAt: finalized.verifiedAt,
        };
        setAssets((prev) => prev.map((a) => (a.id === updatedAsset.id ? updatedAsset : a)));
        await putRecord('assets', updatedAsset);
      }

      if (finalized.workOrderId && mode === 'submit') {
        await updateTaskStatus(
          finalized.workOrderId,
          isOnline ? 'Under QA Review' : 'Submitted',
          'Field verification checklist and geotagged photos submitted.'
        );
      }

      await enqueueSyncItem({
        id: `SYNC-VER-${finalized.assetId}`,
        recordType: 'asset_verification',
        referenceId: finalized.assetId,
        title: `${finalized.assetId} Verification`,
        subtitle: `${mode === 'draft' ? 'Draft saved locally' : 'Submitted for Enterprise QA'} • ${finalized.photos.length} photo(s)`,
        payload: finalized,
        status: mode === 'submit' && isOnline ? 'Synced' : 'Pending Sync',
        attempts: mode === 'submit' && isOnline ? 1 : 0,
        createdAt: finalized.verifiedAt,
        updatedAt: new Date().toISOString(),
      });

      await recordAudit(
        mode === 'draft' ? 'VERIFICATION_DRAFT' : 'VERIFICATION_SUBMITTED',
        finalized.assetId,
        `Mode=${mode}, Photos=${finalized.photos.length}, Discrepancy=${finalized.observedDiscrepancy ? 'Yes' : 'No'}`
      );
    },
    [assets, enqueueSyncItem, isOnline, recordAudit, updateTaskStatus]
  );

  const createCapturedAsset = useCallback(
    async (asset: NetworkAsset, attachedPhotos: GeotaggedPhoto[], mode: 'draft' | 'offline' | 'submit') => {
      const tempId = asset.tempLocalId || `TMP-${asset.type.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
      const savedAsset: NetworkAsset = {
        ...asset,
        id: tempId,
        tempLocalId: tempId,
        verificationStatus: 'Pending QA',
      };

      setAssets((prev) => [savedAsset, ...prev]);
      await putRecord('assets', savedAsset);

      for (const p of attachedPhotos) {
        const linked = { ...p, assetId: tempId };
        setPhotos((prev) => [linked, ...prev]);
        await putRecord('photos', linked);
      }

      await enqueueSyncItem({
        id: `SYNC-NEW-${tempId}`,
        recordType: 'new_asset',
        referenceId: tempId,
        tempLocalId: tempId,
        title: `New ${asset.type}: ${asset.name}`,
        subtitle: `${tempId} • ${mode === 'submit' ? 'Queued for QA reconciliation' : 'Saved offline'}`,
        payload: { asset: savedAsset, photoCount: attachedPhotos.length },
        status: 'Pending Sync',
        attempts: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      await recordAudit('NEW_ASSET_CAPTURED', tempId, `Captured ${asset.type} (${mode}) with ${attachedPhotos.length} photo(s)`);
    },
    [enqueueSyncItem, recordAudit]
  );

  const saveSurveyProgress = useCallback(
    async (survey: FieldSurvey, mode: 'draft' | 'submit') => {
      const nextStatus: TaskBusinessStatus = mode === 'draft' ? 'Draft' : isOnline ? 'Under QA Review' : 'Submitted';
      const updated: FieldSurvey = {
        ...survey,
        businessStatus: nextStatus,
        syncStatus: mode === 'submit' && isOnline ? 'Synced' : 'Pending Sync',
        updatedAt: new Date().toISOString(),
      };

      setSurveys((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      await putRecord('surveys', updated);

      for (const p of updated.photos) {
        setPhotos((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
        await putRecord('photos', p);
      }

      if (mode === 'submit' && updated.workOrderId) {
        await updateTaskStatus(updated.workOrderId, nextStatus, `Survey ${updated.id} submitted.`);
      }

      await enqueueSyncItem({
        id: `SYNC-SURV-${updated.id}`,
        recordType: 'survey_submission',
        referenceId: updated.id,
        title: `Survey ${updated.id}`,
        subtitle: `${updated.title} • ${mode === 'draft' ? 'Offline draft' : 'Submitted'}`,
        payload: updated,
        status: mode === 'submit' && isOnline ? 'Synced' : 'Pending Sync',
        attempts: mode === 'submit' && isOnline ? 1 : 0,
        createdAt: updated.updatedAt,
        updatedAt: updated.updatedAt,
      });

      await recordAudit('SURVEY_' + mode.toUpperCase(), updated.id, `Status=${nextStatus}`);
    },
    [enqueueSyncItem, isOnline, recordAudit, updateTaskStatus]
  );

  const submitAsBuiltRecord = useCallback(
    async (record: AsBuiltSubmission, mode: 'offline' | 'submit') => {
      const saved: AsBuiltSubmission = {
        ...record,
        businessStatus: mode === 'offline' ? 'Draft' : isOnline ? 'Under QA Review' : 'Submitted',
        syncStatus: mode === 'submit' && isOnline ? 'Synced' : 'Pending Sync',
      };

      setAsBuilts((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
      await putRecord('asBuilts', saved);

      if (saved.workOrderId && mode === 'submit') {
        await updateTaskStatus(saved.workOrderId, saved.businessStatus, `As-built geometry (${saved.measuredLengthMeters}m) submitted.`);
      }

      await enqueueSyncItem({
        id: `SYNC-AB-${saved.id}`,
        recordType: 'as_built_record',
        referenceId: saved.id,
        title: `As-Built ${saved.routeType} (${saved.measuredLengthMeters}m)`,
        subtitle: `${saved.startAssetId} -> ${saved.endAssetId}`,
        payload: saved,
        status: 'Pending Sync',
        attempts: 0,
        createdAt: saved.createdAt,
        updatedAt: new Date().toISOString(),
      });

      await recordAudit('AS_BUILT_COLLECTED', saved.id, `${saved.measuredLengthMeters}m (${mode})`);
    },
    [enqueueSyncItem, isOnline, recordAudit, updateTaskStatus]
  );

  const saveStandalonePhoto = useCallback(
    async (photo: GeotaggedPhoto) => {
      setPhotos((prev) => [photo, ...prev]);
      await putRecord('photos', photo);
      await enqueueSyncItem({
        id: `SYNC-PHO-${photo.id}`,
        recordType: 'photo_evidence',
        referenceId: photo.assetId || photo.workOrderId || photo.id,
        title: `Evidence Photo (${photo.category})`,
        subtitle: photo.description || 'Geotagged field evidence',
        payload: photo,
        status: isOnline ? 'Synced' : 'Pending Sync',
        attempts: isOnline ? 1 : 0,
        createdAt: photo.capturedAt,
        updatedAt: new Date().toISOString(),
      });
      await recordAudit('PHOTO_CAPTURED', photo.id, `Category=${photo.category}, GPS=${photo.locationStatus}`);
    },
    [enqueueSyncItem, isOnline, recordAudit]
  );

  const downloadOfflineArea = useCallback(
    async (areaId: string) => {
      setOfflineAreas((prev) =>
        prev.map((a) => (a.id === areaId ? { ...a, downloadProgress: 35 } : a))
      );
      await new Promise((r) => setTimeout(r, 450));
      setOfflineAreas((prev) =>
        prev.map((a) => (a.id === areaId ? { ...a, downloadProgress: 78 } : a))
      );
      await new Promise((r) => setTimeout(r, 450));

      const target = offlineAreas.find((a) => a.id === areaId);
      if (!target) return;
      const updated: OfflineMapArea = {
        ...target,
        downloaded: true,
        downloadProgress: 100,
        lastUpdated: new Date().toISOString(),
      };
      setOfflineAreas((prev) => prev.map((a) => (a.id === areaId ? updated : a)));
      await putRecord('offlineAreas', updated);
      await recordAudit('OFFLINE_MAP_DOWNLOAD', areaId, `Cached ${updated.name} (${updated.estimatedSizeMb} MB)`);
      pushToast({
        title: 'Offline Map Cached',
        description: `${updated.name} (${updated.estimatedSizeMb} MB) is ready for offline GIS use.`,
        tone: 'success',
      });
    },
    [offlineAreas, pushToast, recordAudit]
  );

  const removeOfflineArea = useCallback(
    async (areaId: string) => {
      const target = offlineAreas.find((a) => a.id === areaId);
      if (!target) return;
      const updated: OfflineMapArea = {
        ...target,
        downloaded: false,
        downloadProgress: 0,
        lastUpdated: undefined,
      };
      setOfflineAreas((prev) => prev.map((a) => (a.id === areaId ? updated : a)));
      await putRecord('offlineAreas', updated);
      pushToast({ title: 'Offline Area Removed', description: updated.name, tone: 'info' });
    },
    [offlineAreas, pushToast]
  );

  const runSyncNow = useCallback(
    async (simulatePartialFailure = false): Promise<SyncRunSummary | null> => {
      if (!isOnline) {
        pushToast({
          title: 'Cannot Synchronize Offline',
          description: 'Restore connectivity or turn off Simulated Offline Mode first.',
          tone: 'warning',
        });
        return null;
      }
      setIsSyncing(true);
      await new Promise((r) => setTimeout(r, 850));

      const summary = await executeSyncBatch({
        queue: syncQueue,
        assets,
        tasks,
        actorName: session?.name || 'Field Engineer 01',
        simulatePartialFailure,
      });

      setSyncQueue(summary.updatedQueue);
      setAssets(summary.updatedAssets);
      setTasks(summary.updatedTasks);
      setAuditEvents((prev) => [...summary.newAuditEvents, ...prev].slice(0, 100));

      for (const q of summary.updatedQueue) await putRecord('syncQueue', q);
      for (const a of summary.updatedAssets) await putRecord('assets', a);
      for (const t of summary.updatedTasks) await putRecord('tasks', t);
      for (const e of summary.newAuditEvents) await putRecord('auditEvents', e);

      const now = new Date().toISOString();
      setLastSyncAt(now);
      await setMeta('lastSyncAt', now);
      setIsSyncing(false);

      if (summary.conflictCount > 0 || summary.failedCount > 0) {
        pushToast({
          title: 'Partial Synchronization',
          description: `${summary.syncedCount} synced, ${summary.conflictCount} conflict(s), ${summary.failedCount} failed.`,
          tone: 'warning',
        });
      } else {
        pushToast({
          title: 'Synchronization Complete',
          description:
            summary.reconciledIds.length > 0
              ? `${summary.syncedCount} record(s) synced. Reconciled ${summary.reconciledIds[0].tempLocalId} -> ${summary.reconciledIds[0].enterpriseId}.`
              : `${summary.syncedCount} record(s) uploaded to Enterprise QA queue.`,
          tone: 'success',
        });
      }
      return summary;
    },
    [assets, isOnline, pushToast, session?.name, syncQueue, tasks]
  );

  const resolveConflict = useCallback(
    async (queueItemId: string, resolution: NonNullable<SyncConflictInfo['resolution']>) => {
      const target = syncQueue.find((q) => q.id === queueItemId);
      if (!target || !target.conflict) return;

      const updated: SyncQueueItem = {
        ...target,
        status: resolution === 'accept_server' ? 'Synced' : 'Pending Sync',
        conflict: { ...target.conflict, resolution },
        errorMessage:
          resolution === 'keep_local_draft'
            ? 'Local draft preserved — ready to retry upload as new revision.'
            : resolution === 'submitted_for_admin_review'
              ? 'Escalated to GIS Administrator for merge review.'
              : undefined,
        updatedAt: new Date().toISOString(),
      };

      setSyncQueue((prev) => prev.map((q) => (q.id === queueItemId ? updated : q)));
      await putRecord('syncQueue', updated);
      await recordAudit('CONFLICT_RESOLVED', target.referenceId, `Resolution=${resolution}`);
      pushToast({
        title: 'Conflict Decision Recorded',
        description:
          resolution === 'accept_server'
            ? 'Authorized server record accepted.'
            : resolution === 'keep_local_draft'
              ? 'Local field draft preserved for retry.'
              : 'Conflict packet queued for GIS Administrator review.',
        tone: 'info',
      });
    },
    [pushToast, recordAudit, syncQueue]
  );

  const resetAllDemoData = useCallback(async () => {
    await resetDemoDatabase();
    const fresh = await loadAllState();
    setAssets(fresh.assets);
    setTasks(fresh.tasks);
    setSurveys(fresh.surveys);
    setOfflineAreas(fresh.offlineAreas);
    setSyncQueue(fresh.syncQueue);
    setVerifications(fresh.verifications);
    setAsBuilts(fresh.asBuilts);
    setPhotos(fresh.photos);
    setAuditEvents(fresh.auditEvents);
    setSettings(fresh.settings);
    setLastSyncAt(fresh.lastSyncAt);
    pushToast({ title: 'Demo Dataset Reset', description: 'Restored initial AWASR Oman field fixtures.', tone: 'info' });
  }, [pushToast]);

  const pendingSyncCount = useMemo(
    () => syncQueue.filter((q) => q.status !== 'Synced').length,
    [syncQueue]
  );

  const conflictCount = useMemo(
    () => syncQueue.filter((q) => q.status === 'Conflict').length,
    [syncQueue]
  );

  const value: FieldAppContextValue = {
    ready,
    isOnline,
    browserOnline,
    session,
    settings,
    assets,
    tasks,
    surveys,
    offlineAreas,
    syncQueue,
    verifications,
    asBuilts,
    photos,
    auditEvents,
    lastSyncAt,
    isSyncing,
    pendingSyncCount,
    conflictCount,
    currentGps,
    gpsStatus,
    gpsError,
    captureSheetOpen,
    setCaptureSheetOpen,
    toasts,
    pushToast,
    dismissToast,
    loginWithSso,
    expireSessionForDemo,
    signOut,
    updateSettings,
    refreshGps,
    recordAudit,
    updateTaskStatus,
    submitVerification,
    createCapturedAsset,
    saveSurveyProgress,
    submitAsBuiltRecord,
    saveStandalonePhoto,
    downloadOfflineArea,
    removeOfflineArea,
    runSyncNow,
    resolveConflict,
    resetAllDemoData,
  };

  return <FieldAppContext.Provider value={value}>{children}</FieldAppContext.Provider>;
};

export function useFieldApp(): FieldAppContextValue {
  const ctx = useContext(FieldAppContext);
  if (!ctx) throw new Error('useFieldApp must be used within FieldAppProvider');
  return ctx;
}
