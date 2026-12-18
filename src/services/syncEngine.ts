import type {
  AuditEvent,
  FieldTask,
  NetworkAsset,
  SyncQueueItem,
} from '../types/gis';

export interface SyncRunSummary {
  totalProcessed: number;
  syncedCount: number;
  conflictCount: number;
  failedCount: number;
  reconciledIds: { tempLocalId: string; enterpriseId: string }[];
  updatedQueue: SyncQueueItem[];
  updatedAssets: NetworkAsset[];
  updatedTasks: FieldTask[];
  newAuditEvents: AuditEvent[];
}

/**
 * Simulates the Enterprise GIS Synchronization Engine:
 * - Reconciles temporary offline asset IDs (TMP-*) to Enterprise IDs (e.g. NAP-SEE-0199)
 * - Separates synchronization success from GIS QA approval (`Under QA Review`)
 * - Preserves conflicts instead of silently overwriting authoritative server records
 */
export async function executeSyncBatch(params: {
  queue: SyncQueueItem[];
  assets: NetworkAsset[];
  tasks: FieldTask[];
  actorName: string;
  simulatePartialFailure?: boolean;
}): Promise<SyncRunSummary> {
  const { queue, assets, tasks, actorName, simulatePartialFailure = false } = params;

  const updatedAssets = [...assets];
  const updatedTasks = [...tasks];
  const newAuditEvents: AuditEvent[] = [];
  const reconciledIds: { tempLocalId: string; enterpriseId: string }[] = [];

  let syncedCount = 0;
  let conflictCount = 0;
  let failedCount = 0;
  let totalProcessed = 0;

  const updatedQueue = queue.map((item, idx) => {
    if (item.status === 'Synced') return item;

    // Conflicts require explicit user resolution before upload
    if (item.status === 'Conflict' && !item.conflict?.resolution) {
      conflictCount++;
      return item;
    }

    totalProcessed++;

    if (simulatePartialFailure && idx === queue.length - 1 && queue.length > 1) {
      failedCount++;
      return {
        ...item,
        status: 'Sync Failed' as const,
        attempts: item.attempts + 1,
        errorMessage: 'Gateway timeout (504) communicating with ArcGIS Feature Service.',
        updatedAt: new Date().toISOString(),
      };
    }

    // Reconcile temporary local IDs to official Enterprise GIS IDs
    let enterpriseId = item.reconciledEnterpriseId;
    if (item.recordType === 'new_asset' && item.tempLocalId && !enterpriseId) {
      const prefix = item.referenceId.split('-')[1] || 'AST';
      enterpriseId = `${prefix}-SEE-${String(200 + Math.floor(Math.random() * 799))}`;
      reconciledIds.push({ tempLocalId: item.tempLocalId, enterpriseId });

      const assetIdx = updatedAssets.findIndex(
        (a) => a.id === item.referenceId || a.tempLocalId === item.tempLocalId
      );
      if (assetIdx >= 0) {
        updatedAssets[assetIdx] = {
          ...updatedAssets[assetIdx],
          id: enterpriseId,
          verificationStatus: 'Pending QA',
          version: updatedAssets[assetIdx].version + 1,
        };
      }
    }

    // Update associated task status -> Submitted / Under QA Review (never auto-Approved)
    const taskIdx = updatedTasks.findIndex(
      (t) => t.workOrderId === item.referenceId || t.assetId === item.referenceId
    );
    if (taskIdx >= 0) {
      const current = updatedTasks[taskIdx];
      const nextBusinessStatus =
        current.status === 'Submitted' || current.status === 'In Progress' || current.status === 'Assigned'
          ? 'Under QA Review'
          : current.status;
      updatedTasks[taskIdx] = {
        ...current,
        status: nextBusinessStatus,
        syncStatus: 'Synced',
        updatedAt: new Date().toISOString(),
        history: [
          ...current.history,
          {
            id: `H-${Date.now()}-${idx}`,
            timestamp: new Date().toISOString(),
            actor: actorName,
            role: 'Field Sync Engine',
            action: 'Synchronized field record to Enterprise QA queue',
            statusFrom: current.status,
            statusTo: nextBusinessStatus,
          },
        ],
      };
    }

    // If asset verification synced, mark asset Pending QA rather than auto-verified
    if (item.recordType === 'asset_verification') {
      const assetIdx = updatedAssets.findIndex((a) => a.id === item.referenceId);
      if (assetIdx >= 0) {
        updatedAssets[assetIdx] = {
          ...updatedAssets[assetIdx],
          verificationStatus: 'Pending QA',
          version: updatedAssets[assetIdx].version + 1,
        };
      }
    }

    syncedCount++;
    newAuditEvents.push({
      id: `AUD-${Date.now()}-${idx}`,
      timestamp: new Date().toISOString(),
      actor: actorName,
      action: `SYNC_${item.recordType.toUpperCase()}`,
      targetId: enterpriseId || item.referenceId,
      details: enterpriseId
        ? `Reconciled ${item.tempLocalId} -> ${enterpriseId}; routed to QA review.`
        : `Uploaded ${item.title} to Enterprise GIS QA queue.`,
      connectivity: 'online',
    });

    return {
      ...item,
      status: 'Synced' as const,
      reconciledEnterpriseId: enterpriseId,
      errorMessage: undefined,
      attempts: item.attempts + 1,
      updatedAt: new Date().toISOString(),
    };
  });

  return {
    totalProcessed,
    syncedCount,
    conflictCount,
    failedCount,
    reconciledIds,
    updatedQueue,
    updatedAssets,
    updatedTasks,
    newAuditEvents,
  };
}
