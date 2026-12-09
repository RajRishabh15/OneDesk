import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Compass,
  HelpCircle,
  EyeOff,
  ArrowRight,
  Smile,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';

/* ── Route-Aware Guided Tutorial Content for Odee ──────────── */
const ROUTE_GUIDES = [
  {
    match: (p) => p === '/',
    areaLabel: 'Dashboard',
    nextRoute: '/tasks',
    nextLabel: 'Tour Tasks →',
    steps: [
      {
        mood: 'happy',
        title: "Hey! I'm Odee ✨",
        body: "I'm your OneDesk tutorial buddy! Tap me on any page for quick 1-tap tips, hidden tricks, and guided tours.",
      },
      {
        mood: 'curious',
        title: 'Glanceable Daily Brief',
        body: 'Top strip highlights your immediate Focus Task, Next Calendar Event, and live Today progress at a single glance.',
      },
      {
        mood: 'excited',
        title: 'Instant Squircle Quick-Jumps',
        body: 'Tap Done right on your Focus Task, or use Calendar ↗, Open Tasks Board ↗, and Scratchpad tabs seamlessly.',
      },
      {
        mood: 'wink',
        title: 'Pro Shortcut: Ctrl + K',
        body: 'Press Ctrl + K (or tap Search) anywhere to jump pages, switch themes, create tasks, or even summon me!',
      },
    ],
  },
  {
    match: (p) => p.startsWith('/tasks'),
    areaLabel: 'Tasks',
    nextRoute: '/notes',
    nextLabel: 'Tour Notes →',
    steps: [
      {
        mood: 'happy',
        title: 'Quick-Add Bar Mastery',
        body: 'Tap the Priority chip (High / Medium / Low) inside the quick bar to cycle urgency in 1 tap before hitting Enter!',
      },
      {
        mood: 'curious',
        title: 'List vs Kanban View',
        body: 'Filter by All, To Do, In Progress, or Done — or switch between stacked rows and Kanban columns cleanly.',
      },
      {
        mood: 'wink',
        title: 'Touch-Ready Controls',
        body: 'Check off tasks for a rewarding chime, or tap Edit / Delete anytime — buttons stay visible on touch devices.',
      },
    ],
  },
  {
    match: (p) => p.startsWith('/notes'),
    areaLabel: 'Notes',
    nextRoute: '/calendar',
    nextLabel: 'Tour Calendar →',
    steps: [
      {
        mood: 'excited',
        title: '1-Tap Smart Templates',
        body: 'Tap Checklist, Daily Log, Meeting, or Idea right in Quick Capture to prefill structured notes instantly!',
      },
      {
        mood: 'happy',
        title: 'Live Card Checklists',
        body: 'Lines starting with "- [ ]" turn into interactive checkboxes right on your Note Card — tap them to tick without opening!',
      },
      {
        mood: 'curious',
        title: 'Pin, Tag Filter & Preview',
        body: 'Click #tags on cards to filter, toggle Grid vs List layout, or switch Write | Preview inside the editor modal.',
      },
    ],
  },
  {
    match: (p) => p.startsWith('/calendar'),
    areaLabel: 'Schedule',
    nextRoute: '/fun-zone',
    nextLabel: 'Tour Fun Zone →',
    steps: [
      {
        mood: 'happy',
        title: '4 Clean Schedule Modes',
        body: 'Switch effortlessly between Day Timeline, Agenda stream, 7-day Week horizon, and Month overview right at the top.',
      },
      {
        mood: 'curious',
        title: 'Top Date Jump & Strip Mode',
        body: 'On mobile your calendar sits handy up top! Tap Strip / Month to fold into a compact 7-day thumb scroller anytime.',
      },
      {
        mood: 'excited',
        title: '1-Tap Quick Plan Slots',
        body: 'On open days, use 09:00, 14:00, or 18:00 quick chips — plus task deadlines appear automatically with amber accents.',
      },
    ],
  },
  {
    match: (p) => p.startsWith('/fun-zone'),
    areaLabel: 'Fun Zone',
    nextRoute: '/settings/appearance',
    nextLabel: 'Tour Themes →',
    steps: [
      {
        mood: 'excited',
        title: 'Micro-Break Arcade!',
        body: 'Launch Zen Bubble Pop or color-matching Grid Clear onto a dedicated screen for zero distraction.',
      },
      {
        mood: 'wink',
        title: 'Beat the Stopwatch Record',
        body: 'Clear every bubble on a Zen sheet cleanly to set your personal Best Time — or reset stats cleanly anytime.',
      },
    ],
  },
  {
    match: (p) => p.startsWith('/settings') || p.startsWith('/appearance'),
    areaLabel: 'Settings & Themes',
    nextRoute: '/',
    nextLabel: 'Back Home →',
    steps: [
      {
        mood: 'excited',
        title: '11 Expressive Bloom Themes',
        body: 'Pick Notebook Light, Aurora, Ocean, Peacock, or Lavender under Themes and watch the circular bloom transition!',
      },
      {
        mood: 'thinking',
        title: 'Split Top Bar Quotes',
        body: 'Toggle Top Bar Hourly Quotes off under Interaction to smoothly divide the navbar into dual corner bubble bars.',
      },
      {
        mood: 'happy',
        title: 'Always Under Your Control',
        body: 'You can toggle my sound effects, spring physics, and even hide or summon me right from Appearance & Interaction.',
      },
    ],
  },
];

