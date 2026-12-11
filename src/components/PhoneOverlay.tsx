import React, { useState } from 'react';
import { Briefcase, Camera, Car, Flag, PhoneCall, Radio, Save, Sun, Upload, Users, X } from 'lucide-react';
import {
  CareerType,
  GameHudSnapshot,
  GraphicsQuality,
  ProtagonistId,
  RadioStationId,
  TimePresetId,
  VehicleClass,
} from '../types/game';
import { MISSIONS, PROTAGONISTS } from '../world/mapData';

interface PhoneOverlayProps {
  hud: GameHudSnapshot;
  onClose: () => void;
  onDeliverVehicle: (cls: VehicleClass) => void;
  onStartCareer: (career: CareerType) => void;
  onToggleDuty: () => void;
  onSetTimePreset: (t: TimePresetId) => void;
  onSetGraphicsQuality: (q: GraphicsQuality) => void;
  onSetRadio: (r: RadioStationId) => void;
  onSwitchCharacter: (id: ProtagonistId) => void;
  onStartMission: (id: string) => void;
  onClearWanted: () => void;
  onRefillVitals: () => void;
  onSetCameraSensitivity: (sens: number) => void;
  onSetInvertCamY: (invert: boolean) => void;
  onSaveSlot: (slotId: 'autosave' | 'slot_1' | 'slot_2' | 'slot_3') => void;
  onLoadSlot: (slotId: 'autosave' | 'slot_1' | 'slot_2' | 'slot_3') => void;
}

type PhoneTab = 'garage' | 'careers' | 'lumen' | 'missions' | 'contacts';

