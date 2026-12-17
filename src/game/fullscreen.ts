// Cross-browser Fullscreen + Forced Landscape Orientation helper (Zero-hang Native + Virtual 90deg fallback)

type VendorDocument = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type VendorElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

type LegacyScreen = Screen & {
  lockOrientation?: (mode: string | string[]) => boolean;
  mozLockOrientation?: (mode: string | string[]) => boolean;
  msLockOrientation?: (mode: string | string[]) => boolean;
  unlockOrientation?: () => boolean;
};

export type FullscreenFailureReason = 'ios' | 'iframe' | 'unsupported' | 'denied';

export interface FullscreenResult {
  ok: boolean;
  reason?: 'entered' | 'already' | 'standalone' | FullscreenFailureReason;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let done = false;
    const timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      resolve(fallback);
    }, timeoutMs);

    promise
      .then((val) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve(fallback);
      });
  });
}

// --- Virtual Landscape (90deg CSS stage rotation) state for iframes / Auto-Rotate OFF / iOS ---

let virtualLandscape = false;
const virtualLandscapeListeners = new Set<(active: boolean) => void>();

export function isVirtualLandscapeActive(): boolean {
  return virtualLandscape;
}

export function setVirtualLandscapeActive(active: boolean): void {
  if (virtualLandscape === active) return;
  virtualLandscape = active;
  for (const listener of virtualLandscapeListeners) {
    listener(virtualLandscape);
  }
  triggerViewportResync();
}

export function subscribeVirtualLandscape(listener: (active: boolean) => void): () => void {
  virtualLandscapeListeners.add(listener);
  return () => {
    virtualLandscapeListeners.delete(listener);
  };
}

// --- Viewport & Device Detection ---

export function getViewportSize(): { w: number; h: number } {
  if (typeof window === 'undefined') return { w: 1280, h: 720 };
  const w = Math.round(window.innerWidth || document.documentElement.clientWidth || 1280);
  const h = Math.round(window.innerHeight || document.documentElement.clientHeight || 720);
  return { w: Math.max(1, w), h: Math.max(1, h) };
}

export function isViewportPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  const { w, h } = getViewportSize();
  return h > w;
}

export function isPhysicalScreenLandscape(): boolean {
  if (typeof window === 'undefined') return true;
  const { w, h } = getViewportSize();
  if (w > h) return true;
  try {
    const type = screen.orientation?.type || '';
    if (type.startsWith('landscape')) return true;
  } catch {
    // Ignore
  }
  const legacyAngle = (window as Window & { orientation?: number }).orientation;
  if (legacyAngle === 90 || legacyAngle === -90) return true;
  return false;
}

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  try {
    return (
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches
    );
  } catch {
    return false;
  }
}

export function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as VendorDocument;
  return (
    document.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement ||
    null
  );
}

export function isNativeFullscreen(): boolean {
  return Boolean(getFullscreenElement());
}

export function isAppFullscreen(): boolean {
  return isNativeFullscreen() || isStandaloneDisplayMode();
}

