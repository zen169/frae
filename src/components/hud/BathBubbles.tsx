import type { BubbleItem } from '../../types/game';

interface BathBubblesProps {
  bubbles: BubbleItem[];
  onPop: (id: number, clientX: number, clientY: number) => void;
}

export function BathBubbles({ bubbles, onPop }: BathBubblesProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {bubbles.map((b) => (
        <button
          key={b.id}
          type="button"
          aria-label="Pop soap bubble"
          onClick={(e) => onPop(b.id, e.clientX, e.clientY)}
          className="pointer-events-auto absolute flex items-center justify-center rounded-full border-2 border-white/80 shadow-sm transition-transform hover:scale-110 active:scale-75"
          style={{
            left: `${b.xPct}%`,
            top: `${b.yPct}%`,
            width: `${b.sizePx}px`,
            height: `${b.sizePx}px`,
            transform: 'translate(-50%, -50%)',
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.9), rgba(168,224,255,0.52) 60%, rgba(114,196,245,0.35))'
          }}
        >
          <span className="h-2.5 w-2.5 -translate-x-1.5 -translate-y-1.5 rounded-full bg-white/80" />
        </button>
      ))}
    </div>
  );
}

