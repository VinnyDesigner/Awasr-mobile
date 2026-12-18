import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AppSettings,
  AsBuiltSubmission,
  AuditEvent,
  FieldSurvey,
  FieldTask,
  GeotaggedPhoto,
  NetworkAsset,
  OfflineMapArea,
  SyncQueueItem,
  UserSession,
  VerificationSubmission,
} from '../types/gis';
import {
  INITIAL_ASSETS,
  INITIAL_OFFLINE_AREAS,
  INITIAL_SURVEYS,
  INITIAL_SYNC_QUEUE,
  INITIAL_TASKS,
} from '../data/omanDataset';

interface AwasrFieldDb extends DBSchema {
  assets: { key: string; value: NetworkAsset };
  tasks: { key: string; value: FieldTask };
  surveys: { key: string; value: FieldSurvey };
  offlineAreas: { key: string; value: OfflineMapArea };
  syncQueue: { key: string; value: SyncQueueItem };
  verifications: { key: string; value: VerificationSubmission };
  asBuilts: { key: string; value: AsBuiltSubmission };
  photos: { key: string; value: GeotaggedPhoto };
  auditEvents: { key: string; value: AuditEvent };
  meta: { key: string; value: { key: string; value: unknown } };
}

const DB_NAME = 'awasr-field-gis-demo-v1';
const DB_VERSION = 1;

export const DEFAULT_SETTINGS: AppSettings = {
  gpsAccuracyThresholdMeters: 10,
  autoSyncOnReconnect: true,
  highContrastSunlightMode: false,
  simulateOfflineMode: false,
  simulateGpsMode: 'auto',
  simulateCameraMode: 'auto',
  arcgisPortalUrl: 'https://gis.awasr.om/portal/sharing/rest',
  offlineStorageQuotaMb: 250,
};

let dbPromise: Promise<IDBPDatabase<AwasrFieldDb>> | null = null;

/**
 * NOTE ON SECURITY: Browser IndexedDB is used strictly for offline demonstration persistence.
 * Production Android/iOS deployments via Capacitor must store sensitive field payloads
 * and auth tokens in encrypted native SQLite (SQLCipher) and iOS Keychain / Android Keystore.
 */
export function getDb(): Promise<IDBPDatabase<AwasrFieldDb>> {
  if (!dbPromise) {
    dbPromise = openDB<AwasrFieldDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('tasks')) db.createObjectStore('tasks', { keyPath: 'workOrderId' });
        if (!db.objectStoreNames.contains('surveys')) db.createObjectStore('surveys', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('offlineAreas')) db.createObjectStore('offlineAreas', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('syncQueue')) db.createObjectStore('syncQueue', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('verifications')) db.createObjectStore('verifications', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('asBuilts')) db.createObjectStore('asBuilts', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('auditEvents')) db.createObjectStore('auditEvents', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      },
    });
  }
  return dbPromise;
}

export async function seedDatabaseIfNeeded(): Promise<void> {
  const db = await getDb();
  const seeded = await db.get('meta', 'seeded_v1');
  if (seeded) return;

  const tx = db.transaction(['assets', 'tasks', 'surveys', 'offlineAreas', 'syncQueue', 'meta'], 'readwrite');
  for (const asset of INITIAL_ASSETS) await tx.objectStore('assets').put(asset);
  for (const task of INITIAL_TASKS) await tx.objectStore('tasks').put(task);
  for (const survey of INITIAL_SURVEYS) await tx.objectStore('surveys').put(survey);
  for (const area of INITIAL_OFFLINE_AREAS) await tx.objectStore('offlineAreas').put(area);
  for (const item of INITIAL_SYNC_QUEUE) await tx.objectStore('syncQueue').put(item);
  await tx.objectStore('meta').put({ key: 'seeded_v1', value: new Date().toISOString() });
  await tx.objectStore('meta').put({ key: 'lastSyncAt', value: '2026-12-18T05:10:00Z' });
  await tx.objectStore('meta').put({ key: 'settings', value: DEFAULT_SETTINGS });
  await tx.done;
}

export async function loadAllState() {
  await seedDatabaseIfNeeded();
  const db = await getDb();
  const [
    assets,
    tasks,
    surveys,
    offlineAreas,
    syncQueue,
    verifications,
    asBuilts,
    photos,
    auditEvents,
    settingsRow,
    sessionRow,
    lastSyncRow,
  ] = await Promise.all([
    db.getAll('assets'),
    db.getAll('tasks'),
    db.getAll('surveys'),
    db.getAll('offlineAreas'),
    db.getAll('syncQueue'),
    db.getAll('verifications'),
    db.getAll('asBuilts'),
    db.getAll('photos'),
    db.getAll('auditEvents'),
    db.get('meta', 'settings'),
    db.get('meta', 'session'),
    db.get('meta', 'lastSyncAt'),
  ]);

  return {
    assets,
    tasks,
    surveys,
    offlineAreas,
    syncQueue,
    verifications,
    asBuilts,
    photos,
    auditEvents: auditEvents.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    settings: (settingsRow?.value as AppSettings) || DEFAULT_SETTINGS,
    session: (sessionRow?.value as UserSession | null) || null,
    lastSyncAt: (lastSyncRow?.value as string) || '2026-12-18T05:10:00Z',
  };
}

export async function putRecord<K extends keyof AwasrFieldDb & string>(
  store: K,
  value: AwasrFieldDb[K]['value']
): Promise<void> {
  const db = await getDb();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await db.put(store as any, value as any);
}

export async function deleteRecord(store: 'syncQueue' | 'photos', key: string): Promise<void> {
  const db = await getDb();
  await db.delete(store, key);
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  const db = await getDb();
  await db.put('meta', { key, value });
}

export async function resetDemoDatabase(): Promise<void> {
  const db = await getDb();
  const stores = [
    'assets',
    'tasks',
    'surveys',
    'offlineAreas',
    'syncQueue',
    'verifications',
    'asBuilts',
    'photos',
    'auditEvents',
    'meta',
  ] as const;
  const tx = db.transaction([...stores], 'readwrite');
  for (const s of stores) await tx.objectStore(s).clear();
  await tx.done;
  await seedDatabaseIfNeeded();
}
