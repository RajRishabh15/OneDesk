import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  EyeOff,
  ArrowRight,
  Smile,
  GripHorizontal,
  Pencil,
  Send,
  Wand2,
  MousePointerClick,
  Film,
  Check,
  Trash2,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useTheme, isLightThemeMode } from '../context/ThemeContext';
import { useOptionalData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { getOdeeTheme } from '../utils/odeeThemes';
import SlidingIndicator from './SlidingHighlight';
import { executeOdeeCommand } from '../utils/odeeAgent';
import OdeePointerOverlay from './OdeePointerOverlay';
import OdeeWelcomeModal from './OdeeWelcomeModal';

/* ── Platform & Screen-Aware Guides + Full Tour Builder ───── */
function buildRouteGuides({ isMobile, isTabletLayout, isTouch }) {
  const act = isTouch ? 'Tap' : 'Click';

  return [
    {
      match: (p) => p.startsWith('/login'),
      route: '/login',
      isAuth: true,
      areaLabel: 'Sign In',
      nextRoute: '/signup',
      nextLabel: 'Go to Sign Up →',
      steps: [
        {
          mood: 'happy',
          title: "Hi, I'm Odee",
          body: `Sign in here with your email and password, or ${act.toLowerCase()} Continue with Google to open your workspace.`,
          targetSelector: '[data-odee-target="auth-form"]',
        },
        {
          mood: 'curious',
          title: 'Forgot your password?',
          body: `${act} "Forgot password?" to get a reset link in your email. Check your spam folder just in case.`,
          targetSelector: '[data-odee-target="auth-forgot"], [data-odee-target="auth-app-info"]',
        },
        {
          mood: 'excited',
          title: 'Try different colors',
          body: isMobile
            ? 'Tap any colored dot down at the bottom to try out themes even before you log in.'
            : 'Click any colored dot in the top-right bar to try out themes even before you log in.',
          targetSelector: '[data-odee-target="auth-theme-pill"]',
        },
      ],
    },
    {
      match: (p) => p.startsWith('/signup'),
      route: '/signup',
      isAuth: true,
      areaLabel: 'Create Account',
      nextRoute: '/login',
      nextLabel: 'Go to Sign In →',
      steps: [
        {
          mood: 'happy',
          title: 'Make your account',
          body: 'Type your name, email, and a 6+ character password, or sign up in one tap with Google.',
          targetSelector: '[data-odee-target="auth-form"]',
        },
        {
          mood: 'wink',
          title: 'Switch Sign In / Sign Up',
          body: `Already have an account? ${act} here anytime to flip back and forth between Sign In and Create Account.`,
          targetSelector: '[data-odee-target="auth-tabs"]',
        },
      ],
    },
    {
      match: (p) => p === '/',
      route: '/',
      areaLabel: 'Home',
      nextRoute: '/tasks',
      nextLabel: 'Tour Tasks →',
      steps: isMobile
        ? [
            {
              mood: 'happy',
              title: "Hi, I'm Odee",
              body: 'Welcome to Home on mobile! Swipe left or right anywhere on a page to slide smoothly between Home, Tasks, Planner, and Notes.',
              targetSelector: '[data-odee-target="dash-brief"]',
            },
            {
              mood: 'excited',
              title: 'Bottom dock & finger glide',
              body: 'Tap any tab here or slide your finger straight across the bottom dock—the highlight pill glides along with your thumb!',
              targetSelector: '[data-odee-target="nav-bottom-dock-mobile"]',
            },
            {
              mood: 'wink',
              title: 'More menu (swipe down)',
              body: 'Tap More on the right for Settings, Themes, and Fun Zone games—and swipe down on the drawer anytime to close it.',
              targetSelector: '[data-odee-target="nav-more-mobile"]',
            },
            {
              mood: 'curious',
              title: 'Search & swipeable tips',
              body: 'Tap Search up top anytime to find items fast. Notice our startup notification tips? Just swipe them left or right to dismiss.',
              targetSelector: '[data-odee-target="nav-search-mobile"]',
            },
            {
              mood: 'happy',
              title: 'Top task & quick pad',
              body: 'Tap Done right on today’s top focus task when it is finished, or scroll down to jot fast thoughts in the Scratchpad.',
              targetSelector: '[data-odee-target="dash-focus-task"], [data-odee-target="dash-scratchpad"]',
            },
          ]
        : [
            {
              mood: 'happy',
              title: "Hi, I'm Odee",
              body: 'This is your Home workspace. Let me walk you through the desktop layout, shortcuts, and pages step by step.',
              targetSelector: '[data-odee-target="dash-brief"]',
            },
            {
              mood: 'curious',
              title: 'Your main focus task',
              body: 'Here is your most important task right now. Click Done as soon as you finish it.',
              targetSelector: '[data-odee-target="dash-focus-task"]',
            },
            {
              mood: 'excited',
              title: 'Quick notes scratchpad',
              body: 'Jot fast thoughts right on Home without leaving your dashboard, or open Notes for folders and pinned cards.',
              targetSelector: '[data-odee-target="dash-scratchpad"]',
            },
            {
              mood: 'wink',
              title: 'Command Search (Ctrl+K)',
              body: 'Click Search (or press Ctrl+K) anywhere to jump straight to a page, task, note, event, or theme.',
              targetSelector: '[data-odee-target="nav-search"]',
            },
            {
              mood: 'happy',
              title: 'Floating nav dock & keys',
              body: 'Glide between tabs here, or press "g" then d (Home), t (Tasks), c (Calendar), n (Notes), or s (Settings).',
              targetSelector: '[data-odee-target="nav-desktop-dock"]',
            },
          ],
    },
    {
      match: (p) => p.startsWith('/tasks'),
      route: '/tasks',
      areaLabel: 'Tasks',
      nextRoute: '/notes',
      nextLabel: 'Tour Notes →',
      steps: [
        {
          mood: 'happy',
          title: 'Set task priority',
          body: `${act} this chip to pick Medium, High, or Low before adding a new task in the quick bar.`,
          targetSelector: '[data-odee-target="tasks-priority"]',
        },
        isMobile
          ? {
              mood: 'curious',
              title: 'Swipe filter tabs',
              body: 'On phones, tasks stay in a thumb-friendly list. Tap or swipe All, To Do, In Progress, or Done—the pill follows smoothly.',
              targetSelector: '[data-odee-target="tasks-status-tabs"]',
            }
          : {
              mood: 'curious',
              title: 'List & 3-column Kanban',
              body: 'Switch between simple list rows and the 3-column Kanban board right from these two buttons.',
              targetSelector: '[data-odee-target="tasks-view-toggle"]',
            },
        {
          mood: 'wink',
          title: isMobile ? 'Always-ready card buttons' : 'Task cards & Kanban drag',
          body: isMobile || isTouch
            ? 'Tap the circle to complete a task. Edit and delete buttons stay permanently visible on mobile so no hover is needed.'
            : 'Check off finished tasks, hover cards to reveal edit/delete actions, or drag tasks directly across Kanban columns.',
          targetSelector: '[data-odee-target="tasks-list"]',
        },
      ],
    },
    {
      match: (p) => p.startsWith('/notes'),
      route: '/notes',
      areaLabel: 'Notes',
      nextRoute: '/calendar',
      nextLabel: 'Tour Calendar →',
      steps: [
        {
          mood: 'excited',
          title: 'Quick New & checklist buttons',
          body: isMobile
            ? 'Tap + New right beside the search bar to start a note fast—or tap the checklist button next to it.'
            : 'Click New note right beside the search bar to start a clean note or hit Checklist right next to it.',
          targetSelector: '[data-odee-target="notes-quick-capture"], [data-odee-target="notes-templates"]',
        },
        {
          mood: 'happy',
          title: isMobile ? 'Masonry cards & long-press' : 'Masonry cards & checklists',
          body: isMobile || isTouch
            ? 'Tick checklists or add items right on cards, and hold any card (or tap Select) to pin, move folders, or delete in bulk.'
            : 'Tick checklists or add items directly on cards, and use Select or ··· to pin, move folders, or send to Tasks.',
          targetSelector: '[data-odee-target="notes-grid"], [data-odee-target="notes-quick-capture"]',
        },
        {
          mood: 'curious',
          title: 'Folders, search & view',
          body: isMobile
            ? 'Tap All notes up top to switch folders, search in the pill bar, or toggle between 2-column masonry and list view.'
            : 'Switch folders from the top dropdown, search notes, or toggle between staggered masonry and list view.',
          targetSelector: '[data-odee-target="notes-command-strip"]',
        },
      ],
    },
    {
      match: (p) => p.startsWith('/calendar'),
      route: '/calendar',
      areaLabel: 'Calendar',
      nextRoute: '/fun-zone',
      nextLabel: 'Tour Fun Zone →',
      steps: [
        {
          mood: 'happy',
          title: 'Pick your calendar view',
          body: isMobile
            ? 'Tap Day, Agenda, Week, or Month up top—the highlighter slides smoothly to show your schedule your way.'
            : 'Switch between Day, Agenda, Week, or Month to browse upcoming plans and due tasks.',
          targetSelector: '[data-odee-target="cal-view-modes"]',
        },
        {
          mood: 'curious',
          title: isTabletLayout ? 'Top calendar & Strip fold' : 'Sticky side mini calendar',
          body: isTabletLayout
            ? 'On phones and tablets, your mini calendar sits right at the top for fast reach. Tap Strip to fold it into one neat 7-day row!'
            : 'Your mini calendar stays anchored to the side on laptop screens—click any day to jump right to it.',
          targetSelector: '[data-odee-target="cal-date-jump"]',
        },
        {
          mood: 'excited',
          title: isMobile ? 'Tap slots & jump to Today' : 'Day stream & deadlines',
          body: isMobile
            ? 'Tap any empty hour slot to schedule an event fast, or hit Today up top to jump back.'
            : 'Click any open time slot to create an event, or click Today at the top-right to snap back to today.',
          targetSelector: '[data-odee-target="cal-main-stream"], [data-odee-target="cal-today-btn"]',
        },
      ],
    },
    {
      match: (p) => p.startsWith('/fun-zone'),
      route: '/fun-zone',
      areaLabel: 'Fun Zone',
      nextRoute: '/settings',
      nextLabel: 'Tour Settings →',
      steps: [
        {
          mood: 'excited',
          title: '3 relaxing mini-games',
          body: isMobile
            ? 'Play Zen Bubble Pop with a live stopwatch, trace One-Stroke Path with your finger, or test memory on Echo Grid!'
            : 'Play Zen Bubble Pop with stopwatch records, solve One-Stroke Path puzzles, or repeat melodies on Echo Grid.',
          targetSelector: '[data-odee-target="fun-bubble-card"]',
        },
        {
          mood: 'wink',
          title: isMobile ? 'Touch arcade & records' : 'Mouse, keys & personal bests',
          body: isMobile
            ? 'Every game opens on its own full-screen mobile stage and saves your best times, streak scores, and solved levels.'
            : 'Each game opens on its own distraction-free page with best time records, streak scores, and a Reset Stats option.',
          targetSelector: '[data-odee-target="fun-onestroke-card"], [data-odee-target="fun-records"]',
        },
      ],
    },
    {
      match: (p) => p === '/settings',
      route: '/settings',
      areaLabel: 'Settings',
      nextRoute: '/settings/appearance',
      nextLabel: 'Tour Themes →',
      steps: [
        {
          mood: 'happy',
          title: 'Appearance & Look',
          body: isMobile
            ? 'Open Appearance to switch between color palettes, toggle Dark Mode, Notebook theme, ambient waves, and chime sounds.'
            : 'Open Appearance to pick color palettes with Dark Mode, Notebook mode, background waves, and top bar quotes.',
          targetSelector: '[data-odee-target="settings-themes-card"]',
        },
        {
          mood: 'wink',
          title: isMobile ? 'Customize Odee & Size' : 'Customize Odee Buddy',
          body: isMobile
            ? 'Go here to rename me, pick my pastel glow, shrink or enlarge my orb size for your phone screen, or replay my video.'
            : 'Go here to rename me, pick my pastel glow, adjust my orb size, or replay my animated welcome intro.',
          targetSelector: '[data-odee-target="settings-odee-card"]',
        },
      ],
    },
    {
      match: (p) => p.startsWith('/settings') || p.startsWith('/appearance'),
      route: '/settings/appearance',
      areaLabel: 'Themes & Look',
      nextRoute: '/',
      nextLabel: 'Back Home →',
      steps: [
        {
          mood: 'excited',
          title: 'Color themes + Dark Mode',
          body: 'Pick Sky Mint, Peach Bloom, Cotton Candy, Sunny Citrus, Matcha Frost, Pearl Rose, Aurora Ice, or Notebook Light—then flip Dark Mode anytime.',
          targetSelector: '[data-odee-target="appearance-themes"], [data-odee-target="settings-themes-card"]',
        },
        ...(isMobile
          ? [
              {
                mood: 'curious',
                title: 'Resize or hide Odee',
                body: 'Inside Odee Settings you can resize my floating orb (75%–145%), toggle my label, or hide me anytime from right here.',
                targetSelector: '[data-odee-target="odee-size-adjuster"], [data-odee-target="settings-odee-toggle"], [data-odee-target="settings-odee-card"]',
              },
            ]
          : [
              {
                mood: 'thinking',
                title: 'Split or join top bar',
                body: 'Turn Top Bar Hourly Quotes off to smoothly split the desktop top nav bar into two corner pills, or keep quotes joined.',
                targetSelector: '[data-odee-target="settings-quotes-toggle"], [data-odee-target="settings-themes-card"]',
              },
              {
                mood: 'happy',
                title: 'Show, resize or hide Odee',
                body: 'Toggle me on or off anytime right here, or resize my floating orb inside Odee Settings.',
                targetSelector: '[data-odee-target="odee-size-adjuster"], [data-odee-target="settings-odee-toggle"], [data-odee-target="settings-odee-card"]',
              },
            ]),
      ],
    },
  ];
}

/* ── 1-Tap Quick Help Prompts ─────────────────────────────── */
const AUTH_QUICK_PROMPTS = [
  {
    id: 'reset-pw',
    label: 'Reset password',
    mood: 'curious',
    reply: 'Tap "Forgot password?" inside the Password box, enter your email, and check both your Inbox and Spam folders.',
    actionLabel: 'Go to Sign In',
    actionPath: '/login',
  },
  {
    id: 'create-acc',
    label: 'Make an account',
    mood: 'happy',
    reply: 'Pick Create Account and enter a password with 6+ characters, or sign up in one tap with Google.',
    actionLabel: 'Go to Sign Up',
    actionPath: '/signup',
  },
  {
    id: 'auth-themes',
    label: 'Try themes now',
    mood: 'excited',
    reply: 'Change themes anytime using the color dots or by typing a command like "Change theme to Sky Mint" below!',
    actionLabel: 'Focus Command Box',
    actionType: 'focusAiInput',
  },
  {
    id: 'landing-tour',
    label: 'See app preview',
    mood: 'wink',
    reply: 'Want a quick peek at Home, Notes, Calendar, and Fun Zone first? Visit the Landing page.',
    actionLabel: 'Open Landing',
    actionPath: '/landing',
  },
];

function getWorkspaceQuickPrompts(isMobile) {
  return [
    isMobile
      ? {
          id: 'mobile-swipes',
          label: 'Swipe gestures on phone',
          mood: 'excited',
          reply: 'Swipe left or right across Home, Tasks, Planner & Notes—or glide your finger on the bottom dock! Swipe down on More or Odee to close, and swipe left/right on startup tips to dismiss.',
          actionLabel: 'Go to Tasks',
          actionPath: '/tasks',
        }
      : {
          id: 'shortcuts',
          label: 'Keyboard shortcuts',
          mood: 'wink',
          reply: 'Press Ctrl+K to open Search anywhere. When not typing, press "g" then d (Home), t (Tasks), n (Notes), c (Calendar), or s (Settings).',
          actionLabel: 'Open Search',
          actionType: 'openSearch',
        },
    isMobile
      ? {
          id: 'mobile-hub',
          label: 'Where are Settings & Games?',
          mood: 'wink',
          reply: 'On phones, tap More at the bottom-right to open Settings, Themes, or Fun Zone—and swipe down anytime to tuck the More menu away.',
          actionLabel: 'Open Settings',
          actionPath: '/settings',
        }
      : {
          id: 'splitnav',
          label: 'Split or join top bar',
          mood: 'curious',
          reply: 'Turning off Top Bar Quotes splits the desktop top bar into two neat corner bubbles. Click below to toggle it live!',
          actionLabel: 'Toggle Quotes',
          actionType: 'toggleQuotes',
        },
    isMobile
      ? {
          id: 'fun-break',
          label: '3 Arcade Games',
          mood: 'excited',
          reply: 'Open Fun Zone from More to play Zen Bubble Pop, trace One-Stroke Path with your finger, or repeat sound melodies in Echo Grid!',
          actionLabel: 'Open Fun Zone',
          actionPath: '/fun-zone',
        }
      : {
          id: 'kanban-board',
          label: 'List vs Kanban board',
          mood: 'curious',
          reply: 'On laptops, click the Board toggle on Tasks to drag cards across To Do, In Progress, and Done Kanban columns.',
          actionLabel: 'Go to Tasks',
          actionPath: '/tasks',
        },
    {
      id: 'checklists',
      label: 'Note checklists',
      mood: 'thinking',
      reply: 'Type "- [ ] Buy milk" inside any note (or tap Checklist in Templates) to get real checkboxes right on your Note Card!',
      actionLabel: 'Go to Notes',
      actionPath: '/notes',
    },
    {
      id: 'themes',
      label: 'Themes & Dark Mode',
      mood: 'excited',
      reply: 'Pick Sky Mint, Peach Bloom, Cotton Candy, Sunny Citrus, Matcha Frost, Pearl Rose, or Aurora Ice—then flip Dark Mode on or off to match your mood!',
      actionLabel: 'Browse Themes',
      actionPath: '/settings/appearance',
    },
  ];
}

const MOOD_LIST = ['happy', 'excited', 'thinking', 'curious', 'wink', 'sleepy'];

let odeeAudioCtx = null;

function ensureOdeeAudioCtx() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!odeeAudioCtx) odeeAudioCtx = new AudioCtx();
    return odeeAudioCtx;
  } catch {
    return null;
  }
}

