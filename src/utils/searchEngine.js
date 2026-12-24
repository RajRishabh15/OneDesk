import {
  Home,
  CheckSquare,
  StickyNote,
  Calendar,
  Gamepad2,
  CircleDot,
  Palette,
  Settings,
  Sparkles,
  FileText,
  CalendarPlus,
  Quote,
  MessageSquareHeart,
  User as UserIcon,
  Key,
  Bell,
  Info,
  Trash2,
  Zap,
  Moon,
} from 'lucide-react';
import { formatStopwatch } from '../pages/BubblePopGame';

const RECENT_STORAGE_KEY = 'onedesk_recent_searches';

/* ── Central Searchable Pages Registry ─────────────────── */
export const PAGE_ITEMS = [
  {
    id: 'page-home',
    label: 'Home Dashboard',
    description: 'Workspace command center, glanceable metrics, quick actions & focus tasks',
    keywords: ['home', 'dashboard', 'overview', 'main', 'start', 'metrics', 'glance', 'focus', 'nav dock'],
    icon: Home,
    path: '/',
    color: '#818cf8',
  },
  {
    id: 'page-tasks',
    label: 'Tasks & Todo',
    description: 'Single-box task creator, priority pills, statuses, due dates & Kanban board',
    keywords: ['tasks', 'todo', 'task list', 'to do', 'checklist', 'work', 'kanban', 'priority', 'status', 'deadline', 'date picker'],
    icon: CheckSquare,
    path: '/tasks',
    color: '#f43f5e',
  },
  {
    id: 'page-notes',
    label: 'Notes & Notebook',
    description: 'Capture markdown drafts, quick ideas & personal journal entries',
    keywords: ['notes', 'notebook', 'drafts', 'journal', 'scratchpad', 'ideas', 'docs', 'text', 'markdown', 'write'],
    icon: StickyNote,
    path: '/notes',
    color: '#10b981',
  },
  {
    id: 'page-calendar',
    label: 'Schedule & Calendar',
    description: 'Daily agenda, timeblocking, enhanced date & time picker & reminders',
    keywords: ['schedule', 'calendar', 'agenda', 'planner', 'timeline', 'timeblock', 'meetings', 'events', 'date', 'date picker', 'time picker', 'month', 'week'],
    icon: Calendar,
    path: '/calendar',
    color: '#f59e0b',
  },
  {
    id: 'page-funzone',
    label: 'Fun Zone Arcade',
    description: 'Mini-game hub featuring Zen Bubble Pop, One-Stroke Path, Echo Grid & Reaction Speed',
    keywords: ['fun', 'zone', 'funzone', 'game', 'games', 'arcade', 'play', 'break', 'breaktime', 'retro', 'mini games', 'chill', 'reaction speed', 'one-stroke', 'echo grid'],
    icon: Gamepad2,
    path: '/fun-zone',
    badge: 'ARCADE',
    color: '#ec4899',
  },
  {
    id: 'page-bubble-pop',
    label: 'Zen Bubble Pop & Grid Clear',
    description: 'Tactile bubble wrap, color-match Grid Clear, live stopwatch & time records',
    keywords: ['zen', 'bubble', 'pop', 'bubble pop', 'grid', 'grid clear', 'match', 'stopwatch', 'timer', 'record', 'best time', 'reset stats', 'game', 'arcade'],
    icon: CircleDot,
    path: '/fun-zone/bubble-pop',
    badge: 'PLAY',
    color: '#34d399',
  },
  {
    id: 'page-reaction-speed',
    label: 'Reaction Speed',
    description: 'Test your millisecond reflexes across 5-round averages or quick sprints',
    keywords: ['reaction', 'reaction speed', 'reflex', 'reflexes', 'millisecond', 'ms', 'speed', 'tap', 'game', 'arcade'],
    icon: Zap,
    path: '/fun-zone/reaction-speed',
    badge: 'PLAY',
    color: '#f472b6',
  },
  {
    id: 'page-appearance',
    label: 'Themes, Interaction & Appearance',
    description: 'Color themes with Dark Mode, hourly quote bar toggle, ambient waves & sensory physics',
    keywords: ['appearance', 'themes', 'styles', 'colors', 'palettes', 'notebook style', 'dark mode', 'light mode', 'design', 'bloom', 'ripple', 'interaction', 'quotes', 'top bar'],
    icon: Palette,
    path: '/settings/appearance',
    color: '#06b6d4',
  },
  {
    id: 'page-settings',
    label: 'Settings & Preferences',
    description: 'Google sign-in profile, password security, permanent delete, app info v5.1 & feedback',
    keywords: ['settings', 'preferences', 'configuration', 'options', 'account', 'profile', 'sound', 'haptics', 'security', 'delete account', 'v5.1', 'festivals'],
    icon: Settings,
    path: '/settings',
    color: '#a855f7',
  },
  {
    id: 'page-landing',
    label: 'OneDesk Landing Page',
    description: 'Redesigned public landing page, feature showcase & highlights',
    keywords: ['landing', 'landing page', 'welcome', 'showcase', 'website', 'features', 'intro', 'about onedesk', 'preview'],
    icon: Sparkles,
    path: '/landing',
    badge: 'SHOWCASE',
    color: '#3b82f6',
  },
];

