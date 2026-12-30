import { useState } from 'react';
import { Music, Radio, X } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import { parseSpotifyEmbed } from '../../utils/spotifyEmbed';

interface RadioModalProps {
  currentUrl: string | null;
  updatedBy: string | null;
  onPlaySpotify: (canonicalUrl: string) => void;
  onUseCozyMusic: () => void;
  onClose: () => void;
}

/** Cozy Radio dialog for pasting a shared live-synced Spotify Track, Album, or Playlist link. */
export function RadioModal({ currentUrl, updatedBy, onPlaySpotify, onUseCozyMusic, onClose }: RadioModalProps) {
  const hud = THEME_CONFIG.hud;
  const [draft, setDraft] = useState(currentUrl ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSpotifyEmbed(draft);
    if (!parsed) {
      setError('Paste a valid Spotify track, album, or playlist link.');
      return;
    }
    setError(null);
    onPlaySpotify(parsed.canonicalUrl);
    onClose();
  };

  const isSpotifyActive = Boolean(currentUrl);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Cozy Radio"
        className="w-full max-w-[340px] rounded-[28px] border p-4 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{ backgroundColor: isSpotifyActive ? '#DCFCE7' : '#FFE8D4', color: isSpotifyActive ? '#15803D' : '#C9672A' }}
            >
              <Radio className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <h2 className="text-base font-bold">Cozy Radio</h2>
              <p className="text-[10px] font-semibold" style={{ color: hud.textSecondary }}>
                {isSpotifyActive
                  ? `Spotify active${updatedBy ? ` \u2022 set by ${updatedBy}` : ''}`
                  : 'Playing cozy game music'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close radio"
            className="flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90"
            style={{ backgroundColor: hud.xpTrack }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold" style={{ color: hud.textSecondary }}>
              Spotify Track, Album, or Playlist URL
            </span>
            <input
              type="text"
              value={draft}
              onChange={(e) => { setDraft(e.target.value); if (error) setError(null); }}
              placeholder="https://open.spotify.com/track/..."
              autoComplete="off"
              className="w-full rounded-2xl border bg-white px-3 py-2.5 text-xs font-medium outline-none transition focus:ring-2 focus:ring-[#68B2E8]/40"
              style={{ borderColor: error ? '#E05A5A' : hud.border, color: hud.textPrimary }}
            />
          </label>

          {error && <p className="text-[11px] font-semibold text-[#C84343]">{error}</p>}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
            style={{ backgroundColor: '#1DB954' }}
          >
            <Radio className="h-3.5 w-3.5" /> Play on Radio
          </button>

          <button
            type="button"
            onClick={() => { onUseCozyMusic(); onClose(); }}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border bg-[#FFF6EE] py-2.5 text-xs font-bold transition active:scale-[0.98]"
            style={{ borderColor: hud.border, color: hud.textPrimary }}
          >
            <Music className="h-3.5 w-3.5" style={{ color: '#C9672A' }} /> Use Cozy Game Music
          </button>
        </form>

        <p className="mt-3 text-center text-[10px] font-medium leading-snug" style={{ color: hud.textSecondary }}>
          Signed-in browsers play full songs; signed-out browsers play 30s previews. Syncs live for both of you!
        </p>
      </div>
    </div>
  );
}

