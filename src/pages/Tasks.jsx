import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  CheckSquare,
  LayoutGrid,
  Rows3,
  Search,
  X,
  ArrowUpDown,
  RotateCcw,
  Trash2,
  ChevronDown,
  FolderOpen,
  SlidersHorizontal,
} from 'lucide-react';
import Modal from '../components/Modal';
import TaskCard from '../components/TaskCard';
import EmptyState from '../components/EmptyState';
import Card from '../components/Card';
import CustomSelect from '../components/CustomSelect';
import CustomDatePicker from '../components/CustomDatePicker';
import SlidingIndicator from '../components/SlidingHighlight';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';

const columns = ['Todo', 'In Progress', 'Completed'];

const emptyForm = {
  title: '',
  description: '',
  priority: 'Medium',
  dueDate: '',
  category: 'General',
  status: 'Todo',
};

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function Tasks() {
  const { tasks, addTask, updateTask, deleteTask, setTaskStatus } = useData();
  const { playChime } = useSettings();
  const { theme } = useTheme();
  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';

  const [view, setView] = useState('list');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'priority' | 'dueDate'
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [dragId, setDragId] = useState(null);
  const [toast, setToast] = useState(null);
  const location = useLocation();
  const routeTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const statusTabsRef = useRef(null);
  const viewToggleRef = useRef(null);
  const filterMenuRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    if (!filterMenuOpen) return;
    function onPointerDown(e) {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target)) {
        setFilterMenuOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setFilterMenuOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [filterMenuOpen]);

  useEffect(() => {
    if (location.state?.createTask) {
      const prefill = location.state?.prefillTitle || '';
      window.history.replaceState({}, '');
      setEditing(null);
      setForm({ ...emptyForm, title: prefill, dueDate: localToday() });
      clearTimeout(routeTimerRef.current);
      routeTimerRef.current = setTimeout(() => setModalOpen(true), 60);
    } else if (location.state?.openTaskId) {
      const target = tasks.find((t) => t.id === location.state.openTaskId);
      window.history.replaceState({}, '');
      if (target) {
        clearTimeout(routeTimerRef.current);
        routeTimerRef.current = setTimeout(() => openEdit(target), 60);
      }
    }
    return () => clearTimeout(routeTimerRef.current);
  }, [location.state, tasks]);

  // Quick inline add state
  const [inlineTitle, setInlineTitle] = useState('');
  const [inlinePriority, setInlinePriority] = useState('Medium');

  // Cycle priority on click for mobile speed
  function cycleInlinePriority() {
    if (playChime) playChime('pop');
    setInlinePriority((prev) => {
      if (prev === 'Medium') return 'High';
      if (prev === 'High') return 'Low';
      return 'Medium';
    });
  }

  function resetAllFilters() {
    if (playChime) playChime('pop');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setSortBy('default');
    setQuery('');
    setFilterMenuOpen(false);
  }

  function handleSoftDeleteTask(taskId) {
    const target = tasks.find((t) => t.id === taskId);
    if (playChime) playChime('warning');
    deleteTask(taskId);
    if (!target) return;
    const snapshot = {
      title: target.title || 'Untitled Task',
      description: target.description || '',
      priority: target.priority || 'Medium',
      dueDate: target.dueDate || '',
      category: target.category || 'General',
      status: target.status || 'Todo',
    };
    clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message: 'Task deleted', snapshot });
    toastTimerRef.current = setTimeout(() => setToast(null), 5000);
  }

  function handleUndoDelete() {
    if (!toast?.snapshot) return;
    if (playChime) playChime('success');
    addTask(toast.snapshot);
    clearTimeout(toastTimerRef.current);
    setToast(null);
  }

  const sortLabel = sortBy === 'priority' ? 'Priority' : sortBy === 'dueDate' ? 'Due date' : 'Order';
  const taskCategories = useMemo(() => {
    const set = new Set(tasks.map((t) => (t.category || '').trim()).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [tasks]);
  const hasActiveMenuFilter = priorityFilter !== 'All' || categoryFilter !== 'All' || sortBy !== 'default';
  const activeFilterButtonLabel =
    priorityFilter !== 'All'
      ? priorityFilter
      : categoryFilter !== 'All'
      ? categoryFilter
      : sortBy !== 'default'
      ? sortLabel
      : 'Filter';

  const filtered = useMemo(() => {
    let list = tasks;
    if (statusFilter !== 'All') {
      list = list.filter((t) => t.status === statusFilter);
    }
    if (priorityFilter !== 'All') {
      list = list.filter((t) => (t.priority || 'Medium') === priorityFilter);
    }
    if (categoryFilter !== 'All') {
      list = list.filter((t) => (t.category || 'General') === categoryFilter);
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'priority') {
      const rank = { High: 0, Medium: 1, Low: 2 };
      list = [...list].sort((a, b) => (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1));
    } else if (sortBy === 'dueDate') {
      list = [...list].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }
    return list;
  }, [tasks, statusFilter, priorityFilter, categoryFilter, query, sortBy]);

  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const pct = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  function openNew() {
    if (playChime) playChime('pop');
    setEditing(null);
    setForm({ ...emptyForm, dueDate: localToday() });
    setModalOpen(true);
  }

  function openEdit(task) {
    if (playChime) playChime('pop');
    setEditing(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'Medium',
      dueDate: task.dueDate || localToday(),
      category: task.category || 'General',
      status: task.status || 'Todo',
    });
    setModalOpen(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const payload = { ...form, title: form.title.trim() };
    if (!payload.title) return;
    if (playChime) playChime('pop');
    if (editing) updateTask(editing.id, payload);
    else addTask(payload);
    setModalOpen(false);
  }

  function handleInlineAdd(e) {
    e.preventDefault();
    if (!inlineTitle.trim()) return;
    if (playChime) playChime('pop');
    addTask({
      title: inlineTitle.trim(),
      priority: inlinePriority,
      dueDate: localToday(),
      status: statusFilter === 'Completed' ? 'Completed' : statusFilter === 'In Progress' ? 'In Progress' : 'Todo',
      category: 'General',
    });
    setInlineTitle('');
  }

  function toggleComplete(task) {
    const nextStatus = task.status === 'Completed' ? 'Todo' : 'Completed';
    if (nextStatus === 'Completed') {
      if (playChime) playChime('success');
    } else {
      if (playChime) playChime('pop');
    }
    setTaskStatus(task.id, nextStatus);
  }

  const priorityColor =
    inlinePriority === 'High' ? '#f43f5e' : inlinePriority === 'Medium' ? '#f59e0b' : '#10b981';
  const priorityTextClass =
    inlinePriority === 'High'
      ? 'text-rose-600 dark:text-rose-400'
      : inlinePriority === 'Medium'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-up max-w-5xl mx-auto pb-28 sm:pb-12 px-1 xs:px-2">
      {/* ── Compact Ergonomic Header with Integrated Progress ─────── */}
      <div
        className="pb-3 pt-1 flex flex-col gap-2.5"
        style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            {isNotebook && (
              <div className="nb-journal-date text-[10px] sm:text-xs mb-0.5">
                {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} ✦ Task Journal
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight leading-tight" style={{ color: 'var(--text-primary)' }}>
                Tasks
              </h1>
              <span
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border transition-all whitespace-nowrap"
                style={{
                  color: 'var(--accent-color)',
                  borderColor: 'var(--border-card)',
                  background: 'var(--bg-surface)',
                }}
              >
                {completedCount}/{tasks.length} Done ({pct}%)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openNew}
              aria-label="New task"
              className="btn-glass-primary rounded-2xl px-3 sm:px-4 py-2 min-h-[38px] text-xs font-bold shrink-0 shadow-md flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">New task</span>
            </button>
          </div>
        </div>

        {/* Liquid Horizontal Progress Bar */}
        <div className="w-full h-1.5 rounded-full overflow-hidden border transition-all" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${pct}%`,
              background: 'var(--accent-gradient)',
            }}
          />
        </div>
      </div>

      {/* ── Handy 1-Row Inline Quick-Add Bar ───────────────────── */}
      <form
        onSubmit={handleInlineAdd}
        className="p-2 rounded-3xl border transition-all glass-card flex items-center gap-2 shadow-xs"
        style={{ borderColor: 'var(--border-card)' }}
      >
        {/* Cycle Priority Chip (1 Tap to Change: Med -> High -> Low) */}
        <button
          type="button"
          data-odee-target="tasks-priority"
          onClick={cycleInlinePriority}
          title={`Priority: ${inlinePriority} (tap to cycle)`}
          className={`h-9 px-3 rounded-2xl border text-[11px] font-bold shrink-0 flex items-center gap-1.5 active:scale-90 transition-all select-none touch-manipulation cursor-pointer ${priorityTextClass}`}
          style={{
            background: `${priorityColor}18`,
            borderColor: `${priorityColor}45`,
          }}
        >
          <span className="w-2 h-2 rounded-full" style={{ background: priorityColor }} />
          <span>{inlinePriority}</span>
        </button>

        {/* Text Input */}
        <input
          type="text"
          value={inlineTitle}
          onChange={(e) => setInlineTitle(e.target.value)}
          placeholder="Add a quick task..."
          className="flex-1 min-w-0 text-sm bg-transparent outline-none placeholder:text-[var(--text-muted)]"
          style={{ color: 'var(--text-primary)' }}
        />

        {/* Submit Round Button */}
        <button
          type="submit"
          disabled={!inlineTitle.trim()}
          aria-label="Add task"
          className="h-9 w-9 rounded-2xl btn-glass-primary flex items-center justify-center shrink-0 disabled:opacity-25 disabled:pointer-events-none active:scale-90 transition-transform shadow-xs"
        >
          <Plus size={15} strokeWidth={2.5} />
        </button>
      </form>

      {/* ── 1-Tap Status Filter Segmented Tabs (Mobile-Handy) ──── */}
      <div className="relative z-30 flex items-center justify-between gap-2 min-w-0">
        <div
          ref={statusTabsRef}
          data-odee-target="tasks-status-tabs"
          className="relative grid grid-cols-4 sm:flex items-center gap-0.5 sm:gap-1 p-1 rounded-3xl border flex-1 min-w-0"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <SlidingIndicator
            containerRef={statusTabsRef}
            activeKey={statusFilter}
            observeKey={tasks.length}
            className="rounded-2xl"
            style={{
              background: 'var(--bg-card-solid)',
              border: '1px solid var(--border-card)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.14)',
            }}
          />
          {[
            { id: 'All', label: 'All', mobileLabel: 'All', count: tasks.length },
            { id: 'Todo', label: 'To Do', mobileLabel: 'To Do', count: tasks.filter((t) => t.status === 'Todo').length },
            { id: 'In Progress', label: 'In Progress', mobileLabel: 'Active', count: tasks.filter((t) => t.status === 'In Progress').length },
            { id: 'Completed', label: 'Done', mobileLabel: 'Done', count: completedCount },
          ].map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                data-slide-key={tab.id}
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setStatusFilter(tab.id);
                }}
                className={`relative z-10 flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 min-h-[34px] rounded-2xl text-[11px] sm:text-xs transition-colors duration-200 min-w-0 select-none active:scale-95 cursor-pointer ${
                  active ? 'font-bold' : 'font-medium opacity-80 hover:opacity-100'
                }`}
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                <span className="sm:hidden truncate">{tab.mobileLabel}</span>
                <span className="hidden sm:inline truncate">{tab.label}</span>
                <span
                  className="hidden min-[380px]:inline text-[9.5px] sm:text-[10px] font-mono px-1 sm:px-1.5 py-0.2 rounded-full transition-colors duration-200 shrink-0"
                  style={{
                    background: active ? 'var(--bg-surface)' : 'var(--bg-card-solid)',
                    color: active ? 'var(--accent-color)' : 'var(--text-muted)',
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Notes-Style Filter & Sort Dropdown Menu (Mobile & Desktop) */}
        <div className="relative shrink-0" ref={filterMenuRef}>
          <button
            type="button"
            onClick={() => {
              if (playChime) playChime('pop');
              setFilterMenuOpen((v) => !v);
            }}
            title="Filter & sort tasks"
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-2xl border text-xs font-bold transition-all hover:brightness-110 active:scale-95 cursor-pointer"
            style={{
              background: hasActiveMenuFilter
                ? 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))'
                : 'var(--bg-surface)',
              borderColor: hasActiveMenuFilter || filterMenuOpen ? 'var(--accent-color)' : 'var(--border-card)',
              color: hasActiveMenuFilter ? 'var(--accent-color)' : 'var(--text-primary)',
            }}
          >
            <SlidersHorizontal size={13} style={{ color: 'var(--accent-color)' }} />
            <span className="hidden sm:inline max-w-[96px] truncate">{activeFilterButtonLabel}</span>
            <ChevronDown
              size={13}
              className={`shrink-0 transition-transform duration-200 ${filterMenuOpen ? 'rotate-180' : ''}`}
              style={{ color: hasActiveMenuFilter ? 'var(--accent-color)' : 'var(--text-muted)' }}
            />
          </button>

          {filterMenuOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-[276px] max-w-[calc(100vw-24px)] rounded-3xl border p-2.5 shadow-2xl space-y-2.5 z-40 animate-menu-pop"
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'var(--border-card)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              {/* Priority Compact 2-Column Pills */}
              <div>
                <div className="flex items-center justify-between px-1.5 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Priority
                  </span>
                  {hasActiveMenuFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        if (playChime) playChime('pop');
                        setPriorityFilter('All');
                        setCategoryFilter('All');
                        setSortBy('default');
                        setFilterMenuOpen(false);
                      }}
                      className="text-[10.5px] font-bold hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-color)' }}
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1">
                  {[
                    { id: 'All', label: 'All', dot: null },
                    { id: 'High', label: 'High', dot: '#f43f5e' },
                    { id: 'Medium', label: 'Medium', dot: '#f59e0b' },
                    { id: 'Low', label: 'Low', dot: '#10b981' },
                  ].map((p) => {
                    const count =
                      p.id === 'All'
                        ? tasks.length
                        : tasks.filter((t) => (t.priority || 'Medium') === p.id).length;
                    const active = priorityFilter === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          setPriorityFilter(p.id);
                          setFilterMenuOpen(false);
                        }}
                        className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-2xl text-xs font-semibold transition-all cursor-pointer min-w-0"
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
                        <span className="flex items-center gap-1.5 truncate">
                          {p.dot ? (
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.dot }} />
                          ) : (
                            <SlidersHorizontal size={11} className="shrink-0 opacity-75" />
                          )}
                          <span className="truncate">{p.label}</span>
                        </span>
                        <span className="text-[10.5px] font-mono opacity-75 shrink-0">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Categories Compact 2-Column Grid */}
              {taskCategories.length > 1 && (
                <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="px-1.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Category
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {taskCategories.map((cat) => {
                      const count =
                        cat === 'All'
                          ? tasks.length
                          : tasks.filter((t) => (t.category || 'General') === cat).length;
                      const active = categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            if (playChime) playChime('pop');
                            setCategoryFilter(cat);
                            setFilterMenuOpen(false);
                          }}
                          className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer min-w-0"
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
                          <span className="flex items-center gap-1.5 truncate">
                            <FolderOpen size={11} className="shrink-0 opacity-75" />
                            <span className="truncate">{cat}</span>
                          </span>
                          <span className="text-[10.5px] font-mono opacity-75 shrink-0">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sort Compact Single Row */}
              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="px-1.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Sort by
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'default', label: 'Order' },
                    { id: 'priority', label: 'Priority' },
                    { id: 'dueDate', label: 'Due date' },
                  ].map((opt) => {
                    const active = sortBy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          setSortBy(opt.id);
                          setFilterMenuOpen(false);
                        }}
                        className="flex items-center justify-center px-2 py-1.5 rounded-2xl text-[11px] font-semibold transition-all cursor-pointer truncate"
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
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* View Switcher Toggle (List / Kanban) */}
        <div
          ref={viewToggleRef}
          data-odee-target="tasks-view-toggle"
          className="hidden md:flex relative rounded-2xl p-1 gap-0.5 border shrink-0 h-10 items-center"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-card)',
          }}
        >
          <SlidingIndicator
            containerRef={viewToggleRef}
            activeKey={view}
            className="rounded-xl"
            style={{
              background: 'var(--bg-card-solid)',
              boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
            }}
          />
          <button
            type="button"
            data-slide-key="list"
            onClick={() => {
              if (playChime) playChime('pop');
              setView('list');
            }}
            aria-label="List view"
            className="relative z-10 p-1.5 rounded-xl transition-colors duration-200 active:scale-90 cursor-pointer"
            style={{
              color: view === 'list' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Rows3 size={14} />
          </button>
          <button
            type="button"
            data-slide-key="kanban"
            onClick={() => {
              if (playChime) playChime('pop');
              setView('kanban');
            }}
            aria-label="Kanban view"
            className="relative z-10 p-1.5 rounded-xl transition-colors duration-200 active:scale-90 cursor-pointer"
            style={{
              color: view === 'kanban' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <LayoutGrid size={14} />
          </button>
        </div>
      </div>

      {/* ── Search Bar ─────────────── */}
      <div className="relative w-full">
        <Search
          size={15}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
          style={{ color: 'var(--text-muted)' }}
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks..."
          className="w-full rounded-full py-2.5 pl-10 pr-9 text-sm outline-none border transition-all glass-card placeholder:text-[var(--text-muted)]"
          style={{
            color: 'var(--text-primary)',
            borderColor: 'var(--border-card)',
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[var(--bg-surface)] cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Active Filter Pill Banner (matches Notes UI) */}
      {hasActiveMenuFilter && (
        <div className="flex flex-wrap items-center gap-2">
          {priorityFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setPriorityFilter('All')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer active:scale-95"
              style={{
                background: 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-surface))',
                borderColor: 'var(--accent-color)',
                color: 'var(--accent-color)',
              }}
            >
              <span>{priorityFilter} priority</span>
              <X size={11} />
            </button>
          )}
          {categoryFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setCategoryFilter('All')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer active:scale-95"
              style={{
                background: 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-surface))',
                borderColor: 'var(--accent-color)',
                color: 'var(--accent-color)',
              }}
            >
              <span>{categoryFilter}</span>
              <X size={11} />
            </button>
          )}
          {sortBy !== 'default' && (
            <button
              type="button"
              onClick={() => setSortBy('default')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer active:scale-95"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowUpDown size={10} style={{ color: 'var(--accent-color)' }} />
              <span>Sort: {sortLabel}</span>
              <X size={11} />
            </button>
          )}
        </div>
      )}

      {/* ── Task Content (List for Mobile, List/Kanban for Big Screens) ── */}
      {tasks.length === 0 ? (
        <Card className="p-8 sm:p-12 text-center rounded-3xl" hover={false}>
          <EmptyState
            icon={CheckSquare}
            title="No tasks yet"
            description="Type a task in the quick add bar above to get started."
            actionLabel="Detailed task"
            onAction={openNew}
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center rounded-3xl" hover={false}>
          <EmptyState
            icon={CheckSquare}
            title="No matching tasks"
            description={
              query.trim()
                ? `No tasks match "${query}".`
                : `No ${statusFilter.toLowerCase()} tasks right now.`
            }
            actionLabel="Reset filters"
            onAction={resetAllFilters}
          />
        </Card>
      ) : view === 'kanban' ? (
        <>
          {/* Mobile Devices: Always clean List View */}
          <div data-odee-target="tasks-list" className={`md:hidden space-y-2${isNotebook ? ' nb-margin' : ''}`}>
            {filtered.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onToggleComplete={toggleComplete}
                onEdit={openEdit}
                onDelete={handleSoftDeleteTask}
                isNotebook={isNotebook}
              />
            ))}
          </div>

          {/* Big Screen Devices Only: Interactive 3-Column Kanban Board */}
          <div data-odee-target="tasks-list" className="hidden md:grid gap-4 md:grid-cols-3 items-start">
            {columns.map((col) => {
              const colTasks = filtered.filter((t) => t.status === col);
              return (
                <div
                  key={col}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragId) setTaskStatus(dragId, col);
                    setDragId(null);
                  }}
                  className="min-h-[220px] rounded-3xl border p-3.5 flex flex-col glass-card"
                  style={{ borderColor: 'var(--border-card)' }}
                >
                  <div className="mb-2.5 flex items-center justify-between pb-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          background:
                            col === 'Completed' ? '#34d399' : col === 'In Progress' ? '#38bdf8' : 'var(--accent-color)',
                        }}
                      />
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        {col}
                      </span>
                    </div>
                    <span
                      className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {colTasks.length === 0 ? (
                      <div
                        className="h-24 rounded-2xl border border-dashed flex items-center justify-center text-[11px]"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                      >
                        Empty
                      </div>
                    ) : (
                      colTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          compact
                          draggable
                          onDragStart={() => setDragId(task.id)}
                          onToggleComplete={toggleComplete}
                          onEdit={openEdit}
                          onDelete={handleSoftDeleteTask}
                          isNotebook={isNotebook}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Standard Clean List View */
        <div data-odee-target="tasks-list" className={`space-y-2${isNotebook ? ' nb-margin' : ''}`}>
          {filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleComplete={toggleComplete}
              onEdit={openEdit}
              onDelete={handleSoftDeleteTask}
              isNotebook={isNotebook}
            />
          ))}
        </div>
      )}

      {/* ── Detailed Task Modal (Desktop & Mobile — Single Unified Box) ─────────────── */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit task' : 'New task'}
      >
        <form onSubmit={handleSubmit} className="space-y-2.5">
          {/* Title */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Task title
            </label>
            <input
              required
              autoFocus={typeof window !== 'undefined' && window.innerWidth >= 640}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="What needs to be done…"
              className="w-full rounded-2xl px-3.5 py-2 text-sm outline-none border transition-all"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Priority Pills */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Priority
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'High', color: '#f43f5e', bg: 'rgba(244,63,94,0.14)', textClass: 'text-rose-600 dark:text-rose-400' },
                { id: 'Medium', color: '#f59e0b', bg: 'rgba(245,158,11,0.14)', textClass: 'text-amber-600 dark:text-amber-400' },
                { id: 'Low', color: '#10b981', bg: 'rgba(16,185,129,0.14)', textClass: 'text-emerald-600 dark:text-emerald-400' },
              ].map((p) => {
                const active = form.priority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, priority: p.id }))}
                    className={`flex items-center justify-center gap-1.5 rounded-2xl py-2 px-2 text-xs font-semibold border transition-all active:scale-95 cursor-pointer ${
                      active ? p.textClass : ''
                    }`}
                    style={{
                      background: active ? p.bg : 'var(--bg-surface)',
                      borderColor: active ? p.color : 'var(--border-subtle)',
                      color: active ? undefined : 'var(--text-muted)',
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color }} />
                    {p.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Due Date & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                Due date
              </label>
              <CustomDatePicker
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target ? e.target.value : e }))}
                placeholder="Select date"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                Status
              </label>
              <CustomSelect
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target ? e.target.value : e }))}
                options={columns}
                style={{ paddingTop: '0.5rem', paddingBottom: '0.5rem' }}
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Category
            </label>
              <input
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g. Work, Personal, Study"
                className="w-full rounded-2xl px-3.5 py-2 text-sm outline-none border transition-all"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

          {/* Description */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Notes
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              placeholder="Extra context, links, or sub-items…"
              className="w-full rounded-2xl px-3.5 py-2 text-sm outline-none border transition-all resize-none leading-relaxed"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Modal Actions */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-2.5"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  const id = editing.id;
                  setModalOpen(false);
                  handleSoftDeleteTask(id);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 min-h-[38px] text-xs font-semibold text-rose-600 dark:text-rose-400 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                style={{
                  background: 'rgba(244,63,94,0.12)',
                  border: '1px solid rgba(244,63,94,0.28)',
                }}
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-glass rounded-2xl px-4 py-2 min-h-[38px] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-glass-primary rounded-2xl px-5 py-2 min-h-[38px] text-xs font-bold shadow-md cursor-pointer"
              >
                {editing ? 'Save changes' : 'Add task'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* ── Undo Delete Floating Toast ── */}
      {toast && (
        <div
          key={toast.id}
          className="fixed bottom-24 md:bottom-8 inset-x-0 mx-auto w-fit max-w-[calc(100vw-24px)] z-[1300] animate-fade-in"
        >
          <div
            className="flex items-center gap-2.5 sm:gap-3 px-4 py-2.5 rounded-3xl border shadow-2xl text-xs font-semibold"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
            }}
          >
            <span className="min-w-0 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={handleUndoDelete}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-2xl text-[11px] font-bold cursor-pointer transition-transform active:scale-95 shrink-0 whitespace-nowrap"
              style={{
                background: 'var(--accent-gradient)',
                color: 'var(--accent-on-primary, #ffffff)',
              }}
            >
              <RotateCcw size={11} /> Undo
            </button>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-xl opacity-65 hover:opacity-100 cursor-pointer shrink-0"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
