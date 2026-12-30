import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import {
  MANCHESTER_LOCATIONS,
  MANCHESTER_ZONES,
} from '../data/manchesterLocations';
import {
  MANCHESTER_ALL_ZONES,
  parseSelectedZones,
  serializeSelectedZones,
} from '../data/manchesterRouteEngine';
import { playDetentTick } from '../utils/tactileFeedback';

interface ManchesterZoneMapPickerProps {
  selectedZone: string;
  onSelectZone: (zone: string) => void;
  /** Minimum clues required by the current duration/distance/clue-count setting */
  requiredClueCount?: number;
}

const ZONE_PALETTE = [
  '#2DD4BF', // Teal / Cyan
  '#FBBF24', // Amber
  '#A78BFA', // Violet
  '#FB7185', // Rose
  '#34D399', // Emerald
  '#38BDF8', // Sky
  '#F97316', // Orange
  '#E879F9', // Fuchsia
];

function getZoneColor(zone: string): string {
  if (zone === MANCHESTER_ALL_ZONES) return '#2DD4BF';
  const idx = MANCHESTER_ZONES.indexOf(zone);
  return ZONE_PALETTE[(idx >= 0 ? idx : 0) % ZONE_PALETTE.length];
}

/**
 * Computes a padded convex hull polygon (lat, lng) around a set of points
 * using Andrew's monotone chain algorithm so every landmark sits comfortably inside.
 */
function buildPaddedHull(
  points: { lat: number; lng: number }[],
  padDeg = 0.0012
): [number, number][] {
  if (points.length === 0) return [];
  if (points.length <= 2) {
    const p = points[0];
    return [
      [p.lat - padDeg, p.lng - padDeg],
      [p.lat - padDeg, p.lng + padDeg],
      [p.lat + padDeg, p.lng + padDeg],
      [p.lat + padDeg, p.lng - padDeg],
    ];
  }

  const sorted = [...points].sort((a, b) =>
    a.lng === b.lng ? a.lat - b.lat : a.lng - b.lng
  );

  const cross = (
    o: { lat: number; lng: number },
    a: { lat: number; lng: number },
    b: { lat: number; lng: number }
  ) => (a.lng - o.lng) * (b.lat - o.lat) - (a.lat - o.lat) * (b.lng - o.lng);

  const lower: { lat: number; lng: number }[] = [];
  for (const p of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
    ) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: { lat: number; lng: number }[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
    ) {
      upper.pop();
    }
    upper.push(p);
  }

  upper.pop();
  lower.pop();
  const hull = [...lower, ...upper];

  const cx = hull.reduce((s, p) => s + p.lng, 0) / hull.length;
  const cy = hull.reduce((s, p) => s + p.lat, 0) / hull.length;

  return hull.map((p) => {
    const dx = p.lng - cx;
    const dy = p.lat - cy;
    const len = Math.hypot(dx, dy) || 1;
    return [p.lat + (dy / len) * padDeg, p.lng + (dx / len) * padDeg];
  });
}

