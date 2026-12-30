import { THEME_CONFIG } from '../../config/themeConfig';

interface VolumeSliderRowProps {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  accentColor: string;
  title: string;
  muted: boolean;
  volume: number;
  onIconToggle: () => void;
  onChangeVolume: (volume: number) => void;
  onCommitVolume?: (volume: number) => void;
}

/** Cozy rounded 0%-100% volume slider row with clickable icon to quick-mute/restore. */
export function VolumeSliderRow({
  icon, iconBg, iconColor, accentColor, title, muted, volume, onIconToggle, onChangeVolume, onCommitVolume
}: VolumeSliderRowProps) {
  const hud = THEME_CONFIG.hud;
  const pct = muted ? 0 : Math.round(volume * 100);
  const trackBg = `linear-gradient(90deg, ${accentColor} ${pct}%, #EADFD3 ${pct}%)`;
  return (
    <div className="rounded-2xl border px-3 py-2.5" style={{ backgroundColor: '#FFF6EE', borderColor: hud.border }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onIconToggle}
            aria-label={muted ? `Unmute ${title}` : `Mute ${title}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm transition active:scale-90"
            style={{ backgroundColor: iconBg, color: iconColor }}
          >
            {icon}
          </button>
          <span className="text-sm font-semibold">{title}</span>
        </div>
        <span className="min-w-[38px] text-right text-xs font-bold tabular-nums" style={{ color: muted ? '#9CA3AF' : iconColor }}>
          {muted ? 'Muted' : `${pct}%`}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        aria-label={`${title} volume`}
        className="frae-slider"
        style={{ background: trackBg, ['--slider-accent' as string]: accentColor }}
        onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
        onPointerUp={(e) => onCommitVolume?.(Number((e.target as HTMLInputElement).value) / 100)}
      />
    </div>
  );
}

