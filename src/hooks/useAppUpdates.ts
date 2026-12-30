import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APP_VERSION,
  CHANGELOG_ENTRIES,
  getMissedChangelogEntries,
  loadLastSeenVersion,
  saveLastSeenVersion,
  type ChangelogEntry
} from '../config/changelogConfig';
import { subscribeUpdateToast } from '../utils/pwaUpdater';

interface WhatsNewState {
  mode: 'missed' | 'history';
  entries: readonly ChangelogEntry[];
}

/** Coordinates live PWA update toast notifications and stacked "What's New" modal visibility. */
export function useAppUpdates(isUnlocked: boolean) {
  const [updateToast, setUpdateToast] = useState<string | null>(null);
  const [whatsNew, setWhatsNew] = useState<WhatsNewState | null>(null);
  const checkedOnUnlockRef = useRef(false);

  useEffect(() => subscribeUpdateToast(setUpdateToast), []);

  useEffect(() => {
    if (!isUnlocked || checkedOnUnlockRef.current) return;
    checkedOnUnlockRef.current = true;
    const missed = getMissedChangelogEntries(loadLastSeenVersion());
    if (missed.length > 0) {
      setWhatsNew({ mode: 'missed', entries: missed });
    } else {
      saveLastSeenVersion(APP_VERSION);
    }
  }, [isUnlocked]);

  const openHistory = useCallback(() => {
    setWhatsNew({ mode: 'history', entries: CHANGELOG_ENTRIES });
  }, []);

  const dismissWhatsNew = useCallback(() => {
    saveLastSeenVersion(APP_VERSION);
    setWhatsNew(null);
  }, []);

  return { updateToast, whatsNew, openHistory, dismissWhatsNew };
}

