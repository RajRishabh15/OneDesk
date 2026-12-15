let deferredInstallPrompt =
  typeof window !== 'undefined' ? window.__onedeskInstallPrompt || null : null;
let initialized = false;
let isInstalledState = checkIsStandalone();
const listeners = new Set();

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.__onedeskAppInstalled === true ||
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

function syncFromGlobal() {
  if (typeof window === 'undefined') return;
  if (window.__onedeskInstallPrompt && !deferredInstallPrompt) {
    deferredInstallPrompt = window.__onedeskInstallPrompt;
  }
  if (window.__onedeskAppInstalled) {
    isInstalledState = true;
    deferredInstallPrompt = null;
  }
}

function notifyListeners() {
  syncFromGlobal();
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
  syncFromGlobal();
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

async function ensureServiceWorkerReady() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (!existing) {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    }
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((r) => setTimeout(r, 1200)),
    ]);
  } catch {
    // Ignore SW errors on restricted origins
  }
}

async function waitForInstallPrompt(timeoutMs = 2000) {
  syncFromGlobal();
  if (deferredInstallPrompt) return deferredInstallPrompt;
  if (typeof window === 'undefined') return null;

  await ensureServiceWorkerReady();
  syncFromGlobal();
  if (deferredInstallPrompt) return deferredInstallPrompt;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (promptObj) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('onedesk:install-ready', onReady);
      clearTimeout(timer);
      resolve(promptObj);
    };
    const onPrompt = (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      window.__onedeskInstallPrompt = e;
      finish(e);
    };
    const onReady = () => {
      syncFromGlobal();
      if (deferredInstallPrompt) finish(deferredInstallPrompt);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('onedesk:install-ready', onReady);
    const timer = setTimeout(() => finish(null), timeoutMs);
  });
}

export async function triggerAppInstall() {
  const promptEvent = await waitForInstallPrompt(2000);
  if (!promptEvent) {
    return 'unavailable';
  }
  try {
    await promptEvent.prompt();
    const result = await promptEvent.userChoice;
    deferredInstallPrompt = null;
    if (typeof window !== 'undefined') {
      window.__onedeskInstallPrompt = null;
    }
    if (result?.outcome === 'accepted') {
      isInstalledState = true;
      if (typeof window !== 'undefined') {
        window.__onedeskAppInstalled = true;
      }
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
  syncFromGlobal();

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    window.__onedeskInstallPrompt = e;
    notifyListeners();
  });

  window.addEventListener('onedesk:install-ready', notifyListeners);
  window.addEventListener('onedesk:app-installed', notifyListeners);

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    window.__onedeskInstallPrompt = null;
    window.__onedeskAppInstalled = true;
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
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  }
}
