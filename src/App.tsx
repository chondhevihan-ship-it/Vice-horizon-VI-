/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Compass, MapPin, Shield, Sparkles } from 'lucide-react';
import { CharacterSwitchWheel } from './components/CharacterSwitchWheel';
import { FullMapModal } from './components/FullMapModal';
import { GameHUD, TouchPreference } from './components/GameHUD';
import { PhoneOverlay } from './components/PhoneOverlay';
import { TouchControls } from './components/TouchControls';
import { WeaponWheel } from './components/WeaponWheel';
import { GameEngine } from './engine/GameEngine';
import { GameHudSnapshot, ProtagonistId } from './types/game';
import { DISTRICTS, PROTAGONISTS } from './world/mapData';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [hud, setHud] = useState<GameHudSnapshot | null>(null);
  const [selectedStartProtagonist, setSelectedStartProtagonist] =
    useState<ProtagonistId>('lucia');
  const [activeOverlay, setActiveOverlay] = useState<
    'none' | 'map' | 'switch' | 'weapon' | 'phone'
  >('none');
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const [touchPreference, setTouchPreference] = useState<TouchPreference>(() => {
    try {
      const saved = localStorage.getItem('vice_horizon_touch_pref');
      if (saved === 'auto' || saved === 'on' || saved === 'off') return saved;
    } catch {
      // ignore
    }
    return 'auto';
  });

  const handleSetTouchPreference = (pref: TouchPreference) => {
    setTouchPreference(pref);
    try {
      localStorage.setItem('vice_horizon_touch_pref', pref);
    } catch {
      // ignore
    }
  };

  const detectTouchDevice = () =>
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches ||
      (navigator.maxTouchPoints > 0 && window.innerWidth < 1024));

  const [autoIsTouch, setAutoIsTouch] = useState(detectTouchDevice);

  const touchEnabled =
    touchPreference === 'on' || (touchPreference === 'auto' && autoIsTouch);

  const activeOverlayRef = useRef(activeOverlay);
  activeOverlayRef.current = activeOverlay;

  useEffect(() => {
    const checkViewport = () => {
      setAutoIsTouch(detectTouchDevice());
    };
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const toggleOverlay = (target: 'map' | 'switch' | 'weapon' | 'phone') => {
      const next = activeOverlayRef.current === target ? 'none' : target;
      setActiveOverlay(next);
      engineRef.current?.setPaused(next !== 'none' && next !== 'phone');
    };

    const engine = new GameEngine(container, {
      onHudUpdate: (snap) => setHud(snap),
      onToggleMap: () => toggleOverlay('map'),
      onToggleSwitchWheel: () => toggleOverlay('switch'),
      onToggleWeaponWheel: () => toggleOverlay('weapon'),
      onTogglePhone: () => toggleOverlay('phone'),
      onTogglePause: () => {
        if (activeOverlayRef.current !== 'none') {
          setActiveOverlay('none');
          engineRef.current?.setPaused(false);
        } else {
          const eng = engineRef.current;
          if (eng) {
            setHud((prev) => {
              const nextPaused = prev ? !prev.isPaused : true;
              eng.setPaused(nextPaused);
              return prev;
            });
          }
        }
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const closeOverlay = () => {
    setActiveOverlay('none');
    engineRef.current?.setPaused(false);
  };

  const handleLaunch = (id: ProtagonistId) => {
    engineRef.current?.startGame(id);
  };

  return (
    <div
      className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#060913] touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Dedicated WebGL Canvas Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* Graceful WebGL Fallback */}
      {hud?.webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913] p-6">
          <div className="max-w-md rounded-2xl border border-rose-500/40 bg-[#0d1425] p-6 text-center shadow-2xl">
            <h1 className="font-display text-xl font-bold text-white">
              3D Viewport Unavailable
            </h1>
            <p className="mt-2 text-sm text-slate-300">{hud.webglError}</p>
          </div>
        </div>
      )}

      {/* Title & Protagonist Selection Screen over Live 3D Vice City Orbit */}
      {hud && !hud.isPlaying && !hud.webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-t from-[#060913]/92 via-[#060913]/55 to-[#060913]/40 p-3 sm:p-6">
          <div className="w-full max-w-5xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-800/90 bg-[#090f1e]/94 p-4 sm:p-6 md:p-8 shadow-2xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800 pb-5">
              <div>
                <div className="text-xs font-semibold tracking-wider text-rose-400">
                  State of Leonida · 100% Free · Phone & PC Ready
                </div>
                <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white md:text-5xl">
                  VICE HORIZON VI
                </h1>
                <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-300">
                  Explore all 16 State of Leonida regions—Mount Kalaga, Port Gellhorn, Lake Leonida
                  &amp; Ambrosia, Grassrivers, Downtown Vice City, Ocean Beach, Emerald Key, Vice
                  Intl Airport, Fort Leonida Army Base, and the Overseas Highway to Key West—with
                  dual protagonists, flyable jets &amp; helicopters, lively crowds, and 5-star pursuits.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Compass className="h-4 w-4 text-rose-400" />
                  <span>{DISTRICTS.length} Districts</span>
                </div>
                <span aria-hidden="true">·</span>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>PBR Reflections & Bloom</span>
                </div>
                <span aria-hidden="true">·</span>
                <div className="flex items-center gap-1.5">
                  <Shield className="h-4 w-4 text-sky-400" />
                  <span>5-Star VCPD Pursuit</span>
                </div>
              </div>
            </div>

            {/* Dual Protagonist Picker */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
              {(['lucia', 'jason'] as const).map((id) => {
                const prof = PROTAGONISTS[id];
                const isSelected = selectedStartProtagonist === id;
                const live = hud.protagonists[id];

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedStartProtagonist(id)}
                    className={`flex flex-col justify-between rounded-xl border p-4 sm:p-5 text-left transition-colors ${
                      isSelected
                        ? 'border-rose-500 bg-slate-900'
                        : 'border-slate-800 bg-slate-950/75 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-400">
                          {prof.role}
                        </span>
                        <span className="font-mono-tabular text-xs font-semibold text-emerald-400">
                          ${live.cash.toLocaleString()}
                        </span>
                      </div>
                      <h2
                        className="mt-1 font-display text-xl sm:text-2xl font-bold"
                        style={{ color: prof.accentHex }}
                      >
                        {prof.fullName}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {prof.bio}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {id === 'lucia' ? 'Ocean Beach Penthouse' : 'Downtown Vice Loft'}
                      </span>
                      <span className="font-medium text-slate-200 truncate ml-2">
                        {prof.signatureVehicleName}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col items-stretch justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1 self-center sm:self-auto">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'on', label: 'Phone Touch' },
                      { id: 'off', label: 'PC Keyboard' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleSetTouchPreference(mode.id)}
                      className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        touchPreference === mode.id
                          ? 'bg-rose-500 text-white'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-slate-400 text-center sm:text-left">
                  {touchEnabled
                    ? 'Virtual Joystick & Pedals · Drag 360° Look · Pinch Zoom'
                    : 'WASD Drive/Move · Drag Mouse 360° · Scroll Zoom · F Car · M Map'}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                {hud.saveSlots.length > 0 && (() => {
                  const latest = hud.saveSlots.reduce((a, b) => (b.savedAt > a.savedAt ? b : a));
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.loadFromSlot(
                          latest.slotId as 'autosave' | 'slot_1' | 'slot_2' | 'slot_3',
                        );
                      }}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-emerald-500/60 bg-emerald-950/70 px-5 py-3 font-display text-xs sm:text-sm font-bold text-emerald-300 shadow-lg transition-colors hover:bg-emerald-900/80 whitespace-nowrap"
                    >
                      <span>Continue Saved (${latest.totalCash.toLocaleString()})</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => handleLaunch(selectedStartProtagonist)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-rose-500 px-6 py-3 font-display text-sm font-bold tracking-wide text-white shadow-lg transition-colors hover:bg-rose-400 lg:w-auto whitespace-nowrap"
                >
                  <span>Drop into Vice City as {PROTAGONISTS[selectedStartProtagonist].firstName}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.isPlaying && (
        <GameHUD
          hud={hud}
          isMuted={isMuted}
          touchEnabled={touchEnabled}
          touchPreference={touchPreference}
          controlsCollapsed={controlsCollapsed}
          onToggleControlsCollapsed={() => setControlsCollapsed((c) => !c)}
          onSetTouchPreference={handleSetTouchPreference}
          onToggleMute={() => {
            const next = !isMuted;
            setIsMuted(next);
            engineRef.current?.audio.setMuted(next);
          }}
          onOpenMap={() => {
            setActiveOverlay('map');
            engineRef.current?.setPaused(true);
          }}
          onOpenSwitchWheel={() => {
            setActiveOverlay('switch');
            engineRef.current?.setPaused(true);
          }}
          onOpenWeaponWheel={() => {
            setActiveOverlay('weapon');
            engineRef.current?.setPaused(true);
          }}
          onOpenPhone={() => {
            setActiveOverlay((prev) => (prev === 'phone' ? 'none' : 'phone'));
          }}
          onTogglePause={() => {
            engineRef.current?.setPaused(!hud.isPaused);
          }}
          onCycleRadio={() => engineRef.current?.cycleRadio()}
          onSetTimePreset={(t) => engineRef.current?.applyTimePreset(t)}
          onSetGraphicsQuality={(q) => engineRef.current?.setGraphicsQuality(q)}
          onSetCameraSensitivity={(s) => engineRef.current?.setCameraSensitivity(s)}
          onSetInvertCamY={(inv) => engineRef.current?.setInvertCamY(inv)}
          onResetCamera={() => engineRef.current?.resetCamera()}
          onToggleDuty={() => engineRef.current?.toggleCareerDuty()}
          onEnterExitBuilding={() => engineRef.current?.triggerBuildingEnterExit()}
          onSaveSlot={(slotId) => engineRef.current?.saveToSlot(slotId)}
          onLoadSlot={(slotId) => engineRef.current?.loadFromSlot(slotId)}
          onResetProgress={() => engineRef.current?.resetAllProgress()}
        />
      )}

      {/* Mobile / Touch Virtual Joystick & Pedals */}
      {hud &&
        hud.isPlaying &&
        !hud.isPaused &&
        activeOverlay === 'none' &&
        touchEnabled && (
          <TouchControls
            hud={hud}
            onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
            onDrive={(patch) => engineRef.current?.setTouchDrive(patch)}
            onJump={(active) => engineRef.current?.setTouchJump(active)}
            onFireChange={(active) => engineRef.current?.setTouchFiring(active)}
            onPrimaryAction={() => engineRef.current?.triggerPrimaryAction()}
            onEnterExitVehicle={() => engineRef.current?.triggerEnterExitVehicle()}
            onEnterExitBuilding={() => engineRef.current?.triggerBuildingEnterExit()}
            onToggleDuty={() => engineRef.current?.toggleCareerDuty()}
            onHorn={() => engineRef.current?.triggerHorn()}
            onResetCamera={() => engineRef.current?.resetCamera()}
          />
        )}

      {/* Interactive Modals */}
      {hud && activeOverlay === 'map' && (
        <FullMapModal
          hud={hud}
          onClose={closeOverlay}
          onSetWaypoint={(pos) => engineRef.current?.setWaypoint(pos)}
          onFastTravel={(x, z) => engineRef.current?.fastTravelTo(x, z)}
          onStartMission={(id) => engineRef.current?.startMissionById(id)}
        />
      )}

      {hud && activeOverlay === 'switch' && (
        <CharacterSwitchWheel
          hud={hud}
          onSelect={(id) => {
            closeOverlay();
            engineRef.current?.switchProtagonist(id);
          }}
          onClose={closeOverlay}
        />
      )}

      {hud && activeOverlay === 'weapon' && (
        <WeaponWheel
          hud={hud}
          onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
          onClose={closeOverlay}
        />
      )}

      {hud && activeOverlay === 'phone' && (
        <PhoneOverlay
          hud={hud}
          onClose={() => setActiveOverlay('none')}
          onDeliverVehicle={(cls) => engineRef.current?.deliverVehicleNearPlayer(cls)}
          onStartCareer={(career) => engineRef.current?.startCareerShift(career)}
          onToggleDuty={() => engineRef.current?.toggleCareerDuty()}
          onSetTimePreset={(t) => engineRef.current?.applyTimePreset(t)}
          onSetGraphicsQuality={(q) => engineRef.current?.setGraphicsQuality(q)}
          onSetRadio={(r) => engineRef.current?.setRadioStation(r)}
          onSwitchCharacter={(id) => engineRef.current?.switchProtagonist(id)}
          onStartMission={(id) => engineRef.current?.startMissionById(id)}
          onClearWanted={() => engineRef.current?.clearWantedLevel()}
          onRefillVitals={() => engineRef.current?.refillVitals()}
          onSetCameraSensitivity={(s) => engineRef.current?.setCameraSensitivity(s)}
          onSetInvertCamY={(inv) => engineRef.current?.setInvertCamY(inv)}
          onSaveSlot={(slotId) => engineRef.current?.saveToSlot(slotId)}
          onLoadSlot={(slotId) => engineRef.current?.loadFromSlot(slotId)}
        />
      )}
    </div>
  );
}
