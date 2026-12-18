import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Navigation,
  Pause,
  Play,
  Redo2,
  Square,
  Undo2,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { OmanGisMap } from '../components/OmanGisMap';
import { PhotoCaptureWidget } from '../components/PhotoCaptureWidget';
import { distanceMeters } from '../services/deviceAdapters';
import { useFieldApp } from '../context/FieldAppContext';
import type { AsBuiltSubmission, GeometryKind, GeotaggedPhoto } from '../types/gis';

export const AsBuiltScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workOrderId = searchParams.get('workOrderId') || 'WO-2026-0155';

  const { assets, currentGps, refreshGps, submitAsBuiltRecord, pushToast, isOnline } = useFieldApp();

  const plannedAsset = useMemo(
    () => assets.find((a) => a.id === 'DCT-SEE-0511'),
    [assets]
  );

  const plannedCoords = useMemo<[number, number][]>(
    () => (plannedAsset?.geometryType === 'LineString' ? (plannedAsset.coordinates as [number, number][]) : []),
    [plannedAsset]
  );

  const [geometryType, setGeometryType] = useState<GeometryKind>('LineString');
  const [routeType, setRouteType] = useState<AsBuiltSubmission['routeType']>('DuctRoute');
  const [collectionState, setCollectionState] = useState<'idle' | 'recording' | 'paused' | 'stopped'>('recording');
  const [vertices, setVertices] = useState<[number, number][]>([
    [58.1874, 23.6696],
    [58.1897, 23.6691],
  ]);
  const [redoStack, setRedoStack] = useState<[number, number][]>([]);
  const [startAssetId, setStartAssetId] = useState('CHM-SEE-0094');
  const [endAssetId, setEndAssetId] = useState('BLD-SEE-0881');
  const [installationStatus, setInstallationStatus] = useState<AsBuiltSubmission['installationStatus']>('Installed');
  const [deviations, setDeviations] = useState('Shifted 3m north at chainage 220m to clear municipal storm drain.');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<GeotaggedPhoto[]>([]);
  const [geometryError, setGeometryError] = useState<string | null>(null);

  const measuredLengthMeters = useMemo(() => {
    if (vertices.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < vertices.length; i++) {
      total += distanceMeters(vertices[i - 1][1], vertices[i - 1][0], vertices[i][1], vertices[i][0]);
    }
    return Math.round(total);
  }, [vertices]);

  const plannedLengthMeters = Number(plannedAsset?.attributes?.plannedLengthMeters ?? 640);
  const deltaMeters = measuredLengthMeters - plannedLengthMeters;

  const pushVertex = (coord: [number, number]) => {
    if (collectionState !== 'recording') {
      pushToast({ title: 'Collection Paused/Stopped', description: 'Tap Start or Resume to add vertices.', tone: 'warning' });
      return;
    }
    setGeometryError(null);
    setRedoStack([]);
    setVertices((prev) => (geometryType === 'Point' ? [coord] : [...prev, coord]));
  };

  const handleAddGpsVertex = async () => {
    const res = await refreshGps(vertices[vertices.length - 1] || [58.1912, 23.6698]);
    if (res.ok && res.coordinate) {
      pushVertex([res.coordinate.lng, res.coordinate.lat]);
    }
  };

  const handleUndo = () => {
    if (vertices.length === 0) return;
    const last = vertices[vertices.length - 1];
    setVertices((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, last]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setVertices((prev) => [...prev, next]);
  };

  const validateGeometry = (): boolean => {
    if (geometryType === 'Point' && vertices.length < 1) {
      setGeometryError('Point capture requires at least 1 coordinate.');
      return false;
    }
    if (geometryType === 'LineString' && vertices.length < 2) {
      setGeometryError('Invalid line geometry: collect at least 2 vertices before submitting.');
      return false;
    }
    if (geometryType === 'Polygon' && vertices.length < 3) {
      setGeometryError('Invalid polygon geometry: collect at least 3 vertices.');
      return false;
    }
    setGeometryError(null);
    return true;
  };

  const handleSave = async (mode: 'offline' | 'submit') => {
    if (!validateGeometry()) return;

    const closedCoords =
      geometryType === 'Polygon' && vertices.length >= 3 ? [...vertices, vertices[0]] : vertices;

    await submitAsBuiltRecord(
      {
        id: `AB-${Date.now().toString().slice(-5)}`,
        workOrderId,
        projectId: 'PRJ-2026-024',
        routeType,
        geometryType,
        coordinates: closedCoords,
        plannedRouteId: 'DCT-SEE-0511',
        measuredLengthMeters,
        installationStatus,
        startAssetId,
        endAssetId,
        observedDeviations: deviations,
        notes,
        gpsAccuracyAverageMeters: currentGps?.accuracyMeters ?? 4.5,
        positioningDisclaimer:
          'Consumer-device GNSS positioning (~4–10m); not survey-grade RTK. Subject to GIS engineering QA.',
        photos,
        businessStatus: mode === 'offline' ? 'Draft' : 'Submitted',
        syncStatus: 'Pending Sync',
        createdAt: new Date().toISOString(),
      },
      mode
    );

    pushToast({
      title: mode === 'offline' ? 'As-Built Saved Offline' : 'As-Built Submitted for Engineering QA',
      description: `${measuredLengthMeters}m ${routeType} geometry queued.`,
      tone: 'success',
    });
    navigate('/sync');
  };

  const displayAsBuilt = useMemo(() => {
    if (geometryType === 'Polygon' && vertices.length >= 3) return [...vertices, vertices[0]];
    return vertices;
  }, [geometryType, vertices]);

  const footerActions = (
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={() => void handleSave('offline')}
        className="crystal-pill touch-target rounded-xl px-3 py-2.5 text-[13.5px] font-bold text-[#172033] active:scale-95 transition"
      >
        Save Offline
      </button>
      <button
        type="button"
        onClick={() => void handleSave('submit')}
        className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-3 py-2.5 text-[13.5px] font-bold text-white shadow-sm active:scale-95 transition"
      >
        <CheckCircle2 className="h-4 w-4" />
        Submit for QA
      </button>
    </div>
  );

  return (
    <MobileShell title="As-Built Collection" showBack hideBottomNav footer={footerActions}>
      <div className="space-y-3.5 pb-4">
        {/* Map-first Collection Canvas */}
        <section className="crystal-card overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-100">
            <div className="flex items-center gap-2 text-[11.5px] font-bold">
              <span className="inline-flex items-center gap-1 text-[#D97706]">
                <span className="h-0.5 w-3.5 bg-[#D97706] inline-block" /> Planned
              </span>
              <span className="inline-flex items-center gap-1 text-[#16A34A]">
                <span className="h-1 w-3.5 bg-[#16A34A] inline-block" /> As-Built
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#64748B]">
              {vertices.length} pts • {measuredLengthMeters}m
            </span>
          </div>

          <div className="relative h-56 w-full">
            <OmanGisMap
              assets={assets}
              currentGps={currentGps}
              plannedRouteCoords={plannedCoords}
              asBuiltRouteCoords={displayAsBuilt}
              pinCoordinate={vertices[vertices.length - 1] || null}
              onMapClick={pushVertex}
              center={[58.1896, 23.6696]}
              zoom={15.6}
              isOnline={isOnline}
            />
            <div className="pointer-events-none absolute top-2 left-2 rounded-lg bg-[#161C30]/85 px-2.5 py-1 text-[10.5px] font-semibold text-white">
              Tap map to add vertex or use GPS below
            </div>
          </div>

          {/* Collection Controls */}
          <div className="p-3 space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5">
              {(['Point', 'LineString', 'Polygon'] as GeometryKind[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGeometryType(g)}
                  className={`min-h-[38px] rounded-xl text-[12px] font-bold border ${
                    geometryType === g
                      ? 'border-[#74158C] bg-[#74158C] text-white'
                      : 'border-slate-200 bg-slate-50 text-[#172033]'
                  }`}
                >
                  {g === 'LineString' ? 'Line' : g}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleAddGpsVertex()}
                className="touch-target flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#009CA6] px-3 py-2 text-[13px] font-bold text-white"
              >
                <Navigation className="h-4 w-4" />
                Add GPS Vertex
              </button>
              <button
                type="button"
                onClick={() =>
                  setCollectionState((s) => (s === 'recording' ? 'paused' : 'recording'))
                }
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#172033]"
                aria-label={collectionState === 'recording' ? 'Pause' : 'Resume'}
              >
                {collectionState === 'recording' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setCollectionState('stopped')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#DC2626]"
                aria-label="Stop collection"
              >
                <Square className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={vertices.length === 0}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#172033] disabled:opacity-40"
                aria-label="Undo vertex"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#172033] disabled:opacity-40"
                aria-label="Redo vertex"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Planned vs As-Built Comparison */}
        <section className="crystal-card grid grid-cols-3 gap-2 rounded-2xl p-3 text-center">
          <div>
            <span className="block text-[10.5px] font-semibold uppercase text-[#64748B]">Planned</span>
            <span className="text-[15px] font-extrabold text-[#D97706]">{plannedLengthMeters} m</span>
          </div>
          <div>
            <span className="block text-[10.5px] font-semibold uppercase text-[#64748B]">Captured</span>
            <span className="text-[15px] font-extrabold text-[#16A34A]">{measuredLengthMeters} m</span>
          </div>
          <div>
            <span className="block text-[10.5px] font-semibold uppercase text-[#64748B]">Variance</span>
            <span className="text-[15px] font-extrabold text-[#172033]">
              {deltaMeters >= 0 ? `+${deltaMeters}` : deltaMeters} m
            </span>
          </div>
        </section>

        {/* Route Attributes */}
        <section className="crystal-card space-y-3 rounded-2xl p-3.5">
          <h3 className="text-[15px] font-bold text-[#172033]">As-Built Route Attributes</h3>

          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[12px] font-semibold text-[#172033]">
              Route / Asset Type
              <select
                value={routeType}
                onChange={(e) => setRouteType(e.target.value as AsBuiltSubmission['routeType'])}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[13px]"
              >
                <option value="DuctRoute">DuctRoute</option>
                <option value="FiberRoute">FiberRoute</option>
                <option value="BackboneRoute">BackboneRoute</option>
                <option value="Chamber">Chamber</option>
                <option value="NAP">NAP</option>
              </select>
            </label>

            <label className="block text-[12px] font-semibold text-[#172033]">
              Installation Status
              <select
                value={installationStatus}
                onChange={(e) => setInstallationStatus(e.target.value as AsBuiltSubmission['installationStatus'])}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[13px]"
              >
                <option value="Installed">Installed</option>
                <option value="Partially Installed">Partially Installed</option>
                <option value="Deviated">Deviated from Design</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[12px] font-semibold text-[#172033]">
              Start Asset
              <input
                type="text"
                value={startAssetId}
                onChange={(e) => setStartAssetId(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-mono"
              />
            </label>
            <label className="block text-[12px] font-semibold text-[#172033]">
              End Asset
              <input
                type="text"
                value={endAssetId}
                onChange={(e) => setEndAssetId(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-mono"
              />
            </label>
          </div>

          <label className="block text-[12px] font-semibold text-[#172033]">
            Observed Deviations
            <textarea
              rows={2}
              value={deviations}
              onChange={(e) => setDeviations(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[13px]"
            />
          </label>

          <label className="block text-[12px] font-semibold text-[#172033]">
            Engineering Field Notes
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Trench depth, warning tape, sub-duct color coding..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[13px]"
            />
          </label>
        </section>

        <PhotoCaptureWidget
          photos={photos}
          onAddPhoto={(p) => setPhotos((prev) => [...prev, p])}
          onRemovePhoto={(id) => setPhotos((prev) => prev.filter((x) => x.id !== id))}
          workOrderId={workOrderId}
          defaultCategory="As-built evidence"
          coordinate={currentGps}
        />

        {/* Consumer GPS Accuracy Disclaimer */}
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[11.5px] text-amber-900">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <span>
            <strong>Positioning Notice:</strong> Captured vertices use consumer-device GPS (±
            {currentGps?.accuracyMeters?.toFixed(1) ?? '4.5'}m) and are not claimed as survey-grade RTK measurements.
          </span>
        </div>

        {geometryError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[12.5px] font-semibold text-[#DC2626]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{geometryError}</span>
          </div>
        )}
      </div>
    </MobileShell>
  );
};
