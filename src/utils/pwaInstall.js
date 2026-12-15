let deferredInstallPrompt = null;
let initialized = false;
let isInstalledState = checkIsStandalone();
const listeners = new Set();

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.navigator?.standalone === true
  );
}

function getPlatformFlags() {
  if (typeof navigator === 'undefined') {
    return { isIos: false, isAndroid: false, isChrome: false, isMobile: false };
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isChrome = /Chrome|CriOS/i.test(ua) && !/Edg|OPR|SamsungBrowser/i.test(ua);
  const isMobile = isAndroid || isIos || /Mobi|Android/i.test(ua);
  return { isIos, isAndroid, isChrome, isMobile };
}

function notifyListeners() {
  const snapshot = getInstallSnapshot();
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function getInstallSnapshot() {
  const flags = getPlatformFlags();
  return {
    canPrompt: Boolean(deferredInstallPrompt),
    isInstalled: isInstalledState || checkIsStandalone(),
    ...flags,
  };
}

export function subscribeInstallState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function triggerAppInstall() {
  if (!deferredInstallPrompt) {
    return 'unavailable';
  }
  const promptEvent = deferredInstallPrompt;
  try {
    await promptEvent.prompt();
    const result = await promptEvent.userChoice;
    deferredInstallPrompt = null;
    if (result?.outcome === 'accepted') {
      isInstalledState = true;
    }
    notifyListeners();
    return result?.outcome || 'dismissed';
  } catch {
    notifyListeners();
    return 'unavailable';
  }
}

export function initPwaInstallListener() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    isInstalledState = true;
    notifyListeners();
  });

  const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
  if (mediaQuery?.addEventListener) {
    mediaQuery.addEventListener('change', (e) => {
      isInstalledState = e.matches;
      notifyListeners();
    });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    });
  }
}