function playOdeeMoodSound(mood, soundEnabled = true) {
  if (!soundEnabled) return;
  try {
    const ctx = ensureOdeeAudioCtx();
    if (!ctx) return;

    const triggerSequence = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;

      const playTone = (freqStart, freqEnd, startOffset, duration, type = 'sine', peak = 0.095) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now + startOffset);
        if (freqEnd && freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(freqEnd, now + startOffset + duration * 0.85);
        }
        gain.gain.setValueAtTime(0.001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(peak, now + startOffset + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.025);
      };

      switch (mood) {
        case 'excited':
          // Bubbly sparkling triad bounce matching wide "^ ◡ ^" excited eyes
          playTone(587.33, 587.33, 0, 0.09, 'triangle', 0.1);
          playTone(739.99, 739.99, 0.075, 0.09, 'triangle', 0.1);
          playTone(880.0, 880.0, 0.15, 0.1, 'triangle', 0.105);
          playTone(1174.66, 1190, 0.225, 0.19, 'sine', 0.11);
          break;
        case 'wink':
          // Cheeky playful pitch-up chirp matching "> ◡ •" wink
          playTone(698.46, 1174.66, 0, 0.12, 'sine', 0.1);
          playTone(1318.51, 1318.51, 0.1, 0.12, 'triangle', 0.09);
          break;
        case 'curious':
          // Questioning upward inflection ("hmm?") matching wide "o _ O" look
          playTone(415.3, 659.25, 0, 0.19, 'sine', 0.095);
          playTone(698.46, 740, 0.16, 0.12, 'sine', 0.075);
          break;
        case 'thinking':
          // Soft contemplative marimba-like pulse matching wavy "~" mouth
          playTone(349.23, 349.23, 0, 0.11, 'sine', 0.07);
          playTone(392.0, 392.0, 0.11, 0.11, 'sine', 0.075);
          playTone(349.23, 349.23, 0.22, 0.14, 'sine', 0.065);
          break;
        case 'sleepy':
          // Gentle descending drowsy sigh matching "- _ -" eyes
          playTone(349.23, 246.94, 0, 0.34, 'sine', 0.065);
          break;
        case 'happy':
        default:
          // Warm friendly welcome chord matching cheerful "• ◡ •" smile
          playTone(523.25, 523.25, 0, 0.11, 'sine', 0.095);
          playTone(659.25, 659.25, 0.085, 0.12, 'sine', 0.1);
          playTone(783.99, 783.99, 0.17, 0.18, 'triangle', 0.095);
          break;
      }
    };

    if (ctx.state === 'running') {
      triggerSequence();
    } else if (ctx.state === 'suspended') {
      ctx.resume().then(triggerSequence).catch(() => {});
    }
  } catch {
    // ignore audio errors
  }
}
const MOOD_LABELS = {
  happy: 'Cheerful',
  excited: 'Excited',
  thinking: 'Thinking',
  curious: 'Curious',
  wink: 'Playful',
  sleepy: 'Chill',
};