/* ── 1-Tap Quick Help Prompts ─────────────────────────────── */
const QUICK_PROMPTS = [
  {
    id: 'shortcuts',
    label: 'Shortcuts & g-keys',
    mood: 'wink',
    reply: 'Press Ctrl+K for Command Search. When not typing, press "g" then d (Home), t (Tasks), n (Notes), c (Calendar), or s (Settings)!',
    actionLabel: 'Open Search',
    actionType: 'openSearch',
  },
  {
    id: 'checklists',
    label: 'Note checklists',
    mood: 'thinking',
    reply: 'Type "- [ ] Buy coffee" inside any note (or tap the Checklist starter) — interactive checkboxes show right on the Note Card!',
    actionLabel: 'Go to Notes',
    actionPath: '/notes',
  },
  {
    id: 'splitnav',
    label: 'Split top nav bar',
    mood: 'curious',
    reply: 'Turning off Top Bar Hourly Quotes gently splits the top bar into two sleek corner bubble pills — toggle it in 1 tap!',
    actionLabel: 'Toggle Quotes',
    actionType: 'toggleQuotes',
  },
  {
    id: 'themes',
    label: 'Notebook & themes',
    mood: 'excited',
    reply: 'Try Notebook Light/Dark for ruled paper, brass corners, and handwritten headers, or any of our 11 vibrant glass themes!',
    actionLabel: 'Browse Themes',
    actionPath: '/settings/appearance',
  },
];

const MOOD_LIST = ['happy', 'excited', 'thinking', 'curious', 'wink', 'sleepy'];
const MOOD_LABELS = {
  happy: 'Cheerful',
  excited: 'Excited',
  thinking: 'Thinking',
  curious: 'Curious',
  wink: 'Playful',
  sleepy: 'Chill',
};

