import { Bell, Coins, Download, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { CouplePlayer, PetNeeds, StreakState, SyncStatus } from '../../types/game';
import { PlayerSyncPill } from './PlayerSyncPill';
import { StreakBadge } from './StreakBadge';

interface TopHudProps {
  level: number;
  xpProgress: number;
  coins: number;
  needs: PetNeeds;
  streak: StreakState;
  activePlayer: CouplePlayer | null;
  syncStatus: SyncStatus;
  soundMuted: boolean;
  isExporting: boolean;
  usingCustomGlb: boolean;
  onToggleMute: () => void;
  onOpenLog: () => void;
  onSwitchPlayer: () => void;
  onPressStreak: () => void;
  onExportGlb: () => void;
}

export function TopHud({
  level, xpProgress, coins, needs, streak, activePlayer, syncStatus,
  soundMuted, isExporting, usingCustomGlb,
  onToggleMute, onOpenLog, onSwitchPlayer, onPressStreak, onExportGlb
}: TopHudProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <header className="safe-top pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-1 px-3">
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        {/* Freya Badge + Level/XP */}
        <div
          className="flex min-w-0 items-center gap-2 rounded-full border px-2.5 py-1 shadow-sm backdrop-blur-md"
          style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
        >
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white shadow-inner"
            style={{ backgroundColor: hud.accentCoral }}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-extrabold">{GAME_CONFIG.petName}</span>
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white"
                style={{ backgroundColor: hud.accentHoney }}
              >
                Lv.{level}
              </span>
            </div>
            <div
              className="mt-0.5 h-1.5 w-16 overflow-hidden rounded-full sm:w-20"
              style={{ backgroundColor: hud.xpTrack }}
              aria-label="XP progress"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.round(xpProgress * 100)}%`, backgroundColor: hud.xpFill }}
              />
            </div>
          </div>
        </div>

        {/* Coins + Activity Log Bell + Sound */}
        <div className="flex shrink-0 items-center gap-1">
          <div
            className="flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-extrabold shadow-sm backdrop-blur-md"
            style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
            aria-label={`Coins: ${coins}`}
          >
            <Coins className="h-3.5 w-3.5" style={{ color: hud.accentHoney }} />
            <span>{coins}</span>
          </div>

          <button
            type="button"
            onClick={onOpenLog}
            aria-label="Open activity log"
            title="Activity Log"
            className="flex h-8 w-8 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition active:scale-90"
            style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
          >
            <Bell className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={soundMuted ? 'Unmute sound' : 'Mute sound'}
            className="flex h-8 w-8 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition active:scale-90"
            style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
          >
            {soundMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Slim 4-Need Mini-Bars */}
      <div
        className="grid grid-cols-4 gap-1.5 rounded-2xl border px-2 py-1 shadow-sm backdrop-blur-md"
        style={{ backgroundColor: hud.surface, borderColor: hud.border }}
      >
        {GAME_CONFIG.needMeta.map((meta) => {
          const val = Math.round(needs[meta.key]);
          return (
            <div key={meta.key} className="flex items-center gap-1">
              <span className="text-[11px] leading-none" aria-hidden="true">{meta.emoji}</span>
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full"
                style={{ backgroundColor: hud.xpTrack }}
                title={`${meta.label}: ${val}%`}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${val}%`, backgroundColor: meta.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Streak Badge + Player Switcher & Sync Dot */}
      <div className="flex items-center justify-between gap-1.5 px-0.5">
        <StreakBadge streak={streak} onPress={onPressStreak} />
        <PlayerSyncPill activePlayer={activePlayer} syncStatus={syncStatus} onSwitchPlayer={onSwitchPlayer} />
      </div>

      {/* Compact dev toolbar row */}
      <div className="flex items-center justify-between px-0.5">
        <span
          className="rounded-full px-2 py-[1px] text-[9px] font-bold tracking-wide"
          style={{ backgroundColor: hud.surface, color: hud.textSecondary, border: `1px solid ${hud.border}` }}
        >
          {usingCustomGlb ? 'Custom .glb' : 'Template 3D'}
        </span>

        <button
          type="button"
          onClick={onExportGlb}
          disabled={isExporting}
          className="pointer-events-auto flex items-center gap-1 rounded-full border px-2 py-[1px] text-[9px] font-extrabold shadow-sm transition active:scale-95 disabled:opacity-60"
          style={{ backgroundColor: hud.devBtnBg, borderColor: hud.border, color: hud.devBtnText }}
        >
          <Download className="h-2.5 w-2.5" />
          <span>{isExporting ? 'Exporting...' : 'Export .glb'}</span>
        </button>
      </div>
    </header>
  );
}
