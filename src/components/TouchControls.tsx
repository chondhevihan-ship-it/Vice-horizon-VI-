import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  Building2,
  Car,
  Crosshair,
  Flag,
  LogOut,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { GameHudSnapshot } from '../types/game';

interface TouchControlsProps {
  hud: GameHudSnapshot;
  onMove: (x: number, y: number) => void;
  onDrive: (
    patch: Partial<{
      steer: number;
      throttle: number;
      brake: number;
      handbrake: boolean;
      ascend: boolean;
      descend: boolean;
    }>,
  ) => void;
  onJump: (active: boolean) => void;
  onFireChange: (active: boolean) => void;
  onPrimaryAction: () => void;
  onEnterExitVehicle: () => void;
  onEnterExitBuilding: () => void;
  onToggleDuty: () => void;
  onHorn: () => void;
  onResetCamera: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  onMove,
  onDrive,
  onJump,
  onFireChange,
  onPrimaryAction,
  onEnterExitVehicle,
  onEnterExitBuilding,
  onToggleDuty,
  onHorn,
  onResetCamera,
}) => {
  const isDriving = Boolean(hud.inVehicleName);
  const isAircraft =
    hud.inVehicleCategory === 'helicopter' || hud.inVehicleCategory === 'plane';

  // Virtual Joystick State (On-Foot)
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const maxRadius = 38;
  const isSprintingStick = Math.hypot(knobOffset.x, knobOffset.y) > maxRadius * 0.78;

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    // Screen +Y is down, forward movement is -dy
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const resetStick = () => {
    stickPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  // Hold button helper using pointer capture so multi-touch & finger slip never get stuck
  const bindHold = (onStart: () => void, onEnd: () => void) => ({
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture errors on synthetic events
      }
      onStart();
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onEnd();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onEnd();
    },
    onLostPointerCapture: () => {
      onEnd();
    },
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-25 flex items-end justify-between px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6 select-none">
      {/* LEFT THUMB ZONE: Joystick (On Foot) or Steering Buttons (Driving) */}
      <div className="pointer-events-auto flex items-end">
        {isDriving ? (
          <div className="flex items-center gap-2.5 sm:gap-3 touch-none">
            <button
              type="button"
              aria-label="Steer Left"
              {...bindHold(
                () => onDrive({ steer: 1 }),
                () => onDrive({ steer: 0 }),
              )}
              className="flex h-14 w-14 sm:h-16 sm:w-16 [@media(max-height:460px)]:h-12 [@media(max-height:460px)]:w-12 items-center justify-center rounded-2xl border border-slate-700 bg-[#080d1a]/88 text-white active:bg-rose-500 active:border-rose-400 shadow-xl touch-none"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              aria-label="Steer Right"
              {...bindHold(
                () => onDrive({ steer: -1 }),
                () => onDrive({ steer: 0 }),
              )}
              className="flex h-14 w-14 sm:h-16 sm:w-16 [@media(max-height:460px)]:h-12 [@media(max-height:460px)]:w-12 items-center justify-center rounded-2xl border border-slate-700 bg-[#080d1a]/88 text-white active:bg-rose-500 active:border-rose-400 shadow-xl touch-none"
            >
              <ArrowRight className="h-6 w-6" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <div
              ref={stickBaseRef}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (stickPointerId.current !== null) return;
                stickPointerId.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                updateStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (stickPointerId.current !== e.pointerId) return;
                e.stopPropagation();
                updateStick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (stickPointerId.current === e.pointerId) {
                  e.stopPropagation();
                  resetStick();
                }
              }}
              onPointerCancel={(e) => {
                if (stickPointerId.current === e.pointerId) {
                  e.stopPropagation();
                  resetStick();
                }
              }}
              onLostPointerCapture={resetStick}
              className={`relative flex h-28 w-28 [@media(max-height:460px)]:h-24 [@media(max-height:460px)]:w-24 items-center justify-center rounded-full border-2 bg-[#080d1a]/78 shadow-2xl touch-none transition-colors ${
                isSprintingStick ? 'border-rose-400' : 'border-slate-700/90'
              }`}
            >
              <div
                className={`h-12 w-12 [@media(max-height:460px)]:h-10 [@media(max-height:460px)]:w-10 rounded-full border shadow-lg ${
                  isSprintingStick
                    ? 'border-rose-200 bg-rose-400'
                    : 'border-white/40 bg-slate-200/90'
                }`}
                style={{
                  transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                }}
              />
            </div>
            <span className="text-[10px] font-medium text-slate-400">
              {isSprintingStick ? 'Sprinting' : 'Move · Edge Sprint'}
            </span>
          </div>
        )}
      </div>

      {/* RIGHT THUMB ZONE: Pedals & Driving Controls OR On-Foot Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
        {isDriving ? (
          <>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                aria-label="Reset 360 Camera"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onResetCamera();
                }}
                className="flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-slate-700 bg-[#080d1a]/90 px-2.5 text-slate-200 active:bg-slate-700 touch-none"
              >
                <RotateCcw className="h-4 w-4 text-sky-400" />
              </button>
              {hud.canToggleDuty && (
                <button
                  type="button"
                  aria-label="Toggle Career Duty"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onToggleDuty();
                  }}
                  className={`flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold touch-none ${
                    hud.activeJob
                      ? 'border-sky-400 bg-sky-600/90 text-white active:bg-sky-400'
                      : 'border-amber-500/60 bg-[#080d1a]/92 text-amber-300 active:bg-amber-500 active:text-slate-950'
                  }`}
                >
                  <Briefcase className="h-4 w-4" />
                  <span>{hud.activeJob ? 'End Job' : 'Duty'}</span>
                </button>
              )}
              <button
                type="button"
                aria-label="Horn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onHorn();
                }}
                className="flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#080d1a]/90 px-3 text-xs font-semibold text-slate-200 active:bg-slate-700 touch-none"
              >
                <Volume2 className="h-4 w-4 text-amber-400" />
                <span>Horn</span>
              </button>
              <button
                type="button"
                aria-label="Exit Vehicle"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onEnterExitVehicle();
                }}
                className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/50 bg-[#080d1a]/92 px-3 text-xs font-semibold text-rose-300 active:bg-rose-500 active:text-white touch-none"
              >
                <LogOut className="h-4 w-4" />
                <span>Exit</span>
              </button>
            </div>

            <div className="flex items-end gap-2 sm:gap-2.5">
              {hud.canVehicleShoot && (
                <button
                  type="button"
                  aria-label="Fire Vehicle Weapon"
                  {...bindHold(
                    () => onFireChange(true),
                    () => onFireChange(false),
                  )}
                  className="flex h-12 min-w-[52px] [@media(max-height:460px)]:h-11 items-center justify-center rounded-xl border-2 border-rose-400 bg-rose-600/90 px-2.5 text-white active:bg-rose-400 shadow-lg touch-none"
                >
                  <Crosshair className="h-5 w-5" />
                </button>
              )}
              {isAircraft ? (
                <>
                  <button
                    type="button"
                    aria-label="Descend Aircraft"
                    {...bindHold(
                      () => onDrive({ descend: true }),
                      () => onDrive({ descend: false }),
                    )}
                    className="flex h-12 min-w-[54px] [@media(max-height:460px)]:h-11 items-center justify-center rounded-xl border border-amber-500/50 bg-[#080d1a]/90 px-2.5 text-xs font-bold text-amber-300 active:bg-amber-500 active:text-slate-950 shadow-lg touch-none"
                  >
                    Down ↓
                  </button>
                  <button
                    type="button"
                    aria-label="Climb Aircraft"
                    {...bindHold(
                      () => onDrive({ ascend: true }),
                      () => onDrive({ ascend: false }),
                    )}
                    className="flex h-12 min-w-[54px] [@media(max-height:460px)]:h-11 items-center justify-center rounded-xl border border-sky-400/60 bg-sky-600/90 px-2.5 text-xs font-bold text-white active:bg-sky-400 active:text-slate-950 shadow-lg touch-none"
                  >
                    Climb ↑
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  aria-label="Handbrake Drift"
                  {...bindHold(
                    () => onDrive({ handbrake: true }),
                    () => onDrive({ handbrake: false }),
                  )}
                  className="flex h-12 min-w-[52px] [@media(max-height:460px)]:h-11 items-center justify-center rounded-xl border border-amber-500/50 bg-[#080d1a]/90 px-3 text-xs font-bold text-amber-300 active:bg-amber-500 active:text-slate-950 shadow-lg touch-none"
                >
                  Drift
                </button>
              )}
              <button
                type="button"
                aria-label="Brake or Reverse"
                {...bindHold(
                  () => onDrive({ brake: 1 }),
                  () => onDrive({ brake: 0 }),
                )}
                className="flex h-14 w-14 [@media(max-height:460px)]:h-12 [@media(max-height:460px)]:w-12 items-center justify-center rounded-2xl border border-rose-500/60 bg-[#080d1a]/90 text-rose-300 active:bg-rose-500 active:text-white shadow-xl touch-none"
              >
                <ArrowDown className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="Accelerate Gas"
                {...bindHold(
                  () => onDrive({ throttle: 1 }),
                  () => onDrive({ throttle: 0 }),
                )}
                className="flex h-16 w-16 [@media(max-height:460px)]:h-14 [@media(max-height:460px)]:w-14 items-center justify-center rounded-2xl border border-emerald-400/70 bg-emerald-600/90 text-white active:bg-emerald-400 active:text-slate-950 shadow-xl touch-none"
              >
                <ArrowUp className="h-7 w-7" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                aria-label="Reset 360 Camera"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onResetCamera();
                }}
                className="flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-slate-700 bg-[#080d1a]/90 px-2.5 text-slate-200 active:bg-slate-700 touch-none"
              >
                <RotateCcw className="h-4 w-4 text-sky-400" />
              </button>

              {hud.nearbyVehicleName && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onEnterExitVehicle();
                  }}
                  className="flex h-11 items-center gap-1.5 rounded-xl border border-sky-400/70 bg-sky-600/90 px-3 text-xs font-bold text-white shadow-xl active:bg-sky-400 touch-none"
                >
                  <Car className="h-4 w-4" />
                  <span>Enter</span>
                </button>
              )}

              {(hud.nearbyBuildingName || hud.nearBuildingExit) && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onEnterExitBuilding();
                  }}
                  className="flex h-11 items-center gap-1.5 rounded-xl border border-emerald-400/70 bg-emerald-600/90 px-3 text-xs font-bold text-white shadow-xl active:bg-emerald-400 touch-none"
                >
                  <Building2 className="h-4 w-4" />
                  <span>{hud.nearBuildingExit ? 'Exit Bldg' : 'Enter Bldg'}</span>
                </button>
              )}

              {hud.nearbyMission && !hud.activeMission && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onPrimaryAction();
                  }}
                  className="flex h-11 items-center gap-1.5 rounded-xl border border-amber-400/70 bg-amber-500 px-3 text-xs font-bold text-slate-950 shadow-xl active:bg-amber-300 touch-none"
                >
                  <Flag className="h-4 w-4" />
                  <span>Start</span>
                </button>
              )}
            </div>

            <div className="flex items-end gap-2.5">
              <button
                type="button"
                aria-label="Jump"
                {...bindHold(
                  () => onJump(true),
                  () => onJump(false),
                )}
                className="flex h-13 min-w-[54px] [@media(max-height:460px)]:h-11 items-center justify-center rounded-2xl border border-slate-700 bg-[#080d1a]/90 px-3 text-xs font-semibold text-slate-100 active:bg-slate-700 shadow-lg touch-none"
              >
                Jump
              </button>
              <button
                type="button"
                aria-label="Fire Weapon"
                {...bindHold(
                  () => onFireChange(true),
                  () => onFireChange(false),
                )}
                className="flex h-16 w-16 [@media(max-height:460px)]:h-14 [@media(max-height:460px)]:w-14 items-center justify-center rounded-full border-2 border-rose-400 bg-rose-500/95 text-white shadow-xl active:scale-95 touch-none"
              >
                <Crosshair className="h-7 w-7" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
