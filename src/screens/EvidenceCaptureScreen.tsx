import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Camera, CheckCircle2, MapPin, RotateCcw, Upload } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { generateDemoFieldPhoto } from '../services/deviceAdapters';
import { useFieldApp } from '../context/FieldAppContext';
import type { GeoCoordinate, GeotaggedPhoto, PhotoCategory } from '../types/gis';

const CATEGORIES: PhotoCategory[] = [
  'Asset overview',
  'Asset identification',
  'Infrastructure condition',
  'Route observation',
  'Site inspection',
  'As-built evidence',
];

export const EvidenceCaptureScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { assets, tasks, surveys, currentGps, gpsStatus, refreshGps, settings, saveStandalonePhoto, pushToast, isOnline } =
    useFieldApp();

  const [assetId, setAssetId] = useState(searchParams.get('assetId') || 'NAP-SEE-0186');
  const [workOrderId, setWorkOrderId] = useState('WO-2026-0148');
  const [surveyId, setSurveyId] = useState('');
  const [category, setCategory] = useState<PhotoCategory>('Asset overview');
  const [description, setDescription] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [capturedAt, setCapturedAt] = useState<string | null>(null);
  const [photoCoord, setPhotoCoord] = useState<GeoCoordinate | null>(currentGps);
  const [cameraDeniedError, setCameraDeniedError] = useState<string | null>(null);

  const handleCapture = async () => {
    setCameraDeniedError(null);
    if (settings.simulateCameraMode === 'denied') {
      setCameraDeniedError('Camera permission denied. Enable camera permissions in More -> Settings or upload a photo file.');
      return;
    }

    const res = await refreshGps();
    const coord = res.ok && res.coordinate ? res.coordinate : null;
    setPhotoCoord(coord);
    const dataUrl = generateDemoFieldPhoto({ category, assetId, coordinate: coord });
    setPreviewUrl(dataUrl);
    setCapturedAt(new Date().toISOString());
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
        setCapturedAt(new Date().toISOString());
        setPhotoCoord(currentGps);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEvidence = async () => {
    if (!previewUrl) {
      pushToast({ title: 'Capture a Photo First', description: 'Use the camera shutter or select an image.', tone: 'warning' });
      return;
    }

    const locationStatus: GeotaggedPhoto['locationStatus'] = photoCoord
      ? photoCoord.source === 'manual'
        ? 'manual_location'
        : 'gps_attached'
      : 'unavailable';

    await saveStandalonePhoto({
      id: `PHO-${Date.now().toString().slice(-6)}`,
      dataUrl: previewUrl,
      category,
      description: description.trim() || `${category} for ${assetId}`,
      assetId: assetId || undefined,
      workOrderId: workOrderId || undefined,
      surveyId: surveyId || undefined,
      capturedAt: capturedAt || new Date().toISOString(),
      location: photoCoord,
      locationStatus,
      syncStatus: 'Pending Sync',
    });

    pushToast({
      title: 'Evidence Saved',
      description: isOnline ? 'Photo metadata queued for Enterprise upload.' : 'Stored offline in IndexedDB for later sync.',
      tone: 'success',
    });
    navigate('/sync');
  };

  const footerActions = (
    <button
      type="button"
      onClick={() => void handleSaveEvidence()}
      className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[#74158C] py-2.5 text-[15px] font-bold text-white shadow-sm active:scale-95 transition"
    >
      <CheckCircle2 className="h-5 w-5" />
      {isOnline ? 'Save & Queue Upload' : 'Save Offline Evidence'}
    </button>
  );

  return (
    <MobileShell title="Photo Evidence" showBack hideBottomNav footer={footerActions}>
      <div className="space-y-3.5 pb-4">
        {/* Camera Preview / Captured Photo Review */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-[#161C30] text-white shadow-md">
          <div className="relative flex h-60 w-full items-center justify-center bg-slate-900">
            {previewUrl ? (
              <img src={previewUrl} alt="Captured field evidence" className="h-full w-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#5EEAD4]">
                  <Camera className="h-7 w-7" />
                </div>
                <p className="mt-2.5 text-[14px] font-bold">AWASR Field Evidence Viewfinder</p>
                <p className="mt-1 text-[11.5px] text-slate-300">
                  Demo camera captures timestamped Oman infrastructure photos; native Capacitor Camera attaches device lens photos.
                </p>
              </div>
            )}

            {/* Overlay GPS Telemetry */}
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-xl bg-black/70 px-3 py-1.5 text-[11px] backdrop-blur-xs">
              <span className="flex items-center gap-1 font-mono">
                <MapPin className="h-3.5 w-3.5 text-[#5EEAD4]" />
                {photoCoord
                  ? `${photoCoord.lat.toFixed(5)}°N, ${photoCoord.lng.toFixed(5)}°E (±${photoCoord.accuracyMeters ?? '?'}m)`
                  : 'GPS Unavailable — explicitly flagged'}
              </span>
              <span className="font-bold text-[#5EEAD4]">{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 p-3">
            {previewUrl ? (
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="touch-target flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2.5 text-[13.5px] font-bold text-white"
              >
                <RotateCcw className="h-4 w-4" />
                Retake Photo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleCapture()}
                className="touch-target flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#AD008B] py-2.5 text-[14px] font-bold text-white shadow-sm"
              >
                <Camera className="h-4.5 w-4.5" />
                Capture Geotagged Photo
              </button>
            )}

            <label className="touch-target flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/25 px-3 py-2.5 text-[13px] font-semibold text-white">
              <Upload className="h-4 w-4" />
              <span>File</span>
              <input type="file" accept="image/*" capture="environment" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </section>

        {cameraDeniedError && (
          <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-[12px] text-[#991B1B]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <span>{cameraDeniedError}</span>
          </div>
        )}

        {gpsStatus === 'unavailable' || gpsStatus === 'denied' ? (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
            <span>
              <strong>GPS Metadata Unavailable:</strong> AWASR Field GIS will never fabricate coordinates. Photo will be tagged as GPS Unavailable.
            </span>
          </div>
        ) : null}

        {/* Metadata Association Form */}
        <section className="crystal-card space-y-3 rounded-2xl p-3.5">
          <h3 className="text-[15px] font-bold text-[#172033]">Evidence Association & Metadata</h3>

          <label className="block text-[12px] font-semibold text-[#172033]">
            Photo Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PhotoCategory)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[12px] font-semibold text-[#172033]">
              Associated Asset
              <select
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-[12.5px]"
              >
                <option value="">None</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-[12px] font-semibold text-[#172033]">
              Work Order
              <select
                value={workOrderId}
                onChange={(e) => setWorkOrderId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-[12.5px]"
              >
                <option value="">None</option>
                {tasks.map((t) => (
                  <option key={t.workOrderId} value={t.workOrderId}>
                    {t.workOrderId}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-[12px] font-semibold text-[#172033]">
            Associated Survey (Optional)
            <select
              value={surveyId}
              onChange={(e) => setSurveyId(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px]"
            >
              <option value="">None</option>
              {surveys.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} – {s.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[12px] font-semibold text-[#172033]">
            Description
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe asset state, port labeling, or route obstruction..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[13px]"
            />
          </label>
        </section>
      </div>
    </MobileShell>
  );
};
