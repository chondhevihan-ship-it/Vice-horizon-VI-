import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Crosshair,
  Flag,
  LocateFixed,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import { GameHudSnapshot, MapPoi, Vec2 } from '../types/game';
import {
  ARMY_BASE_BOUNDS,
  BRIDGE_Z_LINES,
  DISTRICTS,
  EAST_BRIDGE_Z_LINES,
  GRASSRIVERS_BAYOUS,
  HELIPADS,
  LAKE_LEONIDA,
  LEONIDA_KEYS_ISLANDS,
  MAP_HALF_SPAN,
  MAP_POIS,
  MARITIME_PORTS,
  NORTH_BRIDGE_Z_LINES,
  PROTAGONISTS,
  ROAD_X,
  ROAD_Z,
} from '../world/mapData';

interface FullMapModalProps {
  hud: GameHudSnapshot;
  onClose: () => void;
  onSetWaypoint: (pos: Vec2 | null) => void;
  onFastTravel: (x: number, z: number) => void;
  onStartMission: (missionId: string) => void;
}

export const FullMapModal: React.FC<FullMapModalProps> = ({
  hud,
  onClose,
  onSetWaypoint,
  onFastTravel,
  onStartMission,
}) => {
  const [zoom, setZoom] = useState(1.1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const mapViewportRef = useRef<HTMLDivElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragPointerIdRef = useRef<number | null>(null);
  const dragOriginRef = useRef({ x: 0, y: 0 });
  const downClientRef = useRef({ x: 0, y: 0 });
  const lastPinchDistRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const [selectedPoi, setSelectedPoi] = useState<MapPoi | null>(MAP_POIS[0]);
  const [filterType, setFilterType] = useState<'all' | MapPoi['type']>('all');

  const clampPan = (nx: number, ny: number, zVal: number) => {
    const maxPan = 540 * zVal;
    return {
      x: Math.max(-maxPan, Math.min(maxPan, nx)),
      y: Math.max(-maxPan, Math.min(maxPan, ny)),
    };
  };

  const nudgePan = (dx: number, dy: number) => {
    setPan((prev) => clampPan(prev.x + dx, prev.y + dy, zoom));
  };

  const centerOnPlayer = () => {
    const vp = mapViewportRef.current;
    const svgEl = vp?.querySelector('svg');
    const size = svgEl ? svgEl.getBoundingClientRect().width / zoom : 600;
    const normX = hud.playerPos.x / MAP_HALF_SPAN; // -1..1
    const normZ = hud.playerPos.z / MAP_HALF_SPAN; // -1..1
    const nextZoom = Math.max(zoom, 1.8);
    setZoom(nextZoom);
    setPan(clampPan(-normX * (size * 0.5) * nextZoom, -normZ * (size * 0.5) * nextZoom, nextZoom));
  };

  // Keyboard Arrow / WASD Map Movement
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const step = 48;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        setPan((prev) => clampPan(prev.x + step, prev.y, zoom));
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        setPan((prev) => clampPan(prev.x - step, prev.y, zoom));
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setPan((prev) => clampPan(prev.x, prev.y + step, zoom));
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setPan((prev) => clampPan(prev.x, prev.y - step, zoom));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoom]);

  const visiblePois = useMemo(
    () =>
      MAP_POIS.filter((p) => {
        if (filterType !== 'all' && p.type !== filterType) return false;
        if (p.missionId && hud.completedMissionIds.includes(p.missionId)) return false;
        return true;
      }),
    [filterType, hud.completedMissionIds],
  );

  // Map SVG coordinate space: -MAP_HALF_SPAN..MAP_HALF_SPAN -> 0..1000
  const toSvg = (val: number) => ((val + MAP_HALF_SPAN) / (MAP_HALF_SPAN * 2)) * 1000;
  const fromSvg = (svgVal: number) => (svgVal / 1000) * (MAP_HALF_SPAN * 2) - MAP_HALF_SPAN;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 1000;
    const ny = ((e.clientY - rect.top) / rect.height) * 1000;
    const worldX = Math.round(fromSvg(nx));
    const worldZ = Math.round(fromSvg(ny));
    onSetWaypoint({ x: worldX, z: worldZ });
  };

  const getPoiColor = (type: MapPoi['type']) => {
    switch (type) {
      case 'mission':
        return '#fbbf24';
      case 'safehouse':
        return '#38bdf8';
      case 'stunt':
        return '#f97316';
      case 'dock':
        return '#22d3ee';
      case 'military':
        return '#84cc16';
      case 'airfield':
        return '#38bdf8';
      case 'helipad':
        return '#34d399';
      case 'building':
        return '#22c55e';
      case 'station':
        return '#eab308';
      default:
        return '#e2e8f0';
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060913]/95 p-2 sm:p-4 md:p-8">
      <div className="flex h-full w-full max-w-7xl flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0b1120] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-b border-slate-800 px-3.5 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Compass className="h-5 w-5 shrink-0 text-rose-400" />
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm sm:text-lg font-bold tracking-wide text-white">
                State of Leonida · Interactive Satellite Map
              </h2>
              <p className="hidden sm:block text-xs text-slate-400">
                Drag, Arrow Keys, or D-Pad to move map · Pinch/Scroll to zoom · Tap map to set GPS waypoint
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                const nz = Math.max(0.75, Number((zoom - 0.25).toFixed(2)));
                setZoom(nz);
                setPan((prev) => clampPan(prev.x, prev.y, nz));
              }}
              className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              -
            </button>
            <span className="font-mono-tabular text-xs text-slate-300 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                const nz = Math.min(4.5, Number((zoom + 0.35).toFixed(2)));
                setZoom(nz);
                setPan((prev) => clampPan(prev.x, prev.y, nz));
              }}
              className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              +
            </button>
            <button
              type="button"
              onClick={centerOnPlayer}
              title="Center Map on Player"
              className="min-h-[40px] flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <LocateFixed className="h-4 w-4 text-sky-400" />
              <span className="hidden sm:inline">Me</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPan({ x: 0, y: 0 });
                setZoom(1);
              }}
              className="min-h-[40px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Full
            </button>
            {hud.waypoint && (
              <button
                type="button"
                onClick={() => onSetWaypoint(null)}
                className="ml-1 min-h-[40px] rounded-lg border border-fuchsia-500/40 bg-fuchsia-950/60 px-2.5 py-1.5 text-xs font-medium text-fuchsia-200 hover:bg-fuchsia-900/70"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="ml-1 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-500 px-3 sm:px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
            >
              <X className="h-4 w-4" />
              <span>Resume</span>
            </button>
          </div>
        </div>

        {/* Main Split: Satellite Map + POI Sidebar */}
        <div className="grid flex-1 min-h-0 grid-cols-1 grid-rows-[1fr_minmax(190px,38dvh)] lg:grid-rows-1 lg:grid-cols-[1fr_340px]">
          {/* Interactive Movable Map Canvas */}
          <div
            ref={mapViewportRef}
            className="relative overflow-hidden bg-[#07182d] cursor-grab active:cursor-grabbing touch-none"
            onWheel={(e) => {
              e.preventDefault();
              const nz = Math.min(4.5, Math.max(0.75, Number((zoom - e.deltaY * 0.0012).toFixed(2))));
              setZoom(nz);
              setPan((prev) => clampPan(prev.x, prev.y, nz));
            }}
            onPointerDown={(e) => {
              activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              if (activePointersRef.current.size === 1) {
                dragPointerIdRef.current = e.pointerId;
                dragOriginRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
                downClientRef.current = { x: e.clientX, y: e.clientY };
                lastPinchDistRef.current = null;
                didDragRef.current = false;
              } else if (activePointersRef.current.size === 2) {
                const pts = Array.from(activePointersRef.current.values());
                lastPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
                dragPointerIdRef.current = null;
                didDragRef.current = true;
              }
            }}
            onPointerMove={(e) => {
              if (!activePointersRef.current.has(e.pointerId)) return;
              activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

              // Two-finger pinch zoom
              if (activePointersRef.current.size >= 2) {
                const pts = Array.from(activePointersRef.current.values());
                const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
                if (lastPinchDistRef.current !== null && lastPinchDistRef.current > 8) {
                  const delta = dist - lastPinchDistRef.current;
                  setZoom((z) => {
                    const nz = Math.min(4.5, Math.max(0.75, Number((z + delta * 0.005).toFixed(2))));
                    setPan((prev) => clampPan(prev.x, prev.y, nz));
                    return nz;
                  });
                }
                lastPinchDistRef.current = dist;
                return;
              }

              if (dragPointerIdRef.current !== e.pointerId) return;
              const moved = Math.hypot(
                e.clientX - downClientRef.current.x,
                e.clientY - downClientRef.current.y,
              );
              if (moved > 6) {
                didDragRef.current = true;
                setPan(
                  clampPan(
                    e.clientX - dragOriginRef.current.x,
                    e.clientY - dragOriginRef.current.y,
                    zoom,
                  ),
                );
              }
            }}
            onPointerUp={(e) => {
              activePointersRef.current.delete(e.pointerId);
              lastPinchDistRef.current = null;
              if (activePointersRef.current.size === 1) {
                const [remId, pos] = Array.from(activePointersRef.current.entries())[0];
                dragPointerIdRef.current = remId;
                dragOriginRef.current = { x: pos.x - pan.x, y: pos.y - pan.y };
              } else if (activePointersRef.current.size === 0) {
                dragPointerIdRef.current = null;
              }
            }}
            onPointerCancel={(e) => {
              activePointersRef.current.delete(e.pointerId);
              if (dragPointerIdRef.current === e.pointerId) {
                dragPointerIdRef.current = null;
              }
            }}
          >
            <div
              className="flex h-full w-full items-center justify-center transition-transform duration-75"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
            >
              <svg
                viewBox="0 0 1000 1000"
                className="h-[min(48dvh,88vw,720px)] w-[min(48dvh,88vw,720px)] lg:h-[min(80dvh,760px)] lg:w-[min(80dvh,760px)] select-none"
                onClick={handleSvgClick}
              >
                {/* Atlantic, Gulf of Leonida & Keys Coral Sea */}
                <rect x="0" y="0" width="1000" height="1000" fill="#082038" />

                {/* North Leonida, Mount Kalaga & Ambrosia */}
                <rect
                  x={toSvg(-1150)}
                  y={toSvg(-2060)}
                  width={toSvg(145) - toSvg(-1150)}
                  height={toSvg(-1240) - toSvg(-2060)}
                  rx="10"
                  fill="#192c21"
                  stroke="#22c55e"
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                />

                {/* Mount Kalaga Mountain Peak Contours */}
                {[
                  { x: -840, z: -1955, r: 108 },
                  { x: -380, z: -1968, r: 122 },
                  { x: -15, z: -1945, r: 94 },
                ].map((pk, idx) => (
                  <g key={`pk_${idx}`}>
                    <circle
                      cx={toSvg(pk.x)}
                      cy={toSvg(pk.z)}
                      r={(pk.r / (MAP_HALF_SPAN * 2)) * 1000}
                      fill="#233d2c"
                      stroke="#4ade80"
                      strokeOpacity="0.25"
                      strokeWidth="1"
                    />
                    <circle
                      cx={toSvg(pk.x)}
                      cy={toSvg(pk.z)}
                      r={(pk.r * 0.55 / (MAP_HALF_SPAN * 2)) * 1000}
                      fill="#374151"
                    />
                  </g>
                ))}

                {/* Port Gellhorn Gulf Coast City */}
                <rect
                  x={toSvg(-1980)}
                  y={toSvg(-1860)}
                  width={toSvg(-1150) - toSvg(-1980)}
                  height={toSvg(-900) - toSvg(-1860)}
                  rx="8"
                  fill="#1d2436"
                  stroke="#f59e0b"
                  strokeOpacity="0.3"
                  strokeWidth="1.5"
                />
                {/* Port Gellhorn Airstrip & Gulf Pier */}
                <rect
                  x={toSvg(-1765)}
                  y={toSvg(-1356)}
                  width={toSvg(-1475) - toSvg(-1765)}
                  height={toSvg(-1324) - toSvg(-1356)}
                  fill="#334155"
                />
                <rect
                  x={toSvg(-2070)}
                  y={toSvg(-1492)}
                  width={toSvg(-1975) - toSvg(-2070)}
                  height={toSvg(-1468) - toSvg(-1492)}
                  fill="#9a6e4b"
                />

                {/* Grassrivers West & Southwest Wetlands */}
                <rect
                  x={toSvg(-1920)}
                  y={toSvg(-900)}
                  width={toSvg(-720) - toSvg(-1920)}
                  height={toSvg(720) - toSvg(-900)}
                  rx="10"
                  fill="#182e20"
                  stroke="#22c55e"
                  strokeOpacity="0.3"
                  strokeWidth="1.5"
                />

                {/* Inland Lake Leonida & Grassrivers Bayous Water Cutouts */}
                <ellipse
                  cx={toSvg(LAKE_LEONIDA.cx)}
                  cy={toSvg(LAKE_LEONIDA.cz)}
                  rx={(LAKE_LEONIDA.rx / (MAP_HALF_SPAN * 2)) * 1000}
                  ry={(LAKE_LEONIDA.rz / (MAP_HALF_SPAN * 2)) * 1000}
                  fill="#082038"
                  stroke="#0ea5e9"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
                {GRASSRIVERS_BAYOUS.map((b, idx) => (
                  <ellipse
                    key={`bayou_${idx}`}
                    cx={toSvg(b.cx)}
                    cy={toSvg(b.cz)}
                    rx={(b.rx / (MAP_HALF_SPAN * 2)) * 1000}
                    ry={(b.rz / (MAP_HALF_SPAN * 2)) * 1000}
                    fill="#082038"
                    stroke="#0284c7"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                ))}

                {/* Mainland Core + Vice Intl Airport */}
                <rect
                  x={toSvg(-720)}
                  y={toSvg(-1240)}
                  width={toSvg(145) - toSvg(-720)}
                  height={toSvg(1250) - toSvg(-1240)}
                  rx="6"
                  fill="#172033"
                  stroke="#334155"
                  strokeWidth="1.5"
                />

                {/* Fort Leonida Army Base Compound */}
                <rect
                  x={toSvg(ARMY_BASE_BOUNDS.minX)}
                  y={toSvg(ARMY_BASE_BOUNDS.minZ)}
                  width={toSvg(ARMY_BASE_BOUNDS.maxX) - toSvg(ARMY_BASE_BOUNDS.minX)}
                  height={toSvg(ARMY_BASE_BOUNDS.maxZ) - toSvg(ARMY_BASE_BOUNDS.minZ)}
                  rx="3"
                  fill="#232c1d"
                  stroke="#84cc16"
                  strokeWidth="2"
                  strokeDasharray="5 3"
                />
                <rect
                  x={toSvg(-700)}
                  y={toSvg(-573)}
                  width={toSvg(-410) - toSvg(-700)}
                  height={toSvg(-547) - toSvg(-573)}
                  fill="#334155"
                />

                {/* Executive Airfield Runway */}
                <rect
                  x={toSvg(-272)}
                  y={toSvg(-635)}
                  width={toSvg(-248) - toSvg(-272)}
                  height={toSvg(-485) - toSvg(-635)}
                  fill="#334155"
                />

                {/* Vice International Airport Tarmac & Dual Runways */}
                <rect
                  x={toSvg(-660)}
                  y={toSvg(760)}
                  width={toSvg(100) - toSvg(-660)}
                  height={toSvg(1210) - toSvg(760)}
                  rx="5"
                  fill="#1e293b"
                  stroke="#38bdf8"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                />
                <rect
                  x={toSvg(-640)}
                  y={toSvg(901)}
                  width={toSvg(80) - toSvg(-640)}
                  height={toSvg(939) - toSvg(901)}
                  fill="#334155"
                />
                <rect
                  x={toSvg(-640)}
                  y={toSvg(1101)}
                  width={toSvg(80) - toSvg(-640)}
                  height={toSvg(1139) - toSvg(1101)}
                  fill="#334155"
                />

                {/* Starfish Island & Venetian North Islands */}
                <rect
                  x={toSvg(195)}
                  y={toSvg(-155)}
                  width={toSvg(345) - toSvg(195)}
                  height={toSvg(205) - toSvg(-155)}
                  rx="8"
                  fill="#1b312a"
                  stroke="#34d399"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                {[-520, -900].map((vz) => (
                  <rect
                    key={`ven_${vz}`}
                    x={toSvg(205)}
                    y={toSvg(vz)}
                    width={toSvg(335) - toSvg(205)}
                    height={toSvg(vz + 120) - toSvg(vz)}
                    rx="6"
                    fill="#1b312a"
                  />
                ))}

                {/* Ocean Beach + North Coral Keys + Cape Vice Peninsula */}
                <rect
                  x={toSvg(395)}
                  y={toSvg(-1840)}
                  width={toSvg(605) - toSvg(395)}
                  height={toSvg(1220) - toSvg(-1840)}
                  rx="5"
                  fill="#192338"
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                <rect
                  x={toSvg(605)}
                  y={toSvg(-1840)}
                  width={toSvg(680) - toSvg(605)}
                  height={toSvg(1220) - toSvg(-1840)}
                  rx="3"
                  fill="#8c7552"
                />
                {/* Vice Pier */}
                <rect
                  x={toSvg(675)}
                  y={toSvg(128)}
                  width={toSvg(735) - toSvg(675)}
                  height={toSvg(152) - toSvg(128)}
                  fill="#9a6e4b"
                />

                {/* Emerald Key Barrier Island */}
                <rect
                  x={toSvg(830)}
                  y={toSvg(-560)}
                  width={toSvg(1140) - toSvg(830)}
                  height={toSvg(560) - toSvg(-560)}
                  rx="7"
                  fill="#192e2b"
                  stroke="#2dd4bf"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                <rect
                  x={toSvg(1140)}
                  y={toSvg(-560)}
                  width={toSvg(1200) - toSvg(1140)}
                  height={toSvg(560) - toSvg(-560)}
                  rx="3"
                  fill="#8c7552"
                />
                <rect
                  x={toSvg(1195)}
                  y={toSvg(128)}
                  width={toSvg(1265) - toSvg(1195)}
                  height={toSvg(152) - toSvg(128)}
                  fill="#9a6e4b"
                />

                {/* Leonida Keys Islands (Key Largo, Marathon Key, Key West) */}
                {LEONIDA_KEYS_ISLANDS.map((isl) => (
                  <g key={isl.id}>
                    <rect
                      x={toSvg(isl.minX)}
                      y={toSvg(isl.minZ)}
                      width={toSvg(isl.maxX) - toSvg(isl.minX)}
                      height={toSvg(isl.maxZ) - toSvg(isl.minZ)}
                      rx="8"
                      fill="#1a2f2c"
                      stroke="#22d3ee"
                      strokeOpacity="0.4"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={toSvg(isl.minX)}
                      y={toSvg(isl.maxZ - 32)}
                      width={toSvg(isl.maxX) - toSvg(isl.minX)}
                      height={toSvg(isl.maxZ) - toSvg(isl.maxZ - 32)}
                      rx="3"
                      fill="#8c7552"
                    />
                  </g>
                ))}
                {/* Key West Runway & Sunset Pier */}
                <rect
                  x={toSvg(-1760)}
                  y={toSvg(1909)}
                  width={toSvg(-1400) - toSvg(-1760)}
                  height={toSvg(1941) - toSvg(1909)}
                  fill="#334155"
                />
                <rect
                  x={toSvg(-1950)}
                  y={toSvg(1848)}
                  width={toSvg(-1855) - toSvg(-1950)}
                  height={toSvg(1872) - toSvg(1848)}
                  fill="#9a6e4b"
                />

                {/* District Labels */}
                {DISTRICTS.map((d) => (
                  <text
                    key={d.id}
                    x={toSvg((d.minX + d.maxX) * 0.5)}
                    y={toSvg((d.minZ + d.maxZ) * 0.5)}
                    textAnchor="middle"
                    fill={d.colorHex}
                    fillOpacity="0.58"
                    fontSize="11.5"
                    fontWeight="700"
                    className="font-display pointer-events-none"
                  >
                    {d.name.toUpperCase()}
                  </text>
                ))}
                <text
                  x={toSvg(LAKE_LEONIDA.cx)}
                  y={toSvg(LAKE_LEONIDA.cz)}
                  textAnchor="middle"
                  fill="#38bdf8"
                  fillOpacity="0.65"
                  fontSize="11"
                  fontWeight="700"
                  className="font-display pointer-events-none"
                >
                  LAKE LEONIDA
                </text>

                {/* Road Grid & Bridges */}
                <g stroke="#475569" strokeWidth="4.2" strokeLinecap="round">
                  {ROAD_X.map((rx) => {
                    const yMin =
                      rx <= -960
                        ? -1820
                        : rx >= -760 && rx <= -360
                          ? -1060
                          : rx === -160 || rx === 40
                            ? -1820
                            : rx === 440 || rx === 560
                              ? -1820
                              : -500;
                    const yMax =
                      rx <= -960
                        ? 520
                        : rx >= -760 && rx <= 40
                          ? 1020
                          : rx === 440 || rx === 560
                            ? 1100
                            : 540;
                    return (
                      <line
                        key={`rx_${rx}`}
                        x1={toSvg(rx)}
                        y1={toSvg(yMin)}
                        x2={toSvg(rx)}
                        y2={toSvg(yMax)}
                      />
                    );
                  })}
                  {ROAD_Z.map((rz) => {
                    if (rz === -1820) {
                      return (
                        <g key={`rz_${rz}`}>
                          <line x1={toSvg(-1800)} y1={toSvg(rz)} x2={toSvg(140)} y2={toSvg(rz)} />
                          <line x1={toSvg(405)} y1={toSvg(rz)} x2={toSvg(600)} y2={toSvg(rz)} />
                          <line x1={toSvg(140)} y1={toSvg(rz)} x2={toSvg(405)} y2={toSvg(rz)} stroke="#94a3b8" strokeWidth="5" />
                        </g>
                      );
                    }
                    if (rz === -1480) {
                      return (
                        <g key={`rz_${rz}`}>
                          <line x1={toSvg(-1900)} y1={toSvg(rz)} x2={toSvg(-960)} y2={toSvg(rz)} />
                          <line x1={toSvg(-160)} y1={toSvg(rz)} x2={toSvg(140)} y2={toSvg(rz)} />
                          <line x1={toSvg(405)} y1={toSvg(rz)} x2={toSvg(600)} y2={toSvg(rz)} />
                          <line x1={toSvg(140)} y1={toSvg(rz)} x2={toSvg(405)} y2={toSvg(rz)} stroke="#94a3b8" strokeWidth="5" />
                        </g>
                      );
                    }
                    if (rz === -1060) {
                      return (
                        <g key={`rz_${rz}`}>
                          <line x1={toSvg(-1800)} y1={toSvg(rz)} x2={toSvg(140)} y2={toSvg(rz)} />
                          <line x1={toSvg(405)} y1={toSvg(rz)} x2={toSvg(600)} y2={toSvg(rz)} />
                        </g>
                      );
                    }
                    if (rz === -840) {
                      return (
                        <g key={`rz_${rz}`}>
                          <line x1={toSvg(-1220)} y1={toSvg(rz)} x2={toSvg(140)} y2={toSvg(rz)} />
                          <line x1={toSvg(405)} y1={toSvg(rz)} x2={toSvg(600)} y2={toSvg(rz)} />
                          <line x1={toSvg(140)} y1={toSvg(rz)} x2={toSvg(405)} y2={toSvg(rz)} stroke="#94a3b8" strokeWidth="5" />
                        </g>
                      );
                    }
                    if (rz >= -460 && rz <= 520) {
                      return (
                        <g key={`rz_${rz}`}>
                          <line x1={toSvg(-1800)} y1={toSvg(rz)} x2={toSvg(140)} y2={toSvg(rz)} />
                          <line x1={toSvg(405)} y1={toSvg(rz)} x2={toSvg(600)} y2={toSvg(rz)} />
                          <line x1={toSvg(840)} y1={toSvg(rz)} x2={toSvg(1130)} y2={toSvg(rz)} />
                          {(BRIDGE_Z_LINES.includes(rz) || NORTH_BRIDGE_Z_LINES.includes(rz)) && (
                            <line x1={toSvg(140)} y1={toSvg(rz)} x2={toSvg(405)} y2={toSvg(rz)} stroke="#94a3b8" strokeWidth="5" />
                          )}
                          {EAST_BRIDGE_Z_LINES.includes(rz) && (
                            <line x1={toSvg(560)} y1={toSvg(rz)} x2={toSvg(900)} y2={toSvg(rz)} stroke="#94a3b8" strokeWidth="5" />
                          )}
                        </g>
                      );
                    }
                    if (rz === 740 || rz === 1020) {
                      return (
                        <g key={`rz_${rz}`}>
                          <line x1={toSvg(-740)} y1={toSvg(rz)} x2={toSvg(140)} y2={toSvg(rz)} />
                          <line x1={toSvg(405)} y1={toSvg(rz)} x2={toSvg(600)} y2={toSvg(rz)} />
                        </g>
                      );
                    }
                    return null;
                  })}

                  {/* Overseas Highway & Leonida Keys Bridges */}
                  <line x1={toSvg(440)} y1={toSvg(1100)} x2={toSvg(440)} y2={toSvg(1480)} stroke="#94a3b8" strokeWidth="5" />
                  <line x1={toSvg(220)} y1={toSvg(1480)} x2={toSvg(440)} y2={toSvg(1480)} stroke="#94a3b8" strokeWidth="5" />
                  <line x1={toSvg(-370)} y1={toSvg(1480)} x2={toSvg(220)} y2={toSvg(1480)} />
                  <line x1={toSvg(-360)} y1={toSvg(1480)} x2={toSvg(-360)} y2={toSvg(1680)} stroke="#94a3b8" strokeWidth="5" />
                  <line x1={toSvg(-580)} y1={toSvg(1680)} x2={toSvg(-360)} y2={toSvg(1680)} stroke="#94a3b8" strokeWidth="5" />
                  <line x1={toSvg(-980)} y1={toSvg(1680)} x2={toSvg(-580)} y2={toSvg(1680)} />
                  <line x1={toSvg(-960)} y1={toSvg(1680)} x2={toSvg(-960)} y2={toSvg(1860)} stroke="#94a3b8" strokeWidth="5" />
                  <line x1={toSvg(-1220)} y1={toSvg(1860)} x2={toSvg(-960)} y2={toSvg(1860)} stroke="#94a3b8" strokeWidth="5" />
                  <line x1={toSvg(-1820)} y1={toSvg(1860)} x2={toSvg(-1220)} y2={toSvg(1860)} />
                </g>

                {/* Maritime Ports Dock Markers */}
                {MARITIME_PORTS.map((port) => (
                  <g key={port.id} className="pointer-events-none">
                    <rect
                      x={toSvg(port.dockX - 30)}
                      y={toSvg(port.dockZ - 16)}
                      width={toSvg(port.dockX + 30) - toSvg(port.dockX - 30)}
                      height={toSvg(port.dockZ + 16) - toSvg(port.dockZ - 16)}
                      fill="#94a3b8"
                      stroke="#22d3ee"
                      strokeWidth="1.2"
                    />
                  </g>
                ))}

                {/* Helipad H Markers */}
                {HELIPADS.map((pad) => (
                  <g
                    key={pad.id}
                    transform={`translate(${toSvg(pad.x)}, ${toSvg(pad.z)})`}
                    className="pointer-events-none"
                  >
                    <circle
                      r="9"
                      fill="#0f172a"
                      stroke={pad.military ? '#84cc16' : '#facc15'}
                      strokeWidth="2"
                    />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      fill={pad.military ? '#84cc16' : '#facc15'}
                      fontSize="10"
                      fontWeight="800"
                    >
                      H
                    </text>
                  </g>
                ))}

                {/* GPS Route */}
                {hud.gpsRoute.length > 1 && (
                  <polyline
                    points={hud.gpsRoute.map((pt) => `${toSvg(pt.x)},${toSvg(pt.z)}`).join(' ')}
                    fill="none"
                    stroke="#d946ef"
                    strokeWidth="6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {/* POIs */}
                {visiblePois.map((poi) => {
                  const isSel = selectedPoi?.id === poi.id;
                  const col = getPoiColor(poi.type);
                  return (
                    <g
                      key={poi.id}
                      transform={`translate(${toSvg(poi.x)}, ${toSvg(poi.z)})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPoi(poi);
                      }}
                    >
                      {isSel && (
                        <circle r="18" fill="none" stroke="#ffffff" strokeWidth="2.5" />
                      )}
                      <circle r="10" fill={col} stroke="#0f172a" strokeWidth="3" />
                      <text
                        y="-14"
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {poi.title}
                      </text>
                    </g>
                  );
                })}

                {/* Custom Waypoint */}
                {hud.waypoint && (
                  <g transform={`translate(${toSvg(hud.waypoint.x)}, ${toSvg(hud.waypoint.z)})`}>
                    <circle r="13" fill="none" stroke="#e879f9" strokeWidth="3" />
                    <circle r="6" fill="#e879f9" />
                  </g>
                )}

                {/* Active Career Job Destination */}
                {hud.activeJob && (() => {
                  const st =
                    hud.activeJob.phase === 'pickup'
                      ? hud.activeJob.pickupStation
                      : hud.activeJob.dropoffStation;
                  return (
                    <g transform={`translate(${toSvg(st.x)}, ${toSvg(st.z)})`}>
                      <circle r="15" fill="none" stroke="#facc15" strokeWidth="3" />
                      <circle r="7" fill="#facc15" />
                      <text
                        y="-18"
                        textAnchor="middle"
                        fill="#fde047"
                        fontSize="11"
                        fontWeight="800"
                      >
                        {hud.activeJob.career.toUpperCase()} STOP
                      </text>
                    </g>
                  );
                })()}

                {/* Both Protagonist Locations */}
                {(['lucia', 'jason'] as const).map((id) => {
                  const pr = hud.protagonists[id];
                  const isActive = hud.activeProtagonist === id;
                  return (
                    <g
                      key={id}
                      transform={`translate(${toSvg(pr.x)}, ${toSvg(pr.z)})`}
                      className="pointer-events-none"
                    >
                      <circle
                        r={isActive ? 12 : 9}
                        fill={PROTAGONISTS[id].accentHex}
                        stroke="#ffffff"
                        strokeWidth="3"
                      />
                      <text
                        y="24"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="12"
                        fontWeight="700"
                      >
                        {PROTAGONISTS[id].firstName}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* On-Screen Directional Map Pan D-Pad */}
            <div
              className="absolute bottom-3 left-3 z-10 grid grid-cols-3 gap-1 rounded-xl border border-slate-700/90 bg-[#080d1a]/90 p-1.5 shadow-xl"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div />
              <button
                type="button"
                aria-label="Pan Map North"
                onClick={() => nudgePan(0, 65)}
                className="flex h-8 w-8 items-center justify-center rounded bg-slate-800 text-slate-200 hover:bg-slate-700 active:bg-rose-500"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Pan Map West"
                onClick={() => nudgePan(65, 0)}
                className="flex h-8 w-8 items-center justify-center rounded bg-slate-800 text-slate-200 hover:bg-slate-700 active:bg-rose-500"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Center on Player"
                onClick={centerOnPlayer}
                className="flex h-8 w-8 items-center justify-center rounded bg-slate-900 text-sky-400 hover:bg-slate-800"
              >
                <LocateFixed className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Pan Map East"
                onClick={() => nudgePan(-65, 0)}
                className="flex h-8 w-8 items-center justify-center rounded bg-slate-800 text-slate-200 hover:bg-slate-700 active:bg-rose-500"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Pan Map South"
                onClick={() => nudgePan(0, -65)}
                className="flex h-8 w-8 items-center justify-center rounded bg-slate-800 text-slate-200 hover:bg-slate-700 active:bg-rose-500"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <div />
            </div>
          </div>

          {/* Right POI & GPS Inspector */}
          <div className="flex flex-col border-l border-slate-800 bg-[#0d1425] min-h-0">
            <div className="border-b border-slate-800 p-3 sm:p-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'all',
                    'mission',
                    'military',
                    'building',
                    'station',
                    'airfield',
                    'helipad',
                    'safehouse',
                    'garage',
                    'stunt',
                    'dock',
                  ] as const
                ).map((ft) => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => setFilterType(ft)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                      filterType === ft
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {ft}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
              {visiblePois.map((poi) => {
                const active = selectedPoi?.id === poi.id;
                return (
                  <button
                    key={poi.id}
                    type="button"
                    onClick={() => setSelectedPoi(poi)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                      active ? 'bg-slate-800/80' : 'hover:bg-slate-900/70'
                    }`}
                  >
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: getPoiColor(poi.type) }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">{poi.title}</div>
                      <div className="truncate text-xs text-slate-400">{poi.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedPoi && (
              <div className="border-t border-slate-800 bg-slate-900/90 p-4 space-y-3">
                <div>
                  <div className="text-sm font-semibold text-white">{selectedPoi.title}</div>
                  <div className="text-xs text-slate-400">
                    {selectedPoi.subtitle} · ({Math.round(selectedPoi.x)}, {Math.round(selectedPoi.z)})
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSetWaypoint({ x: selectedPoi.x, z: selectedPoi.z })}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-fuchsia-600 px-3 py-2 text-xs font-semibold text-white hover:bg-fuchsia-500"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Set GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onFastTravel(selectedPoi.x, selectedPoi.z);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    Fast Travel
                  </button>
                </div>
                {selectedPoi.missionId && (
                  <button
                    type="button"
                    onClick={() => {
                      onStartMission(selectedPoi.missionId!);
                      onClose();
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Launch Mission Now
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
