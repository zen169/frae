import { useEffect, useRef, useState } from 'react';
import { Lock, Music, RefreshCw, Sparkles, Users, Volume2, VolumeX, X } from 'lucide-react';
import { APP_VERSION } from '../../config/changelogConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { CouplePlayer, SyncStatus } from '../../types/game';
import { checkForAppUpdate } from '../../utils/pwaUpdater';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { playSound } from '../../utils/sound';
import { GameIcon } from '../shared/GameIcon';
import { VolumeSliderRow } from './VolumeSliderRow';

interface SettingsModalProps {
  activePlayer: CouplePlayer | null;
  syncStatus: SyncStatus;
  soundMuted: boolean;
  bgmMuted: boolean;
  bgmVolume: number;
  sfxVolume: number;
  onToggleMute: () => void;
  onToggleBgmMute: () => void;
  onChangeBgmVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onOpenWhatsNew: () => void;
  onSwitchPlayer: () => void;
  onLockRoom: () => void;
  onClose: () => void;
}

/** Cozy Settings dialog with Music & SFX volume bars, Player/Sync controls, and Version/Updates. */
export function SettingsModal({
  activePlayer, syncStatus, soundMuted, bgmMuted, bgmVolume, sfxVolume,
  onToggleMute, onToggleBgmMute, onChangeBgmVolume, onChangeSfxVolume,
  onOpenWhatsNew, onSwitchPlayer, onLockRoom, onClose
}: SettingsModalProps) {
  const hud = THEME_CONFIG.hud;
  const isLive = syncStatus === 'live';
  const lastBgmRef = useRef(bgmVolume > 0 ? bgmVolume : 0.75);
  const lastSfxRef = useRef(sfxVolume > 0 ? sfxVolume : 0.85);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => { if (!bgmMuted && bgmVolume > 0) lastBgmRef.current = bgmVolume; }, [bgmMuted, bgmVolume]);
  useEffect(() => { if (!soundMuted && sfxVolume > 0) lastSfxRef.current = sfxVolume; }, [soundMuted, sfxVolume]);
  useEffect(() => () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); }, []);

  const flashMsg = (msg: string) => {
    setUpdateMsg(msg);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setUpdateMsg(null), 3000);
  };

  const handleCheckUpdate = async () => {
    if (checking) return;
    playSound('tap', soundMuted);
    setChecking(true); setUpdateMsg('Checking...');
    const res = await checkForAppUpdate();
    setChecking(false);
    if (res === 'updating') setUpdateMsg('Updating...');
    else if (res === 'offline') flashMsg('Offline \u2014 try again later');
    else flashMsg('You\u2019re up to date!');
  };

  const handleToggleBgmIcon = () => {
    if (bgmMuted || bgmVolume <= 0) onChangeBgmVolume(lastBgmRef.current > 0 ? lastBgmRef.current : 0.75);
    else { lastBgmRef.current = bgmVolume; onToggleBgmMute(); }
  };

  const handleToggleSfxIcon = () => {
    if (soundMuted || sfxVolume <= 0) {
      onChangeSfxVolume(lastSfxRef.current > 0 ? lastSfxRef.current : 0.85);
      playSound('tap', false);
    } else { lastSfxRef.current = sfxVolume; onToggleMute(); }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Settings"
        className="w-full max-w-[336px] rounded-[28px] border p-4 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="text-base font-bold">Settings</h2>
          <button type="button" onClick={onClose} aria-label="Close settings" className="flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90" style={{ backgroundColor: hud.xpTrack }}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <VolumeSliderRow
            icon={<Music className={`h-4 w-4 ${bgmMuted || bgmVolume <= 0 ? 'opacity-45' : ''}`} />}
            iconBg="#EAE4FF" iconColor="#6D45CC" accentColor="#8B79D9" title="Music"
            muted={bgmMuted || bgmVolume <= 0} volume={bgmVolume}
            onIconToggle={handleToggleBgmIcon} onChangeVolume={onChangeBgmVolume}
          />
          <VolumeSliderRow
            icon={soundMuted || sfxVolume <= 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            iconBg="#FFE8D4" iconColor="#C9672A" accentColor="#F09A56" title="Sound Effects"
            muted={soundMuted || sfxVolume <= 0} volume={sfxVolume}
            onIconToggle={handleToggleSfxIcon} onChangeVolume={onChangeSfxVolume}
            onCommitVolume={(v) => { if (v > 0) playSound('tap', false); }}
          />

          <div className="rounded-2xl border p-3" style={{ backgroundColor: '#FFF6EE', borderColor: hud.border }}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <GameIcon src={activePlayer?.iconPath ?? GAME_ICONS.player1} size={18} />
              <span>{activePlayer?.name ?? 'Guest'}</span>
              <span className="opacity-40">&bull;</span>
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: isLive ? '#DCFCE7' : '#EFECE8', color: isLive ? '#15803D' : '#6B7280' }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: isLive ? '#22C55E' : '#9CA3AF' }} />
                {isLive ? 'Live' : 'Local'}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button type="button" onClick={onSwitchPlayer} className="flex items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-xs font-semibold transition active:scale-95" style={{ borderColor: hud.border, color: hud.textPrimary }}>
                <Users className="h-3.5 w-3.5" /> Switch Player
              </button>
              <button type="button" onClick={onLockRoom} className="flex items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-xs font-semibold transition active:scale-95" style={{ borderColor: hud.border, color: hud.textSecondary }}>
                <Lock className="h-3.5 w-3.5" /> Lock Room
              </button>
            </div>
          </div>

          <div className="rounded-2xl border p-3" style={{ backgroundColor: '#FFF6EE', borderColor: hud.border }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">Version {APP_VERSION}</span>
              {updateMsg && <span className="text-[11px] font-semibold" style={{ color: '#6D45CC' }}>{updateMsg}</span>}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={onOpenWhatsNew} className="flex items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-xs font-semibold transition active:scale-95" style={{ borderColor: hud.border, color: hud.textPrimary }}>
                <Sparkles className="h-3.5 w-3.5 text-[#E88C30]" /> What&rsquo;s New
              </button>
              <button type="button" onClick={handleCheckUpdate} disabled={checking} className="flex items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-xs font-semibold transition active:scale-95 disabled:opacity-65" style={{ borderColor: hud.border, color: hud.textPrimary }}>
                <RefreshCw className={`h-3.5 w-3.5 text-[#6D45CC] ${checking ? 'animate-spin' : ''}`} /> Check for Updates
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
