import React from 'react';
import {
  ArrowRightLeft,
  Briefcase,
  Building2,
  Camera,
  Crosshair,
  Gamepad2,
  Map as MapIcon,
  Pause,
  Radio,
  RotateCcw,
  Save,
  Smartphone,
  Star,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameHudSnapshot, GraphicsQuality, RadioStationId, TimePresetId } from '../types/game';
import { PROTAGONISTS, WEAPONS } from '../world/mapData';
import { Minimap } from './Minimap';

export type TouchPreference = 'auto' | 'on' | 'off';

interface GameHUDProps {
  hud: GameHudSnapshot;
  isMuted: boolean;
  touchEnabled: boolean;
  touchPreference: TouchPreference;
  controlsCollapsed: boolean;
  onToggleControlsCollapsed: () => void;
  onSetTouchPreference: (pref: TouchPreference) => void;
  onToggleMute: () => void;
  onOpenMap: () => void;
  onOpenSwitchWheel: () => void;
  onOpenWeaponWheel: () => void;
  onOpenPhone: () => void;
  onTogglePause: () => void;
  onCycleRadio: () => void;
  onSetTimePreset: (t: TimePresetId) => void;
  onSetGraphicsQuality: (q: GraphicsQuality) => void;
  onSetCameraSensitivity: (sens: number) => void;
  onSetInvertCamY: (invert: boolean) => void;
  onResetCamera: () => void;
  onToggleDuty: () => void;
  onEnterExitBuilding: () => void;
  onSaveSlot: (slotId: 'autosave' | 'slot_1' | 'slot_2' | 'slot_3') => void;
  onLoadSlot: (slotId: 'autosave' | 'slot_1' | 'slot_2' | 'slot_3') => void;
  onResetProgress: () => void;
}

