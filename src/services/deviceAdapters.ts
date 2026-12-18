import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import type { AppSettings, GeoCoordinate, PhotoCategory } from '../types/gis';

export interface GpsReadResult {
  ok: boolean;
  coordinate?: GeoCoordinate;
  errorCode?: 'PERMISSION_DENIED' | 'UNAVAILABLE' | 'TIMEOUT';
  errorMessage?: string;
  isDemoSimulated: boolean;
}

/**
 * Haversine distance in meters between two [lng, lat] or lat/lng pairs.
 */
export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

/**
 * Capacitor-ready Geolocation adapter.
 * Uses native Capacitor Geolocation when running on iOS/Android,
 * Browser Geolocation API when permitted, or clearly-labeled Oman field demonstration fixes.
 */
export async function acquireFieldLocation(
  settings: AppSettings,
  anchor?: [number, number]
): Promise<GpsReadResult> {
  if (settings.simulateGpsMode === 'denied') {
    return {
      ok: false,
      errorCode: 'PERMISSION_DENIED',
      errorMessage: 'Location permission denied. Enable device GPS permissions or select manual map placement.',
      isDemoSimulated: true,
    };
  }
  if (settings.simulateGpsMode === 'unavailable') {
    return {
      ok: false,
      errorCode: 'UNAVAILABLE',
      errorMessage: 'GNSS signal unavailable (urban canyon / basement shelter). Move outdoors or supply manual location.',
      isDemoSimulated: true,
    };
  }
  if (settings.simulateGpsMode === 'poor') {
    const baseLng = anchor?.[0] ?? 58.1904;
    const baseLat = anchor?.[1] ?? 23.6701;
    return {
      ok: true,
      isDemoSimulated: true,
      coordinate: {
        lat: Number((baseLat + (Math.random() - 0.5) * 0.0003).toFixed(6)),
        lng: Number((baseLng + (Math.random() - 0.5) * 0.0003).toFixed(6)),
        accuracyMeters: 28.4,
        altitudeMeters: 16,
        capturedAt: new Date().toISOString(),
        source: 'simulated',
      },
    };
  }
  if (settings.simulateGpsMode === 'accurate') {
    const baseLng = anchor?.[0] ?? 58.1904;
    const baseLat = anchor?.[1] ?? 23.6701;
    return {
      ok: true,
      isDemoSimulated: true,
      coordinate: {
        lat: Number((baseLat + (Math.random() - 0.5) * 0.00004).toFixed(6)),
        lng: Number((baseLng + (Math.random() - 0.5) * 0.00004).toFixed(6)),
        accuracyMeters: 3.6,
        altitudeMeters: 14,
        capturedAt: new Date().toISOString(),
        source: 'simulated',
      },
    };
  }

  // 'auto': try Capacitor native first, then Browser Geolocation, else labeled demonstration fix
  try {
    if (Capacitor.isNativePlatform()) {
      const perm = await Geolocation.checkPermissions();
      if (perm.location === 'denied') {
        const req = await Geolocation.requestPermissions();
        if (req.location === 'denied') {
          return {
            ok: false,
            errorCode: 'PERMISSION_DENIED',
            errorMessage: 'Native location permission denied by user.',
            isDemoSimulated: false,
          };
        }
      }
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 7000 });
      return {
        ok: true,
        isDemoSimulated: false,
        coordinate: {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round((pos.coords.accuracy || 5) * 10) / 10,
          altitudeMeters: pos.coords.altitude ? Math.round(pos.coords.altitude) : undefined,
          capturedAt: new Date().toISOString(),
          source: 'gps',
        },
      };
    }

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 4500,
          maximumAge: 10000,
        });
      });
      return {
        ok: true,
        isDemoSimulated: false,
        coordinate: {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round((pos.coords.accuracy || 8) * 10) / 10,
          altitudeMeters: pos.coords.altitude ? Math.round(pos.coords.altitude) : undefined,
          capturedAt: new Date().toISOString(),
          source: 'gps',
        },
      };
    }
  } catch (err) {
    const geoErr = err as GeolocationPositionError | undefined;
    if (geoErr?.code === 1) {
      return {
        ok: false,
        errorCode: 'PERMISSION_DENIED',
        errorMessage: 'Browser location permission denied. Grant permission or use Demo Oman GPS.',
        isDemoSimulated: false,
      };
    }
  }

  // Fallback labeled demo coordinate in Seeb, Muscat Governorate
  const baseLng = anchor?.[0] ?? 58.1903;
  const baseLat = anchor?.[1] ?? 23.6702;
  return {
    ok: true,
    isDemoSimulated: true,
    coordinate: {
      lat: Number((baseLat + (Math.random() - 0.5) * 0.00005).toFixed(6)),
      lng: Number((baseLng + (Math.random() - 0.5) * 0.00005).toFixed(6)),
      accuracyMeters: 4.2,
      altitudeMeters: 14,
      capturedAt: new Date().toISOString(),
      source: 'simulated',
    },
  };
}

/**
 * Generates a realistic synthetic telecom field photograph on HTML5 Canvas
 * when camera hardware is unavailable or in demonstration mode.
 */
export function generateDemoFieldPhoto(params: {
  category: PhotoCategory;
  assetId?: string;
  coordinate: GeoCoordinate | null;
}): string {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm Oman daylight sky & concrete wall backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, '#bae6fd');
  sky.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 720, 260);

  // Masonry boundary wall
  ctx.fillStyle = '#e7e0d4';
  ctx.fillRect(0, 230, 720, 310);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 230);
  ctx.lineTo(720, 230);
  ctx.stroke();

  // Telecom cabinet / NAP enclosure illustration
  ctx.fillStyle = '#334155';
  ctx.fillRect(250, 140, 220, 270);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(262, 152, 196, 246);

  // AWASR brand stripe on enclosure
  ctx.fillStyle = '#74158C';
  ctx.fillRect(262, 152, 196, 32);
  ctx.fillStyle = '#009CA6';
  ctx.fillRect(262, 184, 196, 8);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 15px Inter, sans-serif';
  ctx.fillText('AWASR FTTH ASSET', 284, 173);

  // Fiber ports / splices visual
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = col < 5 ? '#16A34A' : '#94A3B8';
      ctx.fillRect(280 + col * 20, 225 + row * 34, 14, 22);
    }
  }

  // Asset ID placard
  ctx.fillStyle = '#161C30';
  ctx.fillRect(282, 318, 156, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(params.assetId || 'NAP-SEE-0186', 298, 345);

  // Watermark metadata bar (explicitly marked DEMO CAPTURE)
  ctx.fillStyle = 'rgba(22, 28, 48, 0.86)';
  ctx.fillRect(0, 468, 720, 72);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText(`DEMO FIELD PHOTO • ${params.category.toUpperCase()}`, 20, 494);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '13px monospace';
  const gpsLabel = params.coordinate
    ? `GPS: ${params.coordinate.lat.toFixed(5)}°N, ${params.coordinate.lng.toFixed(5)}°E (±${params.coordinate.accuracyMeters ?? '?'}m)`
    : 'GPS: UNAVAILABLE (Explicitly flagged)';
  ctx.fillText(`${gpsLabel} • ${new Date().toISOString().slice(0, 19)}Z`, 20, 520);

  return canvas.toDataURL('image/jpeg', 0.85);
}