/* ── Odee Living Orb + Dynamic Faces (ChatGPT-Dots Inspired) ── */
export function OdeeAvatar({ mood = 'happy', size = 'md', scale = 1, active = false, themeId = 'sky-mint' }) {
  const orbWrapRef = useRef(null);
  const palette = getOdeeTheme(themeId);
  const safeScale = Math.min(1.45, Math.max(0.75, Number(scale) || 1));
  const useCustomPx = Math.abs(safeScale - 1) > 0.01;
  const basePx = size === 'sm' ? 40 : size === 'lg' ? 76 : 60;
  const scaledPx = Math.round(basePx * safeScale);
  const dim =
    size === 'sm'
      ? 'h-10 w-10'
      : size === 'lg'
      ? 'h-[68px] w-[68px] sm:h-20 sm:w-20'
      : 'h-14 w-14 sm:h-16 sm:w-16';
  const dotOrbSize = size === 'sm' ? 'inset-[-5px]' : size === 'lg' ? 'inset-[-8px]' : 'inset-[-7px]';
  const isBusy = mood === 'thinking' || mood === 'excited' || active;

  // Smooth real-time cursor eye & face tracking (zero React re-renders)
  useEffect(() => {
    const el = orbWrapRef.current;
    if (!el) return;
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    function updateGaze(clientX, clientY) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const maxShift = 2.9;
      const strength = Math.min(1, dist / 120);
      const angle = Math.atan2(dy, dx);
      const gx = dist > 1 ? Math.cos(angle) * maxShift * strength : 0;
      const gy = dist > 1 ? Math.sin(angle) * maxShift * strength : 0;
      el.style.setProperty('--odee-gx', `${gx.toFixed(2)}px`);
      el.style.setProperty('--odee-gy', `${gy.toFixed(2)}px`);
      el.style.setProperty('--odee-px', `${(gx * 0.45).toFixed(2)}px`);
      el.style.setProperty('--odee-py', `${(gy * 0.45).toFixed(2)}px`);
      el.style.setProperty('--odee-mx', `${(gx * 0.42).toFixed(2)}px`);
      el.style.setProperty('--odee-my', `${(gy * 0.42).toFixed(2)}px`);
    }

    function resetGaze() {
      el.style.setProperty('--odee-gx', '0px');
      el.style.setProperty('--odee-gy', '0px');
      el.style.setProperty('--odee-px', '0px');
      el.style.setProperty('--odee-py', '0px');
      el.style.setProperty('--odee-mx', '0px');
      el.style.setProperty('--odee-my', '0px');
    }

    function onMove(e) {
      lastX = e.clientX;
      lastY = e.clientY;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateGaze(lastX, lastY);
      });
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('blur', resetGaze);
    document.addEventListener('mouseleave', resetGaze);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('blur', resetGaze);
      document.removeEventListener('mouseleave', resetGaze);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const eyeShiftStyle = {
    transform: 'translate(var(--odee-gx, 0px), var(--odee-gy, 0px))',
    transition: 'transform 85ms ease-out',
  };
  const glintShiftStyle = {
    transform: 'translate(var(--odee-px, 0px), var(--odee-py, 0px))',
    transition: 'transform 70ms ease-out',
  };
  const lowerFaceShiftStyle = {
    transform: 'translate(var(--odee-mx, 0px), var(--odee-my, 0px))',
    transition: 'transform 110ms ease-out',
  };

  return (
    <div
      ref={orbWrapRef}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${useCustomPx ? '' : dim}`}
      style={useCustomPx ? { width: `${scaledPx}px`, height: `${scaledPx}px` } : undefined}
    >
      {/* ChatGPT-inspired orbiting energy dots ring */}
      <div
        className={`absolute ${dotOrbSize} pointer-events-none ${
          isBusy ? 'animate-odee-orbit-fast' : 'animate-odee-orbit'
        }`}
      >
        <span
          className="absolute top-0 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full shadow-sm"
          style={{
            background: palette.dotColor,
            boxShadow: `0 0 8px ${palette.glow}`,
          }}
        />
        <span
          className="absolute bottom-1 right-0 h-1.5 w-1.5 rounded-full opacity-95"
          style={{ background: '#ffffff', boxShadow: `0 0 6px ${palette.glow}` }}
        />
        <span
          className="absolute bottom-1 left-0 h-1.5 w-1.5 rounded-full opacity-85"
          style={{ background: palette.swatch[1] }}
        />
      </div>

      {/* Soft Outer Ambient Halo */}
      <div
        className="absolute inset-0 rounded-full blur-md opacity-70 pointer-events-none"
        style={{ background: palette.gradient }}
      />

      {/* Morphing Bright Light-Palette Liquid Core */}
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden border border-white/75 animate-odee-morph shadow-lg transition-transform duration-200"
        style={{
          background: palette.gradient,
          boxShadow: `0 8px 24px ${palette.glow}, inset 0 2px 8px rgba(255,255,255,0.75)`,
        }}
      >
        {/* Top glossy highlight */}
        <div
          className="absolute -top-1 inset-x-2 h-3 rounded-full opacity-60 pointer-events-none"
          style={{ background: 'linear-gradient(180deg, #ffffff, transparent)' }}
        />

        {/* Expressive High-Contrast Dynamic SVG Face */}
        <svg
          viewBox="0 0 48 48"
          className="w-[74%] h-[74%] relative z-10 overflow-visible"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Left & Right Eyes by Mood (Tracks Cursor Smoothly) */}
          <g style={eyeShiftStyle}>
            {mood === 'excited' && (
              <>
                <path d="M12 22 Q16 15 20 22" stroke={palette.ink} strokeWidth="3.2" strokeLinecap="round" />
                <path d="M28 22 Q32 15 36 22" stroke={palette.ink} strokeWidth="3.2" strokeLinecap="round" />
              </>
            )}

            {mood === 'wink' && (
              <>
                <path d="M12 18 L19 21 L12 24" stroke={palette.ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <g className="animate-odee-blink">
                  <ellipse cx="32.5" cy="20.5" rx="3.2" ry="4.4" fill={palette.ink} />
                  <g style={glintShiftStyle}>
                    <circle cx="33.2" cy="19.2" r="1.2" fill="#ffffff" />
                  </g>
                </g>
              </>
            )}

            {mood === 'sleepy' && (
              <>
                <path d="M11.5 22 Q16 24.5 20.5 22" stroke={palette.ink} strokeWidth="2.8" strokeLinecap="round" />
                <path d="M27.5 22 Q32 24.5 36.5 22" stroke={palette.ink} strokeWidth="2.8" strokeLinecap="round" />
              </>
            )}

            {mood === 'thinking' && (
              <g className="animate-odee-blink">
                <ellipse cx="16.2" cy="18.5" rx="2.9" ry="3.8" fill={palette.ink} />
                <ellipse cx="32.8" cy="18.5" rx="2.9" ry="3.8" fill={palette.ink} />
                <g style={glintShiftStyle}>
                  <circle cx="17.1" cy="17.3" r="1.1" fill="#ffffff" />
                  <circle cx="33.7" cy="17.3" r="1.1" fill="#ffffff" />
                </g>
              </g>
            )}

            {mood === 'curious' && (
              <g className="animate-odee-blink">
                <ellipse cx="15.5" cy="20.5" rx="2.8" ry="3.6" fill={palette.ink} />
                <ellipse cx="32.5" cy="19.5" rx="3.7" ry="4.8" fill={palette.ink} />
                <g style={glintShiftStyle}>
                  <circle cx="16.1" cy="19.4" r="1.1" fill="#ffffff" />
                  <circle cx="33.2" cy="18.2" r="1.3" fill="#ffffff" />
                </g>
              </g>
            )}

            {mood === 'happy' && (
              <g className="animate-odee-blink">
                <ellipse cx="15.5" cy="20" rx="3" ry="4.4" fill={palette.ink} />
                <ellipse cx="32.5" cy="20" rx="3" ry="4.4" fill={palette.ink} />
                <g style={glintShiftStyle}>
                  <circle cx="16.2" cy="18.6" r="1.2" fill="#ffffff" />
                  <circle cx="33.2" cy="18.6" r="1.2" fill="#ffffff" />
                </g>
              </g>
            )}
          </g>

          {/* Subtle Spherical Parallax on Cheeks & Mouth */}
          <g style={lowerFaceShiftStyle}>
            {(mood === 'happy' || mood === 'excited' || mood === 'wink') && (
              <>
                <circle cx="10.5" cy="26.5" r="2.4" fill={palette.cheek} />
                <circle cx="37.5" cy="26.5" r="2.4" fill={palette.cheek} />
              </>
            )}

            {mood === 'happy' && (
              <path d="M18 29.5 Q24 35.5 30 29.5" stroke={palette.ink} strokeWidth="2.8" strokeLinecap="round" />
            )}
            {mood === 'excited' && (
              <path
                d="M17 28.5 Q24 38 31 28.5 Z"
                fill={palette.ink}
                stroke={palette.ink}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            )}
            {mood === 'wink' && (
              <path d="M19 30 Q25.5 34.5 31 28.5" stroke={palette.ink} strokeWidth="2.8" strokeLinecap="round" />
            )}
            {mood === 'thinking' && (
              <path d="M20 31.5 Q23 29.5 25.5 31.5 T30 30.5" stroke={palette.ink} strokeWidth="2.5" strokeLinecap="round" />
            )}
            {mood === 'curious' && (
              <ellipse cx="24" cy="31" rx="2.6" ry="3.2" fill={palette.ink} />
            )}
            {mood === 'sleepy' && (
              <path d="M20.5 30.5 Q24 32 27.5 30.5" stroke={palette.ink} strokeWidth="2.4" strokeLinecap="round" />
            )}
          </g>
        </svg>
      </div>

      {/* Mood micro-badge when sleeping */}
      {mood === 'sleepy' && (
        <span
          className="absolute -top-1.5 -right-1 text-[9px] font-black px-1 rounded-lg shadow-xs"
          style={{
            background: 'var(--bg-card-solid)',
            color: palette.dotColor,
            border: '1px solid var(--border-card)',
          }}
        >
          z
        </span>
      )}
    </div>
  );
}

const ODEE_POS_KEY = 'onedesk_odee_pos';
const ODEE_WELCOME_KEY = 'onedesk_odee_welcomed_v1';
const ODEE_MOBILE_TAG_SEEN_KEY = 'onedesk_odee_opened_mobile_v1';

function hasSeenOdeeWelcome() {
  try {
    return localStorage.getItem(ODEE_WELCOME_KEY) === '1';
  } catch {
    return false;
  }
}

function markOdeeWelcomed() {
  try {
    localStorage.setItem(ODEE_WELCOME_KEY, '1');
  } catch {}
}

function hasOpenedOdeeOnMobile() {
  try {
    return localStorage.getItem(ODEE_MOBILE_TAG_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markOdeeMobileOpened() {
  try {
    localStorage.setItem(ODEE_MOBILE_TAG_SEEN_KEY, '1');
  } catch {}
}

function getPosStorageKey(w) {
  return w < 768 ? 'onedesk_odee_pos_mobile' : 'onedesk_odee_pos_desktop';
}

function getDefaultPos(w, h, isAuth = false) {
  const vw = typeof w === 'number' ? w : typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof h === 'number' ? h : typeof window !== 'undefined' ? window.innerHeight : 800;
  const isMobile = vw < 768;
  if (isAuth && isMobile) {
    return { x: Math.max(12, vw - 70), y: 66 };
  }
  return isMobile
    ? { x: Math.max(12, vw - 76), y: Math.max(76, vh - 152) }
    : { x: 20, y: Math.max(80, vh - 92) };
}

function getOdeeBounds(w, h, orbFootprint = null) {
  const vw = typeof w === 'number' ? w : typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof h === 'number' ? h : typeof window !== 'undefined' ? window.innerHeight : 800;
  const isMobile = vw < 768;
  const footprint = orbFootprint ?? (isMobile ? 64 : 72);
  const minX = 10;
  const maxX = Math.max(10, vw - footprint - 10);
  const minY = isMobile ? 64 : 16;
  const maxY = Math.max(minY, vh - footprint - (isMobile ? 84 : 16));
  return { minX, maxX, minY, maxY };
}

function clampPos(x, y, w, h, orbFootprint = null) {
  const { minX, maxX, minY, maxY } = getOdeeBounds(w, h, orbFootprint);
  return {
    x: Math.round(Math.min(Math.max(minX, x), maxX)),
    y: Math.round(Math.min(Math.max(minY, y), maxY)),
  };
}

function loadSavedPos(w, h, isAuth = false) {
  try {
    const key = getPosStorageKey(w);
    const saved = localStorage.getItem(key) || localStorage.getItem(ODEE_POS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
        return clampPos(parsed.x, parsed.y, w, h);
      }
    }
  } catch {}
  return getDefaultPos(w, h, isAuth);
}

export default function OdeeBuddy() {
  const { settings, updateSetting, toggleSetting, playChime } = useSettings();
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const data = useOptionalData();
  const isAuthenticated = Boolean(data);
  const {
    tasks = [],
    notes = [],
    events = [],
    addTask = null,
    addNote = null,
    addEvent = null,
    setTaskStatus = null,
  } = data || {};
  const location = useLocation();
  const navigate = useNavigate();

  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';

  const [open, setOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [tutorialActive, setTutorialActive] = useState(false);
  const [tourIdx, setTourIdx] = useState(0);
  const [mobileDock, setMobileDock] = useState(null); // 'top' | 'bottom' | null (smart mobile avoidance)
  const [tab, setTab] = useState('guide'); // 'guide' | 'assistant'
  const [stepIdx, setStepIdx] = useState(0);
  const [activePrompt, setActivePrompt] = useState(null);
  const [manualMood, setManualMood] = useState(null);
  const [greetingBubble, setGreetingBubble] = useState(null); // { kicker, text, mood }
  const [mobileTagDismissed, setMobileTagDismissed] = useState(() => hasOpenedOdeeOnMobile());
  const greetedRunKeyRef = useRef(null);
  const greetingTimersRef = useRef([]);
  const greetingLatestRef = useRef({
    buddyName: 'Odee',
    soundEnabled: true,
  });
  const rootRef = useRef(null);
  const orbRef = useRef(null);
  const cardRef = useRef(null);
  const sheetBackdropRef = useRef(null);
  const sheetBodyRef = useRef(null);
  const sheetHandlePillRef = useRef(null);
  const sheetGestureRef = useRef({
    down: false,
    dragging: false,
    fromBody: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastY: 0,
    dy: 0,
    startTime: 0,
  });
  const sheetCloseTimerRef = useRef(null);
  const tourNavTargetRef = useRef(null);
  const modeTabsRef = useRef(null);
  const tipSwipeRef = useRef({ down: false, locked: null, startX: 0, startY: 0, dx: 0, startTime: 0 });
  const [tipDragDx, setTipDragDx] = useState(0);
  const [isTipSwiping, setIsTipSwiping] = useState(false);
  const [hovered, setHovered] = useState(false);

  // AI Assistant Chat State
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState([]);
  const [aiBusy, setAiBusy] = useState(false);
  const aiInputRef = useRef(null);
  const aiEndRef = useRef(null);
  const aiInteractionIdRef = useRef(null);

  const buddyName = (settings?.odeeName || '').trim() || 'Odee';
  const buddyThemeId = settings?.odeeTheme || 'sky-mint';
  const buddyPalette = getOdeeTheme(buddyThemeId);
  const odeeScale = Math.min(1.45, Math.max(0.75, (Number(settings?.odeeScale) || 100) / 100));

  useEffect(() => {
    greetingLatestRef.current = {
      buddyName,
      soundEnabled: settings?.soundEffects !== false,
    };
  }, [buddyName, settings?.soundEffects]);

  // Unlock AudioContext on user gesture so Odee's mood sounds can play cleanly
  useEffect(() => {
    function unlockAudio() {
      const ctx = ensureOdeeAudioCtx();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    }
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Cleanup greeting & sheet close timers on unmount only
  useEffect(() => {
    return () => {
      greetingTimersRef.current.forEach((id) => clearTimeout(id));
      greetingTimersRef.current = [];
      if (sheetCloseTimerRef.current) clearTimeout(sheetCloseTimerRef.current);
    };
  }, []);

  const authUid = user?.id || user?.uid || '';
  const authRawName = (user?.name || user?.displayName || user?.email?.split('@')[0] || 'friend').trim();
  const authCreatedAt = user?.createdAt || user?.metadata?.creationTime || '';
  const authLastSignInAt = user?.lastSignInAt || user?.metadata?.lastSignInTime || '';
  const authIsFresh = Boolean(
    user?.isFreshAccount ||
      (authCreatedAt && authLastSignInAt && Math.abs(Date.parse(authLastSignInAt) - Date.parse(authCreatedAt)) < 120000)
  );

  // Cloud greeting sequence for new vs existing authenticated users
  useEffect(() => {
    greetingTimersRef.current.forEach((id) => clearTimeout(id));
    greetingTimersRef.current = [];

    if (!isAuthenticated || !authUid) {
      greetedRunKeyRef.current = null;
      return;
    }

    const greetedKey = `onedesk_odee_greeted_${authUid}`;
    let hasGreetedBefore = false;
    try {
      hasGreetedBefore = localStorage.getItem(greetedKey) === '1';
    } catch {
      // ignore storage errors
    }

    const isNewUser = !hasGreetedBefore && authIsFresh;
    const firstName = authRawName.split(/\s+/)[0] || 'friend';
    const runKey = `${authUid}:${isNewUser ? `new:${firstName}` : 'existing'}`;

    if (greetedRunKeyRef.current === runKey) return;

    const currentBuddyName = greetingLatestRef.current.buddyName || 'Odee';

    const steps = isNewUser
      ? [
          { kicker: 'Hi there!', text: `Hello ${firstName}!`, mood: 'excited', delay: 280 },
          { kicker: 'Welcome', text: 'Welcome to OneDesk!', mood: 'happy', delay: 2680 },
          { kicker: currentBuddyName, text: `I'm ${currentBuddyName}`, mood: 'wink', delay: 5180 },
          { kicker: 'Ready', text: 'Ask me anything', mood: 'curious', delay: 7580 },
        ]
      : [
          { kicker: 'Hey!', text: 'Welcome back!', mood: 'happy', delay: 280 },
          { kicker: currentBuddyName, text: `I'm ${currentBuddyName}`, mood: 'wink', delay: 2580 },
          { kicker: 'Ready', text: 'Ask me anything', mood: 'excited', delay: 4980 },
        ];

    const timers = steps.map((step, idx) =>
      setTimeout(() => {
        if (idx === 0) {
          greetedRunKeyRef.current = runKey;
          try {
            localStorage.setItem(greetedKey, '1');
          } catch {
            // ignore storage errors
          }
        }
        setGreetingBubble({
          uid: authUid,
          kicker: step.kicker,
          text: step.text,
          mood: step.mood,
        });
        playOdeeMoodSound(step.mood, greetingLatestRef.current.soundEnabled);
      }, step.delay)
    );

    const endTimer = setTimeout(() => {
      setGreetingBubble(null);
    }, steps[steps.length - 1].delay + 3800);

    greetingTimersRef.current = [...timers, endTimer];

    return () => {
      greetingTimersRef.current.forEach((id) => clearTimeout(id));
      greetingTimersRef.current = [];
    };
  }, [isAuthenticated, authUid, authRawName, authIsFresh]);

  useEffect(() => {
    if (tab === 'assistant' && open) {
      const t = setTimeout(() => {
        aiEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return () => clearTimeout(t);
    }
  }, [tab, open, aiMessages.length]);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const [pos, setPos] = useState(() => loadSavedPos(viewport.w, viewport.h, !isAuthenticated));
  const wasMobileRef = useRef(viewport.w < 768);

  const [isDragging, setIsDragging] = useState(false);
  const [hasMovedDrag, setHasMovedDrag] = useState(false);
  const [isThrowing, setIsThrowing] = useState(false);
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });
  const velocitySamplesRef = useRef([]);
  const throwRafRef = useRef(null);
  const justDraggedRef = useRef(false);
  const latestPosRef = useRef(pos);
  const orbFootprintRef = useRef(viewport.w < 640 ? 64 : 72);
  const openStateRef = useRef(open);
  const playChimeRef = useRef(playChime);

  useEffect(() => {
    latestPosRef.current = pos;
  }, [pos]);

  useEffect(() => {
    openStateRef.current = open;
  }, [open]);

  useEffect(() => {
    playChimeRef.current = playChime;
  }, [playChime]);

  useEffect(() => {
    const base = viewport.w < 640 ? 64 : 72;
    orbFootprintRef.current = Math.round(base * odeeScale);
  }, [viewport.w, odeeScale]);

  const cancelThrowPhysics = useCallback((commitCurrentPos = true) => {
    if (throwRafRef.current) {
      cancelAnimationFrame(throwRafRef.current);
      throwRafRef.current = null;
    }
    if (orbRef.current) {
      orbRef.current.style.transform = '';
    }
    setIsThrowing(false);
    if (commitCurrentPos && rootRef.current) {
      const committed = clampPos(
        latestPosRef.current.x,
        latestPosRef.current.y,
        window.innerWidth,
        window.innerHeight,
        orbFootprintRef.current
      );
      latestPosRef.current = committed;
      setPos(committed);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (throwRafRef.current) cancelAnimationFrame(throwRafRef.current);
    };
  }, []);

  const visible = settings?.showOdee !== false;

  // Keep Odee viewport state updated without overwriting user's resting pos on temporary resizes (e.g. mobile keyboard)
  useEffect(() => {
    function onResize() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nowMobile = vw < 768;
      setViewport({ w: vw, h: vh });
      if (nowMobile !== wasMobileRef.current) {
        wasMobileRef.current = nowMobile;
        setPos(loadSavedPos(vw, vh, !isAuthenticated));
      }
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isAuthenticated]);

  // Drag move & drop lifecycle (mouse + touch) with throw & bounce physics
  useEffect(() => {
    if (!isDragging) return;

    function onPointerMove(e) {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (!dragRef.current.moved && Math.hypot(dx, dy) > 6) {
        dragRef.current.moved = true;
        setHasMovedDrag(true);
      }
      if (dragRef.current.moved) {
        const next = clampPos(
          dragRef.current.originX + dx,
          dragRef.current.originY + dy,
          window.innerWidth,
          window.innerHeight,
          orbFootprintRef.current
        );
        latestPosRef.current = next;
        setPos(next);

        const now = performance.now();
        const samples = velocitySamplesRef.current;
        samples.push({ x: e.clientX, y: e.clientY, t: now });
        while (samples.length > 6 || (samples.length > 1 && now - samples[0].t > 110)) {
          samples.shift();
        }
      }
    }

    function onPointerUp() {
      const wasMoved = dragRef.current.moved;
      if (wasMoved) {
        justDraggedRef.current = true;
        setTimeout(() => {
          justDraggedRef.current = false;
        }, 80);
      }

      const now = performance.now();
      const samples = velocitySamplesRef.current.filter((s) => now - s.t <= 95);
      let vx = 0;
      let vy = 0;
      if (samples.length >= 2) {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dtSec = (last.t - first.t) / 1000;
        if (dtSec >= 0.008) {
          vx = (last.x - first.x) / dtSec;
          vy = (last.y - first.y) / dtSec;
        }
      }
      velocitySamplesRef.current = [];

      const maxSpeed = 2600;
      const speed = Math.hypot(vx, vy);
      if (speed > maxSpeed) {
        const ratio = maxSpeed / speed;
        vx *= ratio;
        vy *= ratio;
      }

      const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      const shouldThrow = wasMoved && !openStateRef.current && !reducedMotion && Math.hypot(vx, vy) >= 165;

      dragRef.current.active = false;
      dragRef.current.moved = false;
      setIsDragging(false);
      setHasMovedDrag(false);

      if (!shouldThrow) {
        if (wasMoved) {
          try {
            const key = getPosStorageKey(window.innerWidth);
            localStorage.setItem(key, JSON.stringify(latestPosRef.current));
          } catch {}
        }
        return;
      }

      // Elastic wall-bounce fling simulation
      setIsThrowing(true);
      let x = latestPosRef.current.x;
      let y = latestPosRef.current.y;
      let squashX = 1;
      let squashY = 1;
      let lastTs = performance.now();
      let lastSoundAt = 0;
      const restitution = 0.8;

      const stepPhysics = (ts) => {
        const dt = Math.min(0.032, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;

        const damping = Math.exp(-2.1 * dt);
        vx *= damping;
        vy *= damping;
        x += vx * dt;
        y += vy * dt;

        const { minX, maxX, minY, maxY } = getOdeeBounds(
          window.innerWidth,
          window.innerHeight,
          orbFootprintRef.current
        );
        let hitWall = false;

        if (x < minX) {
          x = minX;
          vx = Math.abs(vx) * restitution;
          squashX = 0.72;
          squashY = 1.28;
          hitWall = true;
        } else if (x > maxX) {
          x = maxX;
          vx = -Math.abs(vx) * restitution;
          squashX = 0.72;
          squashY = 1.28;
          hitWall = true;
        }

        if (y < minY) {
          y = minY;
          vy = Math.abs(vy) * restitution;
          squashX = 1.28;
          squashY = 0.72;
          hitWall = true;
        } else if (y > maxY) {
          y = maxY;
          vy = -Math.abs(vy) * restitution;
          squashX = 1.28;
          squashY = 0.72;
          hitWall = true;
        }

        const currentSpeed = Math.hypot(vx, vy);
        if (hitWall && currentSpeed > 160 && ts - lastSoundAt > 90) {
          playChimeRef.current?.('pop');
          lastSoundAt = ts;
        }

        const recover = Math.min(1, dt * 15);
        squashX += (1 - squashX) * recover;
        squashY += (1 - squashY) * recover;
        const tilt = Math.max(-18, Math.min(18, vx * 0.011));

        latestPosRef.current = { x: Math.round(x), y: Math.round(y) };
        if (rootRef.current) {
          rootRef.current.style.left = `${x.toFixed(1)}px`;
          rootRef.current.style.top = `${y.toFixed(1)}px`;
        }
        if (orbRef.current) {
          orbRef.current.style.transform = `rotate(${tilt.toFixed(1)}deg) scale(${squashX.toFixed(3)}, ${squashY.toFixed(3)})`;
        }

        if (currentSpeed < 30 && Math.abs(squashX - 1) < 0.015 && Math.abs(squashY - 1) < 0.015) {
          throwRafRef.current = null;
          const settled = clampPos(x, y, window.innerWidth, window.innerHeight, orbFootprintRef.current);
          latestPosRef.current = settled;
          if (rootRef.current) {
            rootRef.current.style.left = `${settled.x}px`;
            rootRef.current.style.top = `${settled.y}px`;
          }
          if (orbRef.current) {
            orbRef.current.style.transform = '';
          }
          try {
            const key = getPosStorageKey(window.innerWidth);
            localStorage.setItem(key, JSON.stringify(settled));
          } catch {}
          setPos(settled);
          setIsThrowing(false);
          return;
        }

        throwRafRef.current = requestAnimationFrame(stepPhysics);
      };

      throwRafRef.current = requestAnimationFrame(stepPhysics);
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [isDragging]);

  const startDrag = useCallback((e) => {
    if (e.button !== undefined && e.button !== 0) return;
    // Do not hijack button clicks inside card controls
    if (e.target.closest('button[data-no-drag="true"]')) return;
    if (throwRafRef.current) {
      cancelThrowPhysics(true);
    }
    velocitySamplesRef.current = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: latestPosRef.current.x,
      originY: latestPosRef.current.y,
    };
    setIsDragging(true);
  }, [cancelThrowPhysics]);

  const isMobileScreen = viewport.w < 768;
  const isTabletLayout = viewport.w < 1024;
  const isTouchPlatform =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || navigator.maxTouchPoints > 0);

  // Build platform & viewport-accurate guides (Desktop vs Mobile / Touch)
  const routeGuides = useMemo(
    () => buildRouteGuides({ isMobile: isMobileScreen, isTabletLayout, isTouch: isTouchPlatform }),
    [isMobileScreen, isTabletLayout, isTouchPlatform]
  );

  // Match active guide based on route
  const guide = useMemo(() => {
    return routeGuides.find((g) => g.match(location.pathname)) || routeGuides[0];
  }, [routeGuides, location.pathname]);

  // Continuous whole-site tour list tailored to the current screen & platform
  const fullTourSteps = useMemo(() => {
    return routeGuides
      .filter((g) => (isAuthenticated ? !g.isAuth : Boolean(g.isAuth)))
      .flatMap((g) =>
        g.steps.map((s) => ({
          ...s,
          route: g.route,
          areaLabel: g.areaLabel,
        }))
      );
  }, [routeGuides, isAuthenticated]);

  // Keep indices safe if viewport switches between desktop & mobile mid-tour
  const safeStepIdx = stepIdx < guide.steps.length ? stepIdx : 0;
  const safeTourIdx = Math.min(tourIdx, Math.max(0, fullTourSteps.length - 1));

  // Keep tour alive when navigating automatically via Tour Next/Prev; reset if user leaves manually
  useEffect(() => {
    if (tourNavTargetRef.current === location.pathname) {
      tourNavTargetRef.current = null;
      return;
    }
    tourNavTargetRef.current = null;
    setStepIdx(0);
    setActivePrompt(null);
    setManualMood(null);
    setTutorialActive(false);
  }, [location.pathname]);

  const dismissGreetingCloud = useCallback(() => {
    greetingTimersRef.current.forEach((id) => clearTimeout(id));
    greetingTimersRef.current = [];
    setGreetingBubble(null);
  }, []);

  const recordMobileOpenedOnce = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      markOdeeMobileOpened();
      setMobileTagDismissed(true);
    }
  }, []);

  // Allow Ctrl+K Search or Settings to summon, reset, or replay Odee welcome via window events
  useEffect(() => {
    function onSummon() {
      if (settings?.showOdee === false) {
        updateSetting?.('showOdee', true);
      }
      dismissGreetingCloud();
      recordMobileOpenedOnce();
      if (!hasSeenOdeeWelcome()) {
        setWelcomeOpen(true);
      } else {
        setOpen(true);
        setManualMood('excited');
      }
      if (playChime) playChime('pop');
    }
    function onOpenWelcome() {
      if (settings?.showOdee === false) {
        updateSetting?.('showOdee', true);
      }
      dismissGreetingCloud();
      recordMobileOpenedOnce();
      setOpen(false);
      setTutorialActive(false);
      setWelcomeOpen(true);
      if (playChime) playChime('pop');
    }
    function onResetPos() {
      try {
        localStorage.removeItem('onedesk_odee_pos');
        localStorage.removeItem('onedesk_odee_pos_mobile');
        localStorage.removeItem('onedesk_odee_pos_desktop');
      } catch {}
      const def = getDefaultPos(window.innerWidth, window.innerHeight);
      setPos(def);
      setManualMood('excited');
      if (playChime) playChime('pop');
    }
    window.addEventListener('onedesk:open-odee', onSummon);
    window.addEventListener('onedesk:open-odee-welcome', onOpenWelcome);
    window.addEventListener('onedesk:reset-odee-pos', onResetPos);
    return () => {
      window.removeEventListener('onedesk:open-odee', onSummon);
      window.removeEventListener('onedesk:open-odee-welcome', onOpenWelcome);
      window.removeEventListener('onedesk:reset-odee-pos', onResetPos);
    };
  }, [settings?.showOdee, updateSetting, playChime, dismissGreetingCloud, recordMobileOpenedOnce]);

  const isTutorialCloud = Boolean(open && tab === 'guide' && tutorialActive);

  function closeOdee() {
    if (sheetCloseTimerRef.current) {
      clearTimeout(sheetCloseTimerRef.current);
      sheetCloseTimerRef.current = null;
    }
    setOpen(false);
    setTutorialActive(false);
  }

  const closeOdeeAnimated = useCallback(
    (withChime = true) => {
      if (withChime && playChime) playChime('pop');
      const cardEl = cardRef.current;
      const backdropEl = sheetBackdropRef.current;
      if (!isMobileScreen || isTutorialCloud || !cardEl) {
        closeOdee();
        return;
      }
      if (sheetCloseTimerRef.current) clearTimeout(sheetCloseTimerRef.current);
      cardEl.style.animation = 'none';
      cardEl.style.transition = 'transform 220ms cubic-bezier(0.32, 0.72, 0, 1), opacity 180ms ease';
      cardEl.style.transform = 'translate3d(0, 106%, 0) scale(0.97)';
      cardEl.style.opacity = '0';
      if (backdropEl) {
        backdropEl.style.transition = 'opacity 200ms ease';
        backdropEl.style.opacity = '0';
      }
      sheetCloseTimerRef.current = setTimeout(() => {
        sheetCloseTimerRef.current = null;
        closeOdee();
      }, 210);
    },
    [isMobileScreen, isTutorialCloud, playChime]
  );

  // Interactive Mobile Sheet Swipe-Down-to-Close Gesture
  useEffect(() => {
    if (!open || !isMobileScreen || isTutorialCloud) return;
    const cardEl = cardRef.current;
    if (!cardEl) return;

    const resetVisualHandle = () => {
      const pill = sheetHandlePillRef.current;
      if (pill) {
        pill.style.transform = '';
        pill.style.opacity = '';
        pill.style.background = 'var(--text-muted)';
      }
    };

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"], [data-slide-scrub="true"], button[data-no-drag="true"]')) {
        return;
      }
      const fromBody = Boolean(sheetBodyRef.current?.contains(e.target));
      if (fromBody && (sheetBodyRef.current?.scrollTop || 0) > 2) {
        return;
      }
      sheetGestureRef.current = {
        down: true,
        dragging: false,
        fromBody,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastY: e.clientY,
        dy: 0,
        startTime: performance.now(),
      };
    };

    const onPointerMove = (e) => {
      const g = sheetGestureRef.current;
      if (!g.down || e.pointerId !== g.pointerId) return;

      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      g.lastY = e.clientY;
      g.dy = dy;

      if (!g.dragging) {
        if (g.fromBody && (dy < -6 || (sheetBodyRef.current?.scrollTop || 0) > 2)) {
          g.down = false;
          return;
        }
        if (Math.abs(dx) > 8 && Math.abs(dx) >= Math.abs(dy)) {
          g.down = false;
          return;
        }
        if (dy < 8 || dy < Math.abs(dx) * 1.15) return;
        g.dragging = true;
      }

      cardEl.style.animation = 'none';
      cardEl.style.transition = 'none';
      const ty = dy >= 0 ? dy : dy * 0.16;
      const scale = dy > 0 ? Math.max(0.955, 1 - dy / 3600) : 1;
      cardEl.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;

      const backdropEl = sheetBackdropRef.current;
      if (backdropEl) {
        backdropEl.style.transition = 'none';
        backdropEl.style.opacity = String(Math.max(0.1, 1 - Math.max(0, dy) / 360).toFixed(3));
      }

      const pill = sheetHandlePillRef.current;
      if (pill) {
        const pastThreshold = dy >= 64;
        pill.style.transform = pastThreshold ? 'scaleX(1.3)' : 'scaleX(1.08)';
        pill.style.opacity = pastThreshold ? '0.9' : '0.55';
        pill.style.background = pastThreshold ? 'var(--accent-color)' : 'var(--text-muted)';
      }
    };

    const finishGesture = () => {
      const g = sheetGestureRef.current;
      if (!g.down) return;
      const wasDragging = g.dragging;
      const dy = g.dy;
      const elapsed = Math.max(1, performance.now() - g.startTime);
      g.down = false;
      g.dragging = false;
      g.pointerId = null;
      resetVisualHandle();

      if (!wasDragging) return;

      const velocity = dy / elapsed;
      if (dy >= 64 || (dy >= 28 && velocity >= 0.42)) {
        closeOdeeAnimated(true);
      } else {
        cardEl.style.transition = 'transform 320ms cubic-bezier(0.22, 1.16, 0.36, 1)';
        cardEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
        const backdropEl = sheetBackdropRef.current;
        if (backdropEl) {
          backdropEl.style.transition = 'opacity 220ms ease';
          backdropEl.style.opacity = '1';
        }
      }
    };

    cardEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);

    return () => {
      sheetGestureRef.current.down = false;
      sheetGestureRef.current.dragging = false;
      cardEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishGesture);
      window.removeEventListener('pointercancel', finishGesture);
    };
  }, [open, isMobileScreen, isTutorialCloud, closeOdeeAnimated]);

  if (!visible) return null;

  const rawStep = guide.steps[safeStepIdx] || guide.steps[0];
  const currentStep = {
    ...rawStep,
    title: rawStep.title.replace("Hey! I'm Odee", `Hey! I'm ${buddyName}`).replace("Hi, I'm Odee", `Hi, I'm ${buddyName}`),
  };

  const rawTourStep = fullTourSteps[safeTourIdx] || fullTourSteps[0] || currentStep;
  const activeTourStep = {
    ...rawTourStep,
    title: rawTourStep.title.replace("Hey! I'm Odee", `Hey! I'm ${buddyName}`).replace("Hi, I'm Odee", `Hi, I'm ${buddyName}`),
  };

  const activeVisualStep = tutorialActive ? activeTourStep : currentStep;

  const effectiveGreetingBubble =
    isAuthenticated && authUid && !open && !hasMovedDrag && !isThrowing && greetingBubble?.uid === authUid
      ? greetingBubble
      : null;

  const computedMood =
    isThrowing
      ? 'excited'
      : hasMovedDrag
      ? 'curious'
      : manualMood ||
        (effectiveGreetingBubble
          ? effectiveGreetingBubble.mood
          : tab === 'assistant' && activePrompt
          ? activePrompt.mood
          : open
          ? activeVisualStep.mood
          : hovered
          ? 'excited'
          : settings?.odeeRestingMood || 'happy');

  function handleToggleOpen() {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    dismissGreetingCloud();
    recordMobileOpenedOnce();
    if (playChime) playChime('pop');
    setManualMood(null);
    if (!open && !hasSeenOdeeWelcome()) {
      setWelcomeOpen(true);
      return;
    }
    if (open) {
      closeOdee();
    } else {
      setOpen(true);
    }
  }

  // Clamp non-destructively for current viewport so temporary resizes never permanently shift saved position
  const baseOrbFootprint = viewport.w < 640 ? 64 : 72;
  const orbFootprint = Math.round(baseOrbFootprint * odeeScale);
  const renderPos = clampPos(pos.x, pos.y, viewport.w, viewport.h, orbFootprint);

  // Smart Responsive Popover Placement so expanded card NEVER clips on any viewport
  const cardWidth = Math.min(Math.max(268, viewport.w - 24), 360);

  const safeTop = isMobileScreen ? 64 : 16;
  const safeBottom = isMobileScreen ? viewport.h - 86 : viewport.h - 14;
  const spaceAbove = Math.max(0, renderPos.y - safeTop - 10);
  const spaceBelow = Math.max(0, safeBottom - (renderPos.y + orbFootprint) - 10);
  const openBelow = spaceBelow > spaceAbove;
  const cardMaxH = Math.max(260, Math.min(520, openBelow ? spaceBelow : spaceAbove));
  const cardHeight = Math.max(260, Math.min(390, cardMaxH));

  const preferRightAlign = renderPos.x > viewport.w * 0.5;
  const idealCardX = preferRightAlign ? renderPos.x + orbFootprint - cardWidth : renderPos.x;
  const clampedCardX = Math.max(12, Math.min(idealCardX, viewport.w - cardWidth - 12));
  const cardLeftRel = clampedCardX - renderPos.x;

  const isLightTheme = isLightThemeMode(theme);
  const effectiveMobileDock = isTutorialCloud ? mobileDock : null;

  // On mobile & small screens during active tutorial pointing, dock Odee's face + thought cloud neatly at the
  // opposite screen edge so the highlighted UI element is never hidden behind Odee
  const useSmartMobileDock = Boolean(isMobileScreen && isTutorialCloud && effectiveMobileDock && !hasMovedDrag);
  const cloudWidth = Math.min(isMobileScreen ? 304 : 336, Math.max(220, viewport.w - 32));
  const cloudLeftRel = Math.max(10 - renderPos.x, Math.min(renderPos.x + orbFootprint * 0.5 - cloudWidth * 0.5, viewport.w - cloudWidth - 10) - renderPos.x);

  const cloudSurfaceStyle = {
    background: `color-mix(in srgb, var(--bg-card-solid) 75%, ${isLightTheme ? '#eef0f6' : '#080b16'})`,
    borderColor: `color-mix(in srgb, ${buddyPalette.dotColor} 48%, var(--border-card))`,
    boxShadow: `0 18px 44px rgba(0, 0, 0, 0.42), 0 0 22px color-mix(in srgb, ${buddyPalette.dotColor} 18%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.2)`,
  };
  const cloudPuffOffset = Math.max(22, Math.min(cloudWidth - 26, Math.round(orbFootprint * 0.5 - cloudLeftRel)));

  // Compact Floating Greeting Thought Cloud Positioning
  const greetOpenBelow = renderPos.y < 140;
  const greetCloudWidth = Math.min(238, Math.max(176, viewport.w - 36));
  const greetIdealX = renderPos.x + orbFootprint * 0.5 - greetCloudWidth * 0.5;
  const greetClampedX = Math.max(10, Math.min(greetIdealX, viewport.w - greetCloudWidth - 10));
  const greetLeftRel = greetClampedX - renderPos.x;
  const greetPuffOffset = Math.max(22, Math.min(greetCloudWidth - 22, Math.round(orbFootprint * 0.5 - greetLeftRel)));
  const showAskTag = Boolean(
    !open &&
      !hasMovedDrag &&
      !isThrowing &&
      !effectiveGreetingBubble &&
      settings?.odeeShowLabel !== false &&
      !(isMobileScreen && mobileTagDismissed)
  );

  function startFullWebsiteTour() {
    if (playChime) playChime('pop');
    const first = fullTourSteps[0];
    setTourIdx(0);
    setManualMood('excited');
    setTutorialActive(true);
    if (first && location.pathname !== first.route) {
      tourNavTargetRef.current = first.route;
      navigate(first.route);
    }
  }

  function handleTourNext() {
    if (safeTourIdx >= fullTourSteps.length - 1) {
      if (playChime) playChime('success');
      setTutorialActive(false);
      setOpen(false);
      return;
    }
    if (playChime) playChime('pop');
    const nextIdx = safeTourIdx + 1;
    const nextStep = fullTourSteps[nextIdx];
    setTourIdx(nextIdx);
    setManualMood(null);
    if (nextStep && location.pathname !== nextStep.route) {
      tourNavTargetRef.current = nextStep.route;
      navigate(nextStep.route);
    }
  }

  function handleTourPrev() {
    if (safeTourIdx <= 0) return;
    if (playChime) playChime('pop');
    const prevIdx = safeTourIdx - 1;
    const prevStep = fullTourSteps[prevIdx];
    setTourIdx(prevIdx);
    setManualMood(null);
    if (prevStep && location.pathname !== prevStep.route) {
      tourNavTargetRef.current = prevStep.route;
      navigate(prevStep.route);
    }
  }

  const isLastTourStep = safeTourIdx >= fullTourSteps.length - 1;

  function renderThoughtCloudCard(extraClass = '') {
    const btnSolidBg = `color-mix(in srgb, var(--bg-card-solid) 75%, ${isLightTheme ? '#e4e8f0' : '#1b2238'})`;
    return (
      <div
        ref={cardRef}
        className={`pointer-events-auto rounded-3xl border p-3 sm:p-3.5 space-y-2 relative ${extraClass}`}
        style={cloudSurfaceStyle}
      >
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-lg shrink-0"
              style={{
                background: `color-mix(in srgb, ${buddyPalette.dotColor} 20%, var(--bg-card-solid))`,
                color: buddyPalette.dotColor,
              }}
            >
              {activeTourStep.areaLabel}
            </span>
            <span
              className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded-lg shrink-0"
              style={{
                background: btnSolidBg,
                color: buddyPalette.dotColor,
              }}
            >
              {safeTourIdx + 1}/{fullTourSteps.length}
            </span>
          </div>
          <h4 className="text-xs sm:text-[13px] font-extrabold font-display leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
            {activeTourStep.title}
          </h4>
        </div>
        <p
          className="text-[11px] leading-relaxed"
          style={{ color: isLightTheme ? '#1e1b4b' : '#e2e8f0' }}
        >
          {activeTourStep.body}
        </p>
        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safeTourIdx <= 0}
              onClick={handleTourPrev}
              className="h-6.5 px-2 rounded-lg border inline-flex items-center gap-0.5 text-[10px] font-bold transition-all hover:brightness-115 active:scale-90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: btnSolidBg,
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <ChevronLeft size={11} />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={handleTourNext}
              className="h-6.5 px-2.5 rounded-lg border inline-flex items-center gap-0.5 text-[10px] font-bold transition-all hover:brightness-115 active:scale-90 cursor-pointer"
              style={{
                background: `color-mix(in srgb, ${buddyPalette.dotColor} 24%, var(--bg-card-solid))`,
                borderColor: `color-mix(in srgb, ${buddyPalette.dotColor} 55%, var(--border-card))`,
                color: buddyPalette.dotColor,
              }}
            >
              {isLastTourStep ? <Check size={11} /> : null}
              <span>{isLastTourStep ? 'Finish' : 'Next'}</span>
              {!isLastTourStep ? <ChevronRight size={11} /> : null}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              if (playChime) playChime('pop');
              setTutorialActive(false);
              setOpen(false);
            }}
            className="h-6.5 px-2 rounded-lg border text-[10px] font-bold transition-all hover:text-rose-400 active:scale-90 cursor-pointer whitespace-nowrap"
            style={{
              background: btnSolidBg,
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            Skip Tut
          </button>
        </div>
      </div>
    );
  }

  function cycleFaceMood() {
    const cur = manualMood || computedMood;
    const next = MOOD_LIST[(MOOD_LIST.indexOf(cur) + 1) % MOOD_LIST.length];
    playOdeeMoodSound(next, settings?.soundEffects !== false);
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

  function handleTipTouchStart(e) {
    if (!isMobileScreen || guide.steps.length <= 1 || e.touches.length !== 1) return;
    if (e.target.closest?.('button')) return;
    const t = e.touches[0];
    tipSwipeRef.current = {
      down: true,
      locked: null,
      startX: t.clientX,
      startY: t.clientY,
      dx: 0,
      startTime: performance.now(),
    };
  }

  function handleTipTouchMove(e) {
    const s = tipSwipeRef.current;
    if (!s.down || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - s.startX;
    const dy = t.clientY - s.startY;

    if (!s.locked) {
      if (Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx)) {
        s.down = false;
        s.locked = 'vertical';
        return;
      }
      if (Math.abs(dx) > 7 && Math.abs(dx) >= Math.abs(dy)) {
        s.locked = 'horizontal';
        setIsTipSwiping(true);
      } else {
        return;
      }
    }

    if (s.locked === 'horizontal') {
      const atStart = safeStepIdx === 0 && dx > 0;
      const atEnd = safeStepIdx === guide.steps.length - 1 && dx < 0;
      const dampedDx = atStart || atEnd ? dx * 0.24 : dx;
      s.dx = dx;
      setTipDragDx(dampedDx);
    }
  }

  function handleTipTouchEnd() {
    const s = tipSwipeRef.current;
    if (!s.down) return;
    const locked = s.locked;
    const dx = s.dx;
    const elapsed = Math.max(1, performance.now() - s.startTime);
    const velocity = Math.abs(dx) / elapsed;
    s.down = false;
    s.locked = null;
    s.dx = 0;
    setIsTipSwiping(false);
    setTipDragDx(0);

    if (locked !== 'horizontal') return;
    if (Math.abs(dx) > 42 || (Math.abs(dx) > 18 && velocity > 0.32)) {
      if (dx < 0 && safeStepIdx < guide.steps.length - 1) {
        if (playChime) playChime('pop');
        setManualMood(null);
        setStepIdx(safeStepIdx + 1);
      } else if (dx > 0 && safeStepIdx > 0) {
        if (playChime) playChime('pop');
        setManualMood(null);
        setStepIdx(safeStepIdx - 1);
      }
    }
  }

  function handleTipTouchCancel() {
    tipSwipeRef.current = { down: false, locked: null, startX: 0, startY: 0, dx: 0, startTime: 0 };
    setIsTipSwiping(false);
    setTipDragDx(0);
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
    if (prompt.actionType === 'focusAiInput' || prompt.actionType === 'openAiTab') {
      setTab('assistant');
      setTimeout(() => aiInputRef.current?.focus(), 60);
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

  async function handleSendAiCommand(customText) {
    const text = (typeof customText === 'string' ? customText : aiInput).trim();
    if (!text || aiBusy) return;
    if (typeof customText !== 'string') setAiInput('');

    const priorHistory = aiMessages.slice(-6);
    setAiMessages((prev) => [...prev.slice(-8), { id: Date.now(), role: 'user', text }]);
    setAiBusy(true);
    setManualMood('thinking');

    const res = await executeOdeeCommand(text, {
      isAuthenticated,
      isMobile: isMobileScreen,
      buddyName,
      theme,
      odeeTheme: buddyThemeId,
      history: priorHistory,
      interactionId: aiInteractionIdRef.current,
      setTheme,
      updateSetting,
      addTask,
      addNote,
      addEvent,
      setTaskStatus,
      tasks,
      notes,
      events,
      navigate,
      playChime,
    });

    if (res.interactionId) {
      aiInteractionIdRef.current = res.interactionId;
    }

    setManualMood(res.mood || 'happy');
    setAiMessages((prev) => [
      ...prev.slice(-8),
      {
        id: Date.now() + 1,
        role: 'ai',
        text: res.reply,
        actionLabel: res.actionLabel,
        actionPath: res.actionPath,
      },
    ]);
    setAiBusy(false);
  }

  return createPortal(
    <>
      <OdeeWelcomeModal
        open={welcomeOpen}
        buddyName={buddyName}
        buddyThemeId={buddyThemeId}
        onSelectOdeeTheme={(palId) => updateSetting?.('odeeTheme', palId)}
        onComplete={() => {
          markOdeeWelcomed();
          setWelcomeOpen(false);
          setOpen(true);
          setTab('guide');
          setManualMood('excited');
          if (playChime) playChime('success');
        }}
        onSkip={() => {
          markOdeeWelcomed();
          setWelcomeOpen(false);
        }}
        playChime={playChime}
      />
      <OdeePointerOverlay
        active={Boolean(open && tab === 'guide' && tutorialActive && activeTourStep?.targetSelector && !hasMovedDrag)}
        targetSelector={activeTourStep?.targetSelector}
        stepKey={`tour-${safeTourIdx}`}
        palette={buddyPalette}
        orbRef={orbRef}
        cardRef={cardRef}
        onMobileDockChange={setMobileDock}
      />
      <div
        ref={rootRef}
        data-odee-ui="true"
        className="fixed z-[1150] pointer-events-none select-none"
        style={{
          left: `${renderPos.x}px`,
          top: `${renderPos.y}px`,
        }}
      >
        {/* ── Expanded Main Odee Window (Mobile Ergonomic Bottom Sheet / Desktop Floating Popover) ── */}
        {open && !isTutorialCloud && isMobileScreen && (
          <div
            ref={sheetBackdropRef}
            className="fixed inset-0 z-10 overlay-backdrop pointer-events-auto animate-fade-in"
            onClick={() => closeOdeeAnimated(true)}
            aria-hidden="true"
          />
        )}
        {open && !isTutorialCloud && (
          <div
            ref={cardRef}
            role="dialog"
            aria-label={`${buddyName} companion`}
            className={
              isMobileScreen
                ? `fixed inset-x-2.5 bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-w-[440px] mx-auto z-20 pointer-events-auto rounded-3xl border p-3.5 shadow-2xl animate-sheet-bounce overflow-hidden flex flex-col${
                    isNotebook ? ' nb-brass-corner' : ''
                  }`
                : `pointer-events-auto z-20 rounded-3xl border p-4 shadow-2xl animate-odee-panel overflow-hidden flex flex-col${
                    isNotebook ? ' nb-brass-corner' : ''
                  }`
            }
            style={
              isMobileScreen
                ? {
                    height: 'min(60dvh, 390px)',
                    maxHeight: 'calc(100dvh - 24px)',
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-card)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    boxShadow: isLightTheme
                      ? '0 18px 48px rgba(15,23,42,0.18), 0 -4px 20px rgba(0,0,0,0.08)'
                      : '0 24px 60px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.12)',
                  }
                : {
                    position: 'absolute',
                    width: `${cardWidth}px`,
                    height: `${cardHeight}px`,
                    maxHeight: `${cardMaxH}px`,
                    left: `${cardLeftRel}px`,
                    ...(openBelow ? { top: 'calc(100% + 10px)' } : { bottom: 'calc(100% + 10px)' }),
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-card)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    boxShadow: isLightTheme
                      ? '0 20px 50px rgba(15,23,42,0.16), 0 0 0 1px var(--border-subtle)'
                      : '0 24px 60px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.1)',
                  }
            }
          >
            {/* Mobile Sheet Drag Handle */}
            {isMobileScreen && (
              <div
                className="flex justify-center pb-2 -mt-0.5 shrink-0"
                style={{ touchAction: 'none' }}
              >
                <div
                  ref={sheetHandlePillRef}
                  className="w-10 h-1 rounded-full opacity-35 transition-all duration-150"
                  style={{ background: 'var(--text-muted)' }}
                />
              </div>
            )}

            {/* Card Header (Draggable on Desktop, Swipe-Down Friendly on Mobile) with Living Odee Face */}
            <div
              onPointerDown={!isMobileScreen ? startDrag : undefined}
              className={`flex items-start justify-between gap-2 pb-2.5 mb-2.5 border-b shrink-0 min-w-0 ${
                isMobileScreen ? '' : 'cursor-grab active:cursor-grabbing'
              }`}
              style={{ borderColor: 'var(--border-subtle)', touchAction: 'none' }}
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={cycleFaceMood}
                  className="cursor-pointer active:scale-90 transition-transform shrink-0 mt-0.5"
                  title={`Tap ${buddyName} to change expression!`}
                >
                  <OdeeAvatar mood={computedMood} size="sm" active themeId={buddyThemeId} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">
                    <span
                      className="text-sm font-extrabold font-display tracking-tight leading-tight break-words"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {buddyName}
                    </span>
                    {isAuthenticated && (
                      <button
                        type="button"
                        data-no-drag="true"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          closeOdee();
                          navigate('/settings/odee');
                        }}
                        className="p-1 rounded-lg hover:bg-[var(--bg-surface)] transition-colors cursor-pointer shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                        title={`Open ${buddyName} settings`}
                        aria-label="Open buddy settings"
                      >
                        <Pencil size={11} />
                      </button>
                    )}
                    <span
                      className="inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-lg border shrink-0"
                      style={{
                        background: `color-mix(in srgb, ${buddyPalette.dotColor} 16%, var(--bg-surface))`,
                        borderColor: `color-mix(in srgb, ${buddyPalette.dotColor} 40%, transparent)`,
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: buddyPalette.dotColor }} />
                      {MOOD_LABELS[computedMood] || 'Guide'}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono leading-snug flex flex-wrap items-center gap-1 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {!isMobileScreen && <GripHorizontal size={10} className="shrink-0 opacity-70" />}
                    <span className="break-words">{guide.areaLabel}{isMobileScreen ? ' · Swipe down to close' : ' · Drag anywhere'}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    closeOdee();
                    setWelcomeOpen(true);
                  }}
                  className="h-8 w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-110 active:scale-90 cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                  title={`Watch ${buddyName} intro reel`}
                  aria-label={`Watch ${buddyName} intro reel`}
                >
                  <Film size={13} />
                </button>
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    closeOdee();
                    updateSetting?.('showOdee', false);
                  }}
                  className="h-8 w-8 sm:w-auto sm:px-2 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-semibold transition-all hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                  title={`Hide ${buddyName} (re-enable anytime in Settings or Ctrl+K)`}
                  aria-label={`Hide ${buddyName}`}
                >
                  <EyeOff size={12} />
                  <span className="hidden sm:inline">Hide</span>
                </button>
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={() => closeOdeeAnimated(true)}
                  className="h-8 w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-110 active:scale-90 cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                  aria-label={`Minimize ${buddyName}`}
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Unified 2-Tab Bar: Guide | Ask & Help */}
            <div
              ref={modeTabsRef}
              className="relative grid grid-cols-2 p-1 gap-1 rounded-2xl border mb-2.5 sm:mb-3 shrink-0"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <SlidingIndicator
                containerRef={modeTabsRef}
                activeKey={tab}
                observeKey={`${open}-${isMobileScreen}`}
                className="rounded-xl"
                style={{
                  background: 'var(--bg-card-solid)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                }}
              />
              <button
                type="button"
                data-slide-key="guide"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setTab('guide');
                }}
                className="relative z-10 flex items-center justify-center gap-1.5 py-2 sm:py-1.5 min-h-[34px] rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer"
                style={{
                  color: tab === 'guide' ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                <Compass size={13} style={tab === 'guide' ? { color: 'var(--accent-color)' } : undefined} />
                <span>Guide</span>
              </button>
              <button
                type="button"
                data-slide-key="assistant"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setTab('assistant');
                }}
                className="relative z-10 flex items-center justify-center gap-1.5 py-2 sm:py-1.5 min-h-[34px] rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer"
                style={{
                  color: tab === 'assistant' ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                <Wand2 size={13} style={tab === 'assistant' ? { color: 'var(--accent-color)' } : undefined} />
                <span>Ask &amp; Help</span>
              </button>
            </div>

            {/* Scrollable Body (Adapts Comfortably to Mobile & Desktop Screens) */}
            <div
              ref={sheetBodyRef}
              className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-0.5 space-y-3"
              style={isMobileScreen ? { overscrollBehaviorY: 'contain' } : undefined}
            >
              {/* Tab 1: Guided Page Walkthrough */}
              {tab === 'guide' && (
                <div className="min-h-full flex flex-col justify-between gap-2.5">
                  <div
                    onTouchStart={handleTipTouchStart}
                    onTouchMove={handleTipTouchMove}
                    onTouchEnd={handleTipTouchEnd}
                    onTouchCancel={handleTipTouchCancel}
                    className="p-3.5 rounded-2xl border space-y-2 overflow-hidden touch-pan-y select-none"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="overflow-hidden">
                      <div
                        className="flex"
                        style={{
                          transform: `translate3d(calc(-${safeStepIdx * 100}% + ${tipDragDx}px), 0, 0)`,
                          transition: isTipSwiping ? 'none' : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      >
                        {guide.steps.map((step, idx) => (
                          <div key={step.title || idx} className="w-full shrink-0 space-y-1.5 pr-1">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-[13px] font-extrabold font-display leading-snug" style={{ color: 'var(--text-primary)' }}>
                                {step.title}
                              </h4>
                              <span
                                className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg shrink-0"
                                style={{ background: 'var(--bg-card-solid)', color: 'var(--accent-color)' }}
                              >
                                {idx + 1}/{guide.steps.length}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                              {step.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Step Progress Dots + Mobile Swipe Hint */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        {guide.steps.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              if (playChime) playChime('pop');
                              setManualMood(null);
                              setStepIdx(idx);
                            }}
                            className="h-2 rounded-full transition-all cursor-pointer"
                            style={{
                              width: idx === safeStepIdx ? '20px' : '8px',
                              background: idx === safeStepIdx ? 'var(--accent-color)' : 'var(--border-card)',
                            }}
                            aria-label={`Step ${idx + 1}`}
                          />
                        ))}
                      </div>
                      {isMobileScreen && guide.steps.length > 1 && (
                        <span className="text-[10px] font-mono opacity-65 select-none" style={{ color: 'var(--text-muted)' }}>
                          Swipe ↔
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {/* Full-Site Guided Tour Launcher ("Get Tutorial") */}
                    <button
                      type="button"
                      onClick={startFullWebsiteTour}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[42px] rounded-2xl border text-xs font-bold transition-all hover:brightness-105 active:scale-[0.98] cursor-pointer"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-card)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span className="flex items-center gap-2 min-w-0 text-left leading-snug">
                        <MousePointerClick size={15} style={{ color: 'var(--accent-color)' }} className="shrink-0" />
                        <span>Get Interactive Tutorial</span>
                      </span>
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-lg shrink-0"
                        style={{
                          background: 'color-mix(in srgb, var(--accent-color) 16%, transparent)',
                          color: 'var(--accent-color)',
                        }}
                      >
                        Start
                      </span>
                    </button>

                    {/* Thumb-Friendly Navigation Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handlePrevStep}
                          className="h-9 w-9 rounded-xl border flex items-center justify-center transition-all hover:brightness-110 active:scale-90 cursor-pointer"
                          style={{
                            background: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                          aria-label="Previous tip"
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextStep}
                          className="h-9 px-3 rounded-xl border flex items-center gap-1 text-xs font-bold transition-all hover:brightness-110 active:scale-95 cursor-pointer"
                          style={{
                            background: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <span>Next Tip</span>
                          <ChevronRight size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          navigate(guide.nextRoute);
                        }}
                        className="btn-glass-primary px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <span>{guide.nextLabel}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Merged Ask & Help (1-Tap Quick Help + Interactive AI Commands) */}
              {tab === 'assistant' && (
                <div className="space-y-2">
                  {/* Single Sleek Horizontal Quick Help Strip */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1 px-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        Quick Help
                      </span>
                      <button
                        type="button"
                        onClick={cycleFaceMood}
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all active:scale-95 cursor-pointer"
                        style={{
                          background: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <Smile size={10} style={{ color: 'var(--accent-color)' }} />
                        <span>Mood</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x">
                      {(isAuthenticated ? getWorkspaceQuickPrompts(isMobileScreen) : AUTH_QUICK_PROMPTS).map((p) => {
                        const selected = activePrompt?.id === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleQuickPrompt(selected ? null : p)}
                            className="px-2.5 py-1 min-h-[28px] rounded-xl border text-[11px] font-semibold transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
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
                    </div>
                  </div>

                  {/* Dismissible Quick Help Answer Card */}
                  {activePrompt && (
                    <div
                      className="p-2.5 rounded-2xl border space-y-1.5 animate-fade-in relative"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'color-mix(in srgb, var(--accent-color) 35%, var(--border-subtle))',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePrompt(null)}
                        aria-label="Dismiss answer"
                        className="absolute top-2 right-2 p-1 rounded-lg hover:bg-[var(--bg-card-solid)] cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <X size={12} />
                      </button>
                      <p className="text-xs leading-relaxed pr-5" style={{ color: 'var(--text-secondary)' }}>
                        {activePrompt.reply}
                      </p>
                      <button
                        type="button"
                        onClick={() => runPromptAction(activePrompt)}
                        className="btn-glass-primary px-3 py-1.5 min-h-[30px] rounded-xl text-[11px] font-bold cursor-pointer"
                      >
                        <span>{activePrompt.actionLabel}</span>
                        <ArrowRight size={11} />
                      </button>
                    </div>
                  )}

                  {/* AI Starter Commands OR Live Conversation */}
                  {aiMessages.length === 0 ? (
                    <div
                      className="p-2.5 rounded-2xl border space-y-1.5"
                      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center gap-1.5">
                        <Wand2 size={12} style={{ color: 'var(--accent-color)' }} />
                        <span className="text-[11px] font-bold" style={{ color: 'var(--text-primary)' }}>
                          Try asking {buddyName}:
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(isAuthenticated
                          ? [
                              'Change theme to Sky Mint',
                              'Turn on dark mode',
                              'Summarize today',
                              'Add task Review slides',
                            ]
                          : [
                              'Change theme to Sky Mint',
                              'Turn on dark mode',
                              'Rename yourself to Nova',
                              location.pathname.startsWith('/signup') ? 'Go to Sign In' : 'Go to Sign Up',
                            ]
                        ).map((cmd) => (
                          <button
                            key={cmd}
                            type="button"
                            onClick={() => handleSendAiCommand(cmd)}
                            className="px-2.5 py-1 min-h-[28px] rounded-xl border text-[10.5px] font-semibold transition-all hover:brightness-110 active:scale-95 cursor-pointer text-left"
                            style={{
                              background: 'var(--bg-card-solid)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            &ldquo;{cmd}&rdquo;
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                          Conversation
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            aiInteractionIdRef.current = null;
                            setAiMessages([]);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Trash2 size={10} />
                          <span>Clear</span>
                        </button>
                      </div>
                      <div className="space-y-2">
                        {aiMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[90%] px-3 py-2 rounded-2xl text-xs leading-relaxed break-words ${
                                msg.role === 'user' ? 'font-semibold' : 'border'
                              }`}
                              style={
                                msg.role === 'user'
                                  ? {
                                      background: 'var(--accent-gradient)',
                                      color: 'var(--accent-on-primary, #ffffff)',
                                    }
                                  : {
                                      background: 'var(--bg-surface)',
                                      borderColor: 'var(--border-subtle)',
                                      color: 'var(--text-primary)',
                                    }
                              }
                            >
                              <p className="whitespace-pre-line">{msg.text}</p>
                              {msg.actionPath && msg.actionLabel && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (playChime) playChime('pop');
                                    navigate(msg.actionPath);
                                  }}
                                  className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] rounded-lg border text-[10px] font-bold transition-all hover:brightness-110 cursor-pointer"
                                  style={{
                                    background: 'var(--bg-card-solid)',
                                    borderColor: 'var(--border-card)',
                                    color: 'var(--accent-color)',
                                  }}
                                >
                                  <span>{msg.actionLabel}</span>
                                  <ArrowRight size={10} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        {aiBusy && (
                          <div className="flex items-start">
                            <div
                              className="px-3 py-2 rounded-2xl border text-xs flex items-center gap-1.5"
                              style={{
                                background: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-muted)',
                              }}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-color)] animate-pulse" />
                              <span>{buddyName} is thinking…</span>
                            </div>
                          </div>
                        )}
                        <div ref={aiEndRef} />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Pinned Bottom Command Bar (Always Under Thumb on Assistant Tab) */}
            {tab === 'assistant' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendAiCommand();
                }}
                className="flex items-center gap-2 pt-2.5 mt-2 border-t shrink-0"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <input
                  ref={aiInputRef}
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder={isAuthenticated ? `Ask ${buddyName} (e.g. Change theme)…` : `Ask ${buddyName} anything…`}
                  className="flex-1 min-w-0 rounded-xl px-3.5 py-2.5 min-h-[40px] text-base sm:text-xs outline-none border transition-all"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={!aiInput.trim() || aiBusy}
                  className="btn-glass-primary h-10 w-10 sm:w-auto sm:px-3.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-40 shrink-0 flex items-center justify-center"
                  aria-label="Run command"
                >
                  <Send size={14} />
                </button>
              </form>
            )}
          </div>
        )}

      {/* ── Translucent Thought Cloud Tour Mode (Only Face + Thought Cloud) ── */}
      {isTutorialCloud && (
        useSmartMobileDock ? (
          <div
            className="fixed inset-x-2.5 z-20 flex items-end justify-center gap-1.5 pointer-events-none animate-odee-panel"
            style={effectiveMobileDock === 'top' ? { top: '60px' } : { bottom: '86px' }}
          >
            {/* Odee Living Face */}
            <button
              type="button"
              onClick={cycleFaceMood}
              className="pointer-events-auto shrink-0 cursor-pointer active:scale-90 transition-transform animate-odee-float pb-1"
              title={`Tap ${buddyName} to switch expression`}
            >
              <OdeeAvatar mood={computedMood} size="sm" active themeId={buddyThemeId} />
            </button>

            {/* Cute Translucent Thought Trail Dots */}
            <div className="flex items-end gap-1 pb-3 shrink-0" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full border" style={cloudSurfaceStyle} />
              <span className="h-2.5 w-2.5 rounded-full border" style={cloudSurfaceStyle} />
            </div>

            {renderThoughtCloudCard('flex-1 min-w-0 max-w-[300px]')}
          </div>
        ) : (
          <div
            className="pointer-events-none z-20 animate-odee-panel"
            style={{
              position: 'absolute',
              width: `${cloudWidth}px`,
              left: `${cloudLeftRel}px`,
              ...(openBelow ? { top: 'calc(100% + 16px)' } : { bottom: 'calc(100% + 16px)' }),
            }}
          >
            {/* Floating Thought Cloud Puffs Aligned With Orb Face */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 flex flex-col items-center gap-1"
              style={{
                left: `${cloudPuffOffset}px`,
                ...(openBelow ? { bottom: 'calc(100% + 3px)' } : { top: 'calc(100% + 3px)' }),
              }}
            >
              <span className="h-2 w-2 rounded-full border" style={cloudSurfaceStyle} />
              <span className="h-1.5 w-1.5 rounded-full border" style={cloudSurfaceStyle} />
            </div>

            {renderThoughtCloudCard()}
          </div>
        )
      )}

      {/* ── Animated Greeting Thought Cloud Bubble (New & Existing Users) ── */}
      {effectiveGreetingBubble && (
        <div
          className="pointer-events-none z-20 animate-odee-cloud-in"
          style={{
            position: 'absolute',
            width: `${greetCloudWidth}px`,
            left: `${greetLeftRel}px`,
            ...(greetOpenBelow ? { top: 'calc(100% + 14px)' } : { bottom: 'calc(100% + 14px)' }),
          }}
        >
          {/* Thought-Cloud Trail Dots Aligned Over Odee Orb */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -translate-x-1/2 flex items-center gap-1 ${
              greetOpenBelow ? 'flex-col-reverse' : 'flex-col'
            }`}
            style={{
              left: `${greetPuffOffset}px`,
              ...(greetOpenBelow ? { bottom: 'calc(100% + 2px)' } : { top: 'calc(100% + 2px)' }),
            }}
          >
            <span className="h-2.5 w-2.5 rounded-full border" style={cloudSurfaceStyle} />
            <span className="h-1.5 w-1.5 rounded-full border" style={cloudSurfaceStyle} />
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={handleToggleOpen}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleOpen();
              }
            }}
            className="pointer-events-auto cursor-pointer rounded-3xl border px-3.5 py-2.5 pr-7 relative transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            style={cloudSurfaceStyle}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissGreetingCloud();
              }}
              aria-label="Dismiss greeting"
              className="absolute top-2 right-2 p-1 rounded-full opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={11} />
            </button>
            <div key={effectiveGreetingBubble.text} className="animate-odee-cloud-swap flex items-center gap-2 min-w-0">
              <span
                className="h-2 w-2 rounded-full shrink-0 animate-pulse"
                style={{ background: buddyPalette.dotColor, boxShadow: `0 0 8px ${buddyPalette.dotColor}` }}
              />
              <div className="min-w-0">
                <p
                  className="text-[9px] font-extrabold uppercase tracking-wider leading-none mb-0.5"
                  style={{ color: buddyPalette.dotColor }}
                >
                  {effectiveGreetingBubble.kicker || buddyName}
                </p>
                <p
                  className="text-xs sm:text-[13px] font-extrabold font-display leading-snug break-words"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {effectiveGreetingBubble.text}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Draggable Floating Living Orb Trigger ────────────── */}
      <div
        ref={orbRef}
        onPointerDown={startDrag}
        style={{ touchAction: 'none' }}
        className={`relative z-10 inline-flex items-center ${isThrowing ? '' : 'transition-all duration-200 '} ${
          useSmartMobileDock || (isMobileScreen && open && !isTutorialCloud)
            ? 'opacity-0 scale-75 pointer-events-none'
            : `pointer-events-auto ${hasMovedDrag ? 'scale-110' : isThrowing ? '' : 'animate-odee-float'}`
        }`}
      >
        <button
          type="button"
          onClick={handleToggleOpen}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          aria-label={open ? `Close ${buddyName}` : `Open ${buddyName}`}
          title="Tap to open · Drag or fling to bounce!"
          className={`relative group flex items-center justify-center rounded-2xl p-1 ${
            hasMovedDrag ? 'cursor-grabbing' : 'cursor-grab active:cursor-grabbing'
          } transition-transform duration-200 active:scale-95 hover:scale-105`}
        >
          <OdeeAvatar mood={computedMood} size="md" scale={odeeScale} active={open || hovered || hasMovedDrag || isThrowing} themeId={buddyThemeId} />
          {showAskTag && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold shadow-lg transition-all duration-300 opacity-95 group-hover:opacity-100 whitespace-nowrap pointer-events-none absolute top-1/2 -translate-y-1/2 animate-fade-in ${
                preferRightAlign ? 'right-full mr-2' : 'left-full ml-2'
              }`}
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: buddyPalette.dotColor }} />
              <span>Ask {buddyName}</span>
            </span>
          )}
        </button>
      </div>
    </div>
    </>,
    document.body
  );
}
