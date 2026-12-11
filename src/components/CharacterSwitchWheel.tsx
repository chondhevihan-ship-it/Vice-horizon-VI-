import React from 'react';
import { ArrowRightLeft, Car, DollarSign, Shield, X } from 'lucide-react';
import { GameHudSnapshot, ProtagonistId } from '../types/game';
import { getDistrictAt, PROTAGONISTS } from '../world/mapData';

interface CharacterSwitchWheelProps {
  hud: GameHudSnapshot;
  onSelect: (id: ProtagonistId) => void;
  onClose: () => void;
}

export const CharacterSwitchWheel: React.FC<CharacterSwitchWheelProps> = ({
  hud,
  onSelect,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060913]/88 p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0c1324] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <ArrowRightLeft className="h-5 w-5 text-rose-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Leonida Duo · Character Switch
              </h2>
              <p className="text-xs text-slate-400">
                Select a protagonist to trigger aerial camera transition across Vice City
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

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {(['lucia', 'jason'] as const).map((id) => {
            const prof = PROTAGONISTS[id];
            const live = hud.protagonists[id];
            const isCurrent = hud.activeProtagonist === id;
            const district = getDistrictAt(live.x, live.z);

            return (
              <div
                key={id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isCurrent
                    ? 'border-rose-500/70 bg-slate-900'
                    : 'border-slate-800 bg-slate-950/80 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-400">
                        {prof.role} · {district.name}
                      </div>
                      <h3
                        className="mt-1 font-display text-2xl font-bold"
                        style={{ color: prof.accentHex }}
                      >
                        {prof.fullName}
                      </h3>
                    </div>
                    {isCurrent && (
                      <span className="text-xs font-semibold text-emerald-400">
                        Active Now
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{prof.bio}</p>

                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-800 pt-4 text-xs">
                    <div>
                      <div className="text-slate-500">Cash</div>
                      <div className="mt-0.5 flex items-center gap-1 font-mono-tabular font-semibold text-emerald-400">
                        <DollarSign className="h-3.5 w-3.5" />
                        {live.cash.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Armor</div>
                      <div className="mt-0.5 flex items-center gap-1 font-mono-tabular font-semibold text-sky-400">
                        <Shield className="h-3.5 w-3.5" />
                        {Math.round(live.armor)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Signature Ride</div>
                      <div className="mt-0.5 flex items-center gap-1 truncate font-medium text-slate-200">
                        <Car className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{prof.signatureVehicleName}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => onSelect(id)}
                  className={`mt-5 w-full rounded-lg py-2.5 text-sm font-semibold transition-colors ${
                    isCurrent
                      ? 'cursor-default bg-slate-800 text-slate-400'
                      : 'bg-rose-500 text-white hover:bg-rose-400'
                  }`}
                >
                  {isCurrent ? 'Currently Controlling' : `Switch to ${prof.firstName}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
