import { Box, Download, Lock, Users, Volume2, VolumeX, X } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { CouplePlayer, SyncStatus } from '../../types/game';

interface SettingsModalProps {
  activePlayer: CouplePlayer | null;
  syncStatus: SyncStatus;
  soundMuted: boolean;
  isExporting: boolean;
  usingCustomGlb: boolean;
  onToggleMute: () => void;
  onSwitchPlayer: () => void;
  onLockRoom: () => void;
  onExportGlb: () => void;
  onClose: () => void;
}

/** Cozy Settings dialog holding Sound, Player/Sync controls, and 3D model / GLB export. */
export function SettingsModal({
  activePlayer,
  syncStatus,
  soundMuted,
  isExporting,
  usingCustomGlb,
  onToggleMute,
  onSwitchPlayer,
  onLockRoom,
  onExportGlb,
  onClose
}: SettingsModalProps) {
  const hud = THEME_CONFIG.hud;
  const isLive = syncStatus === 'live';

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Settings"
        className="w-full max-w-[330px] rounded-[28px] border p-4 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="text-base font-bold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90"
            style={{ backgroundColor: hud.xpTrack }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {/* Sound Toggle */}
          <div
            className="flex items-center justify-between rounded-2xl border px-3 py-2.5"
            style={{ backgroundColor: '#FFF6EE', borderColor: hud.border }}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFE8D4] text-[#C9672A]">
                {soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </span>
              <div className="leading-tight">
                <div className="text-sm font-semibold">Sound Effects</div>
                <div className="text-[11px] font-medium" style={{ color: hud.textSecondary }}>
                  {soundMuted ? 'Muted' : 'On'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition active:scale-95"
              style={{ backgroundColor: soundMuted ? '#9CA3AF' : THEME_CONFIG.liquidNav.highColor }}
            >
              {soundMuted ? 'Unmute' : 'Mute'}
            </button>
          </div>

          {/* Player & Live Sync */}
          <div
            className="rounded-2xl border p-3"
            style={{ backgroundColor: '#FFF6EE', borderColor: hud.border }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span aria-hidden="true">{activePlayer?.emoji ?? '\uD83D\uDC99'}</span>
                <span>{activePlayer?.name ?? 'Guest'}</span>
                <span className="opacity-40">&bull;</span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: isLive ? '#DCFCE7' : '#EFECE8',
                    color: isLive ? '#15803D' : '#6B7280'
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: isLive ? '#22C55E' : '#9CA3AF' }}
                  />
                  {isLive ? 'Live' : 'Local'}
                </span>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSwitchPlayer}
                className="flex items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-xs font-semibold transition active:scale-95"
                style={{ borderColor: hud.border, color: hud.textPrimary }}
              >
                <Users className="h-3.5 w-3.5" /> Switch Player
              </button>
              <button
                type="button"
                onClick={onLockRoom}
                className="flex items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-xs font-semibold transition active:scale-95"
                style={{ borderColor: hud.border, color: hud.textSecondary }}
              >
                <Lock className="h-3.5 w-3.5" /> Lock Room
              </button>
            </div>
          </div>

          {/* 3D Model Status & GLB Export */}
          <div
            className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5"
            style={{ backgroundColor: '#FFF6EE', borderColor: hud.border }}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAE4FF] text-[#6D45CC]">
                <Box className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-semibold">3D Model</div>
                <div className="text-[11px] font-medium" style={{ color: hud.textSecondary }}>
                  {usingCustomGlb ? 'Custom .glb' : 'Template 3D'}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportGlb}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition active:scale-95 disabled:opacity-60"
              style={{ backgroundColor: '#7C4FE0' }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? 'Exporting...' : 'Export .glb'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

