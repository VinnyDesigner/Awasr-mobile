# AWASR Field GIS – Screen & Navigation Inventory

Primary mobile viewport: **390 × 844 px** (responsive across Android/iOS devices, with safe-area padding and minimum 44 × 44 px touch targets).

## Global Navigation Architecture

- **Persistent 5-Item Bottom Navigation Bar:** `Home` (`/home`), `Tasks` (`/tasks`), `Map` (`/map`), `Capture` (opens modal Capture Bottom Sheet), `More` (`/more`)
- **Compact Top Header:** AWASR logo / Back navigation, Screen title, Online/Offline status pill, Sync queue badge (`/sync`), Notification indicator (`/tasks?filter=Returned`)
- **Full-Screen Workflow Behavior:** Bottom navigation is hidden during active detail, verification, survey, as-built, and camera evidence workflows.

## Primary & Nested Screens

| ID | Screen Name | Route | Purpose & Key States |
| :--- | :--- | :--- | :--- |
| **M01** | Enterprise SSO Login | `/login` | AWASR branding, Oman fiber pattern, `@awasr.om` SSO + MFA (`482910`), loading, invalid auth, expired session, offline continuation policy, support modal |
| **M02** | Field Operations Home | `/home` | Greeting, date, Seeb region, KPI metrics, Returned QA alert, Continue Active Task, Quick Actions, nearby Oman GIS map, recent activity |
| **M03** | Assigned Tasks & Work Orders | `/tasks` | Search, status chips (`Assigned` .. `Completed`), priority/type/region filters, task cards |
| **M03b** | Task Detail View | `/tasks/:workOrderId` | Description, project/asset metadata, supervisor return comments, map preview, docs, history, `Assigned -> In Progress` transition |
| **M04** | Mobile GIS Map Viewer | `/map` | Full-screen ArcGIS MapView, GPS pulse & accuracy pill, ArcGIS FeatureReductionCluster, layer/legend drawers, basemap selector (`Offline Oman`, `ArcGIS Street`, `ArcGIS Imagery`, `Sunlight Mode`), legend, draggable `AssetBottomSheet` |
| **M05** | Asset Details & Verification | `/assets/:id` | Enterprise attributes, map comparison, live GPS capture, verification checklist, discrepancy reporting, geotagged photos, `Save Draft` / `Submit for QA` |
| **M06** | GPS-Enabled Asset Capture | `/capture/asset` | 5-step guided capture (Type → Location & duplicate proximity check → Attributes → Evidence → Review), `TMP-*` local ID generation |
| **M07** | Field Survey & Site Inspection | `/surveys/:id` | Progress bar, auto-save, conditional/required fields (radio, dropdown, text, number, date, checkbox, GPS, photo, notes), returned-for-correction demo |
| **M08** | As-Built Network Collection | `/capture/as-built` | Point/Line/Polygon geometry capture, GPS vertex & map tap, undo/redo, pause/stop, Planned vs As-Built length comparison, consumer GPS disclaimer |
| **M09** | Geotagged Photo & Evidence | `/capture/evidence` | Camera-first viewfinder, photo retake/file upload, asset/WO/survey association, explicit GPS-unavailable flag |
| **M10** | Offline Maps & Sync Centre | `/sync` | Sync queue, temp ID reconciliation, partial failure test, side-by-side version conflict resolution (`CHM-SEE-0094`), offline area download/storage quota |
| **M11** | More, Profile, Settings & Help | `/more` | Profile & RBAC info, IndexedDB security disclaimer, audit events, edge-state simulators, help guide, sign-out confirmation |
