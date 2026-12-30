import { Sparkles, X } from 'lucide-react';
import { compareVersions, type ChangelogEntry } from '../../config/changelogConfig';
import { THEME_CONFIG } from '../../config/themeConfig';

interface WhatsNewModalProps {
  entries: readonly ChangelogEntry[];
  mode: 'missed' | 'history';
  currentVersion: string;
  onDismiss: () => void;
}

/** Cozy stacked "What's New" modal displaying every missed update (or full version history). */
export function WhatsNewModal({ entries, mode, currentVersion, onDismiss }: WhatsNewModalProps) {
  const hud = THEME_CONFIG.hud;
  const isMissed = mode === 'missed';
  const countLabel = entries.length === 1 ? '1 new update' : `${entries.length} new updates`;

  return (
    <div className="absolute inset-0 z-[45] flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label={isMissed ? "What's New" : 'Update History'}
        className="flex max-h-[82%] w-full max-w-[346px] flex-col rounded-[28px] border shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="flex items-center justify-between border-b px-4 py-3.5" style={{ borderColor: hud.border }}>
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: '#FFF1CE', color: '#B47918' }}
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <h2 className="text-base font-bold">{isMissed ? "What\u2019s New!" : 'Update History'}</h2>
              <p className="text-[11px] font-semibold" style={{ color: hud.textSecondary }}>
                {isMissed ? `${countLabel} since your last visit` : `Current version v${currentVersion}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close what's new"
            className="flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90"
            style={{ backgroundColor: hud.xpTrack }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
          {entries.map((entry, idx) => {
            const isLatest = compareVersions(entry.version, currentVersion) === 0;
            const highlightLatest = isLatest && idx === 0;
            return (
              <section
                key={entry.version}
                className="rounded-2xl border p-3"
                style={{
                  backgroundColor: highlightLatest ? '#FFF5E8' : '#FFF6EE',
                  borderColor: highlightLatest ? '#F0BA7F' : 'rgba(218,179,141,0.45)'
                }}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: highlightLatest ? '#F07D62' : '#EAE4FF',
                      color: highlightLatest ? '#FFFFFF' : '#5F4EA3'
                    }}
                  >
                    v{entry.version}
                  </span>
                  <span className="text-[10px] font-semibold" style={{ color: hud.textSecondary }}>
                    {entry.date}
                  </span>
                </div>
                <h3 className="text-sm font-bold leading-snug">{entry.title}</h3>
                <ul className="mt-1.5 space-y-1">
                  {entry.highlights.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2 text-xs font-medium leading-snug" style={{ color: hud.textSecondary }}>
                      <span
                        className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: highlightLatest ? '#F07D62' : '#B7A9F0' }}
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <div className="border-t px-4 py-3" style={{ borderColor: hud.border }}>
          <button
            type="button"
            onClick={onDismiss}
            className="w-full rounded-2xl py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
            style={{ background: 'linear-gradient(180deg, #F5977B 0%, #E86F54 100%)' }}
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
}
