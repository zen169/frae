import { registerSW } from 'virtual:pwa-register';
import { APP_VERSION, compareVersions } from '../config/changelogConfig';

export type UpdateCheckResult = 'updating' | 'up-to-date' | 'offline';
type ToastListener = (message: string | null) => void;

const RELOAD_VERSION_KEY = 'frae_pwa_reload_version';
const RELOAD_AT_KEY = 'frae_pwa_reload_at';
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const RELOAD_COOLDOWN_MS = 15_000;
const STARTUP_CHECK_DELAY_MS = 1500;
const TOAST_BEFORE_RELOAD_MS = 950;
const SW_WAIT_TIMEOUT_MS = 4500;

let initialized = false;
let reloading = false;
let swReg: ServiceWorkerRegistration | null = null;
let detectedVersion: string | null = null;
let controllerChangeSeen = false;
let hadController = false;
let toastMessage: string | null = null;
const toastListeners = new Set<ToastListener>();
let activeCheck: Promise<UpdateCheckResult> | null = null;

function setToast(message: string | null): void {
  toastMessage = message;
  for (const listener of toastListeners) listener(message);
}

/** Subscribe to sleek update toast text (`"Updating Frae to v..."`). */
export function subscribeUpdateToast(listener: ToastListener): () => void {
  toastListeners.add(listener);
  listener(toastMessage);
  return () => {
    toastListeners.delete(listener);
  };
}

function getSession(key: string): string | null {
  try { return window.sessionStorage.getItem(key); } catch { return null; }
}

function setSession(key: string, value: string): void {
  try { window.sessionStorage.setItem(key, value); } catch { /* ignore */ }
}

function clearSession(key: string): void {
  try { window.sessionStorage.removeItem(key); } catch { /* ignore */ }
}

function canReloadFor(targetVersion: string): boolean {
  if (reloading) return false;
  if (getSession(RELOAD_VERSION_KEY) === targetVersion) return false;
  const lastAt = Number(getSession(RELOAD_AT_KEY) ?? '0') || 0;
  return Date.now() - lastAt > RELOAD_COOLDOWN_MS;
}

function performUpdateReload(versionLabel?: string): void {
  const targetKey = versionLabel || 'sw-update';
  if (!canReloadFor(targetKey)) return;
  reloading = true;
  setSession(RELOAD_VERSION_KEY, targetKey);
  setSession(RELOAD_AT_KEY, String(Date.now()));
  setToast(versionLabel ? `Updating Frae to v${versionLabel}...` : 'Updating Frae...');
  window.setTimeout(() => { window.location.reload(); }, TOAST_BEFORE_RELOAD_MS);
}

async function fetchServerVersion(): Promise<{ version: string | null; offline: boolean }> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!res.ok) return { version: null, offline: false };
    if ((res.headers.get('content-type') ?? '').includes('text/html')) return { version: null, offline: false };
    const data = (await res.json()) as { version?: unknown };
    return { version: typeof data?.version === 'string' ? data.version.trim() : null, offline: false };
  } catch {
    return { version: null, offline: true };
  }
}

function waitForControllerChange(timeoutMs: number): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    const done = (changed: boolean) => {
      if (settled) return;
      settled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      window.clearTimeout(timer);
      resolve(changed);
    };
    const onChange = () => done(true);
    const timer = window.setTimeout(() => done(false), timeoutMs);
    navigator.serviceWorker.addEventListener('controllerchange', onChange, { once: true });
  });
}

/** Check `reg.update()` and live `/version.json` with zero caching. Safe for manual Settings button too. */
export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  if (typeof window === 'undefined') return 'up-to-date';
  if (reloading) return 'updating';
  if (activeCheck) return activeCheck;

  activeCheck = (async (): Promise<UpdateCheckResult> => {
    const swPromise = swReg ? swReg.update().catch(() => {}) : Promise.resolve();
    const { version, offline } = await fetchServerVersion();
    await swPromise;

    if (offline) return 'offline';
    if (version && compareVersions(version, APP_VERSION) > 0) {
      detectedVersion = version;
      if (!canReloadFor(version)) return 'up-to-date';
      setToast(`Updating Frae to v${version}...`);
      if (swReg && (swReg.installing || swReg.waiting)) {
        const changed = await waitForControllerChange(SW_WAIT_TIMEOUT_MS);
        if (changed || reloading) return 'updating';
      }
      performUpdateReload(version);
      return 'updating';
    }
    if (swReg && (swReg.installing || swReg.waiting)) {
      const changed = await waitForControllerChange(SW_WAIT_TIMEOUT_MS);
      if (changed || reloading) return 'updating';
    }
    return 'up-to-date';
  })().finally(() => { activeCheck = null; });

  return activeCheck;
}

/** Register PWA Service Worker + foreground/periodic update checks once on app startup. */
export function initPwaUpdater(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // Clear reload guard once the newly loaded bundle matches the target version.
  const prevTarget = getSession(RELOAD_VERSION_KEY);
  if (prevTarget && (prevTarget === APP_VERSION || prevTarget === 'sw-update')) {
    clearSession(RELOAD_VERSION_KEY);
  }

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    hadController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Skip initial install claim on first-ever visit so new users don't get an extra reload.
      if (!hadController) { hadController = true; return; }
      if (controllerChangeSeen || reloading) return;
      controllerChangeSeen = true;
      void fetchServerVersion().then(({ version }) => {
        const label = detectedVersion ?? (version && compareVersions(version, APP_VERSION) > 0 ? version : undefined);
        performUpdateReload(label);
      });
    });

    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        swReg = registration ?? null;
      },
      onNeedRefresh() {
        performUpdateReload(detectedVersion ?? undefined);
      }
    });
  }

  window.setTimeout(() => { void checkForAppUpdate(); }, STARTUP_CHECK_DELAY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForAppUpdate();
  });
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void checkForAppUpdate();
  }, CHECK_INTERVAL_MS);
}
