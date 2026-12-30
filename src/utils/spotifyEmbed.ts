export type SpotifyEmbedType = 'track' | 'album' | 'playlist';

export interface ParsedSpotifyLink {
  type: SpotifyEmbedType;
  id: string;
  canonicalUrl: string;
  embedUrl: string;
}

const SPOTIFY_TYPES = new Set<string>(['track', 'album', 'playlist']);
const SPOTIFY_ID_RE = /^[A-Za-z0-9]{10,40}$/;

/**
 * Validates and converts a pasted Spotify share URL (track, album, or playlist)
 * or `spotify:{type}:{id}` URI into a clean official Spotify Embed URL.
 * Strips query parameters like `?si=...` and locale path prefixes like `/intl-en/`.
 */
export function parseSpotifyEmbed(raw: string): ParsedSpotifyLink | null {
  const input = raw.trim();
  if (!input) return null;

  // Support `spotify:track:...` URI format
  if (input.toLowerCase().startsWith('spotify:')) {
    const parts = input.split(':');
    const type = parts[1]?.toLowerCase() ?? '';
    const id = parts[2]?.trim() ?? '';
    if (!SPOTIFY_TYPES.has(type) || !SPOTIFY_ID_RE.test(id)) return null;
    const t = type as SpotifyEmbedType;
    return {
      type: t,
      id,
      canonicalUrl: `https://open.spotify.com/${t}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${t}/${id}?utm_source=generator`
    };
  }

  let url: URL;
  try {
    url = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (host !== 'open.spotify.com' && host !== 'play.spotify.com') return null;

  // Ignore optional `/intl-xx/` and `/embed/` path prefixes.
  const segments = url.pathname
    .split('/')
    .filter(Boolean)
    .filter((s) => !/^intl-[a-z]{2}(?:-[a-z]{2})?$/i.test(s) && s.toLowerCase() !== 'embed');

  const rawType = segments[0]?.toLowerCase() ?? '';
  const id = segments[1]?.trim() ?? '';
  if (!SPOTIFY_TYPES.has(rawType) || !SPOTIFY_ID_RE.test(id)) return null;

  const t = rawType as SpotifyEmbedType;
  return {
    type: t,
    id,
    canonicalUrl: `https://open.spotify.com/${t}/${id}`,
    embedUrl: `https://open.spotify.com/embed/${t}/${id}?utm_source=generator`
  };
}

