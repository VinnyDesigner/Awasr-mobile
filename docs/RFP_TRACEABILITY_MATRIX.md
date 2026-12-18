# AWASR Field GIS – Functional Traceability Matrix

| Spec Section | Requirement | Implementation File(s) | Verification Status |
| :--- | :--- | :--- | :--- |
| **1–3** | AWASR Branding, Crystal Glass UI, Mobile Status Bar, 390×844 mobile UX, ≥44px targets | `src/index.css`, `src/components/AwasrLogo.tsx`, `src/components/MobileStatusBar.tsx`, `src/components/MobileShell.tsx` | Implemented |
| **4** | React + TS + Vite + Tailwind + Lucide + Framer Motion + Capacitor + PWA + IndexedDB + ArcGIS Maps SDK for JS | `package.json`, `capacitor.config.ts`, `public/sw.js`, `src/services/offlineDb.ts`, `src/components/OmanGisMap.tsx` | Implemented |
| **5** | 5-item Bottom Nav (`Home`, `Tasks`, `Map`, `Capture`, `More`), Capture Sheet, Compact Header | `src/components/MobileShell.tsx` | Implemented |
| **6** | All 19 Telecom Asset Types + `WO-2026-0148` / `NAP-SEE-0186` Oman synthetic dataset | `src/data/omanDataset.ts`, `src/types/gis.ts` | Tested via Vitest |
| **7** | M01 Enterprise SSO Login, MFA, Offline Policy, Expired/Invalid States | `src/screens/LoginScreen.tsx`, `src/context/FieldAppContext.tsx` | Implemented |
| **8** | M02 Field Operations Home & Quick Actions | `src/screens/HomeScreen.tsx` | Implemented |
| **9** | M03 Assigned Tasks, Filters, Nested Detail & `Assigned -> In Progress` | `src/screens/TasksScreen.tsx` | Implemented |
| **10** | M04 Full-Screen ArcGIS Mobile GIS Map, Clustering, Layers, Basemaps, Draggable Asset Sheet | `src/screens/MapScreen.tsx`, `src/components/OmanGisMap.tsx`, `src/components/AssetBottomSheet.tsx` | Implemented |
| **11** | M05 Asset Verification & QA Governance (No direct authoritative overwrite) | `src/screens/AssetVerificationScreen.tsx` | Implemented |
| **12** | M06 5-Step GPS Asset Capture, Duplicate Warning, `TMP-*` ID Reconciliation | `src/screens/CaptureAssetScreen.tsx`, `src/services/syncEngine.ts` | Tested via Vitest |
| **13** | M07 Configurable Field Survey with Conditional Logic & Returned State | `src/screens/SurveyScreen.tsx` | Implemented |
| **14** | M08 As-Built Geometry Collection (Point/Line/Polygon, Undo/Redo, Planned vs Actual) | `src/screens/AsBuiltScreen.tsx` | Implemented |
| **15** | M09 Geotagged Evidence Capture (Explicit GPS unavailable handling) | `src/screens/EvidenceCaptureScreen.tsx`, `src/components/PhotoCaptureWidget.tsx` | Implemented |
| **16** | M10 Offline Maps & Sync Centre, Queue, Version Conflicts | `src/screens/SyncCentreScreen.tsx`, `src/services/syncEngine.ts` | Tested via Vitest |
| **18–19** | Shared Web–Mobile API Contracts & Separated Sync vs QA Approval Statuses | `src/contracts/api.ts`, `src/types/gis.ts` | Implemented |
| **20** | Security Controls, Audit Events, Non-encrypted Browser IndexedDB Disclosure | `src/screens/MoreScreen.tsx`, `src/services/offlineDb.ts` | Implemented |
| **22** | Mandatory Error & Edge States (Offline, GPS/Cam Denied, Storage Full, Conflicts, Partial Sync) | `src/components/CommonStates.tsx`, `src/screens/MoreScreen.tsx`, `src/screens/SyncCentreScreen.tsx` | Implemented |
