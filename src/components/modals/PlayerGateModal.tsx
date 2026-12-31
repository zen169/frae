import { useState } from 'react';
import { Heart, Lock, X } from 'lucide-react';
import { COUPLE_CONFIG } from '../../config/coupleConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { CouplePlayer } from '../../types/couple';
import { GameIcon } from '../shared/GameIcon';

interface PlayerGateModalProps {
  mode: 'gate' | 'switch';
  currentPlayer: CouplePlayer | null;
  onUnlock: (playerId: string) => void;
  onLock?: () => void;
  onClose?: () => void;
}

/** Cozy Couple Gate (PIN + player identity picker) and lightweight player switcher. */
export function PlayerGateModal({
  mode,
  currentPlayer,
  onUnlock,
  onLock,
  onClose
}: PlayerGateModalProps) {
  const [pin, setPin] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    currentPlayer?.id ?? COUPLE_CONFIG.players[0].id
  );
  const [error, setError] = useState<string | null>(null);
  const hud = THEME_CONFIG.hud;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'gate') {
      if (pin.trim() !== COUPLE_CONFIG.secretPin) {
        setError('Wrong secret PIN \u2014 try again!');
        return;
      }
    }
    setError(null);
    onUnlock(selectedId);
  };

  return (
    <div
      className={`absolute inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md ${
        mode === 'gate' ? 'bg-[#FFF5EB]/90' : 'bg-black/30'
      }`}
    >
      <form
        role="dialog"
        aria-label={mode === 'gate' ? 'Couple gate unlock' : 'Switch player'}
        onSubmit={handleSubmit}
        className="w-full max-w-[330px] rounded-[28px] border-2 p-5 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ backgroundColor: hud.accentCoral }}
            >
              {mode === 'gate' ? <Lock className="h-5 w-5" /> : <Heart className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="text-base font-extrabold leading-tight">
                {mode === 'gate' ? 'Our Cozy Room' : 'Who\u2019s playing?'}
              </h2>
              <p className="text-[11px] font-bold" style={{ color: hud.textSecondary }}>
                {mode === 'gate' ? 'Enter our 4-digit secret PIN' : 'Switch device identity'}
              </p>
            </div>
          </div>
          {mode === 'switch' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close player switcher"
              className="flex h-7 w-7 items-center justify-center rounded-full transition active:scale-90"
              style={{ backgroundColor: hud.xpTrack }}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {mode === 'gate' && (
          <div className="mb-4">
            <label
              htmlFor="frae-couple-pin"
              className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide"
              style={{ color: hud.textSecondary }}
            >
              Secret PIN
            </label>
            <input
              id="frae-couple-pin"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                setError(null);
              }}
              placeholder="••••"
              className="w-full rounded-2xl border-2 px-4 py-2.5 text-center text-xl font-extrabold tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#F07D62]/50"
              style={{ backgroundColor: '#FFF5EB', borderColor: hud.border, color: hud.textPrimary }}
            />
            {error && (
              <p className="mt-1.5 text-center text-xs font-extrabold text-[#C9433B]">
                {error}
              </p>
            )}
          </div>
        )}

        <div className="mb-4">
          <p
            className="mb-2 text-[11px] font-extrabold uppercase tracking-wide"
            style={{ color: hud.textSecondary }}
          >
            Who&rsquo;s playing?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {COUPLE_CONFIG.players.map((player) => {
              const active = selectedId === player.id;
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(player.id);
                    if (mode === 'switch') onUnlock(player.id);
                  }}
                  className="flex flex-col items-center gap-1 rounded-2xl border-2 px-3 py-3 transition active:scale-95"
                  style={{
                    backgroundColor: active ? '#FFE7DF' : '#FFF6EE',
                    borderColor: active ? hud.accentCoral : hud.border,
                    color: hud.textPrimary
                  }}
                >
                  <GameIcon src={player.iconPath} size={30} />
                  <span className="text-sm font-extrabold">{player.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {mode === 'gate' ? (
          <button
            type="submit"
            disabled={pin.length < 4}
            className="w-full rounded-2xl py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
            style={{ backgroundColor: hud.accentCoral }}
          >
            Enter Room
          </button>
        ) : (
          onLock && (
            <button
              type="button"
              onClick={onLock}
              className="w-full rounded-2xl border py-2 text-xs font-extrabold transition active:scale-95"
              style={{ borderColor: hud.border, backgroundColor: '#FFF5EB', color: hud.textSecondary }}
            >
              Lock room (re-enter PIN)
            </button>
          )
        )}
      </form>
    </div>
  );
}
