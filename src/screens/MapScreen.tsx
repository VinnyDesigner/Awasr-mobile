import React, { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  Crosshair,
  HardDriveDownload,
  Layers,
  Map as MapIcon,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { OmanGisMap, type ArcGisMapController, type BasemapMode } from '../components/OmanGisMap';
import { AssetBottomSheet } from '../components/AssetBottomSheet';
import { ASSET_TYPE_METADATA } from '../data/omanDataset';
import { useFieldApp } from '../context/FieldAppContext';
import type { NetworkAsset } from '../types/gis';

type AssetCategory = 'Active' | 'Passive' | 'Civil' | 'Route' | 'Area';

export const MapScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialAssetId = searchParams.get('asset');

  const { assets, tasks, offlineAreas, currentGps, gpsStatus, refreshGps, isOnline, settings } = useFieldApp();
  const mapRef = useRef<ArcGisMapController | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [basemap, setBasemap] = useState<BasemapMode>(isOnline ? 'online-street' : 'offline-vector');
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [visibleCategories, setVisibleCategories] = useState<Set<AssetCategory>>(
    () => new Set(['Active', 'Passive', 'Civil', 'Route', 'Area'])
  );
  const [selectedAsset, setSelectedAsset] = useState<NetworkAsset | null>(
    () => assets.find((a) => a.id === initialAssetId) || null
  );

  const assignedAssetIds = useMemo(() => new Set(tasks.map((t) => t.assetId)), [tasks]);
  const downloadedCount = offlineAreas.filter((a) => a.downloaded).length;

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return assets
      .filter((a) => a.id.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) || a.type.toLowerCase().includes(q))
      .slice(0, 6);
  }, [assets, searchQuery]);

  const associatedTask = useMemo(
    () => (selectedAsset ? tasks.find((t) => t.assetId === selectedAsset.id) : undefined),
    [selectedAsset, tasks]
  );

  const handleSelectFromSearch = (asset: NetworkAsset) => {
    setSelectedAsset(asset);
    setSearchQuery('');
    const coord =
      asset.geometryType === 'Point'
        ? (asset.coordinates as [number, number])
        : asset.geometryType === 'LineString'
          ? (asset.coordinates as [number, number][])[0]
          : null;
    if (coord && mapRef.current) {
      mapRef.current.flyTo(coord, 16);
    }
  };

  const handleRecenter = async () => {
    const res = await refreshGps();
    if (res.ok && res.coordinate && mapRef.current) {
      mapRef.current.flyTo([res.coordinate.lng, res.coordinate.lat], 16);
    }
  };

  const toggleCategory = (cat: AssetCategory) => {
    setVisibleCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const initialCenter = useMemo<[number, number]>(() => {
    if (selectedAsset && selectedAsset.geometryType === 'Point') {
      return selectedAsset.coordinates as [number, number];
    }
    return [58.1895, 23.6708];
  }, [selectedAsset]);

  return (
    <MobileShell title="Field GIS Map" fullBleed>
      <div className="relative flex-1 w-full h-full overflow-hidden">
        <OmanGisMap
          assets={assets}
          assignedAssetIds={assignedAssetIds}
          selectedAssetId={selectedAsset?.id}
          onSelectAsset={setSelectedAsset}
          currentGps={currentGps}
          center={initialCenter}
          zoom={16.2}
          basemap={basemap}
          visibleCategories={visibleCategories}
          isOnline={isOnline}
          mapRefOut={mapRef}
        />

        {/* Top Floating Crystal Glass Search + Offline / GPS Pills */}
        <div className="pointer-events-none absolute top-2.5 left-3 right-3 z-20 space-y-2">
          <div className="pointer-events-auto relative">
            <div className="crystal-card-strong flex items-center gap-2 rounded-2xl px-3 py-1.5">
              <Search className="h-4 w-4 shrink-0 text-[#64748B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ArcGIS assets, NAP, FDH, POP..."
                className="min-h-[34px] w-full bg-transparent text-[13.5px] text-[#172033] outline-none placeholder:text-slate-400"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {searchMatches.length > 0 && (
              <div className="crystal-card-strong mt-1.5 overflow-hidden rounded-2xl">
                {searchMatches.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => handleSelectFromSearch(a)}
                    className="flex w-full items-center justify-between border-b border-white/60 px-3.5 py-2.5 text-left last:border-b-0 hover:bg-white/60"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold text-[#74158C]">{a.id}</div>
                      <div className="text-[12px] text-[#172033] truncate">{a.name}</div>
                    </div>
                    <span className="ml-2 rounded-md bg-white/80 px-2 py-0.5 text-[10.5px] font-semibold text-[#64748B]">
                      {a.type}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="crystal-pill pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold text-[#172033]">
              <span
                className={`h-2 w-2 rounded-full ${
                  gpsStatus === 'ready' ? 'bg-[#16A34A]' : gpsStatus === 'poor' ? 'bg-[#D97706]' : 'bg-[#DC2626]'
                }`}
              />
              <span>
                GPS {currentGps?.accuracyMeters ? `±${currentGps.accuracyMeters.toFixed(1)}m` : gpsStatus}
              </span>
              {currentGps && currentGps.accuracyMeters && currentGps.accuracyMeters > settings.gpsAccuracyThresholdMeters && (
                <span className="text-[#D97706]">(Low)</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/sync')}
              className="crystal-pill pointer-events-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-[#009CA6]"
            >
              <HardDriveDownload className="h-3.5 w-3.5" />
              {downloadedCount} Offline Area
            </button>
          </div>
        </div>

        {/* One-Handed Right-Side Floating Crystal GIS Controls */}
        <div className="absolute right-3 bottom-24 z-20 flex flex-col gap-2">
          <FloatingMapBtn
            label="Layers"
            active={showLayerPanel}
            onClick={() => {
              setShowLayerPanel((v) => !v);
              setShowLegend(false);
            }}
            icon={<Layers className="h-5 w-5" />}
          />
          <FloatingMapBtn
            label="ArcGIS Basemap & Legend"
            active={showLegend}
            onClick={() => {
              setShowLegend((v) => !v);
              setShowLayerPanel(false);
            }}
            icon={<MapIcon className="h-5 w-5" />}
          />
          <div className="crystal-card-strong flex flex-col overflow-hidden rounded-2xl">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              className="flex h-11 w-11 items-center justify-center border-b border-white/60 text-[#172033] active:bg-white/60"
              aria-label="Zoom in"
            >
              <Plus className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              className="flex h-11 w-11 items-center justify-center text-[#172033] active:bg-white/60"
              aria-label="Zoom out"
            >
              <Minus className="h-5 w-5" />
            </button>
          </div>
          <FloatingMapBtn
            label="Recenter GPS"
            onClick={handleRecenter}
            icon={<Crosshair className="h-5 w-5 text-[#009CA6]" />}
          />
        </div>

        {/* Crystal Glass Layer Selector Drawer */}
        {showLayerPanel && (
          <div className="crystal-card-strong absolute bottom-24 left-3 right-16 z-25 rounded-2xl p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-[13.5px] font-bold text-[#172033]">ArcGIS Asset Layers</h4>
              <button type="button" onClick={() => setShowLayerPanel(false)} className="text-[#64748B]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {(['Active', 'Passive', 'Civil', 'Route', 'Area'] as AssetCategory[]).map((cat) => (
                <label
                  key={cat}
                  className="flex min-h-[38px] items-center justify-between rounded-xl bg-white/65 border border-white/80 px-3 text-[12.5px] font-semibold text-[#172033]"
                >
                  <span>
                    {cat === 'Active' && 'Active Nodes (POP, OLT, AGG, TRN)'}
                    {cat === 'Passive' && 'Passive FTTH (FDH, NAP, Splitter)'}
                    {cat === 'Civil' && 'Civil Infra (Chamber, Manhole, HH)'}
                    {cat === 'Route' && 'Fiber, Duct, Backbone & DWDM'}
                    {cat === 'Area' && 'Coverage & Service Polygons'}
                  </span>
                  <input
                    type="checkbox"
                    checked={visibleCategories.has(cat)}
                    onChange={() => toggleCategory(cat)}
                    className="h-4 w-4 accent-[#74158C]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Crystal Glass ArcGIS Basemap & Legend Drawer */}
        {showLegend && (
          <div className="crystal-card-strong absolute bottom-24 left-3 right-16 z-25 rounded-2xl p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-[13.5px] font-bold text-[#172033]">ArcGIS Basemap & Legend</h4>
              <button type="button" onClick={() => setShowLegend(false)} className="text-[#64748B]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              {[
                { id: 'offline-vector', label: 'Offline Oman' },
                { id: 'online-street', label: isOnline ? 'ArcGIS Street' : 'Street (Off)' },
                { id: 'online-satellite', label: isOnline ? 'ArcGIS Imagery' : 'Imagery (Off)' },
                { id: 'high-contrast', label: 'Sunlight Mode' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  disabled={(b.id === 'online-street' || b.id === 'online-satellite') && !isOnline}
                  onClick={() => setBasemap(b.id as BasemapMode)}
                  className={`rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                    basemap === b.id
                      ? 'border-[#74158C] bg-[#74158C] text-white'
                      : 'border-white/80 bg-white/65 text-[#172033] disabled:opacity-45'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {(['POP', 'OLT', 'FDH', 'NAP', 'FiberRoute', 'DuctRoute'] as const).map((t) => (
                <div key={t} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: ASSET_TYPE_METADATA[t].color }}
                  />
                  <span className="text-[#172033] truncate">{ASSET_TYPE_METADATA[t].shortCode} • {t}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Selected Asset Draggable Bottom Sheet */}
        <AnimatePresence>
          {selectedAsset && (
            <AssetBottomSheet
              asset={selectedAsset}
              associatedTask={associatedTask}
              currentGps={currentGps}
              onClose={() => setSelectedAsset(null)}
              onViewDetails={() => navigate(`/assets/${selectedAsset.id}`)}
              onVerifyAsset={() => navigate(`/assets/${selectedAsset.id}?mode=verify`)}
              onCaptureEvidence={() => navigate(`/capture/evidence?assetId=${selectedAsset.id}`)}
              onOpenTask={associatedTask ? () => navigate(`/tasks/${associatedTask.workOrderId}`) : undefined}
            />
          )}
        </AnimatePresence>
      </div>
    </MobileShell>
  );
};

const FloatingMapBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}> = ({ icon, label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className={`flex h-11 w-11 items-center justify-center rounded-2xl transition active:scale-95 ${
      active
        ? 'border border-[#74158C] bg-[#74158C] text-white shadow-lg'
        : 'crystal-card-strong text-[#172033]'
    }`}
  >
    {icon}
  </button>
);