/* ── Central Searchable Quick Actions Registry ─────────── */
export const ACTION_ITEMS = [
  {
    id: 'action-task',
    label: '+ Create New Task',
    description: 'Add an action item with priority & due date',
    keywords: ['new task', 'add task', 'create task', '+ task', 'make task', 'schedule task'],
    icon: CheckSquare,
    action: 'newTask',
    path: '/tasks',
    color: '#f43f5e',
  },
  {
    id: 'action-note',
    label: '+ Create Quick Note',
    description: 'Capture markdown thoughts or journal draft',
    keywords: ['new note', 'add note', 'create note', '+ note', 'write note', 'journal entry'],
    icon: FileText,
    action: 'newNote',
    path: '/notes',
    color: '#10b981',
  },
  {
    id: 'action-event',
    label: '+ Schedule Calendar Event',
    description: 'Block time on your daily schedule or calendar',
    keywords: ['schedule event', 'new event', 'add event', '+ event', 'block time', 'meeting', 'book slot'],
    icon: CalendarPlus,
    action: 'newEvent',
    path: '/calendar',
    color: '#f59e0b',
  },
  {
    id: 'action-bubble-pop',
    label: 'Play Zen Bubble Pop',
    description: 'Open Zen Bubble Pop & Grid Clear with live stopwatch records',
    keywords: ['play bubble pop', 'zen bubble pop', 'grid clear', 'stopwatch', 'game', 'fun zone', 'micro break', 'pop'],
    icon: CircleDot,
    path: '/fun-zone/bubble-pop',
    badge: 'GAME',
    color: '#34d399',
  },
  {
    id: 'action-reaction-speed',
    label: 'Play Reaction Speed',
    description: 'Clock your fastest millisecond reflex times in 5 rounds or quick sprints',
    keywords: ['play reaction speed', 'reaction speed', 'reflex test', 'ms', 'speed game', 'fun zone'],
    icon: Zap,
    path: '/fun-zone/reaction-speed',
    badge: 'GAME',
    color: '#f472b6',
  },
  {
    id: 'action-toggle-dark-mode',
    label: 'Toggle Dark Mode',
    description: 'Turn dark mode on or off for your currently applied theme',
    keywords: ['dark mode', 'light mode', 'dark', 'light', 'night mode', 'day mode', 'toggle dark', 'appearance'],
    icon: Moon,
    action: 'toggleDarkMode',
    color: '#6366f1',
  },
  {
    id: 'action-toggle-quotes',
    label: 'Toggle Top Bar Hourly Quotes',
    description: 'Switch between unified quote bar and divided corner bubble bars',
    keywords: ['quote', 'quotes', 'hourly quote', 'typewriter', 'top bar', 'split', 'split nav', 'split bar', 'navbar', 'divide', 'join', 'bubble bar', 'thought of the hour'],
    icon: Quote,
    action: 'toggleTopBarQuotes',
    color: '#818cf8',
  },
  {
    id: 'action-open-odee',
    label: 'Ask Odee (Tutorial Buddy)',
    description: 'Summon Odee floating orb companion for interactive tips & app tours',
    keywords: ['odee', 'buddy', 'tutorial', 'guide', 'help', 'assistant', 'walkthrough', 'orb', 'dots', 'tour'],
    icon: Sparkles,
    action: 'openOdee',
    badge: 'GUIDE',
    color: '#a855f7',
  },
  {
    id: 'action-feedback',
    label: 'Share User Feedback',
    description: 'Direct Google Form link to suggest features & report issues',
    keywords: ['feedback', 'share feedback', 'google form', 'form', 'gform', 'survey', 'report issue', 'suggest', 'review', 'rating'],
    icon: MessageSquareHeart,
    url: 'https://forms.gle/SBwAELPdwsbXjFpk8',
    external: true,
    badge: 'GOOGLE FORM',
    color: '#ec4899',
  },
];

