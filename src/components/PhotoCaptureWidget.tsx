import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, MapPin, Trash2, Upload, AlertTriangle } from 'lucide-react';
import { useFieldApp } from '../context/FieldAppContext';
import { generateDemoFieldPhoto } from '../services/deviceAdapters';
import type { GeoCoordinate, GeotaggedPhoto, PhotoCategory } from '../types/gis';

interface PhotoCaptureWidgetProps {
  photos: GeotaggedPhoto[];
  onAddPhoto: (photo: GeotaggedPhoto) => void;
  onRemovePhoto?: (id: string) => void;
  assetId?: string;
  workOrderId?: string;
  surveyId?: string;
  defaultCategory?: PhotoCategory;
  coordinate: GeoCoordinate | null;
  minRequired?: number;
}

const PHOTO_CATEGORIES: PhotoCategory[] = [
  'Asset overview',
  'Asset identification',
  'Infrastructure condition',
  'Route observation',
  'Site inspection',
  'As-built evidence',
];

export const PhotoCaptureWidget: React.FC<PhotoCaptureWidgetProps> = ({
  photos,
  onAddPhoto,
  onRemovePhoto,
  assetId,
  workOrderId,
  surveyId,
  defaultCategory = 'Asset overview',
  coordinate,
  minRequired = 0,
}) => {
  const { settings, isOnline } = useFieldApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<PhotoCategory>(defaultCategory);
  const [description, setDescription] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const buildPhotoRecord = (dataUrl: string): GeotaggedPhoto => {
    const locationStatus: GeotaggedPhoto['locationStatus'] = coordinate
      ? coordinate.source === 'manual'
        ? 'manual_location'
        : 'gps_attached'
      : 'unavailable';

    return {
      id: `PHO-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      dataUrl,
      category,
      description: description.trim() || `${category} photograph`,
      assetId,
      workOrderId,
      surveyId,
      capturedAt: new Date().toISOString(),
      location: coordinate,
      locationStatus,
      syncStatus: isOnline ? 'Pending Sync' : 'Pending Sync',
    };
  };

  const handleCaptureDemoOrCamera = async () => {
    setCameraError(null);
    if (settings.simulateCameraMode === 'denied') {
      setCameraError(
        'Camera permission denied by device policy. Enable camera access in Settings or select an existing photograph.'
      );
      return;
    }

    const demoUrl = generateDemoFieldPhoto({
      category,
      assetId,
      coordinate,
    });
    onAddPhoto(buildPhotoRecord(demoUrl));
    setDescription('');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAddPhoto(buildPhotoRecord(reader.result));
        setDescription('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="crystal-card space-y-3 rounded-2xl p-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-[14px] font-bold text-[#172033]">Geotagged Photographic Evidence</h4>
          <p className="text-[11.5px] text-[#64748B]">
            {minRequired > 0
              ? `${photos.length} of ${minRequired} required photo(s) attached`
              : `${photos.length} photo(s) attached`}
          </p>
        </div>
        {!coordinate && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-[#D97706] border border-amber-200">
            <AlertTriangle className="h-3 w-3" /> No GPS
          </span>
        )}
      </div>

      {cameraError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-[12px] text-[#991B1B]">
          <p className="font-bold">Camera Permission Denied</p>
          <p className="mt-0.5">{cameraError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2">
        <label className="text-[12px] font-semibold text-[#64748B]">
          Photo Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as PhotoCategory)}
            className="crystal-input mt-1 w-full min-h-[44px] rounded-xl px-3 text-[13.5px] font-medium text-[#172033]"
          >
            {PHOTO_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief photo description (optional)"
          className="crystal-input min-h-[44px] w-full rounded-xl px-3 text-[13.5px] text-[#172033] placeholder:text-slate-400"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleCaptureDemoOrCamera}
          className="touch-target flex items-center justify-center gap-2 rounded-xl bg-[#74158C] px-3 py-2.5 text-[13px] font-semibold text-white shadow-xs active:scale-95 transition"
        >
          <Camera className="h-4 w-4" />
          Capture Photo
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="touch-target flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] font-semibold text-[#172033] active:scale-95 transition"
        >
          <Upload className="h-4 w-4 text-[#009CA6]" />
          Gallery / File
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {photos.length > 0 && (
        <div className="space-y-2 pt-1">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2"
            >
              <img
                src={photo.dataUrl}
                alt={photo.description}
                className="h-14 w-16 shrink-0 rounded-lg object-cover border border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] font-bold text-[#172033] truncate">{photo.category}</span>
                </div>
                <p className="text-[11.5px] text-[#64748B] truncate">{photo.description}</p>
                <div className="mt-0.5 flex items-center gap-1 text-[10.5px] font-medium">
                  <MapPin className="h-3 w-3 text-[#009CA6]" />
                  {photo.locationStatus === 'gps_attached' && photo.location ? (
                    <span className="text-emerald-700">
                      {photo.location.lat.toFixed(4)}°N, {photo.location.lng.toFixed(4)}°E
                    </span>
                  ) : photo.locationStatus === 'manual_location' && photo.location ? (
                    <span className="text-amber-700">Manual coordinate</span>
                  ) : (
                    <span className="text-red-600">GPS unavailable (flagged)</span>
                  )}
                </div>
              </div>
              {onRemovePhoto && (
                <button
                  type="button"
                  onClick={() => onRemovePhoto(photo.id)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                  aria-label="Remove photo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {photos.length === 0 && (
        <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11.5px] text-[#64748B]">
          <ImagePlus className="h-4 w-4 shrink-0 text-[#009CA6]" />
          <span>Demo camera generates timestamped Oman asset imagery when hardware camera is absent.</span>
        </div>
      )}
    </div>
  );
};
