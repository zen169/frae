import { COUPLE_CONFIG } from '../config/coupleConfig';
import type { StreakState } from '../types/game';

/** Format a timestamp into `YYYY-MM-DD` strictly within the configured couple timezone. */
export function getDateKey(
  dateOrMs: number | Date = Date.now(),
  timeZone: string = COUPLE_CONFIG.timezone
): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(dateOrMs);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

/** Shift a `YYYY-MM-DD` calendar key by `deltaDays` using pure UTC date math (DST-safe). */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getYesterdayKey(todayKey: string): string {
  return shiftDateKey(todayKey, -1);
}

export function createInitialStreak(now: number = Date.now()): StreakState {
  const todayDate = getDateKey(now);
  return {
    count: 0,
    lastCompletedDate: null,
    todayDate,
    fedToday: false,
    pettedToday: false,
    revivesLeft: COUPLE_CONFIG.revivesPerMonth,
    reviveMonth: getMonthKey(todayDate),
    pendingBrokenCount: null
  };
}

/** Normalize day/month rollovers and detect missed days without writing to storage. */
export function normalizeStreak(
  raw: Partial<StreakState> | null | undefined,
  now: number = Date.now()
): StreakState {
  const todayDate = getDateKey(now);
  const month = getMonthKey(todayDate);
  const yesterday = getYesterdayKey(todayDate);

  const rawCount = typeof raw?.count === 'number' && Number.isFinite(raw.count)
    ? Math.max(0, Math.floor(raw.count))
    : 0;
  const lastCompletedDate =
    typeof raw?.lastCompletedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastCompletedDate)
      ? raw.lastCompletedDate
      : null;

  const isNewMonth = raw?.reviveMonth !== month;
  const rawRevives = typeof raw?.revivesLeft === 'number' && Number.isFinite(raw.revivesLeft)
    ? Math.max(0, Math.min(COUPLE_CONFIG.revivesPerMonth, Math.floor(raw.revivesLeft)))
    : COUPLE_CONFIG.revivesPerMonth;
  const revivesLeft = isNewMonth ? COUPLE_CONFIG.revivesPerMonth : rawRevives;

  const isSameDay = raw?.todayDate === todayDate;
  const fedToday = isSameDay ? Boolean(raw?.fedToday) : false;
  const pettedToday = isSameDay ? Boolean(raw?.pettedToday) : false;

  let count = rawCount;
  let pendingBrokenCount =
    typeof raw?.pendingBrokenCount === 'number' && raw.pendingBrokenCount > 0
      ? Math.floor(raw.pendingBrokenCount)
      : null;

  if (lastCompletedDate && lastCompletedDate < yesterday && count > 0) {
    pendingBrokenCount = count;
    count = 0;
  }

  return {
    count,
    lastCompletedDate,
    todayDate,
    fedToday,
    pettedToday,
    revivesLeft,
    reviveMonth: month,
    pendingBrokenCount
  };
}

/** Record today's Feed or Pet action; increments streak once BOTH are complete for today. */
export function recordStreakAction(
  raw: StreakState,
  kind: 'feed' | 'pet',
  now: number = Date.now()
): { streak: StreakState; completedToday: boolean } {
  const s = normalizeStreak(raw, now);
  const fedToday = kind === 'feed' ? true : s.fedToday;
  const pettedToday = kind === 'pet' ? true : s.pettedToday;
  const alreadyCompleted = s.lastCompletedDate === s.todayDate;

  if (!alreadyCompleted && fedToday && pettedToday) {
    return {
      streak: {
        ...s,
        fedToday,
        pettedToday,
        count: s.count + 1,
        lastCompletedDate: s.todayDate,
        pendingBrokenCount: s.revivesLeft === 0 ? null : s.pendingBrokenCount
      },
      completedToday: true
    };
  }

  return { streak: { ...s, fedToday, pettedToday }, completedToday: false };
}

/** Restore a broken streak using 1 monthly revive (sets `lastCompletedDate` to yesterday). */
export function reviveBrokenStreak(
  raw: StreakState,
  now: number = Date.now()
): { streak: StreakState; restoredCount: number } | null {
  const s = normalizeStreak(raw, now);
  if (!s.pendingBrokenCount || s.pendingBrokenCount <= 0 || s.revivesLeft <= 0) return null;
  const restoredCount = s.pendingBrokenCount;
  return {
    restoredCount,
    streak: {
      ...s,
      count: restoredCount,
      lastCompletedDate: getYesterdayKey(s.todayDate),
      revivesLeft: s.revivesLeft - 1,
      pendingBrokenCount: null
    }
  };
}

export function dismissBrokenStreak(raw: StreakState, now: number = Date.now()): StreakState {
  const s = normalizeStreak(raw, now);
  return { ...s, pendingBrokenCount: null };
}

