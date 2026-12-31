import { THEME_CONFIG } from '../../config/themeConfig';
import type { CouplePlayer, SyncStatus } from '../../types/couple';
import { GameIcon } from '../shared/GameIcon';

interface PlayerSyncPillProps {
  activePlayer: CouplePlayer | null;
  syncStatus: SyncStatus;
  onSwitchPlayer: () => void;
}

/** Player switcher pill paired with a Live (green) / Local (gray) Firestore sync indicator. */
export function PlayerSyncPill({
  activePlayer,
  syncStatus,
  onSwitchPlayer
}: PlayerSyncPillProps) {
  const hud = THEME_CONFIG.hud;
  const isLive = syncStatus === 'live';

  return (
    <button
      type="button"
      onClick={onSwitchPlayer}
      title="Switch player"
      className="pointer-events-auto flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-extrabold shadow-sm backdrop-blur-md transition active:scale-95"
      style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
    >
      {activePlayer && (
        <span className="flex items-center gap-1">
          <GameIcon src={activePlayer.iconPath} size={14} />
          <span>{activePlayer.name}</span>
        </span>
      )}
      <span
        className="inline-flex items-center gap-1 rounded-full px-1.5 py-[1px] text-[9px] font-extrabold"
        style={{
          backgroundColor: isLive ? '#DCFCE7' : '#EFECE8',
          color: isLive ? '#15803D' : '#6B7280'
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: isLive ? '#22C55E' : '#9CA3AF' }}
        />
        <span>{isLive ? 'Live' : 'Local'}</span>
      </span>
    </button>
  );
}

