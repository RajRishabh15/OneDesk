import { useEffect, useRef, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import TopNavPill from './TopNavPill';
import GhostFibers from './GhostFibers';
import LoadingScreen from './LoadingScreen';
import StartupAnnouncements from './StartupAnnouncements';
import OdeeBuddy from './OdeeBuddy';
import ChristmasSnowfall from './ChristmasSnowfall';
import ChristmasLights from './ChristmasLights';
import { useTheme, isLightThemeMode } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { useData } from '../context/DataContext';

const SHORTCUT_MAP = { d: '/', n: '/notes', t: '/tasks', c: '/calendar', s: '/settings' };
const MOBILE_SWIPE_TABS = [
  { path: '/', label: 'Home' },
  { path: '/tasks', label: 'Tasks' },
  { path: '/calendar', label: 'Planner' },
  { path: '/notes', label: 'Notes' },
];

function hasHorizontalScrollAncestor(el) {
  let node = el;
  while (node && node !== document.body) {
    if (node.scrollWidth > node.clientWidth + 6) {
      const style = window.getComputedStyle(node);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const pendingG = useRef(false);
  const gTimerRef = useRef(null);
  const mainRef = useRef(null);
  const swipeStateRef = useRef(null);
  const swipeNavDirRef = useRef(null);
  const [swipeHint, setSwipeHint] = useState(null); // { label, dir, ready }
  const [swipeEnterClass, setSwipeEnterClass] = useState('');
  const { theme } = useTheme();
  const { glowLine, glowColor } = useThemeColors();
  const { settings, sendPushNotification, playChime } = useSettings();
  const { loading: dataLoading, tasks } = useData();

  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if (e.key === 'g') {
        pendingG.current = true;
        if (gTimerRef.current) clearTimeout(gTimerRef.current);
        gTimerRef.current = setTimeout(() => { pendingG.current = false; }, 800);
        return;
      }
      if (pendingG.current && SHORTCUT_MAP[e.key]) {
        navigate(SHORTCUT_MAP[e.key]);
        pendingG.current = false;
        if (gTimerRef.current) clearTimeout(gTimerRef.current);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (gTimerRef.current) clearTimeout(gTimerRef.current);
    };
  }, [navigate]);

  // Automated Desktop Push Notification for Today's Deadlines
  useEffect(() => {
    if (!settings.reminderAlerts || !tasks?.length) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const alreadyNotified = sessionStorage.getItem('onedesk_notified_today');
    if (alreadyNotified) return;

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const dueToday = tasks.filter((t) => t.status !== 'Completed' && t.dueDate === todayStr);

    if (dueToday.length > 0) {
      sessionStorage.setItem('onedesk_notified_today', 'true');
      sendPushNotification(`OneDesk: ${dueToday.length} ${dueToday.length === 1 ? 'task' : 'tasks'} due today`, {
        body: `Items: ${dueToday.slice(0, 2).map((t) => t.title).join(', ')}${dueToday.length > 2 ? '…' : ''}`,
      });
    }
  }, [settings.reminderAlerts, tasks, sendPushNotification]);

  // Clear entrance swipe class cleanly after animation finishes
  useEffect(() => {
    if (!swipeNavDirRef.current) return;
    const dir = swipeNavDirRef.current;
    swipeNavDirRef.current = null;
    const cls = dir === 'next' ? 'animate-page-swipe-right' : 'animate-page-swipe-left';
    const raf = requestAnimationFrame(() => setSwipeEnterClass(cls));
    const t = setTimeout(() => setSwipeEnterClass(''), 340);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [location.pathname]);

  function handleMainTouchStart(e) {
    if (typeof window === 'undefined' || window.innerWidth >= 768) return;
    if (e.touches.length !== 1) return;

    const curIdx = MOBILE_SWIPE_TABS.findIndex((t) => t.path === location.pathname);
    if (curIdx === -1) return;

    const t = e.touches[0];
    // Respect OS edge-back gestures and open overlays/modals/odee/scrubbable docks
    if (t.clientX < 18 || t.clientX > window.innerWidth - 18) return;
    if (
      document.querySelector('[role="dialog"][aria-modal="true"]') ||
      document.querySelector('.sheet-container-smooth.open')
    ) {
      return;
    }

    const target = e.target;
    if (
      target.closest?.(
        'input, textarea, select, [contenteditable="true"], [role="slider"], [data-odee-ui="true"], [data-slide-scrub="true"], [data-no-page-swipe="true"]'
      ) ||
      hasHorizontalScrollAncestor(target)
    ) {
      return;
    }

    swipeStateRef.current = {
      active: false,
      curIdx,
      startX: t.clientX,
      startY: t.clientY,
      lastX: t.clientX,
      startTime: performance.now(),
    };
  }

  function handleMainTouchMove(e) {
    const sw = swipeStateRef.current;
    const mainEl = mainRef.current;
    if (!sw || !mainEl || e.touches.length !== 1) return;

    const t = e.touches[0];
    const dx = t.clientX - sw.startX;
    const dy = t.clientY - sw.startY;
    sw.lastX = t.clientX;

    if (!sw.active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
        swipeStateRef.current = null;
        return;
      }
      if (Math.abs(dx) < 18 || Math.abs(dx) < Math.abs(dy) * 1.45) return;
      sw.active = true;
    }

    const dir = dx < 0 ? 'next' : 'prev';
    const nextIdx = dx < 0 ? sw.curIdx + 1 : sw.curIdx - 1;
    const nextTab = MOBILE_SWIPE_TABS[nextIdx] || null;
    const tx = nextTab ? Math.max(-108, Math.min(108, dx * 0.34)) : Math.max(-22, Math.min(22, dx * 0.12));
    const opacity = nextTab ? 1 - Math.min(0.24, Math.abs(dx) / 480) : 1;

    mainEl.style.transition = 'none';
    mainEl.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
    mainEl.style.opacity = String(opacity.toFixed(3));

    if (nextTab) {
      const ready = Math.abs(dx) >= 68;
      setSwipeHint((prev) =>
        prev && prev.label === nextTab.label && prev.dir === dir && prev.ready === ready
          ? prev
          : { label: nextTab.label, dir, ready }
      );
    } else {
      setSwipeHint(null);
    }
  }

  function handleMainTouchEnd() {
    const sw = swipeStateRef.current;
    const mainEl = mainRef.current;
    swipeStateRef.current = null;
    setSwipeHint(null);

    if (!sw || !sw.active) return;

    const dx = sw.lastX - sw.startX;
    const elapsed = Math.max(1, performance.now() - sw.startTime);
    const velocity = Math.abs(dx) / elapsed;
    const dir = dx < 0 ? 'next' : 'prev';
    const nextIdx = dx < 0 ? sw.curIdx + 1 : sw.curIdx - 1;
    const nextTab = MOBILE_SWIPE_TABS[nextIdx] || null;
    const committed = Boolean(nextTab && (Math.abs(dx) >= 68 || (Math.abs(dx) >= 34 && velocity >= 0.42)));

    if (mainEl) {
      mainEl.style.transition = 'transform 260ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 200ms ease';
      mainEl.style.transform = '';
      mainEl.style.opacity = '';
    }

    if (committed && nextTab) {
      if (mainEl) {
        mainEl.style.transition = 'none';
      }
      swipeNavDirRef.current = dir;
      if (playChime) playChime('pop');
      navigate(nextTab.path);
    }
  }

  if (dataLoading) {
    return <LoadingScreen message="Syncing workspace…" />;
  }

  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';
  const isChristmas = theme === 'christmas' || theme === 'christmas-dark';

  return (
    <div
      className="relative min-h-dvh overflow-x-clip selection:bg-[var(--accent-color)]/25 selection:text-[var(--text-primary)]"
      style={{ background: 'var(--bg-page)', color: 'var(--text-primary)' }}
      onTouchStart={handleMainTouchStart}
      onTouchMove={handleMainTouchMove}
      onTouchEnd={handleMainTouchEnd}
      onTouchCancel={handleMainTouchEnd}
    >
      {/* ── Mobile Interactive Page-Swipe Direction Hint Pill ── */}
      {swipeHint && (
        <div
          aria-hidden="true"
          className={`md:hidden fixed top-1/2 -translate-y-1/2 z-40 pointer-events-none px-3.5 py-2 rounded-2xl border text-xs font-extrabold font-display shadow-xl backdrop-blur-xl transition-transform duration-150 ${
            swipeHint.dir === 'next' ? 'right-3' : 'left-3'
          } ${swipeHint.ready ? 'scale-105' : 'scale-95 opacity-80'}`}
          style={{
            background: swipeHint.ready ? 'var(--accent-gradient)' : 'var(--bg-card-solid)',
            borderColor: swipeHint.ready ? 'transparent' : 'var(--border-card)',
            color: swipeHint.ready ? 'var(--accent-on-primary, #ffffff)' : 'var(--text-primary)',
            boxShadow: swipeHint.ready ? '0 8px 24px var(--accent-glow)' : undefined,
          }}
        >
          {swipeHint.dir === 'prev' ? `← ${swipeHint.label}` : `${swipeHint.label} →`}
        </div>
      )}
      {/* ── Full-screen edge-to-edge notebook background (ruled lines & graph grid) ── */}
      {isNotebook && <div className="fixed inset-0 pointer-events-none z-0 nb-page-bg" aria-hidden="true" />}
      {/* ── Notebook bookbinder leather spine rail ── */}
      {isNotebook && <div className="nb-spine" aria-hidden="true" />}
      {/* ── Crisp winter atmospheric gradient for Christmas themes (zero GPU shader overhead) ── */}
      {isChristmas && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            background:
              theme === 'christmas-dark'
                ? 'radial-gradient(ellipse at 20% 0%, rgba(239,68,68,0.09), transparent 45%), radial-gradient(ellipse at 82% 8%, rgba(34,197,94,0.10), transparent 50%)'
                : 'radial-gradient(ellipse at 18% 0%, rgba(220,38,38,0.06), transparent 45%), radial-gradient(ellipse at 84% 6%, rgba(22,163,74,0.07), transparent 50%)',
          }}
        />
      )}
      {/* Animated background fibers — skipped for notebook & christmas themes to stay 60fps */}
      {settings.ghostFibers && !isNotebook && !isChristmas && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden fiber-canvas">
          <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <GhostFibers
              lineColor={glowLine}
              glowColor={glowColor}
              speed={0.2}
              scale={2}
              rotation={0}
              rotationSpeed={0.25}
              layers={4}
              waveAmplitude={0.015}
              waveFrequency={3}
              waveSpeed={0.15}
              layerSpeed={0.08}
              twist={0.1}
              twistFrequency={5}
              twistSpeed={1.2}
              lineFrequency={5}
              lineSpacing={2}
              lineSharpness={16}
              glowFalloff={10}
              glowIntensity={1.6}
              brightness={2}
              blueBoost={1.25}
              vignette={0.8}
              grain={0.05}
              dpr={1}
              lightMode={isLightThemeMode(theme)}
              fps={60}
              paused={false}
            />
          </div>
          {/* Soft blur overlay — diffuses background fibers so content stays crisp */}
          <div className="absolute inset-0 page-blur-layer" />
        </div>
      )}

      <TopNavPill />

      <main
        ref={mainRef}
        className={`relative z-10 pt-[72px] sm:pt-24 md:pt-28 pb-28 md:pb-28 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto ${swipeEnterClass}`}
      >
        <Outlet />
      </main>

      {/* Odee Expressive Tutorial Buddy */}
      <OdeeBuddy />

      {/* Festive Snowfall & Top String Lights (Christmas themes only) */}
      {isChristmas && (
        <>
          <ChristmasSnowfall dark={theme === 'christmas-dark'} />
          <ChristmasLights dark={theme === 'christmas-dark'} />
        </>
      )}

      {/* Startup Announcements — Themes, Fun Zone Games & Swipe Tabs Tip */}
      <StartupAnnouncements />
    </div>
  );
}

