import { useState } from 'react';
import { ChevronDown, ChevronUp, Radio, X } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';

interface SpotifyMiniPlayerProps {
  embedUrl: string;
  updatedBy: string | null;
  compactMode: boolean;
  onOpenRadio: () => void;
  onStop: () => void;
}

/**
 * Persistent compact Spotify Embed bar (80px tall iframe).
 * Never uses `display: none` when minimized or inside full-screen overlays so
 * iOS Safari and Chrome keep playback alive continuously across rooms.
 */
export function SpotifyMiniPlayer({ embedUrl, updatedBy, compactMode, onOpenRadio, onStop }: SpotifyMiniPlayerProps) {
  const [minimized, setMinimized] = useState(false);
  const hud = THEME_CONFIG.hud;
  const isCollapsed = minimized || compactMode;

  return (
    <div className="safe-top pointer-events-none absolute inset-x-0 top-0 z-20 px-3 transition-all duration-200">
      <div className="relative mt-[84px] pr-[52px]">
        {/* Compact visible pill when minimized (hidden under modals/overlays while iframe keeps playing) */}
        {isCollapsed && !compactMode && (
          <div
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 shadow-md backdrop-blur-md"
            style={{ backgroundColor: 'rgba(255, 251, 246, 0.94)', borderColor: hud.border, color: hud.textPrimary }}
          >
            <span className="h-2 w-2 rounded-full bg-[#1DB954]" aria-hidden="true" />
            <button
              type="button"
              onClick={onOpenRadio}
              className="text-[11px] font-bold leading-none"
              aria-label="Open Radio settings"
            >
              Spotify{updatedBy ? ` \u2022 ${updatedBy}` : ''}
            </button>
            {!compactMode && (
              <button
                type="button"
                onClick={() => setMinimized(false)}
                aria-label="Expand player"
                className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F5E6D6] transition active:scale-90"
              >
                <ChevronDown className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop Spotify radio"
              className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FBE2DF] text-[#B83E3A] transition active:scale-90"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Always-mounted 80px Spotify iframe (kept rendered at low opacity behind pill when collapsed) */}
        <div
          className={
            isCollapsed
              ? 'pointer-events-none fixed left-0 top-0 h-[80px] w-[300px] overflow-hidden opacity-[0.01]'
              : 'pointer-events-auto rounded-[18px] border p-1.5 shadow-lg backdrop-blur-md'
          }
          style={isCollapsed ? undefined : { backgroundColor: 'rgba(255, 251, 246, 0.92)', borderColor: hud.border }}
        >
          {!isCollapsed && (
            <div className="mb-1 flex items-center justify-between gap-2 px-1" style={{ color: hud.textPrimary }}>
              <button
                type="button"
                onClick={onOpenRadio}
                className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold leading-none transition hover:opacity-80"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#1DB954]" aria-hidden="true" />
                <Radio className="h-3 w-3 shrink-0" style={{ color: '#15803D' }} />
                <span className="truncate">
                  Radio{updatedBy ? ` \u2022 ${updatedBy}` : ''}
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMinimized(true)}
                  aria-label="Minimize player"
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F5E6D6] transition active:scale-90"
                >
                  <ChevronUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop Spotify radio"
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FBE2DF] text-[#B83E3A] transition active:scale-90"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}

          <iframe
            key={embedUrl}
            src={embedUrl}
            title="Spotify Radio Player"
            width="100%"
            height="80"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="eager"
            className="block w-full rounded-[12px] border-0 bg-[#181818]"
          />
        </div>
      </div>
    </div>
  );
}