const RADIO_LABELS: Record<RadioStationId, string> = {
  wave103: 'Wave 103 Synthwave',
  vice_bounce: 'Vice Bounce 98.4',
  leonida_lofi: 'Leonida Sunset FM',
  off: 'Radio Off',
};

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  isMuted,
  touchEnabled,
  touchPreference,
  controlsCollapsed,
  onToggleControlsCollapsed,
  onSetTouchPreference,
  onToggleMute,
  onOpenMap,
  onOpenSwitchWheel,
  onOpenWeaponWheel,
  onOpenPhone,
  onTogglePause,
  onCycleRadio,
  onSetTimePreset,
  onSetGraphicsQuality,
  onSetCameraSensitivity,
  onSetInvertCamY,
  onResetCamera,
  onToggleDuty,
  onEnterExitBuilding,
  onSaveSlot,
  onLoadSlot,
  onResetProgress,
}) => {
  const activeProf = PROTAGONISTS[hud.activeProtagonist];
  const live = hud.protagonists[hud.activeProtagonist];
  const weapon = WEAPONS[hud.activeWeapon];

  const isFlyingVehicle =
    hud.inVehicleCategory === 'helicopter' || hud.inVehicleCategory === 'plane';
  const isShip = hud.inVehicleCategory === 'ship';
  const isWaterVessel = isShip || hud.inVehicleCategory === 'boat';
  const isTank = hud.inVehicleCategory === 'tank';
  const isArmedAircraft =
    hud.inVehicleClass === 'army_heli' || hud.inVehicleClass === 'fighter_jet';

  const hullColor =
    hud.vehicleHealthPct > 55
      ? 'bg-emerald-400'
      : hud.vehicleHealthPct >= 30
        ? 'bg-amber-400'
        : 'bg-rose-500';

  const SpeedometerCard = (
    <div className="w-full rounded-xl border border-slate-800 bg-[#080d1a]/94 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-2xl">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono-tabular font-display text-2xl sm:text-3xl font-extrabold text-white">
          {hud.speedMph}
        </span>
        <span className="text-[11px] sm:text-xs font-semibold text-slate-400 whitespace-nowrap">
          {isFlyingVehicle
            ? `ALT ${hud.altitudeM}m`
            : isWaterVessel
              ? 'KTS · SEA'
              : `MPH · G${hud.gear}`}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full transition-[width] duration-75 ${
            hud.isDrifting
              ? 'bg-rose-500'
              : isTank
                ? 'bg-lime-400'
                : isWaterVessel
                  ? 'bg-cyan-400'
                  : isFlyingVehicle
                    ? 'bg-emerald-400'
                    : 'bg-sky-400'
          }`}
          style={{ width: `${Math.round(hud.rpmRatio * 100)}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px]">
        <span className="truncate font-medium text-slate-300">{hud.inVehicleName}</span>
        {hud.isDrifting && <span className="font-bold text-rose-400">DRIFT</span>}
        {!hud.isDrifting && isTank && <span className="font-bold text-lime-400">120MM</span>}
        {!hud.isDrifting && isArmedAircraft && (
          <span className="font-bold text-amber-400">MISSILES</span>
        )}
        {!hud.isDrifting && isShip && <span className="font-bold text-cyan-400">SHIP</span>}
        {!hud.isDrifting && isFlyingVehicle && !isArmedAircraft && (
          <span className="font-bold text-emerald-400">AIR</span>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <span className="text-[9px] font-bold tracking-wider text-slate-400">HULL</span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full transition-[width] duration-150 ${hullColor}`}
            style={{ width: `${Math.max(0, Math.min(100, hud.vehicleHealthPct))}%` }}
          />
        </div>
        <span className="font-mono-tabular text-[10px] font-semibold text-slate-300">
          {hud.vehicleHealthPct}%
        </span>
      </div>
    </div>
  );

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-[max(0.625rem,env(safe-area-inset-top))] px-[max(0.625rem,env(safe-area-inset-left))] sm:p-4 md:p-5">
        {/* TOP ROW */}
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          {/* Top-Left: Protagonist + Compact Mobile Minimap (when Touch Active) */}
          <div className="flex flex-col items-start gap-2">
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-800/90 bg-[#080d1a]/92 px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-xl">
              <span
                className="font-display text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap"
                style={{ color: activeProf.accentHex }}
              >
                {touchEnabled ? activeProf.firstName : activeProf.fullName}
              </span>
              {!touchEnabled && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-xs font-medium text-slate-300">{hud.currentDistrict}</span>
                </>
              )}
              <span className="text-slate-600" aria-hidden="true">·</span>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onCycleRadio}
                title="Cycle Radio Station (R)"
                className="inline-flex min-h-[28px] items-center gap-1.5 text-xs text-slate-300 hover:text-amber-300"
              >
                <Radio className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden md:inline">{RADIO_LABELS[hud.radioStation]}</span>
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onToggleMute}
                title="Mute / Unmute Audio"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onSaveSlot('autosave')}
                title="Quick Save Progress"
                className="rounded p-1 text-emerald-400 hover:bg-slate-800 hover:text-emerald-300"
              >
                <Save className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onTogglePause}
                title="Pause & Settings (Esc)"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Compact Radar in Top-Left during Touch Mode so bottom-left stays open for joystick */}
            {touchEnabled && (
              <Minimap hud={hud} compact onOpenFullMap={onOpenMap} />
            )}
          </div>

          {/* Top-Center: Active Mission + Mobile Quick-Action Row */}
          <div className="flex flex-col items-center gap-2">
            {touchEnabled && (
              <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-800/90 bg-[#080d1a]/92 p-1 shadow-xl">
                <button
                  type="button"
                  onClick={onOpenMap}
                  title="Map"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-fuchsia-400 hover:bg-slate-800 active:bg-slate-700"
                >
                  <MapIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenSwitchWheel}
                  title="Switch Protagonist"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-rose-400 hover:bg-slate-800 active:bg-slate-700"
                >
                  <ArrowRightLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenWeaponWheel}
                  title="Weapon Wheel"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-amber-400 hover:bg-slate-800 active:bg-slate-700"
                >
                  <Crosshair className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenPhone}
                  title="Phone"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-sky-400 hover:bg-slate-800 active:bg-slate-700"
                >
                  <Smartphone className="h-4 w-4" />
                </button>
              </div>
            )}

            {hud.activeMission && (
              <div className="max-w-xs sm:max-w-md rounded-xl border border-amber-500/40 bg-[#080d1a]/94 px-3 py-2 sm:px-5 sm:py-2.5 text-center shadow-xl">
                <div className="flex items-center justify-center gap-2 sm:gap-3">
                  <span className="font-display text-xs sm:text-sm font-bold text-amber-400">
                    {hud.activeMission.mission.title}
                  </span>
                  <span className="font-mono-tabular text-xs font-semibold text-white">
                    {Math.max(0, Math.ceil(hud.activeMission.timeRemainingSec))}s
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] sm:text-xs text-slate-200">
                  {hud.activeMission.phase === 'escape_cops'
                    ? 'Lose the VCPD pursuit units to complete the score'
                    : hud.activeMission.mission.description}
                </div>
              </div>
            )}

            {hud.activeJob && (
              <div className="pointer-events-auto max-w-xs sm:max-w-md rounded-xl border border-sky-400/45 bg-[#080d1a]/94 px-3 py-2 sm:px-4 sm:py-2.5 text-center shadow-xl">
                <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-bold">
                  <Briefcase className="h-3.5 w-3.5 text-amber-400" />
                  <span className="font-display text-sky-300">
                    {hud.activeJob.career === 'taxi'
                      ? 'TAXI DRIVER'
                      : hud.activeJob.career === 'bus'
                        ? 'METRO BUS DRIVER'
                        : hud.activeJob.career === 'captain'
                          ? 'SHIP CAPTAIN'
                          : 'AIR CHARTER PILOT'}
                  </span>
                  <span className="font-mono-tabular text-emerald-400">
                    +${hud.activeJob.payoutCash.toLocaleString()}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] sm:text-xs text-slate-100">
                  {hud.activeJob.phase === 'pickup'
                    ? `Pick up fare at ${hud.activeJob.pickupStation.name} (${hud.activeJob.pickupStation.district})`
                    : hud.activeJob.career === 'pilot'
                      ? `Land gently at ${hud.activeJob.dropoffStation.name} (${hud.activeJob.dropoffStation.district})`
                      : hud.activeJob.career === 'captain'
                        ? `Sail to ${hud.activeJob.dropoffStation.name} (${hud.activeJob.dropoffStation.district})`
                        : `Drive to ${hud.activeJob.dropoffStation.name} (${hud.activeJob.dropoffStation.district})`}
                </div>
                <div className="mt-1 flex items-center justify-center gap-3 text-[10px] text-slate-400">
                  <span>Stops: {hud.activeJob.completedLegs}</span>
                  <span>Earned: ${hud.activeJob.totalEarned.toLocaleString()}</span>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onToggleDuty}
                    className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    End Shift
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Top-Right: Wanted Stars, Cash, Weapon + Mobile Speedometer */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2">
            <div className="flex items-center gap-0.5 sm:gap-1 rounded-lg border border-slate-800/90 bg-[#080d1a]/92 px-2.5 py-1 sm:px-3 sm:py-1.5 shadow-lg">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= hud.wantedLevel;
                return (
                  <Star
                    key={star}
                    className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                      active
                        ? hud.isWantedFlashing
                          ? 'fill-sky-400 text-sky-400'
                          : 'fill-amber-400 text-amber-400'
                        : 'text-slate-700'
                    }`}
                  />
                );
              })}
              {hud.wantedLevel > 0 && (
                <span className="ml-1 text-[10px] sm:text-[11px] font-semibold text-slate-300">
                  {hud.isWantedFlashing
                    ? 'Evading'
                    : hud.crimeReason ?? 'Wanted'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 rounded-xl border border-slate-800/90 bg-[#080d1a]/92 px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-xl">
              <div className="font-mono-tabular text-xs sm:text-base font-bold text-emerald-400">
                ${live.cash.toLocaleString()}
              </div>
              <span className="text-slate-700" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={onOpenWeaponWheel}
                title="Open Weapon Wheel (Q)"
                className="flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-200 hover:text-amber-300"
              >
                <Crosshair className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">{weapon.shortLabel}</span>
                {hud.activeWeapon !== 'unarmed' && (
                  <span className="font-mono-tabular text-amber-300">∞</span>
                )}
              </button>
            </div>

            {/* Mobile Speedometer sits cleanly under Top-Right cluster */}
            {touchEnabled && hud.inVehicleName && (
              <div className="w-[144px] sm:w-[180px]">{SpeedometerCard}</div>
            )}
          </div>
        </div>

        {/* Center Crosshair when on foot with firearm */}
        {!hud.inVehicleName && hud.activeWeapon !== 'unarmed' && !hud.isPaused && (
          <div className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="h-2.5 w-2.5 rounded-full border-2 border-white/80" />
          </div>
        )}

        {/* BOTTOM ROW */}
        <div
          className={`flex items-end justify-between gap-4 ${
            touchEnabled ? 'pb-36 sm:pb-40 [@media(max-height:460px)]:pb-28 justify-center' : ''
          }`}
        >
          {/* Desktop Bottom-Left Minimap */}
          {!touchEnabled && <Minimap hud={hud} onOpenFullMap={onOpenMap} />}

          {/* Bottom-Center: Prompts, Dialogue Subtitles & Desktop Collapsible Dock */}
          <div className="flex flex-col items-center gap-2 max-w-xl">
            {hud.stuntMessage && (
              <div className="rounded-lg border border-amber-400/50 bg-[#090e1c]/95 px-4 py-1.5 font-display text-xs sm:text-sm font-bold tracking-wide text-amber-300 shadow-lg">
                {hud.stuntMessage}
              </div>
            )}

            {!touchEnabled && hud.nearbyVehicleName && !hud.inVehicleName && (
              <div className="rounded-lg border border-slate-700 bg-[#080d1a]/94 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
                Press <span className="font-mono-tabular font-bold text-rose-400">F</span> to enter{' '}
                {hud.nearbyVehicleName}
              </div>
            )}

            {hud.insideBuildingName && (
              <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-emerald-500/50 bg-[#080d1a]/94 px-4 py-1.5 text-xs font-medium text-emerald-200 shadow-lg">
                <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>Inside {hud.insideBuildingName}</span>
                {hud.nearBuildingExit && (
                  <button
                    type="button"
                    onClick={onEnterExitBuilding}
                    className="ml-1 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                  >
                    {touchEnabled ? 'Exit' : 'Exit (E)'}
                  </button>
                )}
              </div>
            )}

            {!touchEnabled && !hud.inVehicleName && !hud.insideBuildingName && hud.nearbyBuildingName && (
              <div className="rounded-lg border border-emerald-500/50 bg-[#080d1a]/94 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
                Press <span className="font-mono-tabular font-bold text-emerald-400">E</span> to enter{' '}
                {hud.nearbyBuildingName}
              </div>
            )}

            {!touchEnabled && hud.canToggleDuty && !hud.activeJob && (
              <div className="pointer-events-auto rounded-lg border border-sky-500/50 bg-[#080d1a]/94 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
                Press <span className="font-mono-tabular font-bold text-sky-400">B</span> to start{' '}
                {isWaterVessel ? 'Ship Captain Sea Route' : 'Taxi / Bus / Pilot Duty'}
              </div>
            )}

            {!touchEnabled && hud.nearbyMission && !hud.activeMission && (
              <div className="rounded-lg border border-amber-500/50 bg-[#080d1a]/94 px-4 py-2 text-xs font-medium text-white shadow-lg">
                Press <span className="font-mono-tabular font-bold text-amber-400">E</span> to start{' '}
                <span className="font-semibold text-amber-300">{hud.nearbyMission.title}</span> · $
                {hud.nearbyMission.rewardCash.toLocaleString()}
              </div>
            )}

            {hud.subtitleBanner && (
              <div className="rounded-xl border border-slate-800 bg-[#070b15]/95 px-4 py-2 text-center shadow-2xl">
                <span
                  className="text-[11px] sm:text-xs font-bold uppercase tracking-wider mr-2"
                  style={{ color: hud.subtitleBanner.accent }}
                >
                  {hud.subtitleBanner.speaker}:
                </span>
                <span className="text-xs sm:text-sm text-slate-100">{hud.subtitleBanner.text}</span>
              </div>
            )}

            {/* Desktop Collapsible Action Dock */}
            {!touchEnabled && (
              <div className="pointer-events-auto flex flex-col items-center">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onToggleControlsCollapsed}
                  className="mb-1 rounded-t-lg border border-b-0 border-slate-800 bg-[#080d1a]/92 px-3 py-0.5 text-[11px] font-medium text-slate-400 hover:text-white"
                >
                  {controlsCollapsed ? 'Show Controls' : 'Hide Controls'}
                </button>

                {!controlsCollapsed && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-[#080d1a]/94 px-3 py-2 shadow-2xl">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={onOpenMap}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <MapIcon className="h-3.5 w-3.5 text-fuchsia-400" />
                      <span>Map (M)</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={onOpenSwitchWheel}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5 text-rose-400" />
                      <span>Duo (Tab)</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={onOpenWeaponWheel}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Crosshair className="h-3.5 w-3.5 text-amber-400" />
                      <span>Gear (Q)</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={onOpenPhone}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Smartphone className="h-3.5 w-3.5 text-sky-400" />
                      <span>Phone (P)</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onSaveSlot('autosave')}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Save className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Save</span>
                    </button>
                    {hud.canToggleDuty && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={onToggleDuty}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                          hud.activeJob
                            ? 'bg-sky-600/30 text-sky-300 hover:bg-sky-600/50'
                            : 'text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <Briefcase className="h-3.5 w-3.5 text-amber-400" />
                        <span>{hud.activeJob ? 'End Duty (B)' : 'Duty (B)'}</span>
                      </button>
                    )}
                    <span className="hidden lg:inline text-slate-700" aria-hidden="true">|</span>
                    <span className="hidden lg:inline text-[11px] text-slate-400 px-1 whitespace-nowrap">
                      {isTank
                        ? 'WASD Drive · Drag 360° Aim Turret · Click/E 120mm Shell · F Exit'
                        : isFlyingVehicle
                          ? 'WASD Fly · Space Climb · Shift Descend · Land Smoothly! · Click/E Missiles · F Exit'
                          : isWaterVessel
                            ? 'WASD Sail · Click/E Shoot · B Ship Cargo Port Duty · F Exit'
                            : hud.inVehicleName
                              ? 'WASD Drive · Space Drift · Click/E Drive-By · F Exit · B Career Duty'
                              : 'WASD Move · Space Jump · F Enter Vehicle · E Shoot / Building · Drag 360° Cam'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Bottom-Right Speedometer */}
          {!touchEnabled && (
            <div className="w-[210px] flex justify-end">
              {hud.inVehicleName ? (
                SpeedometerCard
              ) : (
                <div className="rounded-xl border border-slate-800/80 bg-[#080d1a]/88 px-3.5 py-2 text-right text-xs text-slate-400">
                  <div>On Foot · {weapon.shortLabel}</div>
                  <div className="text-[11px] text-slate-500">F Enter Vehicle · P Phone</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Pause & UE5 Lumen Graphics Settings Modal */}
      {hud.isPaused && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/90 p-3 sm:p-6">
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0c1324] p-4 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  Vice Horizon VI · Settings
                </h2>
                <p className="text-xs text-slate-400">
                  Configure controls (Phone / PC), atmosphere, and rendering quality
                </p>
              </div>
            </div>

            {/* Device Controls Selector */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Gamepad2 className="h-3.5 w-3.5 text-rose-400" />
                <span>Controls Layout (Phone & PC)</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'auto', label: 'Auto Detect' },
                    { id: 'on', label: 'Touch Controls' },
                    { id: 'off', label: 'PC Keyboard' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onSetTouchPreference(mode.id)}
                    className={`min-h-[40px] rounded-lg border py-2 text-xs font-medium ${
                      touchPreference === mode.id
                        ? 'border-rose-500 bg-rose-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 360° Camera & Sensitivity Settings */}
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Camera className="h-3.5 w-3.5 text-sky-400" />
                  <span>360° Camera Sensitivity</span>
                </div>
                <span className="font-mono-tabular text-xs font-bold text-sky-400">
                  {hud.cameraSensitivity.toFixed(1)}x
                </span>
              </div>

              <input
                type="range"
                min={0.3}
                max={3.0}
                step={0.1}
                value={hud.cameraSensitivity}
                onChange={(e) => onSetCameraSensitivity(parseFloat(e.target.value))}
                aria-label="360 Degree Camera Sensitivity"
                className="w-full h-2 cursor-pointer accent-rose-500 bg-slate-800 rounded-lg"
              />

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>0.3x Slow</span>
                <span>1.0x Standard</span>
                <span>3.0x Fast</span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onSetInvertCamY(!hud.invertCamY)}
                  className={`min-h-[40px] rounded-lg border px-3 py-2 text-xs font-medium ${
                    hud.invertCamY
                      ? 'border-amber-400 bg-amber-500/20 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  Invert Y-Axis: {hud.invertCamY ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={onResetCamera}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
                  <span>Reset View (C)</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Time of Day & Atmosphere</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'golden_hour', label: 'Vice Sunset' },
                    { id: 'tropical_noon', label: 'Tropical Noon' },
                    { id: 'vice_night', label: 'Neon Vice Night' },
                    { id: 'neon_storm', label: 'Leonida Storm' },
                  ] as const
                ).map((tp) => (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => onSetTimePreset(tp.id)}
                    className={`min-h-[40px] rounded-lg border px-3 py-2 text-xs font-medium text-left ${
                      hud.timePreset === tp.id
                        ? 'border-rose-500 bg-rose-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {tp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Graphics Pipeline</div>
              <div className="grid grid-cols-3 gap-2">
                {(['ultra', 'high', 'performance'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSetGraphicsQuality(q)}
                    className={`min-h-[40px] rounded-lg border py-2 text-xs font-medium capitalize ${
                      hud.graphicsQuality === q
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Multi-Slot Progress Save & Load */}
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <Save className="h-3.5 w-3.5" />
                  <span>Save &amp; Load Progress</span>
                </div>
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-950/40 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-900/50"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
              <div className="space-y-1.5">
                {(['autosave', 'slot_1', 'slot_2', 'slot_3'] as const).map((slotId) => {
                  const meta = hud.saveSlots.find((s) => s.slotId === slotId);
                  const title =
                    slotId === 'autosave'
                      ? 'Auto-Save'
                      : slotId === 'slot_1'
                        ? 'Slot 1'
                        : slotId === 'slot_2'
                          ? 'Slot 2'
                          : 'Slot 3';
                  return (
                    <div
                      key={slotId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white">{title}</div>
                        <div className="truncate text-[11px] text-slate-400">
                          {meta
                            ? `$${meta.totalCash.toLocaleString()} · ${meta.completedMissions} Scores · ${new Date(meta.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                            : 'Empty Slot'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSaveSlot(slotId)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                        >
                          <Save className="h-3 w-3" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          disabled={!meta}
                          onClick={() => onLoadSlot(slotId)}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                            meta
                              ? 'border border-sky-500/50 bg-sky-950/60 text-sky-200 hover:bg-sky-900/80'
                              : 'border border-slate-800 bg-slate-900 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          <Upload className="h-3 w-3" />
                          <span>Load</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-slate-300 space-y-1">
              <div className="font-semibold text-white">Phone &amp; PC Controls (360° Free Orbit)</div>
              <div>Phone: Left thumb joystick / steer · Right thumb pedals / shoot · Drag anywhere for 360° look</div>
              <div>PC: WASD Drive/Move · Drag Mouse 360° Look · Scroll Zoom · C Center Cam · F Car · E Shoot · M Map</div>
            </div>

            <button
              type="button"
              onClick={onTogglePause}
              className="w-full min-h-[44px] rounded-xl bg-rose-500 py-2.5 text-sm font-bold text-white hover:bg-rose-400"
            >
              Resume Game
            </button>
          </div>
        </div>
      )}

      {/* 1-Second Police Arrest (-$200) or Lethal Wasted Overlay */}
      {hud.statusOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040710]/86 p-6">
          <div
            className={`w-full max-w-md rounded-2xl border-2 p-6 text-center shadow-2xl ${
              hud.statusOverlay === 'arrested'
                ? 'border-sky-400 bg-[#081326]'
                : 'border-rose-500 bg-[#1a0a10]'
            }`}
          >
            <div
              className={`font-display text-4xl sm:text-5xl font-black tracking-widest ${
                hud.statusOverlay === 'arrested' ? 'text-sky-400' : 'text-rose-500'
              }`}
            >
              {hud.statusOverlay === 'arrested' ? 'ARRESTED' : 'WASTED'}
            </div>
            <div className="mt-2 text-sm font-semibold text-white">
              {hud.statusMessage ??
                (hud.statusOverlay === 'arrested'
                  ? 'Detained by VCPD · -$200 Fine'
                  : 'Critical Trauma · -$200 Medical Evac')}
            </div>
            <div className="mt-4 font-mono-tabular text-xs font-bold tracking-wider text-slate-300">
              {hud.statusOverlay === 'arrested'
                ? `RELEASING IN ${Math.max(0.1, hud.statusCountdownSec).toFixed(1)}s...`
                : `RESPAWNING IN ${Math.max(0.1, hud.statusCountdownSec).toFixed(1)}s...`}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
