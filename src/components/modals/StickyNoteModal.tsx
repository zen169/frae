import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { StickyNote, StickyNoteColor } from '../../types/game';

interface StickyNoteModalProps {
  note: StickyNote;
  onSave: (text: string, color: StickyNoteColor) => void;
  onClose: () => void;
}

const COLOR_OPTIONS: StickyNoteColor[] = ['yellow', 'pink', 'mint', 'lavender'];

export function StickyNoteModal({ note, onSave, onClose }: StickyNoteModalProps) {
  const [text, setText] = useState(note.text);
  const [color, setColor] = useState<StickyNoteColor>(note.color);
  const hud = THEME_CONFIG.hud;
  const palette = GAME_CONFIG.stickyNoteColors[color];
  const maxLen = GAME_CONFIG.couple.stickyNoteMaxLength;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(text, color);
    onClose();
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[2px]">
      <form
        role="dialog"
        aria-label="Couple sticky note"
        onSubmit={handleSave}
        className="w-full max-w-[320px] rounded-3xl border p-4 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold">Love Note</h2>
            <p className="text-[10px] font-bold" style={{ color: hud.textSecondary }}>
              Last written by {note.author}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sticky note"
            className="flex h-7 w-7 items-center justify-center rounded-full transition active:scale-90"
            style={{ backgroundColor: hud.xpTrack }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="relative rounded-2xl border-2 p-3 pt-4 shadow-inner transition-colors"
          style={{ backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }}
        >
          <span
            aria-hidden="true"
            className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white shadow-sm"
            style={{ backgroundColor: palette.pin }}
          />
          <textarea
            value={text}
            maxLength={maxLen}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder="Write a sweet note for your partner..."
            className="w-full resize-none bg-transparent text-sm font-bold leading-relaxed placeholder:opacity-50 focus:outline-none"
          />
          <div className="text-right text-[10px] font-bold opacity-65">
            {text.length}/{maxLen}
          </div>
        </div>

        <div className="my-3 flex items-center justify-between">
          <span className="text-[11px] font-extrabold" style={{ color: hud.textSecondary }}>
            Note color
          </span>
          <div className="flex items-center gap-2">
            {COLOR_OPTIONS.map((c) => {
              const sw = GAME_CONFIG.stickyNoteColors[c];
              const selected = c === color;
              return (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setColor(c)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition active:scale-90 ${selected ? 'scale-110 ring-2 ring-[#F07D62]/60' : ''}`}
                  style={{ backgroundColor: sw.bg, borderColor: sw.border }}
                >
                  {selected && <Check className="h-3.5 w-3.5" style={{ color: sw.text }} />}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-2xl py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-95"
          style={{ backgroundColor: hud.accentCoral }}
        >
          Pin Note
        </button>
      </form>
    </div>
  );
}

