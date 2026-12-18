import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  HardDriveDownload,
  HelpCircle,
  Lock,
  LogOut,
  RotateCcw,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { ConfirmationDialog } from '../components/CommonStates';
import { useFieldApp } from '../context/FieldAppContext';
import type { AppSettings } from '../types/gis';

export const MoreScreen: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    settings,
    updateSettings,
    pendingSyncCount,
    auditEvents,
    signOut,
    expireSessionForDemo,
    resetAllDemoData,
  } = useFieldApp();

  const [section, setSection] = useState<'menu' | 'profile' | 'settings' | 'help'>('menu');
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const handleSignOut = async () => {
    setConfirmSignOut(false);
    await signOut();
    navigate('/login');
  };

  return (
    <MobileShell title={section === 'menu' ? 'More' : section === 'profile' ? 'My Profile' : section === 'settings' ? 'Settings' : 'Help & Compliance'} showBack={section !== 'menu'} onBack={() => setSection('menu')}>
      {section === 'menu' && (
        <div className="space-y-3 pb-4">
          {/* User Identity Banner */}
          <div className="crystal-card flex items-center gap-3 rounded-2xl p-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#74158C] text-lg font-extrabold text-white">
              FE
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[16px] font-bold text-[#172033]">{session?.name || 'Field Engineer 01'}</h2>
              <p className="text-[12px] text-[#64748B] truncate">
                {session?.email || 'engineer01@awasr.om'} • {session?.region || 'Muscat – Seeb'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-[#16A34A]">
              MFA OK
            </span>
          </div>

          <div className="crystal-card overflow-hidden rounded-2xl divide-y divide-white/60">
            <MenuRow
              icon={<HardDriveDownload className="h-5 w-5 text-[#009CA6]" />}
              title="Offline Maps & Sync Centre"
              subtitle={`${pendingSyncCount} pending upload(s)`}
              onClick={() => navigate('/sync')}
            />
            <MenuRow
              icon={<User className="h-5 w-5 text-[#74158C]" />}
              title="My Profile & Security"
              subtitle="RBAC role, offline policy, audit log"
              onClick={() => setSection('profile')}
            />
            <MenuRow
              icon={<Settings className="h-5 w-5 text-[#AD008B]" />}
              title="Application Settings & Edge Simulators"
              subtitle="GPS threshold, offline/GPS/camera test modes"
              onClick={() => setSection('settings')}
            />
            <MenuRow
              icon={<HelpCircle className="h-5 w-5 text-[#D97706]" />}
              title="Help & Field Operations Guide"
              subtitle="User journeys, RFP compliance & support"
              onClick={() => setSection('help')}
            />
          </div>

          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 py-3 text-[14px] font-bold text-[#DC2626]"
          >
            <LogOut className="h-4.5 w-4.5" />
            Sign Out
          </button>
        </div>
      )}

      {section === 'profile' && (
        <div className="space-y-3 pb-4">
          <div className="crystal-card rounded-2xl p-4 space-y-2 text-[13px]">
            <h3 className="text-[15px] font-bold text-[#172033]">Enterprise Identity & Access</h3>
            <p><span className="text-[#64748B]">User ID:</span> <strong>{session?.userId || 'USR-FE-01'}</strong></p>
            <p><span className="text-[#64748B]">Role:</span> <strong>{session?.role || 'Field Engineer'}</strong></p>
            <p><span className="text-[#64748B]">Assigned Region:</span> <strong>{session?.region || 'Muscat – Seeb'}</strong></p>
            <p><span className="text-[#64748B]">Offline Continuation:</span> <strong className="text-[#16A34A]">Authorized (12h Token)</strong></p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-[12px] text-amber-900 space-y-2">
            <div className="flex items-center gap-1.5 font-bold">
              <Lock className="h-4 w-4 text-[#D97706]" />
              Offline Data Protection Notice
            </div>
            <p>
              This web/PWA demonstration persists offline records in browser IndexedDB, which is not hardware-encrypted. Production Android/iOS Capacitor builds enforce SQLCipher + Keystore/Keychain encryption.
            </p>
            <button
              type="button"
              onClick={async () => {
                await expireSessionForDemo();
                navigate('/login');
              }}
              className="rounded-xl bg-[#161C30] px-3 py-2 text-[12px] font-bold text-white"
            >
              Simulate Session Expired State
            </button>
          </div>

          <div className="crystal-card rounded-2xl p-3.5">
            <h3 className="mb-2 text-[14px] font-bold text-[#172033]">Recent Security Audit Events</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {auditEvents.slice(0, 8).map((e) => (
                <div key={e.id} className="rounded-xl bg-slate-50 p-2 text-[11.5px]">
                  <div className="font-bold text-[#172033]">{e.action} • {e.targetId}</div>
                  <div className="text-[#64748B]">{e.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'settings' && (
        <div className="space-y-3 pb-6">
          <div className="crystal-card rounded-2xl p-4 space-y-3">
            <h3 className="text-[15px] font-bold text-[#172033]">Field Operations Preferences</h3>

            <label className="block text-[12.5px] font-semibold text-[#172033]">
              GPS Accuracy Threshold (meters)
              <input
                type="number"
                min={3}
                max={50}
                value={settings.gpsAccuracyThresholdMeters}
                onChange={(e) => void updateSettings({ gpsAccuracyThresholdMeters: Number(e.target.value) || 10 })}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px]"
              />
            </label>

            <ToggleRow
              label="Auto-Sync on Reconnect"
              checked={settings.autoSyncOnReconnect}
              onChange={(v) => void updateSettings({ autoSyncOnReconnect: v })}
            />
            <ToggleRow
              label="Outdoor Sunlight High-Contrast"
              checked={settings.highContrastSunlightMode}
              onChange={(v) => void updateSettings({ highContrastSunlightMode: v })}
            />
          </div>

          <div className="crystal-card rounded-2xl p-4 space-y-3">
            <h3 className="text-[15px] font-bold text-[#172033]">Field Edge-State Simulators</h3>
            <ToggleRow
              label="Simulate No Network Connectivity"
              checked={settings.simulateOfflineMode}
              onChange={(v) => void updateSettings({ simulateOfflineMode: v })}
            />

            <label className="block text-[12.5px] font-semibold text-[#172033]">
              GPS Adapter Mode
              <select
                value={settings.simulateGpsMode}
                onChange={(e) => void updateSettings({ simulateGpsMode: e.target.value as AppSettings['simulateGpsMode'] })}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px]"
              >
                <option value="auto">Auto (Device GPS / Demo Fallback)</option>
                <option value="accurate">Simulate Accurate Fix (±3.6m)</option>
                <option value="poor">Simulate Poor GPS Accuracy (±28.4m)</option>
                <option value="unavailable">Simulate GPS Signal Unavailable</option>
                <option value="denied">Simulate Location Permission Denied</option>
              </select>
            </label>

            <label className="block text-[12.5px] font-semibold text-[#172033]">
              Camera Adapter Mode
              <select
                value={settings.simulateCameraMode}
                onChange={(e) => void updateSettings({ simulateCameraMode: e.target.value as AppSettings['simulateCameraMode'] })}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px]"
              >
                <option value="auto">Auto (Camera / Demo Photo)</option>
                <option value="denied">Simulate Camera Permission Denied</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => void resetAllDemoData()}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 py-2.5 text-[13px] font-bold text-[#172033]"
            >
              <RotateCcw className="h-4 w-4 text-[#74158C]" />
              Reset Demonstration Dataset
            </button>
          </div>
        </div>
      )}

      {section === 'help' && (
        <div className="space-y-3 pb-4">
          <div className="crystal-card rounded-2xl p-4 space-y-2 text-[12.5px] text-[#172033]">
            <div className="flex items-center gap-2 font-bold text-[15px] text-[#74158C]">
              <ShieldCheck className="h-5 w-5" />
              AWASR Field GIS Quick Guide
            </div>
            <p><strong>1. Verify Asset (WO-2026-0148):</strong> Open Tasks → WO-2026-0148 → Start Task → Verify NAP-SEE-0186 → Capture GPS & Photos → Submit for QA.</p>
            <p><strong>2. Offline Operations:</strong> Enable “Test Offline” in Sync Centre or Settings, capture assets or surveys, then reconnect and tap Sync Now.</p>
            <p><strong>3. Conflict Resolution:</strong> Open Sync Centre → Conflicts tab to compare local vs server versions on CHM-SEE-0094.</p>
            <p><strong>Demo Login:</strong> engineer01@awasr.om • MFA Code: 482910</p>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={confirmSignOut}
        title="Sign Out of AWASR Field GIS?"
        message="Unsynchronized drafts remain stored locally on this device, but you will need network connectivity to re-authenticate."
        confirmLabel="Sign Out"
        tone="danger"
        onConfirm={() => void handleSignOut()}
        onCancel={() => setConfirmSignOut(false)}
      />
    </MobileShell>
  );
};

const MenuRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full min-h-[60px] items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 active:bg-slate-100 transition"
  >
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F7FB]">{icon}</div>
    <div className="min-w-0 flex-1">
      <div className="text-[14px] font-bold text-[#172033]">{title}</div>
      <div className="text-[12px] text-[#64748B] truncate">{subtitle}</div>
    </div>
    <ChevronRight className="h-4.5 w-4.5 shrink-0 text-slate-400" />
  </button>
);

const ToggleRow: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({
  label,
  checked,
  onChange,
}) => (
  <label className="flex min-h-[44px] items-center justify-between gap-2 text-[13px] font-semibold text-[#172033]">
    <span>{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-5 w-5 accent-[#74158C]"
    />
  </label>
);
