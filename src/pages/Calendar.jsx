import { useMemo, useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  Trash2,
  Pencil,
  CheckCircle2,
  CalendarDays,
  Layers,
  ListTodo,
  Tag,
  AlertCircle,
  Bell,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import Card from '../components/Card';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import Toggle from '../components/Toggle';
import CustomDatePicker from '../components/CustomDatePicker';
import CustomTimePicker from '../components/CustomTimePicker';
import SlidingIndicator from '../components/SlidingHighlight';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { getFestivalEvents } from '../utils/festivals';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const CATEGORIES = [
  { id: 'work',     label: 'Work',     color: '#818cf8', bg: 'rgba(99,102,241,0.14)', border: 'rgba(99,102,241,0.34)' },
  { id: 'personal', label: 'Personal', color: '#34d399', bg: 'rgba(52,211,153,0.14)', border: 'rgba(52,211,153,0.34)' },
  { id: 'meeting',  label: 'Meeting',  color: '#38bdf8', bg: 'rgba(56,189,248,0.14)', border: 'rgba(56,189,248,0.34)' },
  { id: 'urgent',   label: 'Urgent',   color: '#fb7185', bg: 'rgba(251,113,133,0.14)', border: 'rgba(251,113,133,0.34)' },
];

const FESTIVAL_META = {
  id: 'festival',
  label: 'Festival',
  color: '#ec4899',
  bg: 'rgba(236,72,153,0.14)',
  border: 'rgba(236,72,153,0.34)',
};

const getCatMeta = (id, isTask, isFestival = false) => {
  if (isTask) {
    return { id: 'task', label: 'Task', color: '#f59e0b', bg: 'rgba(245,158,11,0.14)', border: 'rgba(245,158,11,0.34)' };
  }
  if (isFestival || id === 'festival') {
    return FESTIVAL_META;
  }
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
};

function formatEventShareText(ev) {
  const title = (ev?.title || '').trim() || 'Untitled event';
  const meta = getCatMeta(ev?.category, ev?.isTask, ev?.isFestival);
  let dateLabel = ev?.date || '';
  if (ev?.date) {
    const parsed = new Date(`${ev.date}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      dateLabel = parsed.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }
  const timeLabel = ev?.time
    ? ev.time
    : ev?.isTask
    ? 'Task Deadline'
    : ev?.isFestival
    ? 'Festival · All Day'
    : 'All Day';
  const whenLine = [dateLabel, timeLabel].filter(Boolean).join(' · ');
  const metaLine = `${whenLine}${meta?.label ? ` (${meta.label})` : ''}`;
  const notes = (ev?.description || '').trim();
  const lines = [title, metaLine];
  if (notes) lines.push('', notes);
  return { title, text: lines.join('\n') };
}

const emptyForm = {
  title: '',
  date: '',
  time: '09:00',
  category: 'work',
  description: '',
  reminder: false,
};

function localISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfWeek(d) {
  const c = new Date(d);
  c.setDate(c.getDate() - c.getDay());
  return c;
}

function getMonthGridDays(year, month) {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((firstDay.getDay() + daysInMonth) / 7) * 7;
  const gridStart = startOfWeek(firstDay);
  return Array.from({ length: totalCells }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(d.getDate() + i);
    return d;
  });
}

function relativeDay(iso) {
  if (!iso) return '';
  const parsed = new Date(iso + 'T00:00:00');
  if (Number.isNaN(parsed.getTime())) return iso;
  const today = localISO(new Date());
  const tomorrow = localISO(new Date(Date.now() + 86400000));
  if (iso === today) return 'Today';
  if (iso === tomorrow) return 'Tomorrow';
  return parsed.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function Field({ label, children }) {
  return (
    <div>
      <label
        className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  background: 'var(--bg-surface)',
  borderColor: 'var(--border-card)',
  color: 'var(--text-primary)',
};

export default function CalendarPage() {
  const { events, tasks, addEvent, updateEvent, deleteEvent } = useData();
  const { theme } = useTheme();
  const { settings, toggleSetting, playChime } = useSettings();
  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';
  const showFestivals = settings?.showFestivals !== false;

  const [view, setView] = useState('planner'); // 'planner' | 'agenda' | 'week' | 'month'
  const [cursor, setCursor] = useState(new Date());
  const [filterType, setFilterType] = useState('all'); // 'all' | 'events' | 'tasks'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [calFilterOpen, setCalFilterOpen] = useState(false);
  const [calFilterPos, setCalFilterPos] = useState(null);
  const [mobileCalCompact, setMobileCalCompact] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [shareToast, setShareToast] = useState(null);
  const toastTimerRef = useRef(null);
  const location = useLocation();
  const routeTimerRef = useRef(null);
  const viewSwitchRef = useRef(null);
  const filterSwitchRef = useRef(null);
  const calFilterRef = useRef(null);
  const calFilterBtnRef = useRef(null);
  const calFilterPanelRef = useRef(null);

  function computeCalFilterPos() {
    const rect = calFilterBtnRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const width = Math.min(224, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
    const estHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const top =
      spaceBelow >= estHeight || rect.top < estHeight
        ? Math.min(rect.bottom + 8, window.innerHeight - 60)
        : Math.max(12, rect.top - estHeight - 8);
    return { top, left, width };
  }

  useEffect(() => {
    if (!calFilterOpen) return;
    function onPointerDown(e) {
      if (
        calFilterRef.current &&
        !calFilterRef.current.contains(e.target) &&
        (!calFilterPanelRef.current || !calFilterPanelRef.current.contains(e.target))
      ) {
        setCalFilterOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setCalFilterOpen(false);
    }
    function onViewportChange() {
      const next = computeCalFilterPos();
      if (next) setCalFilterPos(next);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [calFilterOpen]);

  useEffect(() => {
    if (location.state?.createEvent) {
      const prefill = location.state?.prefillTitle || '';
      window.history.replaceState({}, '');
      setEditing(null);
      setForm({ ...emptyForm, title: prefill, date: localISO(new Date()) });
      clearTimeout(routeTimerRef.current);
      routeTimerRef.current = setTimeout(() => setModalOpen(true), 60);
    } else if (location.state?.openEventId) {
      const target = events.find((ev) => ev.id === location.state.openEventId);
      window.history.replaceState({}, '');
      if (target) {
        clearTimeout(routeTimerRef.current);
        routeTimerRef.current = setTimeout(() => openEdit(target), 60);
      }
    }
    return () => clearTimeout(routeTimerRef.current);
  }, [location.state, events]);

  const today = localISO(new Date());
  const tomorrow = localISO(new Date(Date.now() + 86400000));
  const selectedIso = localISO(cursor);
  const currentYear = new Date().getFullYear();
  const cursorYear = cursor.getFullYear();

  const festivalEvents = useMemo(() => {
    if (!showFestivals) return [];
    return getFestivalEvents([currentYear - 1, currentYear, currentYear + 1, cursorYear]);
  }, [showFestivals, currentYear, cursorYear]);

  const taskEvents = useMemo(
    () =>
      tasks
        .filter((t) => t.dueDate && t.status !== 'Completed')
        .map((t) => ({
          id: `task-${t.id}`,
          title: t.title,
          date: t.dueDate,
          time: '',
          isTask: true,
          priority: t.priority,
          description: t.description || '',
          category: 'urgent',
        })),
    [tasks]
  );

  const allItems = useMemo(
    () => [
      ...events.map((e) => ({ ...e, isTask: false, isFestival: false })),
      ...festivalEvents,
      ...taskEvents,
    ],
    [events, festivalEvents, taskEvents]
  );

  const filteredItems = useMemo(() => {
    let list = allItems;
    if (filterType === 'events') list = list.filter((i) => !i.isTask);
    else if (filterType === 'tasks') list = list.filter((i) => i.isTask);
    if (categoryFilter !== 'all') {
      list = list.filter((i) => {
        const catKey = i.isFestival ? 'festival' : i.category || 'work';
        return catKey === categoryFilter;
      });
    }
    return list;
  }, [allItems, filterType, categoryFilter]);

  function itemsOn(dateStr) {
    return filteredItems
      .filter((e) => e.date === dateStr)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }

  const todayCount = useMemo(
    () => allItems.filter((i) => i.date === today).length,
    [allItems, today]
  );

  const spotlightItems = useMemo(() => {
    return [...allItems]
      .filter((i) => i.date >= today)
      .sort((a, b) => {
        const aScore =
          (a.date === today ? 4 : a.date === tomorrow ? 2 : 0) +
          (a.category === 'urgent' || a.priority === 'High' ? 3 : 0) +
          (!a.isFestival ? 2 : 0);
        const bScore =
          (b.date === today ? 4 : b.date === tomorrow ? 2 : 0) +
          (b.category === 'urgent' || b.priority === 'High' ? 3 : 0) +
          (!b.isFestival ? 2 : 0);
        if (bScore !== aScore) return bScore - aScore;
        return a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '');
      })
      .slice(0, 4);
  }, [allItems, today, tomorrow]);

  function openNew(dateStr, timeStr = '09:00') {
    if (playChime) playChime('pop');
    setEditing(null);
    setForm({
      ...emptyForm,
      date: dateStr || selectedIso,
      time: timeStr,
    });
    setModalOpen(true);
  }

  function openEdit(event) {
    if (playChime) playChime('pop');
    setEditing(event);
    setForm({
      title: event.title || '',
      date: event.date || selectedIso,
      time: event.isTask || event.isFestival ? (event.time || '') : (event.time || '09:00'),
      category: event.category || 'work',
      description: event.description || '',
      reminder: !!event.reminder,
    });
    setModalOpen(true);
  }

  function handleQuickDelete(e, item) {
    e.stopPropagation();
    if (item.isTask || item.isFestival) return;
    if (playChime) playChime('warning');
    deleteEvent(item.id);
  }

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  function showShareToast(message) {
    clearTimeout(toastTimerRef.current);
    setShareToast({ id: Date.now(), message });
    toastTimerRef.current = setTimeout(() => setShareToast(null), 3000);
  }

  async function handleShareEvent(eventLike) {
    if (playChime) playChime('pop');
    const { title, text } = formatEventShareText(eventLike);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard unavailable');
      }
      if (playChime) playChime('success');
      showShareToast('Copied event details to share!');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        if (playChime) playChime('success');
        showShareToast('Copied event details to share!');
      } catch {}
    }
  }

  function handleQuickShare(e, item) {
    e.stopPropagation();
    handleShareEvent(item);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (editing?.isTask || editing?.isFestival) {
      setModalOpen(false);
      return;
    }
    const cleanTitle = form.title.trim();
    if (!cleanTitle || !form.date) return;
    const payload = { ...form, title: cleanTitle };
    if (editing) updateEvent(editing.id, payload);
    else addEvent(payload);
    if (playChime) playChime('success');
    setModalOpen(false);
  }

  function handleDelete() {
    if (editing && !editing.isTask && !editing.isFestival) {
      deleteEvent(editing.id);
      if (playChime) playChime('warning');
    }
    setModalOpen(false);
  }

  function shift(amount) {
    if (playChime) playChime('pop');
    const next = new Date(cursor);
    if (view === 'month') next.setMonth(next.getMonth() + amount);
    else if (view === 'week') next.setDate(next.getDate() + amount * 7);
    else next.setDate(next.getDate() + amount);
    setCursor(next);
  }

  const headerDateTitle =
    view === 'month'
      ? `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`
      : view === 'week'
      ? `Week of ${startOfWeek(cursor).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
      : cursor.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric' });

  const VIEW_MODES = [
    { id: 'planner', label: 'Day', icon: Clock },
    { id: 'agenda',  label: 'Agenda', icon: ListTodo },
    { id: 'week',    label: 'Week', icon: Layers },
    { id: 'month',   label: 'Month', icon: CalendarDays },
  ];

  return (
    <div className="w-full min-w-0 space-y-3.5 sm:space-y-5 animate-fade-up max-w-7xl mx-auto pb-28 sm:pb-12">
      {/* ── Unified Command Header ────────────────────────────── */}
      <div
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 min-w-0"
        style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}
      >
        {/* Top Row: Title + Live Today Pill + Mobile Single CTA */}
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="h-10 w-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--accent-color)',
              }}
            >
              <CalendarIcon size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                <h1
                  className={`font-display text-lg sm:text-2xl font-extrabold tracking-tight leading-tight${isNotebook ? ' nb-hand text-2xl sm:text-3xl' : ''}`}
                  style={{ color: 'var(--text-primary)' }}
                >
                  Schedule
                </h1>
                <button
                  type="button"
                  data-odee-target="cal-today-btn"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setCursor(new Date());
                    setView('planner');
                  }}
                  className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold px-2.5 py-1 rounded-xl border cursor-pointer transition-all hover:brightness-110 active:scale-95 shrink-0 whitespace-nowrap"
                  style={{
                    color: todayCount > 0 ? 'var(--accent-color)' : 'var(--text-muted)',
                    borderColor: todayCount > 0 ? 'color-mix(in srgb, var(--accent-color) 35%, transparent)' : 'var(--border-subtle)',
                    background: todayCount > 0 ? 'color-mix(in srgb, var(--accent-color) 12%, transparent)' : 'var(--bg-surface)',
                  }}
                  title="Jump to Today"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  {todayCount} Today
                </button>
              </div>
              <p className="text-[11px] sm:text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Mobile & Tablet Single CTA (wrapped in plain div so .btn-glass-primary never overrides lg:hidden) */}
          <div className="lg:hidden shrink-0">
            <button
              type="button"
              onClick={() => openNew()}
              className="btn-glass-primary rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Plus size={14} className="shrink-0" />
              <span>New</span>
            </button>
          </div>
        </div>

        {/* Bottom Row on Mobile / Right Side on Desktop: Full-Width Switcher + Desktop CTA */}
        <div className="flex items-center justify-between lg:justify-end gap-2.5 min-w-0 w-full lg:w-auto">
          <div
            ref={viewSwitchRef}
            data-odee-target="cal-view-modes"
            className="relative grid grid-cols-4 sm:inline-flex rounded-2xl p-1 gap-1 w-full sm:w-auto border min-w-0"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-card)' }}
          >
            <SlidingIndicator
              containerRef={viewSwitchRef}
              activeKey={view}
              className="rounded-xl"
              style={{
                background: 'var(--accent-gradient)',
                boxShadow: '0 2px 10px var(--accent-glow)',
              }}
            />
            {VIEW_MODES.map((m) => {
              const Icon = m.icon;
              const active = view === m.id;
              return (
                <button
                  key={m.id}
                  data-slide-key={m.id}
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setView(m.id);
                  }}
                  className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold transition-colors duration-200 cursor-pointer min-w-0 whitespace-nowrap"
                  style={{
                    color: active ? 'var(--accent-on-primary, #ffffff)' : 'var(--text-muted)',
                  }}
                >
                  <Icon size={13} className="shrink-0" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop CTA (wrapped in plain div so .btn-glass-primary never overrides hidden) */}
          <div className="hidden lg:block shrink-0">
            <button
              type="button"
              onClick={() => openNew()}
              className="btn-glass-primary rounded-xl px-4 py-2 text-xs font-bold text-white transition-all shadow-lg active:scale-95 cursor-pointer whitespace-nowrap"
              style={{ boxShadow: '0 4px 18px var(--accent-glow)' }}
            >
              <Plus size={15} className="shrink-0" />
              <span>New event</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Workspace Grid ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start min-w-0">
        {/* ── MOBILE TOP CALENDAR (Upper side right below view switcher for Day/Agenda) ── */}
        {view !== 'month' && view !== 'week' && (
          <div data-odee-target="cal-date-jump" className="lg:hidden min-w-0">
            <DateJumpCard
              cursor={cursor}
              selectedIso={selectedIso}
              today={today}
              filteredItems={filteredItems}
              compact={mobileCalCompact}
              onToggleCompact={() => setMobileCalCompact((v) => !v)}
              onSelectDate={(d) => {
                if (playChime) playChime('pop');
                setCursor(d);
              }}
              onToday={() => {
                if (playChime) playChime('pop');
                setCursor(new Date());
              }}
              onQuickSchedule={() => openNew(selectedIso)}
              selectedDayCount={itemsOn(selectedIso).length}
              isNotebook={isNotebook}
              showCompactToggle
            />
          </div>
        )}

        {/* ── DESKTOP LEFT STICKY RAIL (Calendar + Priority Spotlight on lg+) ── */}
        {view !== 'month' && view !== 'week' && (
          <div data-odee-target="cal-date-jump" className="hidden lg:block lg:col-span-4 space-y-4 lg:sticky lg:top-24 min-w-0">
            <DateJumpCard
              cursor={cursor}
              selectedIso={selectedIso}
              today={today}
              filteredItems={filteredItems}
              compact={false}
              onSelectDate={(d) => {
                if (playChime) playChime('pop');
                setCursor(d);
              }}
              onToday={() => {
                if (playChime) playChime('pop');
                setCursor(new Date());
              }}
              onQuickSchedule={() => openNew(selectedIso)}
              selectedDayCount={itemsOn(selectedIso).length}
              isNotebook={isNotebook}
            />

            <PrioritySpotlightCard
              spotlightItems={spotlightItems}
              onItemClick={openEdit}
              isNotebook={isNotebook}
            />
          </div>
        )}

        {/* ── PRIMARY SCHEDULE WORKSPACE ───────────────────────── */}
        <div className={`${view === 'month' || view === 'week' ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-4 min-w-0`}>
          {/* Workspace Sub-Toolbar: Navigation + Quick Filters */}
          <div
            className="relative z-30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 sm:px-3.5 sm:py-2.5 rounded-3xl border glass-card min-w-0"
            style={{ borderColor: 'var(--border-card)' }}
          >
            {/* Date Shift Controls */}
            <div className="flex items-center justify-between sm:justify-start gap-1.5 min-w-0 w-full sm:w-auto">
              <div className="flex items-center gap-1 min-w-0 flex-1 sm:flex-initial">
                <NavBtn onClick={() => shift(-1)} ariaLabel="Previous">
                  <ChevronLeft size={14} />
                </NavBtn>
                <button
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setCursor(new Date());
                  }}
                  className="px-2 py-1 rounded-xl text-xs sm:text-sm font-extrabold font-display tracking-tight hover:brightness-125 cursor-pointer transition-all min-w-0 flex-1 sm:flex-initial truncate text-center sm:text-left"
                  style={{ color: 'var(--text-primary)' }}
                  title="Click to jump to Today"
                >
                  {headerDateTitle}
                </button>
                <NavBtn onClick={() => shift(1)} ariaLabel="Next">
                  <ChevronRight size={14} />
                </NavBtn>
              </div>
              {selectedIso !== today && (
                <button
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setCursor(new Date());
                  }}
                  className="px-2.5 py-1 rounded-xl text-[10px] font-bold border cursor-pointer shrink-0 whitespace-nowrap"
                  style={{
                    background: 'color-mix(in srgb, var(--accent-color) 14%, transparent)',
                    borderColor: 'color-mix(in srgb, var(--accent-color) 35%, transparent)',
                    color: 'var(--accent-color)',
                  }}
                >
                  Today
                </button>
              )}
            </div>

            {/* Filter Chips + Notes-Style Category Dropdown */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0 min-w-0">
              <div
                ref={filterSwitchRef}
                className="relative grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-2xl border flex-1 sm:flex-initial min-w-0"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <SlidingIndicator
                  containerRef={filterSwitchRef}
                  activeKey={filterType}
                  observeKey={`${events.length}-${festivalEvents.length}-${taskEvents.length}`}
                  className="rounded-xl"
                  style={{
                    background: 'var(--bg-card-solid)',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                  }}
                />
                {[
                  { id: 'all', label: 'All', count: allItems.length },
                  { id: 'events', label: 'Events', count: events.length + festivalEvents.length },
                  { id: 'tasks', label: 'Tasks', count: taskEvents.length },
                ].map((tab) => {
                  const active = filterType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      data-slide-key={tab.id}
                      type="button"
                      onClick={() => {
                        if (playChime) playChime('pop');
                        setFilterType(tab.id);
                      }}
                      className="relative z-10 flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors duration-200 cursor-pointer min-w-0 whitespace-nowrap"
                      style={{
                        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      <span className="truncate">{tab.label}</span>
                      <span className="opacity-65 font-mono text-[10px] shrink-0">({tab.count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Notes-Style Category Filter Dropdown */}
              <div className="relative shrink-0" ref={calFilterRef}>
                <button
                  ref={calFilterBtnRef}
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setCalFilterOpen((v) => {
                      const next = !v;
                      if (next) {
                        const pos = computeCalFilterPos();
                        if (pos) setCalFilterPos(pos);
                      }
                      return next;
                    });
                  }}
                  title="Filter by category"
                  className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-2xl border text-[11px] font-bold transition-all hover:brightness-110 active:scale-95 cursor-pointer"
                  style={{
                    background:
                      categoryFilter !== 'all'
                        ? 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))'
                        : 'var(--bg-surface)',
                    borderColor:
                      categoryFilter !== 'all' || calFilterOpen ? 'var(--accent-color)' : 'var(--border-card)',
                    color: categoryFilter !== 'all' ? 'var(--accent-color)' : 'var(--text-primary)',
                  }}
                >
                  <Tag size={12} style={{ color: 'var(--accent-color)' }} />
                  <span className="hidden sm:inline">
                    {categoryFilter === 'all'
                      ? 'Category'
                      : categoryFilter === 'festival'
                      ? 'Festival'
                      : CATEGORIES.find((c) => c.id === categoryFilter)?.label || categoryFilter}
                  </span>
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-200 ${calFilterOpen ? 'rotate-180' : ''}`}
                    style={{ color: categoryFilter !== 'all' ? 'var(--accent-color)' : 'var(--text-muted)' }}
                  />
                </button>

                {calFilterOpen &&
                  calFilterPos &&
                  typeof document !== 'undefined' &&
                  createPortal(
                    <div
                      ref={calFilterPanelRef}
                      onClick={(e) => e.stopPropagation()}
                      className="fixed rounded-3xl border p-2 shadow-2xl space-y-0.5 z-[1200] animate-menu-pop"
                      style={{
                        top: `${calFilterPos.top}px`,
                        left: `${calFilterPos.left}px`,
                        width: `${calFilterPos.width}px`,
                        background: 'var(--bg-card-solid)',
                        borderColor: 'var(--border-card)',
                        backdropFilter: 'blur(16px)',
                        WebkitBackdropFilter: 'blur(16px)',
                      }}
                    >
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        Categories
                      </div>
                      {[
                        { id: 'all', label: 'All categories', color: null },
                        ...CATEGORIES,
                        ...(showFestivals ? [FESTIVAL_META] : []),
                      ].map((cat) => {
                        const count =
                          cat.id === 'all'
                            ? allItems.length
                            : allItems.filter((i) => (i.isFestival ? 'festival' : i.category || 'work') === cat.id).length;
                        const active = categoryFilter === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              if (playChime) playChime('pop');
                              setCategoryFilter(cat.id);
                              setCalFilterOpen(false);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl text-xs font-semibold transition-all cursor-pointer"
                            style={
                              active
                                ? {
                                    background: 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-surface))',
                                    color: 'var(--accent-color)',
                                  }
                                : {
                                    background: 'transparent',
                                    color: 'var(--text-primary)',
                                  }
                            }
                          >
                            <span className="flex items-center gap-2 truncate">
                              {cat.color ? (
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: cat.color }} />
                              ) : (
                                <Tag size={12} className="shrink-0 opacity-75" />
                              )}
                              <span className="truncate">{cat.label}</span>
                            </span>
                            <span className="text-[11px] font-mono opacity-75 shrink-0">{count}</span>
                          </button>
                        );
                      })}
                      <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
                      <button
                        type="button"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          const nextShow = !showFestivals;
                          if (!nextShow && categoryFilter === 'festival') {
                            setCategoryFilter('all');
                          }
                          toggleSetting('showFestivals');
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Sparkles size={12} className="shrink-0" style={{ color: FESTIVAL_META.color }} />
                          <span className="truncate">Pre-added Festivals</span>
                        </span>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                          style={
                            showFestivals
                              ? { background: FESTIVAL_META.bg, color: FESTIVAL_META.color }
                              : { background: 'var(--bg-surface)', color: 'var(--text-muted)' }
                          }
                        >
                          {showFestivals ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>,
                    document.body
                  )}
              </div>
            </div>
          </div>

          {/* Active View Canvas */}
          {view === 'planner' && (
            <DayPlannerView
              cursor={cursor}
              today={today}
              itemsOn={itemsOn}
              onSlotClick={(time) => openNew(selectedIso, time)}
              onItemClick={openEdit}
              onQuickShare={handleQuickShare}
              onQuickDelete={handleQuickDelete}
              isNotebook={isNotebook}
            />
          )}

          {view === 'agenda' && (
            <AgendaView
              allItems={filteredItems}
              today={today}
              selectedIso={selectedIso}
              onItemClick={openEdit}
              onQuickShare={handleQuickShare}
              onQuickDelete={handleQuickDelete}
              onNewClick={openNew}
              isNotebook={isNotebook}
            />
          )}

          {view === 'week' && (
            <WeekView
              cursor={cursor}
              today={today}
              itemsOn={itemsOn}
              onDayClick={(iso) => openNew(iso)}
              onItemClick={openEdit}
              onQuickShare={handleQuickShare}
              onQuickDelete={handleQuickDelete}
              isNotebook={isNotebook}
            />
          )}

          {view === 'month' && (
            <MonthView
              cursor={cursor}
              today={today}
              selectedIso={selectedIso}
              itemsOn={itemsOn}
              onSelectDay={(d) => setCursor(d)}
              onDayDoubleOrAdd={(iso) => openNew(iso)}
              onItemClick={openEdit}
              onQuickShare={handleQuickShare}
              onQuickDelete={handleQuickDelete}
              isNotebook={isNotebook}
            />
          )}
        </div>

        {/* ── MOBILE PRIORITY SPOTLIGHT (Neatly tucked below active schedule) ── */}
        {view !== 'month' && view !== 'week' && (
          <div className="lg:hidden min-w-0">
            <PrioritySpotlightCard
              spotlightItems={spotlightItems}
              onItemClick={openEdit}
              isNotebook={isNotebook}
            />
          </div>
        )}
      </div>

      {/* ── Event Modal (Single Unified Non-Scrollable Box) ─────── */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? editing.isTask
              ? 'View task deadline'
              : editing.isFestival
              ? 'Festival event'
              : 'Edit event'
            : 'New event'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <Field label="Title">
            <input
              required
              value={form.title}
              disabled={Boolean(editing?.isTask || editing?.isFestival)}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Team Standup, Product Launch…"
              className="w-full rounded-2xl px-3.5 py-2 text-base sm:text-sm outline-none border transition-all"
              style={inputStyle}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Field label="Date">
              <CustomDatePicker
                required
                disabled={Boolean(editing?.isTask || editing?.isFestival)}
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                placeholder="Select date"
              />
            </Field>
            <Field label="Time">
              <CustomTimePicker
                disabled={Boolean(editing?.isTask || editing?.isFestival)}
                value={form.time}
                onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                placeholder="Select time"
                align="right"
              />
            </Field>
          </div>

          {editing?.isFestival && (
            <div
              className="flex items-center gap-2 rounded-2xl px-3 py-2 text-[11px] font-semibold border"
              style={{
                background: FESTIVAL_META.bg,
                borderColor: FESTIVAL_META.border,
                color: FESTIVAL_META.color,
              }}
            >
              <Sparkles size={13} className="shrink-0" />
              <span>Pre-added festival calendar event · toggle anytime in Category or Settings</span>
            </div>
          )}

          {!editing?.isTask && !editing?.isFestival && (
            <div>
              <label
                className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, category: cat.id }))}
                    className="flex items-center justify-center gap-1 rounded-xl py-1.5 px-2 text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer min-w-0"
                    style={{
                      background: form.category === cat.id ? cat.bg : 'var(--bg-surface)',
                      borderColor: form.category === cat.id ? cat.color : 'var(--border-subtle)',
                      color: form.category === cat.id ? cat.color : 'var(--text-muted)',
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: cat.color }} />
                    <span className="truncate">{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <Field label="Agenda / Notes">
            <textarea
              value={form.description}
              disabled={Boolean(editing?.isTask || editing?.isFestival)}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              placeholder="Add details, Zoom link, or location…"
              className="w-full rounded-2xl px-3.5 py-2 text-base sm:text-xs outline-none border transition-all resize-none leading-relaxed"
              style={inputStyle}
            />
          </Field>

          {!editing?.isTask && !editing?.isFestival && (
            <div
              className="flex items-center justify-between rounded-2xl px-3.5 py-2"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Set event reminder
                </p>
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Notify ahead of time
                </p>
              </div>
              <Toggle
                on={form.reminder}
                onToggle={() => setForm((f) => ({ ...f, reminder: !f.reminder }))}
                label="Toggle event reminder"
              />
            </div>
          )}

          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-2"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {editing && !editing.isTask && !editing.isFestival && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex items-center gap-1.5 rounded-xl px-3 sm:px-3.5 py-1.5 text-xs font-semibold transition-all hover:brightness-125 cursor-pointer shrink-0 whitespace-nowrap"
                  style={{
                    background: 'rgba(251,113,133,0.1)',
                    border: '1px solid rgba(251,113,133,0.3)',
                    color: '#fb7185',
                  }}
                >
                  <Trash2 size={13} /> Delete
                </button>
              )}
              {(editing || form.title.trim()) && (
                <button
                  type="button"
                  onClick={() =>
                    handleShareEvent(editing?.isTask || editing?.isFestival ? { ...editing, ...form } : form)
                  }
                  className="btn-glass flex items-center gap-1.5 rounded-xl px-3 sm:px-3.5 py-1.5 text-xs font-semibold transition-all hover:brightness-110 cursor-pointer shrink-0 whitespace-nowrap"
                  style={{ color: 'var(--accent-color)' }}
                >
                  <Share2 size={12} /> Share
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-glass rounded-xl px-3.5 sm:px-4 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {editing?.isTask || editing?.isFestival ? 'Close' : 'Cancel'}
              </button>
              {!editing?.isTask && !editing?.isFestival && (
                <button
                  type="submit"
                  className="btn-glass-primary rounded-xl px-4 sm:px-5 py-1.5 text-xs font-bold text-white shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  {editing ? 'Save changes' : 'Add event'}
                </button>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* ── Share Clipboard Fallback Toast ── */}
      {shareToast &&
        createPortal(
          <div
            key={shareToast.id}
            className="fixed bottom-[90px] md:bottom-24 inset-x-0 mx-auto w-fit max-w-[calc(100vw-24px)] z-[1300] animate-fade-in"
          >
            <div
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-3xl border shadow-2xl text-xs font-semibold"
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <Share2 size={13} className="shrink-0" style={{ color: 'var(--accent-color)' }} />
              <span className="min-w-0 leading-snug">{shareToast.message}</span>
              <button
                type="button"
                onClick={() => setShareToast(null)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer shrink-0"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={12} />
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

/* ── VIEW 1: Clean Unclustered Day Planner ───────────────── */
function DayPlannerView({ cursor, today, itemsOn, onSlotClick, onItemClick, onQuickShare, onQuickDelete, isNotebook }) {
  const iso = localISO(cursor);
  const dayItems = itemsOn(iso);
  const isToday = iso === today;
  const [showAllHours, setShowAllHours] = useState(false);

  const timedItems = dayItems.filter((i) => i.time && i.time.toLowerCase() !== 'all day');
  const allDayItems = dayItems.filter((i) => !i.time || i.time.toLowerCase() === 'all day');

  // Show business hours (08:00-20:00) by default, or all 06:00-23:00 if expanded
  const allHours = Array.from({ length: 18 }, (_, i) => i + 6);
  const visibleHours = showAllHours
    ? allHours
    : allHours.filter((h) => {
        const prefix = String(h).padStart(2, '0');
        const hasItem = timedItems.some((i) => i.time.startsWith(prefix));
        return hasItem || (h >= 8 && h <= 20);
      });

  const currentHour = new Date().getHours();

  return (
    <div className="space-y-4 min-w-0">
      {/* All-Day & Task Deadlines Strip */}
      {allDayItems.length > 0 && (
        <Card className={`p-3 sm:p-3.5 overflow-hidden${isNotebook ? ' nb-ruled nb-dog-ear' : ''}`} hover={false}>
          <div className="flex items-center gap-2 mb-2 min-w-0">
            <Tag size={12} className="shrink-0" style={{ color: 'var(--accent-color)' }} />
            <span className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: 'var(--text-muted)' }}>
              All-Day &amp; Task Deadlines ({allDayItems.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-2 min-w-0">
            {allDayItems.map((item) => {
              const meta = getCatMeta(item.category, item.isTask, item.isFestival);
              return (
                <div
                  key={item.id}
                  onClick={() => onItemClick(item)}
                  className="group flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all hover:brightness-110 max-w-full min-w-0"
                  style={{
                    background: meta.bg,
                    borderColor: meta.border,
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ background: meta.color }} />
                  <span className="truncate">{item.title}</span>
                  {item.priority && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0" style={{ background: 'var(--bg-card-solid)', color: meta.color }}>
                      {item.priority}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => onQuickShare(e, item)}
                    className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 touch-always-visible p-1 rounded hover:text-[var(--accent-color)] cursor-pointer shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="Share event"
                  >
                    <Share2 size={11} />
                  </button>
                  {!item.isTask && !item.isFestival && (
                    <button
                      type="button"
                      onClick={(e) => onQuickDelete(e, item)}
                      className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 touch-always-visible p-1 rounded hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                      aria-label="Delete event"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Hourly Day Timeline */}
      <div data-odee-target="cal-main-stream">
      <Card className={`p-3 sm:p-5 overflow-hidden${isNotebook ? ' nb-ruled nb-margin nb-brass-corner' : ''}`} hover={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2 min-w-0">
            <Clock size={14} className="shrink-0" style={{ color: 'var(--accent-color)' }} />
            <span className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {relativeDay(iso)} Timeline
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg shrink-0 whitespace-nowrap" style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
              {timedItems.length} scheduled
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowAllHours((v) => !v)}
            className="btn-glass px-2.5 py-1 rounded-xl text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap"
            style={{ color: 'var(--accent-color)' }}
          >
            {showAllHours ? 'Work hours (8–20)' : 'All hours (6–23)'}
          </button>
        </div>

        {timedItems.length === 0 && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 mb-3 px-3 py-2 rounded-2xl border min-w-0"
            style={{
              background: 'color-mix(in srgb, var(--accent-color) 7%, var(--bg-surface))',
              borderColor: 'color-mix(in srgb, var(--accent-color) 22%, transparent)',
            }}
          >
            <span className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Open day · quick plan:
            </span>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {[
                { label: '09:00', tag: 'Morning' },
                { label: '14:00', tag: 'Afternoon' },
                { label: '18:00', tag: 'Evening' },
              ].map((slot) => (
                <button
                  key={slot.label}
                  type="button"
                  onClick={() => onSlotClick(slot.label)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border cursor-pointer transition-all hover:brightness-125 active:scale-95 whitespace-nowrap"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  <Plus size={10} className="shrink-0" />
                  <span className="font-mono">{slot.label}</span>
                  <span className="hidden sm:inline opacity-75">{slot.tag}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="divide-y divide-[var(--border-subtle)]">
          {visibleHours.map((hour) => {
            const timePrefix = String(hour).padStart(2, '0');
            const hourSlot = `${timePrefix}:00`;
            const slotItems = timedItems.filter((i) => i.time.startsWith(timePrefix));
            const isNowHour = isToday && hour === currentHour;

            return (
              <div
                key={hour}
                className="group relative flex items-center min-h-[48px] py-1.5 transition-colors rounded-xl px-1 sm:px-1.5 min-w-0"
                style={{
                  background: isNowHour ? 'color-mix(in srgb, var(--accent-color) 7%, transparent)' : undefined,
                }}
              >
                {/* Time Label */}
                <div className="w-12 sm:w-16 shrink-0 text-right pr-2 sm:pr-3 flex items-center justify-end gap-1">
                  {isNowHour && (
                    <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-rose-500 animate-pulse shrink-0" title="Current hour" />
                  )}
                  <span
                    className="font-mono text-[10px] sm:text-[11px] font-bold"
                    style={{ color: isNowHour ? '#f43f5e' : 'var(--text-muted)' }}
                  >
                    {hourSlot}
                  </span>
                </div>

                {/* Slot Items or Clean Add Button */}
                <div className="flex-1 min-w-0 flex flex-col gap-1.5 pl-1.5 sm:pl-2">
                  {slotItems.length > 0 ? (
                    slotItems.map((item) => {
                      const meta = getCatMeta(item.category, item.isTask, item.isFestival);
                      return (
                        <div
                          key={item.id}
                          onClick={() => onItemClick(item)}
                          className="group/item flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-3 py-2 rounded-xl border cursor-pointer transition-all hover:brightness-110 min-w-0 overflow-hidden"
                          style={{
                            background: meta.bg,
                            borderColor: meta.border,
                            borderLeft: `4px solid ${meta.color}`,
                            color: 'var(--text-primary)',
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="font-mono text-[10px] font-bold shrink-0" style={{ color: meta.color }}>
                              {item.time}
                            </span>
                            <span className="text-xs sm:text-sm font-bold truncate">{item.title}</span>
                            {item.reminder && <Bell size={11} className="shrink-0 opacity-75" style={{ color: meta.color }} />}
                          </div>

                          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => onQuickShare(e, item)}
                              className="opacity-100 md:opacity-0 md:group-hover/item:opacity-100 md:group-focus-within/item:opacity-100 touch-always-visible p-1 rounded-lg hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
                              aria-label="Share event"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Share2 size={12} />
                            </button>
                            {!item.isTask && !item.isFestival && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onItemClick(item);
                                  }}
                                  className="opacity-100 md:opacity-0 md:group-hover/item:opacity-100 md:group-focus-within/item:opacity-100 touch-always-visible p-1 rounded-lg hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
                                  aria-label="Edit event"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => onQuickDelete(e, item)}
                                  className="opacity-100 md:opacity-0 md:group-hover/item:opacity-100 md:group-focus-within/item:opacity-100 touch-always-visible p-1 rounded-lg hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                                  aria-label="Delete event"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSlotClick(hourSlot)}
                      className="opacity-70 md:opacity-0 md:group-hover:opacity-100 touch-always-visible hover:opacity-100 w-fit max-w-full flex items-center gap-1 text-[11px] font-semibold py-1 px-2.5 rounded-lg border transition-all cursor-pointer whitespace-nowrap"
                      style={{
                        color: 'var(--text-muted)',
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <Plus size={11} className="shrink-0" /> Add at {hourSlot}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      </div>
    </div>
  );
}

/* ── VIEW 2: Clean Agenda Stream ─────────────────────────── */
function AgendaView({ allItems, today, selectedIso, onItemClick, onQuickShare, onQuickDelete, onNewClick, isNotebook }) {
  const anchorIso = selectedIso || today;
  const anchorDate = new Date(anchorIso + 'T00:00:00');
  const nextDayIso = localISO(new Date(anchorDate.getTime() + 86400000));
  const weekLaterIso = localISO(new Date(anchorDate.getTime() + 7 * 86400000));
  const anchorLabel = anchorIso === today ? 'Today' : relativeDay(anchorIso);
  const nextLabel = anchorIso === today ? 'Tomorrow' : 'Next Day';

  const sections = [
    { id: 'selected', title: anchorLabel,       items: allItems.filter((i) => i.date === anchorIso), accent: '#818cf8' },
    { id: 'next',     title: nextLabel,         items: allItems.filter((i) => i.date === nextDayIso), accent: '#38bdf8' },
    { id: 'thisWeek', title: 'Later that week', items: allItems.filter((i) => i.date > nextDayIso && i.date <= weekLaterIso), accent: '#fbbf24' },
    { id: 'upcoming', title: 'Upcoming',        items: allItems.filter((i) => i.date > weekLaterIso), accent: 'var(--text-muted)' },
  ];

  const totalActive = sections.reduce((acc, s) => acc + s.items.length, 0);

  if (totalActive === 0) {
    return (
      <Card className={`p-8 text-center${isNotebook ? ' nb-ruled' : ''}`} hover={false}>
        <EmptyState
          icon={CalendarDays}
          title={anchorIso === today ? 'No upcoming events or deadlines' : `Nothing planned from ${anchorLabel}`}
          description="Your schedule is clear! Tap below to create an event."
          actionLabel="Add new event"
          onAction={() => onNewClick(anchorIso)}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {sections.map((sec) => {
        if (sec.items.length === 0) return null;
        return (
          <div key={sec.id} className="space-y-2.5">
            <div className="flex items-center justify-between pb-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: sec.accent }} />
                <h3 className="text-sm font-extrabold font-display" style={{ color: 'var(--text-primary)' }}>
                  {sec.title}
                </h3>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
                {sec.items.length}
              </span>
            </div>

            <div className="space-y-2 min-w-0">
              {sec.items.map((item) => {
                const meta = getCatMeta(item.category, item.isTask, item.isFestival);
                return (
                  <div
                    key={item.id}
                    onClick={() => onItemClick(item)}
                    className="group flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-2xl border cursor-pointer transition-all hover:brightness-110 glass-card min-w-0 overflow-hidden"
                    style={{
                      borderColor: 'var(--border-card)',
                      borderLeft: `4px solid ${meta.color}`,
                    }}
                  >
                    <div
                      className="flex flex-col items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl border shrink-0 text-center"
                      style={{ background: meta.bg, borderColor: meta.border, color: meta.color }}
                    >
                      <span className="text-[8px] font-bold uppercase leading-none">
                        {new Date(item.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short' })}
                      </span>
                      <span className="text-xs sm:text-sm font-black leading-tight">
                        {new Date(item.date + 'T00:00:00').getDate()}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <p className="text-xs sm:text-sm font-bold truncate min-w-0 flex-1" style={{ color: 'var(--text-primary)' }}>
                          {item.title}
                        </p>
                        <span
                          className="shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full whitespace-nowrap"
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] min-w-0" style={{ color: 'var(--text-muted)' }}>
                        <span className="font-mono shrink-0">{item.time || 'All Day'}</span>
                        {item.description && <span className="truncate">· {item.description}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => onQuickShare(e, item)}
                        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 touch-always-visible p-1.5 rounded-xl hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label="Share event"
                      >
                        <Share2 size={13} />
                      </button>
                      {!item.isTask && !item.isFestival && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onItemClick(item);
                            }}
                            className="opacity-100 md:opacity-0 md:group-hover:opacity-100 touch-always-visible p-1.5 rounded-xl hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
                            style={{ color: 'var(--text-muted)' }}
                            aria-label="Edit event"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => onQuickDelete(e, item)}
                            className="opacity-100 md:opacity-0 md:group-hover:opacity-100 touch-always-visible p-1.5 rounded-xl hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer shrink-0"
                            style={{ color: 'var(--text-muted)' }}
                            aria-label="Delete event"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── VIEW 3: 7-Day Week Horizon ──────────────────────────── */
function WeekView({ cursor, today, itemsOn, onDayClick, onItemClick, onQuickShare, onQuickDelete, isNotebook }) {
  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-2.5 min-w-0">
      {days.map((d) => {
        const iso = localISO(d);
        const dayItems = itemsOn(iso);
        const isToday = iso === today;

        return (
          <div
            key={iso}
            className={`rounded-2xl p-2.5 sm:p-3 min-h-[110px] lg:min-h-[260px] flex flex-col border glass-card transition-all min-w-0 overflow-hidden${isNotebook ? ' nb-dog-ear' : ''}`}
            style={{
              borderColor: isToday ? 'var(--accent-color)' : 'var(--border-card)',
              boxShadow: isToday ? '0 0 18px var(--accent-glow)' : 'none',
            }}
          >
            <div className="flex items-center justify-between gap-1.5 pb-2 mb-2 border-b min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2 lg:block min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider block truncate" style={{ color: isToday ? 'var(--accent-color)' : 'var(--text-muted)' }}>
                  {d.toLocaleDateString(undefined, { weekday: 'short' })}
                </span>
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-black lg:mt-0.5 shrink-0"
                  style={
                    isToday
                      ? { background: 'var(--accent-gradient)', color: '#ffffff' }
                      : { color: 'var(--text-primary)' }
                  }
                >
                  {d.getDate()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDayClick(iso)}
                className="h-6 w-6 flex items-center justify-center rounded-lg border cursor-pointer hover:brightness-125 shrink-0"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                aria-label="Add event"
              >
                <Plus size={12} />
              </button>
            </div>

            <div className="space-y-1.5 flex-1 min-w-0">
              {dayItems.length === 0 ? (
                <p className="text-[10px] text-center py-4 font-mono opacity-40" style={{ color: 'var(--text-muted)' }}>
                  Free
                </p>
              ) : (
                dayItems.map((item) => {
                  const meta = getCatMeta(item.category, item.isTask, item.isFestival);
                  return (
                    <div
                      key={item.id}
                      onClick={() => onItemClick(item)}
                      className="group/wk flex items-center justify-between gap-1.5 p-2 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:brightness-110 border min-w-0 overflow-hidden"
                      style={{
                        background: meta.bg,
                        borderColor: meta.border,
                        borderLeft: `3px solid ${meta.color}`,
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        {item.time && (
                          <span className="block text-[9px] font-mono leading-tight" style={{ color: meta.color }}>
                            {item.time}
                          </span>
                        )}
                        <span className="block truncate text-[11px]" style={{ color: 'var(--text-primary)' }}>
                          {item.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => onQuickShare(e, item)}
                          className="opacity-100 md:opacity-0 md:group-hover/wk:opacity-100 md:group-focus-within/wk:opacity-100 touch-always-visible p-1 rounded-lg hover:text-[var(--accent-color)] cursor-pointer shrink-0 inline-flex"
                          style={{ color: 'var(--text-muted)' }}
                          aria-label="Share event"
                        >
                          <Share2 size={11} />
                        </button>
                        {!item.isTask && !item.isFestival && (
                          <button
                            type="button"
                            onClick={(e) => onQuickDelete(e, item)}
                            className="opacity-100 md:opacity-0 md:group-hover/wk:opacity-100 md:group-focus-within/wk:opacity-100 touch-always-visible p-1 rounded-lg hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0 inline-flex"
                            style={{ color: 'var(--text-muted)' }}
                            aria-label="Delete event"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── VIEW 4: Panoramic Month Grid + Selected Day Strip ───── */
function MonthView({ cursor, today, selectedIso, itemsOn, onSelectDay, onDayDoubleOrAdd, onItemClick, onQuickShare, onQuickDelete, isNotebook }) {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const days = getMonthGridDays(year, month);

  const selectedDayItems = itemsOn(selectedIso);

  return (
    <div className="space-y-4">
      <Card className={`p-2.5 sm:p-4 md:p-5 overflow-hidden${isNotebook ? ' nb-brass-corner nb-ruled' : ''}`} hover={false}>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">
              <span className="hidden sm:inline">{d}</span>
              <span className="sm:hidden">{d[0]}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {days.map((d) => {
            const iso = localISO(d);
            const inMonth = d.getMonth() === month;
            const dayItems = itemsOn(iso);
            const isToday = iso === today;
            const isSelected = iso === selectedIso;

            return (
              <div
                key={iso}
                onClick={() => onSelectDay(new Date(d))}
                onDoubleClick={() => onDayDoubleOrAdd(iso)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDay(new Date(d));
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                className="min-h-[50px] sm:min-h-[96px] rounded-xl p-1 sm:p-2 text-left flex flex-col transition-all duration-150 relative group cursor-pointer active:scale-[0.98] min-w-0 overflow-hidden"
                style={{
                  background: isSelected
                    ? 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-surface))'
                    : isToday
                    ? 'color-mix(in srgb, var(--accent-color) 8%, transparent)'
                    : inMonth
                    ? 'var(--bg-surface)'
                    : 'transparent',
                  border: `1px solid ${
                    isSelected
                      ? 'var(--accent-color)'
                      : isToday
                      ? 'color-mix(in srgb, var(--accent-color) 45%, transparent)'
                      : inMonth
                      ? 'var(--border-subtle)'
                      : 'transparent'
                  }`,
                  opacity: inMonth ? 1 : 0.3,
                }}
              >
                <div className="flex items-center justify-center sm:justify-between w-full mb-1 min-w-0">
                  <span
                    className="text-[10px] sm:text-[11px] font-bold inline-flex h-5 w-5 items-center justify-center rounded-lg leading-none shrink-0"
                    style={
                      isToday
                        ? { background: 'var(--accent-gradient)', color: 'var(--accent-on-primary, #ffffff)' }
                        : { color: 'var(--text-primary)' }
                    }
                  >
                    {d.getDate()}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDayDoubleOrAdd(iso);
                    }}
                    className="hidden sm:flex opacity-70 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 touch-always-visible h-5 w-5 rounded-lg items-center justify-center text-[11px] font-bold hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="Add event"
                  >
                    +
                  </button>
                </div>

                {/* Mobile Dot Indicators */}
                <div className="flex sm:hidden items-center justify-center gap-0.5 mt-auto flex-wrap">
                  {dayItems.slice(0, 3).map((item, idx) => {
                    const meta = getCatMeta(item.category, item.isTask, item.isFestival);
                    return (
                      <span
                        key={idx}
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ background: meta.color }}
                      />
                    );
                  })}
                  {dayItems.length > 3 && (
                    <span className="text-[8px] font-mono leading-none" style={{ color: 'var(--text-muted)' }}>
                      +{dayItems.length - 3}
                    </span>
                  )}
                </div>

                {/* Desktop Detailed Pills */}
                <div className="hidden sm:block space-y-1 w-full flex-1 overflow-hidden">
                  {dayItems.slice(0, 2).map((item) => {
                    const meta = getCatMeta(item.category, item.isTask, item.isFestival);
                    return (
                      <div
                        key={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onItemClick(item);
                        }}
                        className="truncate rounded-lg px-1.5 py-0.5 text-[10px] font-semibold transition-all hover:brightness-125 border"
                        style={{
                          background: meta.bg,
                          borderColor: meta.border,
                          color: meta.color,
                        }}
                      >
                        {item.time ? `${item.time} ` : ''}
                        {item.title}
                      </div>
                    );
                  })}
                  {dayItems.length > 2 && (
                    <p className="text-[9px] font-mono px-1" style={{ color: 'var(--text-muted)' }}>
                      +{dayItems.length - 2} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Selected Day Drawer Strip — Handy on mobile & desktop when clicking any date */}
      <Card className="p-3.5 sm:p-4 overflow-hidden" hover={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold font-display truncate" style={{ color: 'var(--text-primary)' }}>
              {relativeDay(selectedIso)} · {new Date(selectedIso + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {selectedDayItems.length === 0 ? 'Nothing scheduled yet' : `${selectedDayItems.length} item(s) planned`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDayDoubleOrAdd(selectedIso)}
            className="btn-glass-primary px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
          >
            <Plus size={12} className="shrink-0" /> Add Event
          </button>
        </div>

        {selectedDayItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
            {selectedDayItems.map((item) => {
              const meta = getCatMeta(item.category, item.isTask, item.isFestival);
              return (
                <div
                  key={item.id}
                  onClick={() => onItemClick(item)}
                  className="group flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-pointer transition-all hover:brightness-110 min-w-0 overflow-hidden"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderLeft: `3px solid ${meta.color}`,
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                      {item.title}
                    </p>
                    <p className="text-[10px] font-mono leading-snug break-words" style={{ color: meta.color }}>
                      {item.time || (item.isTask ? 'Task Deadline' : 'All Day')}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => onQuickShare(e, item)}
                      className="opacity-100 md:opacity-0 md:group-hover:opacity-100 touch-always-visible p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                      aria-label="Share event"
                    >
                      <Share2 size={12} />
                    </button>
                    {!item.isTask && !item.isFestival && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onItemClick(item);
                          }}
                          className="opacity-100 md:opacity-0 md:group-hover:opacity-100 touch-always-visible p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                          aria-label="Edit event"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => onQuickDelete(e, item)}
                          className="opacity-100 md:opacity-0 md:group-hover:opacity-100 touch-always-visible p-1 rounded-lg hover:text-rose-400 cursor-pointer shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                          aria-label="Delete event"
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function NavBtn({ children, onClick, ariaLabel = 'Navigate' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-xl border cursor-pointer transition-all active:scale-90 hover:brightness-125 shrink-0"
      style={{
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-primary)',
      }}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

/* ── Shared Eye-Catchy Top / Rail Calendar Jump Widget ────── */
function DateJumpCard({
  cursor,
  selectedIso,
  today,
  filteredItems,
  compact = false,
  showCompactToggle = false,
  onToggleCompact,
  onSelectDate,
  onToday,
  onQuickSchedule,
  selectedDayCount = 0,
  isNotebook,
}) {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const days = compact
    ? Array.from({ length: 7 }, (_, i) => {
        const d = new Date(startOfWeek(cursor));
        d.setDate(d.getDate() + i);
        return d;
      })
    : getMonthGridDays(year, month);

  function stepCalendar(dir) {
    const next = new Date(cursor);
    if (compact) next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    onSelectDate(next);
  }

  return (
    <Card className={`p-3.5 sm:p-4 overflow-hidden${isNotebook ? ' nb-brass-corner' : ''}`} hover={false}>
      {/* Calendar Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-3 pb-2 border-b min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-1.5 min-w-0">
          <CalendarDays size={14} className="shrink-0" style={{ color: 'var(--accent-color)' }} />
          <span className="text-xs sm:text-sm font-extrabold font-display min-w-0 leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
            {MONTHS[month]} {year}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {showCompactToggle && (
            <button
              type="button"
              onClick={onToggleCompact}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-all hover:brightness-125 whitespace-nowrap shrink-0"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label={compact ? 'Expand calendar' : 'Collapse to week strip'}
            >
              {compact ? <ChevronDown size={11} /> : <ChevronUp size={11} />}
              <span>{compact ? 'Month' : 'Strip'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToday}
            className="px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-all hover:brightness-125 whitespace-nowrap shrink-0"
            style={{
              background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))',
              borderColor: 'color-mix(in srgb, var(--accent-color) 32%, transparent)',
              color: 'var(--accent-color)',
            }}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => stepCalendar(-1)}
            className="h-6 w-6 flex items-center justify-center rounded-lg border cursor-pointer hover:brightness-125 shrink-0"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            aria-label="Previous"
          >
            <ChevronLeft size={12} />
          </button>
          <button
            type="button"
            onClick={() => stepCalendar(1)}
            className="h-6 w-6 flex items-center justify-center rounded-lg border cursor-pointer hover:brightness-125 shrink-0"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            aria-label="Next"
          >
            <ChevronRight size={12} />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="py-0.5">{d}</div>
        ))}
      </div>

      {/* Date Matrix */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const iso = localISO(d);
          const inCurrentMonth = d.getMonth() === month;
          const isSelected = iso === selectedIso;
          const isToday = iso === today;
          const dayItems = filteredItems.filter((item) => item.date === iso);

          return (
            <button
              key={iso}
              type="button"
              aria-label={d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
              onClick={() => onSelectDate(new Date(d))}
              className={`relative ${compact ? 'h-10' : 'h-8 sm:h-8'} w-full flex flex-col items-center justify-center rounded-xl text-[11px] font-bold transition-all active:scale-95 cursor-pointer`}
              style={{
                background: isSelected
                  ? 'var(--accent-gradient)'
                  : isToday
                  ? 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))'
                  : 'transparent',
                color: isSelected
                  ? 'var(--accent-on-primary, #ffffff)'
                  : isToday
                  ? 'var(--accent-color)'
                  : inCurrentMonth || compact
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
                opacity: inCurrentMonth || compact ? 1 : 0.3,
                border: isToday && !isSelected ? '1px solid var(--accent-color)' : '1px solid transparent',
                boxShadow: isSelected ? '0 4px 12px var(--accent-glow)' : undefined,
              }}
            >
              <span className="leading-none">{d.getDate()}</span>
              {dayItems.length > 0 && (
                <span className="flex items-center justify-center gap-0.5 mt-1">
                  {dayItems.slice(0, 3).map((item, idx) => {
                    const meta = getCatMeta(item.category, item.isTask, item.isFestival);
                    return (
                      <span
                        key={idx}
                        className="h-1 w-1 rounded-full"
                        style={{ background: isSelected ? 'var(--accent-on-primary, #ffffff)' : meta.color }}
                      />
                    );
                  })}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Handy Selected-Day Action Bar */}
      <div
        className="mt-3 p-2 rounded-2xl border flex items-center justify-between gap-2 min-w-0"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="min-w-0 pl-1">
          <p className="text-xs font-extrabold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
            {relativeDay(selectedIso)}
          </p>
          <p className="text-[10px] font-mono leading-snug break-words" style={{ color: 'var(--text-muted)' }}>
            {selectedDayCount === 0 ? 'Nothing planned' : `${selectedDayCount} item${selectedDayCount === 1 ? '' : 's'} planned`}
          </p>
        </div>
        <button
          type="button"
          onClick={onQuickSchedule}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer active:scale-95 transition-all hover:brightness-110 shrink-0 whitespace-nowrap"
          style={{
            background: 'var(--accent-gradient)',
            color: 'var(--accent-on-primary, #ffffff)',
            boxShadow: '0 2px 10px var(--accent-glow)',
          }}
        >
          <Plus size={12} className="shrink-0" />
          <span>Schedule</span>
        </button>
      </div>
    </Card>
  );
}

/* ── Priority Spotlight Card ────────────────────────────── */
function PrioritySpotlightCard({ spotlightItems, onItemClick, isNotebook }) {
  return (
    <Card className={`p-3.5 sm:p-4 overflow-hidden${isNotebook ? ' nb-brass-corner' : ''}`} hover={false}>
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b min-w-0" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2 min-w-0">
          <AlertCircle size={14} className="text-rose-600 dark:text-rose-400 shrink-0" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
            Priority Spotlight
          </h3>
        </div>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
          {spotlightItems.length}
        </span>
      </div>

      {spotlightItems.length === 0 ? (
        <div className="py-4 text-center">
          <CheckCircle2 size={22} className="mx-auto text-emerald-600 dark:text-emerald-400 mb-1.5 opacity-80" />
          <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>All clear ahead</p>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>No urgent events or deadlines.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {spotlightItems.map((item) => {
            const meta = getCatMeta(item.category, item.isTask, item.isFestival);
            return (
              <div
                key={item.id}
                onClick={() => onItemClick(item)}
                className="group flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all hover:brightness-110 min-w-0 overflow-hidden"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  borderLeft: `3px solid ${meta.color}`,
                }}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                    {item.title}
                  </p>
                  <p className="text-[10px] font-mono mt-0.5 leading-snug break-words" style={{ color: 'var(--text-muted)' }}>
                    {relativeDay(item.date)}{item.time ? ` · ${item.time}` : ''}
                  </p>
                </div>
                <span
                  className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-lg shrink-0 whitespace-nowrap"
                  style={{ background: meta.bg, color: meta.color }}
                >
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
