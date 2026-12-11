import React from 'react';
import { Crosshair, ShieldAlert, X, Zap } from 'lucide-react';
import { GameHudSnapshot, WeaponId } from '../types/game';
import { WEAPONS } from '../world/mapData';

interface WeaponWheelProps {
  hud: GameHudSnapshot;
  onSelectWeapon: (id: WeaponId) => void;
  onClose: () => void;
}

export const WeaponWheel: React.FC<WeaponWheelProps> = ({
  hud,
  onSelectWeapon,
  onClose,
}) => {
  const list: WeaponId[] = ['unarmed', 'pistol', 'smg', 'emp'];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060913]/82 p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0b1222] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <Crosshair className="h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Tactical Loadout · Weapon Wheel
              </h2>
              <p className="text-xs text-slate-400">
                Tap a slot or press 1–4 · Hold Fire on phone or press E / Right-Click on PC
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {list.map((wid, idx) => {
            const spec = WEAPONS[wid];
            const isSelected = hud.activeWeapon === wid;

            return (
              <button
                key={wid}
                type="button"
                onClick={() => {
                  onSelectWeapon(wid);
                  onClose();
                }}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-amber-400 bg-slate-900'
                    : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs text-slate-400">
                    Slot {idx + 1}
                  </span>
                  {wid === 'emp' ? (
                    <Zap className="h-4 w-4 text-sky-400" />
                  ) : wid === 'unarmed' ? (
                    <ShieldAlert className="h-4 w-4 text-slate-400" />
                  ) : (
                    <Crosshair className="h-4 w-4 text-amber-400" />
                  )}
                </div>

                <div className="mt-3">
                  <div className="font-display text-base font-bold text-white">
                    {spec.name}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                    <span>DMG {spec.damage}</span>
                    <span aria-hidden="true">·</span>
                    <span>Range {spec.range}m</span>
                    {wid !== 'unarmed' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-amber-300">
                          ∞ Free Ammo
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
