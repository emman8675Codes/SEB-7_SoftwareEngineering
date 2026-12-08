import { useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  CABUYAO_BARANGAYS,
  CABUYAO_CENTER,
  CONCERN_CATEGORIES,
  MAP_VIEWBOX,
  findNearestBarangay,
  isWithinCabuyaoBounds,
  latLngToSvg,
  svgToLatLng,
} from '@/data/cabuyaoData';
import type { ConcernRecord, GeoLocation } from '@/types/domain';

const QUICK_BARANGAYS = [
  'Brgy. Poblacion Uno',
  'Brgy. Banay-banay',
  'Brgy. Sala',
  'Brgy. Niugan',
  'Brgy. Pulo',
  'Brgy. Mamatid',
  'Brgy. Marinig',
  'Brgy. Gulod',
];

function getCategoryColor(category: string): string {
  return CONCERN_CATEGORIES.find((c) => c.id === category)?.color || '#0c3b6e';
}

interface CabuyaoMapProps {
  mode?: 'picker' | 'view' | 'monitor' | 'analytics';
  selectedLocation?: GeoLocation | null;
  onSelectLocation?: (loc: GeoLocation) => void;
  concerns?: ConcernRecord[];
  selectedConcernId?: string | null;
  onSelectConcern?: (concern: ConcernRecord) => void;
  highlightedBarangay?: string | null;
  height?: number;
}