/* ── Central Searchable Settings & System Registry ─────── */
export const SETTINGS_ITEMS = [
  {
    id: 'profile',
    label: 'Profile & Google Account',
    description: 'Update display name, avatar picture & Google OAuth account info',
    keywords: ['profile', 'name', 'avatar', 'photo', 'picture', 'account', 'user', 'display', 'google', 'oauth', 'google sign in'],
    icon: UserIcon,
    path: '/settings',
    navState: { openModal: 'editProfile' },
    color: '#818cf8',
  },
  {
    id: 'password',
    label: 'Password & Security',
    description: 'Update password, forgot/reset recovery & enhanced credential security',
    keywords: ['password', 'security', 'login', 'change password', 'reset', 'credentials', 'auth', 'protection', 'forgot password'],
    icon: Key,
    path: '/settings',
    navState: { openModal: 'changePassword' },
    color: '#f59e0b',
  },
  {
    id: 'appearance',
    label: 'Appearance & Bloom Themes',
    description: 'Color themes with unified Dark Mode toggle, notebook styles & circular bloom transitions',
    keywords: ['theme', 'dark', 'light', 'appearance', 'color', 'notebook', 'style', 'palette', 'mode', 'bloom', 'ripple', 'transition'],
    icon: Palette,
    path: '/settings/appearance',
    color: '#34d399',
  },
  {
    id: 'top-bar-quotes',
    label: 'Top Bar Hourly Quotes & Split Nav',
    description: 'Toggle hourly typewriter quotes & unified/divided top bubble bars',
    keywords: ['quote', 'quotes', 'hourly quote', 'typewriter', 'thought of the hour', 'top bar', 'nav bar', 'bubble bar', 'split', 'divide', 'join', 'interaction'],
    icon: Quote,
    path: '/settings/appearance',
    settingKey: 'topBarQuotes',
    color: '#818cf8',
  },
  {
    id: 'odee-buddy',
    label: 'Odee Tutorial Buddy & Themes',
    description: 'Rename buddy, pick bright light palettes, idle mood, orb & position',
    keywords: ['odee', 'buddy', 'tutorial', 'guide', 'tour', 'assistant', 'dots', 'orb', 'face', 'rename', 'light theme', 'pastel', 'settings'],
    icon: Sparkles,
    path: '/settings/odee',
    settingKey: 'showOdee',
    color: '#38bdf8',
  },
  {
    id: 'sensory',
    label: 'Interactive & Sensory Dynamics',
    description: 'Audio chimes, tactile spring physics, nav badges & ambient waves',
    keywords: ['sound', 'audio', 'chime', 'bell', 'sound effects', 'haptic', 'spring', 'physics', 'wave', 'sensory', 'dynamics', 'interaction', 'due badges'],
    icon: Sparkles,
    path: '/settings/appearance',
    color: '#06b6d4',
  },
  {
    id: 'notifications',
    label: 'Notifications & Alerts',
    description: 'Browser desktop notifications for deadlines & schedule',
    keywords: ['notification', 'alert', 'reminder', 'deadline', 'bell', 'push', 'desktop', 'browser alert'],
    icon: Bell,
    path: '/settings',
    color: '#f472b6',
  },
  {
    id: 'feedback-section',
    label: 'User Feedback & Suggestions',
    description: 'Submit feedback via Google Form or suggest improvements',
    keywords: ['feedback', 'user feedback', 'google form', 'gform', 'survey', 'form', 'suggestions', 'report', 'support'],
    icon: MessageSquareHeart,
    path: '/settings',
    url: 'https://forms.gle/SBwAELPdwsbXjFpk8',
    color: '#ec4899',
  },
  {
    id: 'app-info',
    label: 'App Info (v5.1)',
    description: 'Build #OD-5.1-1, Latest Updates changelog & all systems normal status',
    keywords: ['info', 'app info', 'version', 'build', 'v5.1', 'od-5.1-1', 'phase4', 'release date', 'system info', 'status', 'changelog', 'latest updates', 'developer', 'updates', 'whats new', 'odee', 'swipe', 'echo grid', 'one-stroke', 'reaction speed', 'install app', 'pwa', 'christmas', 'snowfall', 'festivals', 'share event'],
    icon: Info,
    path: '/settings',
    navState: { openModal: 'changelog' },
    badge: 'v5.1',
    color: '#10b981',
  },
  {
    id: 'danger',
    label: 'Permanent Delete Account (Danger Zone)',
    description: 'Permanently delete your workspace account and wipe all cloud data',
    keywords: ['delete', 'permanent delete', 'delete account', 'remove', 'danger', 'terminate', 'deactivate', 'wipe', 'danger zone'],
    icon: Trash2,
    path: '/settings',
    navState: { openModal: 'deleteAccount' },
    color: '#f87171',
  },
];

