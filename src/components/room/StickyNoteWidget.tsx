import { GAME_CONFIG } from '../../config/gameConfig';
import type { StickyNote } from '../../types/game';

interface StickyNoteWidgetProps {
  note: StickyNote;
  onOpen: () => void;
}

/** Cute pinned pastel sticky note tucked neatly on the upper-right wall. */
export function StickyNoteWidget({ note, onOpen }: StickyNoteWidgetProps) {
  const palette = GAME_CONFIG.stickyNoteColors[note.color] ?? GAME_CONFIG.stickyNoteColors.yellow;
  const maxLen = GAME_CONFIG.couple.stickyNoteSnippetLength;
  const raw = note.text.trim() || 'Leave a sweet note...';
  const snippet = raw.length > maxLen ? `${raw.slice(0, maxLen).trimEnd()}...` : raw;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Sticky note from ${note.author}: ${raw}`}
      className="absolute right-3 top-[200px] z-[15] w-[108px] rotate-2 rounded-xl border px-2.5 pb-2 pt-3 text-left shadow-md transition hover:rotate-0 hover:scale-105 active:scale-95"
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        color: palette.text,
        boxShadow: '0 6px 14px rgba(84, 48, 22, 0.16)'
      }}
    >
      {/* Cute pushpin */}
      <span
        aria-hidden="true"
        className="absolute -top-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white/80 shadow-sm"
        style={{ backgroundColor: palette.pin }}
      />
      <p className="line-clamp-3 break-words text-[10px] font-bold leading-snug">
        {snippet}
      </p>
      <div className="mt-1.5 truncate text-[9px] font-extrabold opacity-75">
        &mdash; {note.author}
      </div>
    </button>
  );
}

