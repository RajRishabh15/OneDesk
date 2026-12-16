import { useMemo, useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Search,
  ChevronUp,
  Bell,
  LogOut,
  User as UserIcon,
  Gamepad2,
  LayoutGrid,
  MoreHorizontal,
  CircleCheck,
  CalendarDays,
  CheckSquare,
  FileText,
  CalendarPlus,
  X,
  StickyNote,
  Calendar,
  Sliders,
  Home,
  Settings,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  Palette,
  Key,
  Database,
  Trash2,
  MessageSquareHeart,
  ExternalLink,
  Info,
  Navigation,
  Compass,
  MessageSquare,
  CircleDot,
  Quote,
  Clock,
  Pencil,
  Download,
} from 'lucide-react';
import {
  getInstallSnapshot,
  subscribeInstallState,
  triggerAppInstall,
} from '../utils/pwaInstall';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme, THEMES, isLightThemeMode, getDisplayThemes } from '../context/ThemeContext';
import {
  runDynamicSearch,
  getRecentSearches,
  saveRecentSearch,
  clearRecentSearches,
  splitHighlight,
} from '../utils/searchEngine';
import OneDeskLogo from './OneDeskLogo';
import SlidingIndicator from './SlidingHighlight';
import ProfileEditModal from './ProfileEditModal';
import LogoutConfirmModal from './LogoutConfirmModal';

