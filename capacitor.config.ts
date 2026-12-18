import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'om.awasr.fieldgis',
  appName: 'AWASR Field GIS',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  plugins: {
    Geolocation: {
      enableHighAccuracy: true,
    },
    Camera: {
      saveToGallery: false,
    },
  },
};

export default config;
