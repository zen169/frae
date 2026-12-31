import { doc, onSnapshot, setDoc, type DocumentReference } from 'firebase/firestore';
import { COUPLE_CONFIG, getRoomDocId } from '../config/coupleConfig';
import type { GameState, SyncStatus } from '../types/game';
import { db, isFirebaseConfigured } from './firebase';

function getRoomDocRef(): DocumentReference | null {
  if (!isFirebaseConfigured || !db) return null;
  return doc(db, COUPLE_CONFIG.firestoreCollection, getRoomDocId());
}

/**
 * Subscribe to real-time updates on the couple's shared Firestore room doc.
 * IMPORTANT: Never writes back to Firestore inside `onSnapshot`.
 */
export function subscribeToRoom(
  onRemoteState: (partial: Partial<GameState>) => void,
  onStatusChange: (status: SyncStatus) => void
): () => void {
  const ref = getRoomDocRef();
  if (!ref) {
    onStatusChange('local');
    return () => {};
  }

  return onSnapshot(
    ref,
    (snapshot) => {
      onStatusChange('live');
      if (snapshot.metadata.hasPendingWrites || !snapshot.exists()) return;
      onRemoteState(snapshot.data() as Partial<GameState>);
    },
    (err) => {
      console.warn('[Frae] Firestore sync listener fell back to local mode:', err);
      onStatusChange('local');
    }
  );
}

/** Push explicit user-action state changes to Firestore without syncing device-local mute. */
export async function pushRoomState(state: GameState): Promise<void> {
  const ref = getRoomDocRef();
  if (!ref) return;

  try {
    const clean = JSON.parse(JSON.stringify(state)) as Partial<GameState>;
    delete clean.soundMuted;
    delete clean.bgmMuted;
    delete clean.bgmVolume;
    delete clean.sfxVolume;
    await setDoc(ref, clean, { merge: true });
  } catch (err) {
    console.warn('[Frae] Failed to push room state to Firestore:', err);
  }
}

/** Push a targeted partial update (e.g. live multiplayer moves/invites) without stomping unrelated fields. */
export async function pushRoomPatch(patch: Partial<GameState>): Promise<void> {
  const ref = getRoomDocRef();
  if (!ref) return;

  try {
    const clean = JSON.parse(JSON.stringify(patch)) as Partial<GameState>;
    delete clean.soundMuted;
    delete clean.bgmMuted;
    delete clean.bgmVolume;
    delete clean.sfxVolume;
    await setDoc(ref, clean, { merge: true });
  } catch (err) {
    console.warn('[Frae] Failed to push room patch to Firestore:', err);
  }
}

