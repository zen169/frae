import { Check, X } from 'lucide-react';
import { getArcadeGame } from '../../config/arcadeConfig';
import type { MultiplayerSession } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';

interface MultiplayerInviteBannerProps {
  invite: MultiplayerSession;
  onAccept: () => void;
  onDecline: () => void;
}

/** Cute live top banner popped on the partner's screen when invited to a 2-player game. */
export function MultiplayerInviteBanner({ invite, onAccept, onDecline }: MultiplayerInviteBannerProps) {
  const game = getArcadeGame(invite.gameId);

  return (
    <div
      role="alertdialog"
      aria-label={`${invite.host} invited you to play ${game.title}`}
      className="arcade-invite-drop absolute inset-x-3 top-[14px] z-[70] mx-auto flex max-w-[390px] items-center gap-2.5 rounded-[22px] border-2 px-3 py-2.5 shadow-2xl backdrop-blur-md"
      style={{
        background: 'linear-gradient(135deg, rgba(255, 250, 238, 0.98) 0%, rgba(255, 232, 240, 0.98) 100%)',
        borderColor: '#E59BB2'
      }}
    >
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border p-1 shadow-sm"
        style={{ background: game.accentBg, borderColor: game.accentBorder }}
        aria-hidden="true"
      >
        <GameIcon src={game.iconPath} size={34} />
      </div>

      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-[13px] font-extrabold text-[#4A3428]">
          {invite.host} invited you to play!
        </p>
        <p className="truncate text-[11px] font-bold text-[#8A5A6C]">
          {game.title} &bull; +{game.rewards.happiness} Happy
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onDecline}
          aria-label="Decline game invite"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8B9A6] bg-white/90 text-[#8B5D4A] shadow-sm transition active:scale-90"
        >
          <X className="h-4 w-4" strokeWidth={2.7} />
        </button>
        <button
          type="button"
          onClick={onAccept}
          aria-label="Accept game invite"
          className="flex h-9 items-center gap-1 rounded-full px-3 text-[12px] font-extrabold text-white shadow-md transition active:scale-95"
          style={{ background: 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' }}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
          Play
        </button>
      </div>
    </div>
  );
}

