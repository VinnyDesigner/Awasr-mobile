export type AssetType =
  | 'POP'
  | 'OLT'
  | 'FDH'
  | 'NAP'
  | 'Splitter'
  | 'FiberRoute'
  | 'DuctRoute'
  | 'Chamber'
  | 'Manhole'
  | 'Handhole'
  | 'BackboneRoute'
  | 'DWDMRoute'
  | 'AggregationSite'
  | 'TransitNode'
  | 'TechnicalSite'
  | 'CustomerBuilding'
  | 'CustomerServiceArea'
  | 'CoverageArea'
  | 'UtilityCorridor';

export type GeometryKind = 'Point' | 'LineString' | 'Polygon';

export type OperationalStatus = 'Active' | 'Planned' | 'Under Construction' | 'Maintenance' | 'Decommissioned';

export type VerificationStatus = 'Verified' | 'Unverified' | 'Discrepancy Reported' | 'Pending QA';

export type TaskBusinessStatus =
  | 'Assigned'
  | 'In Progress'
  | 'Draft'
  | 'Submitted'
  | 'Under QA Review'
  | 'Returned for Correction'
  | 'Approved'
  | 'Completed';

export type SyncStatus = 'Synced' | 'Pending Sync' | 'Syncing' | 'Sync Failed' | 'Conflict';

export type TaskPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type TaskCategory =
  | 'Asset Verification'
  | 'Field Survey'
  | 'As-Built Collection'
  | 'New Asset Capture'
  | 'Site Inspection';

export type PhotoCategory =
  | 'Asset overview'
  | 'Asset identification'
  | 'Infrastructure condition'
  | 'Route observation'
  | 'Site inspection'
  | 'As-built evidence';

export interface GeoCoordinate {
  lat: number;
  lng: number;
  accuracyMeters?: number;
  altitudeMeters?: number;
  capturedAt?: string;
  source: 'gps' | 'manual' | 'simulated' | 'enterprise';
}

export interface NetworkAsset {
  id: string;
  tempLocalId?: string;
  name: string;
  type: AssetType;
  subtype: string;
  geometryType: GeometryKind;
  coordinates: [number, number] | [number, number][] | [number, number][][]; // [lng, lat]
  governorate: string;
  wilayat: string;
  operationalStatus: OperationalStatus;
  verificationStatus: VerificationStatus;
  condition: 'Good' | 'Fair' | 'Poor' | 'Critical' | 'New';
  parentAssetId?: string;
  projectId: string;
  capacity?: string;
  lastVerifiedAt?: string;
  version: number;
  attributes: Record<string, string | number | boolean>;
  isSyntheticDemo: true;
}

export interface WorkflowHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  statusFrom?: TaskBusinessStatus;
  statusTo: TaskBusinessStatus;
  note?: string;
}

export interface FieldDocumentRef {
  id: string;
  title: string;
  type: 'PDF' | 'DWG' | 'KML' | 'SOP';
  sizeLabel: string;
  cachedOffline: boolean;
}

export interface FieldTask {
  workOrderId: string;
  workflowId: string;
  projectId: string;
  projectName: string;
  title: string;
  description: string;
  taskType: TaskCategory;
  assetId: string;
  surveyId?: string;
  locationLabel: string;
  region: string;
  coordinates: [number, number]; // [lng, lat]
  assignedTo: string;
  priority: TaskPriority;
  status: TaskBusinessStatus;
  syncStatus: SyncStatus;
  dueDate: string;
  offlineAvailable: boolean;
  requiredActivities: string[];
  requiredEvidence: string[];
  supervisorComments?: string;
  documents: FieldDocumentRef[];
  history: WorkflowHistoryEntry[];
  version: number;
  updatedAt: string;
  isSyntheticDemo: true;
}

export interface GeotaggedPhoto {
  id: string;
  dataUrl: string;
  category: PhotoCategory;
  description: string;
  assetId?: string;
  workOrderId?: string;
  surveyId?: string;
  capturedAt: string;
  location: GeoCoordinate | null;
  locationStatus: 'gps_attached' | 'manual_location' | 'unavailable';
  syncStatus: SyncStatus;
}

