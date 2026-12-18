import React from 'react';
import { motion } from 'framer-motion';
import { Camera, CheckCircle2, ClipboardList, ExternalLink, MapPin, X } from 'lucide-react';
import type { FieldTask, GeoCoordinate, NetworkAsset } from '../types/gis';
import { ASSET_TYPE_METADATA } from '../data/omanDataset';
import { distanceMeters, formatDistance } from '../services/deviceAdapters';

interface AssetBottomSheetProps {
  asset: NetworkAsset;
  associatedTask?: FieldTask;
  currentGps: GeoCoordinate | null;
  onClose: () => void;
  onViewDetails: () => void;
  onVerifyAsset: () => void;
  onCaptureEvidence: () => void;
  onOpenTask?: () => void;
}

export const AssetBottomSheet: React.FC<AssetBottomSheetProps> = ({
  asset,
  associatedTask,
  currentGps,
  onClose,
  onViewDetails,
  onVerifyAsset,
  onCaptureEvidence,
  onOpenTask,
}) => {
  const meta = ASSET_TYPE_METADATA[asset.type];
  const pointCoord: [number, number] | null =
    asset.geometryType === 'Point'
      ? (asset.coordinates as [number, number])
      : asset.geometryType === 'LineString'
        ? ((asset.coordinates as [number, number][])[0] ?? null)
        : null;

  const distLabel =
    currentGps && pointCoord
      ? formatDistance(distanceMeters(currentGps.lat, currentGps.lng, pointCoord[1], pointCoord[0]))
      : 'Distance N/A';

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 320 }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 140 }}
      dragElastic={0.18}
      onDragEnd={(_, info) => {
        if (info.offset.y > 90) onClose();
      }}
      className="crystal-card-strong absolute bottom-0 left-0 right-0 z-30 rounded-t-[28px] px-4 pt-2.5 pb-4"
    >
      <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-slate-300/80" />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="rounded-md px-2 py-0.5 text-[10.5px] font-bold text-white shadow-xs"
              style={{ backgroundColor: meta.color }}
            >
              {meta.shortCode}
            </span>
            <span className="font-mono text-[12px] font-bold text-[#74158C]">{asset.id}</span>
          </div>
          <h3 className="mt-1 text-[16px] font-bold text-[#172033] truncate">{asset.name}</h3>
          <p className="text-[12px] text-[#64748B]">
            {meta.label} • {asset.wilayat}, {asset.governorate}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="crystal-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#64748B]"
          aria-label="Close asset sheet"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-white/60 border border-white/80 p-2.5 text-[11.5px]">
        <div>
          <span className="block text-[10px] font-semibold uppercase text-[#64748B]">Operational</span>
          <span className="font-bold text-[#172033]">{asset.operationalStatus}</span>
        </div>
        <div>
          <span className="block text-[10px] font-semibold uppercase text-[#64748B]">Verification</span>
          <span
            className={`font-bold ${
              asset.verificationStatus === 'Verified'
                ? 'text-[#16A34A]'
                : asset.verificationStatus === 'Discrepancy Reported'
                  ? 'text-[#DC2626]'
                  : 'text-[#D97706]'
            }`}
          >
            {asset.verificationStatus}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-semibold uppercase text-[#64748B]">Distance</span>
          <span className="font-bold text-[#009CA6]">{distLabel}</span>
        </div>
      </div>

      {pointCoord && (
        <div className="mt-2 flex items-center gap-1.5 text-[11.5px] font-mono text-[#64748B]">
          <MapPin className="h-3.5 w-3.5 text-[#74158C]" />
          <span>
            {pointCoord[1].toFixed(6)}°N, {pointCoord[0].toFixed(6)}°E
          </span>
        </div>
      )}

      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onVerifyAsset}
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-3 py-2.5 text-[13px] font-semibold text-white shadow-sm active:scale-95 transition"
        >
          <CheckCircle2 className="h-4 w-4" />
          Verify Asset
        </button>
        <button
          type="button"
          onClick={onCaptureEvidence}
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#009CA6] px-3 py-2.5 text-[13px] font-semibold text-white shadow-sm active:scale-95 transition"
        >
          <Camera className="h-4 w-4" />
          Evidence
        </button>
        <button
          type="button"
          onClick={onViewDetails}
          className="crystal-pill touch-target flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#172033]"
        >
          <ExternalLink className="h-4 w-4 text-[#64748B]" />
          View Details
        </button>
        {associatedTask && onOpenTask ? (
          <button
            type="button"
            onClick={onOpenTask}
            className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-[#AD008B]/30 bg-[#AD008B]/10 px-3 py-2 text-[13px] font-semibold text-[#AD008B]"
          >
            <ClipboardList className="h-4 w-4" />
            {associatedTask.workOrderId}
          </button>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-300/70 px-3 py-2 text-[11.5px] text-[#64748B]">
            No open task
          </div>
        )}
      </div>
    </motion.div>
  );
};