/* ── Odee Living Orb + Dynamic Faces (ChatGPT-Dots Inspired) ── */
export function OdeeAvatar({ mood = 'happy', size = 'md', active = false }) {
  const dim =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-12 w-12 sm:h-13 sm:w-13';
  const dotOrbSize = size === 'sm' ? 'inset-[-4px]' : size === 'lg' ? 'inset-[-7px]' : 'inset-[-6px]';
  const isBusy = mood === 'thinking' || mood === 'excited' || active;

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 select-none ${dim}`}>
      {/* ChatGPT-inspired orbiting energy dots ring */}
      <div
        className={`absolute ${dotOrbSize} pointer-events-none ${
          isBusy ? 'animate-odee-orbit-fast' : 'animate-odee-orbit'
        }`}
      >
        <span
          className="absolute top-0 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full shadow-sm"
          style={{
            background: 'var(--accent-color)',
            boxShadow: '0 0 8px var(--accent-glow)',
          }}
        />
        <span
          className="absolute bottom-1 right-0 h-1.5 w-1.5 rounded-full opacity-80"
          style={{ background: '#ffffff' }}
        />
        <span
          className="absolute bottom-1 left-0 h-1.5 w-1.5 rounded-full opacity-65"
          style={{ background: 'var(--accent-color)' }}
        />
      </div>

      {/* Soft Outer Ambient Halo */}
      <div
        className="absolute inset-0 rounded-full blur-md opacity-55 pointer-events-none"
        style={{ background: 'var(--accent-gradient)' }}
      />

      {/* Morphing Liquid Core Body */}
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden border border-white/30 animate-odee-morph shadow-lg transition-transform duration-200"
        style={{
          background: 'var(--accent-gradient)',
          boxShadow: '0 8px 24px var(--accent-glow), inset 0 2px 6px rgba(255,255,255,0.45)',
        }}
      >
        {/* Top glossy highlight */}
        <div
          className="absolute -top-1 inset-x-2 h-3 rounded-full opacity-35 pointer-events-none"
          style={{ background: 'linear-gradient(180deg, #ffffff, transparent)' }}
        />

        {/* Expressive Dynamic SVG Face */}
        <svg
          viewBox="0 0 48 48"
          className="w-[74%] h-[74%] relative z-10 overflow-visible"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Left & Right Eyes by Mood */}
          {mood === 'excited' && (
            <>
              <path d="M12 22 Q16 15 20 22" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M28 22 Q32 15 36 22" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
            </>
          )}

          {mood === 'wink' && (
            <>
              <path d="M12 18 L19 21 L12 24" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <g className="animate-odee-blink">
                <ellipse cx="32.5" cy="20.5" rx="3.2" ry="4.4" fill="#ffffff" />
                <circle cx="33.3" cy="19.2" r="1.1" fill="rgba(15,23,42,0.55)" />
              </g>
            </>
          )}

          {mood === 'sleepy' && (
            <>
              <path d="M11.5 22 Q16 24.5 20.5 22" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M27.5 22 Q32 24.5 36.5 22" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
            </>
          )}

          {mood === 'thinking' && (
            <>
              {/* Up-right glancing thoughtful eyes */}
              <g className="animate-odee-blink">
                <ellipse cx="16.5" cy="18.5" rx="2.9" ry="3.8" fill="#ffffff" />
                <ellipse cx="33" cy="18.5" rx="2.9" ry="3.8" fill="#ffffff" />
                <circle cx="17.5" cy="17.2" r="1.1" fill="rgba(15,23,42,0.55)" />
                <circle cx="34" cy="17.2" r="1.1" fill="rgba(15,23,42,0.55)" />
              </g>
            </>
          )}

          {mood === 'curious' && (
            <>
              <g className="animate-odee-blink">
                <ellipse cx="15.5" cy="20.5" rx="2.8" ry="3.6" fill="#ffffff" />
                <ellipse cx="32.5" cy="19.5" rx="3.7" ry="4.8" fill="#ffffff" />
                <circle cx="16" cy="19.5" r="1" fill="rgba(15,23,42,0.5)" />
                <circle cx="33" cy="18.2" r="1.2" fill="rgba(15,23,42,0.5)" />
              </g>
            </>
          )}

          {mood === 'happy' && (
            <>
              <g className="animate-odee-blink">
                <ellipse cx="15.5" cy="20" rx="3" ry="4.4" fill="#ffffff" />
                <ellipse cx="32.5" cy="20" rx="3" ry="4.4" fill="#ffffff" />
                <circle cx="16.2" cy="18.7" r="1.1" fill="rgba(15,23,42,0.45)" />
                <circle cx="33.2" cy="18.7" r="1.1" fill="rgba(15,23,42,0.45)" />
              </g>
            </>
          )}

          {/* Subtle Cheek Blushes (happy / excited / wink) */}
          {(mood === 'happy' || mood === 'excited' || mood === 'wink') && (
            <>
              <circle cx="10.5" cy="26.5" r="2.2" fill="rgba(255,255,255,0.28)" />
              <circle cx="37.5" cy="26.5" r="2.2" fill="rgba(255,255,255,0.28)" />
            </>
          )}

          {/* Mouth Expression */}
          {mood === 'happy' && (
            <path d="M18 29.5 Q24 35.5 30 29.5" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
          )}
          {mood === 'excited' && (
            <path
              d="M17 28.5 Q24 38 31 28.5 Z"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          )}
          {mood === 'wink' && (
            <path d="M19 30 Q25.5 34.5 31 28.5" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
          )}
          {mood === 'thinking' && (
            <path d="M20 31.5 Q23 29.5 25.5 31.5 T30 30.5" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          )}
          {mood === 'curious' && (
            <ellipse cx="24" cy="31" rx="2.6" ry="3.2" fill="#ffffff" />
          )}
          {mood === 'sleepy' && (
            <path d="M20.5 30.5 Q24 32 27.5 30.5" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          )}
        </svg>
      </div>

      {/* Mood micro-badge when sleeping */}
      {mood === 'sleepy' && (
        <span
          className="absolute -top-1.5 -right-1 text-[9px] font-black px-1 rounded-md shadow-xs"
          style={{
            background: 'var(--bg-card-solid)',
            color: 'var(--accent-color)',
            border: '1px solid var(--border-card)',
          }}
        >
          z
        </span>
      )}
    </div>
  );
}

export default function OdeeBuddy() {
  const { settings, updateSetting, toggleSetting, playChime } = useSettings();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('guide'); // 'guide' | 'help'
  const [stepIdx, setStepIdx] = useState(0);
  const [activePrompt, setActivePrompt] = useState(null);
  const [manualMood, setManualMood] = useState(null);
  const [hovered, setHovered] = useState(false);

  const visible = settings?.showOdee !== false;

  // Match active guide based on route
  const guide = useMemo(() => {
    return ROUTE_GUIDES.find((g) => g.match(location.pathname)) || ROUTE_GUIDES[0];
  }, [location.pathname]);

  // Reset step to 0 smoothly on page navigation
  useEffect(() => {
    setStepIdx(0);
    setActivePrompt(null);
    setManualMood(null);
  }, [location.pathname]);

  // Allow Ctrl+K Search or anywhere to summon Odee via window event
  useEffect(() => {
    function onSummon() {
      if (settings?.showOdee === false) {
        updateSetting?.('showOdee', true);
      }
      setOpen(true);
      setManualMood('excited');
      if (playChime) playChime('pop');
    }
    window.addEventListener('onedesk:open-odee', onSummon);
    return () => window.removeEventListener('onedesk:open-odee', onSummon);
  }, [settings?.showOdee, updateSetting, playChime]);

  if (!visible) return null;

  const currentStep = guide.steps[stepIdx] || guide.steps[0];
  const computedMood =
    manualMood ||
    (tab === 'help' && activePrompt ? activePrompt.mood : open ? currentStep.mood : hovered ? 'excited' : 'happy');

  function handleToggleOpen() {
    if (playChime) playChime('pop');
    setManualMood(null);
    setOpen((v) => !v);
  }

  function cycleFaceMood() {
    if (playChime) playChime('pop');
    const cur = manualMood || computedMood;
    const next = MOOD_LIST[(MOOD_LIST.indexOf(cur) + 1) % MOOD_LIST.length];
    setManualMood(next);
  }

  function handleNextStep() {
    if (playChime) playChime('pop');
    setManualMood(null);
    setStepIdx((i) => (i + 1) % guide.steps.length);
  }

  function handlePrevStep() {
    if (playChime) playChime('pop');
    setManualMood(null);
    setStepIdx((i) => (i - 1 + guide.steps.length) % guide.steps.length);
  }

  function handleQuickPrompt(prompt) {
    if (playChime) playChime('pop');
    setManualMood(null);
    setActivePrompt(prompt);
  }

  function runPromptAction(prompt) {
    if (playChime) playChime('pop');
    if (prompt.actionPath) {
      navigate(prompt.actionPath);
      setTab('guide');
      return;
    }
    if (prompt.actionType === 'toggleQuotes') {
      toggleSetting?.('topBarQuotes');
      return;
    }
    if (prompt.actionType === 'openSearch') {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    }
  }

  return (
    <div className="fixed z-[1150] right-3.5 bottom-[84px] md:right-auto md:left-5 md:bottom-5 flex flex-col items-end md:items-start gap-2.5 pointer-events-none select-none">
      {/* ── Expanded Tutorial Card ───────────────────────────── */}
      {open && (
        <div
          className={`pointer-events-auto w-[min(calc(100vw-28px),340px)] rounded-[24px] border p-4 shadow-2xl animate-odee-panel overflow-hidden${
            isNotebook ? ' nb-brass-corner' : ''
          }`}
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card)',
            backdropFilter: 'blur(36px)',
            WebkitBackdropFilter: 'blur(36px)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.1)',
          }}
        >
          {/* Card Header with Living Odee Face */}
          <div
            className="flex items-center justify-between gap-2.5 pb-3 mb-3 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={cycleFaceMood}
                className="cursor-pointer active:scale-90 transition-transform"
                title="Tap Odee to change expression!"
              >
                <OdeeAvatar mood={computedMood} size="sm" active />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-extrabold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                    Odee
                  </span>
                  <span
                    className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border"
                    style={{
                      background: 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-surface))',
                      borderColor: 'color-mix(in srgb, var(--accent-color) 32%, transparent)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    {MOOD_LABELS[computedMood] || 'Guide'}
                  </span>
                </div>
                <p className="text-[10px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>
                  {guide.areaLabel} Buddy · Tap face for moods
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setOpen(false);
                  updateSetting?.('showOdee', false);
                }}
                className="h-7 px-2 rounded-lg border flex items-center gap-1 text-[10px] font-semibold transition-all hover:text-rose-400 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                title="Hide Odee (re-enable anytime in Appearance or Ctrl+K)"
              >
                <EyeOff size={11} />
                <span className="hidden xs:inline">Hide</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-7 w-7 rounded-lg border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                aria-label="Minimize Odee"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Mode Tabs: Page Guide | Quick Help */}
          <div
            className="grid grid-cols-2 p-1 gap-1 rounded-xl border mb-3"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => {
                if (playChime) playChime('pop');
                setTab('guide');
              }}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
              style={
                tab === 'guide'
                  ? { background: 'var(--bg-card-solid)', color: 'var(--text-primary)', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              <Compass size={12} style={tab === 'guide' ? { color: 'var(--accent-color)' } : undefined} />
              <span>Page Guide</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (playChime) playChime('pop');
                setTab('help');
              }}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
              style={
                tab === 'help'
                  ? { background: 'var(--bg-card-solid)', color: 'var(--text-primary)', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              <HelpCircle size={12} style={tab === 'help' ? { color: 'var(--accent-color)' } : undefined} />
              <span>Quick Help</span>
            </button>
          </div>

          {/* Tab 1: Guided Page Walkthrough */}
          {tab === 'guide' ? (
            <div className="space-y-3">
              <div
                className="p-3 rounded-2xl border space-y-1.5"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-[13px] font-extrabold font-display" style={{ color: 'var(--text-primary)' }}>
                    {currentStep.title}
                  </h4>
                  <span
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg shrink-0"
                    style={{ background: 'var(--bg-card-solid)', color: 'var(--accent-color)' }}
                  >
                    {stepIdx + 1}/{guide.steps.length}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {currentStep.body}
                </p>

                {/* Step Progress Dots */}
                <div className="flex items-center gap-1.5 pt-1">
                  {guide.steps.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (playChime) playChime('pop');
                        setManualMood(null);
                        setStepIdx(idx);
                      }}
                      className="h-1.5 rounded-full transition-all cursor-pointer"
                      style={{
                        width: idx === stepIdx ? '18px' : '6px',
                        background: idx === stepIdx ? 'var(--accent-color)' : 'var(--border-card)',
                      }}
                      aria-label={`Step ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>

              {/* Navigation Footer */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="h-8 w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                    aria-label="Previous tip"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="h-8 px-2.5 rounded-xl border flex items-center gap-1 text-[11px] font-bold transition-all hover:brightness-125 active:scale-95 cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>Next</span>
                    <ChevronRight size={13} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    navigate(guide.nextRoute);
                  }}
                  className="btn-glass-primary px-3 py-1.5 rounded-xl text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  <span>{guide.nextLabel}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Tab 2: Interactive Quick Help & Face Switcher */
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((p) => {
                  const selected = activePrompt?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleQuickPrompt(p)}
                      className="px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all active:scale-95 cursor-pointer"
                      style={
                        selected
                          ? {
                              background: 'color-mix(in srgb, var(--accent-color) 16%, var(--bg-surface))',
                              borderColor: 'var(--accent-color)',
                              color: 'var(--accent-color)',
                            }
                          : {
                              background: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {p.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={cycleFaceMood}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all hover:brightness-125 active:scale-95 cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Smile size={11} style={{ color: 'var(--accent-color)' }} />
                  <span>Switch Face</span>
                </button>
              </div>

              {activePrompt ? (
                <div
                  className="p-3 rounded-2xl border space-y-2 animate-fade-in"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {activePrompt.reply}
                  </p>
                  <button
                    type="button"
                    onClick={() => runPromptAction(activePrompt)}
                    className="btn-glass-primary px-3 py-1.5 rounded-xl text-[11px] font-bold text-white cursor-pointer"
                  >
                    <span>{activePrompt.actionLabel}</span>
                    <ArrowRight size={11} />
                  </button>
                </div>
              ) : (
                <div
                  className="p-3 rounded-2xl border text-center"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <Sparkles size={16} className="mx-auto mb-1 opacity-75" style={{ color: 'var(--accent-color)' }} />
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Tap any topic above for instant answers &amp; 1-tap actions!
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Floating Living Orb Trigger Button ───────────────── */}
      <button
        type="button"
        onClick={handleToggleOpen}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        aria-label={open ? 'Close Odee tutorial buddy' : 'Open Odee tutorial buddy'}
        title="Odee Tutorial Buddy"
        className="pointer-events-auto group flex items-center gap-2 rounded-2xl p-1 cursor-pointer transition-transform duration-200 active:scale-90 hover:scale-105 animate-odee-float"
      >
        <OdeeAvatar mood={computedMood} size="md" active={open || hovered} />
        {!open && (
          <span
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold shadow-lg transition-all opacity-90 group-hover:opacity-100"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Ask Odee</span>
          </span>
        )}
      </button>
    </div>
  );
}
