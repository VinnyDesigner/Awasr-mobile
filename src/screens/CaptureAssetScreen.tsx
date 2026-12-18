import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { OmanGisMap } from '../components/OmanGisMap';
import { PhotoCaptureWidget } from '../components/PhotoCaptureWidget';
import { GpsAccuracyIndicator } from '../components/StatusBadges';
import { ASSET_TYPE_METADATA } from '../data/omanDataset';
import { distanceMeters } from '../services/deviceAdapters';
import { useFieldApp } from '../context/FieldAppContext';
import type { AssetType, GeoCoordinate, GeotaggedPhoto, NetworkAsset } from '../types/gis';

const CAPTURABLE_TYPES: AssetType[] = [
  'NAP',
  'FDH',
  'Splitter',
  'Chamber',
  'Manhole',
  'Handhole',
  'POP',
  'OLT',
  'TechnicalSite',
  'AggregationSite',
  'TransitNode',
  'CustomerBuilding',
];

const STEPS = ['Asset Type', 'Location', 'Attributes', 'Evidence', 'Review'];

export const CaptureAssetScreen: React.FC = () => {
  const navigate = useNavigate();
  const { assets, currentGps, gpsStatus, refreshGps, settings, createCapturedAsset, pushToast } = useFieldApp();

  const [step, setStep] = useState(0);
  const [assetType, setAssetType] = useState<AssetType>('NAP');
  const [capturedCoord, setCapturedCoord] = useState<GeoCoordinate | null>(currentGps);
  const [tempLocalId] = useState(() => `TMP-AST-${Date.now().toString().slice(-4)}`);

  // Dynamic attributes
  const [name, setName] = useState('');
  const [subtype, setSubtype] = useState('16-Port Outdoor Enclosure');
  const [condition, setCondition] = useState<NetworkAsset['condition']>('New');
  const [operationalStatus, setOperationalStatus] = useState<NetworkAsset['operationalStatus']>('Under Construction');
  const [parentAssetId, setParentAssetId] = useState('FDH-SEE-0049');
  const [capacity, setCapacity] = useState('16 Drop Ports');
  const [projectId, setProjectId] = useState('PRJ-2026-024');
  const [observations, setObservations] = useState('');
  const [photos, setPhotos] = useState<GeotaggedPhoto[]>([]);

  const duplicateWarning = useMemo(() => {
    if (!capturedCoord) return null;
    return assets.find((a) => {
      if (a.type !== assetType || a.geometryType !== 'Point') return false;
      const [lng, lat] = a.coordinates as [number, number];
      return distanceMeters(capturedCoord.lat, capturedCoord.lng, lat, lng) < 15;
    });
  }, [assetType, assets, capturedCoord]);

  const missingFields = useMemo(() => {
    const missing: string[] = [];
    if (!capturedCoord) missing.push('GPS location coordinate');
    if (!name.trim()) missing.push('Asset name');
    if (!projectId.trim()) missing.push('Associated project');
    if (photos.length === 0) missing.push('At least 1 geotagged photograph');
    return missing;
  }, [capturedCoord, name, photos.length, projectId]);

  const handleAcquireGps = async () => {
    const res = await refreshGps();
    if (res.ok && res.coordinate) {
      setCapturedCoord(res.coordinate);
    }
  };

  const handleManualPin = (lngLat: [number, number]) => {
    setCapturedCoord({
      lat: lngLat[1],
      lng: lngLat[0],
      accuracyMeters: 5,
      capturedAt: new Date().toISOString(),
      source: 'manual',
    });
    pushToast({
      title: 'Location Repositioned Manually',
      description: `${lngLat[1].toFixed(5)}°N, ${lngLat[0].toFixed(5)}°E`,
      tone: 'info',
    });
  };

  const handleSave = async (mode: 'draft' | 'offline' | 'submit') => {
    if (mode === 'submit' && missingFields.length > 0) {
      pushToast({
        title: 'Missing Required Fields',
        description: missingFields.join(', '),
        tone: 'error',
      });
      return;
    }

    const loc = capturedCoord || { lat: 23.6703, lng: 58.1899, source: 'simulated' as const };
    const newAsset: NetworkAsset = {
      id: tempLocalId,
      tempLocalId,
      name: name.trim() || `${assetType} Field Capture`,
      type: assetType,
      subtype,
      geometryType: 'Point',
      coordinates: [loc.lng, loc.lat],
      governorate: 'Muscat',
      wilayat: 'Seeb',
      operationalStatus,
      verificationStatus: 'Pending QA',
      condition,
      parentAssetId: parentAssetId || undefined,
      projectId,
      capacity,
      version: 1,
      attributes: {
        observations: observations || 'Captured in field',
        captureSource: loc.source,
        horizontalAccuracyM: loc.accuracyMeters ?? 'Manual',
      },
      isSyntheticDemo: true,
    };

    await createCapturedAsset(newAsset, photos, mode);
    pushToast({
      title: mode === 'submit' ? 'New Asset Queued for QA' : 'Asset Saved Locally',
      description: `Local ID ${tempLocalId} will reconcile to an Enterprise ID on sync.`,
      tone: 'success',
    });
    navigate('/sync');
  };

  const footerActions = (
    <div className={`grid gap-2.5 ${step > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
      {step > 0 && (
        <button
          type="button"
          onClick={() => setStep((s) => s - 1)}
          className="crystal-pill touch-target rounded-xl px-4 py-2.5 text-[14px] font-bold text-[#172033] active:scale-95 transition"
        >
          Back
        </button>
      )}
      {step < STEPS.length - 1 ? (
        <button
          type="button"
          onClick={() => setStep((s) => s + 1)}
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-4 py-2.5 text-[14px] font-bold text-white shadow-sm active:scale-95 transition"
        >
          Continue <ArrowRight className="h-4 w-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleSave('submit')}
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-4 py-2.5 text-[14px] font-bold text-white shadow-sm active:scale-95 transition"
        >
          <CheckCircle2 className="h-4.5 w-4.5" />
          Submit for Review
        </button>
      )}
    </div>
  );

  return (
    <MobileShell title="Capture New Asset" showBack hideBottomNav footer={footerActions}>
      <div className="space-y-4 pb-4">
        {/* Stepper */}
        <div className="crystal-card rounded-2xl p-3">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#64748B] mb-2">
            <span>
              Step {step + 1} of {STEPS.length}: <strong className="text-[#74158C]">{STEPS[step]}</strong>
            </span>
            <span className="font-mono text-[#009CA6]">{tempLocalId}</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(idx)}
                className={`h-2 rounded-full transition ${
                  idx <= step ? 'bg-[#74158C]' : 'bg-slate-200'
                }`}
                aria-label={`Step ${idx + 1}: ${label}`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Select Asset Type */}
        {step === 0 && (
          <section className="space-y-2.5">
            <h2 className="text-[16px] font-bold text-[#172033]">Select Telecommunications Asset Type</h2>
            <div className="grid grid-cols-2 gap-2">
              {CAPTURABLE_TYPES.map((t) => {
                const meta = ASSET_TYPE_METADATA[t];
                const selected = assetType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setAssetType(t);
                      setSubtype(`${meta.shortCode} Field Standard`);
                    }}
                    className={`flex min-h-[68px] flex-col justify-between rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                      selected
                        ? 'border-[#74158C] bg-[#74158C]/10 ring-2 ring-[#74158C]/25 backdrop-blur-md'
                        : 'crystal-card'
                    }`}
                  >
                    <span
                      className="inline-flex w-fit rounded-md px-2 py-0.5 text-[10.5px] font-bold text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      {meta.shortCode}
                    </span>
                    <span className="mt-1.5 text-[13px] font-bold text-[#172033] leading-tight">{t}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Step 2: Capture Location */}
        {step === 1 && (
          <section className="space-y-3">
            <div className="crystal-card overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100">
                <h2 className="text-[14.5px] font-bold text-[#172033]">Capture or Reposition Location</h2>
                <span className="text-[11px] font-semibold text-[#009CA6]">Tap map to adjust</span>
              </div>
              <div className="h-52 w-full">
                <OmanGisMap
                  assets={assets}
                  currentGps={currentGps}
                  pinCoordinate={capturedCoord ? [capturedCoord.lng, capturedCoord.lat] : null}
                  onMapClick={handleManualPin}
                  zoom={15.6}
                />
              </div>
              <div className="p-3 space-y-2.5">
                <GpsAccuracyIndicator
                  gps={capturedCoord}
                  status={gpsStatus}
                  thresholdMeters={settings.gpsAccuracyThresholdMeters}
                  onRefresh={handleAcquireGps}
                />

                <button
                  type="button"
                  onClick={handleAcquireGps}
                  className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[#009CA6] px-3 py-2.5 text-[13.5px] font-bold text-white"
                >
                  <Navigation className="h-4 w-4" />
                  Capture Current GPS Fix
                </button>

                {capturedCoord?.accuracyMeters &&
                  capturedCoord.accuracyMeters > settings.gpsAccuracyThresholdMeters && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[12px] text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                      <span>
                        Accuracy (±{capturedCoord.accuracyMeters.toFixed(1)}m) exceeds configured {settings.gpsAccuracyThresholdMeters}m threshold. Reacquire outdoors or reposition manually.
                      </span>
                    </div>
                  )}

                {duplicateWarning && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-[12px] text-[#991B1B]">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                    <span>
                      <strong>Duplicate Asset Warning:</strong> Existing {duplicateWarning.type}{' '}
                      <strong>{duplicateWarning.id}</strong> is within 15m. Consider verifying it instead of creating a duplicate.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Step 3: Dynamic Attributes */}
        {step === 2 && (
          <section className="crystal-card space-y-3 rounded-2xl p-4">
            <h2 className="text-[16px] font-bold text-[#172033]">{assetType} Attributes</h2>

            <label className="block text-[12.5px] font-semibold text-[#172033]">
              Asset Name *
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`e.g. Seeb Way 4120 ${assetType}-01`}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-[12px] font-semibold text-[#64748B]">
                Temporary Local ID
                <input
                  type="text"
                  readOnly
                  value={tempLocalId}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-100 px-3 font-mono text-[12.5px] font-bold text-[#74158C]"
                />
              </label>

              <label className="block text-[12px] font-semibold text-[#64748B]">
                Associated Project *
                <input
                  type="text"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-semibold text-[#172033]"
                />
              </label>
            </div>

            <label className="block text-[12.5px] font-semibold text-[#172033]">
              Subtype / Model
              <input
                type="text"
                value={subtype}
                onChange={(e) => setSubtype(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-[12px] font-semibold text-[#172033]">
                Condition
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as NetworkAsset['condition'])}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[13px]"
                >
                  <option value="New">New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Poor">Poor</option>
                </select>
              </label>

              <label className="block text-[12px] font-semibold text-[#172033]">
                Installation Status
                <select
                  value={operationalStatus}
                  onChange={(e) => setOperationalStatus(e.target.value as NetworkAsset['operationalStatus'])}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[13px]"
                >
                  <option value="Under Construction">Under Construction</option>
                  <option value="Active">Active</option>
                  <option value="Planned">Planned</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-[12px] font-semibold text-[#172033]">
                Parent Asset
                <input
                  type="text"
                  value={parentAssetId}
                  onChange={(e) => setParentAssetId(e.target.value)}
                  placeholder="FDH-SEE-0049"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px]"
                />
              </label>

              <label className="block text-[12px] font-semibold text-[#172033]">
                Capacity
                <input
                  type="text"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="e.g. 16 Ports / 4 Ducts"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px]"
                />
              </label>
            </div>

            <label className="block text-[12.5px] font-semibold text-[#172033]">
              Field Observations
              <textarea
                rows={2}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Mounting type, access clearance, splice notes..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-[13px]"
              />
            </label>
          </section>
        )}

        {/* Step 4: Evidence */}
        {step === 3 && (
          <PhotoCaptureWidget
            photos={photos}
            onAddPhoto={(p) => setPhotos((prev) => [...prev, p])}
            onRemovePhoto={(id) => setPhotos((prev) => prev.filter((x) => x.id !== id))}
            assetId={tempLocalId}
            coordinate={capturedCoord}
            minRequired={1}
          />
        )}

        {/* Step 5: Review & Save */}
        {step === 4 && (
          <section className="space-y-3">
            <div className="crystal-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#172033]">Review Proposed Asset</h2>
                <span className="font-mono text-[12px] font-bold text-[#74158C]">{tempLocalId}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F5F7FB] p-3 text-[12px]">
                <div>
                  <span className="text-[#64748B]">Type:</span> <strong>{assetType}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Project:</span> <strong>{projectId}</strong>
                </div>
                <div className="col-span-2">
                  <span className="text-[#64748B]">Name:</span> <strong>{name || '(Missing)'}</strong>
                </div>
                <div className="col-span-2 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#009CA6]" />
                  <span>
                    {capturedCoord
                      ? `${capturedCoord.lat.toFixed(5)}°N, ${capturedCoord.lng.toFixed(5)}°E (±${capturedCoord.accuracyMeters ?? '?'}m)`
                      : 'No coordinate'}
                  </span>
                </div>
              </div>

              {missingFields.length > 0 ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-[12px] text-[#991B1B]">
                  <p className="font-bold">Validation Checks ({missingFields.length} missing):</p>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {missingFields.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[12.5px] font-semibold text-[#16A34A]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>All required attributes & evidence validated. Ready for sync.</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleSave('draft')}
                className="touch-target rounded-xl border border-slate-300 bg-white py-2.5 text-[13px] font-bold text-[#172033]"
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={() => void handleSave('offline')}
                className="touch-target rounded-xl border border-[#009CA6] bg-[#009CA6]/10 py-2.5 text-[13px] font-bold text-[#007B83]"
              >
                Save Offline
              </button>
            </div>
          </section>
        )}
      </div>
    </MobileShell>
  );
};