export const PhoneOverlay: React.FC<PhoneOverlayProps> = ({
  hud,
  onClose,
  onDeliverVehicle,
  onStartCareer,
  onToggleDuty,
  onSetTimePreset,
  onSetGraphicsQuality,
  onSetRadio,
  onSwitchCharacter,
  onStartMission,
  onClearWanted,
  onRefillVitals,
  onSetCameraSensitivity,
  onSetInvertCamY,
  onSaveSlot,
  onLoadSlot,
}) => {
  const [tab, setTab] = useState<PhoneTab>('garage');
  const otherId: ProtagonistId = hud.activeProtagonist === 'lucia' ? 'jason' : 'lucia';

  return (
    <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[340px] max-h-[84dvh] flex flex-col overflow-hidden rounded-3xl border-2 border-slate-700 bg-[#0b1120] shadow-2xl">
      {/* Phone Top Bezel */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5">
        <div>
          <div className="font-display text-sm font-bold tracking-wide text-white">
            iFruit Leonida OS
          </div>
          <div className="text-[11px] text-slate-400">
            {PROTAGONISTS[hud.activeProtagonist].firstName} · {hud.currentDistrict}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* App Switcher */}
      <div className="grid grid-cols-5 border-b border-slate-800 bg-slate-900/70 p-1.5 gap-1">
        {(
          [
            { id: 'garage', label: 'Garage', Icon: Car },
            { id: 'careers', label: 'Jobs', Icon: Briefcase },
            { id: 'lumen', label: 'Graphics', Icon: Sun },
            { id: 'missions', label: 'Scores', Icon: Flag },
            { id: 'contacts', label: 'Duo', Icon: Users },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-medium transition-colors ${
              tab === id
                ? 'bg-rose-500 text-white'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* App Content */}
      <div className="h-[340px] overflow-y-auto p-4 space-y-3">
        {tab === 'garage' && (
          <>
            <p className="text-xs text-slate-400">
              Vice Customs instant valet drops any street, transit, or military vehicle beside you.
            </p>
            {(
              [
                { cls: 'cargo_ship', name: 'Maersk Leonida Cargo Ship', sub: 'Deepwater Container Freighter · Port Money Runs' },
                { cls: 'ferry_ship', name: 'Biscayne Passenger Ferry', sub: 'Twin-Deck Coastal Ferry · Captain Career Ready' },
                { cls: 'yacht', name: 'Sunseeker Leonida Superyacht', sub: 'Flybridge Luxury Cruiser · Open Ocean' },
                { cls: 'tank', name: 'TM-02 Rhino Battle Tank', sub: 'Army Base · 360° Turret + 120mm Cannon' },
                { cls: 'army_heli', name: 'FH-1 Hunter Attack Gunship', sub: 'Army Base Gunship · Twin Missiles' },
                { cls: 'fighter_jet', name: 'P-996 Lazer Fire Strike Jet', sub: 'Army Base Afterburners + Twin Missiles' },
                { cls: 'taxi', name: 'Kaufman Vice Cab', sub: 'Taxi Career Ready' },
                { cls: 'bus', name: 'Leonida Metro Transit Bus', sub: 'Bus Route Career Ready' },
                { cls: 'jet', name: 'Buckingham Luxor Private Jet', sub: 'Executive Twin-Jet · Supersonic' },
                { cls: 'helicopter', name: 'Buckingham Swift Deluxe', sub: 'Helipad VTOL Helicopter' },
                { cls: 'plane', name: 'Mammatus Vice Cruiser', sub: 'Coastal Prop Plane' },
                { cls: 'military', name: 'Patriot Mil-Spec Cruiser', sub: 'Armored Army Base 4x4' },
                { cls: 'supercar', name: 'Pegassi Vice Turismo', sub: 'Exotic Supercar · 130+ MPH' },
                { cls: 'muscle', name: 'Vapid Leonida Dominator', sub: 'Twin-Turbo V8 Muscle' },
                { cls: 'suv', name: 'Gallivanter Baller LE', sub: 'Armored Luxury SUV' },
                { cls: 'police', name: 'VCPD Interceptor', sub: 'Pursuit Cruiser + Sirens' },
                { cls: 'speedboat', name: 'Shitzu Vice Jetmax', sub: 'Offshore Speedboat' },
              ] as const
            ).map((item) => (
              <button
                key={item.cls}
                type="button"
                onClick={() => {
                  onDeliverVehicle(item.cls);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5 text-left hover:border-rose-500/60 hover:bg-slate-800"
              >
                <div>
                  <div className="text-xs font-semibold text-white">{item.name}</div>
                  <div className="text-[11px] text-slate-400">{item.sub}</div>
                </div>
                <span className="text-xs font-semibold text-rose-400">Free Drop</span>
              </button>
            ))}
          </>
        )}

        {tab === 'careers' && (
          <>
            <p className="text-xs text-slate-400">
              Drive passengers and charter flights station-to-station across Leonida to earn cash.
            </p>
            {hud.activeJob && (
              <div className="rounded-xl border border-sky-500/50 bg-sky-950/40 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-sky-300">
                  <span>Active Shift: {hud.activeJob.career.toUpperCase()}</span>
                  <span className="text-emerald-400">
                    ${hud.activeJob.totalEarned.toLocaleString()} Earned
                  </span>
                </div>
                <div className="text-[11px] text-slate-200">
                  Next:{' '}
                  {hud.activeJob.phase === 'pickup'
                    ? hud.activeJob.pickupStation.name
                    : hud.activeJob.dropoffStation.name}{' '}
                  (+$ {hud.activeJob.payoutCash.toLocaleString()})
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleDuty();
                    onClose();
                  }}
                  className="w-full rounded-lg bg-slate-800 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  End Current Shift
                </button>
              </div>
            )}
            {(
              [
                {
                  career: 'captain' as const,
                  title: 'Ship Captain · Leonida Maritime Ports',
                  desc: 'Sail cargo ships & ferries between 6 deepwater ports ($5.5k–$12k/voyage).',
                  badge: 'Sea Cargo',
                },
                {
                  career: 'taxi' as const,
                  title: 'Taxi Driver · Kaufman Cabs',
                  desc: 'Pick up passengers and drop them at city stations ($1k–$3k per fare).',
                  badge: 'Taxi Dispatch',
                },
                {
                  career: 'bus' as const,
                  title: 'Bus Driver · Leonida Metro',
                  desc: 'Run metro transit bus stops across Downtown, Beach, Gellhorn & Keys ($1.2k–$2.8k/stop).',
                  badge: 'Bus Route',
                },
                {
                  career: 'pilot' as const,
                  title: 'Charter Pilot · Leonida Air',
                  desc: 'Fly runway-to-runway between Vice Intl, Gellhorn, North Bay & Key West ($5k–$10k/flight).',
                  badge: 'Flight Plan',
                },
              ] as const
            ).map((job) => (
              <button
                key={job.career}
                type="button"
                onClick={() => {
                  onStartCareer(job.career);
                  onClose();
                }}
                className="flex w-full flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 text-left hover:border-amber-400/60 hover:bg-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{job.title}</span>
                  <span className="text-[11px] font-semibold text-amber-400">{job.badge}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">{job.desc}</p>
              </button>
            ))}
          </>
        )}

        {tab === 'lumen' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-200">
                UE5 Lumen Atmosphere & Time of Day
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'golden_hour', label: 'Vice Sunset' },
                    { id: 'tropical_noon', label: 'Tropical Noon' },
                    { id: 'vice_night', label: 'Neon Night' },
                    { id: 'neon_storm', label: 'Miami Storm' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSetTimePreset(preset.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      hud.timePreset === preset.id
                        ? 'border-rose-500 bg-rose-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-sky-400" />
                  360° Camera Sensitivity
                </span>
                <span className="font-mono-tabular text-sky-400">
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
              <button
                type="button"
                onClick={() => onSetInvertCamY(!hud.invertCamY)}
                className={`w-full min-h-[38px] rounded-lg border py-1.5 text-xs font-medium ${
                  hud.invertCamY
                    ? 'border-amber-400 bg-amber-500/20 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Invert Y-Axis: {hud.invertCamY ? 'On' : 'Off'}
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-xs font-semibold text-slate-200">
                Rendering Quality
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['ultra', 'high', 'performance'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSetGraphicsQuality(q)}
                    className={`rounded-lg border py-1.5 text-xs font-medium capitalize ${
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

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Radio className="h-3.5 w-3.5 text-amber-400" />
                <span>Vice City Radio</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'wave103', label: 'Wave 103 Synth' },
                    { id: 'vice_bounce', label: 'Vice Bounce FM' },
                    { id: 'leonida_lofi', label: 'Leonida Sunset' },
                    { id: 'off', label: 'Radio Off' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSetRadio(st.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      hud.radioStation === st.id
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'missions' && (
          <>
            {MISSIONS.map((m) => {
              const done = hud.completedMissionIds.includes(m.id);
              const active = hud.activeMission?.mission.id === m.id;
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{m.title}</span>
                    <span className="font-mono-tabular text-xs font-semibold text-emerald-400">
                      ${(m.rewardCash / 1000).toFixed(0)}k
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">{m.description}</p>
                  <button
                    type="button"
                    onClick={() => {
                      onStartMission(m.id);
                      onClose();
                    }}
                    className={`w-full rounded-lg py-1.5 text-xs font-semibold ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : done
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    }`}
                  >
                    {active ? 'Mission Active' : done ? 'Replay Score' : 'Start Mission'}
                  </button>
                </div>
              );
            })}
          </>
        )}

        {tab === 'contacts' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                onSwitchCharacter(otherId);
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-3.5 text-left hover:border-rose-500/60"
            >
              <div>
                <div className="text-xs font-semibold text-white">
                  Switch to {PROTAGONISTS[otherId].fullName}
                </div>
                <div className="text-[11px] text-slate-400">
                  Hand off control via aerial satellite switch
                </div>
              </div>
              <PhoneCall className="h-4 w-4 text-rose-400" />
            </button>

            <button
              type="button"
              disabled={hud.wantedLevel === 0}
              onClick={() => {
                onClearWanted();
                onClose();
              }}
              className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left ${
                hud.wantedLevel > 0
                  ? 'border-sky-500/50 bg-sky-950/40 hover:bg-sky-900/50'
                  : 'border-slate-800 bg-slate-900/50 opacity-50 cursor-not-allowed'
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-white">
                  Clear Wanted Heat · Free
                </div>
                <div className="text-[11px] text-slate-400">
                  {hud.wantedLevel > 0
                    ? `Drop ${hud.wantedLevel}-star pursuit${hud.crimeReason ? ` (${hud.crimeReason})` : ''}`
                    : 'No active police pursuit'}
                </div>
              </div>
              <span className="text-xs font-semibold text-sky-400">Clear</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onRefillVitals();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3.5 text-left hover:bg-emerald-900/40"
            >
              <div>
                <div className="text-xs font-semibold text-white">
                  Restore Health & Armor · Free
                </div>
                <div className="text-[11px] text-slate-400">
                  Refill vitals and stamina to 100%
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-400">Refill</span>
            </button>

            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <Save className="h-3.5 w-3.5" />
                <span>Cloudless Local Save Slots</span>
              </div>
              {(['autosave', 'slot_1', 'slot_2', 'slot_3'] as const).map((slotId) => {
                const meta = hud.saveSlots.find((s) => s.slotId === slotId);
                const label =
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
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-white">{label}</div>
                      <div className="truncate text-[10px] text-slate-400">
                        {meta ? `$${meta.totalCash.toLocaleString()} · ${meta.completedMissions} Scores` : 'Empty'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSaveSlot(slotId)}
                        className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-500"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        disabled={!meta}
                        onClick={() => {
                          onLoadSlot(slotId);
                          onClose();
                        }}
                        className={`inline-flex items-center gap-0.5 rounded px-2 py-1 text-[10px] font-semibold ${
                          meta
                            ? 'bg-sky-700 text-white hover:bg-sky-600'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Upload className="h-2.5 w-2.5" />
                        <span>Load</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
