import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Sparkles } from 'lucide-react';

export interface GameIconProps {
  /** Public path to an `.svg` / `.png` icon (e.g. `"/assets/foods/kibble.svg"`). */
  src?: string | null;
  /** Accessible alt text (leave empty for decorative icons). */
  alt?: string;
  /** Optional square width & height in pixels. */
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** Optional custom fallback element rendered when `src` is missing or fails to load. */
  fallback?: ReactNode;
}

/**
 * Moddable game icon renderer (`<img>` with `draggable={false}` and smooth sizing).
 * Swap ANY icon simply by replacing the file in `public/assets/` or updating `iconPath` in JSON.
 */
export function GameIcon({
  src,
  alt = '',
  size,
  className = '',
  style,
  fallback
}: GameIconProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeStyle: CSSProperties | undefined = size !== undefined
    ? { width: size, height: size, ...style }
    : style;

  if (!src || failed) {
    return (
      <span
        className={`inline-flex shrink-0 select-none items-center justify-center ${className}`}
        style={sizeStyle}
        aria-hidden={!alt || undefined}
      >
        {fallback ?? <Sparkles className="h-[72%] w-[72%] text-[#C98A3A]" strokeWidth={2.2} />}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      decoding="async"
      onError={() => setFailed(true)}
      className={`inline-block shrink-0 select-none object-contain ${className}`}
      style={sizeStyle}
      aria-hidden={!alt || undefined}
    />
  );
}

