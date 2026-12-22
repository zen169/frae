import type { CSSProperties } from 'react';
import type { ParticleItem } from '../../types/game';

interface ParticleLayerProps {
  particles: ParticleItem[];
}

/** Lightweight CSS-animated 2D particle bursts (hearts, stars, sparkles). */
export function ParticleLayer({ particles }: ParticleLayerProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      {particles.map((p) => {
        const style = {
          left: `${p.xPct}%`,
          top: `${p.yPct}%`,
          fontSize: `${p.sizePx}px`,
          color: p.color,
          '--drift': `${p.driftX}px`,
          '--dur': `${p.durationMs}ms`,
          '--delay': `${p.delayMs}ms`
        } as CSSProperties;

        return (
          <span
            key={p.id}
            style={style}
            className="particle-float absolute select-none drop-shadow-sm"
          >
            {p.emoji}
          </span>
        );
      })}
    </div>
  );
}

