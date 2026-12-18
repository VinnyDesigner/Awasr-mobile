import { describe, expect, it } from 'vitest';
import { ASSET_TYPE_METADATA, INITIAL_ASSETS, INITIAL_SYNC_QUEUE, INITIAL_TASKS } from '../../data/omanDataset';
import { distanceMeters, formatDistance } from '../deviceAdapters';
import { executeSyncBatch } from '../syncEngine';
import type { AssetType, NetworkAsset, SyncQueueItem } from '../../types/gis';

describe('AWASR Oman Dataset & Hierarchy', () => {
  it('covers all 19 required telecom GIS asset types', () => {
    const requiredTypes: AssetType[] = [
      'POP',
      'OLT',
      'FDH',
      'NAP',
      'Splitter',
      'FiberRoute',
      'DuctRoute',
      'Chamber',
      'Manhole',
      'Handhole',
      'BackboneRoute',
      'DWDMRoute',
      'AggregationSite',
      'TransitNode',
      'TechnicalSite',
      'CustomerBuilding',
      'CustomerServiceArea',
      'CoverageArea',
      'UtilityCorridor',
    ];
    for (const type of requiredTypes) {
      expect(ASSET_TYPE_METADATA[type]).toBeDefined();
      expect(INITIAL_ASSETS.some((a) => a.type === type)).toBe(true);
    }
  });

  it('includes the reference work order WO-2026-0148 for NAP-SEE-0186', () => {
    const wo = INITIAL_TASKS.find((t) => t.workOrderId === 'WO-2026-0148');
    expect(wo).toBeDefined();
    expect(wo?.workflowId).toBe('WF-2026-0148');
    expect(wo?.projectId).toBe('PRJ-2026-024');
    expect(wo?.assetId).toBe('NAP-SEE-0186');
    expect(wo?.status).toBe('Assigned');
  });
});

describe('Geospatial Utilities', () => {
  it('computes accurate meter distance between Seeb POP and NAP-SEE-0186', () => {
    const d = distanceMeters(23.6738, 58.1842, 23.6701, 58.1904);
    expect(d).toBeGreaterThan(700);
    expect(d).toBeLessThan(850);
    expect(formatDistance(d)).toMatch(/m$/);
    expect(formatDistance(1450)).toBe('1.45 km');
  });
});

describe('Enterprise Sync Engine', () => {
  it('reconciles temporary local IDs and moves submitted work orders to Under QA Review', async () => {
    const tempAsset: NetworkAsset = {
      id: 'TMP-NAP-9901',
      tempLocalId: 'TMP-NAP-9901',
      name: 'Seeb Way 4122 NAP',
      type: 'NAP',
      subtype: '16-Port',
      geometryType: 'Point',
      coordinates: [58.191, 23.6702],
      governorate: 'Muscat',
      wilayat: 'Seeb',
      operationalStatus: 'Under Construction',
      verificationStatus: 'Pending QA',
      condition: 'New',
      projectId: 'PRJ-2026-024',
      version: 1,
      attributes: {},
      isSyntheticDemo: true,
    };

    const queue: SyncQueueItem[] = [
      ...INITIAL_SYNC_QUEUE, // has 1 unresolved conflict
      {
        id: 'SYNC-TEST-1',
        recordType: 'new_asset',
        referenceId: 'TMP-NAP-9901',
        tempLocalId: 'TMP-NAP-9901',
        title: 'New NAP',
        subtitle: 'TMP-NAP-9901',
        payload: {},
        status: 'Pending Sync',
        attempts: 0,
        createdAt: '2026-12-18T06:00:00Z',
        updatedAt: '2026-12-18T06:00:00Z',
      },
    ];

    const summary = await executeSyncBatch({
      queue,
      assets: [...INITIAL_ASSETS, tempAsset],
      tasks: INITIAL_TASKS,
      actorName: 'Field Engineer 01',
    });

    expect(summary.conflictCount).toBe(1);
    expect(summary.syncedCount).toBe(1);
    expect(summary.reconciledIds).toHaveLength(1);
    expect(summary.reconciledIds[0].tempLocalId).toBe('TMP-NAP-9901');
    expect(summary.reconciledIds[0].enterpriseId).toMatch(/^NAP-SEE-/);

    const reconciled = summary.updatedAssets.find((a) => a.tempLocalId === 'TMP-NAP-9901');
    expect(reconciled?.verificationStatus).toBe('Pending QA');
  });

  it('reports partial sync failures cleanly without dropping records', async () => {
    const queue: SyncQueueItem[] = [
      {
        id: 'Q1',
        recordType: 'photo_evidence',
        referenceId: 'NAP-SEE-0186',
        title: 'Photo 1',
        subtitle: 'Overview',
        payload: {},
        status: 'Pending Sync',
        attempts: 0,
        createdAt: '2026-12-18T06:00:00Z',
        updatedAt: '2026-12-18T06:00:00Z',
      },
      {
        id: 'Q2',
        recordType: 'survey_submission',
        referenceId: 'SURV-2026-041',
        title: 'Survey',
        subtitle: 'Seeb',
        payload: {},
        status: 'Pending Sync',
        attempts: 0,
        createdAt: '2026-12-18T06:00:00Z',
        updatedAt: '2026-12-18T06:00:00Z',
      },
    ];

    const summary = await executeSyncBatch({
      queue,
      assets: INITIAL_ASSETS,
      tasks: INITIAL_TASKS,
      actorName: 'Field Engineer 01',
      simulatePartialFailure: true,
    });

    expect(summary.syncedCount).toBe(1);
    expect(summary.failedCount).toBe(1);
    expect(summary.updatedQueue[1].status).toBe('Sync Failed');
  });
});
