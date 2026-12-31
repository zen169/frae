import type { CSSProperties } from 'react';
import type { ParticleItem } from '../../types/game';
import { AnyGameIcon } from '../shared/AnyGameIcon';

interface ParticleLayerProps {
  particles: ParticleItem[];
}

/** Lightweight CSS-animated 2D custom vector particle bursts (hearts, stars, sparkles, crumbs, Zzz). */
export function ParticleLayer({ particles }: ParticleLayerProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      {particles.map((p) => {
        const style = {
          left: `${p.xPct}%`,
          top: `${p.yPct}%`,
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
            <AnyGameIcon icon={p.iconPath} size={p.sizePx} color={p.color} />
          </span>
        );
      })}
    </div>
  );
}
