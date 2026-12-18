import React, { useEffect, useMemo, useRef } from 'react';
import ArcGISMap from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import Basemap from '@arcgis/core/Basemap';
import TileLayer from '@arcgis/core/layers/TileLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import Polyline from '@arcgis/core/geometry/Polyline';
import Polygon from '@arcgis/core/geometry/Polygon';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';
import TextSymbol from '@arcgis/core/symbols/TextSymbol';
import UniqueValueRenderer from '@arcgis/core/renderers/UniqueValueRenderer';
import FeatureReductionCluster from '@arcgis/core/layers/support/FeatureReductionCluster';
import LabelClass from '@arcgis/core/layers/support/LabelClass';
import type { GeoCoordinate, NetworkAsset } from '../types/gis';
import { ASSET_TYPE_METADATA } from '../data/omanDataset';

export type BasemapMode = 'offline-vector' | 'online-street' | 'online-satellite' | 'high-contrast';

export interface ArcGisMapController {
  flyTo: (center: [number, number], zoom?: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface OmanGisMapProps {
  assets: NetworkAsset[];
  assignedAssetIds?: Set<string>;
  selectedAssetId?: string | null;
  onSelectAsset?: (asset: NetworkAsset) => void;
  currentGps: GeoCoordinate | null;
  center?: [number, number];
  zoom?: number;
  basemap?: BasemapMode;
  visibleCategories?: Set<'Active' | 'Passive' | 'Civil' | 'Route' | 'Area'>;
  isOnline?: boolean;
  plannedRouteCoords?: [number, number][];
  asBuiltRouteCoords?: [number, number][];
  pinCoordinate?: [number, number] | null;
  onMapClick?: (lngLat: [number, number]) => void;
  mapRefOut?: React.MutableRefObject<ArcGisMapController | null>;
  className?: string;
}

/**
 * Convert standard web-map zoom (0-20) to ArcGIS map scale so offline
 * basemaps without TileLayer LODs frame Seeb/Muscat at the exact street scale.
 */
function zoomToScale(zoom: number): number {
  return Math.round(591657527.591555 / Math.pow(2, zoom));
}

function buildArcGisBasemap(mode: BasemapMode, isOnline: boolean): Basemap {
  if (isOnline && mode === 'online-street') {
    return new Basemap({
      baseLayers: [
        new TileLayer({
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer',
        }),
      ],
      title: 'ArcGIS World Street Map',
    });
  }
  if (isOnline && mode === 'online-satellite') {
    return new Basemap({
      baseLayers: [
        new TileLayer({
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
        }),
      ],
      title: 'ArcGIS World Imagery',
    });
  }
  return new Basemap({ baseLayers: [], title: 'AWASR Offline Oman Basemap' });
}

function createOfflineOmanGraphics(highContrast: boolean): Graphic[] {
  const graphics: Graphic[] = [];

  // Sea of Oman coastline along Seeb Corniche (~23.6736+)
  graphics.push(
    new Graphic({
      geometry: new Polygon({
        rings: [
          [
            [56.2, 23.6736],
            [58.8, 23.6736],
            [58.8, 24.6],
            [56.2, 24.6],
            [56.2, 23.6736],
          ],
        ],
        spatialReference: { wkid: 4326 },
      }),
      symbol: new SimpleFillSymbol({
        color: highContrast ? [219, 234, 254, 0.95] : [199, 232, 247, 0.92],
        outline: { color: [96, 165, 250, 0.9], width: 1.5 },
      }),
    })
  );

  // Al Hail / Seeb urban block parcels for spatial orientation offline
  const blocks: [number, number, number, number][] = [
    [58.1835, 23.6685, 58.1865, 23.6708],
    [58.1872, 23.6685, 58.1902, 23.6708],
    [58.1908, 23.6685, 58.1938, 23.6708],
    [58.1835, 23.6712, 58.1868, 23.6731],
    [58.1874, 23.6712, 58.1904, 23.6731],
    [58.191, 23.6712, 58.1942, 23.6731],
  ];
  for (const [minLng, minLat, maxLng, maxLat] of blocks) {
    graphics.push(
      new Graphic({
        geometry: new Polygon({
          rings: [
            [
              [minLng, minLat],
              [maxLng, minLat],
              [maxLng, maxLat],
              [minLng, maxLat],
              [minLng, minLat],
            ],
          ],
          spatialReference: { wkid: 4326 },
        }),
        symbol: new SimpleFillSymbol({
          color: highContrast ? [241, 245, 249, 0.9] : [233, 236, 243, 0.78],
          outline: { color: [203, 213, 225, 0.9], width: 1 },
        }),
      })
    );
  }

  // Sultan Qaboos Highway / Muscat Expressway
  graphics.push(
    new Graphic({
      geometry: new Polyline({
        paths: [
          [
            [56.7, 24.34],
            [57.5, 23.88],
            [58.15, 23.6672],
            [58.24, 23.635],
            [58.41, 23.588],
            [58.52, 23.615],
          ],
        ],
        spatialReference: { wkid: 4326 },
      }),
      symbol: new SimpleLineSymbol({
        color: highContrast ? '#64748B' : '#E5C687',
        width: 5.5,
      }),
    })
  );

  // Local Seeb & Al Hail road grid
  const localRoads = [
    [
      [58.181, 23.671],
      [58.196, 23.671],
    ],
    [
      [58.181, 23.6683],
      [58.196, 23.6683],
    ],
    [
      [58.181, 23.6733],
      [58.196, 23.6732],
    ],
    [
      [58.1869, 23.6742],
      [58.1869, 23.6665],
    ],
    [
      [58.1906, 23.6742],
      [58.1906, 23.6665],
    ],
    [
      [58.1942, 23.6742],
      [58.1942, 23.6665],
    ],
  ];
  for (const path of localRoads) {
    graphics.push(
      new Graphic({
        geometry: new Polyline({ paths: [path], spatialReference: { wkid: 4326 } }),
        symbol: new SimpleLineSymbol({
          color: highContrast ? '#CBD5E1' : '#FFFFFF',
          width: 3.5,
        }),
      })
    );
  }

  // Offline District & Road Labels
  const labels: { coord: [number, number]; text: string; color: string }[] = [
    { coord: [58.1895, 23.6743], text: 'SEA OF OMAN', color: '#0369A1' },
    { coord: [58.1888, 23.6711], text: 'Al Hail Way 4112', color: '#475569' },
    { coord: [58.1852, 23.6695], text: 'Seeb Central', color: '#475569' },
  ];
  for (const lbl of labels) {
    graphics.push(
      new Graphic({
        geometry: new Point({ longitude: lbl.coord[0], latitude: lbl.coord[1], spatialReference: { wkid: 4326 } }),
        symbol: new TextSymbol({
          text: lbl.text,
          color: lbl.color,
          haloColor: '#FFFFFF',
          haloSize: 1.5,
          font: { size: '10px', weight: 'bold', family: 'Inter, sans-serif' },
        }),
      })
    );
  }

  return graphics;
}

export const OmanGisMap: React.FC<OmanGisMapProps> = ({
  assets,
  assignedAssetIds,
  selectedAssetId,
  onSelectAsset,
  currentGps,
  center = [58.1895, 23.6708],
  zoom = 16.2,
  basemap,
  visibleCategories,
  isOnline = true,
  plannedRouteCoords,
  asBuiltRouteCoords,
  pinCoordinate,
  onMapClick,
  mapRefOut,
  className = 'h-full w-full',
}) => {
  const effectiveBasemap: BasemapMode = basemap ?? (isOnline ? 'online-street' : 'offline-vector');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<MapView | null>(null);
  const mapObjRef = useRef<ArcGISMap | null>(null);

  const offlineLayerRef = useRef<GraphicsLayer | null>(null);
  const polygonLayerRef = useRef<GraphicsLayer | null>(null);
  const lineLayerRef = useRef<GraphicsLayer | null>(null);
  const overlayLayerRef = useRef<GraphicsLayer | null>(null);
  const gpsLayerRef = useRef<GraphicsLayer | null>(null);
  const pointLayerRef = useRef<FeatureLayer | null>(null);

  const assetsRef = useRef(assets);
  assetsRef.current = assets;
  const onSelectRef = useRef(onSelectAsset);
  onSelectRef.current = onSelectAsset;
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  const filteredAssets = useMemo(() => {
    if (!visibleCategories) return assets;
    return assets.filter((a) => visibleCategories.has(ASSET_TYPE_METADATA[a.type].category));
  }, [assets, visibleCategories]);

  // Initialize ArcGIS Map & MapView once
  useEffect(() => {
    if (!containerRef.current || viewRef.current) return;

    const offlineLayer = new GraphicsLayer({ id: 'awasr-offline-oman-base' });
    const polygonLayer = new GraphicsLayer({ id: 'awasr-polygons' });
    const lineLayer = new GraphicsLayer({ id: 'awasr-lines' });
    const overlayLayer = new GraphicsLayer({ id: 'awasr-overlays' });
    const gpsLayer = new GraphicsLayer({ id: 'awasr-gps' });

    const uniqueValueInfos = Object.entries(ASSET_TYPE_METADATA).map(([typeKey, meta]) => ({
      value: typeKey,
      symbol: new SimpleMarkerSymbol({
        color: meta.color,
        size: 12,
        outline: { color: '#FFFFFF', width: 2 },
      }),
    }));

    const pointLayer = new FeatureLayer({
      id: 'awasr-points',
      source: [],
      objectIdField: 'OBJECTID',
      geometryType: 'point',
      spatialReference: { wkid: 4326 },
      fields: [
        { name: 'OBJECTID', type: 'oid' },
        { name: 'assetId', type: 'string' },
        { name: 'assetType', type: 'string' },
        { name: 'name', type: 'string' },
        { name: 'assigned', type: 'integer' },
        { name: 'selected', type: 'integer' },
      ],
      renderer: new UniqueValueRenderer({
        field: 'assetType',
        defaultSymbol: new SimpleMarkerSymbol({
          color: '#74158C',
          size: 12,
          outline: { color: '#FFFFFF', width: 2 },
        }),
        uniqueValueInfos,
      }),
      // Cluster only when zoomed out beyond neighborhood scale (1:20,000),
      // so street-level views display individual telecom assets clearly.
      featureReduction: new FeatureReductionCluster({
        clusterRadius: '38px',
        clusterMinSize: '24px',
        clusterMaxSize: '34px',
        maxScale: 20000,
        symbol: new SimpleMarkerSymbol({
          color: '#74158C',
          outline: { color: '#FFFFFF', width: 2.5 },
        }),
        labelingInfo: [
          new LabelClass({
            deconflictionStrategy: 'none',
            labelExpressionInfo: { expression: "Text($feature.cluster_count, '#,###')" },
            symbol: {
              type: 'text',
              color: '#FFFFFF',
              font: { weight: 'bold', size: '11px', family: 'Inter, sans-serif' },
            },
            labelPlacement: 'center-center',
          }),
        ],
      }),
      labelingInfo: [
        new LabelClass({
          minScale: 22000,
          labelExpressionInfo: { expression: '$feature.assetId' },
          symbol: {
            type: 'text',
            color: '#161C30',
            haloColor: '#FFFFFF',
            haloSize: 1.5,
            font: { weight: 'bold', size: '10px', family: 'Inter, sans-serif' },
            yoffset: -14,
          },
          labelPlacement: 'below-center',
        }),
      ],
    });

    offlineLayerRef.current = offlineLayer;
    polygonLayerRef.current = polygonLayer;
    lineLayerRef.current = lineLayer;
    overlayLayerRef.current = overlayLayer;
    gpsLayerRef.current = gpsLayer;
    pointLayerRef.current = pointLayer;

    const map = new ArcGISMap({
      basemap: buildArcGisBasemap(effectiveBasemap, isOnline),
      layers: [offlineLayer, polygonLayer, lineLayer, overlayLayer, pointLayer, gpsLayer],
    });
    mapObjRef.current = map;

    const view = new MapView({
      container: containerRef.current,
      map,
      center: new Point({ longitude: center[0], latitude: center[1], spatialReference: { wkid: 4326 } }),
      scale: zoomToScale(zoom),
      spatialReference: { wkid: 3857 },
      ui: { components: [] },
      constraints: {
        rotationEnabled: false,
        minScale: 25000000,
        maxScale: 500,
      },
    });
    viewRef.current = view;

    if (mapRefOut) {
      mapRefOut.current = {
        flyTo: (targetCenter, targetZoom) => {
          void view.goTo(
            {
              center: new Point({
                longitude: targetCenter[0],
                latitude: targetCenter[1],
                spatialReference: { wkid: 4326 },
              }),
              scale: zoomToScale(targetZoom ?? 16),
            },
            { duration: 500 }
          );
        },
        zoomIn: () => {
          void view.goTo({ scale: Math.max(500, Math.round(view.scale / 2)) }, { duration: 250 });
        },
        zoomOut: () => {
          void view.goTo({ scale: Math.min(20000000, Math.round(view.scale * 2)) }, { duration: 250 });
        },
      };
    }

    const clickHandle = view.on('click', async (event) => {
      try {
        const hit = await view.hitTest(event);
        // Check if user tapped a cluster graphic -> zoom in to reveal individual assets
        const clusterHit = hit.results.find(
          (r) => r.type === 'graphic' && r.graphic.isAggregate
        );
        if (clusterHit && clusterHit.type === 'graphic' && clusterHit.graphic.geometry) {
          void view.goTo({ target: clusterHit.graphic.geometry, scale: 6500 }, { duration: 420 });
          return;
        }

        const matched = hit.results.find(
          (r) =>
            r.type === 'graphic' &&
            (r.graphic.attributes?.assetId || r.graphic.layer === pointLayer || r.graphic.layer === lineLayer)
        );
        if (matched && matched.type === 'graphic') {
          const assetId = matched.graphic.attributes?.assetId as string | undefined;
          if (assetId) {
            const found = assetsRef.current.find((a) => a.id === assetId);
            if (found && onSelectRef.current) {
              onSelectRef.current(found);
              if (found.geometryType === 'Point') {
                void view.goTo(
                  {
                    center: new Point({
                      longitude: (found.coordinates as [number, number])[0],
                      latitude: (found.coordinates as [number, number])[1],
                      spatialReference: { wkid: 4326 },
                    }),
                    scale: Math.min(view.scale, 5500),
                  },
                  { duration: 450 }
                );
              }
              return;
            }
          }
        }
      } catch {
        // Fallback to map click if hitTest misses
      }

      if (onMapClickRef.current && event.mapPoint?.longitude != null && event.mapPoint?.latitude != null) {
        onMapClickRef.current([
          Number(event.mapPoint.longitude.toFixed(6)),
          Number(event.mapPoint.latitude.toFixed(6)),
        ]);
      }
    });

    return () => {
      clickHandle.remove();
      view.destroy();
      viewRef.current = null;
      mapObjRef.current = null;
      if (mapRefOut) mapRefOut.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update ArcGIS Basemap & local offline Oman graphics when basemap or connectivity changes
  useEffect(() => {
    const map = mapObjRef.current;
    const offlineLayer = offlineLayerRef.current;
    const view = viewRef.current;
    if (!map || !offlineLayer || !view) return;

    map.basemap = buildArcGisBasemap(effectiveBasemap, isOnline);
    const useOfflineVectors = !isOnline || effectiveBasemap === 'offline-vector' || effectiveBasemap === 'high-contrast';

    offlineLayer.removeAll();
    if (useOfflineVectors) {
      offlineLayer.addMany(createOfflineOmanGraphics(effectiveBasemap === 'high-contrast'));
      view.background = {
        color: effectiveBasemap === 'high-contrast' ? '#FFFFFF' : '#F4F2EC',
      } as unknown as MapView['background'];
    }
  }, [effectiveBasemap, isOnline]);

  // Sync GIS Polygons, Lines, Point FeatureLayer, and Route Overlays
  useEffect(() => {
    const polygonLayer = polygonLayerRef.current;
    const lineLayer = lineLayerRef.current;
    const overlayLayer = overlayLayerRef.current;
    const pointLayer = pointLayerRef.current;
    if (!polygonLayer || !lineLayer || !overlayLayer || !pointLayer) return;

    polygonLayer.removeAll();
    const polyGraphics = filteredAssets
      .filter((a) => a.geometryType === 'Polygon')
      .map(
        (a) =>
          new Graphic({
            geometry: new Polygon({
              rings: a.coordinates as [number, number][][],
              spatialReference: { wkid: 4326 },
            }),
            attributes: { assetId: a.id },
            symbol: new SimpleFillSymbol({
              color: a.type === 'CoverageArea' ? [116, 21, 140, 0.11] : [0, 156, 166, 0.12],
              outline: { color: ASSET_TYPE_METADATA[a.type].color, width: 1.5, style: 'dash' },
            }),
          })
      );
    polygonLayer.addMany(polyGraphics);

    lineLayer.removeAll();
    const lineGraphics = filteredAssets
      .filter((a) => a.geometryType === 'LineString')
      .map(
        (a) =>
          new Graphic({
            geometry: new Polyline({
              paths: [a.coordinates as [number, number][]],
              spatialReference: { wkid: 4326 },
            }),
            attributes: { assetId: a.id },
            symbol: new SimpleLineSymbol({
              color: ASSET_TYPE_METADATA[a.type].color,
              width: a.id === selectedAssetId ? 5 : 3.5,
              style: a.operationalStatus === 'Planned' ? 'dash' : 'solid',
            }),
          })
      );
    lineLayer.addMany(lineGraphics);

    overlayLayer.removeAll();
    if (plannedRouteCoords && plannedRouteCoords.length > 1) {
      overlayLayer.add(
        new Graphic({
          geometry: new Polyline({ paths: [plannedRouteCoords], spatialReference: { wkid: 4326 } }),
          symbol: new SimpleLineSymbol({ color: '#D97706', width: 4, style: 'short-dash' }),
        })
      );
    }
    if (asBuiltRouteCoords && asBuiltRouteCoords.length > 1) {
      overlayLayer.add(
        new Graphic({
          geometry: new Polyline({ paths: [asBuiltRouteCoords], spatialReference: { wkid: 4326 } }),
          symbol: new SimpleLineSymbol({ color: '#16A34A', width: 5 }),
        })
      );
    }
    for (const a of filteredAssets) {
      if (a.geometryType !== 'Point') continue;
      const isSelected = a.id === selectedAssetId;
      const isAssigned = assignedAssetIds?.has(a.id);
      if (isSelected || isAssigned) {
        const [lng, lat] = a.coordinates as [number, number];
        overlayLayer.add(
          new Graphic({
            geometry: new Point({ longitude: lng, latitude: lat, spatialReference: { wkid: 4326 } }),
            symbol: new SimpleMarkerSymbol({
              color: [0, 0, 0, 0],
              size: isSelected ? 22 : 18,
              outline: { color: isSelected ? '#161C30' : '#AD008B', width: isSelected ? 3 : 2 },
            }),
          })
        );
      }
    }
    if (pinCoordinate) {
      overlayLayer.add(
        new Graphic({
          geometry: new Point({
            longitude: pinCoordinate[0],
            latitude: pinCoordinate[1],
            spatialReference: { wkid: 4326 },
          }),
          symbol: new SimpleMarkerSymbol({
            color: '#AD008B',
            size: 15,
            outline: { color: '#FFFFFF', width: 3 },
          }),
        })
      );
    }

    const nextPointGraphics = filteredAssets
      .filter((a) => a.geometryType === 'Point')
      .map((a, idx) => {
        const [lng, lat] = a.coordinates as [number, number];
        return new Graphic({
          geometry: new Point({ longitude: lng, latitude: lat, spatialReference: { wkid: 4326 } }),
          attributes: {
            OBJECTID: idx + 1,
            assetId: a.id,
            assetType: a.type,
            name: a.name,
            assigned: assignedAssetIds?.has(a.id) ? 1 : 0,
            selected: selectedAssetId === a.id ? 1 : 0,
          },
        });
      });

    void pointLayer
      .when()
      .then(() => pointLayer.queryFeatures({ where: '1=1', returnGeometry: false }))
      .then((existing) =>
        pointLayer.applyEdits({
          deleteFeatures: existing.features,
          addFeatures: nextPointGraphics,
        })
      )
      .catch(() => {
        // Ignore if view was torn down mid-update
      });
  }, [filteredAssets, assignedAssetIds, selectedAssetId, plannedRouteCoords, asBuiltRouteCoords, pinCoordinate]);

  // Update live GPS position marker on ArcGIS GraphicsLayer
  useEffect(() => {
    const gpsLayer = gpsLayerRef.current;
    if (!gpsLayer) return;
    gpsLayer.removeAll();
    if (!currentGps) return;

    const pt = new Point({
      longitude: currentGps.lng,
      latitude: currentGps.lat,
      spatialReference: { wkid: 4326 },
    });

    gpsLayer.addMany([
      new Graphic({
        geometry: pt,
        symbol: new SimpleMarkerSymbol({
          color: [0, 156, 166, 0.25],
          size: 26,
          outline: { color: [0, 156, 166, 0.55], width: 1.5 },
        }),
      }),
      new Graphic({
        geometry: pt,
        symbol: new SimpleMarkerSymbol({
          color: '#009CA6',
          size: 12,
          outline: { color: '#FFFFFF', width: 2.5 },
        }),
      }),
    ]);
  }, [currentGps]);

  return <div ref={containerRef} className={className} />;
};
