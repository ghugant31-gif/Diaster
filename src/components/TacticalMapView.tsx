import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, Search } from 'lucide-react';
import type { DisasterType, MapFeature, MapFeatureCategory } from '../types/disaster';
import { useDebounce } from '../hooks/useDebounce';

export const MAP_CATEGORY_META: Record<
  MapFeatureCategory,
  { label: string; color: string; shortLabel: string }
> = {
  affected_area: { label: 'Affected Areas', color: '#F97316', shortLabel: 'Zone' },
  detected_person: { label: 'Detected People', color: '#FBBF24', shortLabel: 'Person' },
  damaged_building: {
    label: 'Damaged Buildings',
    color: '#EF4444',
    shortLabel: 'Building',
  },
  blocked_road: { label: 'Blocked Roads', color: '#FB7185', shortLabel: 'Road' },
  hospital: { label: 'Hospitals', color: '#10B981', shortLabel: 'Hospital' },
  shelter: { label: 'Emergency Shelters', color: '#38BDF8', shortLabel: 'Shelter' },
  relief_centre: { label: 'Relief Centres', color: '#A78BFA', shortLabel: 'Relief' },
  emergency_resource: {
    label: 'Emergency Resources',
    color: '#F59E0B',
    shortLabel: 'Unit',
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMarkerSvgGlyph(
  category: MapFeatureCategory,
  disasterType?: DisasterType
): string {
  if (category === 'affected_area') {
    if (disasterType === 'Flood') {
      return '<path d="M3 9c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0M3 13c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" fill="none"/>';
    }
    if (disasterType === 'Earthquake') {
      return '<path d="M2 8h2.5l1.5-4 2.5 8 1.5-4H13" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
    }
    if (disasterType === 'Cyclone') {
      return '<path d="M11 4.5A4 4 0 0 0 4.5 7.5c0 2.5 4.5 2 4.5 4a3 3 0 0 1-5 1.5" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" fill="none"/><circle cx="7.5" cy="7.5" r="1.2" fill="#ffffff"/>';
    }
    if (disasterType === 'Urban Fire') {
      return '<path d="M8 2.5c1.5 2 3 3.4 3 5.7a3.2 3.2 0 1 1-6.4 0c0-1.3.6-2.5 1.6-3.5.1 1.1.8 1.6 1.2 1.6-.2-1.4.1-2.7.6-3.8Z" fill="#ffffff"/>';
    }
    return '<path d="M7.5 3 13 12.5H2L7.5 3Z" stroke="#ffffff" stroke-width="1.6" fill="none"/><path d="M7.5 6.8v2.7" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>';
  }

  switch (category) {
    case 'hospital':
      return '<path d="M7.5 3.5v8M3.5 7.5h8" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>';
    case 'shelter':
      return '<path d="M2.5 7.5 7.5 3.5l5 4v4.5h-3.2V9.2H5.7V12H2.5V7.5Z" fill="#ffffff"/>';
    case 'relief_centre':
      return '<rect x="3.5" y="4" width="8" height="7" rx="1.2" stroke="#ffffff" stroke-width="1.7" fill="none"/><path d="M3.5 7h8" stroke="#ffffff" stroke-width="1.5"/>';
    case 'emergency_resource':
      return '<path d="M3 10.5V6l2.5-2h4.2l2.3 2v4.5" stroke="#ffffff" stroke-width="1.6" fill="none"/><circle cx="5.2" cy="11.2" r="1.1" fill="#ffffff"/><circle cx="10.2" cy="11.2" r="1.1" fill="#ffffff"/>';
    case 'detected_person':
      return '<circle cx="7.5" cy="4.6" r="1.8" fill="#0f172a"/><path d="M4.2 12c0-1.9 1.5-3.2 3.3-3.2s3.3 1.3 3.3 3.2" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round" fill="none"/>';
    case 'blocked_road':
      return '<path d="M3.5 11.5 11.5 3.5M3.5 3.5l8 8" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/>';
    case 'damaged_building':
    default:
      return '<path d="M3.5 12V4.5l4-1.5 4 1.5V12h-8Z" stroke="#ffffff" stroke-width="1.6" fill="none"/><path d="M7.5 4.8 6.5 7.5l2 1.2-1 2.5" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" fill="none"/>';
  }
}

function createCustomPinIcon(
  category: MapFeatureCategory,
  color: string,
  disasterType?: DisasterType
): L.DivIcon {
  const pulse =
    category === 'affected_area' || category === 'detected_person' ? 'dx-pin-pulse' : '';
  const glyph = getMarkerSvgGlyph(category, disasterType);

  return L.divIcon({
    className: 'dx-custom-marker-wrapper',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
    html: `<div class="dx-map-pin ${pulse}" style="background-color:${color};color:${color};">
      <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">${glyph}</svg>
    </div>`,
  });
}

interface TacticalMapViewProps {
  features: MapFeature[];
  centerLat: number;
  centerLon: number;
  heightClass?: string;
  compact?: boolean;
  dataOriginLabel: string;
  disasterType?: DisasterType;
  isLoading?: boolean;
}

export const TacticalMapView: React.FC<TacticalMapViewProps> = ({
  features,
  centerLat,
  centerLon,
  heightClass = 'h-[520px]',
  compact = false,
  dataOriginLabel,
  disasterType,
  isLoading = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const hasMountedViewRef = useRef(false);

  const [basemapMode, setBasemapMode] = useState<'tactical' | 'satellite'>('tactical');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 200);
  const [activeCategories, setActiveCategories] = useState<Set<MapFeatureCategory>>(
    () => new Set(Object.keys(MAP_CATEGORY_META) as MapFeatureCategory[])
  );
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const f of features) {
      counts[f.category] = (counts[f.category] ?? 0) + 1;
    }
    return counts;
  }, [features]);

  const filteredFeatures = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return features.filter((f) => {
      if (!activeCategories.has(f.category)) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.status.toLowerCase().includes(q) ||
        MAP_CATEGORY_META[f.category].label.toLowerCase().includes(q)
      );
    });
  }, [features, activeCategories, debouncedSearch]);

  const toggleCategory = useCallback((cat: MapFeatureCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }, []);

  const initialViewportRef = useRef({ centerLat, centerLon, compact });

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const {
      centerLat: initLat,
      centerLon: initLon,
      compact: initCompact,
    } = initialViewportRef.current;

    const map = L.map(container, {
      center: [initLat, initLon],
      zoom: initCompact ? 14 : 15,
      zoomControl: true,
      attributionControl: true,
    });

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    const scheduleInvalidate = () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize({ pan: false });
      }
    };

    const rafId = window.requestAnimationFrame(scheduleInvalidate);
    const settleTimer = window.setTimeout(scheduleInvalidate, 250);

    const markersMap = markersByIdRef.current;
    let resizeObserver: InstanceType<typeof window.ResizeObserver> | null = null;
    if (typeof window !== 'undefined' && typeof window.ResizeObserver !== 'undefined') {
      resizeObserver = new window.ResizeObserver(() => {
        scheduleInvalidate();
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
      markersMap.clear();
      hasMountedViewRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    const createEsriStreetLayer = () =>
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 19,
          crossOrigin: 'anonymous',
        }
      );

    let activeLayer: L.TileLayer;
    if (basemapMode === 'satellite') {
      activeLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 19,
          crossOrigin: 'anonymous',
        }
      );
    } else {
      let tileErrorCount = 0;
      let switchedToFallback = false;
      activeLayer = L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
        {
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
          subdomains: 'abcd',
          maxZoom: 20,
          crossOrigin: 'anonymous',
        }
      );

      activeLayer.on('tileerror', () => {
        tileErrorCount += 1;
        if (!switchedToFallback && tileErrorCount >= 3 && mapInstanceRef.current) {
          switchedToFallback = true;
          mapInstanceRef.current.removeLayer(activeLayer);
          const fallback = createEsriStreetLayer().addTo(mapInstanceRef.current);
          tileLayerRef.current = fallback;
        }
      });
    }

    activeLayer.addTo(map);
    tileLayerRef.current = activeLayer;
  }, [basemapMode]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (!hasMountedViewRef.current) {
      hasMountedViewRef.current = true;
      return;
    }
    map.setView([centerLat, centerLon], compact ? 14 : 15, { animate: true });
  }, [centerLat, centerLon, compact]);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map) return;

    group.clearLayers();
    markersByIdRef.current.clear();

    for (const f of filteredFeatures) {
      const meta = MAP_CATEGORY_META[f.category];
      const popupHtml = `
        <div class="min-w-[205px] space-y-1">
          <div style="font-size:11px;font-weight:700;color:${meta.color};">
            ${escapeHtml(meta.label)} · ${f.isDemoData ? 'DEMO DATA' : 'ANALYZED'}
          </div>
          <div style="font-size:13px;font-weight:700;">
            ${escapeHtml(f.name)}
          </div>
          <div style="font-size:12px;opacity:0.85;">
            ${escapeHtml(f.description)}
          </div>
          <div style="font-size:11px;opacity:0.75;font-family:JetBrains Mono,monospace;">
            ${f.latitude.toFixed(5)}, ${f.longitude.toFixed(5)}<br/>
            Status: ${escapeHtml(f.status)}
          </div>
        </div>
      `;

      if (f.polygon && f.polygon.length >= 3) {
        const poly = L.polygon(f.polygon, {
          color: meta.color,
          weight: 2,
          dashArray: '6 4',
          fillColor: meta.color,
          fillOpacity: 0.2,
        }).bindPopup(popupHtml);
        group.addLayer(poly);
      }

      const icon = createCustomPinIcon(f.category, meta.color, disasterType);
      const marker = L.marker([f.latitude, f.longitude], {
        icon,
        title: f.name,
        alt: `${meta.label}: ${f.name}`,
      }).bindPopup(popupHtml);

      marker.on('click', () => setSelectedFeatureId(f.id));
      markersByIdRef.current.set(f.id, marker);
      group.addLayer(marker);
    }
  }, [filteredFeatures, disasterType]);

  const handleFlyTo = useCallback((f: MapFeature) => {
    setSelectedFeatureId(f.id);
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([f.latitude, f.longitude], 16, { duration: 0.6 });
      const marker = markersByIdRef.current.get(f.id);
      if (marker) {
        marker.openPopup();
      }
    }
  }, []);

  const handleRecenter = useCallback(() => {
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([centerLat, centerLon], compact ? 14 : 15, { duration: 0.5 });
    }
  }, [centerLat, centerLon, compact]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B111E] ${heightClass} animate-pulse flex items-center justify-center`}
      >
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Initializing Tactical Geospatial Layers...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!compact && (
        <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl p-3.5 space-y-3 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Location / Entity Search */}
            <div className="relative flex-1 max-w-md">
              <label htmlFor="map-location-search" className="sr-only">
                Search map locations and facilities
              </label>
              <Search
                className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="map-location-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shelters, hospitals, roads, coordinates..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setBasemapMode('tactical')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  basemapMode === 'tactical'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Street Map
              </button>
              <button
                type="button"
                onClick={() => setBasemapMode('satellite')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  basemapMode === 'satellite'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Satellite Basemap
              </button>
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Map layer filters"
          >
            {(Object.keys(MAP_CATEGORY_META) as MapFeatureCategory[]).map((cat) => {
              const meta = MAP_CATEGORY_META[cat];
              const active = activeCategories.has(cat);
              const count = categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-800 dark:border-orange-500/50 dark:text-white'
                      : 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: active ? meta.color : '#64748b' }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Map + Side Entity List on Full Page */}
      <div
        className={`grid gap-4 ${compact ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-4'}`}
      >
        <div
          className={`relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070B14] ${
            compact ? '' : 'xl:col-span-3'
          }`}
        >
          {/* Subtle coordinate grid backdrop in case offline tile CDN is unreachable */}
          <div
            className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          <div
            ref={mapContainerRef}
            data-testid="tactical-leaflet-map"
            className={`w-full ${heightClass} relative z-10`}
          />

          {/* Top-right Map Source & Recenter Overlay */}
          <button
            type="button"
            onClick={handleRecenter}
            title="Recenter map on incident coordinates"
            aria-label="Recenter map on incident coordinates"
            className="absolute top-3 right-3 z-20 bg-white/95 dark:bg-[#0B111E]/95 hover:bg-white dark:hover:bg-[#0B111E] backdrop-blur-xs border border-slate-200 dark:border-slate-700/80 shadow-xs rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs transition-colors cursor-pointer"
          >
            <Crosshair
              className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400"
              aria-hidden="true"
            />
            <span className="font-mono text-slate-800 dark:text-slate-100 tabular-nums">
              {centerLat.toFixed(4)}, {centerLon.toFixed(4)}
            </span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="font-semibold text-orange-600 dark:text-orange-400">
              {dataOriginLabel}
            </span>
            {disasterType && (
              <>
                <span className="text-slate-400 dark:text-slate-600">·</span>
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {disasterType}
                </span>
              </>
            )}
          </button>
        </div>

        {!compact && (
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl p-3 flex flex-col max-h-[520px] shadow-xs">
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Plotted Features
              </h3>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {filteredFeatures.length} visible
              </span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredFeatures.length === 0 ? (
                <div className="py-10 px-3 text-center space-y-2">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    No features match the active filters or search query.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategories(
                        new Set(Object.keys(MAP_CATEGORY_META) as MapFeatureCategory[])
                      );
                    }}
                    className="px-3 py-1 rounded-md bg-orange-600 hover:bg-orange-500 text-[11px] font-medium text-white cursor-pointer"
                  >
                    Reset Map Filters
                  </button>
                </div>
              ) : (
                filteredFeatures.map((f) => {
                  const meta = MAP_CATEGORY_META[f.category];
                  const isSelected = selectedFeatureId === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleFlyTo(f)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                        isSelected
                          ? 'bg-orange-50 border-orange-400 dark:bg-orange-500/15 dark:border-orange-500/60'
                          : 'bg-slate-50 dark:bg-slate-900/75 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: meta.color }}
                        >
                          {meta.shortLabel}
                        </span>
                        <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400 tabular-nums">
                          {f.latitude.toFixed(4)}, {f.longitude.toFixed(4)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {f.name}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                        {f.status}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Compact legend below preview map */}
      {compact && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          {(
            [
              'affected_area',
              'detected_person',
              'damaged_building',
              'blocked_road',
              'hospital',
              'shelter',
            ] as MapFeatureCategory[]
          ).map((cat) => (
            <span key={cat} className="inline-flex items-center gap-1.5">
              <MapPin
                className="w-3 h-3"
                style={{ color: MAP_CATEGORY_META[cat].color }}
                aria-hidden="true"
              />
              <span>{MAP_CATEGORY_META[cat].label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

