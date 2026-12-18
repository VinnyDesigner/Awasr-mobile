import type {
  AsBuiltSubmission,
  AuditEvent,
  FieldSurvey,
  FieldTask,
  NetworkAsset,
  SyncQueueItem,
  TaskBusinessStatus,
  VerificationSubmission,
} from '../types/gis';

/**
 * Shared API Contract v1.0 between AWASR Enterprise GIS Web Platform
 * and AWASR Field GIS Mobile Application.
 *
 * Notice: Synchronization status is intentionally separated from GIS business approval status.
 * Synchronized field records enter `Under QA Review` / `Submitted` and NEVER bypass
 * authorized GIS QA approval.
 */
export interface EnterpriseApiContract {
  // Authentication & Session (SSO / OIDC + MFA)
  'POST /api/v1/auth/sso/exchange': {
    request: { idToken: string; deviceId: string; platform: 'ios' | 'android' | 'pwa' };
    response: {
      accessToken: string;
      expiresAt: string;
      offlineTokenPolicy: { allowed: boolean; maxOfflineHours: number };
      user: { id: string; name: string; role: string; assignedRegions: string[] };
    };
  };

  // Field Assignments & Work Orders (Office -> Field)
  'GET /api/v1/field/assignments': {
    query: { assigneeId: string; region?: string; sinceVersion?: number };
    response: { tasks: FieldTask[]; serverTimestamp: string };
  };

  'PATCH /api/v1/field/assignments/:workOrderId/status': {
    request: { status: TaskBusinessStatus; note?: string; clientTimestamp: string };
    response: { workOrderId: string; status: TaskBusinessStatus; version: number };
  };

  // Enterprise GIS Assets (Shared Feature Service Contract)
  'GET /api/v1/gis/assets': {
    query: { bbox?: string; projectId?: string; types?: string };
    response: { assets: NetworkAsset[]; featureServiceVersion: string };
  };

  // Field Submissions (Field -> Office QA Queue)
  'POST /api/v1/field/verifications': {
    request: VerificationSubmission;
    response: {
      accepted: boolean;
      enterpriseWorkflowStatus: 'Submitted' | 'Under QA Review';
      newVersion: number;
      conflictDetected?: boolean;
      serverRecord?: Partial<NetworkAsset>;
    };
  };

  'POST /api/v1/field/assets/proposed': {
    request: NetworkAsset & { tempLocalId: string };
    response: {
      tempLocalId: string;
      reconciledEnterpriseId: string;
      qaQueueId: string;
      status: 'Under QA Review';
    };
  };

  'POST /api/v1/field/surveys/submit': {
    request: FieldSurvey;
    response: { surveyId: string; workflowStatus: 'Submitted' | 'Under QA Review'; receivedAt: string };
  };

  'POST /api/v1/field/as-built/submit': {
    request: AsBuiltSubmission;
    response: { submissionId: string; qaStatus: 'Under QA Review'; geometryValidated: boolean };
  };

  // Batch Synchronization Endpoint
  'POST /api/v1/field/sync/batch': {
    request: { items: SyncQueueItem[]; deviceTimestamp: string };
    response: {
      processed: {
        queueItemId: string;
        outcome: 'synced' | 'conflict' | 'failed';
        reconciledEnterpriseId?: string;
        errorMessage?: string;
      }[];
      serverTimestamp: string;
    };
  };

  // Audit Trail
  'POST /api/v1/audit/events': {
    request: { events: AuditEvent[] };
    response: { recordedCount: number };
  };
}
