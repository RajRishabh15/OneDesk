import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  StickyNote,
  X,
  Pin,
  FileText,
  Sparkles,
  Check,
  Bold,
  Italic,
  List,
  CheckSquare,
  Heading2,
  LayoutGrid,
  Rows3,
  ArrowUpDown,
  Trash2,
  Eye,
  PenLine,
  Tag,
  SlidersHorizontal,
  Send,
  RotateCcw,
} from 'lucide-react';
import Modal from '../components/Modal';
import NoteCard from '../components/NoteCard';
import EmptyState from '../components/EmptyState';
import Card from '../components/Card';
import SlidingIndicator from '../components/SlidingHighlight';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';

const NOTE_COLORS = [
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'cyan',   label: 'Cyan',   hex: '#38bdf8' },
  { id: 'green',  label: 'Emerald',hex: '#34d399' },
  { id: 'amber',  label: 'Amber',  hex: '#fbbf24' },
  { id: 'rose',   label: 'Rose',   hex: '#fb7185' },
];

const CATEGORY_SUGGESTIONS = ['Personal', 'Work', 'Ideas', 'Study', 'Projects', 'Journal'];

const QUICK_TEMPLATES = [
  {
    id: 'checklist',
    label: 'Checklist',
    title: 'Quick Checklist',
    category: 'Personal',
    color: 'green',
    body: '- [ ] First item\n- [ ] Second item\n- [ ] Third item',
  },
  {
    id: 'daily',
    label: 'Daily Log',
    title: `Daily Log · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
    category: 'Journal',
    color: 'amber',
    body: '**Top Focus:**\n- [ ] \n\n**Notes & Wins:**\n- ',
  },
  {
    id: 'meeting',
    label: 'Meeting',
    title: 'Meeting Notes',
    category: 'Work',
    color: 'cyan',
    body: '**Agenda:**\n- \n\n**Action Items:**\n- [ ] ',
  },
  {
    id: 'idea',
    label: 'Idea',
    title: 'New Idea Spark',
    category: 'Ideas',
    color: 'violet',
    body: '**Concept:**\n\n**Why it matters:**\n- ',
  },
];

const emptyForm = {
  title: '',
  description: '',
  category: 'Personal',
  tags: '',
  color: 'violet',
  pinned: false,
};

function localTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTimestampMs(val) {
  if (!val) return 0;
  if (typeof val?.toDate === 'function') return val.toDate().getTime();
  const ms = new Date(val).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export default function Notes() {
  const { notes, addNote, updateNote, deleteNote, togglePinNote, addTask } = useData();
  const { theme } = useTheme();
  const { playChime } = useSettings();
  const navigate = useNavigate();
  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [activeTag, setActiveTag] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'title' | 'oldest'
  const [layout, setLayout] = useState('grid'); // 'grid' | 'list'
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('write'); // 'write' | 'preview'
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const lastSavedSnapshotRef = useRef('');
  const autoSaveTimerRef = useRef(null);

  // Quick Inline Capture State
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDesc, setQuickDesc] = useState('');
  const [quickCategory, setQuickCategory] = useState('Personal');
  const [quickColor, setQuickColor] = useState('violet');
  const [quickExpanded, setQuickExpanded] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const quickTitleRef = useRef(null);
  const quickDescRef = useRef(null);

  // Toast State (Undo Delete + Sent to Tasks)
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const location = useLocation();
  const routeTimerRef = useRef(null);
  const layoutToggleRef = useRef(null);
  const categoryTabsRef = useRef(null);
  const modalTabRef = useRef(null);

  useEffect(() => {
    return () => {
      clearTimeout(toastTimerRef.current);
      clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (location.state?.createNote) {
      const prefill = location.state?.prefillTitle || '';
      window.history.replaceState({}, '');
      setEditing(null);
      setModalTab('write');
      setForm({ ...emptyForm, title: prefill });
      clearTimeout(routeTimerRef.current);
      routeTimerRef.current = setTimeout(() => setModalOpen(true), 60);
    } else if (location.state?.openNoteId) {
      const target = notes.find((n) => n.id === location.state.openNoteId);
      window.history.replaceState({}, '');
      if (target) {
        clearTimeout(routeTimerRef.current);
        routeTimerRef.current = setTimeout(() => openEdit(target), 60);
      }
    }
    return () => clearTimeout(routeTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, notes]);

  function showToast(nextToast, durationMs = 4500) {
    clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), ...nextToast });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, durationMs);
  }

  function applyQuickTemplate(tpl) {
    if (playChime) playChime('pop');
    setQuickTitle(tpl.title);
    setQuickDesc(tpl.body);
    setQuickCategory(tpl.category);
    setQuickColor(tpl.color);
    setQuickExpanded(true);
    setTemplatesOpen(false);
    setTimeout(() => quickDescRef.current?.focus(), 60);
  }

  function startQuickChecklist() {
    if (playChime) playChime('pop');
    setQuickExpanded(true);
    setTemplatesOpen(false);
    setQuickDesc((prev) => {
      if (prev.trim()) return prev;
      return '- [ ] ';
    });
    setTimeout(() => quickDescRef.current?.focus(), 60);
  }

  function handleQuickSubmit(e) {
    e?.preventDefault?.();
    if (!quickTitle.trim() && !quickDesc.trim()) return;
    addNote({
      title: quickTitle.trim() || 'Quick Note',
      description: quickDesc,
      category: quickCategory,
      tags: [],
      color: quickColor,
    });
    if (playChime) playChime('success');
    setQuickTitle('');
    setQuickDesc('');
    setQuickExpanded(false);
    setTemplatesOpen(false);
  }

  function handleToggleChecklistOnCard(note, lineIndex) {
    if (!note?.description) return;
    const lines = note.description.split('\n');
    const targetLine = lines[lineIndex];
    if (typeof targetLine !== 'string') return;
    const match = targetLine.match(/^(\s*[-*]\s)\[( |x|X)\](.*)$/);
    if (!match) return;
    const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
    lines[lineIndex] = `${match[1]}[${nextMark}]${match[3]}`;
    if (playChime) playChime('pop');
    updateNote(note.id, { description: lines.join('\n') });
  }

  function handleAddChecklistItemOnCard(note, itemText) {
    const clean = (itemText || '').trim();
    if (!clean) return;
    const cur = note?.description || '';
    const needsNewline = cur.length > 0 && !cur.endsWith('\n');
    const nextDesc = `${cur}${needsNewline ? '\n' : ''}- [ ] ${clean}`;
    if (playChime) playChime('pop');
    updateNote(note.id, { description: nextDesc });
  }

  function handleSoftDelete(note) {
    if (!note?.id) return;
    const snapshot = {
      title: note.title || 'Untitled Note',
      description: note.description || '',
      category: note.category || 'Personal',
      tags: Array.isArray(note.tags) ? [...note.tags] : [],
      color: note.color || 'violet',
      pinned: Boolean(note.pinned),
    };
    if (playChime) playChime('warning');
    deleteNote(note.id);
    showToast({ kind: 'deleted', message: 'Note deleted', noteSnapshot: snapshot }, 5000);
  }

  function handleUndoDelete() {
    if (!toast?.noteSnapshot) return;
    const snap = toast.noteSnapshot;
    clearTimeout(toastTimerRef.current);
    setToast(null);
    addNote(snap);
    if (playChime) playChime('success');
  }

  async function handleSendToTasks(noteLike) {
    if (!addTask) return;
    const title = (noteLike?.title || '').trim() || 'Note Action Item';
    const description = (noteLike?.description || '').trim();
    const cat = (noteLike?.category || '').trim() || 'General';
    await addTask({
      title,
      description,
      priority: 'Medium',
      dueDate: localTodayISO(),
      category: cat,
      status: 'Todo',
    });
    if (playChime) playChime('success');
    showToast({ kind: 'task', message: `Sent "${title}" to Tasks` }, 4200);
  }

  function handleDuplicateNote(note) {
    if (playChime) playChime('pop');
    addNote({
      title: `${note.title || 'Untitled'} (Copy)`,
      description: note.description || '',
      category: note.category || 'Personal',
      tags: Array.isArray(note.tags) ? [...note.tags] : [],
      color: note.color || 'violet',
    });
  }

  function insertCheckboxAtCursor(textarea, text, updateText) {
    if (playChime) playChime('pop');
    if (!textarea) {
      updateText(text ? `${text.replace(/\s+$/, '')}\n- [ ] ` : '- [ ] ');
      return;
    }
    const start = textarea.selectionStart ?? text.length;
    const end = textarea.selectionEnd ?? text.length;
    const before = text.substring(0, start);
    const after = text.substring(end);
    const needsNewline = before.length > 0 && !before.endsWith('\n');
    const insertion = `${needsNewline ? '\n' : ''}- [ ] `;
    const updated = before + insertion + after;
    const caret = start + insertion.length;
    updateText(updated);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(caret, caret);
    });
  }

  function handleChecklistEnter(e, text, updateText) {
    if (e.key !== 'Enter' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
    const textarea = e.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start !== end) return;
    const lineStart = text.lastIndexOf('\n', start - 1) + 1;
    const currentLine = text.slice(lineStart, start);
    const match = currentLine.match(/^(\s*[-*]\s)\[( |x|X)\]\s(.*)$/);
    if (!match) return;
    e.preventDefault();
    const after = text.slice(end);
    // Pressing Enter on an empty checkbox removes that blank row cleanly
    if (!match[3].trim()) {
      const updated = text.slice(0, lineStart) + after.replace(/^\n/, '');
      updateText(updated);
      requestAnimationFrame(() => {
        textarea.setSelectionRange(lineStart, lineStart);
      });
      return;
    }
    const nextCheckbox = `\n${match[1]}[ ] `;
    const updated = text.slice(0, start) + nextCheckbox + after;
    const caret = start + nextCheckbox.length;
    updateText(updated);
    requestAnimationFrame(() => {
      textarea.setSelectionRange(caret, caret);
    });
  }

  function insertFormatting(prefix, suffix = '') {
    const textarea = document.getElementById('note-modal-description');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = form.description;
    const selected = text.substring(start, end);
    const replacement = prefix + selected + suffix;
    const updated = text.substring(0, start) + replacement + text.substring(end);
    setForm((f) => ({ ...f, description: updated }));
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 40);
  }

  const categories = useMemo(() => {
    return ['All', ...new Set(notes.map((n) => n.category).filter(Boolean))];
  }, [notes]);

  const allTags = useMemo(() => {
    const map = new Map();
    notes.forEach((n) => {
      (n.tags || []).forEach((t) => {
        const clean = t.trim();
        if (clean) map.set(clean, (map.get(clean) || 0) + 1);
      });
    });
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [notes]);

  const filtered = useMemo(() => {
    let list = notes;
    if (category !== 'All') {
      list = list.filter((n) => n.category === category);
    }
    if (pinnedOnly) {
      list = list.filter((n) => n.pinned);
    }
    if (activeTag) {
      list = list.filter((n) => (n.tags || []).some((t) => t.toLowerCase() === activeTag.toLowerCase()));
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (n) =>
          (n.title || '').toLowerCase().includes(q) ||
          (n.description || '').toLowerCase().includes(q) ||
          (n.category || '').toLowerCase().includes(q) ||
          n.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => {
      const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      if (pinDiff !== 0) return pinDiff;
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '');
      }
      if (sortBy === 'oldest') {
        return getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt);
      }
      return getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
    });
  }, [notes, query, category, pinnedOnly, activeTag, sortBy]);

  const pinnedCount = notes.filter((n) => n.pinned).length;
  const pinnedList = filtered.filter((n) => n.pinned);
  const regularList = filtered.filter((n) => !n.pinned);
  const splitPinnedSection = !pinnedOnly && pinnedList.length > 0 && regularList.length > 0;

  const buildNormalizedPayload = useCallback((f) => {
    const uniqueTags = [
      ...new Set(
        (f.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      ),
    ];
    return {
      title: (f.title || '').trim() || 'Untitled Note',
      description: f.description || '',
      category: (f.category || '').trim() || 'General',
      tags: uniqueTags,
      color: f.color || 'violet',
      pinned: Boolean(f.pinned),
    };
  }, []);

  function openNew() {
    if (playChime) playChime('pop');
    setEditing(null);
    setModalTab('write');
    setSaveState('idle');
    lastSavedSnapshotRef.current = '';
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(note) {
    if (playChime) playChime('pop');
    const initialForm = {
      title: note.title || '',
      description: note.description || '',
      category: note.category || 'Personal',
      tags: note.tags?.join(', ') || '',
      color: note.color || 'violet',
      pinned: !!note.pinned,
    };
    setEditing(note);
    setModalTab('write');
    setSaveState('saved');
    lastSavedSnapshotRef.current = JSON.stringify(buildNormalizedPayload(initialForm));
    setForm(initialForm);
    setModalOpen(true);
  }

  // Debounced auto-save while editing an existing note
  useEffect(() => {
    if (!modalOpen || !editing?.id) return;
    if (!form.title.trim() && !form.description.trim()) return;
    const payload = buildNormalizedPayload(form);
    const serialized = JSON.stringify(payload);
    if (serialized === lastSavedSnapshotRef.current) return;

    setSaveState('saving');
    clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      updateNote(editing.id, payload);
      lastSavedSnapshotRef.current = serialized;
      setSaveState('saved');
    }, 450);

    return () => clearTimeout(autoSaveTimerRef.current);
  }, [modalOpen, editing?.id, form, buildNormalizedPayload, updateNote]);

  function closeNoteModal() {
    clearTimeout(autoSaveTimerRef.current);
    if (editing?.id && (form.title.trim() || form.description.trim())) {
      const payload = buildNormalizedPayload(form);
      const serialized = JSON.stringify(payload);
      if (serialized !== lastSavedSnapshotRef.current) {
        updateNote(editing.id, payload);
        lastSavedSnapshotRef.current = serialized;
      }
    }
    setModalOpen(false);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() && !form.description.trim()) return;
    const payload = buildNormalizedPayload(form);
    if (editing) {
      clearTimeout(autoSaveTimerRef.current);
      const serialized = JSON.stringify(payload);
      if (serialized !== lastSavedSnapshotRef.current) {
        updateNote(editing.id, payload);
        lastSavedSnapshotRef.current = serialized;
      }
      if (playChime) playChime('pop');
    } else {
      addNote(payload);
      if (playChime) playChime('success');
    }
    setModalOpen(false);
  }

  function handleDeleteFromModal() {
    if (!editing) return;
    clearTimeout(autoSaveTimerRef.current);
    const target = editing;
    setModalOpen(false);
    handleSoftDelete(target);
  }

  function cycleSort() {
    if (playChime) playChime('pop');
    setSortBy((prev) => (prev === 'newest' ? 'title' : prev === 'title' ? 'oldest' : 'newest'));
  }

  const sortLabel = sortBy === 'newest' ? 'Newest' : sortBy === 'title' ? 'A–Z' : 'Oldest';

  const wordCount = useMemo(() => {
    const trimmed = form.description.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [form.description]);

  const activeExtraFilterCount = (pinnedOnly ? 1 : 0) + (sortBy !== 'newest' ? 1 : 0) + (activeTag ? 1 : 0);

  return (
    <div className="w-full min-w-0 space-y-3.5 sm:space-y-5 animate-fade-up max-w-7xl mx-auto pb-28 sm:pb-12">
      {/* ── Compact Header ─────────────────────── */}
      <div
        className="flex items-center justify-between gap-3 pb-3 min-w-0"
        style={{ borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="h-9 w-9 sm:h-10 sm:w-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-card)',
              color: 'var(--accent-color)',
            }}
          >
            <StickyNote size={17} strokeWidth={2.2} />
          </div>

          <div className="min-w-0">
            {isNotebook && (
              <div className="text-[10px] sm:text-xs font-semibold tracking-wider uppercase nb-hand text-[var(--accent-color)] leading-snug break-words">
                ✎ Journal &amp; Memo Entries
              </div>
            )}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              <h1
                className={`font-display text-lg sm:text-2xl font-extrabold tracking-tight leading-tight${
                  isNotebook ? ' nb-hand text-2xl sm:text-3xl' : ''
                }`}
                style={{ color: 'var(--text-primary)' }}
              >
                Notes
              </h1>
              <span
                className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-xl border shrink-0 whitespace-nowrap${
                  isNotebook ? ' nb-stamp nb-stamp-memo' : ''
                }`}
                style={
                  isNotebook
                    ? {}
                    : {
                        color: 'var(--accent-color)',
                        borderColor: 'var(--border-card)',
                        background: 'var(--bg-surface)',
                      }
                }
              >
                <FileText size={10} className="shrink-0" /> {notes.length}
              </span>
              {pinnedCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setPinnedOnly((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-xl border cursor-pointer transition-all hover:brightness-115 active:scale-95 shrink-0 whitespace-nowrap${
                    isNotebook ? ' nb-stamp' : ''
                  }`}
                  style={
                    pinnedOnly
                      ? {
                          background: 'rgba(251,191,36,0.22)',
                          borderColor: 'rgba(251,191,36,0.55)',
                          color: '#fbbf24',
                        }
                      : {
                          background: 'rgba(251,191,36,0.1)',
                          borderColor: 'rgba(251,191,36,0.28)',
                          color: '#fbbf24',
                        }
                  }
                  title="Filter pinned notes"
                >
                  <Pin size={10} fill="currentColor" className="shrink-0" /> {pinnedCount} pinned
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Single Unified Capture Bar (Bar + 1-Tap Checklist & Templates) ── */}
      <div
        data-odee-target="notes-quick-capture"
        className={`rounded-3xl border p-3 sm:p-4 transition-all duration-300 relative overflow-hidden${
          isNotebook ? ' nb-brass-corner' : ''
        }`}
        style={{
          background: 'var(--bg-card-solid)',
          borderColor: quickExpanded ? 'var(--accent-color)' : 'var(--border-card)',
          boxShadow: quickExpanded ? '0 10px 30px -10px var(--accent-glow)' : 'var(--card-shadow, none)',
        }}
      >
        <form onSubmit={handleQuickSubmit} className="space-y-2.5">
          <div
            className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:py-2 rounded-2xl border transition-all"
            style={{
              background: 'var(--bg-surface)',
              borderColor: quickExpanded ? 'color-mix(in srgb, var(--accent-color) 45%, transparent)' : 'var(--border-subtle)',
            }}
          >
            <input
              ref={quickTitleRef}
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              onFocus={() => setQuickExpanded(true)}
              placeholder={quickExpanded ? 'Note title…' : 'Take a quick note…'}
              className="flex-1 min-w-0 bg-transparent text-base sm:text-sm font-semibold outline-none py-1"
              style={{ color: 'var(--text-primary)' }}
            />

            <div data-odee-target="notes-templates" className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={startQuickChecklist}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl border text-[11px] font-bold transition-all hover:brightness-115 active:scale-95 cursor-pointer"
                style={{
                  background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-card-solid))',
                  borderColor: 'color-mix(in srgb, var(--accent-color) 32%, var(--border-subtle))',
                  color: 'var(--accent-color)',
                }}
                title="Start a checklist note"
              >
                <CheckSquare size={12} />
                <span className="hidden xs:inline">Checklist</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setTemplatesOpen((v) => !v);
                }}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl border text-[11px] font-bold transition-all hover:brightness-115 active:scale-95 cursor-pointer"
                style={{
                  background: templatesOpen ? 'var(--bg-card-solid)' : 'var(--bg-card)',
                  borderColor: templatesOpen ? 'var(--accent-color)' : 'var(--border-subtle)',
                  color: templatesOpen ? 'var(--accent-color)' : 'var(--text-muted)',
                }}
                title="1-Tap starter templates"
              >
                <Sparkles size={12} />
                <span className="hidden sm:inline">Templates</span>
              </button>
            </div>
          </div>

          {templatesOpen && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 animate-fade-in">
              <span className="text-[10px] font-bold uppercase tracking-wider shrink-0" style={{ color: 'var(--text-muted)' }}>
                Templates:
              </span>
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyQuickTemplate(tpl)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-semibold transition-all hover:brightness-125 active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Plus size={10} style={{ color: 'var(--accent-color)' }} />
                  <span>{tpl.label}</span>
                </button>
              ))}
            </div>
          )}

          {quickExpanded && (
            <div className="space-y-3 pt-1 animate-fade-in">
              <div className="relative">
                <textarea
                  ref={quickDescRef}
                  value={quickDesc}
                  onChange={(e) => setQuickDesc(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      handleQuickSubmit(e);
                      return;
                    }
                    handleChecklistEnter(e, quickDesc, setQuickDesc);
                  }}
                  placeholder="Write thoughts, bullets, or tap + Checkbox…"
                  rows={3}
                  className={`w-full rounded-2xl p-3 pb-11 text-base sm:text-sm outline-none border transition-all resize-none leading-relaxed${
                    isNotebook ? ' nb-ruled nb-hand' : ''
                  }`}
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => insertCheckboxAtCursor(quickDescRef.current, quickDesc, setQuickDesc)}
                  className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all hover:brightness-115 active:scale-95 cursor-pointer"
                  style={{
                    background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-card-solid))',
                    borderColor: 'color-mix(in srgb, var(--accent-color) 35%, var(--border-subtle))',
                    color: 'var(--accent-color)',
                  }}
                  title="Insert a 1-tap checkbox item"
                >
                  <CheckSquare size={11} /> + Checkbox
                </button>
              </div>

              {/* Category Squircle Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <span className="text-[10px] font-bold uppercase tracking-wider shrink-0" style={{ color: 'var(--text-muted)' }}>
                  Category:
                </span>
                {CATEGORY_SUGGESTIONS.map((cat) => {
                  const active = quickCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setQuickCategory(cat)}
                      className="px-2.5 py-1 rounded-xl text-xs font-semibold shrink-0 transition-all border cursor-pointer active:scale-95"
                      style={{
                        background: active ? 'var(--accent-color)' : 'var(--bg-surface)',
                        color: active ? '#fff' : 'var(--text-muted)',
                        borderColor: active ? 'var(--accent-color)' : 'var(--border-card)',
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Bottom bar: Squircle Color Swatches & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider hidden xs:inline" style={{ color: 'var(--text-muted)' }}>
                    Color:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {NOTE_COLORS.map((c) => {
                      const active = quickColor === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setQuickColor(c.id)}
                          className="w-6 h-6 rounded-lg transition-transform flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: c.hex,
                            transform: active ? 'scale(1.15)' : 'scale(1)',
                            boxShadow: active ? `0 0 10px ${c.hex}` : 'none',
                          }}
                          title={c.label}
                        >
                          {active && <Check size={12} className="text-white drop-shadow" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickExpanded(false);
                      setQuickTitle('');
                      setQuickDesc('');
                    }}
                    className="btn-glass px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={!quickTitle.trim() && !quickDesc.trim()}
                    className="btn-glass-primary rounded-xl px-4 py-1.5 text-xs font-bold disabled:opacity-40 shadow-sm cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* ── Compact Search, Filters & View Strip ─────────── */}
      <div data-odee-target="notes-command-strip" className="space-y-2.5 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          {/* Search Box */}
          <div className="relative flex-1 min-w-0">
            <Search
              size={14}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, categories, or #tags…"
              className="w-full rounded-xl py-2 pl-9 pr-8 text-base sm:text-sm outline-none border transition-all glass-card"
              style={{
                color: 'var(--text-primary)',
                borderColor: 'var(--border-card)',
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg transition-all hover:bg-[var(--bg-surface)] cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Collapsible Filters Toggle (Pinned, Sort, Tags) */}
          <button
            type="button"
            onClick={() => {
              if (playChime) playChime('pop');
              setFiltersOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0"
            style={
              filtersOpen || activeExtraFilterCount > 0
                ? {
                    background: 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-surface))',
                    borderColor: 'var(--accent-color)',
                    color: 'var(--accent-color)',
                  }
                : {
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }
            }
            title="Toggle sort, pinned, and tag filters"
          >
            <SlidersHorizontal size={13} />
            <span className="hidden xs:inline">Filters</span>
            {activeExtraFilterCount > 0 && (
              <span
                className="text-[10px] font-mono px-1.5 rounded-full"
                style={{
                  background: 'var(--accent-color)',
                  color: 'var(--accent-on-primary, #ffffff)',
                }}
              >
                {activeExtraFilterCount}
              </span>
            )}
          </button>

          {/* Grid vs List Layout Switcher */}
          <div
            ref={layoutToggleRef}
            className="relative inline-flex items-center p-1 gap-0.5 rounded-xl border shrink-0"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-card)',
            }}
          >
            <SlidingIndicator
              containerRef={layoutToggleRef}
              activeKey={layout}
              className="rounded-lg"
              style={{
                background: 'var(--bg-card-solid)',
                boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
              }}
            />
            <button
              type="button"
              data-slide-key="grid"
              onClick={() => {
                if (playChime) playChime('pop');
                setLayout('grid');
              }}
              aria-label="Grid view"
              className="relative z-10 p-1.5 rounded-lg transition-colors duration-200 active:scale-90 cursor-pointer"
              style={{
                color: layout === 'grid' ? 'var(--accent-color)' : 'var(--text-muted)',
              }}
            >
              <LayoutGrid size={13} />
            </button>
            <button
              type="button"
              data-slide-key="list"
              onClick={() => {
                if (playChime) playChime('pop');
                setLayout('list');
              }}
              aria-label="List view"
              className="relative z-10 p-1.5 rounded-lg transition-colors duration-200 active:scale-90 cursor-pointer"
              style={{
                color: layout === 'list' ? 'var(--accent-color)' : 'var(--text-muted)',
              }}
            >
              <Rows3 size={13} />
            </button>
          </div>
        </div>

        {/* Category Squircle Chips Track */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div
            ref={categoryTabsRef}
            className="relative flex items-center p-1 gap-1 rounded-xl border overflow-x-auto no-scrollbar max-w-full"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-card)',
            }}
          >
            <SlidingIndicator
              containerRef={categoryTabsRef}
              activeKey={category}
              observeKey={`${categories.join('|')}-${notes.length}`}
              className="rounded-lg"
              style={{
                background: 'var(--bg-card-solid)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              }}
            />
            {categories.map((c) => {
              const count = c === 'All' ? notes.length : notes.filter((n) => n.category === c).length;
              const active = category === c;
              return (
                <button
                  key={c}
                  data-slide-key={c}
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    setCategory(c);
                  }}
                  className="relative z-10 flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors duration-200 shrink-0 select-none cursor-pointer"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <span>{c}</span>
                  <span
                    className="text-[10px] font-mono px-1.5 py-0.2 rounded-lg transition-colors duration-200"
                    style={{
                      background: active ? 'var(--bg-surface)' : 'transparent',
                      color: active ? 'var(--accent-color)' : 'var(--text-muted)',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Secondary Filters Drawer (Pinned Only, Sort, #Tags) */}
        {filtersOpen && (
          <div
            className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl border animate-fade-in"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (playChime) playChime('pop');
                setPinnedOnly((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              style={
                pinnedOnly
                  ? {
                      background: 'rgba(251,191,36,0.18)',
                      borderColor: 'rgba(251,191,36,0.5)',
                      color: '#fbbf24',
                    }
                  : {
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }
              }
            >
              <Pin size={11} fill={pinnedOnly ? 'currentColor' : 'none'} />
              <span>Pinned only</span>
            </button>

            <button
              type="button"
              onClick={cycleSort}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all hover:brightness-115 active:scale-95 cursor-pointer whitespace-nowrap"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              title="Tap to change sort order"
            >
              <ArrowUpDown size={11} style={{ color: 'var(--accent-color)' }} />
              <span>Sort: {sortLabel}</span>
            </button>

            {allTags.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full py-0.5">
                <Tag size={11} className="shrink-0 opacity-70" style={{ color: 'var(--text-muted)' }} />
                {allTags.map((tag) => {
                  const isSelected = activeTag.toLowerCase() === tag.toLowerCase();
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        if (playChime) playChime('pop');
                        setActiveTag(isSelected ? '' : tag);
                      }}
                      className="px-2.5 py-1 min-h-[26px] rounded-lg border text-[10px] font-mono font-semibold transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
                      style={
                        isSelected
                          ? {
                              background: 'var(--accent-gradient)',
                              borderColor: 'transparent',
                              color: 'var(--accent-on-primary, #ffffff)',
                            }
                          : {
                              background: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-muted)',
                            }
                      }
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Active Tag Indicator Banner (so tags clicked on cards can always be cleared in 1 tap) */}
        {activeTag && (
          <div
            className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-xs"
            style={{
              background: 'color-mix(in srgb, var(--accent-color) 10%, var(--bg-surface))',
              borderColor: 'color-mix(in srgb, var(--accent-color) 32%, var(--border-subtle))',
              color: 'var(--text-primary)',
            }}
          >
            <span className="font-mono text-[11px] truncate">
              Filtering by tag <strong style={{ color: 'var(--accent-color)' }}>#{activeTag}</strong>
            </span>
            <button
              type="button"
              onClick={() => setActiveTag('')}
              className="text-[11px] font-bold hover:underline cursor-pointer shrink-0"
              style={{ color: 'var(--accent-color)' }}
            >
              Clear tag
            </button>
          </div>
        )}
      </div>

      {/* ── Notes Canvas (Pinned Spotlight + Organized Grid/List) ── */}
      {filtered.length === 0 ? (
        <Card className="p-8 sm:p-12 text-center" hover={false}>
          <EmptyState
            icon={StickyNote}
            title={notes.length === 0 ? 'No notes captured yet' : 'No matching notes found'}
            description={
              notes.length === 0
                ? 'Tap a 1-tap starter above or hit New note to capture thoughts, lists, and ideas.'
                : 'Try clearing your search query, category, or tag filters.'
            }
            actionLabel={notes.length === 0 ? 'Create first note' : 'Reset filters'}
            onAction={
              notes.length === 0
                ? openNew
                : () => {
                    setQuery('');
                    setCategory('All');
                    setPinnedOnly(false);
                    setActiveTag('');
                  }
            }
          />
        </Card>
      ) : splitPinnedSection ? (
        <div className="space-y-6">
          {/* Pinned Group */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <Pin size={13} className="text-amber-400" fill="currentColor" />
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                  Pinned
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg" style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
                {pinnedList.length}
              </span>
            </div>

            <div data-odee-target="notes-grid" className={layout === 'list' ? 'space-y-2.5' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
              {pinnedList.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  layout={layout}
                  onEdit={openEdit}
                  onDelete={handleSoftDelete}
                  onTogglePin={togglePinNote}
                  onToggleChecklist={handleToggleChecklistOnCard}
                  onAddChecklistItem={handleAddChecklistItemOnCard}
                  onDuplicate={handleDuplicateNote}
                  onSendToTasks={handleSendToTasks}
                  onTagClick={(t) => setActiveTag((cur) => (cur === t ? '' : t))}
                  isNotebook={isNotebook}
                />
              ))}
            </div>
          </div>

          {/* All Other Notes Group */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <FileText size={13} style={{ color: 'var(--accent-color)' }} />
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                  Other Notes
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg" style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
                {regularList.length}
              </span>
            </div>

            <div className={layout === 'list' ? 'space-y-2.5' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
              {regularList.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  layout={layout}
                  onEdit={openEdit}
                  onDelete={handleSoftDelete}
                  onTogglePin={togglePinNote}
                  onToggleChecklist={handleToggleChecklistOnCard}
                  onAddChecklistItem={handleAddChecklistItemOnCard}
                  onDuplicate={handleDuplicateNote}
                  onSendToTasks={handleSendToTasks}
                  onTagClick={(t) => setActiveTag((cur) => (cur === t ? '' : t))}
                  isNotebook={isNotebook}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div data-odee-target="notes-grid" className={layout === 'list' ? 'space-y-2.5' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
          {filtered.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              layout={layout}
              onEdit={openEdit}
              onDelete={handleSoftDelete}
              onTogglePin={togglePinNote}
              onToggleChecklist={handleToggleChecklistOnCard}
              onAddChecklistItem={handleAddChecklistItemOnCard}
              onDuplicate={handleDuplicateNote}
              onSendToTasks={handleSendToTasks}
              onTagClick={(t) => setActiveTag((cur) => (cur === t ? '' : t))}
              isNotebook={isNotebook}
            />
          ))}
        </div>
      )}

      {/* ── Enhanced Note Modal (Auto-Save + Write / Preview + Send to Tasks) ── */}
      <Modal
        open={modalOpen}
        onClose={closeNoteModal}
        title={editing ? 'Edit note' : 'New note'}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Note Title + Pin Switch */}
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label
                className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Note Title
              </label>
              <input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Give your note a title…"
                className="w-full rounded-xl px-3.5 py-2.5 text-base sm:text-sm font-semibold outline-none border transition-all"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {editing && (
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, pinned: !f.pinned }))}
                className={`h-[42px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0 ${
                  form.pinned ? 'text-amber-600 dark:text-amber-400' : ''
                }`}
                style={
                  form.pinned
                    ? {
                        background: 'rgba(245,158,11,0.16)',
                        borderColor: 'rgba(245,158,11,0.48)',
                      }
                    : {
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-card)',
                        color: 'var(--text-muted)',
                      }
                }
                title={form.pinned ? 'Unpin note' : 'Pin note'}
              >
                <Pin size={13} fill={form.pinned ? 'currentColor' : 'none'} />
                <span className="hidden sm:inline">{form.pinned ? 'Pinned' : 'Pin'}</span>
              </button>
            )}
          </div>

          {/* Toolbar: Write / Preview + Markdown Formatting */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div
                ref={modalTabRef}
                className="relative inline-flex items-center p-0.5 gap-0.5 rounded-xl border"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <SlidingIndicator
                  containerRef={modalTabRef}
                  activeKey={modalTab}
                  observeKey={modalOpen}
                  className="rounded-lg"
                  style={{
                    background: 'var(--bg-card-solid)',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
                  }}
                />
                <button
                  type="button"
                  data-slide-key="write"
                  onClick={() => setModalTab('write')}
                  className="relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors duration-200 cursor-pointer"
                  style={{
                    color: modalTab === 'write' ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <PenLine size={11} /> Write
                </button>
                <button
                  type="button"
                  data-slide-key="preview"
                  onClick={() => setModalTab('preview')}
                  className="relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors duration-200 cursor-pointer"
                  style={{
                    color: modalTab === 'preview' ? 'var(--accent-color)' : 'var(--text-muted)',
                  }}
                >
                  <Eye size={11} /> Preview
                </button>
              </div>

              {modalTab === 'write' && (
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => insertFormatting('**', '**')}
                    className="p-1.5 rounded-lg border text-xs font-bold transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                    title="Bold (**text**)"
                  >
                    <Bold size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('*', '*')}
                    className="p-1.5 rounded-lg border text-xs transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                    title="Italic (*text*)"
                  >
                    <Italic size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n## ')}
                    className="p-1.5 rounded-lg border text-xs transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                    title="Heading (## )"
                  >
                    <Heading2 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n- ')}
                    className="p-1.5 rounded-lg border text-xs transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                    title="Bullet List (- item)"
                  >
                    <List size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertCheckboxAtCursor(
                        document.getElementById('note-modal-description'),
                        form.description,
                        (val) => setForm((f) => ({ ...f, description: val }))
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all hover:brightness-115 active:scale-95 cursor-pointer"
                    style={{
                      background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))',
                      borderColor: 'color-mix(in srgb, var(--accent-color) 35%, var(--border-subtle))',
                      color: 'var(--accent-color)',
                    }}
                    title="Insert a checkbox item directly"
                  >
                    <CheckSquare size={12} />
                    <span>+ Checkbox</span>
                  </button>
                  <span className="text-[10px] font-mono ml-1 hidden xs:inline" style={{ color: 'var(--text-muted)' }}>
                    {wordCount}w · {form.description.length}c
                  </span>
                </div>
              )}
            </div>

            {modalTab === 'write' ? (
              <textarea
                id="note-modal-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                onKeyDown={(e) =>
                  handleChecklistEnter(e, form.description, (val) =>
                    setForm((f) => ({ ...f, description: val }))
                  )
                }
                rows={5}
                placeholder="Write notes, thoughts, or tap + Checkbox…"
                className="w-full rounded-2xl p-3.5 text-base sm:text-sm outline-none border transition-all resize-y min-h-[115px] max-h-[260px] custom-scrollbar leading-relaxed"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              />
            ) : (
              <div
                className="w-full rounded-2xl p-3.5 text-xs sm:text-sm border min-h-[115px] max-h-[260px] overflow-y-auto custom-scrollbar space-y-1.5 leading-relaxed break-words"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-secondary)',
                }}
              >
                {!form.description.trim() ? (
                  <p className="italic opacity-50">Nothing to preview yet…</p>
                ) : (
                  form.description.split('\n').map((line, i) => {
                    const renderInline = (str) =>
                      str.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, idx) => {
                        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                          return <strong key={idx} style={{ color: 'var(--text-primary)' }}>{part.slice(2, -2)}</strong>;
                        }
                        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
                          return <em key={idx}>{part.slice(1, -1)}</em>;
                        }
                        return part;
                      });

                    const chk = line.match(/^\s*[-*]\s\[( |x|X)\]\s*(.*)$/);
                    if (chk) {
                      const done = chk[1].toLowerCase() === 'x';
                      return (
                        <div key={i} className="flex items-start gap-2">
                          <span className={done ? 'text-emerald-600 dark:text-emerald-400' : ''} style={!done ? { color: 'var(--accent-color)' } : undefined}>
                            {done ? '☑' : '☐'}
                          </span>
                          <span className={done ? 'line-through opacity-50' : ''}>{renderInline(chk[2])}</span>
                        </div>
                      );
                    }
                    if (line.startsWith('## ')) {
                      return (
                        <h4 key={i} className="font-display font-bold text-sm pt-1" style={{ color: 'var(--text-primary)' }}>
                          {renderInline(line.slice(3))}
                        </h4>
                      );
                    }
                    if (/^\s*[-*]\s+/.test(line)) {
                      return (
                        <div key={i} className="flex items-start gap-2 pl-1">
                          <span className="opacity-60">•</span>
                          <span>{renderInline(line.replace(/^\s*[-*]\s+/, ''))}</span>
                        </div>
                      );
                    }
                    return <p key={i}>{line ? renderInline(line) : '\u00A0'}</p>;
                  })
                )}
              </div>
            )}
          </div>

          {/* Category & Tags with Quick Squircle Chips */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Category
              </label>
              <input
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g., Personal, Work, Ideas..."
                className="w-full rounded-xl px-3.5 py-2 text-base sm:text-sm outline-none border transition-all mb-1.5"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              />
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, category: cat }))}
                    className="text-[10px] font-semibold px-2.5 py-1 min-h-[28px] rounded-lg border transition-all shrink-0 cursor-pointer"
                    style={{
                      background: form.category === cat ? 'var(--accent-color)' : 'var(--bg-surface)',
                      borderColor: form.category === cat ? 'var(--accent-color)' : 'var(--border-subtle)',
                      color: form.category === cat ? 'var(--accent-on-primary, #ffffff)' : 'var(--text-muted)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Tags (comma-separated)
              </label>
              <input
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                placeholder="e.g., AI, study, urgent"
                className="w-full rounded-xl px-3.5 py-2 text-base sm:text-sm outline-none border transition-all"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              />
              <p className="text-[10px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
                Tags become 1-tap filter chips on the board
              </p>
            </div>
          </div>

          {/* Color Swatches */}
          <div>
            <label
              className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Card Accent Theme
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {NOTE_COLORS.map((c) => {
                const active = form.color === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color: c.id }))}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all duration-200 cursor-pointer"
                    style={{
                      background: active ? `${c.hex}25` : 'var(--bg-surface)',
                      borderColor: active ? c.hex : 'var(--border-subtle)',
                      boxShadow: active ? `0 0 14px ${c.hex}55` : 'none',
                    }}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-lg shadow-sm"
                      style={{ background: c.hex }}
                    />
                    <span
                      className="text-xs font-semibold"
                      style={{ color: active ? 'var(--text-primary)' : 'var(--text-muted)' }}
                    >
                      {c.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modal Actions */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-3"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            {editing ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDeleteFromModal}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 min-h-[36px] text-xs font-semibold transition-all hover:brightness-110 cursor-pointer shrink-0 whitespace-nowrap text-rose-600 dark:text-rose-400"
                  style={{
                    background: 'rgba(244,63,94,0.12)',
                    border: '1px solid rgba(244,63,94,0.32)',
                  }}
                >
                  <Trash2 size={13} /> Delete
                </button>
                <button
                  type="button"
                  onClick={() => handleSendToTasks(form)}
                  className="btn-glass flex items-center gap-1.5 rounded-xl px-3 py-2 min-h-[36px] text-xs font-semibold transition-all hover:brightness-110 cursor-pointer shrink-0 whitespace-nowrap"
                  style={{ color: 'var(--accent-color)' }}
                >
                  <Send size={12} /> Send to Tasks
                </button>
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2 ml-auto shrink-0">
              {editing ? (
                <>
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded-lg"
                    style={{ color: saveState === 'saved' ? 'var(--accent-color)' : 'var(--text-muted)' }}
                  >
                    {saveState === 'saving' ? (
                      'Saving…'
                    ) : (
                      <>
                        <Check size={11} /> Saved
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={closeNoteModal}
                    className="btn-glass-primary rounded-xl px-5 py-2 min-h-[36px] text-xs font-bold shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    Done
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-glass rounded-xl px-4 py-2 min-h-[36px] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-glass-primary rounded-xl px-5 py-2 min-h-[36px] text-xs font-bold shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    Add note
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* ── Undo Delete & Sent to Tasks Floating Toast ─────────── */}
      {toast && (
        <div
          key={toast.id}
          className="fixed bottom-20 md:bottom-24 inset-x-0 mx-auto w-fit max-w-[calc(100vw-24px)] z-[1100] animate-fade-in"
        >
          <div
            className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-2xl text-xs font-semibold"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
            }}
          >
            <span>{toast.message}</span>
            {toast.kind === 'deleted' && toast.noteSnapshot && (
              <button
                type="button"
                onClick={handleUndoDelete}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-transform active:scale-95"
                style={{
                  background: 'var(--accent-gradient)',
                  color: 'var(--accent-on-primary, #ffffff)',
                }}
              >
                <RotateCcw size={11} /> Undo
              </button>
            )}
            {toast.kind === 'task' && (
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  navigate('/tasks');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-transform active:scale-95"
                style={{
                  background: 'var(--accent-gradient)',
                  color: 'var(--accent-on-primary, #ffffff)',
                }}
              >
                View Tasks
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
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

export function LabeledInput({ label, value, onChange, placeholder = '', type = 'text', required = false, ...rest }) {
  return (
    <div>
      {label && (
        <label
          className="block text-[10px] font-bold uppercase tracking-[0.1em] mb-1.5"
          style={{ color: 'var(--text-muted)' }}
        >
          {label}
        </label>
      )}
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl px-3.5 py-2.5 text-base sm:text-sm outline-none border transition-all"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-card)',
          color: 'var(--text-primary)',
        }}
        {...rest}
      />
    </div>
  );
}
