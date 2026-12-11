import React, { useEffect, useRef } from 'react';
import { GameHudSnapshot } from '../types/game';
import {
  ARMY_BASE_BOUNDS,
  BRIDGE_Z_LINES,
  EAST_BRIDGE_Z_LINES,
  GRASSRIVERS_BAYOUS,
  HELIPADS,
  LAKE_LEONIDA,
  LEONIDA_KEYS_ISLANDS,
  MARITIME_PORTS,
  NORTH_BRIDGE_Z_LINES,
  ROAD_X,
  ROAD_Z,
} from '../world/mapData';

interface MinimapProps {
  hud: GameHudSnapshot;
  compact?: boolean;
  onOpenFullMap: () => void;
}

export const Minimap: React.FC<MinimapProps> = ({ hud, compact = false, onOpenFullMap }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const p = hud.protagonists[hud.activeProtagonist];

  const widthPx = compact ? 138 : 224;
  const heightPx = compact ? 86 : 138;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const scale = compact ? 0.18 : 0.26;

    // Ocean Water Backdrop
    ctx.fillStyle = '#0c233c';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.55);
    ctx.rotate(hud.cameraYaw - Math.PI);
    ctx.translate(-hud.playerPos.x * scale, -hud.playerPos.z * scale);

    // Landmasses
    // North Leonida + Mount Kalaga
    ctx.fillStyle = '#192c21';
    ctx.fillRect(-1150 * scale, -2060 * scale, 1295 * scale, 820 * scale);
    // Port Gellhorn
    ctx.fillStyle = '#1d2436';
    ctx.fillRect(-1980 * scale, -1860 * scale, 830 * scale, 960 * scale);
    // Grassrivers
    ctx.fillStyle = '#182e20';
    ctx.fillRect(-1920 * scale, -900 * scale, 1200 * scale, 1620 * scale);
    // Mainland Core + Vice Intl Airport
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-720 * scale, -1240 * scale, 865 * scale, 2490 * scale);

    // Lake Leonida & Grassrivers Bayous cutouts
    ctx.fillStyle = '#0c233c';
    ctx.beginPath();
    ctx.ellipse(
      LAKE_LEONIDA.cx * scale,
      LAKE_LEONIDA.cz * scale,
      LAKE_LEONIDA.rx * scale,
      LAKE_LEONIDA.rz * scale,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    for (const b of GRASSRIVERS_BAYOUS) {
      ctx.beginPath();
      ctx.ellipse(b.cx * scale, b.cz * scale, b.rx * scale, b.rz * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fort Leonida Army Base
    ctx.fillStyle = '#25311e';
    ctx.fillRect(
      ARMY_BASE_BOUNDS.minX * scale,
      ARMY_BASE_BOUNDS.minZ * scale,
      (ARMY_BASE_BOUNDS.maxX - ARMY_BASE_BOUNDS.minX) * scale,
      (ARMY_BASE_BOUNDS.maxZ - ARMY_BASE_BOUNDS.minZ) * scale,
    );
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      ARMY_BASE_BOUNDS.minX * scale,
      ARMY_BASE_BOUNDS.minZ * scale,
      (ARMY_BASE_BOUNDS.maxX - ARMY_BASE_BOUNDS.minX) * scale,
      (ARMY_BASE_BOUNDS.maxZ - ARMY_BASE_BOUNDS.minZ) * scale,
    );
    // Runways (Army, Executive, VCIA Dual, Port Gellhorn, Key West)
    ctx.fillStyle = '#334155';
    ctx.fillRect(-700 * scale, -573 * scale, 290 * scale, 26 * scale);
    ctx.fillRect(-272 * scale, -635 * scale, 24 * scale, 150 * scale);
    ctx.fillRect(-640 * scale, 901 * scale, 720 * scale, 38 * scale);
    ctx.fillRect(-640 * scale, 1101 * scale, 720 * scale, 38 * scale);
    ctx.fillRect(-1765 * scale, -1356 * scale, 290 * scale, 32 * scale);

    // Starfish + Venetian Islands
    ctx.fillStyle = '#1f352e';
    ctx.fillRect(195 * scale, -155 * scale, 150 * scale, 360 * scale);
    ctx.fillRect(205 * scale, -520 * scale, 130 * scale, 120 * scale);
    ctx.fillRect(205 * scale, -900 * scale, 130 * scale, 120 * scale);
    // Ocean Beach + Coral Keys + Cape Vice Strip
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(395 * scale, -1840 * scale, 210 * scale, 3060 * scale);
    ctx.fillStyle = '#6b5b43';
    ctx.fillRect(605 * scale, -1840 * scale, 75 * scale, 3060 * scale);
    // Emerald Key Island
    ctx.fillStyle = '#192e2b';
    ctx.fillRect(830 * scale, -560 * scale, 310 * scale, 1120 * scale);
    ctx.fillStyle = '#6b5b43';
    ctx.fillRect(1140 * scale, -560 * scale, 60 * scale, 1120 * scale);
    // Leonida Keys Islands
    for (const isl of LEONIDA_KEYS_ISLANDS) {
      ctx.fillStyle = '#1a2f2c';
      ctx.fillRect(
        isl.minX * scale,
        isl.minZ * scale,
        (isl.maxX - isl.minX) * scale,
        (isl.maxZ - isl.minZ) * scale,
      );
      ctx.fillStyle = '#6b5b43';
      ctx.fillRect(
        isl.minX * scale,
        (isl.maxZ - 32) * scale,
        (isl.maxX - isl.minX) * scale,
        32 * scale,
      );
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(-1760 * scale, 1909 * scale, 360 * scale, 32 * scale);

    for (const port of MARITIME_PORTS) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect((port.dockX - 30) * scale, (port.dockZ - 16) * scale, 60 * scale, 32 * scale);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1;
      ctx.strokeRect((port.dockX - 30) * scale, (port.dockZ - 16) * scale, 60 * scale, 32 * scale);
    }

    for (const pad of HELIPADS) {
      ctx.strokeStyle = pad.military ? '#84cc16' : '#facc15';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pad.x * scale, pad.z * scale, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Road Grid & Bridges
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(2.2, 22 * scale);
    const drawSeg = (x1: number, z1: number, x2: number, z2: number) => {
      ctx.beginPath();
      ctx.moveTo(x1 * scale, z1 * scale);
      ctx.lineTo(x2 * scale, z2 * scale);
      ctx.stroke();
    };
    for (const rx of ROAD_X) {
      const yMin =
        rx <= -960
          ? -1820
          : rx >= -760 && rx <= -360
            ? -1060
            : rx === -160 || rx === 40 || rx === 440 || rx === 560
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
      drawSeg(rx, yMin, rx, yMax);
    }
    for (const rz of ROAD_Z) {
      if (rz === -1820) {
        drawSeg(-1800, rz, 140, rz);
        drawSeg(405, rz, 600, rz);
        drawSeg(140, rz, 405, rz);
      } else if (rz === -1480) {
        drawSeg(-1900, rz, -960, rz);
        drawSeg(-160, rz, 140, rz);
        drawSeg(405, rz, 600, rz);
        drawSeg(140, rz, 405, rz);
      } else if (rz === -1060) {
        drawSeg(-1800, rz, 140, rz);
        drawSeg(405, rz, 600, rz);
      } else if (rz === -840) {
        drawSeg(-1220, rz, 140, rz);
        drawSeg(405, rz, 600, rz);
        drawSeg(140, rz, 405, rz);
      } else if (rz >= -460 && rz <= 520) {
        drawSeg(-1800, rz, 140, rz);
        drawSeg(405, rz, 600, rz);
        drawSeg(840, rz, 1130, rz);
        if (BRIDGE_Z_LINES.includes(rz) || NORTH_BRIDGE_Z_LINES.includes(rz)) {
          drawSeg(140, rz, 405, rz);
        }
        if (EAST_BRIDGE_Z_LINES.includes(rz)) {
          drawSeg(560, rz, 900, rz);
        }
      } else if (rz === 740 || rz === 1020) {
        drawSeg(-740, rz, 140, rz);
        drawSeg(405, rz, 600, rz);
      }
    }
    // Overseas Highway & Leonida Keys Bridges
    drawSeg(440, 1100, 440, 1480);
    drawSeg(-370, 1480, 440, 1480);
    drawSeg(-360, 1480, -360, 1680);
    drawSeg(-980, 1680, -360, 1680);
    drawSeg(-960, 1680, -960, 1860);
    drawSeg(-1820, 1860, -960, 1860);

    // GPS Route Line
    if (hud.gpsRoute.length > 1) {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = compact ? 3 : 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      hud.gpsRoute.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x * scale, pt.z * scale);
        else ctx.lineTo(pt.x * scale, pt.z * scale);
      });
      ctx.stroke();
    }

    // Entity Blips
    for (const b of hud.blips) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      const r =
        b.type === 'mission'
          ? compact
            ? 3.5
            : 4.5
          : b.type === 'partner'
            ? compact
              ? 3.2
              : 4.2
            : b.type === 'police'
              ? 3
              : b.type === 'building' || b.type === 'station'
                ? 2.8
                : 2.2;
      ctx.arc(b.x * scale, b.z * scale, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hud.activeMission) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(
        hud.activeMission.mission.targetX * scale,
        hud.activeMission.mission.targetZ * scale,
        compact ? 4.2 : 5.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    if (hud.activeJob) {
      const st =
        hud.activeJob.phase === 'pickup'
          ? hud.activeJob.pickupStation
          : hud.activeJob.dropoffStation;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(st.x * scale, st.z * scale, compact ? 5.2 : 6.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(st.x * scale, st.z * scale, compact ? 3.0 : 4.0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hud.waypoint) {
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(hud.waypoint.x * scale, hud.waypoint.z * scale, compact ? 4 : 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player Directional Arrow at Center (rotates relative to 360° camera look)
    ctx.save();
    ctx.translate(w * 0.5, h * 0.55);
    ctx.rotate(hud.cameraYaw - hud.playerYaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, compact ? -6 : -8);
    ctx.lineTo(compact ? 4.5 : 6, compact ? 4.5 : 6);
    ctx.lineTo(0, compact ? 2 : 3);
    ctx.lineTo(compact ? -4.5 : -6, compact ? 4.5 : 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [hud, compact]);

  return (
    <div className="pointer-events-auto flex flex-col gap-1 select-none">
      <button
        type="button"
        onClick={onOpenFullMap}
        title="Open Leonida Satellite Map (M)"
        className="group relative overflow-hidden rounded-lg border-2 border-slate-700/90 bg-slate-950 shadow-2xl transition-colors hover:border-rose-400 focus-visible:outline-2 focus-visible:outline-rose-400"
      >
        <canvas ref={canvasRef} width={widthPx} height={heightPx} className="block" />
        <div className="flex items-center justify-between bg-slate-950/95 px-2 py-1 text-[10px] sm:text-[11px] font-medium text-slate-300 border-t border-slate-800">
          <span className="truncate font-display tracking-wide text-slate-100">
            {hud.currentDistrict}
          </span>
          {!compact && <span className="text-slate-400">Map · M</span>}
        </div>
      </button>

      {/* Health / Armor / Stamina Bars */}
      <div
        className="grid grid-cols-3 gap-1"
        style={{ width: `${widthPx + 4}px` }}
      >
        <div className="h-1.5 sm:h-2 rounded-xs bg-slate-900/95 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-emerald-500 transition-[width] duration-150"
            style={{ width: `${Math.max(0, Math.min(100, p.health))}%` }}
          />
        </div>
        <div className="h-1.5 sm:h-2 rounded-xs bg-slate-900/95 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-sky-400 transition-[width] duration-150"
            style={{ width: `${Math.max(0, Math.min(100, p.armor))}%` }}
          />
        </div>
        <div className="h-1.5 sm:h-2 rounded-xs bg-slate-900/95 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-amber-400 transition-[width] duration-150"
            style={{ width: `${Math.max(0, Math.min(100, p.stamina))}%` }}
          />
        </div>
      </div>
    </div>
  );
};