// Read CSS custom properties from :root for GhostFibers props
function useThemeColors() {
  const { theme } = useTheme();
  // Map theme → fiber colors (CSS vars can't be read by JS easily, so we map directly)
  const map = {
    dark:             { glowLine: '#140E35', glowColor: '#3437A0' },
    light:            { glowLine: '#c7d2fe', glowColor: '#818cf8' },
    'sky-mint':          { glowLine: '#bae6fd', glowColor: '#38bdf8' },
    'sky-mint-dark':     { glowLine: '#07253a', glowColor: '#0ea5e9' },
    'peach-bloom':       { glowLine: '#fed7aa', glowColor: '#fb7185' },
    'peach-bloom-dark':  { glowLine: '#381612', glowColor: '#f97316' },
    'cotton-candy':      { glowLine: '#f5d0fe', glowColor: '#c084fc' },
    'cotton-candy-dark': { glowLine: '#2c1045', glowColor: '#c026d3' },
    'sunny-citrus':      { glowLine: '#fef08a', glowColor: '#fbbf24' },
    'sunny-citrus-dark': { glowLine: '#362605', glowColor: '#eab308' },
    'matcha-frost':      { glowLine: '#dcfce7', glowColor: '#34d399' },
    'matcha-frost-dark': { glowLine: '#063022', glowColor: '#10b981' },
    'pearl-rose':        { glowLine: '#ffe4e6', glowColor: '#f472b6' },
    'pearl-rose-dark':   { glowLine: '#3d0c28', glowColor: '#ec4899' },
    'aurora-ice':        { glowLine: '#cffafe', glowColor: '#22d3ee' },
    'aurora-ice-dark':   { glowLine: '#08243c', glowColor: '#06b6d4' },
    christmas:           { glowLine: '#d1fae5', glowColor: '#ef4444' },
    'christmas-dark':    { glowLine: '#0c2c22', glowColor: '#dc2626' },
    'notebook-light': { glowLine: '#fde68a', glowColor: '#d97706' },
    'notebook-dark':  { glowLine: '#451a03', glowColor: '#f59e0b' },
  };
  return map[theme] || map.dark;
}