export default function CabuyaoMap({
  mode = 'picker',
  selectedLocation = null,
  onSelectLocation,
  concerns = [],
  selectedConcernId = null,
  onSelectConcern,
  highlightedBarangay = null,
  height = 400,
}: CabuyaoMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const initialCenter = useMemo(() => {
    if (mode === 'view' && selectedLocation?.lat && selectedLocation?.lng) {
      return { lat: selectedLocation.lat, lng: selectedLocation.lng };
    }
    return CABUYAO_CENTER;
  }, [mode, selectedLocation]);

  const [zoom, setZoom] = useState<number>(mode === 'view' ? 1.55 : 1.12);
  const [panCenter, setPanCenter] = useState(() =>
    latLngToSvg(initialCenter.lat, initialCenter.lng)
  );
  const [hoverCoords, setHoverCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [prevViewKey, setPrevViewKey] = useState(
    `${mode}-${selectedLocation?.lat ?? ''}-${selectedLocation?.lng ?? ''}`
  );
  const [prevHighlight, setPrevHighlight] = useState(highlightedBarangay);

  const viewKey = `${mode}-${selectedLocation?.lat ?? ''}-${selectedLocation?.lng ?? ''}`;
  if (viewKey !== prevViewKey) {
    setPrevViewKey(viewKey);
    if (mode === 'view' && selectedLocation?.lat && selectedLocation?.lng) {
      setPanCenter(latLngToSvg(selectedLocation.lat, selectedLocation.lng));
      setZoom(1.55);
    }
  }

  if (highlightedBarangay !== prevHighlight) {
    setPrevHighlight(highlightedBarangay);
    if ((mode === 'analytics' || mode === 'monitor') && highlightedBarangay) {
      const brgy = CABUYAO_BARANGAYS.find((b) => b.name === highlightedBarangay);
      if (brgy) {
        setPanCenter(latLngToSvg(brgy.lat, brgy.lng));
        setZoom((z) => Math.max(z, 1.35));
      }
    }
  }

  const dragStateRef = useRef({
    dragging: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
  });

  const viewWidth = MAP_VIEWBOX.width / zoom;
  const viewHeight = MAP_VIEWBOX.height / zoom;
  const vbX = Math.max(
    0,
    Math.min(MAP_VIEWBOX.width - viewWidth, panCenter.x - viewWidth / 2)
  );
  const vbY = Math.max(
    0,
    Math.min(MAP_VIEWBOX.height - viewHeight, panCenter.y - viewHeight / 2)
  );

  function clientToSvgCoords(clientX: number, clientY: number) {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    return {
      x: vbX + normX * viewWidth,
      y: vbY + normY * viewHeight,
    };
  }

  function handlePointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    dragStateRef.current = {
      dragging: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: panCenter.x,
      startPanY: panCenter.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const svgPt = clientToSvgCoords(e.clientX, e.clientY);
    if (svgPt) {
      setHoverCoords(svgToLatLng(svgPt.x, svgPt.y));
    }

    const ds = dragStateRef.current;
    if (!ds.dragging || !svgRef.current) return;
    const dxPx = e.clientX - ds.startClientX;
    const dyPx = e.clientY - ds.startClientY;
    if (Math.hypot(dxPx, dyPx) > 5) {
      ds.moved = true;
      const rect = svgRef.current.getBoundingClientRect();
      const dxSvg = (dxPx / rect.width) * viewWidth;
      const dySvg = (dyPx / rect.height) * viewHeight;
      setPanCenter({
        x: Math.max(
          viewWidth / 2,
          Math.min(MAP_VIEWBOX.width - viewWidth / 2, ds.startPanX - dxSvg)
        ),
        y: Math.max(
          viewHeight / 2,
          Math.min(MAP_VIEWBOX.height - viewHeight / 2, ds.startPanY - dySvg)
        ),
      });
    }
  }

  function handlePointerUp(e: React.PointerEvent<SVGSVGElement>) {
    const ds = dragStateRef.current;
    const wasMoved = ds.moved;
    ds.dragging = false;
    ds.moved = false;

    if (wasMoved) return;
    if (mode !== 'picker' || !onSelectLocation) return;

    const svgPt = clientToSvgCoords(e.clientX, e.clientY);
    if (!svgPt) return;
    const { lat, lng } = svgToLatLng(svgPt.x, svgPt.y);
    const brgy = findNearestBarangay(lat, lng);
    setGpsStatus('');
    onSelectLocation({
      lat,
      lng,
      barangay: brgy.name,
      landmark: `Near ${brgy.name} (${brgy.zone})`,
    });
  }

  function handleWheel(e: React.WheelEvent<SVGSVGElement>) {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setZoom((z) => Number(Math.max(1, Math.min(3.2, z + delta)).toFixed(2)));
  }

  function resetMapCenter() {
    setZoom(1.12);
    setPanCenter(latLngToSvg(CABUYAO_CENTER.lat, CABUYAO_CENTER.lng));
  }

  function handleQuickBarangay(brgyName: string) {
    const brgy = CABUYAO_BARANGAYS.find((b) => b.name === brgyName);
    if (!brgy) return;
    setPanCenter(latLngToSvg(brgy.lat, brgy.lng));
    setZoom(1.45);
    if (mode === 'picker' && onSelectLocation) {
      setGpsStatus('');
      onSelectLocation({
        lat: brgy.lat,
        lng: brgy.lng,
        barangay: brgy.name,
        landmark: `${brgy.name} Center (${brgy.zone})`,
      });
    }
  }

  function handleUseCurrentGps() {
    if (!navigator.geolocation) {
      setGpsStatus(
        'Geolocation is unavailable in this browser. Click directly on the Cabuyao map to pin.'
      );
      return;
    }
    setGpsStatus('Locating coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const rawLat = Number(pos.coords.latitude.toFixed(6));
        const rawLng = Number(pos.coords.longitude.toFixed(6));
        if (isWithinCabuyaoBounds(rawLat, rawLng)) {
          const brgy = findNearestBarangay(rawLat, rawLng);
          setPanCenter(latLngToSvg(rawLat, rawLng));
          setZoom(1.55);
          setGpsStatus(`GPS pinned inside ${brgy.name}.`);
          onSelectLocation?.({
            lat: rawLat,
            lng: rawLng,
            barangay: brgy.name,
            landmark: `GPS Tagged in ${brgy.name}`,
          });
        } else {
          setPanCenter(latLngToSvg(CABUYAO_CENTER.lat, CABUYAO_CENTER.lng));
          setZoom(1.35);
          setGpsStatus(
            `Detected GPS (${rawLat}, ${rawLng}) is outside Cabuyao bounds — centered on Cabuyao City Hall (14.2786, 121.1243) for pinning.`
          );
          onSelectLocation?.({
            lat: CABUYAO_CENTER.lat,
            lng: CABUYAO_CENTER.lng,
            barangay: 'Brgy. Poblacion Uno',
            landmark: 'Cabuyao City Proper (Demo GPS Center)',
          });
        }
      },
      () => {
        setGpsStatus(
          'Location permission denied. Click anywhere on the map to drop your concern pin.'
        );
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }

  const hotspotCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of concerns) {
      const name = c.location?.barangay || 'Unknown';
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    return counts;
  }, [concerns]);

  const lagunaShorelinePoints = useMemo(() => {
    const coords = [
      [14.298, 121.148],
      [14.291, 121.153],
      [14.283, 121.156],
      [14.273, 121.161],
      [14.262, 121.165],
      [14.249, 121.166],
      [14.236, 121.168],
      [14.23, 121.17],
    ];
    return coords
      .map(([la, ln]) => {
        const p = latLngToSvg(la, ln);
        return `${p.x},${p.y}`;
      })
      .join(' ');
  }, []);

  const slexPoints = useMemo(() => {
    const coords = [
      [14.298, 121.097],
      [14.28, 121.102],
      [14.26, 121.106],
      [14.244, 121.111],
      [14.23, 121.116],
    ];
    return coords
      .map(([la, ln]) => {
        const p = latLngToSvg(la, ln);
        return `${p.x},${p.y}`;
      })
      .join(' ');
  }, []);

  const nationalHighwayPoints = useMemo(() => {
    const coords = [
      [14.298, 121.116],
      [14.287, 121.121],
      [14.2786, 121.1243],
      [14.265, 121.123],
      [14.254, 121.127],
      [14.243, 121.135],
      [14.23, 121.142],
    ];
    return coords
      .map(([la, ln]) => {
        const p = latLngToSvg(la, ln);
        return `${p.x},${p.y}`;
      })
      .join(' ');
  }, []);

  const pnrRailPoints = useMemo(() => {
    const coords = [
      [14.298, 121.127],
      [14.282, 121.129],
      [14.266, 121.131],
      [14.25, 121.137],
      [14.23, 121.147],
    ];
    return coords
      .map(([la, ln]) => {
        const p = latLngToSvg(la, ln);
        return `${p.x},${p.y}`;
      })
      .join(' ');
  }, []);

  const pncPos = latLngToSvg(14.2615, 121.1248);
  const selectedSvgPin =
    selectedLocation?.lat && selectedLocation?.lng
      ? latLngToSvg(selectedLocation.lat, selectedLocation.lng)
      : null;

  const showMultiMarkers = mode === 'analytics' || mode === 'monitor';

  return (
    <div className="flex flex-col gap-2.5">
      {mode === 'picker' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Quick Barangay Pin:
            </span>
            {QUICK_BARANGAYS.map((name) => {
              const active = selectedLocation?.barangay === name;
              return (
                <Button
                  key={name}
                  type="button"
                  size="xs"
                  variant={active ? 'default' : 'outline'}
                  onClick={() => handleQuickBarangay(name)}
                >
                  {name.replace('Brgy. ', '')}
                </Button>
              );
            })}
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleUseCurrentGps}
          >
            <LocateFixed className="size-3.5" aria-hidden="true" />
            Use My GPS
          </Button>
        </div>
      )}

      {gpsStatus && (
        <Alert className="border-sky-200 bg-sky-50 text-sky-900">
          <Crosshair className="size-4 text-sky-700" aria-hidden="true" />
          <AlertDescription className="text-xs">{gpsStatus}</AlertDescription>
        </Alert>
      )}

      <div
        className="relative overflow-hidden rounded-xl border border-border bg-slate-100 select-none"
        style={{ height, touchAction: 'none' }}
      >
        {/* Map Zoom & Reset Toolbar */}
        <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1 rounded-lg border bg-white/95 p-1 shadow-sm backdrop-blur-xs">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom in Cabuyao map"
            onClick={() =>
              setZoom((z) => Number(Math.min(3.2, z + 0.3).toFixed(2)))
            }
          >
            <Plus className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom out Cabuyao map"
            onClick={() =>
              setZoom((z) => Number(Math.max(1, z - 0.3).toFixed(2)))
            }
          >
            <Minus className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Reset map center to City of Cabuyao"
            title="Center on Cabuyao (14.2786, 121.1243)"
            onClick={resetMapCenter}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
          </Button>
        </div>

        {/* Live Coordinates HUD */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-col gap-0.5 rounded-lg bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-50 shadow-sm">
          <span className="font-semibold text-amber-300">
            City of Cabuyao GIS Map • {zoom.toFixed(1)}x
          </span>
          <span className="mono text-[11px] text-slate-300">
            {hoverCoords
              ? `Cursor: ${hoverCoords.lat.toFixed(5)}, ${hoverCoords.lng.toFixed(5)}`
              : `Center: ${CABUYAO_CENTER.lat}, ${CABUYAO_CENTER.lng}`}
          </span>
        </div>

        {mode === 'picker' && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1.5 rounded-lg border bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-900 shadow-sm">
            <MapPin className="size-3.5 text-red-600" aria-hidden="true" />
            <span>Click map to drop pin • Drag to pan • Scroll to zoom</span>
          </div>
        )}

        {showMultiMarkers && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex flex-wrap items-center gap-2 rounded-lg border bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-slate-800 shadow-sm">
            {CONCERN_CATEGORIES.map((cat) => (
              <span key={cat.id} className="inline-flex items-center gap-1">
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.label}
              </span>
            ))}
          </div>
        )}

        <svg
          ref={svgRef}
          viewBox={`${vbX} ${vbY} ${viewWidth} ${viewHeight}`}
          width="100%"
          height="100%"
          role="img"
          aria-label="Interactive GIS map of the City of Cabuyao showing barangays, roads, Laguna de Bay, and tagged concern markers"
          style={{
            display: 'block',
            cursor: mode === 'picker' ? 'crosshair' : 'grab',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            dragStateRef.current.dragging = false;
            setHoverCoords(null);
          }}
          onWheel={handleWheel}
        >
          <rect
            x="0"
            y="0"
            width={MAP_VIEWBOX.width}
            height={MAP_VIEWBOX.height}
            fill="#edf2f7"
          />

          <path
            d="M0 160 Q140 240 165 410 Q180 540 140 640 L0 640 Z"
            fill="#dcebe0"
          />

          <polygon
            points={`${lagunaShorelinePoints} ${MAP_VIEWBOX.width},${MAP_VIEWBOX.height} ${MAP_VIEWBOX.width},0`}
            fill="#bae6fd"
            stroke="#38bdf8"
            strokeWidth="2.5"
          />
          <text
            x="830"
            y="290"
            fill="#0369a1"
            fontSize="16"
            fontWeight="800"
            letterSpacing="2"
            textAnchor="middle"
            transform="rotate(-74 830 290)"
          >
            LAGUNA DE BAY
          </text>

          {[14.24, 14.25, 14.26, 14.27, 14.28, 14.29].map((lat) => {
            const { y } = latLngToSvg(lat, 121.1);
            return (
              <g key={`lat-${lat}`}>
                <line
                  x1="0"
                  y1={y}
                  x2={MAP_VIEWBOX.width}
                  y2={y}
                  stroke="#cbd5e1"
                  strokeWidth="0.8"
                  strokeDasharray="4 4"
                />
                <text x="8" y={y - 4} fill="#64748b" fontSize="9.5" fontFamily="monospace">
                  {lat.toFixed(2)}°N
                </text>
              </g>
            );
          })}

          {[121.09, 121.1, 121.11, 121.12, 121.13, 121.14, 121.15, 121.16].map(
            (lng) => {
              const { x } = latLngToSvg(14.26, lng);
              return (
                <g key={`lng-${lng}`}>
                  <line
                    x1={x}
                    y1="0"
                    x2={x}
                    y2={MAP_VIEWBOX.height}
                    stroke="#cbd5e1"
                    strokeWidth="0.8"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={x + 3}
                    y="628"
                    fill="#64748b"
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    {lng.toFixed(2)}°E
                  </text>
                </g>
              );
            }
          )}

          <polyline
            points={slexPoints}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <polyline
            points={slexPoints}
            fill="none"
            stroke="#fffbeb"
            strokeWidth="1.2"
            strokeDasharray="8 6"
          />
          <text
            x="230"
            y="340"
            fill="#92400e"
            fontSize="10.5"
            fontWeight="800"
            transform="rotate(75 230 340)"
          >
            SLEX (South Luzon Expy)
          </text>

          <polyline
            points={nationalHighwayPoints}
            fill="none"
            stroke="#64748b"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <polyline
            points={nationalHighwayPoints}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.6"
          />
          <text x="415" y="295" fill="#1e293b" fontSize="10" fontWeight="700">
            Manila South Rd (Nat&apos;l Hwy)
          </text>

          <polyline
            points={pnrRailPoints}
            fill="none"
            stroke="#475569"
            strokeWidth="1.8"
            strokeDasharray="5 5"
          />

          <path
            d="M443 182 L550 160 L685 145 L735 240 L780 370 L795 465 L690 530 L580 582"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="2.4"
          />
          <path
            d="M415 305 L260 370 L150 460 L60 555"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="2.2"
          />

          <g transform={`translate(${pncPos.x}, ${pncPos.y})`}>
            <rect
              x="-44"
              y="-12"
              width="88"
              height="20"
              rx="4"
              fill="#0c3b6e"
              stroke="#fbbf24"
              strokeWidth="1.2"
            />
            <text
              x="0"
              y="2"
              fill="#ffffff"
              fontSize="8.8"
              fontWeight="700"
              textAnchor="middle"
            >
              PnC / UoC Campus
            </text>
          </g>

          {CABUYAO_BARANGAYS.map((brgy) => {
            const pos = latLngToSvg(brgy.lat, brgy.lng);
            const count = hotspotCounts.get(brgy.name) || 0;
            const isHighlighted = highlightedBarangay === brgy.name;
            const isSelectedBrgy = selectedLocation?.barangay === brgy.name;

            return (
              <g key={brgy.id} transform={`translate(${pos.x}, ${pos.y})`}>
                {mode === 'analytics' && count > 0 && (
                  <circle
                    r={14 + count * 7}
                    fill={isHighlighted ? '#dc2626' : '#0284c7'}
                    opacity={isHighlighted ? 0.28 : 0.16}
                    stroke={isHighlighted ? '#b91c1c' : '#0369a1'}
                    strokeWidth={isHighlighted ? 2 : 1}
                  />
                )}
                <circle
                  r={isSelectedBrgy || isHighlighted ? 6 : 4}
                  fill={isSelectedBrgy ? '#0c3b6e' : '#ffffff'}
                  stroke={isHighlighted ? '#dc2626' : '#334155'}
                  strokeWidth="1.8"
                />
                <text
                  x="0"
                  y="-9"
                  fill="#0f172a"
                  fontSize="10"
                  fontWeight={isSelectedBrgy || isHighlighted ? '800' : '600'}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinejoin="round"
                >
                  {brgy.name.replace('Brgy. ', '')}
                  {mode === 'analytics' && count > 0 ? ` (${count})` : ''}
                </text>
              </g>
            );
          })}

          {showMultiMarkers &&
            concerns.map((c) => {
              if (!c.location?.lat || !c.location?.lng) return null;
              const pos = latLngToSvg(c.location.lat, c.location.lng);
              const color = getCategoryColor(c.category);
              const isSelected = c.id === selectedConcernId;
              return (
                <g
                  key={c.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectConcern?.(c);
                  }}
                >
                  {isSelected && (
                    <circle
                      r="15"
                      fill="none"
                      stroke="#0c3b6e"
                      strokeWidth="2.5"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle
                    r={isSelected ? 8.5 : 6.5}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <title>{`${c.referenceNumber} • ${c.category} (${c.status}) — ${c.location.barangay}`}</title>
                </g>
              );
            })}

          {!showMultiMarkers && selectedSvgPin && (
            <g transform={`translate(${selectedSvgPin.x}, ${selectedSvgPin.y})`}>
              <circle r="18" fill="#dc2626" opacity="0.2" />
              <circle r="9" fill="#dc2626" opacity="0.35" />
              <path
                d="M0 0 C-7 -10 -12 -17 -12 -24 A12 12 0 1 1 12 -24 C12 -17 7 -10 0 0 Z"
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <circle cx="0" cy="-24" r="4.5" fill="#ffffff" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
