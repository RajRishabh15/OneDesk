import { useEffect, useRef } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import TopNavPill from './TopNavPill';
import GhostFibers from './GhostFibers';
import LoadingScreen from './LoadingScreen';
import FunZoneAnnouncement from './FunZoneAnnouncement';
import NotebookAnnouncement from './NotebookAnnouncement';
import OdeeBuddy from './OdeeBuddy';
import { useTheme, isLightThemeMode } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { useData } from '../context/DataContext';

const SHORTCUT_MAP = { d: '/', n: '/notes', t: '/tasks', c: '/calendar', s: '/settings' };

export default function AppLayout() {
  const navigate = useNavigate();
  const pendingG = useRef(false);
  const gTimerRef = useRef(null);
  const { theme } = useTheme();
  const { glowLine, glowColor } = useThemeColors();
  const { settings, sendPushNotification } = useSettings();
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

  if (dataLoading) {
    return <LoadingScreen message="Syncing workspace…" />;
  }

  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';

  return (
    <div
      className="relative min-h-dvh overflow-x-clip selection:bg-[var(--accent-color)]/25 selection:text-[var(--text-primary)]"
      style={{ background: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      {/* ── Full-screen edge-to-edge notebook background (ruled lines & graph grid) ── */}
      {isNotebook && <div className="fixed inset-0 pointer-events-none z-0 nb-page-bg" aria-hidden="true" />}
      {/* ── Notebook bookbinder leather spine rail ── */}
      {isNotebook && <div className="nb-spine" aria-hidden="true" />}
      {/* Animated background fibers — opacity controlled per theme via CSS var */}
      {settings.ghostFibers && !isNotebook && (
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

      <main className="relative z-10 pt-[72px] sm:pt-24 md:pt-28 pb-28 md:pb-28 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
        <Outlet />
      </main>

      {/* Odee Expressive Tutorial Buddy */}
      <OdeeBuddy />

      {/* Announcements — Notebook Theme & Fun Zone (Responsive Flex Stack with safe area, tucked below modals) */}
      <div
        className="fixed z-[45] pointer-events-none inset-x-3.5 flex flex-col items-center gap-3 md:inset-x-auto md:right-5 md:bottom-[88px] xl:bottom-5 md:items-end"
        style={{ bottom: 'max(86px, calc(76px + env(safe-area-inset-bottom, 0px)))' }}
      >
        <NotebookAnnouncement />
        <FunZoneAnnouncement />
      </div>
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
    'notebook-light': { glowLine: '#fde68a', glowColor: '#d97706' },
    'notebook-dark':  { glowLine: '#451a03', glowColor: '#f59e0b' },
  };
  return map[theme] || map.dark;
}
