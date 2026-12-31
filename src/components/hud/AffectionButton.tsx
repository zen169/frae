import { GAME_CONFIG } from '../../config/gameConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { AffectionType } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';

interface AffectionButtonProps {
  onSend: (type: AffectionType) => void;
}

/** Compact floating couple pill above the bottom-right of ActionBar for Send Kiss / Hug. */
export function AffectionButton({ onSend }: AffectionButtonProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <div
      className="safe-bottom pointer-events-auto absolute bottom-[88px] right-3 z-20 flex items-center gap-1 rounded-full border p-1 shadow-md backdrop-blur-md"
      style={{ backgroundColor: hud.surface, borderColor: hud.border }}
      aria-label="Send affection"
    >
      {(['kiss', 'hug'] as const).map((type) => {
        const meta = GAME_CONFIG.affectionMeta[type];
        return (
          <button
            key={type}
            type="button"
            title={meta.label}
            aria-label={meta.label}
            onClick={() => onSend(type)}
            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition hover:brightness-95 active:scale-90"
            style={{
              backgroundColor: type === 'kiss' ? '#FFE4EC' : '#FFEAD5',
              color: type === 'kiss' ? '#B83E67' : '#A85D22'
            }}
          >
            <GameIcon src={meta.iconPath} size={16} />
            <span>{type === 'kiss' ? 'Kiss' : 'Hug'}</span>
          </button>
        );
      })}
    </div>
  );
}