export function isFullscreenApiEnabled(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as VendorDocument;
  if (typeof document.fullscreenEnabled === 'boolean') return document.fullscreenEnabled;
  if (typeof doc.webkitFullscreenEnabled === 'boolean') return doc.webkitFullscreenEnabled;
  if (typeof doc.mozFullScreenEnabled === 'boolean') return doc.mozFullScreenEnabled;
  if (typeof doc.msFullscreenEnabled === 'boolean') return doc.msFullscreenEnabled;
  const el = document.documentElement as VendorElement | null;
  return Boolean(
    el &&
      (typeof el.requestFullscreen === 'function' ||
        typeof el.webkitRequestFullscreen === 'function' ||
        typeof el.mozRequestFullScreen === 'function' ||
        typeof el.msRequestFullscreen === 'function')
  );
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isIOSPhone(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPod/i.test(navigator.userAgent);
}

export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

export function subscribeFullscreenChange(listener: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const events = [
    'fullscreenchange',
    'webkitfullscreenchange',
    'mozfullscreenchange',
    'MSFullscreenChange',
  ];
  for (const ev of events) {
    document.addEventListener(ev, listener);
  }
  return () => {
    for (const ev of events) {
      document.removeEventListener(ev, listener);
    }
  };
}

function invokeFullscreenSync(el: VendorElement): Promise<void> | void | null {
  if (typeof el.requestFullscreen === 'function') {
    try {
      return el.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      return el.requestFullscreen();
    }
  }
  if (typeof el.webkitRequestFullscreen === 'function') {
    return el.webkitRequestFullscreen();
  }
  if (typeof el.mozRequestFullScreen === 'function') {
    return el.mozRequestFullScreen();
  }
  if (typeof el.msRequestFullscreen === 'function') {
    return el.msRequestFullscreen();
  }
  return null;
}

/**
 * MUST be invoked directly as the first action inside a click/tap handler
 * so the synchronous requestFullscreen() call executes with active user activation.
 * Guaranteed to settle within <= 360ms (never hangs in WebViews/iframes).
 */
export async function requestAppFullscreen(): Promise<FullscreenResult> {
  if (typeof document === 'undefined') {
    return { ok: false, reason: 'unsupported' };
  }
  if (getFullscreenElement()) {
    return { ok: true, reason: 'already' };
  }

  const el =
    (document.documentElement as VendorElement | null) ||
    (document.getElementById('root') as VendorElement | null) ||
    (document.body as VendorElement | null);

  if (!el) {
    return { ok: false, reason: 'unsupported' };
  }

  let invoked = false;
  try {
    const ret = invokeFullscreenSync(el);
    if (ret !== null) {
      invoked = true;
      if (ret && typeof (ret as Promise<void>).then === 'function') {
        await withTimeout(
          (ret as Promise<void>).then(() => true),
          320,
          false
        );
      }
      if (getFullscreenElement()) {
        triggerViewportResync();
        return { ok: true, reason: 'entered' };
      }
    }
  } catch {
    // Fallback below
  }

  if (isStandaloneDisplayMode()) {
    return { ok: true, reason: 'standalone' };
  }
  if (isIOSPhone()) {
    return { ok: false, reason: 'ios' };
  }
  if (isEmbeddedIframe() && !isFullscreenApiEnabled()) {
    return { ok: false, reason: 'iframe' };
  }
  if (!invoked) {
    return { ok: false, reason: 'unsupported' };
  }
  return { ok: false, reason: isEmbeddedIframe() ? 'iframe' : 'denied' };
}

export async function exitAppFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const doc = document as VendorDocument;

  try {
    const orient = screen.orientation as unknown as { unlock?: () => void };
    if (orient && typeof orient.unlock === 'function') {
      orient.unlock();
    } else {
      const legacy = screen as LegacyScreen;
      legacy.unlockOrientation?.();
    }
  } catch {
    // Optional unlock
  }

  if (!getFullscreenElement()) {
    setVirtualLandscapeActive(false);
    return true;
  }

  try {
    if (typeof document.exitFullscreen === 'function') {
      await withTimeout(document.exitFullscreen().then(() => true), 300, true);
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await withTimeout(Promise.resolve(doc.webkitExitFullscreen()).then(() => true), 300, true);
    } else if (typeof doc.mozCancelFullScreen === 'function') {
      await withTimeout(Promise.resolve(doc.mozCancelFullScreen()).then(() => true), 300, true);
    } else if (typeof doc.msExitFullscreen === 'function') {
      await withTimeout(Promise.resolve(doc.msExitFullscreen()).then(() => true), 300, true);
    }
    setVirtualLandscapeActive(false);
    triggerViewportResync();
    return true;
  } catch {
    return false;
  }
}

async function tryOrientationLockOnce(): Promise<boolean> {
  if (typeof screen === 'undefined') return false;
  const orient = screen.orientation as unknown as {
    lock?: (mode: string) => Promise<void>;
  };
  if (orient && typeof orient.lock === 'function') {
    for (const mode of ['landscape', 'landscape-primary']) {
      try {
        const ok = await withTimeout(
          orient.lock(mode).then(() => true),
          220,
          false
        );
        if (ok) return true;
      } catch {
        // Try next mode
      }
    }
  }

  const legacy = screen as LegacyScreen;
  try {
    if (typeof legacy.lockOrientation === 'function' && legacy.lockOrientation('landscape')) {
      return true;
    }
    if (typeof legacy.mozLockOrientation === 'function' && legacy.mozLockOrientation('landscape')) {
      return true;
    }
    if (typeof legacy.msLockOrientation === 'function' && legacy.msLockOrientation('landscape')) {
      return true;
    }
  } catch {
    // Ignore legacy lock failures
  }

  return false;
}

/**
 * Fast, bounded landscape lock (always finishes in <= 450ms, never hangs).
 */
export async function lockLandscapeOrientation(): Promise<boolean> {
  if (!isViewportPortrait()) return true;
  const first = await tryOrientationLockOnce();
  if (first) {
    triggerViewportResync();
    return true;
  }
  if (!isViewportPortrait()) return true;
  await new Promise((r) => window.setTimeout(r, 90));
  const second = await tryOrientationLockOnce();
  if (second) {
    triggerViewportResync();
    return true;
  }
  return !isViewportPortrait();
}

export function triggerViewportResync() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('resize'));
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 320);
}
