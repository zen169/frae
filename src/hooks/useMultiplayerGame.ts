import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CONNECT_4_CONFIG, getArcadeGame, MULTIPLAYER_CONFIG, VANISHING_TTT_CONFIG
} from '../config/arcadeConfig';
import { COUPLE_CONFIG } from '../config/coupleConfig';
import { GAME_CONFIG } from '../config/gameConfig';
import type { CouplePlayer, MultiplayerGameId, MultiplayerSession } from '../types/game';
import { applyConnect4Move, createEmptyConnect4Board, pickConnect4BotMove } from '../utils/connect4Logic';
import type { ArcadeRewardInput } from '../utils/gameActions';
import { playSound } from '../utils/sound';
import { applyVanishingTttMove, createEmptyVanishingTttBoard, pickVanishingTttBotMove } from '../utils/vanishingTttLogic';

interface UseMultiplayerGameParams {
  activePlayer: CouplePlayer | null;
  syncedSession: MultiplayerSession | null;
  soundMuted: boolean;
  onPatchMultiplayer: (session: MultiplayerSession | null, pushRemote?: boolean) => void;
  onFinishArcadeReward: (input: ArcadeRewardInput) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onShowToast: (text: string) => void;
}

function makeMatchId(): string {
  return `mp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createFreshSession(
  gameId: MultiplayerGameId, host: string, guest: string, status: MultiplayerSession['status'], firstTurn: string, now: number
): MultiplayerSession {
  return {
    matchId: makeMatchId(), gameId, host, guest, status, turn: firstTurn,
    board: gameId === 'vanishing_ttt' ? createEmptyVanishingTttBoard() : createEmptyConnect4Board(),
    extra: gameId === 'vanishing_ttt' ? { hostQueue: [], guestQueue: [] } : { dropSeq: 0 },
    winner: null, rewardClaimed: false, updatedAt: now
  };
}

function applyMove(session: MultiplayerSession, move: number, now: number): MultiplayerSession | null {
  return session.gameId === 'vanishing_ttt'
    ? applyVanishingTttMove(session, move, now)
    : applyConnect4Move(session, move, now);
}

/** Coordinates live Firestore multiplayer invites, notifications, bot practice, turns, and host-only reward claiming. */
export function useMultiplayerGame({
  activePlayer, syncedSession, soundMuted, onPatchMultiplayer, onFinishArcadeReward, onShowToast
}: UseMultiplayerGameParams) {
  const [botSession, setBotSession] = useState<MultiplayerSession | null>(null);
  const notifiedInviteRef = useRef<string | null>(null);
  const claimedMatchIdsRef = useRef<Set<string>>(new Set());
  const myName = activePlayer?.name ?? '';

  const partnerName = useMemo(() => {
    const other = COUPLE_CONFIG.players.find((p) => p.name !== myName);
    return other?.name ?? GAME_CONFIG.couple.partnerFallbackName;
  }, [myName]);

  const activeSession = botSession ?? syncedSession;
  const isBotMode = botSession !== null;

  const incomingInvite = useMemo(() => {
    if (!activePlayer || botSession || !syncedSession) return null;
    if (syncedSession.status !== 'pending' || syncedSession.guest !== myName) return null;
    if (Date.now() - syncedSession.updatedAt > MULTIPLAYER_CONFIG.inviteTimeoutMs) return null;
    return syncedSession;
  }, [activePlayer, botSession, myName, syncedSession]);

  const waitingSession = useMemo(() => {
    if (!activePlayer || botSession || !syncedSession) return null;
    if (syncedSession.host !== myName) return null;
    if (syncedSession.status !== 'pending' && syncedSession.status !== 'declined') return null;
    return syncedSession;
  }, [activePlayer, botSession, myName, syncedSession]);

  const liveGameSession = useMemo(() => {
    if (!activePlayer || !activeSession) return null;
    if (activeSession.status !== 'active' && activeSession.status !== 'finished') return null;
    if (activeSession.host !== myName && activeSession.guest !== myName) return null;
    return activeSession;
  }, [activePlayer, activeSession, myName]);

  // Chime + optional Web Notification when partner sends a fresh invite.
  useEffect(() => {
    if (!incomingInvite || notifiedInviteRef.current === incomingInvite.matchId) return;
    notifiedInviteRef.current = incomingInvite.matchId;
    playSound('affection', soundMuted);
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const def = getArcadeGame(incomingInvite.gameId);
      try {
        new Notification(`${incomingInvite.host} invited you!`, {
          body: `Play ${def.title} together with Freya!`,
          icon: MULTIPLAYER_CONFIG.notificationIcon,
          tag: incomingInvite.matchId
        });
      } catch { /* ignore unsupported environments */ }
    }
  }, [incomingInvite, soundMuted]);

  // Freya Bot delayed turn responder.
  useEffect(() => {
    if (!botSession || botSession.status !== 'active' || botSession.turn !== MULTIPLAYER_CONFIG.botName) return;
    const delay = botSession.gameId === 'vanishing_ttt' ? VANISHING_TTT_CONFIG.botThinkMs : CONNECT_4_CONFIG.botThinkMs;
    const tid = window.setTimeout(() => {
      setBotSession((cur) => {
        if (!cur || cur.status !== 'active' || cur.turn !== MULTIPLAYER_CONFIG.botName) return cur;
        const move = cur.gameId === 'vanishing_ttt' ? pickVanishingTttBotMove(cur) : pickConnect4BotMove(cur);
        return applyMove(cur, move, Date.now()) ?? cur;
      });
    }, Math.max(MULTIPLAYER_CONFIG.botMinThinkMs, delay));
    return () => window.clearTimeout(tid);
  }, [botSession]);

  // Anti-double-reward guard: ONLY host claims the 0-coin Happiness (+ proportional XP) boost once per matchId.
  useEffect(() => {
    const s = liveGameSession;
    if (!s || s.status !== 'finished' || s.rewardClaimed || s.host !== myName) return;
    if (claimedMatchIdsRef.current.has(s.matchId)) return;
    claimedMatchIdsRef.current.add(s.matchId);

    const def = getArcadeGame(s.gameId);
    const botMult = isBotMode ? (def.rewards.botHappinessRatio ?? 1) : 1;
    const outcomeMult = s.winner === 'draw' ? (def.rewards.nonWinHappinessRatio ?? 1) : 1;
    const happinessGain = Math.max(1, Math.round(def.rewards.happiness * botMult * outcomeMult));
    const humanWon = Boolean(s.winner && s.winner !== 'draw' && s.winner !== MULTIPLAYER_CONFIG.botName);
    const outcomeMsg = s.winner === 'draw'
      ? `drew ${def.title} vs ${s.guest}`
      : isBotMode
        ? (s.winner === myName ? `beat ${MULTIPLAYER_CONFIG.botName} in ${def.title}!` : `practiced ${def.title} vs ${MULTIPLAYER_CONFIG.botName}`)
        : `played ${def.title} w/ ${s.guest} (${s.winner} won!)`;

    const res = onFinishArcadeReward({
      gameId: s.gameId,
      scoreOrWins: humanWon ? 1 : 0,
      coinsEarned: 0, // Strictly zero coins for 2-player & bot practice.
      happinessGain,
      activityMessage: outcomeMsg,
      multiplayerSession: s,
      isBot: isBotMode
    });
    if (isBotMode) {
      setBotSession((cur) => cur && cur.matchId === s.matchId
        ? { ...cur, rewardClaimed: true, extra: { ...cur.extra, xpEarned: res.xpEarned, happinessGained: res.happinessGained } }
        : cur);
    }
    playSound('gameOver', soundMuted);
  }, [isBotMode, liveGameSession, myName, onFinishArcadeReward, soundMuted]);

  const invitePartner = useCallback((gameId: MultiplayerGameId) => {
    if (!activePlayer) return;
    setBotSession(null);
    const s = createFreshSession(gameId, myName, partnerName, 'pending', myName, Date.now());
    onPatchMultiplayer(s, true);
    playSound('tap', soundMuted);
  }, [activePlayer, myName, onPatchMultiplayer, partnerName, soundMuted]);

  const playVsBot = useCallback((gameId: MultiplayerGameId) => {
    if (!activePlayer) return;
    if (syncedSession?.status === 'pending' && syncedSession.host === myName) onPatchMultiplayer(null, true);
    setBotSession(createFreshSession(gameId, myName, MULTIPLAYER_CONFIG.botName, 'active', myName, Date.now()));
    playSound('tap', soundMuted);
  }, [activePlayer, myName, onPatchMultiplayer, soundMuted, syncedSession]);

  const acceptInvite = useCallback(() => {
    if (!incomingInvite) return;
    onPatchMultiplayer({ ...incomingInvite, status: 'active', updatedAt: Date.now() }, true);
    playSound('catch', soundMuted);
  }, [incomingInvite, onPatchMultiplayer, soundMuted]);

  const declineInvite = useCallback(() => {
    if (!incomingInvite) return;
    onPatchMultiplayer({ ...incomingInvite, status: 'declined', updatedAt: Date.now() }, true);
    playSound('tap', soundMuted);
  }, [incomingInvite, onPatchMultiplayer, soundMuted]);

  const cancelWaiting = useCallback(() => {
    if (!waitingSession) return;
    onPatchMultiplayer(null, true);
    playSound('tap', soundMuted);
  }, [onPatchMultiplayer, soundMuted, waitingSession]);

  const makeMove = useCallback((move: number) => {
    const s = liveGameSession;
    if (!s || s.status !== 'active' || s.turn !== myName) return;
    const next = applyMove(s, move, Date.now());
    if (!next) return;
    playSound(s.gameId === 'connect_4' ? 'hop' : 'tap', soundMuted);
    if (isBotMode) setBotSession(next);
    else onPatchMultiplayer(next, true);
  }, [isBotMode, liveGameSession, myName, onPatchMultiplayer, soundMuted]);

  const rematch = useCallback(() => {
    const s = liveGameSession;
    if (!s) return;
    const firstTurn = s.winner && s.winner !== 'draw'
      ? (s.winner === s.host ? s.guest : s.host)
      : (s.turn === s.host ? s.guest : s.host);
    const fresh = createFreshSession(s.gameId, s.host, s.guest, 'active', firstTurn, Date.now());
    playSound('tap', soundMuted);
    if (isBotMode) setBotSession(fresh);
    else onPatchMultiplayer(fresh, true);
  }, [isBotMode, liveGameSession, onPatchMultiplayer, soundMuted]);

  const exitMatch = useCallback(() => {
    playSound('tap', soundMuted);
    if (isBotMode) { setBotSession(null); return; }
    if (syncedSession && (syncedSession.host === myName || syncedSession.guest === myName)) {
      onPatchMultiplayer(null, true);
      onShowToast('Returned to Freya\u2019s room');
    }
  }, [isBotMode, myName, onPatchMultiplayer, onShowToast, soundMuted, syncedSession]);

  return {
    partnerName, isBotMode, incomingInvite, waitingSession, liveGameSession,
    invitePartner, playVsBot, acceptInvite, declineInvite, cancelWaiting, makeMove, rematch, exitMatch
  };
}

