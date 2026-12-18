import React, { useEffect, useState } from 'react';
import { Navigation, Wifi, WifiOff } from 'lucide-react';
import { useFieldApp } from '../context/FieldAppContext';

interface MobileStatusBarProps {
  tone?: 'glass' | 'light';
}

export const MobileStatusBar: React.FC<MobileStatusBarProps> = ({ tone = 'glass' }) => {
  const { isOnline, gpsStatus } = useFieldApp();
  const [timeStr, setTimeStr] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const isLight = tone === 'light';
  const textCls = isLight ? 'text-white' : 'text-[#161C30]';
  const barActiveCls = isLight ? 'bg-white' : 'bg-[#161C30]';
  const barInactiveCls = isLight ? 'bg-white/30' : 'bg-[#161C30]/25';

  return (
    <div
      aria-label="Mobile System Status Bar"
      className={`relative z-40 flex h-[30px] shrink-0 items-center justify-between px-4 pt-[env(safe-area-inset-top,0px)] text-[11.5px] font-bold tracking-tight select-none ${
        isLight
          ? 'bg-transparent text-white'
          : 'crystal-bar border-b border-white/60 text-[#161C30]'
      }`}
    >
      {/* Left: Time & Live GPS Glyph */}
      <div className={`flex items-center gap-1.5 ${textCls}`}>
        <span className="tabular-nums font-extrabold">{timeStr}</span>
        {(gpsStatus === 'ready' || gpsStatus === 'poor') && (
          <Navigation
            className={`h-3 w-3 ${
              gpsStatus === 'ready'
                ? isLight
                  ? 'text-[#5EEAD4]'
                  : 'text-[#009CA6]'
                : 'text-[#D97706]'
            } fill-current`}
          />
        )}
      </div>

      {/* Center: Subtle Hardware Dynamic Island Pill on Desktop Preview */}
      <div
        className={`hidden sm:flex h-[17px] w-[86px] items-center justify-end rounded-full px-2 ${
          isLight ? 'bg-black/45 border border-white/15' : 'bg-[#161C30]'
        }`}
      >
        <span className="h-2 w-2 rounded-full bg-[#009CA6]/80 ring-1 ring-white/25" />
      </div>

      {/* Right: Cellular Signal, AWASR 5G / Offline, Wi-Fi, Battery */}
      <div className={`flex items-center gap-1.5 ${textCls}`}>
        {/* 4 Cellular Signal Bars */}
        <div className="flex items-end gap-[1.5px] h-2.5" aria-label={isOnline ? 'Signal strong' : 'No signal'}>
          <span className={`w-[2.5px] h-[4px] rounded-[1px] ${isOnline ? barActiveCls : barInactiveCls}`} />
          <span className={`w-[2.5px] h-[6px] rounded-[1px] ${isOnline ? barActiveCls : barInactiveCls}`} />
          <span className={`w-[2.5px] h-[8px] rounded-[1px] ${isOnline ? barActiveCls : barInactiveCls}`} />
          <span className={`w-[2.5px] h-[10px] rounded-[1px] ${isOnline ? barActiveCls : barInactiveCls}`} />
        </div>

        <span className="text-[10px] font-bold tracking-tight">
          {isOnline ? '5G' : 'OFF'}
        </span>

        {isOnline ? (
          <Wifi className="h-3.5 w-3.5" />
        ) : (
          <WifiOff className="h-3.5 w-3.5 text-[#D97706]" />
        )}

        {/* Battery Indicator */}
        <div className="flex items-center gap-1 pl-0.5">
          <span className="text-[10px] font-bold tabular-nums">88%</span>
          <div
            className={`relative flex h-[11px] w-[20px] items-center rounded-[3px] border p-[1.5px] ${
              isLight ? 'border-white/75' : 'border-[#161C30]/65'
            }`}
          >
            <div className="h-full w-[82%] rounded-[1.5px] bg-[#16A34A]" />
            <span
              className={`absolute -right-[3px] h-[5px] w-[2px] rounded-r-xs ${
                isLight ? 'bg-white/75' : 'bg-[#161C30]/65'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
