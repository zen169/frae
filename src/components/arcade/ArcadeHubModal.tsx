import { useState } from 'react';
import { Bell, Bot, Clock, Gamepad2, Heart, Play, Send, Sparkles, Star, Users, X } from 'lucide-react';
import {
  formatArcadeBest, getArcadeGamesByCategory, isPlayableSoloGameId, isStarScoredGame, MULTIPLAYER_CONFIG, type ArcadeGameDef
} from '../../config/arcadeConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ArcadeCategory, MultiplayerGameId } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';
import type { PlayableSoloGameId } from './SoloGameModal';

interface ArcadeHubModalProps {
  partnerName: string;
  arcadeHighScores: Record<string, number>;
  onInvitePartner: (gameId: MultiplayerGameId) => void;
  onPlayVsBot: (gameId: MultiplayerGameId) => void;
  onPlaySolo: (gameId: PlayableSoloGameId) => void;
  onClose: () => void;
}

function getNotifPermission(): NotificationPermission | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

/** Cozy 2-tab Arcade Hub (2-Player Live w/ 0 ₱ + Solo Games w/ balanced ₱). */
export function ArcadeHubModal({
  partnerName, arcadeHighScores, onInvitePartner, onPlayVsBot, onPlaySolo, onClose
}: ArcadeHubModalProps) {
  const [tab, setTab] = useState<ArcadeCategory>('multiplayer');
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(getNotifPermission);
  const hud = THEME_CONFIG.hud;
  const games = getArcadeGamesByCategory(tab);

  const handleEnableNotifications = () => {
    if (typeof Notification === 'undefined' || typeof Notification.requestPermission !== 'function') return;
    void Notification.requestPermission().then((perm) => setNotifPerm(perm)).catch(() => {});
  };

  const renderRewardPill = (game: ArcadeGameDef) => {
    if (game.category === 'multiplayer') {
      return (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE3EC] px-2 py-0.5 text-[#A43C5D]">
            <Heart className="h-2.5 w-2.5 fill-current" /> +{game.rewards.happiness} Happy
          </span>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EFE4D6] px-2 py-0.5 text-[#7A5B43]">
            0 {'\u20B1'} (For Fun!)
          </span>
        </div>
      );
    }
    return (
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF0C2] px-2 py-0.5 text-[#8D5D12]">
          {'\u20B1'}{game.rewards.coinsMin}&ndash;{'\u20B1'}{game.rewards.coinsMax}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE3EC] px-2 py-0.5 text-[#A43C5D]">
          <Heart className="h-2.5 w-2.5 fill-current" /> +{game.rewards.happiness}
        </span>
      </div>
    );
  };

  return (
    <div className="absolute inset-0 z-[55] flex items-center justify-center bg-black/45 p-3.5 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Frae Arcade Hub"
        className="flex max-h-[88%] w-full max-w-[372px] flex-col overflow-hidden rounded-[28px] border-2 shadow-2xl"
        style={{ backgroundColor: '#FFFBF4', borderColor: '#E8C596', color: hud.textPrimary }}
      >
        {/* Header */}
        <div
          className="border-b px-4 pb-3 pt-3.5"
          style={{ borderColor: '#E7C89E', background: 'linear-gradient(180deg, #FFE8EC 0%, #FFF3DA 100%)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className="glossy-circle flex h-11 w-11 shrink-0 items-center justify-center"
                style={{ background: THEME_CONFIG.gameHud.miniGameBg }}
              >
                <span className="glossy-sheen" />
                <Gamepad2 className="game-icon-shadow relative z-10 h-5 w-5 text-[#FFF6E5]" strokeWidth={2.4} />
              </div>
              <div className="leading-tight">
                <h2 className="text-[18px] font-extrabold text-[#4A3428]">Frae Arcade</h2>
                <p className="text-[11px] font-bold text-[#86624B]">
                  {tab === 'multiplayer' ? `Play live w/ ${partnerName} (0 \u20B1)` : 'Solo games earn \u20B1 coins & happiness'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {notifPerm === 'default' && (
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  aria-label="Enable invite notifications"
                  title="Enable invite pings"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF0CF] text-[#9E611E] shadow-sm transition active:scale-90"
                >
                  <Bell className="h-4 w-4" strokeWidth={2.4} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Arcade Hub"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#4A3428] shadow-sm transition active:scale-90"
              >
                <X className="h-4 w-4" strokeWidth={2.6} />
              </button>
            </div>
          </div>

          {/* 2-Tab Switcher */}
          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#EEDCC5]/75 p-1">
            {([
              { id: 'multiplayer' as const, label: '2-Player', icon: Users },
              { id: 'solo' as const, label: 'Solo', icon: Sparkles }
            ]).map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-extrabold transition ${
                    active ? 'bg-white text-[#4A3428] shadow-sm' : 'text-[#86624B]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Game Cards */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
          {games.map((game) => {
            const best = arcadeHighScores[game.id] ?? 0;
            const isSoon = game.status === 'soon';
            return (
              <div
                key={game.id}
                className={`rounded-2xl border-2 p-3 transition ${isSoon ? 'opacity-85' : 'shadow-sm'}`}
                style={{ backgroundColor: '#FFFDF9', borderColor: isSoon ? '#E7D5C1' : game.accentBorder }}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border p-1 shadow-sm"
                    style={{ background: game.accentBg, borderColor: game.accentBorder }}
                    aria-hidden="true"
                  >
                    <GameIcon src={game.iconPath} size={38} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h3 className="truncate text-[14px] font-extrabold text-[#4A3428]">{game.title}</h3>
                      {isSoon ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFE2D2] px-2 py-0.5 text-[10px] font-extrabold text-[#7B5F47]">
                          <Clock className="h-2.5 w-2.5" /> Soon
                        </span>
                      ) : best > 0 ? (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FFF0CF] px-2 py-0.5 text-[10px] font-extrabold text-[#9A621B] tabular-nums">
                          <span>{game.category === 'multiplayer' ? formatArcadeBest(game, best) : `Best ${formatArcadeBest(game, best)}`}</span>
                          {isStarScoredGame(game) && <Star className="h-2.5 w-2.5 fill-[#E5A93A] text-[#B87A14]" />}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#86624B]">{game.tagline}</p>
                    {renderRewardPill(game)}
                  </div>
                </div>

                {!isSoon && game.category === 'multiplayer' && (
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onInvitePartner(game.id as MultiplayerGameId)}
                      className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-extrabold text-white shadow-sm transition active:scale-[0.97]"
                      style={{ background: 'linear-gradient(180deg, #F09887 0%, #DF7A68 100%)' }}
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={2.5} />
                      Invite {partnerName}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayVsBot(game.id as MultiplayerGameId)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFC4A6] bg-[#FFF4E3] py-2 text-[12px] font-extrabold text-[#734F32] transition active:scale-[0.97]"
                    >
                      <Bot className="h-3.5 w-3.5" strokeWidth={2.5} />
                      vs {MULTIPLAYER_CONFIG.botName}
                    </button>
                  </div>
                )}

                {!isSoon && isPlayableSoloGameId(game.id) && (
                  <button
                    type="button"
                    onClick={() => onPlaySolo(game.id as PlayableSoloGameId)}
                    className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-extrabold text-white shadow-sm transition active:scale-[0.97]"
                    style={{ background: 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' }}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" strokeWidth={2.5} />
                    Play
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