export const THEME_SEARCH_KEYWORDS = {
  dark: ['dark', 'midnight', 'indigo', 'night', 'deep', 'black', 'dark mode', 'standard dark'],
  light: ['light', 'daylight', 'day', 'stone', 'white', 'bright', 'light mode', 'standard light'],
  'sky-mint': ['sky mint', 'sky', 'mint', 'bright light', 'pastel blue', 'light'],
  'sky-mint-dark': ['sky mint dark', 'dark sky mint', 'sky', 'mint', 'dark', 'twilight blue'],
  'peach-bloom': ['peach bloom', 'peach', 'coral', 'warm pastel', 'bright light', 'light'],
  'peach-bloom-dark': ['peach bloom dark', 'dark peach bloom', 'peach', 'coral', 'dark', 'ember peach'],
  'cotton-candy': ['cotton candy', 'pastel', 'lilac', 'pink', 'bright light', 'light'],
  'cotton-candy-dark': ['cotton candy dark', 'dark cotton candy', 'fuchsia', 'lilac', 'dark'],
  'sunny-citrus': ['sunny citrus', 'citrus', 'yellow', 'lemon', 'tangerine', 'bright light', 'light'],
  'sunny-citrus-dark': ['sunny citrus dark', 'dark sunny citrus', 'citrus', 'gold', 'dark'],
  'matcha-frost': ['matcha frost', 'matcha', 'mint green', 'pastel green', 'bright light', 'light'],
  'matcha-frost-dark': ['matcha frost dark', 'dark matcha frost', 'matcha', 'forest', 'dark'],
  'pearl-rose': ['pearl rose', 'pearl', 'rosewater', 'soft pink', 'bright light', 'light'],
  'pearl-rose-dark': ['pearl rose dark', 'dark pearl rose', 'rose', 'pearl', 'dark'],
  'aurora-ice': ['aurora ice', 'ice', 'icy cyan', 'periwinkle', 'bright light', 'light'],
  'aurora-ice-dark': ['aurora ice dark', 'dark aurora ice', 'arctic', 'cyan', 'dark'],
  christmas: ['christmas', 'xmas', 'winter', 'snow', 'snowfall', 'holiday', 'santa', 'festive', 'red', 'green', 'light'],
  'christmas-dark': ['christmas dark', 'xmas dark', 'dark christmas', 'winter night', 'snowfall dark', 'holiday dark', 'evergreen'],
  'notebook-light': ['notebook', 'notebook light', 'journal', 'parchment', 'paper', 'writer', 'book', 'sepia', 'ruled paper', 'study', 'ivory'],
  'notebook-dark': ['notebook', 'notebook dark', 'journal', 'obsidian', 'brass', 'leather', 'dark notebook', 'dark journal', 'spine', 'vintage'],
};

