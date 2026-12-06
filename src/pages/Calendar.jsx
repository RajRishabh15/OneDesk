import { useMemo, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  Trash2,
  CheckCircle2,
  CalendarDays,
  Sparkles,
  Layers,
  ListTodo,
  Tag,
  AlertCircle
} from 'lucide-react';
import Card from '../components/Card';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import Toggle from '../components/Toggle';
import CustomDatePicker from '../components/CustomDatePicker';
import CustomTimePicker from '../components/CustomTimePicker';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const CATEGORIES = [
  { id: 'work', label: 'Work', color: '#818cf8', bg: 'rgba(99,102,241,0.12)' },
  { id: 'personal', label: 'Personal', color: '#34d399', bg: 'rgba(52,211,153,0.12)' },
  { id: 'meeting', label: 'Meeting', color: '#38bdf8', bg: 'rgba(56,189,248,0.12)' },
  { id: 'urgent', label: 'Urgent', color: '#fb7185', bg: 'rgba(251,113,133,0.12)' },
];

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

function relativeDay(iso) {
  const today = localISO(new Date());
  const tomorrow = localISO(new Date(Date.now() + 86400000));
  if (iso === today) return 'Today';
  if (iso === tomorrow) return 'Tomorrow';
  return new Date(iso + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/* ── Themed form field ──────────────────────────────────── */
function Field({ label, children }) {
  return (
    <div>
      <label
        className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1.5"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const inputCls = 'w-full rounded-2xl px-4 py-2.5 text-sm outline-none border transition-all';
const inputStyle = {
  background: 'var(--bg-surface)',
  borderColor: 'var(--border-card)',
  color: 'var(--text-primary)',
};

/* ── Main Schedule Page ─────────────────────────────────── */
export default function CalendarPage() {
  const { events, tasks, addEvent, updateEvent, deleteEvent } = useData();
  const { theme } = useTheme();
  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';
  const [view, setView] = useState('planner'); // 'planner' | 'agenda' | 'week' | 'month'
  const [cursor, setCursor] = useState(new Date());
  const [filterType, setFilterType] = useState('all'); // 'all' | 'events' | 'tasks'
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const location = useLocation();

  useEffect(() => {
    if (location.state?.createEvent) {
      const prefill = location.state?.prefillTitle || '';
      window.history.replaceState({}, '');
      setEditing(null);
      setForm({ ...emptyForm, title: prefill });
      setTimeout(() => setModalOpen(true), 60);
    } else if (location.state?.openEventId) {
      const target = events.find((ev) => ev.id === location.state.openEventId);
      window.history.replaceState({}, '');
      if (target) {
        setTimeout(() => openEdit(target), 60);
      }
    }
  }, [location.state]);

  const today = localISO(new Date());
  const tomorrow = localISO(new Date(Date.now() + 86400000));

  // Task deadlined items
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

  const allItems = useMemo(() => {
    return [
      ...events.map((e) => ({ ...e, isTask: false })),
      ...taskEvents,
    ];
  }, [events, taskEvents]);

  // Filtered items based on filterType
  const filteredItems = useMemo(() => {
    if (filterType === 'events') return allItems.filter((i) => !i.isTask);
    if (filterType === 'tasks') return allItems.filter((i) => i.isTask);
    return allItems;
  }, [allItems, filterType]);

  function itemsOn(dateStr) {
    return filteredItems
      .filter((e) => e.date === dateStr)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }

  const upcomingDeadlines = useMemo(() => {
    return [...allItems]
      .filter((i) => i.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''))
      .slice(0, 6);
  }, [allItems, today]);

  const displayImportantItems = useMemo(() => {
    const urgentOrNear = allItems.filter((i) => {
      const isUrgent = i.category === 'urgent' || i.priority === 'High' || i.priority === 'Urgent';
      const isDueSoon = i.date === today || i.date === tomorrow;
      return isUrgent || isDueSoon;
    });

    const sorted = [...urgentOrNear].sort((a, b) => {
      if (a.date <= today && b.date > today) return -1;
      if (b.date <= today && a.date > today) return 1;
      return a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '');
    });

    const combined = [...sorted];
    for (const item of upcomingDeadlines) {
      if (!combined.some((c) => c.id === item.id)) {
        combined.push(item);
      }
      if (combined.length >= 5) break;
    }
    return combined.slice(0, 5);
  }, [allItems, today, tomorrow, upcomingDeadlines]);

  function openNew(dateStr, timeStr = '09:00') {
    setEditing(null);
    setForm({
      ...emptyForm,
      date: dateStr || localISO(cursor),
      time: timeStr,
    });
    setModalOpen(true);
  }

  function openEdit(event) {
    setEditing(event);
    setForm({
      title: event.title || '',
      date: event.date || localISO(cursor),
      time: event.time || '09:00',
      category: event.category || 'work',
      description: event.description || '',
      reminder: !!event.reminder,
    });
    setModalOpen(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (editing) updateEvent(editing.id, form);
    else addEvent(form);
    setModalOpen(false);
  }

  function handleDelete() {
    if (editing && !editing.isTask) {
      deleteEvent(editing.id);
    }
    setModalOpen(false);
  }

  function shift(amount) {
    const next = new Date(cursor);
    if (view === 'month') next.setMonth(next.getMonth() + amount);
    else if (view === 'week') next.setDate(next.getDate() + amount * 7);
    else next.setDate(next.getDate() + amount);
    setCursor(next);
  }

  const title =
    view === 'month'
      ? `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`
      : view === 'week'
      ? `Week of ${startOfWeek(cursor).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
      : cursor.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <div className="space-y-6 animate-fade-up max-w-7xl mx-auto pb-32 sm:pb-12">
      {/* ── Page Header ────────────────────────────────────────── */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 pb-4"
        style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}
      >
        <div>
          {isNotebook && (
            <div className="text-xs font-semibold mb-1 tracking-wider uppercase nb-hand text-[var(--accent-color)]">
              ✎ Daily Agenda &amp; Planner · {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </div>
          )}
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Schedule &amp; Planner
            </h1>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border${isNotebook ? ' nb-stamp nb-stamp-memo' : ''}`}
              style={isNotebook ? {} : {
                color: 'var(--accent-color)',
                borderColor: 'var(--border-card)',
                background: 'var(--bg-surface)',
              }}
            >
              <Sparkles size={11} /> Unified View
            </span>
          </div>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Seamlessly plan events, manage time blocks, and monitor task deadlines.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => openNew()}
            className="btn-glass-primary rounded-full px-5 py-2.5 text-xs font-bold text-white transition-all shadow-lg active:scale-95"
            style={{
              boxShadow: '0 4px 18px var(--accent-glow)',
            }}
          >
            <Plus size={15} /> New event
          </button>
        </div>
      </div>

      {/* ── TOP HERO ROW: Interactive Calendar Matrix & Important Items ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* TOP LEFT (5 cols): Interactive Calendar & Date Navigator */}
        <div className="lg:col-span-5 flex flex-col">
          <Card className={`p-4 sm:p-5 flex-1 flex flex-col justify-between${isNotebook ? ' nb-brass-corner' : ''}`} hover={false}>
            {isNotebook && (
              <div className="nb-wire-binder -mt-2 -mx-2 mb-3">
                <div className="nb-wire-ring" />
                <div className="nb-wire-ring" />
                <div className="nb-wire-ring" />
                <div className="nb-wire-ring" />
                <div className="nb-wire-ring" />
                <div className="nb-wire-ring" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-2.5" style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)' }}
                  >
                    <CalendarIcon size={15} style={{ color: 'var(--accent-color, #818cf8)' }} />
                  </div>
                  <div>
                    <span className="text-sm font-bold font-display" style={{ color: 'var(--text-primary)' }}>
                      {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
                    </span>
                    <span className="text-[10px] font-mono block opacity-70" style={{ color: 'var(--text-muted)' }}>
                      {cursor.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCursor(new Date())}
                    className="btn-glass rounded-full px-2.5 py-1 text-[11px] font-bold"
                    style={{ color: 'var(--accent-color, #818cf8)' }}
                  >
                    Today
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        const prev = new Date(cursor);
                        prev.setMonth(prev.getMonth() - 1);
                        setCursor(prev);
                      }}
                      className="h-7 w-7 flex items-center justify-center rounded-full btn-glass text-xs"
                      aria-label="Previous month"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <button
                      onClick={() => {
                        const next = new Date(cursor);
                        next.setMonth(next.getMonth() + 1);
                        setCursor(next);
                      }}
                      className="h-7 w-7 flex items-center justify-center rounded-full btn-glass text-xs"
                      aria-label="Next month"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Mini Weekday Row */}
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <div key={i} className="py-0.5">{d}</div>
                ))}
              </div>

              {/* Mini Days Matrix */}
              <div className="grid grid-cols-7 gap-1">
                {(() => {
                  const year = cursor.getFullYear();
                  const month = cursor.getMonth();
                  const firstDay = new Date(year, month, 1);
                  const startDay = startOfWeek(firstDay);
                  const days = Array.from({ length: 35 }, (_, i) => {
                    const d = new Date(startDay);
                    d.setDate(d.getDate() + i);
                    return d;
                  });

                  return days.map((d) => {
                    const iso = localISO(d);
                    const inCurrentMonth = d.getMonth() === month;
                    const isSelected = iso === localISO(cursor);
                    const isToday = iso === today;
                    const dayHasItems = filteredItems.some((item) => item.date === iso);

                    return (
                      <button
                        key={iso}
                        onClick={() => setCursor(new Date(d))}
                        className="relative h-8 w-full flex flex-col items-center justify-center rounded-xl text-[11px] font-semibold transition-all active:scale-95"
                        style={{
                          background: isSelected
                            ? 'var(--accent-gradient)'
                            : isToday
                            ? 'var(--bg-surface)'
                            : 'transparent',
                          color: isSelected
                            ? '#ffffff'
                            : isToday
                            ? 'var(--accent-color)'
                            : inCurrentMonth
                            ? 'var(--text-primary)'
                            : 'var(--text-muted)',
                          opacity: inCurrentMonth ? 1 : 0.35,
                          border: isToday && !isSelected ? '1px solid var(--border-card)' : '1px solid transparent',
                                                  }}
                      >
                        <span>{d.getDate()}</span>
                        {dayHasItems && (
                          <span
                            className="absolute bottom-1 h-1 w-1 rounded-full"
                            style={{
                              background: isSelected ? '#ffffff' : 'var(--accent-color)',
                            }}
                          />
                        )}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Bottom info */}
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--border-subtle)] text-[11px]">
              <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {filteredItems.filter((i) => i.date === localISO(cursor)).length} items on {relativeDay(localISO(cursor))}
              </span>
              <button
                onClick={() => openNew(localISO(cursor))}
                className="text-[11px] font-bold flex items-center gap-1 hover:underline"
                style={{ color: 'var(--accent-color)' }}
              >
                <Plus size={12} /> Schedule event
              </button>
            </div>
          </Card>
        </div>

        {/* TOP RIGHT (7 cols): Important Items & Deadlines */}
        <div className="lg:col-span-7 flex flex-col">
          <Card className={`p-4 sm:p-5 flex-1 flex flex-col justify-between relative overflow-hidden${isNotebook ? ' nb-brass-corner' : ''}`} hover={false}>
            {isNotebook && <div className="nb-ribbon-bookmark" />}
            {isNotebook && <div className="nb-paperclip" />}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-2.5" style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ background: 'rgba(251,113,133,0.12)', border: '1px solid rgba(251,113,133,0.25)' }}
                  >
                    <AlertCircle size={15} style={{ color: '#fb7185' }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      Important Items &amp; Deadlines
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        {displayImportantItems.length}
                      </span>
                    </h3>
                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      High-priority tasks, urgent milestones &amp; nearest deadlines
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => openNew()}
                  className="btn-glass rounded-full px-3 py-1.5 text-xs font-bold flex items-center gap-1"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {displayImportantItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CheckCircle2 size={30} className="text-emerald-400 mb-2 opacity-80" />
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    All clear! No urgent items or near deadlines.
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Your schedule is completely up-to-date.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {displayImportantItems.map((item) => {
                    const isToday = item.date === today;
                    const isTmrw = item.date === tomorrow;
                    const accentColor = isToday ? '#fb7185' : isTmrw ? '#fbbf24' : 'var(--text-muted)';
                    const bgColor = isToday
                      ? 'rgba(251,113,133,0.08)'
                      : isTmrw
                      ? 'rgba(251,191,36,0.08)'
                      : 'var(--bg-surface)';
                    const borderColor = isToday
                      ? 'rgba(251,113,133,0.25)'
                      : isTmrw
                      ? 'rgba(251,191,36,0.25)'
                      : 'var(--border-subtle)';

                    return (
                      <button
                        key={item.id}
                        onClick={() => openEdit(item)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all hover:scale-[1.01] hover:brightness-110"
                        style={{ background: bgColor, borderColor }}
                      >
                        {/* Date badge */}
                        <div
                          className="shrink-0 flex flex-col items-center justify-center w-10 h-10 rounded-xl border text-center"
                          style={{ background: bgColor, borderColor, color: accentColor }}
                        >
                          <span className="text-[8px] font-bold uppercase leading-none">
                            {new Date(item.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short' })}
                          </span>
                          <span className="text-sm font-black leading-tight">
                            {new Date(item.date + 'T00:00:00').getDate()}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                            {item.isTask ? '☑ ' : '📅 '}
                            {item.title}
                          </p>
                          <p className="text-[10px] font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {relativeDay(item.date)}
                            {item.time ? ` · ${item.time}` : ''}
                            {item.priority ? ` · ${item.priority} priority` : ''}
                          </p>
                        </div>

                        <span
                          className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                          style={{ color: accentColor, borderColor, background: bgColor }}
                        >
                          {isToday ? 'Today' : isTmrw ? 'Tmrw' : relativeDay(item.date)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--border-subtle)] text-[11px]">
              <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                {allItems.length} total calendar &amp; task items tracked
              </span>
              <button
                onClick={() => setFilterType('all')}
                className="text-[11px] font-bold hover:underline"
                style={{ color: 'var(--accent-color)' }}
              >
                View full schedule ↓
              </button>
            </div>
          </Card>
        </div>

      </div>

      {/* ── Controls Bar: Schedule Navigation, Filter Views & Segmented View Switcher ── */}
      <div
        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 sm:p-3.5 rounded-[26px] border glass-card"
        style={{ borderColor: 'var(--border-card)' }}
      >
        {/* Prev / Title / Next */}
        <div className="flex items-center justify-between sm:justify-start gap-2">
          <NavBtn onClick={() => shift(-1)}>
            <ChevronLeft size={15} />
          </NavBtn>
          <div className="px-2 text-center flex-1 sm:flex-initial min-w-0 sm:min-w-[200px]">
            <p className="text-sm sm:text-base font-bold font-display truncate" style={{ color: 'var(--text-primary)' }}>
              {title}
            </p>
            {localISO(cursor) === today && (
              <span className="inline-block text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                ● Today
              </span>
            )}
          </div>
          <NavBtn onClick={() => shift(1)}>
            <ChevronRight size={15} />
          </NavBtn>
          <button
            onClick={() => setCursor(new Date())}
            className="btn-glass rounded-full px-2.5 sm:px-3 py-1 text-[11px] font-bold shrink-0"
            style={{
              color: 'var(--accent-color, #818cf8)',
            }}
          >
            Today
          </button>
        </div>

        {/* Filter Chips & View Switcher */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-2">
          {/* Filter Chips: All, Events, Tasks */}
          <div
            className="flex items-center gap-1 p-1 rounded-full border shrink-0"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            {[
              { id: 'all', label: 'All', count: allItems.length },
              { id: 'events', label: 'Events', count: events.length },
              { id: 'tasks', label: 'Tasks', count: taskEvents.length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id)}
                className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  filterType === tab.id
                    ? 'btn-glass-primary shadow-sm text-white'
                    : 'text-[var(--text-muted)] hover:text-white'
                }`}
              >
                {tab.label} <span className="text-[10px] opacity-70 font-mono">({tab.count})</span>
              </button>
            ))}
          </div>

          {/* Segmented View Switcher */}
          <div
            className="flex rounded-full p-1 gap-1 shrink-0"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-card)' }}
          >
            {[
              { id: 'planner', label: 'Planner', icon: Clock },
              { id: 'agenda', label: 'Agenda', icon: ListTodo },
              { id: 'week', label: 'Week', icon: Layers },
              { id: 'month', label: 'Month', icon: CalendarDays },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = view === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => setView(mode.id)}
                  className="flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-all"
                  style={
                    active
                      ? {
                          background: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                          border: '1px solid var(--border-card)',
                        }
                      : { color: 'var(--text-muted)' }
                  }
                  title={mode.label}
                >
                  <Icon size={13} />
                  <span className="hidden sm:inline">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Active View Rendering (Full-width 12 cols!) ── */}
      <div className="space-y-4">
        {view === 'planner' && (
          <PlannerView
            cursor={cursor}
            today={today}
            itemsOn={itemsOn}
            onSlotClick={(time) => openNew(localISO(cursor), time)}
            onItemClick={openEdit}
            isNotebook={isNotebook}
          />
        )}

        {view === 'agenda' && (
          <AgendaView
            allItems={filteredItems}
            today={today}
            onItemClick={openEdit}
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
            isNotebook={isNotebook}
          />
        )}

        {view === 'month' && (
          <MonthView
            cursor={cursor}
            today={today}
            itemsOn={itemsOn}
            onDayClick={(iso) => openNew(iso)}
            onItemClick={openEdit}
            isNotebook={isNotebook}
          />
        )}
      </div>

      {/* ── Event Modal (Single Unified Non-Scrollable Box) ────────────────────────────────────────── */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? (editing.isTask ? 'View task deadline' : 'Edit event') : 'New event'}
      >
        <form onSubmit={handleSubmit} className="space-y-2.5">
          {/* Title */}
          <Field label="Title">
            <input
              required
              value={form.title}
              disabled={editing?.isTask}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Team Standup, Product Launch…"
              className="w-full rounded-2xl px-3.5 py-2 text-xs sm:text-sm outline-none border transition-all"
              style={inputStyle}
            />
          </Field>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Date">
              <CustomDatePicker
                required
                disabled={editing?.isTask}
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                placeholder="Select date"
              />
            </Field>
            <Field label="Time">
              <CustomTimePicker
                disabled={editing?.isTask}
                value={form.time}
                onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                placeholder="Select time"
                align="right"
              />
            </Field>
          </div>

          {/* Category / Tag Accent */}
          {!editing?.isTask && (
            <div>
              <label
                className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Category
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, category: cat.id }))}
                    className="flex items-center justify-center gap-1 rounded-xl py-1.5 px-1.5 text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer truncate"
                    style={{
                      background: form.category === cat.id ? cat.bg : 'var(--bg-surface)',
                      borderColor: form.category === cat.id ? cat.color : 'var(--border-subtle)',
                      color: form.category === cat.id ? cat.color : 'var(--text-muted)',
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ background: cat.color }}
                    />
                    <span className="truncate">{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <Field label="Agenda / Notes">
            <textarea
              value={form.description}
              disabled={editing?.isTask}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              placeholder="Add details, Zoom link, or location…"
              className="w-full rounded-2xl px-3.5 py-2 text-xs outline-none border transition-all resize-none leading-relaxed"
              style={inputStyle}
            />
          </Field>

          {/* Reminder Toggle */}
          {!editing?.isTask && (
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

          {/* Modal Actions */}
          <div
            className="flex items-center justify-between pt-2"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            {editing && !editing.isTask ? (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all hover:brightness-125 cursor-pointer"
                style={{
                  background: 'rgba(251,113,133,0.1)',
                  border: '1px solid rgba(251,113,133,0.3)',
                  color: '#fb7185',
                }}
              >
                <Trash2 size={13} /> Delete
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-glass rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              {!editing?.isTask && (
                <button
                  type="submit"
                  className="btn-glass-primary rounded-full px-5 py-1.5 text-xs font-bold text-white shadow-md active:scale-95 cursor-pointer"
                >
                  {editing ? 'Save changes' : 'Add event'}
                </button>
              )}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ── VIEW 1: Hourly Planner / Timeline View ──────────────── */
function PlannerView({ cursor, today, itemsOn, onSlotClick, onItemClick, isNotebook }) {
  const iso = localISO(cursor);
  const dayItems = itemsOn(iso);
  const isToday = iso === today;

  // Split into timed vs all-day/tasks
  const timedItems = dayItems.filter((i) => i.time);
  const allDayItems = dayItems.filter((i) => !i.time);

  // 16 hours from 07:00 to 22:00
  const hours = Array.from({ length: 16 }, (_, i) => i + 7);

  // Live indicator for current hour/minute
  const [currentMinutePercent, setCurrentMinutePercent] = useState(null);

  useEffect(() => {
    if (!isToday) {
      setCurrentMinutePercent(null);
      return;
    }
    function updateTime() {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      if (h >= 7 && h <= 22) {
        const totalMinutes = (h - 7) * 60 + m;
        const totalDayMinutes = 16 * 60;
        setCurrentMinutePercent((totalMinutes / totalDayMinutes) * 100);
      } else {
        setCurrentMinutePercent(null);
      }
    }
    updateTime();
    const timer = setInterval(updateTime, 60000);
    return () => clearInterval(timer);
  }, [isToday]);

  return (
    <div className="space-y-4">
      {/* Notebook Diary Header Bar */}
      {isNotebook && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl border text-xs"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--nb-rule-color)',
            boxShadow: 'var(--nb-shadow)',
          }}
        >
          <span className="nb-hand text-base font-bold text-[var(--accent-color)]">
            ✎ Daily Diary &amp; Schedule · {new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </span>
          <div className="flex items-center gap-3 text-[11px] font-mono opacity-80">
            <span>Weather: ☀️ ⛅ 🌧️ ❄️</span>
            <span>·</span>
            <span>Mood: ⚡ ☕ 🎯 📖</span>
          </div>
        </div>
      )}

      {/* Top Banner for All-day / Unscheduled items */}
      {allDayItems.length > 0 && (
        <Card className={`p-3.5${isNotebook ? ' nb-ruled nb-dog-ear' : ''}`} hover={false}>
          <div className="flex items-center gap-2 mb-2">
            <Tag size={12} style={{ color: '#818cf8' }} />
            <span className={`text-[11px] font-bold uppercase tracking-wider${isNotebook ? ' nb-stamp nb-stamp-memo' : ''}`} style={isNotebook ? {} : { color: 'var(--text-muted)' }}>
              All-Day &amp; Due Deadlines ({allDayItems.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {allDayItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onItemClick(item)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-all hover:brightness-125${isNotebook ? ' nb-dog-ear' : ''}`}
                style={{
                  background: item.isTask ? 'rgba(251,191,36,0.12)' : 'rgba(99,102,241,0.12)',
                  borderColor: item.isTask ? 'rgba(251,191,36,0.3)' : 'rgba(99,102,241,0.3)',
                  color: item.isTask ? '#fbbf24' : '#818cf8',
                }}
              >
                <span>{item.isTask ? '☑' : '📅'}</span>
                <span className="font-semibold">{item.title}</span>
                {item.priority && (
                  <span className={`text-[9px] uppercase px-1.5 py-0.2 rounded-full border opacity-80${isNotebook ? ' nb-stamp' : ''}`}>
                    {item.priority}
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Hourly Timeline Grid */}
      <Card className={`p-4 sm:p-5 relative overflow-hidden${isNotebook ? ' nb-ruled nb-margin nb-brass-corner' : ''}`} hover={false}>
        {isNotebook && (
          <div className="nb-wire-binder -mt-2 -mx-2 mb-3">
            <div className="nb-wire-ring" />
            <div className="nb-wire-ring" />
            <div className="nb-wire-ring" />
            <div className="nb-wire-ring" />
            <div className="nb-wire-ring" />
            <div className="nb-wire-ring" />
            <div className="nb-wire-ring" />
            <div className="nb-wire-ring" />
          </div>
        )}

        {/* Current Time Bar Indicator */}
        {currentMinutePercent !== null && (
          <div
            className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
            style={{
              top: `${50 + (currentMinutePercent / 100) * 880}px`,
            }}
          >
            <div className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_10px_#f43f5e] -ml-1 animate-pulse" />
            <div className="h-[2px] w-full bg-rose-500/80 shadow-[0_0_8px_#f43f5e]" />
            <span className="bg-rose-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-l shadow mr-2">
              NOW
            </span>
          </div>
        )}

        <div className="space-y-0 divide-y divide-[var(--border-subtle)]">
          {hours.map((hour) => {
            const timePrefix = String(hour).padStart(2, '0');
            const hourSlot = `${timePrefix}:00`;
            const slotItems = timedItems.filter((i) => i.time && i.time.startsWith(timePrefix));

            return (
              <div
                key={hour}
                className="group relative flex min-h-[58px] py-1.5 transition-colors hover:bg-[var(--bg-surface)]"
              >
                {/* Time label */}
                <div className="w-14 sm:w-16 shrink-0 pt-0.5 text-right pr-3 sm:pr-4">
                  <span className={`font-mono text-xs font-bold${isNotebook ? ' nb-hand text-sm' : ''}`} style={{ color: 'var(--text-muted)' }}>
                    {hourSlot}
                  </span>
                </div>

                {/* Event track */}
                <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2 pl-2">
                  {slotItems.length > 0 ? (
                    slotItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => onItemClick(item)}
                        className={`group/item flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all hover:scale-[1.01] hover:brightness-110 shadow-sm${isNotebook ? ' nb-dog-ear' : ''}`}
                        style={{
                          background: item.isTask ? 'rgba(251,191,36,0.12)' : 'rgba(99,102,241,0.14)',
                          borderColor: item.isTask ? 'rgba(251,191,36,0.3)' : 'rgba(99,102,241,0.3)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md font-bold${isNotebook ? ' nb-stamp' : ''}`}
                            style={isNotebook ? {} : {
                              background: item.isTask ? 'rgba(251,191,36,0.2)' : 'rgba(99,102,241,0.2)',
                              color: item.isTask ? '#fbbf24' : '#818cf8',
                            }}
                          >
                            {item.time}
                          </span>
                          <span className={`truncate${isNotebook ? ' nb-hand text-sm font-bold' : ''}`}>{item.title}</span>
                        </div>
                        {item.description && (
                          <span className="hidden md:inline text-[11px] truncate max-w-[200px]" style={{ color: 'var(--text-muted)' }}>
                            · {item.description}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSlotClick(hourSlot)}
                      className="opacity-75 md:opacity-0 md:group-hover:opacity-100 touch-always-visible hover:opacity-100 flex items-center gap-1 text-[11px] font-semibold py-1 px-2.5 rounded-lg border transition-all hover:border-indigo-400"
                      style={{
                        color: 'var(--text-muted)',
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <Plus size={11} /> Schedule at {hourSlot}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ── VIEW 2: Chronological Agenda Stream ──────────────────── */
function AgendaView({ allItems, today, onItemClick, onNewClick, isNotebook }) {
  const tomorrow = localISO(new Date(Date.now() + 86400000));
  const weekLater = localISO(new Date(Date.now() + 7 * 86400000));

  // Sections
  const todayItems = allItems.filter((i) => i.date === today);
  const tomorrowItems = allItems.filter((i) => i.date === tomorrow);
  const thisWeekItems = allItems.filter((i) => i.date > tomorrow && i.date <= weekLater);
  const upcomingItems = allItems.filter((i) => i.date > weekLater);

  const sections = [
    { id: 'today', title: 'Today', subtitle: 'Immediate focus', items: todayItems, accent: '#818cf8' },
    { id: 'tomorrow', title: 'Tomorrow', subtitle: 'Next on the docket', items: tomorrowItems, accent: '#38bdf8' },
    { id: 'thisWeek', title: 'Later this week', subtitle: 'Upcoming days', items: thisWeekItems, accent: '#fbbf24' },
    { id: 'upcoming', title: 'Upcoming horizon', subtitle: 'Further ahead', items: upcomingItems, accent: 'var(--text-muted)' },
  ];

  const totalActive = todayItems.length + tomorrowItems.length + thisWeekItems.length + upcomingItems.length;

  if (totalActive === 0) {
    return (
      <Card className={`p-8 text-center${isNotebook ? ' nb-ruled' : ''}`} hover={false}>
        <EmptyState
          icon={CalendarDays}
          title="No upcoming events or deadlines"
          description="Your schedule is completely clear! Click below to create your next event."
          actionLabel="Add new event"
          onAction={() => onNewClick()}
        />
      </Card>
    );
  }

  return (
    <div className={`space-y-6${isNotebook ? ' nb-margin' : ''}`}>
      {sections.map((sec) => {
        if (sec.items.length === 0) return null;
        return (
          <div key={sec.id} className="space-y-3">
            <div className="flex items-center justify-between pb-1" style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: sec.accent }} />
                <h3 className={`text-sm font-bold font-display${isNotebook ? ' nb-hand text-base' : ''}`} style={{ color: 'var(--text-primary)' }}>
                  {sec.title}
                </h3>
                <span className={`text-[11px]${isNotebook ? ' nb-stamp nb-stamp-memo' : ''}`} style={{ color: 'var(--text-muted)' }}>
                  ({sec.items.length})
                </span>
              </div>
              <span className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                {sec.subtitle}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {sec.items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onItemClick(item)}
                  className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all hover:brightness-110 glass-card${isNotebook ? ' nb-dog-ear nb-ruled' : ''}`}
                  style={{
                    borderColor: 'var(--border-card)',
                  }}
                >
                  {/* Date badge */}
                  <div
                    className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl border shrink-0 text-center${isNotebook ? ' nb-stamp' : ''}`}
                    style={isNotebook ? {} : {
                      background: item.isTask ? 'rgba(251,191,36,0.1)' : 'rgba(99,102,241,0.1)',
                      borderColor: item.isTask ? 'rgba(251,191,36,0.25)' : 'rgba(99,102,241,0.25)',
                      color: item.isTask ? '#fbbf24' : '#818cf8',
                    }}
                  >
                    <span className="text-[9px] font-bold uppercase leading-none">
                      {new Date(item.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short' })}
                    </span>
                    <span className="text-base font-black leading-tight">
                      {new Date(item.date + 'T00:00:00').getDate()}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-semibold truncate${isNotebook ? ' nb-hand text-base font-bold' : ''}`} style={{ color: 'var(--text-primary)' }}>
                        {item.title}
                      </p>
                      {item.isTask && (
                        <span
                          className={`shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full border${isNotebook ? ' nb-stamp nb-stamp-high' : ''}`}
                          style={isNotebook ? {} : {
                            background: 'rgba(251,191,36,0.15)',
                            borderColor: 'rgba(251,191,36,0.3)',
                            color: '#fbbf24',
                          }}
                        >
                          Task Deadline
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <span className="font-mono">{item.time ? item.time : 'All Day'}</span>
                      {item.description && <span>· {item.description}</span>}
                    </div>
                  </div>

                  {/* Status chip */}
                  <span
                    className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-xl border${isNotebook ? ' nb-stamp' : ''}`}
                    style={isNotebook ? {} : {
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {relativeDay(item.date)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── VIEW 3: 7-Day Horizon Week View ─────────────────────── */
function WeekView({ cursor, today, itemsOn, onDayClick, onItemClick, isNotebook }) {
  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
      {days.map((d) => {
        const iso = localISO(d);
        const dayItems = itemsOn(iso);
        const isToday = iso === today;

        return (
          <div
            key={iso}
            className={`rounded-[26px] p-3.5 min-h-[110px] sm:min-h-[220px] flex flex-col border glass-card transition-all${isNotebook ? ' nb-dog-ear nb-ruled' : ''}`}
            style={{
              borderColor: isToday ? (isNotebook ? 'var(--accent-color)' : 'rgba(99,102,241,0.5)') : 'var(--border-card)',
              boxShadow: isToday ? '0 0 16px rgba(99,102,241,0.15)' : 'none',
            }}
          >
            {/* Day Header */}
            <div className="flex items-center justify-between pb-2 mb-2" style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}>
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-wider block${isNotebook ? ' nb-hand text-xs' : ''}`} style={{ color: isToday ? '#818cf8' : 'var(--text-muted)' }}>
                  {d.toLocaleDateString(undefined, { weekday: 'short' })}
                </span>
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-black mt-0.5${isNotebook && isToday ? ' nb-stamp' : ''}`}
                  style={{
                    background: isToday ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'transparent',
                    color: isToday ? '#ffffff' : 'var(--text-primary)',
                    boxShadow: isToday ? '0 2px 8px rgba(99,102,241,0.4)' : 'none',
                  }}
                >
                  {d.getDate()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDayClick(iso)}
                className="h-6 w-6 flex items-center justify-center rounded-full btn-glass transition-all hover:brightness-125"
                aria-label="Add event on this day"
              >
                <Plus size={12} />
              </button>
            </div>

            {/* Items Column */}
            <div className="space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
              {dayItems.length === 0 ? (
                <p className="text-[10px] text-center py-2 sm:py-4 font-mono opacity-40" style={{ color: 'var(--text-muted)' }}>
                  —
                </p>
              ) : (
                dayItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onItemClick(item)}
                    className={`p-2.5 rounded-2xl text-xs font-semibold cursor-pointer transition-all hover:scale-[1.02] border${isNotebook ? ' nb-dog-ear' : ''}`}
                    style={{
                      background: item.isTask ? 'rgba(251,191,36,0.1)' : 'rgba(99,102,241,0.12)',
                      borderColor: item.isTask ? 'rgba(251,191,36,0.25)' : 'rgba(99,102,241,0.25)',
                      color: item.isTask ? '#fbbf24' : '#818cf8',
                    }}
                  >
                    {item.time && (
                      <span className="block text-[9px] font-mono opacity-70 mb-0.5">
                        {item.time}
                      </span>
                    )}
                    <span className={`block truncate text-[11px]${isNotebook ? ' nb-hand text-xs font-bold' : ''}`} style={{ color: 'var(--text-primary)' }}>
                      {item.isTask ? '☑ ' : ''}{item.title}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── VIEW 4: Panoramic Month Matrix ──────────────────────── */
function MonthView({ cursor, today, itemsOn, onDayClick, onItemClick, isNotebook }) {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const gridStart = startOfWeek(new Date(year, month, 1));
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <Card className={`p-2 sm:p-4 md:p-5 overflow-hidden${isNotebook ? ' nb-brass-corner nb-ruled' : ''}`} hover={false}>
      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[10px] font-bold uppercase tracking-widest mb-2 sm:mb-3" style={{ color: 'var(--text-muted)' }}>
        {WEEKDAYS.map((d) => (
          <div key={d} className={`py-1${isNotebook ? ' nb-hand text-xs' : ''}`}>
            <span className="hidden sm:inline">{d}</span>
            <span className="sm:hidden">{d[0]}</span>
          </div>
        ))}
      </div>

      {/* 42-day calendar grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {days.map((d) => {
          const iso = localISO(d);
          const inMonth = d.getMonth() === month;
          const dayItems = itemsOn(iso);
          const isToday = iso === today;

          return (
            <button
              key={iso}
              onClick={() => onDayClick(iso)}
              className={`min-h-[52px] sm:min-h-[92px] rounded-xl sm:rounded-2xl p-1.5 sm:p-2.5 text-left flex flex-col transition-all duration-150 relative group active:scale-[0.98]${isNotebook ? ' nb-dog-ear' : ''}`}
              style={{
                background: isToday
                  ? 'rgba(99,102,241,0.1)'
                  : inMonth
                  ? 'var(--bg-surface)'
                  : 'transparent',
                border: `1px solid ${
                  isToday
                    ? 'rgba(99,102,241,0.5)'
                    : inMonth
                    ? 'var(--border-subtle)'
                    : 'transparent'
                }`,
                opacity: inMonth ? 1 : 0.3,
              }}
            >
              <div className="flex items-center justify-between w-full mb-0.5 sm:mb-1">
                <span
                  className="text-[10px] sm:text-[11px] font-bold inline-flex h-4.5 w-4.5 sm:h-5 sm:w-5 items-center justify-center rounded-full leading-none"
                  style={{
                    background: isToday ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'transparent',
                    color: isToday ? '#fff' : 'var(--text-primary)',
                    boxShadow: isToday ? '0 2px 8px rgba(99,102,241,0.5)' : 'none',
                  }}
                >
                  {d.getDate()}
                </span>
                <span className="opacity-60 md:opacity-0 md:group-hover:opacity-100 touch-always-visible text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                  +
                </span>
              </div>

              {/* Mobile compact dot indicator */}
              <div className="flex sm:hidden items-center gap-0.5 mt-auto flex-wrap">
                {dayItems.slice(0, 3).map((item, idx) => (
                  <span
                    key={idx}
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{
                      background: item.isTask ? '#fbbf24' : '#818cf8',
                    }}
                  />
                ))}
                {dayItems.length > 3 && (
                  <span className="text-[7px] font-mono leading-none" style={{ color: 'var(--text-muted)' }}>
                    +{dayItems.length - 3}
                  </span>
                )}
              </div>

              {/* Desktop detailed preview */}
              <div className="hidden sm:block space-y-1 w-full flex-1 overflow-hidden">
                {dayItems.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onItemClick(item);
                    }}
                    className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-all hover:brightness-125"
                    style={{
                      background: item.isTask ? 'rgba(251,191,36,0.14)' : 'rgba(99,102,241,0.15)',
                      border: `1px solid ${item.isTask ? 'rgba(251,191,36,0.3)' : 'rgba(99,102,241,0.3)'}`,
                      color: item.isTask ? '#fbbf24' : '#818cf8',
                    }}
                  >
                    {item.isTask ? '✓ ' : ''}
                    {item.time ? `${item.time} ` : ''}
                    {item.title}
                  </div>
                ))}
                {dayItems.length > 2 && (
                  <p className="text-[9px] font-mono px-1" style={{ color: 'var(--text-muted)' }}>
                    +{dayItems.length - 2} more
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/* ── Nav button helper ───────────────────────────────────── */
function NavBtn({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-full btn-glass transition-all active:scale-90"
      aria-label="Navigate"
    >
      {children}
    </button>
  );
}
