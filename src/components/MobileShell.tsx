import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Home,
  Layers,
  Map as MapIcon,
  Menu,
  Plus,
  RefreshCw,
  Route,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useFieldApp } from '../context/FieldAppContext';
import { AwasrLogo } from './AwasrLogo';
import { MobileStatusBar } from './MobileStatusBar';
import { OfflineBanner } from './StatusBadges';

interface MobileShellProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  hideHeader?: boolean;
  hideBottomNav?: boolean;
  fullBleed?: boolean;
  rightAction?: React.ReactNode;
  footer?: React.ReactNode;
  overlay?: React.ReactNode;
  children: React.ReactNode;
}

export const MobileShell: React.FC<MobileShellProps> = ({
  title,
  showBack = false,
  onBack,
  hideHeader = false,
  hideBottomNav = false,
  fullBleed = false,
  rightAction,
  footer,
  overlay,
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isOnline,
    pendingSyncCount,
    conflictCount,
    isSyncing,
    captureSheetOpen,
    setCaptureSheetOpen,
    toasts,
    dismissToast,
    settings,
    tasks,
  } = useFieldApp();

  const returnedCount = tasks.filter((t) => t.status === 'Returned for Correction').length;
  const alertCount = returnedCount + conflictCount;

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  return (
    <div className="min-h-screen w-full bg-[#161C30] sm:flex sm:items-center sm:justify-center sm:p-4">
      {/* Primary mobile viewport container: 390 x 844 on desktop, full screen on mobile */}
      <div
        className={`relative flex h-screen w-full flex-col overflow-hidden sm:h-[844px] sm:w-[390px] sm:rounded-[36px] sm:border-[6px] sm:border-[#262E4A] sm:shadow-[0_24px_75px_rgba(0,0,0,0.6)] ${
          settings.highContrastSunlightMode ? 'bg-white contrast-110' : 'crystal-viewport-bg'
        }`}
      >
        {/* Authentic Mobile OS Status Bar */}
        <MobileStatusBar tone="glass" />

        {/* Top Compact Crystal Glass Mobile Header */}
        {!hideHeader && (
          <header className="crystal-bar z-30 shrink-0 border-b px-3.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {showBack ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="touch-target -ml-1.5 flex items-center justify-center rounded-xl text-[#172033] hover:bg-white/60 active:scale-95 transition"
                    aria-label="Go back"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                ) : (
                  <AwasrLogo variant={title ? 'icon' : 'compact'} />
                )}
                {title && (
                  <h1 className="truncate text-[17px] font-bold tracking-tight text-[#172033]">{title}</h1>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Online / Offline status pill */}
                <button
                  type="button"
                  onClick={() => navigate('/sync')}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border backdrop-blur-md transition ${
                    isOnline
                      ? 'border-emerald-300/70 bg-emerald-500/12 text-[#16A34A]'
                      : 'border-amber-300/80 bg-amber-500/15 text-[#D97706]'
                  }`}
                  title="Network & Sync status"
                >
                  {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  <span>{isOnline ? 'Online' : 'Offline'}</span>
                </button>

                {/* Sync indicator */}
                <button
                  type="button"
                  onClick={() => navigate('/sync')}
                  className="crystal-pill relative flex h-9 w-9 items-center justify-center rounded-xl text-[#172033] hover:bg-white active:scale-95 transition"
                  aria-label="Synchronization Centre"
                >
                  <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin text-[#74158C]' : ''}`} />
                  {pendingSyncCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#AD008B] px-1 text-[10px] font-bold text-white shadow-xs">
                      {pendingSyncCount}
                    </span>
                  )}
                </button>

                {/* Notification indicator */}
                {rightAction || (
                  <button
                    type="button"
                    onClick={() => navigate('/tasks?filter=Returned')}
                    className="crystal-pill relative flex h-9 w-9 items-center justify-center rounded-xl text-[#172033] hover:bg-white active:scale-95 transition"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {alertCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#DC2626] ring-2 ring-white" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </header>
        )}

        {/* Offline Connectivity Banner */}
        {!isOnline && !hideHeader && (
          <OfflineBanner pendingCount={pendingSyncCount} onOpenSync={() => navigate('/sync')} />
        )}

        {/* Main Scrollable / Full-Bleed Screen Area */}
        <main className={`relative flex-1 overflow-y-auto overflow-x-hidden ${fullBleed ? 'flex flex-col' : 'px-4 py-3.5'}`}>
          {children}
        </main>

        {/* Pinned Bottom Action Footer (flush at bottom of mobile viewport) */}
        {footer && (
          <div className="crystal-bar z-30 shrink-0 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
            {footer}
          </div>
        )}

        {/* Persistent 5-Item Crystal Glass Bottom Navigation */}
        {!hideBottomNav && (
          <nav
            aria-label="Primary Mobile Navigation"
            className="crystal-bar z-30 shrink-0 border-t px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom,0px))]"
          >
            <div className="grid grid-cols-5 items-center gap-1">
              <NavButton
                icon={<Home className="h-5 w-5" />}
                label="Home"
                active={isActive('/home')}
                onClick={() => navigate('/home')}
              />
              <NavButton
                icon={<ClipboardList className="h-5 w-5" />}
                label="Tasks"
                badge={returnedCount > 0 ? returnedCount : undefined}
                active={isActive('/tasks')}
                onClick={() => navigate('/tasks')}
              />
              <NavButton
                icon={<MapIcon className="h-5 w-5" />}
                label="Map"
                active={isActive('/map')}
                onClick={() => navigate('/map')}
              />
              <button
                type="button"
                onClick={() => setCaptureSheetOpen(true)}
                className="flex flex-col items-center justify-center py-0.5 active:scale-95 transition"
                aria-label="Open Capture Actions"
              >
                <span
                  className="flex h-10 w-12 items-center justify-center rounded-2xl text-white shadow-[0_6px_18px_rgba(116,21,140,0.4)] ring-1 ring-white/40"
                  style={{ background: 'linear-gradient(135deg, #74158C 0%, #AD008B 100%)' }}
                >
                  <Plus className="h-5 w-5 stroke-[2.5]" />
                </span>
                <span className="mt-0.5 text-[10.5px] font-bold text-[#74158C]">Capture</span>
              </button>
              <NavButton
                icon={<Menu className="h-5 w-5" />}
                label="More"
                badge={pendingSyncCount > 0 ? pendingSyncCount : undefined}
                active={isActive('/more') || isActive('/sync')}
                onClick={() => navigate('/more')}
              />
            </div>
          </nav>
        )}

        {/* Screen-level Bottom Sheets / Overlays scoped to Mobile Frame */}
        {overlay}

        {/* Crystal Glass Capture Bottom Sheet */}
        <AnimatePresence>
          {captureSheetOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex flex-col justify-end bg-[#161C30]/45 backdrop-blur-sm"
              onClick={() => setCaptureSheetOpen(false)}
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className="crystal-card-strong rounded-t-[28px] px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
              >
                <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-300/80" />
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-[17px] font-bold text-[#172033]">Field Data Capture</h2>
                    <p className="text-[12px] text-[#64748B]">Select a field collection workflow</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCaptureSheetOpen(false)}
                    className="crystal-pill flex h-9 w-9 items-center justify-center rounded-full text-[#64748B]"
                    aria-label="Close capture sheet"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <CaptureActionRow
                    icon={<Layers className="h-5 w-5 text-[#74158C]" />}
                    bg="bg-[#74158C]/12"
                    title="Capture new asset"
                    subtitle="GPS-enabled POP, OLT, FDH, NAP, Chamber & more"
                    onClick={() => {
                      setCaptureSheetOpen(false);
                      navigate('/capture/asset');
                    }}
                  />
                  <CaptureActionRow
                    icon={<ClipboardCheck className="h-5 w-5 text-[#009CA6]" />}
                    bg="bg-[#009CA6]/12"
                    title="Verify existing asset"
                    subtitle="Inspect NAP-SEE-0186 or choose from nearby assets"
                    onClick={() => {
                      setCaptureSheetOpen(false);
                      navigate('/assets/NAP-SEE-0186');
                    }}
                  />
                  <CaptureActionRow
                    icon={<Compass className="h-5 w-5 text-[#AD008B]" />}
                    bg="bg-[#AD008B]/12"
                    title="Start field survey"
                    subtitle="Open configurable site & corridor inspection"
                    onClick={() => {
                      setCaptureSheetOpen(false);
                      navigate('/surveys/SURV-2026-041');
                    }}
                  />
                  <CaptureActionRow
                    icon={<Route className="h-5 w-5 text-[#D97706]" />}
                    bg="bg-[#D97706]/14"
                    title="Capture as-built data"
                    subtitle="Collect duct/fiber route geometry vs planned path"
                    onClick={() => {
                      setCaptureSheetOpen(false);
                      navigate('/capture/as-built');
                    }}
                  />
                  <CaptureActionRow
                    icon={<Camera className="h-5 w-5 text-[#16A34A]" />}
                    bg="bg-[#16A34A]/12"
                    title="Add photographic evidence"
                    subtitle="Camera-first geotagged attachment & metadata"
                    onClick={() => {
                      setCaptureSheetOpen(false);
                      navigate('/capture/evidence');
                    }}
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Crystal Glass Toast Notifications */}
        <div className="pointer-events-none absolute top-22 left-3 right-3 z-50 flex flex-col gap-2">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="crystal-dark pointer-events-auto flex items-start justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-white"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      t.tone === 'success'
                        ? 'text-emerald-300'
                        : t.tone === 'warning'
                          ? 'text-amber-300'
                          : t.tone === 'error'
                            ? 'text-red-300'
                            : 'text-[#5EEAD4]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold">{t.title}</p>
                    {t.description && <p className="text-[11.5px] text-slate-200 leading-snug">{t.description}</p>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="text-slate-300 hover:text-white"
                  aria-label="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

const NavButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  active: boolean;
  badge?: number;
  onClick: () => void;
}> = ({ icon, label, active, badge, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative flex min-h-[46px] flex-col items-center justify-center rounded-xl py-1 transition active:scale-95 ${
      active ? 'text-[#74158C]' : 'text-[#64748B] hover:text-[#172033]'
    }`}
  >
    <div className="relative">
      {icon}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[9.5px] font-bold text-white">
          {badge}
        </span>
      )}
    </div>
    <span className={`mt-0.5 text-[10.5px] ${active ? 'font-bold' : 'font-medium'}`}>{label}</span>
    {active && <span className="mt-0.5 h-1 w-4 rounded-full bg-[#74158C]" />}
  </button>
);

const CaptureActionRow: React.FC<{
  icon: React.ReactNode;
  bg: string;
  title: string;
  subtitle: string;
  onClick: () => void;
}> = ({ icon, bg, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="crystal-card flex w-full items-center gap-3.5 rounded-2xl p-3 text-left hover:border-[#74158C]/40 active:scale-[0.99] transition"
  >
    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bg}`}>{icon}</div>
    <div className="min-w-0 flex-1">
      <div className="text-[14.5px] font-bold text-[#172033]">{title}</div>
      <div className="text-[12px] text-[#64748B] truncate">{subtitle}</div>
    </div>
  </button>
);