/* ── Recent Searches Persistence ───────────────────────── */
export function getRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(entry) {
  if (!entry || !entry.label) return getRecentSearches();
  try {
    const current = getRecentSearches();
    const deduped = current.filter((x) => x.key !== entry.key);
    const next = [{ ...entry, ts: Date.now() }, ...deduped].slice(0, 5);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_STORAGE_KEY);
  } catch {}
  return [];
}

/* ── Fuzzy & Typo-Tolerant Scorer ──────────────────────── */
function isEditDistanceAtMost1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a === b) return true;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}

function isAcronymOrSubseq(q, text) {
  if (q.length < 2) return false;
  const words = text.split(/[\s&/+-]+/).filter(Boolean);
  const acronym = words.map((w) => w[0]).join('');
  if (acronym.includes(q)) return true;

  // Tight subsequence: characters appear in order within reasonable span
  let qi = 0;
  let firstMatch = -1;
  let lastMatch = -1;
  for (let ti = 0; ti < text.length && qi < q.length; ti++) {
    if (text[ti] === q[qi]) {
      if (firstMatch === -1) firstMatch = ti;
      lastMatch = ti;
      qi++;
    }
  }
  return qi === q.length && lastMatch - firstMatch <= q.length * 3 + 2;
}

export function scoreField(query, primary = '', description = '', keywords = []) {
  const q = query.toLowerCase().trim();
  if (!q) return 0;

  const p = (primary || '').toLowerCase();
  const d = (description || '').toLowerCase();
  let best = 0;

  if (p === q) best = Math.max(best, 100);
  else if (p.startsWith(q)) best = Math.max(best, 88);
  else if (p.split(/\s+/).some((w) => w.startsWith(q))) best = Math.max(best, 76);
  else if (p.includes(q)) best = Math.max(best, 64);

  for (const rawKw of keywords) {
    const kw = rawKw.toLowerCase();
    if (kw === q) best = Math.max(best, 72);
    else if (kw.startsWith(q) || q.startsWith(kw)) best = Math.max(best, 56);
    else if (kw.includes(q)) best = Math.max(best, 44);
  }

  if (d.includes(q)) best = Math.max(best, 34);

  // Typo tolerance (1-edit on words >= 4 chars) & acronym / tight subsequence
  if (best === 0 && q.length >= 2) {
    if (isAcronymOrSubseq(q, p)) best = Math.max(best, 26);

    if (q.length >= 4) {
      const tokens = [...p.split(/\s+/), ...keywords.flatMap((k) => k.toLowerCase().split(/\s+/))];
      for (const tok of tokens) {
        if (tok.length >= 4 && isEditDistanceAtMost1(q, tok.slice(0, Math.max(tok.length, q.length)))) {
          best = Math.max(best, 28);
          break;
        }
        if (tok.length >= 4 && isEditDistanceAtMost1(q, tok)) {
          best = Math.max(best, 30);
          break;
        }
      }
    }
  }

  return best;
}