/* ── 24 Curated Hourly Thoughts (1 Quote Per Hour) ── */
const HOURLY_THOUGHTS = [
  { text: "Rest and recharge; tomorrow's victories begin with tonight's peace.", author: "OneDesk" },
  { text: "Quiet hours are when deep ideas take root.", author: "Cal Newport" },
  { text: "In stillness, clarity emerges effortlessly.", author: "Marcus Aurelius" },
  { text: "Rest is not a luxury; it is a biological necessity.", author: "Matthew Walker" },
  { text: "A fresh dawn brings new strength and endless possibilities.", author: "Robin Sharma" },
  { text: "Win the morning, win the day.", author: "Tim Ferriss" },
  { text: "The secret of getting ahead is simply getting started.", author: "Mark Twain" },
  { text: "Make each day your personal masterpiece.", author: "John Wooden" },
  { text: "Focus on what truly moves the needle today.", author: "Robin Sharma" },
  { text: "Focus on being productive instead of merely busy.", author: "Tim Ferriss" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
  { text: "Simplicity boils down to: identify the essential, eliminate the rest.", author: "Leo Babauta" },
  { text: "Small daily improvements over time compound into stunning results.", author: "Robin Sharma" },
  { text: "Do what you can, with what you have, right where you are.", author: "Theodore Roosevelt" },
  { text: "Deep work creates rare and irreplaceable value.", author: "Cal Newport" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "Your future is created by what you do today, not tomorrow.", author: "Peter Drucker" },
  { text: "Progress over perfection, every single day.", author: "OneDesk" },
  { text: "Reflect on today's progress; every finished step counts.", author: "OneDesk" },
  { text: "Celebrate the small wins along the way.", author: "James Clear" },
  { text: "Unwind your mind; you gave your best effort today.", author: "OneDesk" },
  { text: "Peace of mind is the ultimate form of productivity.", author: "Naval Ravikant" },
  { text: "A peaceful evening prepares the canvas for tomorrow.", author: "OneDesk" },
  { text: "Rest deeply, reflect gently, and dream boldly.", author: "OneDesk" },
];

const navLinks = [
  { to: '/',          label: 'Home',     icon: Home,        end: true },
  { to: '/tasks',     label: 'Tasks',    icon: CheckSquare },
  { to: '/notes',     label: 'Notes',    icon: StickyNote },
  { to: '/calendar',  label: 'Schedule', icon: Calendar },
];

export default function TopNavPill() {
  const { user } = useAuth();
  const { tasks, notes, events } = useData();
  const { settings, toggleSetting, playChime } = useSettings();
  const { theme, setTheme, isDark, toggleDarkMode } = useTheme();
  const navigate = useNavigate();
  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';
  const isLight = isLightThemeMode(theme);

  const [query, setQuery]                       = useState('');
  const [searchOpen, setSearchOpen]             = useState(false);
  const [searchRendered, setSearchRendered]   = useState(false);
  const [searchAnimating, setSearchAnimating] = useState(false);
  const [activeIndex, setActiveIndex]           = useState(0);
  const [recentSearches, setRecentSearches]     = useState(() => getRecentSearches());
  const [isMobileView, setIsMobileView]         = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    function onResize() {
      setIsMobileView(window.innerWidth < 768);
    }
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  /* ── Fluid Fly-Up & Fly-Down Animation Lifecycle ── */
  useEffect(() => {
    if (searchOpen) {
      setSearchRendered(true);
      const r1 = requestAnimationFrame(() => {
        const r2 = requestAnimationFrame(() => {
          setSearchAnimating(true);
          if (window.innerWidth >= 768) {
            desktopSearchInputRef.current?.focus();
          } else {
            mobileSearchInputRef.current?.focus();
          }
        });
        return () => cancelAnimationFrame(r2);
      });
      return () => cancelAnimationFrame(r1);
    } else {
      setSearchAnimating(false);
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setSearchRendered(false);
        return;
      }
      const timer = setTimeout(() => {
        setSearchRendered(false);
      }, 260);
      return () => clearTimeout(timer);
    }
  }, [searchOpen]);
  const [profileOpen, setProfileOpen]           = useState(false);
  const [editProfileOpen, setEditProfileOpen]   = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [installState, setInstallState]         = useState(() => getInstallSnapshot());

  useEffect(() => subscribeInstallState(setInstallState), []);
  const [notifOpen, setNotifOpen]               = useState(false);
  const [notifRendered, setNotifRendered]       = useState(false);

  /* ── Smooth Slide-Down (Open) & Slide-Up (Close) Notification Lifecycle ── */
  useEffect(() => {
    if (notifOpen) {
      setNotifRendered(true);
    } else if (notifRendered) {
      const timer = setTimeout(() => {
        setNotifRendered(false);
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [notifOpen, notifRendered]);
  const [mobileQuickSheetOpen, setMobileQuickSheetOpen] = useState(false);
  const location = useLocation();
  const moreSheetBackdropRef = useRef(null);
  const moreSheetPanelRef = useRef(null);
  const moreSheetHandleRef = useRef(null);
  const moreSheetCloseTimerRef = useRef(null);
  const lastMoreDragAtRef = useRef(0);
  const moreSheetGestureRef = useRef({
    down: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    dy: 0,
    startTime: 0,
  });
  const desktopDockRef = useRef(null);
  const mobileDockRef = useRef(null);

  const activeDockKey =
    location.pathname === '/'
      ? '/'
      : ['/tasks', '/calendar', '/notes'].find((p) => location.pathname.startsWith(p)) || null;

  useEffect(() => {
    setMobileQuickSheetOpen(false);
  }, [location.pathname]);

  /* ── Smooth Interactive Swipe-Down-to-Close for Mobile More Sheet ── */
  useEffect(() => {
    const panelEl = moreSheetPanelRef.current;
    const backdropEl = moreSheetBackdropRef.current;
    const handleEl = moreSheetHandleRef.current;

    const resetHandle = () => {
      if (!handleEl) return;
      handleEl.style.transform = '';
      handleEl.style.opacity = '';
      handleEl.style.background = 'var(--text-muted)';
    };

    const resetSheetInline = () => {
      if (panelEl) {
        panelEl.style.transform = '';
        panelEl.style.transition = '';
      }
      if (backdropEl) {
        backdropEl.style.opacity = '';
        backdropEl.style.transition = '';
      }
      resetHandle();
    };

    if (!mobileQuickSheetOpen || !panelEl) {
      resetHandle();
      return;
    }

    clearTimeout(moreSheetCloseTimerRef.current);
    resetSheetInline();

    let snapResetTimer = null;

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const inHeader = Boolean(e.target.closest?.('[data-more-drag-header="true"]'));
      if (!inHeader && (panelEl.scrollTop || 0) > 2) return;

      clearTimeout(snapResetTimer);
      moreSheetGestureRef.current = {
        down: true,
        dragging: false,
        inHeader,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dy: 0,
        startTime: performance.now(),
      };
    };

    const onPointerMove = (e) => {
      const g = moreSheetGestureRef.current;
      if (!g.down || e.pointerId !== g.pointerId) return;

      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      g.dy = dy;

      if (!g.dragging) {
        if (!g.inHeader && (dy < -6 || (panelEl.scrollTop || 0) > 2)) {
          g.down = false;
          return;
        }
        if (Math.abs(dx) > 8 && Math.abs(dx) >= Math.abs(dy)) {
          g.down = false;
          return;
        }
        if (dy < 8 || dy < Math.abs(dx) * 1.1) return;
        g.dragging = true;
      }

      panelEl.style.transition = 'none';
      const ty = dy >= 0 ? dy : dy * 0.14;
      const scale = dy > 0 ? Math.max(0.96, 1 - dy / 3600) : 1;
      panelEl.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;

      if (backdropEl) {
        backdropEl.style.transition = 'none';
        backdropEl.style.opacity = String(Math.max(0.08, 1 - Math.max(0, dy) / 340).toFixed(3));
      }

      if (handleEl) {
        const ready = dy >= 64;
        handleEl.style.transform = ready ? 'scaleX(1.3)' : 'scaleX(1.08)';
        handleEl.style.opacity = ready ? '0.9' : '0.55';
        handleEl.style.background = ready ? 'var(--accent-color)' : 'var(--text-muted)';
      }
    };

    const onTouchMove = (e) => {
      if (moreSheetGestureRef.current.dragging && e.cancelable) {
        e.preventDefault();
      }
    };

    const finishGesture = (e) => {
      const g = moreSheetGestureRef.current;
      if (!g.down || (e.pointerId !== undefined && e.pointerId !== g.pointerId)) return;

      const wasDragging = g.dragging;
      const dy = g.dy;
      const elapsed = Math.max(1, performance.now() - g.startTime);
      g.down = false;
      g.dragging = false;
      g.pointerId = null;
      resetHandle();

      if (!wasDragging) return;

      lastMoreDragAtRef.current = performance.now();
      const velocity = dy / elapsed;

      if (dy >= 64 || (dy >= 28 && velocity >= 0.42)) {
        if (playChime) playChime('pop');
        panelEl.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
        panelEl.style.transform = 'translate3d(0, 105%, 0)';
        if (backdropEl) {
          backdropEl.style.transition = 'opacity 220ms ease';
          backdropEl.style.opacity = '0';
        }
        clearTimeout(moreSheetCloseTimerRef.current);
        moreSheetCloseTimerRef.current = setTimeout(() => {
          setMobileQuickSheetOpen(false);
          requestAnimationFrame(resetSheetInline);
        }, 230);
      } else {
        panelEl.style.transition = 'transform 320ms cubic-bezier(0.22, 1.18, 0.36, 1)';
        panelEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
        if (backdropEl) {
          backdropEl.style.transition = 'opacity 220ms ease';
          backdropEl.style.opacity = '1';
        }
        snapResetTimer = setTimeout(resetSheetInline, 320);
      }
    };

    panelEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    panelEl.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);

    return () => {
      clearTimeout(snapResetTimer);
      clearTimeout(moreSheetCloseTimerRef.current);
      moreSheetGestureRef.current.down = false;
      moreSheetGestureRef.current.dragging = false;
      panelEl.removeEventListener('pointerdown', onPointerDown);
      panelEl.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishGesture);
      window.removeEventListener('pointercancel', finishGesture);
    };
  }, [mobileQuickSheetOpen, playChime]);

  const desktopSearchBoxRef   = useRef(null);
  const desktopSearchInputRef = useRef(null);
  const mobileSearchInputRef  = useRef(null);
  const profileRef            = useRef(null);
  const mobileProfileRef      = useRef(null);
  const mobileProfileDropdownRef = useRef(null);
  const desktopNotifRef       = useRef(null);
  const mobileNotifRef        = useRef(null);
  const mobileNotifDropdownRef   = useRef(null);
  const mobileSearchDropdownRef  = useRef(null);

  function handleLogout() {
    if (playChime) playChime('pop');
    setProfileOpen(false);
    setLogoutConfirmOpen(true);
  }

  /* ── Helper to dismiss all top nav dropdowns safely ── */
  function closeAllDropdowns() {
    setProfileOpen(false);
    setNotifOpen(false);
    setSearchOpen(false);
  }

  /* ── Ctrl+K & Escape ── */
  useEffect(() => {
    function onKey(e) {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => {
          if (window.innerWidth >= 768) {
            desktopSearchInputRef.current?.focus();
          } else {
            mobileSearchInputRef.current?.focus();
          }
        }, 60);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileOpen(false);
        setNotifOpen(false);
        setMobileQuickSheetOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    let bestZenTime = null;
    try {
      const v = parseInt(localStorage.getItem('onedesk_funzone_best_time') || '0', 10);
      if (v > 0) bestZenTime = v;
    } catch {}

    return runDynamicSearch({
      query,
      pathname: location.pathname,
      tasks,
      notes,
      events,
      themes: getDisplayThemes(isDark),
      settings,
      isDark,
      isMobile: isMobileView,
      bestZenTime,
    });
  }, [query, location.pathname, notes, tasks, events, settings, searchOpen, isDark, isMobileView]);

  const totalResultsCount =
    results.pages.length +
    results.actions.length +
    results.settings.length +
    results.themes.length +
    results.tasks.length +
    results.notes.length +
    results.events.length;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, searchOpen]);

  function handleSelectSearchResult(item, type) {
    if (playChime) playChime('pop');

    if (item && type !== 'recent') {
      const recentEntry =
        type === 'theme'
          ? { key: `theme-${item}`, label: THEMES.find((t) => t.id === item)?.name || item, type: 'theme', payload: item }
          : type === 'task'
          ? { key: `task-${item.id}`, label: item.title, type: 'task', payload: { id: item.id, title: item.title } }
          : type === 'note'
          ? { key: `note-${item.id}`, label: item.title, type: 'note', payload: { id: item.id, title: item.title } }
          : type === 'event'
          ? { key: `event-${item.id}`, label: item.title, type: 'event', payload: { id: item.id, title: item.title } }
          : item.id
          ? { key: `${type}-${item.id}`, label: item.label, type, payload: item }
          : null;

      if (recentEntry) {
        setRecentSearches(saveRecentSearch(recentEntry));
      }
    }

    setSearchOpen(false);
    setQuery('');

    if (type === 'theme') {
      setTheme(item);
      if (playChime) playChime('success');
      return;
    }

    if (item?.action === 'toggleDarkMode') {
      toggleDarkMode();
      if (playChime) playChime('success');
      return;
    }

    if (item?.action === 'toggleTopBarQuotes') {
      if (!isMobileView) {
        toggleSetting?.('topBarQuotes');
      }
      return;
    }

    if (item?.action === 'openOdee') {
      window.dispatchEvent(new CustomEvent('onedesk:open-odee'));
      return;
    }

    if (item?.action === 'quickCreateTask') {
      navigate('/tasks', { state: { createTask: true, prefillTitle: item.prefill } });
      return;
    }
    if (item?.action === 'quickCreateNote') {
      navigate('/notes', { state: { createNote: true, prefillTitle: item.prefill } });
      return;
    }
    if (item?.action === 'quickCreateEvent') {
      navigate('/calendar', { state: { createEvent: true, prefillTitle: item.prefill } });
      return;
    }

    if (item?.url) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
      return;
    }

    if (item?.action === 'newTask') {
      navigate('/tasks', { state: { createTask: true } });
      return;
    }
    if (item?.action === 'newNote') {
      navigate('/notes', { state: { createNote: true } });
      return;
    }
    if (item?.action === 'newEvent') {
      navigate('/calendar', { state: { createEvent: true } });
      return;
    }

    if (item?.path) {
      navigate(item.path, { state: item.navState || {} });
      return;
    }

    if (type === 'task') {
      navigate('/tasks', item?.id ? { state: { openTaskId: item.id } } : undefined);
      return;
    }
    if (type === 'note') {
      navigate('/notes', item?.id ? { state: { openNoteId: item.id } } : undefined);
      return;
    }
    if (type === 'event') {
      navigate('/calendar', item?.id ? { state: { openEventId: item.id } } : undefined);
      return;
    }
  }

  const visibleRecentSearches = useMemo(
    () =>
      isMobileView
        ? recentSearches.filter(
            (rec) => rec.key !== 'action-action-toggle-quotes' && rec.key !== 'setting-top-bar-quotes'
          )
        : recentSearches,
    [recentSearches, isMobileView]
  );

  // Build ordered navigable items matching rendered sections for Up/Down/Enter keyboard nav
  const flatSearchActions = useMemo(() => {
    const list = [];
    const qTrim = query.trim();

    if (results.isDefault && visibleRecentSearches.length > 0) {
      visibleRecentSearches.forEach((rec) => {
        list.push({
          key: `recent-${rec.key}`,
          trigger: () => handleSelectSearchResult(rec.payload, rec.type),
        });
      });
    }

    const order = results.sectionOrder || ['pages', 'actions', 'settings', 'themes', 'tasks', 'notes', 'events'];
    order.forEach((sec) => {
      if (sec === 'pages') {
        results.pages.forEach((item) =>
          list.push({ key: `page-${item.id}`, trigger: () => handleSelectSearchResult(item, 'page') })
        );
      } else if (sec === 'actions') {
        results.actions.forEach((item) =>
          list.push({ key: `action-${item.id}`, trigger: () => handleSelectSearchResult(item, 'action') })
        );
      } else if (sec === 'settings') {
        results.settings.forEach((item) =>
          list.push({ key: `setting-${item.id}`, trigger: () => handleSelectSearchResult(item, 'setting') })
        );
      } else if (sec === 'themes') {
        results.themes.forEach((t) =>
          list.push({ key: `theme-${t.id}`, trigger: () => handleSelectSearchResult(t.id, 'theme') })
        );
      } else if (sec === 'tasks') {
        results.tasks.slice(0, 4).forEach((t) =>
          list.push({ key: `task-${t.id}`, trigger: () => handleSelectSearchResult(t, 'task') })
        );
      } else if (sec === 'notes') {
        results.notes.slice(0, 4).forEach((n) =>
          list.push({ key: `note-${n.id}`, trigger: () => handleSelectSearchResult(n, 'note') })
        );
      } else if (sec === 'events') {
        results.events.slice(0, 4).forEach((ev) =>
          list.push({ key: `event-${ev.id}`, trigger: () => handleSelectSearchResult(ev, 'event') })
        );
      }
    });

    if (qTrim.length >= 2) {
      list.push({
        key: 'quick-task-fallback',
        trigger: () => handleSelectSearchResult({ action: 'quickCreateTask', prefill: qTrim }, 'action'),
      });
      list.push({
        key: 'quick-note-fallback',
        trigger: () => handleSelectSearchResult({ action: 'quickCreateNote', prefill: qTrim }, 'action'),
      });
      list.push({
        key: 'quick-event-fallback',
        trigger: () => handleSelectSearchResult({ action: 'quickCreateEvent', prefill: qTrim }, 'action'),
      });
    }

    return list;
  }, [results, query, visibleRecentSearches]);

  const activeItemKey = flatSearchActions[activeIndex]?.key || null;

  function handleSearchInputKeyDown(e) {
    if (flatSearchActions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flatSearchActions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flatSearchActions.length) % flatSearchActions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatSearchActions[activeIndex] || flatSearchActions[0];
      target?.trigger();
    }
  }

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  /* ── Exactly 1 Quote Per Hour ── */
  const [hourlyThought, setHourlyThought] = useState(() => {
    const currentHour = new Date().getHours();
    return HOURLY_THOUGHTS[currentHour % HOURLY_THOUGHTS.length];
  });

  useEffect(() => {
    function syncHourlyQuote() {
      const currentHour = new Date().getHours();
      setHourlyThought(HOURLY_THOUGHTS[currentHour % HOURLY_THOUGHTS.length]);
    }
    const timer = setInterval(syncHourlyQuote, 30000);
    return () => clearInterval(timer);
  }, []);

  const showQuoteBar = settings?.topBarQuotes !== false;

  /* ── Typewriter Effect for Thought of the Hour ── */
  const [typedChars, setTypedChars] = useState(0);
  const [typingComplete, setTypingComplete] = useState(false);
  const [typewriterReplayKey, setTypewriterReplayKey] = useState(0);

  useEffect(() => {
    if (showQuoteBar) {
      setTypewriterReplayKey(k => k + 1);
    }
  }, [showQuoteBar]);

  useEffect(() => {
    setTypedChars(0);
    setTypingComplete(false);

    const fullText = hourlyThought?.text || '';
    let charIdx = 0;

    const interval = setInterval(() => {
      charIdx += 1;
      setTypedChars(charIdx);
      if (charIdx >= fullText.length) {
        clearInterval(interval);
        setTypingComplete(true);
      }
    }, 38);

    return () => clearInterval(interval);
  }, [hourlyThought, typewriterReplayKey]);

  const todayStr = useMemo(() => {
    const d = new Date(now);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, [now]);

  const tomorrowStr = useMemo(() => {
    const d = new Date(now + 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, [now]);

  const dueSoon = useMemo(() => {
    return tasks
      .filter(t => t.status !== 'Completed' && t.dueDate && t.dueDate <= tomorrowStr)
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }, [tasks, tomorrowStr]);

  const todayEvents = useMemo(() => {
    return events.filter(ev => ev.date === todayStr);
  }, [events, todayStr]);

  const totalAlerts = dueSoon.length + todayEvents.length;

  const initials = useMemo(() => {
    const raw = (user?.name || user?.email || 'U').trim();
    return raw ? raw[0].toUpperCase() : 'U';
  }, [user]);

  return (
    <>
      {/* ── Global Dismiss Backdrop for Open Dropdowns ── */}
      {(profileOpen || notifOpen || searchOpen || searchRendered) && (
        <div
          className="fixed inset-0 z-30 pointer-events-auto select-none cursor-default overlay-backdrop md:bg-transparent md:backdrop-blur-none animate-fade-in"
          aria-hidden="true"
          style={{ WebkitTapHighlightColor: 'transparent' }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseUp={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            e.stopPropagation();
            closeAllDropdowns();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            closeAllDropdowns();
          }}
        />
      )}
      {/* ════════════════════════════════════════════
          DESKTOP TOP NAV BAR  (md+)
          Joined bar with Quote Typewriter when topBarQuotes is ON;
          Smoothly splits into dual corner bubble bars when OFF.
      ════════════════════════════════════════════ */}
      <header className="hidden md:flex fixed top-4 sm:top-5 inset-x-0 z-40 justify-center px-4 sm:px-6 md:px-8 pointer-events-none select-none">
        <div className="relative flex items-center justify-between w-full max-w-7xl min-h-[54px]">
          {/* ── Unified Bar Backdrop Layer (smoothly expands to join or diminishes from center to split) ── */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 rounded-3xl${isNotebook ? ' nb-bookmark-pill' : ''}`}
            style={{
              background:     'var(--bg-card-solid)',
              border:         '1px solid var(--border-card)',
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)',
              boxShadow:      isNotebook
                ? '0 6px 28px rgba(120,80,30,0.18), 0 1px 0 rgba(255,255,255,0.06) inset'
                : '0 12px 45px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.08) inset',
              opacity: showQuoteBar ? 1 : 0,
              transform: showQuoteBar ? 'scaleX(1) scaleY(1)' : 'scaleX(0.84) scaleY(0.92)',
              transformOrigin: 'center center',
              transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
              pointerEvents: showQuoteBar ? 'auto' : 'none',
            }}
          />

          {/* ── LEFT BUBBLE BAR: Logo & Website Name ────────── */}
          <div
            className={`pointer-events-auto relative z-10 flex items-center h-[54px] px-4 sm:px-5 rounded-3xl shrink-0${
              !showQuoteBar && isNotebook ? ' nb-bookmark-pill' : ''
            }`}
            style={{
              background: showQuoteBar ? 'transparent' : 'var(--bg-card-solid)',
              border: showQuoteBar ? '1px solid transparent' : '1px solid var(--border-card)',
              backdropFilter: showQuoteBar ? 'none' : 'blur(32px)',
              WebkitBackdropFilter: showQuoteBar ? 'none' : 'blur(32px)',
              boxShadow: showQuoteBar
                ? 'none'
                : isNotebook
                ? '0 6px 28px rgba(120,80,30,0.18), 0 1px 0 rgba(255,255,255,0.06) inset'
                : '0 12px 45px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.08) inset',
              transition: 'background-color 420ms ease, border-color 420ms ease, box-shadow 420ms ease',
            }}
          >
            <Link
              to="/"
              onClick={() => {
                if (playChime) playChime('pop');
                closeAllDropdowns();
              }}
              className="flex items-center gap-2.5 group shrink-0 active:scale-95 transition-transform"
            >
              <div className="transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_2px_8px_rgba(99,102,241,0.35)]">
                <OneDeskLogo size={28} />
              </div>
              <span
                className="font-display text-[16px] font-extrabold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                OneDesk
              </span>
              <span
                className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border leading-none shrink-0"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                v4.12
              </span>
            </Link>
          </div>

          {/* ── CENTER: Thought of the Hour Typewriter Pill (Smoothly expands or diminishes) ── */}
          <div
            className="hidden md:flex items-center justify-center relative z-10 overflow-hidden"
            style={{
              flex: showQuoteBar ? '1 1 0%' : '0 0 0px',
              maxWidth: showQuoteBar ? '580px' : '0px',
              marginLeft: showQuoteBar ? '16px' : '0px',
              marginRight: showQuoteBar ? '16px' : '0px',
              opacity: showQuoteBar ? 1 : 0,
              transform: showQuoteBar ? 'scale(1)' : 'scale(0.84)',
              pointerEvents: showQuoteBar ? 'auto' : 'none',
              transition:
                'max-width 480ms cubic-bezier(0.22, 1, 0.36, 1), flex-basis 480ms cubic-bezier(0.22, 1, 0.36, 1), margin 420ms ease, opacity 280ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            aria-hidden={!showQuoteBar}
          >
            <button
              type="button"
              tabIndex={showQuoteBar ? 0 : -1}
              onClick={() => {
                if (playChime) playChime('pop');
                setTypewriterReplayKey(k => k + 1);
              }}
              className="relative w-full h-[34px] rounded-full flex items-center px-3.5 border transition-all duration-300 overflow-hidden group cursor-pointer active:scale-[0.99]"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
              title="Thought of the Hour • Click to replay"
              aria-label="Thought of the hour"
            >
              <div className="flex items-center gap-2 text-[11.5px] font-medium select-none min-w-0 w-full">
                <Sparkles size={12} className="text-amber-400 shrink-0 transition-transform duration-300 group-hover:scale-125 group-hover:rotate-12" />
                <div className="min-w-0 flex-1 truncate text-left">
                  <span style={{ color: 'var(--text-primary)' }}>
                    &ldquo;{hourlyThought.text.slice(0, typedChars)}&rdquo;
                  </span>
                  <span
                    className="inline-block w-[1.5px] h-3.5 ml-0.5 align-middle animate-cursor-blink"
                    style={{ background: 'var(--accent-color)' }}
                  />
                  {typingComplete && (
                    <span
                      className="opacity-60 text-[10.5px] ml-1.5 animate-fade-in font-normal inline-block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      &mdash; {hourlyThought.author}
                    </span>
                  )}
                </div>
              </div>
            </button>
          </div>

          {/* ── RIGHT BUBBLE BAR: Fun Zone + Notifications + Account Profile ── */}
          <div
            className={`pointer-events-auto relative z-10 flex items-center gap-2.5 h-[54px] px-4 sm:px-5 rounded-3xl shrink-0${
              !showQuoteBar && isNotebook ? ' nb-bookmark-pill' : ''
            }`}
            style={{
              background: showQuoteBar ? 'transparent' : 'var(--bg-card-solid)',
              border: showQuoteBar ? '1px solid transparent' : '1px solid var(--border-card)',
              backdropFilter: showQuoteBar ? 'none' : 'blur(32px)',
              WebkitBackdropFilter: showQuoteBar ? 'none' : 'blur(32px)',
              boxShadow: showQuoteBar
                ? 'none'
                : isNotebook
                ? '0 6px 28px rgba(120,80,30,0.18), 0 1px 0 rgba(255,255,255,0.06) inset'
                : '0 12px 45px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.08) inset',
              transition: 'background-color 420ms ease, border-color 420ms ease, box-shadow 420ms ease',
            }}
          >
            {/* 1. Game Zone Button */}
            <button
              type="button"
              onClick={() => {
                if (playChime) playChime('pop');
                closeAllDropdowns();
                navigate('/fun-zone');
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 hover:scale-105 active:scale-95 border cursor-pointer group ${
                location.pathname.startsWith('/fun-zone') ? 'shadow-sm' : ''
              }`}
              style={
                location.pathname.startsWith('/fun-zone')
                  ? {
                      background: 'color-mix(in srgb, var(--accent-color) 16%, var(--bg-surface))',
                      borderColor: 'var(--accent-color)',
                      color: 'var(--accent-color)',
                    }
                  : {
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }
              }
              title="Fun Zone Arcade"
              aria-label="Fun Zone"
            >
              <div
                className="h-6 w-6 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm transition-transform duration-200 group-hover:rotate-6"
                style={{ background: 'var(--accent-gradient)' }}
              >
                <Gamepad2 size={14} strokeWidth={2.2} />
              </div>
              <span className="font-extrabold tracking-tight">Fun Zone</span>
            </button>

            {/* Subtle Divider */}
            <div className="h-5 w-px mx-0.5" style={{ background: 'var(--border-subtle)' }} />

            {/* 2. Notification Bell */}
            <div className="relative" ref={desktopNotifRef}>
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setNotifOpen(v => !v);
                  setProfileOpen(false);
                  setSearchOpen(false);
                }}
                className="relative h-[34px] w-[34px] rounded-xl flex items-center justify-center transition-all hover:brightness-125 active:scale-95 border cursor-pointer"
                style={{
                  background: notifOpen ? 'var(--bg-card)' : 'var(--bg-surface)',
                  borderColor: notifOpen ? 'var(--accent-color)' : 'var(--border-subtle)',
                  color: notifOpen ? 'var(--accent-color)' : 'var(--text-muted)',
                }}
                aria-label="Notifications"
                title="Upcoming Deadlines"
              >
                <Bell size={15} strokeWidth={notifOpen ? 2.3 : 1.8} />
                {totalAlerts > 0 && settings.dueTaskBadges && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-[1.5px] ring-[var(--bg-card)] shadow-[0_0_6px_rgba(244,63,94,0.6)] animate-pulse" />
                )}
              </button>

              {notifRendered && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute -right-[60px] sm:-right-[64px] top-full mt-[18px] w-[330px] max-w-[calc(100vw-32px)] rounded-3xl border p-4 z-50 overflow-hidden ${
                    notifOpen ? 'animate-notif-down' : 'animate-notif-up'
                  }`}
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-card)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    boxShadow: '0 24px 60px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.1)',
                    pointerEvents: notifOpen ? 'auto' : 'none',
                  }}
                >
                  <NotificationPanel
                    dueSoon={dueSoon}
                    todayEvents={todayEvents}
                    todayStr={todayStr}
                    onClose={() => {
                      if (playChime) playChime('pop');
                      setNotifOpen(false);
                    }}
                    onSelectTask={(t) => {
                      if (playChime) playChime('pop');
                      setNotifOpen(false);
                      navigate('/tasks', t?.id ? { state: { openTaskId: t.id } } : undefined);
                    }}
                    onSelectEvent={(ev) => {
                      if (playChime) playChime('pop');
                      setNotifOpen(false);
                      navigate('/calendar', ev?.id ? { state: { openEventId: ev.id } } : undefined);
                    }}
                  />
                </div>
              )}
            </div>

            {/* 3. Account Profile Avatar & Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setProfileOpen(v => !v);
                  setNotifOpen(false);
                  setSearchOpen(false);
                }}
                className="h-[34px] w-[34px] rounded-full flex items-center justify-center transition-all hover:brightness-110 hover:scale-105 active:scale-95 border cursor-pointer p-0.5"
                style={{
                  background: profileOpen ? 'var(--bg-card)' : 'var(--bg-surface)',
                  borderColor: profileOpen ? 'var(--accent-color)' : 'var(--border-subtle)',
                }}
                title={user?.name ? `${user.name} (Account)` : 'Account'}
                aria-label="Account profile"
              >
                <div
                  className="h-full w-full rounded-full grid place-items-center text-white text-xs font-black tracking-tight shrink-0 select-none shadow-sm overflow-hidden"
                  style={{ background: 'var(--accent-gradient)' }}
                >
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt={user?.name || 'User'} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    initials || <UserIcon size={12} />
                  )}
                </div>
              </button>

              {profileOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute -right-4 sm:-right-5 top-full mt-[18px] w-64 rounded-3xl border shadow-2xl animate-menu-pop z-50 overflow-hidden"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-card)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
                  }}
                >
                  {/* User info */}
                  <div
                    className="px-3.5 py-3"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="h-8 w-8 rounded-full grid place-items-center text-white text-xs font-black shrink-0 overflow-hidden"
                          style={{ background: 'var(--accent-gradient)' }}
                        >
                          {user?.photoURL ? (
                            <img src={user.photoURL} alt={user?.name || 'User'} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            initials
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>{user?.name || 'User'}</p>
                          <p className="text-[10px] truncate font-mono" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          setProfileOpen(false);
                          setEditProfileOpen(true);
                        }}
                        title="Edit profile"
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold transition-all hover:border-[var(--accent-color)] active:scale-95 cursor-pointer"
                        style={{
                          background: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--accent-color)',
                        }}
                      >
                        <Pencil size={10} />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-2 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (playChime) playChime('pop');
                        setProfileOpen(false);
                        setEditProfileOpen(true);
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer hover:bg-[var(--bg-surface)]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span
                        className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0 border"
                        style={{
                          background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))',
                          borderColor: 'color-mix(in srgb, var(--accent-color) 32%, var(--border-subtle))',
                          color: 'var(--accent-color)',
                        }}
                      >
                        <Pencil size={12} />
                      </span>
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (playChime) playChime('pop');
                        setProfileOpen(false);
                        navigate('/appearance');
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer hover:bg-[var(--bg-surface)]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span
                        className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0 border"
                        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--accent-color)' }}
                      >
                        <Palette size={12} />
                      </span>
                      Themes &amp; Appearance
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (playChime) playChime('pop');
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer hover:bg-[var(--bg-surface)]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span
                        className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0 border"
                        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                      >
                        <Sliders size={12} />
                      </span>
                      Settings &amp; Preferences
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-xs font-semibold transition-all text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <span
                        className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0 border border-rose-500/30 bg-rose-500/10"
                        style={{ color: '#fb7185' }}
                      >
                        <LogOut size={12} />
                      </span>
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════════════════
          DESKTOP BOTTOM NAV DOCK  (md+)
          Home, Tasks, Search (center), Calendar, Notes
      ════════════════════════════════════════════ */}
      <div className="hidden md:flex fixed bottom-5 inset-x-0 z-40 justify-center px-6 pointer-events-none select-none">
          <nav
          ref={desktopDockRef}
          data-odee-target="nav-desktop-dock"
          className={`pointer-events-auto relative flex items-center gap-1.5 px-3 py-2 rounded-3xl transition-all duration-300${isNotebook ? ' nb-bookmark-pill' : ''}`}
          style={{
            background:     'var(--bg-card-solid)',
            border:         '1px solid var(--border-card)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            boxShadow:      isNotebook
              ? '0 6px 28px rgba(120,80,30,0.18), 0 1px 0 rgba(255,255,255,0.06) inset'
              : '0 12px 45px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.08) inset',
          }}
        >
          <SlidingIndicator
            containerRef={desktopDockRef}
            activeKey={activeDockKey}
            bottomAccent
            className="rounded-2xl"
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 2px 10px rgba(0,0,0,0.22)',
            }}
          />

          {/* 1. Home */}
          <NavLink
            to="/"
            end
            data-slide-key="/"
            onClick={() => {
              if (playChime) playChime('pop');
              closeAllDropdowns();
            }}
            className="relative z-10 flex items-center justify-center gap-2 min-w-[82px] px-3.5 py-2 rounded-2xl text-xs font-bold tracking-wide transition-colors duration-200 cursor-pointer hover:opacity-90"
            style={({ isActive }) => ({
              color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
              border: '1px solid transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <Home
                  size={16}
                  strokeWidth={isActive ? 2.3 : 1.8}
                  style={{ color: isActive ? 'var(--accent-color)' : 'inherit' }}
                />
                <span>Home</span>
              </>
            )}
          </NavLink>

          {/* 2. Tasks */}
          <NavLink
            to="/tasks"
            data-slide-key="/tasks"
            onClick={() => {
              if (playChime) playChime('pop');
              closeAllDropdowns();
            }}
            className="relative z-10 flex items-center justify-center gap-2 min-w-[84px] px-3.5 py-2 rounded-2xl text-xs font-bold tracking-wide transition-colors duration-200 cursor-pointer hover:opacity-90"
            style={({ isActive }) => ({
              color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
              border: '1px solid transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <CheckSquare
                  size={16}
                  strokeWidth={isActive ? 2.3 : 1.8}
                  style={{ color: isActive ? 'var(--accent-color)' : 'inherit' }}
                />
                <span>Tasks</span>
              </>
            )}
          </NavLink>

          {/* 3. Search (CENTER BUTTON) */}
          <button
            type="button"
            onClick={() => {
              if (playChime) playChime('pop');
              setSearchOpen(v => {
                const next = !v;
                if (next) setTimeout(() => desktopSearchInputRef.current?.focus(), 80);
                return next;
              });
              setNotifOpen(false);
              setProfileOpen(false);
            }}
            className={`relative z-10 flex items-center justify-center gap-2 min-w-[104px] px-4 py-2 rounded-2xl text-xs font-bold tracking-wide transition-all duration-200 cursor-pointer ${
              searchOpen ? 'shadow-sm' : 'hover:opacity-90'
            }`}
            style={searchOpen
              ? {
                  background: 'color-mix(in srgb, var(--accent-color) 16%, var(--bg-surface))',
                  color: 'var(--accent-color)',
                  border: '1px solid var(--accent-color)',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.25)',
                }
              : {
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }
            }
            data-odee-target="nav-search"
            aria-label="Search"
            title="Search (Ctrl+K)"
          >
            <Search size={15} strokeWidth={searchOpen ? 2.4 : 1.9} style={{ color: searchOpen ? 'var(--accent-color)' : 'var(--accent-color)' }} />
            <span>Search</span>
            <kbd
              className="hidden sm:inline-flex items-center text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ml-0.5"
              style={{
                background: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              Ctrl+K
            </kbd>
          </button>

          {/* 4. Calendar */}
          <NavLink
            to="/calendar"
            data-slide-key="/calendar"
            onClick={() => {
              if (playChime) playChime('pop');
              closeAllDropdowns();
            }}
            className="relative z-10 flex items-center justify-center gap-2 min-w-[84px] px-3.5 py-2 rounded-2xl text-xs font-bold tracking-wide transition-colors duration-200 cursor-pointer hover:opacity-90"
            style={({ isActive }) => ({
              color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
              border: '1px solid transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <Calendar
                  size={16}
                  strokeWidth={isActive ? 2.3 : 1.8}
                  style={{ color: isActive ? 'var(--accent-color)' : 'inherit' }}
                />
                <span>Calendar</span>
              </>
            )}
          </NavLink>

          {/* 5. Notes */}
          <NavLink
            to="/notes"
            data-slide-key="/notes"
            onClick={() => {
              if (playChime) playChime('pop');
              closeAllDropdowns();
            }}
            className="relative z-10 flex items-center justify-center gap-2 min-w-[82px] px-3.5 py-2 rounded-2xl text-xs font-bold tracking-wide transition-colors duration-200 cursor-pointer hover:opacity-90"
            style={({ isActive }) => ({
              color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
              border: '1px solid transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <StickyNote
                  size={16}
                  strokeWidth={isActive ? 2.3 : 1.8}
                  style={{ color: isActive ? 'var(--accent-color)' : 'inherit' }}
                />
                <span>Notes</span>
              </>
            )}
          </NavLink>

          {/* ── Upward-popping Search Palette: Fluid Fly-up & Fly-down Animation ── */}
          {searchRendered && (
            <div
              ref={desktopSearchBoxRef}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-full mb-3 left-1/2 w-[520px] max-w-[calc(100vw-32px)] rounded-3xl border p-4 space-y-3 z-50 max-h-[min(65dvh,calc(100dvh-140px))] overflow-y-auto custom-scrollbar"
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'var(--border-card)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                transformOrigin: 'bottom center',
                transform: searchAnimating
                  ? 'translate(-50%, 0) scale(1)'
                  : 'translate(-50%, 32px) scale(0.94)',
                opacity: searchAnimating ? 1 : 0,
                transition: searchAnimating
                  ? 'transform 0.36s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.36s ease'
                  : 'transform 0.24s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.20s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.24s ease',
                boxShadow: searchAnimating
                  ? (isLight ? '0 22px 54px rgba(15,23,42,0.16)' : '0 28px 70px rgba(0,0,0,0.7), 0 1px 0 rgba(255,255,255,0.08) inset')
                  : '0 8px 20px rgba(0,0,0,0.2)',
                pointerEvents: searchAnimating ? 'auto' : 'none',
              }}
            >
              {/* Header search bar inside palette */}
              <div
                className="flex items-center gap-2 px-3.5 h-11 rounded-2xl border shadow-inner transition-all focus-within:border-indigo-400"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <Search size={16} style={{ color: 'var(--accent-color)' }} />
                <input
                  ref={desktopSearchInputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={handleSearchInputKeyDown}
                  placeholder="Search tasks, notes, bubble pop, quotes, themes…"
                  className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm outline-none font-medium"
                  style={{ color: 'var(--text-primary)' }}
                  autoFocus
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      desktopSearchInputRef.current?.focus();
                    }}
                    className="p-1 rounded-lg hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="Clear query"
                  >
                    <X size={14} />
                  </button>
                ) : (
                  <kbd
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded border"
                    style={{ background: 'var(--bg-card)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                  >
                    ESC
                  </kbd>
                )}
              </div>

              {/* Unified Search Dropdown View */}
              <SearchDropdownView
                results={results}
                query={query}
                totalCount={totalResultsCount}
                theme={theme}
                isMobile={isMobileView}
                recentSearches={visibleRecentSearches}
                activeItemKey={activeItemKey}
                onClearRecent={() => setRecentSearches(clearRecentSearches())}
                onSelect={handleSelectSearchResult}
                onSeeCategory={(cat) => handleSelectSearchResult(null, cat)}
              />
            </div>
          )}
        </nav>
      </div>

      {/* ════════════════════════════════════════════
          MOBILE TOP BAR  (< md)
      ════════════════════════════════════════════ */}
      <header className="md:hidden fixed top-0 inset-x-0 z-40 select-none">
        <div
          className="relative flex items-center justify-between px-3.5 h-14"
          style={{
            background: 'var(--bg-card-solid)',
            borderBottom: '1px solid var(--border-subtle)',
            backdropFilter: 'blur(32px)',
            WebkitBackdropFilter: 'blur(32px)',
            boxShadow: '0 4px 20px -2px rgba(0,0,0,0.3)',
          }}
        >
          {/* Hairline Specular Reflection Line on Bottom Edge */}
          <div
            className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)',
            }}
          />

          {searchOpen ? (
            /* Full-width Search Bar Mode on Mobile — Square bar inline morph */
            <div className="flex items-center gap-2 w-full animate-fade-in">
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setSearchOpen(false);
                  setQuery('');
                }}
                className="h-9 w-9 rounded-full flex items-center justify-center shrink-0 border transition-all duration-200 active:scale-90 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                aria-label="Close search"
              >
                <ArrowLeft size={16} />
              </button>
              <div
                className="flex-1 min-w-0 flex items-center gap-2 px-3 h-9 rounded-xl border shadow-inner transition-all"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                <Search size={14} style={{ color: 'var(--accent-color)' }} />
                <input
                  ref={mobileSearchInputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={handleSearchInputKeyDown}
                  placeholder="Search tasks, notes, games, themes…"
                  className="flex-1 min-w-0 bg-transparent text-base sm:text-sm outline-none font-medium"
                  style={{ color: 'var(--text-primary)' }}
                  autoFocus
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      if (playChime) playChime('pop');
                      setQuery('');
                      mobileSearchInputRef.current?.focus();
                    }}
                    className="p-1 rounded-lg hover:bg-[var(--bg-card-hover)] transition-colors active:scale-90 shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="Clear query"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Normal Mode: Brand on Left, Squircle Action Cluster on Right */
            <>
              {/* Left: Brand Logo (White Themed Badge) + Typography */}
              <Link
                to="/"
                onClick={() => playChime && playChime('pop')}
                className="flex items-center gap-2 shrink-0 group active:scale-95 transition-transform min-w-0"
              >
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center border transition-all duration-200 shrink-0 select-none shadow-md"
                  style={{
                    background: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.1)',
                  }}
                >
                  <OneDeskLogo size={24} />
                </div>
                <span
                  className="font-display text-[15px] font-extrabold tracking-tight leading-none"
                  style={{ color: 'var(--text-primary)' }}
                >
                  OneDesk
                </span>
                <span
                  className="text-[9.5px] font-bold font-mono px-1.5 py-0.5 rounded-full border leading-none shrink-0"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  v4.12
                </span>
              </Link>

              {/* Right: Notifications + Search Trigger + Account Profile */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Mobile Notification Bell */}
                <div className="relative" ref={mobileNotifRef}>
                  <button
                    type="button"
                    onClick={() => {
                      if (playChime) playChime('pop');
                      setNotifOpen(v => !v);
                      setSearchOpen(false);
                      setProfileOpen(false);
                    }}
                    className="relative h-9 w-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 border cursor-pointer"
                    style={{
                      background: notifOpen ? 'var(--bg-card-solid)' : 'var(--bg-surface)',
                      borderColor: notifOpen ? 'var(--accent-color)' : 'var(--border-subtle)',
                      color: notifOpen ? 'var(--accent-color)' : 'var(--text-muted)',
                      boxShadow: 'none',
                    }}
                    aria-label="Notifications"
                  >
                    <Bell size={15} strokeWidth={notifOpen ? 2.3 : 1.8} />
                    {totalAlerts > 0 && settings.dueTaskBadges && (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[var(--bg-card)] shadow-[0_0_8px_rgba(244,63,94,0.7)] animate-pulse" />
                    )}
                  </button>
                </div>

                {/* Mobile Search Trigger Button */}
                <button
                  type="button"
                  data-odee-target="nav-search-mobile"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setSearchOpen(true);
                    setNotifOpen(false);
                    setProfileOpen(false);
                    setTimeout(() => mobileSearchInputRef.current?.focus(), 100);
                  }}
                  className="h-9 w-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 border cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                  aria-label="Open search"
                >
                  <Search size={15} strokeWidth={1.8} />
                </button>

                {/* Mobile Account Profile Button */}
                <div className="relative" ref={mobileProfileRef}>
                  <button
                    type="button"
                    onClick={() => {
                      if (playChime) playChime('pop');
                      setProfileOpen(v => !v);
                      setNotifOpen(false);
                      setSearchOpen(false);
                    }}
                    className="h-9 w-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 border cursor-pointer p-0.5 overflow-hidden"
                    style={{
                      background: profileOpen ? 'var(--bg-card-solid)' : 'var(--bg-surface)',
                      borderColor: profileOpen ? 'var(--accent-color)' : 'var(--border-subtle)',
                      boxShadow: 'none',
                    }}
                    aria-label="Account Profile"
                  >
                    <div
                      className="h-full w-full rounded-full overflow-hidden grid place-items-center text-white text-[11px] font-black shrink-0 select-none shadow-sm"
                      style={{ background: 'var(--accent-gradient)' }}
                    >
                      {user?.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user?.name || 'User'}
                          className="h-full w-full object-cover rounded-full"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        initials || <UserIcon size={12} />
                      )}
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Mobile Dropdown Popovers rendered outside <header> so z-50 stacking stays above content/banners */}
        {/* Mobile Notification Popover — FIXED and CENTERED within screen margins, NEVER clips! */}
        {notifRendered && (
          <div
            ref={mobileNotifDropdownRef}
            onClick={(e) => e.stopPropagation()}
            className={`md:hidden fixed inset-x-3.5 top-[64px] max-w-sm mx-auto rounded-3xl border p-4 z-50 max-h-[calc(100dvh-84px)] overflow-y-auto custom-scrollbar ${
              notifOpen ? 'animate-notif-down' : 'animate-notif-up'
            }`}
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: isLight
                ? '0 18px 42px rgba(15,23,42,0.14)'
                : '0 24px 60px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.12)',
              pointerEvents: notifOpen ? 'auto' : 'none',
            }}
          >
            <NotificationPanel
              dueSoon={dueSoon}
              todayEvents={todayEvents}
              todayStr={todayStr}
              onClose={() => {
                if (playChime) playChime('pop');
                setNotifOpen(false);
              }}
              onSelectTask={(t) => {
                if (playChime) playChime('pop');
                setNotifOpen(false);
                navigate('/tasks', t?.id ? { state: { openTaskId: t.id } } : undefined);
              }}
              onSelectEvent={(ev) => {
                if (playChime) playChime('pop');
                setNotifOpen(false);
                navigate('/calendar', ev?.id ? { state: { openEventId: ev.id } } : undefined);
              }}
            />
          </div>
        )}

        {/* Mobile Search Results Dropdown — Unified Search View, NEVER clips! */}
        {searchOpen && (
          <div
            ref={mobileSearchDropdownRef}
            onClick={(e) => e.stopPropagation()}
            className="md:hidden fixed inset-x-3.5 top-[62px] max-w-sm mx-auto rounded-3xl border shadow-2xl p-4 space-y-3 animate-menu-pop z-50 overflow-y-auto max-h-[min(64dvh,calc(100dvh-84px))] custom-scrollbar"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: isLight
                ? '0 18px 42px rgba(15,23,42,0.14)'
                : '0 24px 60px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.12)',
            }}
          >
            <SearchDropdownView
              results={results}
              query={query}
              totalCount={totalResultsCount}
              theme={theme}
              isMobile={isMobileView}
              recentSearches={visibleRecentSearches}
              activeItemKey={activeItemKey}
              onClearRecent={() => setRecentSearches(clearRecentSearches())}
              onSelect={handleSelectSearchResult}
              onSeeCategory={(cat) => handleSelectSearchResult(null, cat)}
            />
          </div>
        )}

        {/* Mobile Profile Dropdown */}
        {profileOpen && (
          <div
            ref={mobileProfileDropdownRef}
            onClick={(e) => e.stopPropagation()}
            className="md:hidden fixed right-3 top-[62px] w-[272px] max-w-[calc(100vw-24px)] rounded-3xl border shadow-2xl animate-menu-pop z-50 overflow-hidden"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: isLight
                ? '0 18px 42px rgba(15,23,42,0.14)'
                : '0 24px 60px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.12)',
            }}
          >
            <div
              className="absolute top-0 inset-x-4 h-px pointer-events-none"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)',
              }}
            />
            <div className="px-3.5 py-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="h-9 w-9 rounded-xl grid place-items-center text-white text-xs font-black shrink-0 select-none shadow-sm overflow-hidden"
                    style={{ background: 'var(--accent-gradient)' }}
                  >
                    {user?.photoURL ? (
                      <img src={user.photoURL} alt={user?.name || 'User'} className="h-full w-full object-cover" />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>{user?.name || 'User'}</p>
                    <p className="text-[10px] truncate font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setProfileOpen(false);
                    setEditProfileOpen(true);
                  }}
                  aria-label="Quick edit profile"
                  className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-bold active:scale-95 transition-all cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  <Pencil size={10} />
                  <span>Edit</span>
                </button>
              </div>
            </div>
            <div className="p-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setProfileOpen(false);
                  setEditProfileOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer active:scale-95 hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <span
                  className="h-7 w-7 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{
                    background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))',
                    borderColor: 'color-mix(in srgb, var(--accent-color) 32%, var(--border-subtle))',
                    color: 'var(--accent-color)',
                  }}
                >
                  <Pencil size={13} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block leading-tight">Edit Profile</span>
                  <span className="block text-[10px] font-normal mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Name, photo &amp; presets
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setProfileOpen(false);
                  navigate('/appearance');
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer active:scale-95 hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <span
                  className="h-7 w-7 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--accent-color)' }}
                >
                  <Palette size={13} />
                </span>
                Themes &amp; Appearance
              </button>
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setProfileOpen(false);
                  navigate('/settings');
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer active:scale-95 hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <span
                  className="h-7 w-7 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <Sliders size={13} />
                </span>
                Settings &amp; Preferences
              </button>
              {installState.canPrompt && !installState.isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setProfileOpen(false);
                    triggerAppInstall();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer active:scale-95 hover:bg-[var(--bg-surface)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span
                    className="h-7 w-7 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                      background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))',
                      borderColor: 'color-mix(in srgb, var(--accent-color) 32%, var(--border-subtle))',
                      color: 'var(--accent-color)',
                    }}
                  >
                    <Download size={13} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block leading-tight">Install OneDesk App</span>
                    <span className="block text-[10px] font-normal mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      Add to mobile Chrome home screen
                    </span>
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold transition-all text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer active:scale-95"
              >
                <span className="h-7 w-7 rounded-xl flex items-center justify-center shrink-0 border border-rose-500/30 bg-rose-500/10">
                  <LogOut size={13} />
                </span>
                Log out
              </button>
            </div>
          </div>
        )}

      {/* ════════════════════════════════════════════
          MOBILE BOTTOM BAR  (< md)
          Clean Theme-Adaptive Floating Dock (No Glass, No Glow)
      ════════════════════════════════════════════ */}
      <nav
        className={`md:hidden fixed bottom-3 inset-x-3.5 max-w-[420px] mx-auto select-none ${(profileOpen || notifOpen || searchOpen) ? 'z-20 pointer-events-none' : 'z-40'}`}
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        {/* Simple Squircle Dock Shell — 100% Theme Adaptive (No Glass Gimmicks) */}
        <div
          ref={mobileDockRef}
          data-odee-target="nav-bottom-dock-mobile"
          className="relative w-full h-[64px] rounded-3xl border px-2 grid grid-cols-5 items-center justify-items-center transition-all duration-200 z-10"
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card)',
            boxShadow: isLight
              ? '0 10px 25px -4px rgba(0, 0, 0, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)'
              : '0 12px 30px -4px rgba(0, 0, 0, 0.6), 0 2px 6px -1px rgba(0, 0, 0, 0.35)',
          }}
        >
          <SlidingIndicator
            containerRef={mobileDockRef}
            activeKey={activeDockKey}
            persistKey="mobile-dock"
            className="rounded-2xl"
            style={{
              background: isLight
                ? 'color-mix(in srgb, var(--accent-color) 16%, transparent)'
                : 'color-mix(in srgb, var(--accent-color) 22%, transparent)',
            }}
          />

          {/* 1. Home */}
          <NavLink
            to="/"
            end
            onClick={() => playChime && playChime('pop')}
            className="relative z-10 flex flex-col items-center justify-center w-full h-full py-1 group cursor-pointer select-none active:scale-95 transition-transform"
          >
            {({ isActive }) => (
              <>
                <div
                  data-slide-key="/"
                  className="w-11 xs:w-[52px] h-[32px] rounded-2xl flex items-center justify-center relative"
                >
                  <LayoutGrid
                    size={18}
                    strokeWidth={isActive ? 2.3 : 1.8}
                    className="transition-colors duration-200"
                    style={{
                      color: isActive
                        ? (isLight ? 'var(--accent-color)' : '#ffffff')
                        : 'var(--text-muted)',
                    }}
                  />
                </div>
                <span
                  className="text-[11px] tracking-tight mt-1 leading-none transition-colors duration-200"
                  style={{
                    fontWeight: isActive ? 700 : 500,
                    color: isActive
                      ? (isLight ? 'var(--accent-color)' : '#ffffff')
                      : 'var(--text-muted)',
                  }}
                >
                  Home
                </span>
              </>
            )}
          </NavLink>

          {/* 2. Tasks */}
          <NavLink
            to="/tasks"
            onClick={() => playChime && playChime('pop')}
            className="relative z-10 flex flex-col items-center justify-center w-full h-full py-1 group cursor-pointer select-none active:scale-95 transition-transform"
          >
            {({ isActive }) => (
              <>
                <div
                  data-slide-key="/tasks"
                  className="w-11 xs:w-[52px] h-[32px] rounded-2xl flex items-center justify-center relative"
                >
                  <CircleCheck
                    size={18}
                    strokeWidth={isActive ? 2.3 : 1.8}
                    className="transition-colors duration-200"
                    style={{
                      color: isActive
                        ? (isLight ? 'var(--accent-color)' : '#ffffff')
                        : 'var(--text-muted)',
                    }}
                  />
                </div>
                <span
                  className="text-[11px] tracking-tight mt-1 leading-none transition-colors duration-200"
                  style={{
                    fontWeight: isActive ? 700 : 500,
                    color: isActive
                      ? (isLight ? 'var(--accent-color)' : '#ffffff')
                      : 'var(--text-muted)',
                  }}
                >
                  Tasks
                </span>
              </>
            )}
          </NavLink>

          {/* 3. More (Quick Sheet Trigger — Resting Pill) */}
          <button
            type="button"
            data-odee-target="nav-more-mobile"
            onClick={() => {
              if (playChime) playChime('pop');
              setMobileQuickSheetOpen(prev => !prev);
            }}
            className="relative z-10 flex flex-col items-center justify-center w-full h-full py-1 group cursor-pointer select-none active:scale-95 transition-transform"
            aria-label="More actions"
          >
            <div
              className="w-11 xs:w-[52px] h-[32px] rounded-2xl flex items-center justify-center transition-all duration-200 relative"
              style={{
                background: mobileQuickSheetOpen
                  ? (isLight
                      ? 'color-mix(in srgb, var(--accent-color) 16%, transparent)'
                      : 'color-mix(in srgb, var(--accent-color) 22%, transparent)')
                  : (isLight ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.06)'),
              }}
            >
              <MoreHorizontal
                size={18}
                strokeWidth={2.3}
                className="transition-colors duration-200"
                style={{
                  color: mobileQuickSheetOpen
                    ? (isLight ? 'var(--accent-color)' : '#ffffff')
                    : 'var(--text-muted)',
                }}
              />
            </div>
            <span
              className="text-[11px] tracking-tight mt-1 leading-none transition-colors duration-200"
              style={{
                fontWeight: mobileQuickSheetOpen ? 700 : 500,
                color: mobileQuickSheetOpen
                  ? (isLight ? 'var(--accent-color)' : '#ffffff')
                  : 'var(--text-muted)',
              }}
            >
              More
            </span>
          </button>

          {/* 4. Planner */}
          <NavLink
            to="/calendar"
            onClick={() => playChime && playChime('pop')}
            className="relative z-10 flex flex-col items-center justify-center w-full h-full py-1 group cursor-pointer select-none active:scale-95 transition-transform"
          >
            {({ isActive }) => (
              <>
                <div
                  data-slide-key="/calendar"
                  className="w-11 xs:w-[52px] h-[32px] rounded-2xl flex items-center justify-center relative"
                >
                  <CalendarDays
                    size={18}
                    strokeWidth={isActive ? 2.3 : 1.8}
                    className="transition-colors duration-200"
                    style={{
                      color: isActive
                        ? (isLight ? 'var(--accent-color)' : '#ffffff')
                        : 'var(--text-muted)',
                    }}
                  />
                </div>
                <span
                  className="text-[11px] tracking-tight mt-1 leading-none transition-colors duration-200"
                  style={{
                    fontWeight: isActive ? 700 : 500,
                    color: isActive
                      ? (isLight ? 'var(--accent-color)' : '#ffffff')
                      : 'var(--text-muted)',
                  }}
                >
                  Planner
                </span>
              </>
            )}
          </NavLink>

          {/* 5. Notes */}
          <NavLink
            to="/notes"
            onClick={() => playChime && playChime('pop')}
            className="relative z-10 flex flex-col items-center justify-center w-full h-full py-1 group cursor-pointer select-none active:scale-95 transition-transform"
          >
            {({ isActive }) => (
              <>
                <div
                  data-slide-key="/notes"
                  className="w-11 xs:w-[52px] h-[32px] rounded-2xl flex items-center justify-center relative"
                >
                  <FileText
                    size={18}
                    strokeWidth={isActive ? 2.3 : 1.8}
                    className="transition-colors duration-200"
                    style={{
                      color: isActive
                        ? (isLight ? 'var(--accent-color)' : '#ffffff')
                        : 'var(--text-muted)',
                    }}
                  />
                </div>
                <span
                  className="text-[11px] tracking-tight mt-1 leading-none transition-colors duration-200"
                  style={{
                    fontWeight: isActive ? 700 : 500,
                    color: isActive
                      ? (isLight ? 'var(--accent-color)' : '#ffffff')
                      : 'var(--text-muted)',
                  }}
                >
                  Notes
                </span>
              </>
            )}
          </NavLink>
        </div>
      </nav>

      {/* ════════════════════════════════════════════
          FLUID MOBILE MORE BOTTOM SHEET
          Clean Theme-Adaptive Sheet (No Glass Reflections, No Border Glow)
      ════════════════════════════════════════════ */}
      <div
        data-no-page-swipe="true"
        className={`md:hidden fixed inset-0 z-50 flex items-end justify-center sheet-container-smooth ${
          mobileQuickSheetOpen ? 'open' : ''
        }`}
        aria-hidden={!mobileQuickSheetOpen}
      >
        {/* Subtle Backdrop with buttery fade */}
        <div
          ref={moreSheetBackdropRef}
          className="fixed inset-0 overlay-backdrop sheet-backdrop-smooth"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (playChime) playChime('pop');
            setMobileQuickSheetOpen(false);
          }}
        />

        {/* Sheet Panel — 100% Theme Adaptive Canvas with Butter-Smooth Slide Up & Interactive Swipe Down */}
        <div
          ref={moreSheetPanelRef}
          onClickCapture={(e) => {
            if (performance.now() - lastMoreDragAtRef.current < 260) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          className="relative w-full rounded-t-3xl border-t border-x p-4 sm:p-5 pt-3.5 sheet-panel-smooth z-10 max-h-[85dvh] overflow-y-auto custom-scrollbar"
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card)',
            boxShadow: isLight
              ? '0 -10px 30px rgba(0, 0, 0, 0.08)'
              : '0 -12px 36px rgba(0, 0, 0, 0.65)',
            paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom, 1.75rem))',
            touchAction: 'pan-y',
            overscrollBehavior: 'contain',
          }}
        >
          <div data-more-drag-header="true" style={{ touchAction: 'none' }}>
            {/* Minimal Centered Drag Handle */}
            <div
              ref={moreSheetHandleRef}
              className="h-1.5 w-12 rounded-full mx-auto mb-4 opacity-30 transition-all duration-150"
              style={{ background: 'var(--text-muted)' }}
            />

            {/* Header: Theme Dot + Title + Subtitle + Close Button */}
            <div className="flex items-center justify-between mb-4 relative z-10">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ background: 'var(--accent-color)' }}
                  />
                  <h3
                    className="text-[17px] font-bold tracking-tight font-display"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    More
                  </h3>
                </div>
                <p
                  className="text-xs font-normal mt-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Settings, themes &amp; arcade · Swipe down to close
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setMobileQuickSheetOpen(false);
                }}
                className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center border transition-all active:scale-90 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>
          </div>

            {/* 3 Theme-Consistent Action Cards (Clean, No Glow) */}
            <div className="space-y-2.5 relative z-10">
              {/* 1. Settings */}
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setMobileQuickSheetOpen(false);
                  navigate('/settings');
                }}
                className="w-full flex items-center justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 text-left active:scale-[0.98] group relative overflow-hidden cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                <div className="flex items-center gap-3 sm:gap-3.5 flex-1 min-w-0">
                  <div
                    className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    <Settings size={20} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-[15px] font-bold tracking-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Settings
                    </div>
                    <div
                      className="text-xs leading-relaxed mt-0.5 break-words"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Preferences, account &amp; sensory controls
                    </div>
                  </div>
                </div>
                <div
                  className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:translate-x-0.5"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <ArrowRight size={14} />
                </div>
              </button>

              {/* 2. Themes */}
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setMobileQuickSheetOpen(false);
                  navigate('/appearance');
                }}
                className="w-full flex items-center justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 text-left active:scale-[0.98] group relative overflow-hidden cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                <div className="flex items-center gap-3 sm:gap-3.5 flex-1 min-w-0">
                  <div
                    className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    <Palette size={20} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <div
                        className="text-[15px] font-bold tracking-tight"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Themes
                      </div>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-lg border uppercase tracking-wider transition-all leading-tight break-words max-w-full"
                        style={{
                          background: 'var(--bg-card-solid)',
                          borderColor: 'var(--accent-color)',
                          color: 'var(--accent-color)',
                        }}
                      >
                        {(THEMES.find(t => t.id === theme)?.name || theme).toUpperCase()}
                      </span>
                    </div>
                    <div
                      className="text-xs leading-relaxed mt-0.5 break-words"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Color palettes, styling &amp; visual effects
                    </div>
                  </div>
                </div>
                <div
                  className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:translate-x-0.5"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <ArrowRight size={14} />
                </div>
              </button>

              {/* 3. Fun Zone */}
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setMobileQuickSheetOpen(false);
                  navigate('/fun-zone');
                }}
                className="w-full flex items-center justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 text-left active:scale-[0.98] group relative overflow-hidden cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                <div className="flex items-center gap-3 sm:gap-3.5 flex-1 min-w-0">
                  <div
                    className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    <Gamepad2 size={20} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-[15px] font-bold tracking-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Fun Zone
                    </div>
                    <div
                      className="text-xs leading-relaxed mt-0.5 break-words"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Arcade mini games &amp; focus micro-breaks
                    </div>
                  </div>
                </div>
                <div
                  className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:translate-x-0.5"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <ArrowRight size={14} />
                </div>
              </button>
            </div>
          </div>
        </div>

        <ProfileEditModal
          open={editProfileOpen}
          onClose={() => setEditProfileOpen(false)}
        />

        <LogoutConfirmModal
          open={logoutConfirmOpen}
          onClose={() => setLogoutConfirmOpen(false)}
        />
    </>
  );
}

/* ── Match Highlight Helper ── */
function HighlightText({ text, query }) {
  const parts = splitHighlight(text, query);
  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark
            key={idx}
            className="bg-transparent font-extrabold underline decoration-2 underline-offset-2"
            style={{ color: 'var(--accent-color)' }}
          >
            {part.text}
          </mark>
        ) : (
          <span key={idx}>{part.text}</span>
        )
      )}
    </>
  );
}

/* ── Unified Dynamic Search Dropdown View ── */
function SearchDropdownView({
  results,
  query,
  totalCount,
  theme,
  isMobile = false,
  recentSearches = [],
  activeItemKey = null,
  onClearRecent,
  onSelect,
  onSeeCategory,
}) {
  const isDefault = results.isDefault;
  const qTrim = (query || '').trim();
  const order = results.sectionOrder || ['pages', 'actions', 'settings', 'themes', 'tasks', 'notes', 'events'];

  return (
    <div className="space-y-3.5">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          {isDefault ? (
            <>
              <Compass size={13} style={{ color: 'var(--accent-color)' }} />
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                Smart Launcher &amp; Context
              </span>
            </>
          ) : (
            <>
              <Search size={13} style={{ color: 'var(--accent-color)' }} />
              <span className="text-[11px] font-bold" style={{ color: 'var(--text-primary)' }}>
                Results for &ldquo;{query}&rdquo;
              </span>
              <span
                className="text-[9.5px] font-bold px-1.5 py-0.2 rounded-full"
                style={{
                  background: 'color-mix(in srgb, var(--accent-color) 15%, transparent)',
                  color: 'var(--accent-color)',
                }}
              >
                {totalCount}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Recent Searches (Shown when input is empty) */}
      {isDefault && recentSearches.length > 0 && (
        <RecentSearchGroup
          items={recentSearches}
          activeItemKey={activeItemKey}
          onClear={onClearRecent}
          onSelect={(rec) => onSelect(rec.payload, rec.type)}
        />
      )}

      {/* Relevance-Ranked Dynamic Sections */}
      {order.map((sec) => {
        if (sec === 'pages' && results.pages?.length > 0) {
          return (
            <PageSearchGroup
              key="pages"
              items={results.pages}
              query={query}
              activeItemKey={activeItemKey}
              onSelect={onSelect}
            />
          );
        }
        if (sec === 'actions' && results.actions?.length > 0) {
          return (
            <ActionSearchGroup
              key="actions"
              items={results.actions}
              query={query}
              activeItemKey={activeItemKey}
              onSelect={onSelect}
            />
          );
        }
        if (sec === 'settings' && results.settings?.length > 0) {
          return (
            <SettingsSearchGroup
              key="settings"
              items={results.settings}
              query={query}
              activeItemKey={activeItemKey}
              onSelect={onSelect}
            />
          );
        }
        if (sec === 'themes' && results.themes?.length > 0) {
          return (
            <ThemeSearchGroup
              key="themes"
              items={results.themes}
              query={query}
              activeItemKey={activeItemKey}
              currentTheme={theme}
              onSelect={(themeId) => onSelect(themeId, 'theme')}
            />
          );
        }
        if (sec === 'tasks' && results.tasks?.length > 0) {
          return (
            <DataSearchGroup
              key="tasks"
              label="Tasks"
              kind="task"
              items={results.tasks}
              query={query}
              activeItemKey={activeItemKey}
              onSelectItem={(t) => onSelect(t, 'task')}
              onSeeAll={() => onSeeCategory('task')}
            />
          );
        }
        if (sec === 'notes' && results.notes?.length > 0) {
          return (
            <DataSearchGroup
              key="notes"
              label="Notes"
              kind="note"
              items={results.notes}
              query={query}
              activeItemKey={activeItemKey}
              onSelectItem={(n) => onSelect(n, 'note')}
              onSeeAll={() => onSeeCategory('note')}
            />
          );
        }
        if (sec === 'events' && results.events?.length > 0) {
          return (
            <DataSearchGroup
              key="events"
              label="Schedule"
              kind="event"
              items={results.events}
              query={query}
              activeItemKey={activeItemKey}
              onSelectItem={(ev) => onSelect(ev, 'event')}
              onSeeAll={() => onSeeCategory('event')}
            />
          );
        }
        return null;
      })}

      {/* Empty State */}
      {!isDefault && totalCount === 0 && (
        <div className="py-4 px-3 text-center">
          <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            No matches for &ldquo;{query}&rdquo;
          </p>
          <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Create it instantly below or try <span style={{ color: 'var(--accent-color)' }}>bubble pop</span>,{' '}
            {!isMobile && (
              <>
                <span style={{ color: 'var(--accent-color)' }}>quotes</span>,{' '}
              </>
            )}
            <span style={{ color: 'var(--accent-color)' }}>themes</span>, or <span style={{ color: 'var(--accent-color)' }}>app info</span>.
          </p>
        </div>
      )}

      {/* Dynamic Quick-Create Command Fallback when typing */}
      {qTrim.length >= 2 && (
        <QuickCreateFallbackGroup
          queryText={qTrim}
          activeItemKey={activeItemKey}
          onSelect={onSelect}
        />
      )}

      {/* Footer shortcut tip (desktop/keyboard only) */}
      {!isMobile && (
        <div className="hidden md:flex pt-2 border-t flex-wrap items-center justify-between gap-2 text-[10px]" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded border font-mono text-[9px]" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>↑↓</kbd> navigate
            <kbd className="px-1.5 py-0.5 rounded border font-mono text-[9px] ml-1" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>↵</kbd> open
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded border font-mono text-[9px]" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>Esc</kbd> close
          </span>
        </div>
      )}
    </div>
  );
}

/* ── Recent searches group ── */
function RecentSearchGroup({ items, activeItemKey, onClear, onSelect }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <Clock size={10} style={{ color: 'var(--accent-color)' }} />
          <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Recent
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="text-[10px] font-semibold cursor-pointer hover:underline"
          style={{ color: 'var(--text-muted)' }}
        >
          Clear
        </button>
      </div>
      <ul className="space-y-1">
        {items.map((rec) => {
          const isKeyActive = activeItemKey === `recent-${rec.key}`;
          return (
            <li
              key={rec.key}
              ref={(el) => {
                if (isKeyActive && el) el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => onSelect(rec)}
              className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-xl cursor-pointer transition-colors"
              style={{
                background: isKeyActive ? 'var(--bg-surface)' : 'transparent',
                border: isKeyActive ? '1px solid color-mix(in srgb, var(--accent-color) 40%, transparent)' : '1px solid transparent',
                color: 'var(--text-primary)',
              }}
              onMouseEnter={e => { if (!isKeyActive) e.currentTarget.style.background = 'var(--bg-surface)'; }}
              onMouseLeave={e => { if (!isKeyActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <span className="truncate font-medium">{rec.label}</span>
              <span
                className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded shrink-0"
                style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}
              >
                {rec.type}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Quick-Create Fallback Group ── */
function QuickCreateFallbackGroup({ queryText, activeItemKey, onSelect }) {
  const fallbacks = [
    {
      key: 'quick-task-fallback',
      label: `Add task "${queryText}"`,
      icon: CheckSquare,
      color: '#f43f5e',
      action: 'quickCreateTask',
    },
    {
      key: 'quick-note-fallback',
      label: `Create note "${queryText}"`,
      icon: FileText,
      color: '#10b981',
      action: 'quickCreateNote',
    },
    {
      key: 'quick-event-fallback',
      label: `Schedule "${queryText}"`,
      icon: CalendarPlus,
      color: '#f59e0b',
      action: 'quickCreateEvent',
    },
  ];

  return (
    <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <Plus size={10} style={{ color: 'var(--accent-color)' }} />
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Quick Capture
        </p>
      </div>
      <ul className="space-y-1">
        {fallbacks.map((fb) => {
          const Icon = fb.icon;
          const isKeyActive = activeItemKey === fb.key;
          return (
            <li
              key={fb.key}
              ref={(el) => {
                if (isKeyActive && el) el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => onSelect({ action: fb.action, prefill: queryText }, 'action')}
              className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-xl cursor-pointer transition-colors"
              style={{
                background: isKeyActive ? 'var(--bg-surface)' : 'transparent',
                border: isKeyActive ? '1px solid color-mix(in srgb, var(--accent-color) 40%, transparent)' : '1px solid transparent',
                color: 'var(--text-primary)',
              }}
              onMouseEnter={e => { if (!isKeyActive) e.currentTarget.style.background = 'var(--bg-surface)'; }}
              onMouseLeave={e => { if (!isKeyActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon size={13} style={{ color: fb.color }} className="shrink-0" />
                <span className="truncate font-semibold">{fb.label}</span>
              </div>
              <ArrowRight size={12} className="shrink-0 opacity-60" style={{ color: 'var(--accent-color)' }} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Pages search result group ── */
function PageSearchGroup({ items, query, activeItemKey, onSelect }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <Navigation size={10} style={{ color: 'var(--accent-color)' }} />
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Pages &amp; Navigation <span className="opacity-60">({items.length})</span>
        </p>
      </div>
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isKeyActive = activeItemKey === `page-${item.id}`;
          return (
            <li
              key={item.id}
              ref={(el) => {
                if (isKeyActive && el) el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => onSelect(item, 'page')}
              className="flex items-start gap-2.5 text-xs py-2 px-2.5 rounded-xl cursor-pointer group transition-colors"
              style={{
                background: isKeyActive ? 'var(--bg-surface)' : 'transparent',
                border: isKeyActive ? '1px solid color-mix(in srgb, var(--accent-color) 40%, transparent)' : '1px solid transparent',
              }}
              onMouseEnter={e => { if (!isKeyActive) e.currentTarget.style.background = 'var(--bg-surface)'; }}
              onMouseLeave={e => { if (!isKeyActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-transform group-hover:scale-105 mt-0.5"
                style={{
                  background: `${item.color}18`,
                  borderColor: `${item.color}35`,
                  color: item.color,
                }}
              >
                <Icon size={13} strokeWidth={2.2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[11.5px] leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                    <HighlightText text={item.label} query={query} />
                  </span>
                  {item.badge && (
                    <span
                      className="text-[8px] font-extrabold px-1.5 py-0.2 rounded uppercase tracking-wider shrink-0"
                      style={{
                        background: 'color-mix(in srgb, var(--accent-color) 15%, transparent)',
                        color: 'var(--accent-color)',
                        border: '1px solid color-mix(in srgb, var(--accent-color) 30%, transparent)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <div className="text-[10.5px] leading-relaxed break-words mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  <HighlightText text={item.description} query={query} />
                </div>
              </div>
              <ArrowRight size={12} className="shrink-0 opacity-30 group-hover:opacity-80 transition-opacity self-center mt-1" style={{ color: 'var(--accent-color)' }} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Actions search result group ── */
function ActionSearchGroup({ items, query, activeItemKey, onSelect }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <Sparkles size={10} style={{ color: '#fbbf24' }} />
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Quick Actions <span className="opacity-60">({items.length})</span>
        </p>
      </div>
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isKeyActive = activeItemKey === `action-${item.id}`;
          return (
            <li
              key={item.id}
              ref={(el) => {
                if (isKeyActive && el) el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => onSelect(item, 'action')}
              className="flex items-start gap-2.5 text-xs py-2 px-2.5 rounded-xl cursor-pointer group transition-colors"
              style={{
                background: isKeyActive ? 'var(--bg-surface)' : 'transparent',
                border: isKeyActive ? '1px solid color-mix(in srgb, var(--accent-color) 40%, transparent)' : '1px solid transparent',
              }}
              onMouseEnter={e => { if (!isKeyActive) e.currentTarget.style.background = 'var(--bg-surface)'; }}
              onMouseLeave={e => { if (!isKeyActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-transform group-hover:scale-105 mt-0.5"
                style={{
                  background: `${item.color}18`,
                  borderColor: `${item.color}35`,
                  color: item.color,
                }}
              >
                <Icon size={13} strokeWidth={2.2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[11.5px] leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                    <HighlightText text={item.label} query={query} />
                  </span>
                  {item.badge && (
                    <span
                      className="text-[8px] font-extrabold px-1.5 py-0.2 rounded uppercase tracking-wider shrink-0"
                      style={{
                        background: 'rgba(236,72,153,0.15)',
                        color: '#ec4899',
                        border: '1px solid rgba(236,72,153,0.3)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                  {item.external && (
                    <ExternalLink size={10} className="opacity-60 shrink-0" />
                  )}
                </div>
                <div className="text-[10.5px] leading-relaxed break-words mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  <HighlightText text={item.description} query={query} />
                </div>
              </div>
              <ArrowRight size={12} className="shrink-0 opacity-30 group-hover:opacity-80 transition-opacity self-center mt-1" style={{ color: 'var(--accent-color)' }} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Live User Data Group (Tasks / Notes / Schedule — opens exact item!) ── */
function DataSearchGroup({ label, kind, items, query, activeItemKey, onSelectItem, onSeeAll }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          {label} <span className="opacity-60">({items.length})</span>
        </p>
        <button type="button" onClick={onSeeAll} className="text-[10px] font-semibold cursor-pointer hover:underline" style={{ color: 'var(--accent-color)' }}>
          View all
        </button>
      </div>
      <ul className="space-y-1">
        {items.slice(0, 4).map((item) => {
          const isKeyActive = activeItemKey === `${kind}-${item.id}`;
          const meta =
            kind === 'task'
              ? [item.priority, item.dueDate].filter(Boolean).join(' • ')
              : kind === 'note'
              ? item.category || 'Note'
              : [item.date, item.time].filter(Boolean).join(' • ');

          return (
            <li
              key={item.id}
              ref={(el) => {
                if (isKeyActive && el) el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => onSelectItem(item)}
              className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-xl cursor-pointer transition-colors"
              style={{
                background: isKeyActive ? 'var(--bg-surface)' : 'transparent',
                border: isKeyActive ? '1px solid color-mix(in srgb, var(--accent-color) 40%, transparent)' : '1px solid transparent',
                color: 'var(--text-primary)',
              }}
              onMouseEnter={e => { if (!isKeyActive) e.currentTarget.style.background = 'var(--bg-surface)'; }}
              onMouseLeave={e => { if (!isKeyActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <span className="leading-snug break-words min-w-0 flex-1 font-medium">
                <HighlightText text={item.title} query={query} />
              </span>
              {meta && (
                <span className="text-[10px] font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {meta}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Settings search result group ── */
function SettingsSearchGroup({ items, query, activeItemKey, onSelect }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <Settings size={10} style={{ color: 'var(--text-muted)' }} />
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Settings &amp; System <span className="opacity-60">({items.length})</span>
        </p>
      </div>
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isKeyActive = activeItemKey === `setting-${item.id}`;
          return (
            <li
              key={item.id}
              ref={(el) => {
                if (isKeyActive && el) el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => onSelect(item, 'setting')}
              className="flex items-start gap-2.5 text-xs py-2 px-2.5 rounded-xl cursor-pointer group transition-colors"
              style={{
                background: isKeyActive ? 'var(--bg-surface)' : 'transparent',
                border: isKeyActive ? '1px solid color-mix(in srgb, var(--accent-color) 40%, transparent)' : '1px solid transparent',
              }}
              onMouseEnter={e => { if (!isKeyActive) e.currentTarget.style.background = 'var(--bg-surface)'; }}
              onMouseLeave={e => { if (!isKeyActive) e.currentTarget.style.background = 'transparent'; }}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-transform group-hover:scale-105 mt-0.5"
                style={{
                  background: `${item.color}18`,
                  borderColor: `${item.color}35`,
                  color: item.color,
                }}
              >
                <Icon size={13} strokeWidth={2.2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[11.5px] leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                    <HighlightText text={item.label} query={query} />
                  </span>
                  {item.badge && (
                    <span
                      className="text-[8px] font-extrabold px-1.5 py-0.2 rounded font-mono uppercase tracking-wider shrink-0"
                      style={{
                        background: 'color-mix(in srgb, var(--accent-color) 15%, transparent)',
                        color: 'var(--accent-color)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                  {item.url && (
                    <ExternalLink size={10} className="opacity-60 shrink-0" />
                  )}
                </div>
                <div className="text-[10.5px] leading-relaxed break-words mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  <HighlightText text={item.description} query={query} />
                </div>
              </div>
              <ArrowRight size={12} className="shrink-0 opacity-30 group-hover:opacity-80 transition-opacity self-center mt-1" style={{ color: 'var(--accent-color)' }} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Theme search result group ── */
function ThemeSearchGroup({ items, query, activeItemKey, currentTheme, onSelect }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <Palette size={10} style={{ color: 'var(--accent-color)' }} />
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Themes <span className="opacity-60">({items.length})</span>
        </p>
      </div>
      <ul className="space-y-1">
        {items.map((t) => {
          const isActive = currentTheme === t.id;
          const isKeyActive = activeItemKey === `theme-${t.id}`;
          const [bg, surface, accent] = t.preview || ['#000', '#222', '#6366f1'];
          const isWhite = isLightThemeMode(t.id);

          return (
            <li
              key={t.id}
              ref={(el) => {
                if (isKeyActive && el) el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => onSelect(t.id)}
              className="flex items-start gap-2.5 text-xs py-2 px-2.5 rounded-xl cursor-pointer group transition-all"
              style={{
                background: isKeyActive || isActive ? 'var(--bg-surface)' : 'transparent',
                border: isKeyActive
                  ? '1px solid color-mix(in srgb, var(--accent-color) 45%, transparent)'
                  : isActive
                  ? '1px solid var(--border-subtle)'
                  : '1px solid transparent',
              }}
              onMouseEnter={e => {
                if (!isActive && !isKeyActive) e.currentTarget.style.background = 'var(--bg-surface)';
              }}
              onMouseLeave={e => {
                if (!isActive && !isKeyActive) e.currentTarget.style.background = 'transparent';
              }}
            >
              {/* Mini color swatch preview */}
              <div
                className="w-7 h-5 rounded-lg shrink-0 border relative overflow-hidden flex items-end p-0.5 shadow-xs transition-transform group-hover:scale-105 mt-1"
                style={{
                  background: bg,
                  borderColor: isWhite ? '#d6cdc0' : 'rgba(255,255,255,0.18)',
                }}
              >
                <div
                  className="w-full h-1.5 rounded-sm opacity-80"
                  style={{ background: surface }}
                />
                <div
                  className="absolute top-1 right-1 w-2 h-2 rounded-full border border-white/20 shadow-xs"
                  style={{ background: accent }}
                />
              </div>

              {/* Theme title & description */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="font-semibold text-[11.5px] leading-snug break-words"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <HighlightText text={t.name} query={query} />
                  </span>
                  {isActive && (
                    <span
                      className="text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0"
                      style={{
                        background: 'var(--accent-glow)',
                        color: 'var(--accent-color)',
                      }}
                    >
                      Active
                    </span>
                  )}
                </div>
                <div
                  className="text-[10.5px] leading-relaxed break-words mt-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <HighlightText text={t.description} query={query} />
                </div>
              </div>

              {/* Action */}
              <div className="self-center mt-0.5 shrink-0">
                {isActive ? (
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--accent-color)', color: '#fff' }}
                    title="Currently active"
                  >
                    <Check size={11} strokeWidth={2.8} />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-[10px] font-bold px-2 py-0.5 rounded-lg shrink-0 transition-all opacity-85 group-hover:opacity-100 group-hover:scale-105 active:scale-95"
                    style={{
                      background: 'var(--accent-gradient)',
                      color: '#ffffff',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(t.id);
                    }}
                  >
                    Apply
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Unified Notification Panel (Shared by Desktop & Mobile) ── */
function NotificationPanel({ dueSoon, todayEvents, todayStr, onClose, onSelectTask, onSelectEvent }) {
  const totalAlerts = dueSoon.length + todayEvents.length;

  return (
    <div className="space-y-3">
      {/* Top specular highlight */}
      <div
        className="absolute top-0 inset-x-4 h-px pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="h-7 w-7 rounded-xl flex items-center justify-center border shrink-0"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <Bell size={13} style={{ color: 'var(--accent-color)' }} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold leading-tight break-words" style={{ color: 'var(--text-primary)' }}>
              Notifications
            </p>
            <p className="text-[10px] leading-tight" style={{ color: 'var(--text-muted)' }}>
              Deadlines &amp; today&rsquo;s schedule
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {totalAlerts > 0 && (
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-lg border"
              style={{
                background: 'rgba(244,63,94,0.14)',
                borderColor: 'rgba(244,63,94,0.32)',
                color: '#f43f5e',
              }}
            >
              {totalAlerts}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-7 w-7 rounded-xl flex items-center justify-center border transition-all active:scale-90 cursor-pointer hover:brightness-125"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
            aria-label="Close notifications"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Empty State */}
      {totalAlerts === 0 ? (
        <div className="py-5 px-2 text-center">
          <div
            className="h-10 w-10 rounded-2xl mx-auto mb-2 flex items-center justify-center border"
            style={{
              background: 'rgba(16,185,129,0.12)',
              borderColor: 'rgba(16,185,129,0.28)',
              color: '#10b981',
            }}
          >
            <Check size={18} strokeWidth={2.5} />
          </div>
          <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>All caught up</p>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            No urgent deadlines or events pending today.
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[min(46dvh,calc(100dvh-230px))] overflow-y-auto custom-scrollbar pr-0.5">
          {/* Due / Overdue Tasks */}
          {dueSoon.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider px-0.5" style={{ color: 'var(--text-muted)' }}>
                Task Deadlines ({dueSoon.length})
              </p>
              <ul className="space-y-1.5">
                {dueSoon.slice(0, 5).map((t) => {
                  const isOverdue = t.dueDate < todayStr;
                  const isToday = t.dueDate === todayStr;
                  const statusColor = isOverdue ? '#e11d48' : isToday ? '#d97706' : 'var(--accent-color)';
                  const statusLabel = isOverdue ? `Overdue (${t.dueDate})` : isToday ? 'Due Today' : `Due ${t.dueDate}`;

                  return (
                    <li
                      key={t.id}
                      onClick={() => onSelectTask(t)}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all active:scale-[0.98] group"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-card)'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0 mt-1.5"
                        style={{ background: statusColor }}
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-semibold leading-snug break-words block" style={{ color: 'var(--text-primary)' }}>
                          {t.title}
                        </span>
                        <span className="text-[10px] font-mono font-semibold mt-0.5 block" style={{ color: statusColor }}>
                          {statusLabel}
                        </span>
                      </div>
                      <ArrowRight size={12} className="shrink-0 opacity-30 group-hover:opacity-80 self-center" style={{ color: 'var(--accent-color)' }} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Today's Schedule Events */}
          {todayEvents.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider px-0.5" style={{ color: 'var(--text-muted)' }}>
                Today&rsquo;s Schedule ({todayEvents.length})
              </p>
              <ul className="space-y-1.5">
                {todayEvents.slice(0, 4).map((ev) => (
                  <li
                    key={ev.id}
                    onClick={() => onSelectEvent(ev)}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all active:scale-[0.98] group"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-card)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                  >
                    <Calendar size={12} className="shrink-0 mt-0.5" style={{ color: 'var(--accent-color)' }} />
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-semibold leading-snug break-words block" style={{ color: 'var(--text-primary)' }}>
                        {ev.title}
                      </span>
                      <span className="text-[10px] font-mono mt-0.5 block" style={{ color: 'var(--text-muted)' }}>
                        {ev.time || 'All Day'}
                      </span>
                    </div>
                    <ArrowRight size={12} className="shrink-0 opacity-30 group-hover:opacity-80 self-center" style={{ color: 'var(--accent-color)' }} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Footer Quick Links (Squircle Action Buttons) */}
      <div className="pt-2.5 border-t grid grid-cols-1 xs:grid-cols-2 gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={() => onSelectTask(null)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all hover:brightness-125 active:scale-95 cursor-pointer whitespace-nowrap"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-card)',
            color: 'var(--accent-color)',
          }}
        >
          <span>View all tasks</span>
          <ArrowRight size={11} className="shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => onSelectEvent(null)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all hover:brightness-125 active:scale-95 cursor-pointer whitespace-nowrap"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-card)',
            color: 'var(--text-primary)',
          }}
        >
          <span>Open calendar</span>
          <ArrowRight size={11} className="shrink-0" style={{ color: 'var(--accent-color)' }} />
        </button>
      </div>
    </div>
  );
}
