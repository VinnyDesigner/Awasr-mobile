import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { OmanGisMap } from '../components/OmanGisMap';
import { PhotoCaptureWidget } from '../components/PhotoCaptureWidget';
import { GpsAccuracyIndicator as GpsIndicator } from '../components/StatusBadges';
import { ErrorState } from '../components/CommonStates';
import { ASSET_TYPE_METADATA } from '../data/omanDataset';
import { useFieldApp } from '../context/FieldAppContext';
import type { GeoCoordinate, GeotaggedPhoto } from '../types/gis';

export const AssetVerificationScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    assets,
    tasks,
    currentGps,
    gpsStatus,
    gpsError,
    refreshGps,
    settings,
    submitVerification,
    pushToast,
    isOnline,
    session,
  } = useFieldApp();

  const asset = useMemo(() => assets.find((a) => a.id === id) || assets[0], [assets, id]);
  const linkedTask = useMemo(() => tasks.find((t) => t.assetId === asset?.id), [asset?.id, tasks]);

  const existingCoord: [number, number] | null = useMemo(() => {
    if (!asset) return null;
    if (asset.geometryType === 'Point') return asset.coordinates as [number, number];
    if (asset.geometryType === 'LineString') return (asset.coordinates as [number, number][])[0] ?? null;
    return null;
  }, [asset]);

  const [capturedLocation, setCapturedLocation] = useState<GeoCoordinate | null>(currentGps);
  const [assetLocated, setAssetLocated] = useState<boolean | null>(true);
  const [locationMatches, setLocationMatches] = useState<boolean | null>(true);
  const [observedCondition, setObservedCondition] = useState<'Good' | 'Fair' | 'Poor' | 'Damaged'>(
    asset?.condition === 'Poor' ? 'Poor' : asset?.condition === 'Fair' ? 'Fair' : 'Good'
  );
  const [attributeAccuracy, setAttributeAccuracy] = useState<'Accurate' | 'Minor Discrepancy' | 'Major Discrepancy'>('Accurate');
  const [observedDiscrepancy, setObservedDiscrepancy] = useState('');
  const [notes, setNotes] = useState('');
  const [portsFreeInput, setPortsFreeInput] = useState(
    String(asset?.attributes?.portsFree ?? '')
  );
  const [photos, setPhotos] = useState<GeotaggedPhoto[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!asset) {
    return (
      <MobileShell title="Asset Verification" showBack hideBottomNav>
        <ErrorState
          title="Asset Record Not Found"
          description="The requested GIS asset ID is unavailable in local offline storage."
          actionLabel="Return to Map"
          onAction={() => navigate('/map')}
        />
      </MobileShell>
    );
  }

  const meta = ASSET_TYPE_METADATA[asset.type];

  const handleCaptureCurrentLocation = async () => {
    const res = await refreshGps(existingCoord || undefined);
    if (res.ok && res.coordinate) {
      setCapturedLocation(res.coordinate);
      pushToast({
        title: 'GPS Location Captured',
        description: `${res.coordinate.lat.toFixed(5)}°N, ${res.coordinate.lng.toFixed(5)}°E (±${res.coordinate.accuracyMeters}m)`,
        tone: 'success',
      });
    }
  };

  const handleSave = async (mode: 'draft' | 'submit') => {
    setValidationError(null);
    if (mode === 'submit') {
      if (assetLocated === null || locationMatches === null) {
        setValidationError('Confirm whether the asset was located and if the GIS position matches.');
        return;
      }
      if (attributeAccuracy !== 'Accurate' && !observedDiscrepancy.trim()) {
        setValidationError('Describe the observed attribute or physical discrepancy before submitting.');
        return;
      }
      if (photos.length < 1) {
        setValidationError('Attach at least 1 geotagged photograph as verification evidence.');
        return;
      }
    }

    await submitVerification(
      {
        id: `VER-${asset.id}-${Date.now()}`,
        assetId: asset.id,
        workOrderId: linkedTask?.workOrderId,
        assetLocated,
        locationMatchesRecord: locationMatches,
        observedCondition,
        attributeAccuracy,
        observedDiscrepancy: observedDiscrepancy.trim(),
        notes: notes.trim(),
        updatedAttributes: portsFreeInput ? { portsFree: portsFreeInput } : {},
        capturedLocation,
        photos,
        verifiedAt: new Date().toISOString(),
        verifiedBy: session?.name || 'Field Engineer 01',
        businessStatus: mode === 'draft' ? 'Draft' : 'Submitted',
        syncStatus: isOnline && mode === 'submit' ? 'Synced' : 'Pending Sync',
        baseVersion: asset.version,
      },
      mode
    );

    pushToast({
      title: mode === 'draft' ? 'Verification Draft Saved' : 'Submitted for QA Review',
      description:
        mode === 'draft'
          ? 'Saved locally to offline storage.'
          : 'Field updates queued for Enterprise GIS QA approval (not auto-published).',
      tone: 'success',
    });

    navigate(linkedTask ? `/tasks/${linkedTask.workOrderId}` : '/sync');
  };

  const footerActions = (
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={() => void handleSave('draft')}
        className="crystal-pill touch-target rounded-xl px-3 py-2.5 text-[14px] font-bold text-[#172033] active:scale-95 transition"
      >
        Save Draft
      </button>
      <button
        type="button"
        onClick={() => void handleSave('submit')}
        className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-3 py-2.5 text-[14px] font-bold text-white shadow-sm active:scale-95 transition"
      >
        <CheckCircle2 className="h-4.5 w-4.5" />
        Submit for QA
      </button>
    </div>
  );

  return (
    <MobileShell title={asset.id} showBack hideBottomNav footer={footerActions}>
      <div className="space-y-4 pb-4">
        {/* Asset Header Summary */}
        <section className="crystal-card rounded-2xl p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="rounded-md px-2 py-0.5 text-[10.5px] font-bold text-white"
                  style={{ backgroundColor: meta.color }}
                >
                  {meta.shortCode}
                </span>
                <span className="font-mono text-[12px] font-bold text-[#74158C]">{asset.id}</span>
              </div>
              <h2 className="mt-1 text-[17px] font-extrabold text-[#172033]">{asset.name}</h2>
              <p className="text-[12px] text-[#64748B]">
                {asset.subtype} • {asset.wilayat}, {asset.governorate}
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#172033]">
              {asset.operationalStatus}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F5F7FB] p-2.5 text-[12px]">
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Parent Asset</span>
              <p className="font-bold text-[#172033]">{asset.parentAssetId || 'Top-level Node'}</p>
            </div>
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Project</span>
              <p className="font-bold text-[#172033]">{asset.projectId}</p>
            </div>
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Prev. Verification</span>
              <p className="font-semibold text-[#172033]">
                {asset.lastVerifiedAt ? asset.lastVerifiedAt.slice(0, 10) : 'Never verified'}
              </p>
            </div>
            <div>
              <span className="text-[10.5px] font-semibold uppercase text-[#64748B]">Existing Condition</span>
              <p className="font-semibold text-[#172033]">{asset.condition}</p>
            </div>
          </div>

          {/* Existing Enterprise Attributes */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {Object.entries(asset.attributes).map(([k, v]) => (
              <span key={k} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-[#172033]">
                <span className="text-[#64748B]">{k}:</span> <strong>{String(v)}</strong>
              </span>
            ))}
          </div>
        </section>

        {/* Location Comparison Map */}
        <section className="crystal-card overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100">
            <h3 className="text-[14px] font-bold text-[#172033]">Geospatial Location Verification</h3>
            <span className="text-[11px] font-semibold text-[#009CA6]">v{asset.version}</span>
          </div>
          <div className="h-36 w-full">
            <OmanGisMap
              assets={[asset]}
              selectedAssetId={asset.id}
              currentGps={capturedLocation || currentGps}
              center={existingCoord || [58.1904, 23.6701]}
              zoom={16}
              isOnline={isOnline}
            />
          </div>
          <div className="space-y-2 p-3">
            {existingCoord && (
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#64748B]">Enterprise Record Coords:</span>
                <span className="font-mono font-semibold text-[#172033]">
                  {existingCoord[1].toFixed(5)}°N, {existingCoord[0].toFixed(5)}°E
                </span>
              </div>
            )}

            {(gpsStatus === 'denied' || gpsStatus === 'unavailable') && gpsError ? (
              <ErrorState
                title={gpsStatus === 'denied' ? 'Location Permission Denied' : 'GPS Unavailable'}
                description={gpsError}
                actionLabel="Retry GPS"
                onAction={handleCaptureCurrentLocation}
              />
            ) : (
              <GpsIndicator
                gps={capturedLocation || currentGps}
                status={gpsStatus}
                thresholdMeters={settings.gpsAccuracyThresholdMeters}
                onRefresh={handleCaptureCurrentLocation}
              />
            )}

            <button
              type="button"
              onClick={handleCaptureCurrentLocation}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-[#009CA6]/40 bg-[#009CA6]/10 px-3 py-2 text-[13px] font-bold text-[#007B83]"
            >
              <Navigation className="h-4 w-4" />
              Capture Current Location
            </button>
          </div>
        </section>

        {/* Related Documents */}
        {linkedTask && linkedTask.documents.length > 0 && (
          <section className="crystal-card rounded-2xl p-3.5">
            <h3 className="mb-2 text-[13.5px] font-bold text-[#172033]">Related Engineering Documents</h3>
            <div className="space-y-1.5">
              {linkedTask.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[12px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-[#74158C]" />
                    <span className="truncate font-medium text-[#172033]">{doc.title}</span>
                  </div>
                  <span className="ml-2 shrink-0 text-[11px] font-semibold text-[#64748B]">{doc.sizeLabel}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Verification Checklist Form */}
        <section className="crystal-card space-y-3 rounded-2xl p-3.5">
          <h3 className="text-[15px] font-bold text-[#172033]">Field Verification Checklist</h3>

          <div>
            <p className="mb-1.5 text-[12.5px] font-semibold text-[#172033]">1. Physical asset located on site? *</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { val: true, label: 'Yes – Located' },
                { val: false, label: 'No – Missing' },
              ].map((opt) => (
                <button
                  key={String(opt.val)}
                  type="button"
                  onClick={() => setAssetLocated(opt.val)}
                  className={`touch-target rounded-xl border px-3 py-2 text-[13px] font-bold transition ${
                    assetLocated === opt.val
                      ? 'border-[#74158C] bg-[#74158C] text-white'
                      : 'border-slate-200 bg-slate-50 text-[#172033]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[12.5px] font-semibold text-[#172033]">2. Location matches Enterprise GIS record? *</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { val: true, label: 'Yes – Matches' },
                { val: false, label: 'No – Offset (>10m)' },
              ].map((opt) => (
                <button
                  key={String(opt.val)}
                  type="button"
                  onClick={() => setLocationMatches(opt.val)}
                  className={`touch-target rounded-xl border px-3 py-2 text-[13px] font-bold transition ${
                    locationMatches === opt.val
                      ? 'border-[#009CA6] bg-[#009CA6] text-white'
                      : 'border-slate-200 bg-slate-50 text-[#172033]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-[12.5px] font-semibold text-[#172033]">
            3. Observed Asset Condition *
            <select
              value={observedCondition}
              onChange={(e) => setObservedCondition(e.target.value as typeof observedCondition)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px] font-medium"
            >
              <option value="Good">Good – Intact & Compliant</option>
              <option value="Fair">Fair – Minor Wear / Cleaning Needed</option>
              <option value="Poor">Poor – Remediation Required</option>
              <option value="Damaged">Damaged – Urgent Field Ticket</option>
            </select>
          </label>

          <label className="block text-[12.5px] font-semibold text-[#172033]">
            4. Attribute Accuracy *
            <select
              value={attributeAccuracy}
              onChange={(e) => setAttributeAccuracy(e.target.value as typeof attributeAccuracy)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px] font-medium"
            >
              <option value="Accurate">Accurate – Matches Enterprise Record</option>
              <option value="Minor Discrepancy">Minor Discrepancy (Label / Port Count)</option>
              <option value="Major Discrepancy">Major Discrepancy (Type / Geometry)</option>
            </select>
          </label>

          {asset.type === 'NAP' && (
            <label className="block text-[12.5px] font-semibold text-[#172033]">
              Updated Free Drop Ports (Permitted Field Edit)
              <input
                type="number"
                value={portsFreeInput}
                onChange={(e) => setPortsFreeInput(e.target.value)}
                placeholder="e.g. 5"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px]"
              />
            </label>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[12.5px] font-semibold text-[#172033]">
                Observed Discrepancy {attributeAccuracy !== 'Accurate' ? '*' : '(if any)'}
              </label>
              <button
                type="button"
                onClick={() => {
                  setAttributeAccuracy('Minor Discrepancy');
                  setObservedDiscrepancy((prev) => prev || 'Enclosure ID sticker mismatch / port utilization differs from GIS.');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#DC2626]"
              >
                <ShieldAlert className="h-3.5 w-3.5" /> Report Discrepancy
              </button>
            </div>
            <textarea
              rows={2}
              value={observedDiscrepancy}
              onChange={(e) => setObservedDiscrepancy(e.target.value)}
              placeholder="Detail label mismatch, damaged seal, or coordinate offset..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-[13px] text-[#172033]"
            />
          </div>

          <label className="block text-[12.5px] font-semibold text-[#172033]">
            Verification Notes
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="General field observations..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-[13px] text-[#172033]"
            />
          </label>
        </section>

        {/* Geotagged Photo Widget */}
        <PhotoCaptureWidget
          photos={photos}
          onAddPhoto={(p) => setPhotos((prev) => [...prev, p])}
          onRemovePhoto={(pid) => setPhotos((prev) => prev.filter((p) => p.id !== pid))}
          assetId={asset.id}
          workOrderId={linkedTask?.workOrderId}
          coordinate={capturedLocation || currentGps}
          minRequired={1}
        />

        {/* Governance Guardrail Notice */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#74158C]/20 bg-[#74158C]/5 p-3 text-[12px] text-[#172033]">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#74158C]" />
          <p>
            <strong>QA Governance:</strong> Field verifications enter <em>Under QA Review</em> upon sync and never overwrite authoritative GIS records without authorized review.
          </p>
        </div>

        {validationError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-[12.5px] font-semibold text-[#DC2626]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}
      </div>
    </MobileShell>
  );
};