/* ── Highlight Helper ──────────────────────────────────── */
export function splitHighlight(text, query) {
  const q = (query || '').trim();
  if (!text || !q) return [{ text: text || '', match: false }];

  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return [{ text, match: false }];

  const parts = [];
  if (idx > 0) parts.push({ text: text.slice(0, idx), match: false });
  parts.push({ text: text.slice(idx, idx + q.length), match: true });
  if (idx + q.length < text.length) {
    parts.push({ text: text.slice(idx + q.length), match: false });
  }
  return parts;
}

/* ── Context-Aware Dynamic Search Runner ───────────────── */
export function runDynamicSearch({
  query,
  pathname = '/',
  tasks = [],
  notes = [],
  events = [],
  themes = [],
  settings = {},
  isDark = false,
  isMobile = false,
  bestZenTime = null,
}) {
  const q = (query || '').toLowerCase().trim();

  // Enrich items with live runtime badges and hide desktop-only split-bar items on phones
  const livePages = PAGE_ITEMS.map((p) => {
    if (p.id === 'page-bubble-pop' && bestZenTime) {
      return { ...p, badge: `BEST ${formatStopwatch(bestZenTime)}` };
    }
    if (p.id === 'page-appearance' && isMobile) {
      return {
        ...p,
        description: 'Color themes with Dark Mode, ambient waves & sensory physics',
        keywords: p.keywords.filter((kw) => kw !== 'quotes' && kw !== 'top bar'),
      };
    }
    return p;
  });

  const liveActions = ACTION_ITEMS.filter(
    (a) => !(isMobile && a.id === 'action-toggle-quotes')
  ).map((a) => {
    if (a.id === 'action-toggle-quotes') {
      const isOn = settings?.topBarQuotes !== false;
      return { ...a, badge: isOn ? 'ON' : 'OFF' };
    }
    if (a.id === 'action-toggle-dark-mode') {
      return {
        ...a,
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        badge: isDark ? 'DARK' : 'LIGHT',
      };
    }
    return a;
  });

  const liveSettings = SETTINGS_ITEMS.filter(
    (s) => !(isMobile && s.id === 'top-bar-quotes')
  ).map((s) => {
    if (s.id === 'top-bar-quotes') {
      const isOn = settings?.topBarQuotes !== false;
      return { ...s, badge: isOn ? 'ON' : 'OFF' };
    }
    return s;
  });

  if (!q) {
    // Context-aware default sorting based on current route
    const prioritizedActions = [...liveActions].sort((a, b) => {
      const scorePath = (item) => {
        if (pathname.startsWith('/tasks') && item.id === 'action-task') return 10;
        if (pathname.startsWith('/notes') && item.id === 'action-note') return 10;
        if (pathname.startsWith('/calendar') && item.id === 'action-event') return 10;
        if (pathname.startsWith('/fun-zone') && item.id === 'action-bubble-pop') return 10;
        if (pathname.includes('appearance') && item.id === 'action-toggle-quotes') return 10;
        return 0;
      };
      return scorePath(b) - scorePath(a);
    });

    const prioritizedPages = [...livePages].sort((a, b) => {
      // Deprioritize current page slightly so user sees quick places to jump
      const aCur = a.path === pathname ? -1 : 0;
      const bCur = b.path === pathname ? -1 : 0;
      return bCur - aCur;
    });

    const activeTasks = tasks.filter((t) => t.status !== 'Completed');

    return {
      isDefault: true,
      pages: prioritizedPages.slice(0, 4),
      actions: prioritizedActions.slice(0, 5),
      settings: liveSettings.slice(0, 4),
      themes: themes.filter((t) => !t.comingSoon).slice(0, 4),
      tasks: activeTasks.slice(0, 3),
      notes: notes.slice(0, 3),
      events: events.slice(0, 3),
      sectionOrder: pathname.includes('settings') || pathname.includes('appearance')
        ? ['settings', 'themes', 'actions', 'pages', 'tasks', 'notes', 'events']
        : pathname.startsWith('/fun-zone')
        ? ['pages', 'actions', 'themes', 'settings', 'tasks', 'notes', 'events']
        : ['actions', 'pages', 'tasks', 'notes', 'events', 'settings', 'themes'],
    };
  }

  const isGenericThemeSearch = ['theme', 'themes', 'palette', 'palettes', 'color', 'colors', 'mode', 'modes', 'look', 'skin'].includes(q);
  const isGenericPageSearch = ['page', 'pages', 'navigate', 'goto', 'go to', 'open', 'view', 'screen'].includes(q);
  const isGenericActionSearch = ['action', 'actions', 'create', 'new', 'add', '+', 'quick', 'make'].includes(q);
  const isGenericSettingsSearch = ['setting', 'settings', 'config', 'preference', 'preferences', 'option', 'options', 'system'].includes(q);

  const scoreAndSort = (arr, getScore) =>
    arr
      .map((item) => ({ item, score: getScore(item) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

  const pagesScored = scoreAndSort(livePages, (p) =>
    isGenericPageSearch ? 50 : scoreField(q, p.label, p.description, p.keywords)
  );
  const actionsScored = scoreAndSort(liveActions, (a) =>
    isGenericActionSearch ? 50 : scoreField(q, a.label, a.description, a.keywords)
  );
  const settingsScored = scoreAndSort(liveSettings, (s) =>
    isGenericSettingsSearch ? 50 : scoreField(q, s.label, s.description, s.keywords)
  );
  const themesScored = scoreAndSort(
    themes.filter((t) => !t.comingSoon),
    (t) =>
      isGenericThemeSearch
        ? 50
        : scoreField(q, t.name, `${t.description || ''} ${t.mode || ''}`, [
            t.id,
            ...(THEME_SEARCH_KEYWORDS[t.id] || []),
          ])
  );
  const tasksScored = scoreAndSort(tasks, (t) =>
    scoreField(q, t.title, t.description, [t.priority || '', t.status || '', t.category || ''])
  );
  const notesScored = scoreAndSort(notes, (n) =>
    scoreField(q, n.title, n.description, [n.category || '', ...(n.tags || [])])
  );
  const eventsScored = scoreAndSort(events, (ev) =>
    scoreField(q, ev.title, ev.description, [ev.category || '', ev.date || ''])
  );

  // Rank section order dynamically by highest top match score!
  const sectionCandidates = [
    { key: 'pages', top: pagesScored[0]?.score || 0 },
    { key: 'actions', top: actionsScored[0]?.score || 0 },
    { key: 'settings', top: settingsScored[0]?.score || 0 },
    { key: 'themes', top: themesScored[0]?.score || 0 },
    { key: 'tasks', top: tasksScored[0]?.score || 0 },
    { key: 'notes', top: notesScored[0]?.score || 0 },
    { key: 'events', top: eventsScored[0]?.score || 0 },
  ];
  sectionCandidates.sort((a, b) => b.top - a.top);

  return {
    isDefault: false,
    pages: pagesScored.map((x) => x.item),
    actions: actionsScored.map((x) => x.item),
    settings: settingsScored.map((x) => x.item),
    themes: themesScored.map((x) => x.item),
    tasks: tasksScored.map((x) => x.item),
    notes: notesScored.map((x) => x.item),
    events: eventsScored.map((x) => x.item),
    sectionOrder: sectionCandidates.map((s) => s.key),
  };
}
