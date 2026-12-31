import { X } from 'lucide-react';
import { COUPLE_CONFIG } from '../../config/coupleConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActivityItem } from '../../types/couple';
import { resolveActivityIcon } from '../../utils/iconLookup';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { AnyGameIcon } from '../shared/AnyGameIcon';
import { GameIcon } from '../shared/GameIcon';

interface ActivityLogModalProps {
  items: ActivityItem[];
  onClose: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: COUPLE_CONFIG.timezone,
    month: 'short',
    day: 'numeric'
  }).format(ts);
}

/** Shared couple activity feed stored inside the single synced game state document. */
export function ActivityLogModal({ items, onClose }: ActivityLogModalProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/25 p-3 backdrop-blur-[2px] sm:items-center">
      <div
        role="dialog"
        aria-label="Shared activity log"
        className="flex max-h-[75%] w-full max-w-[360px] flex-col rounded-3xl border shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: hud.border }}>
          <div>
            <h2 className="text-sm font-extrabold">Activity Log</h2>
            <p className="text-[10px] font-bold" style={{ color: hud.textSecondary }}>
              Latest {items.length}/{COUPLE_CONFIG.maxActivityLog} moments with Freya
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity log"
            className="flex h-7 w-7 items-center justify-center rounded-full transition active:scale-90"
            style={{ backgroundColor: hud.xpTrack }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <GameIcon src={GAME_ICONS.paw} size={36} />
              <p className="mt-1.5 text-xs font-bold" style={{ color: hud.textSecondary }}>
                No memories yet &mdash; feed or pet Freya to start your log!
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-2.5 rounded-2xl border px-2.5 py-2"
                  style={{ backgroundColor: '#FFF6EE', borderColor: 'rgba(218,179,141,0.35)' }}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm"
                    aria-hidden="true"
                  >
                    <AnyGameIcon icon={resolveActivityIcon(item.kind, item.iconPath)} size={19} color={hud.textPrimary} />
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-xs font-bold">
                      <span className="font-extrabold">{item.actor}</span>{' '}
                      <span>{item.message}</span>
                    </p>
                    <p className="mt-0.5 text-[10px] font-bold" style={{ color: hud.textSecondary }}>
                      {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