export const ManchesterZoneMapPicker: React.FC<ManchesterZoneMapPickerProps> = ({
  selectedZone,
  onSelectZone,
  requiredClueCount = 1,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const selectedZones = useMemo(
    () => parseSelectedZones(selectedZone),
    [selectedZone]
  );
  const isAllSelected = selectedZones.length === 0;

  const zoneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const z of MANCHESTER_ZONES) {
      counts[z] = MANCHESTER_LOCATIONS.filter((l) => l.zone === z).length;
    }
    return counts;
  }, []);

  const selectedClueCapacity = useMemo(() => {
    if (isAllSelected) return MANCHESTER_LOCATIONS.length;
    return selectedZones.reduce((sum, z) => sum + (zoneCounts[z] ?? 0), 0);
  }, [isAllSelected, selectedZones, zoneCounts]);

  const missingClues = Math.max(0, requiredClueCount - selectedClueCapacity);

  const toggleZone = (zone: string) => {
    playDetentTick();
    if (selectedZones.includes(zone)) {
      const next = selectedZones.filter((z) => z !== zone);
      onSelectZone(serializeSelectedZones(next));
    } else {
      const next = [...selectedZones, zone];
      // If the user has selected every single neighbourhood, normalize to All Manchester
      if (next.length >= MANCHESTER_ZONES.length) {
        onSelectZone(MANCHESTER_ALL_ZONES);
      } else {
        onSelectZone(serializeSelectedZones(next));
      }
    }
  };

  const allHull = useMemo(
    () =>
      buildPaddedHull(
        MANCHESTER_LOCATIONS.map((l) => l.coordinates),
        0.0018
      ),
    []
  );

  const zoneHulls = useMemo(() => {
    const map: Record<string, [number, number][]> = {};
    for (const z of MANCHESTER_ZONES) {
      const pts = MANCHESTER_LOCATIONS.filter((l) => l.zone === z).map(
        (l) => l.coordinates
      );
      map[z] = buildPaddedHull(pts, 0.001);
    }
    return map;
  }, []);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [53.4808, -2.2426],
      zoom: 14,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 19,
      }
    ).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Render semi-transparent boundary overlays & landmark dots for single or multi-area selection
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. All-Manchester outer boundary polygon
    const allPoly = L.polygon(allHull, {
      color: '#2DD4BF',
      weight: isAllSelected ? 3 : 1.5,
      dashArray: isAllSelected ? undefined : '6 6',
      fillColor: '#2DD4BF',
      fillOpacity: isAllSelected ? 0.18 : 0.03,
      interactive: false,
    }).addTo(group);

    // 2. Individual Manchester neighbourhood boundary overlays (all stay live & multi-selectable)
    let combinedBounds: L.LatLngBounds | null = isAllSelected
      ? allPoly.getBounds()
      : null;

    MANCHESTER_ZONES.forEach((zone) => {
      const hull = zoneHulls[zone];
      if (!hull || hull.length < 3) return;
      const count = zoneCounts[zone] ?? 0;
      const color = getZoneColor(zone);
      const isSelected = selectedZones.includes(zone);

      const poly = L.polygon(hull, {
        color,
        weight: isSelected ? 3 : 1.5,
        fillColor: color,
        fillOpacity: isSelected ? 0.36 : isAllSelected ? 0.14 : 0.08,
      }).addTo(group);

      poly.bindTooltip(
        `<div style="font-weight:700;font-size:11px;">${zone} (${count} clues)</div><div style="font-size:10px;color:#2DD4BF;">${
          isSelected ? 'Selected · Click to remove' : 'Click to add area'
        }</div>`,
        { sticky: true }
      );

      poly.on('click', () => {
        toggleZone(zone);
      });

      if (isSelected) {
        const b = poly.getBounds();
        if (!combinedBounds) {
          combinedBounds = L.latLngBounds(b.getSouthWest(), b.getNorthEast());
        } else {
          combinedBounds.extend(b);
        }
      }
    });

    // 3. Landmark dots inside the active play area(s)
    const activeLocs = isAllSelected
      ? MANCHESTER_LOCATIONS
      : MANCHESTER_LOCATIONS.filter((l) => selectedZones.includes(l.zone));

    activeLocs.forEach((loc) => {
      const dotColor = isAllSelected ? '#2DD4BF' : getZoneColor(loc.zone);
      L.circleMarker([loc.coordinates.lat, loc.coordinates.lng], {
        radius: isAllSelected ? 3.5 : 4.5,
        color: '#0F161D',
        weight: 1,
        fillColor: dotColor,
        fillOpacity: 0.92,
      })
        .bindTooltip(`${loc.landmarkName} (${loc.zone.split('&')[0].trim()})`, {
          direction: 'top',
        })
        .addTo(group);
    });

    if (combinedBounds) {
      map.fitBounds(combinedBounds.pad(0.12), { animate: true, duration: 0.45 });
    }
  }, [selectedZone, selectedZones, isAllSelected, allHull, zoneHulls, zoneCounts]);

  return (
    <div className="flex flex-col gap-3">
      {/* Interactive Manchester Boundary Map */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-[#2D4255] bg-[#0B1117]">
        <div
          ref={mapContainerRef}
          className="w-full h-64 sm:h-72 z-0"
          aria-label="Interactive Manchester Play Area Map"
        />
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-[400] px-2.5 py-1 rounded-lg bg-[#0F161D]/90 border border-[#2DD4BF]/50 font-mono text-[10px] font-extrabold text-[#2DD4BF] uppercase tracking-wider shadow">
          Tap one or more shaded areas to combine zones
        </div>
      </div>

      {/* Live Multi-Area Capacity Prompt when Selected Areas Have Fewer Clues Than Needed */}
      {missingClues > 0 ? (
        <div
          role="alert"
          className="rounded-xl bg-amber-950/75 border-2 border-amber-400/80 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-100 leading-relaxed">
              <strong className="font-extrabold text-amber-300">
                Pick another area to reach {requiredClueCount} clues:
              </strong>{' '}
              Your current selection has{' '}
              <strong>
                {selectedClueCapacity} of {requiredClueCount} clues
              </strong>{' '}
              (need <strong>{missingClues} more</strong>). Tap another neighbourhood on
              the map or below to combine areas.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playDetentTick();
              onSelectZone(MANCHESTER_ALL_ZONES);
            }}
            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#090E14] font-mono text-[11px] font-extrabold uppercase tracking-wider shrink-0 transition"
          >
            Use All Manchester
          </button>
        </div>
      ) : (
        !isAllSelected && (
          <div className="rounded-xl bg-emerald-950/50 border border-emerald-400/50 px-3 py-2 flex items-center gap-2 font-mono text-[11px] text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              <strong>
                {selectedZones.length}{' '}
                {selectedZones.length === 1 ? 'area' : 'areas'} selected
              </strong>{' '}
              · {selectedClueCapacity} clues available (enough for your{' '}
              {requiredClueCount}-clue game)
            </span>
          </div>
        )
      )}

      {/* Quick Multi-Select Zone Chips (All Areas Stay Live) */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            playDetentTick();
            onSelectZone(MANCHESTER_ALL_ZONES);
          }}
          className={`min-h-[36px] px-3 rounded-xl border font-mono text-[11px] font-extrabold flex items-center gap-1.5 transition ${
            isAllSelected
              ? 'bg-[#2DD4BF] text-[#0F161D] border-[#2DD4BF]'
              : 'bg-[#0F161D] text-slate-200 border-[#2D4255] hover:border-slate-400'
          }`}
        >
          <span>All Manchester ({MANCHESTER_LOCATIONS.length})</span>
        </button>

        {MANCHESTER_ZONES.map((z) => {
          const count = zoneCounts[z] ?? 0;
          const active = selectedZones.includes(z);
          const swatch = getZoneColor(z);
          const inviteAdd = missingClues > 0 && !active;

          return (
            <button
              key={z}
              type="button"
              aria-pressed={active}
              onClick={() => toggleZone(z)}
              className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition ${
                active
                  ? 'bg-[#16202A] text-white border-2'
                  : inviteAdd
                  ? 'bg-[#0F161D] text-amber-100 border-amber-400/60 hover:border-amber-300'
                  : 'bg-[#0F161D] text-slate-300 border-[#2D4255] hover:border-slate-400'
              }`}
              style={active ? { borderColor: swatch } : undefined}
            >
              {inviteAdd ? (
                <Plus className="w-3 h-3 text-amber-300 shrink-0" />
              ) : (
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: swatch }}
                />
              )}
              <span>
                {z.split('&')[0].trim()} ({count})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