export interface VerificationSubmission {
  id: string;
  assetId: string;
  workOrderId?: string;
  assetLocated: boolean | null;
  locationMatchesRecord: boolean | null;
  observedCondition: 'Good' | 'Fair' | 'Poor' | 'Damaged';
  attributeAccuracy: 'Accurate' | 'Minor Discrepancy' | 'Major Discrepancy';
  observedDiscrepancy: string;
  notes: string;
  updatedAttributes: Record<string, string>;
  capturedLocation: GeoCoordinate | null;
  photos: GeotaggedPhoto[];
  verifiedAt: string;
  verifiedBy: string;
  businessStatus: TaskBusinessStatus;
  syncStatus: SyncStatus;
  baseVersion: number;
}

export interface SurveyQuestion {
  id: string;
  label: string;
  type: 'text' | 'number' | 'dropdown' | 'radio' | 'checkbox' | 'date' | 'gps' | 'photo' | 'notes';
  required: boolean;
  options?: string[];
  conditionalOn?: { questionId: string; equals: string | boolean };
  placeholder?: string;
}

export interface FieldSurvey {
  id: string;
  workOrderId: string;
  title: string;
  category: 'Site inspection' | 'Infrastructure verification' | 'Route survey' | 'New area survey' | 'Survey management';
  locationLabel: string;
  region: string;
  assignedEngineer: string;
  siteInfo: string;
  requiredActivities: string[];
  questions: SurveyQuestion[];
  responses: Record<string, string | number | boolean | GeoCoordinate | null>;
  photos: GeotaggedPhoto[];
  businessStatus: TaskBusinessStatus;
  syncStatus: SyncStatus;
  supervisorFeedback?: string;
  updatedAt: string;
}

export interface AsBuiltSubmission {
  id: string;
  workOrderId?: string;
  projectId: string;
  routeType: 'FiberRoute' | 'DuctRoute' | 'BackboneRoute' | 'CustomerBuilding' | 'NAP' | 'Chamber';
  geometryType: GeometryKind;
  coordinates: [number, number][];
  plannedRouteId?: string;
  measuredLengthMeters: number;
  installationStatus: 'Installed' | 'Partially Installed' | 'Deviated';
  startAssetId: string;
  endAssetId: string;
  observedDeviations: string;
  notes: string;
  gpsAccuracyAverageMeters: number;
  positioningDisclaimer: string;
  photos: GeotaggedPhoto[];
  businessStatus: TaskBusinessStatus;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface OfflineMapArea {
  id: string;
  name: string;
  region: string;
  bbox: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  includedLayers: AssetType[];
  estimatedSizeMb: number;
  downloaded: boolean;
  downloadProgress: number;
  lastUpdated?: string;
  assetCount: number;
}

export type SyncRecordType =
  | 'asset_verification'
  | 'new_asset'
  | 'survey_submission'
  | 'as_built_record'
  | 'photo_evidence'
  | 'task_status';

export interface SyncConflictInfo {
  localVersion: number;
  serverVersion: number;
  changedFields: { field: string; localValue: string; serverValue: string }[];
  explanation: string;
  resolution?: 'keep_local_draft' | 'accept_server' | 'submitted_for_admin_review';
}

export interface SyncQueueItem {
  id: string;
  recordType: SyncRecordType;
  referenceId: string;
  tempLocalId?: string;
  reconciledEnterpriseId?: string;
  title: string;
  subtitle: string;
  payload: unknown;
  status: SyncStatus;
  attempts: number;
  errorMessage?: string;
  conflict?: SyncConflictInfo;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  targetId: string;
  details: string;
  connectivity: 'online' | 'offline';
}

export interface AppSettings {
  gpsAccuracyThresholdMeters: number; // default 10m
  autoSyncOnReconnect: boolean;
  highContrastSunlightMode: boolean;
  simulateOfflineMode: boolean;
  simulateGpsMode: 'auto' | 'accurate' | 'poor' | 'unavailable' | 'denied';
  simulateCameraMode: 'auto' | 'demo' | 'denied';
  arcgisPortalUrl: string;
  offlineStorageQuotaMb: number;
}

export interface UserSession {
  authenticated: boolean;
  userId: string;
  name: string;
  role: 'Field Engineer' | 'Senior Surveyor' | 'QA Inspector';
  region: string;
  email: string;
  offlineAuthorized: boolean;
  sessionExpiresAt: string;
  mfaVerified: boolean;
}
