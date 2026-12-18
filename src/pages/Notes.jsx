import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  StickyNote,
  X,
  Pin,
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
  ChevronDown,
  FolderOpen,
  Send,
  RotateCcw,
  ListChecks,
  Share2,
  ArrowLeft,
  MoreVertical,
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
  { id: 'cyan', label: 'Cyan', hex: '#38bdf8' },
  { id: 'green', label: 'Emerald', hex: '#34d399' },
  { id: 'amber', label: 'Amber', hex: '#fbbf24' },
  { id: 'rose', label: 'Rose', hex: '#fb7185' },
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
  const [folderMenuOpen, setFolderMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  // HyperOS Multi-Select Mode
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [moveFolderOpen, setMoveFolderOpen] = useState(false);

  // Editor Modal / Mobile Full-Page State
  const [isMobileScreen, setIsMobileScreen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('write'); // 'write' | 'preview'
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const [mobileFolderMenuOpen, setMobileFolderMenuOpen] = useState(false);
  const [mobileEditorMoreOpen, setMobileEditorMoreOpen] = useState(false);
  const lastSavedSnapshotRef = useRef('');
  const autoSaveTimerRef = useRef(null);

  // Toast State (Undo Delete + Sent to Tasks)
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const location = useLocation();
  const routeTimerRef = useRef(null);
  const layoutToggleRef = useRef(null);
  const modalTabRef = useRef(null);
  const folderMenuRef = useRef(null);
  const sortMenuRef = useRef(null);
  const moveFolderRef = useRef(null);
  const mobileFolderMenuRef = useRef(null);
  const mobileEditorMoreRef = useRef(null);
  const modalTitleRef = useRef(null);
  const modalDescRef = useRef(null);
  const closeNoteModalRef = useRef(() => {});

  useEffect(() => {
    const onResize = () => setIsMobileScreen(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      clearTimeout(toastTimerRef.current);
      clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!folderMenuOpen && !sortMenuOpen && !moveFolderOpen && !mobileFolderMenuOpen && !mobileEditorMoreOpen) return;
    function onPointerDown(e) {
      if (folderMenuOpen && folderMenuRef.current && !folderMenuRef.current.contains(e.target)) {
        setFolderMenuOpen(false);
      }
      if (sortMenuOpen && sortMenuRef.current && !sortMenuRef.current.contains(e.target)) {
        setSortMenuOpen(false);
      }
      if (moveFolderOpen && moveFolderRef.current && !moveFolderRef.current.contains(e.target)) {
        setMoveFolderOpen(false);
      }
      if (mobileFolderMenuOpen && mobileFolderMenuRef.current && !mobileFolderMenuRef.current.contains(e.target)) {
        setMobileFolderMenuOpen(false);
      }
      if (mobileEditorMoreOpen && mobileEditorMoreRef.current && !mobileEditorMoreRef.current.contains(e.target)) {
        setMobileEditorMoreOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [folderMenuOpen, sortMenuOpen, moveFolderOpen, mobileFolderMenuOpen, mobileEditorMoreOpen]);

  useEffect(() => {
    if (location.state?.createNote) {
      const prefill = location.state?.prefillTitle || '';
      window.history.replaceState({}, '');
      setEditing(null);
      setModalTab('write');
      setSaveState('idle');
      lastSavedSnapshotRef.current = '';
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

  function makeNoteSnapshot(note) {
    return {
      title: note.title || 'Untitled Note',
      description: note.description || '',
      category: note.category || 'Personal',
      tags: Array.isArray(note.tags) ? [...note.tags] : [],
      color: note.color || 'violet',
      pinned: Boolean(note.pinned),
    };
  }

  function handleSoftDelete(note) {
    if (!note?.id) return;
    const snapshot = makeNoteSnapshot(note);
    if (playChime) playChime('warning');
    deleteNote(note.id);
    showToast({ kind: 'deleted', message: 'Note deleted', noteSnapshots: [snapshot] }, 5000);
  }

  function handleUndoDelete() {
    if (!toast?.noteSnapshots?.length) return;
    const snaps = toast.noteSnapshots;
    clearTimeout(toastTimerRef.current);
    setToast(null);
    snaps.forEach((snap) => addNote(snap));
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

  function formatNoteShareText(noteLike) {
    const title = (noteLike?.title || '').trim() || 'Shared Note';
    const rawBody = (noteLike?.description || '').trim();
    if (!rawBody) return { title, text: title };
    const cleanBody = rawBody
      .split('\n')
      .map((line) => {
        const chk = line.match(/^\s*[-*]\s\[( |x|X)\]\s*(.*)$/);
        if (chk) {
          const mark = chk[1].toLowerCase() === 'x' ? '☑' : '☐';
          return `${mark} ${chk[2]}`;
        }
        return line.replace(/^##\s+/, '').replace(/\*\*([^*]+)\*\*/g, '$1');
      })
      .join('\n');
    return { title, text: `${title}\n\n${cleanBody}` };
  }

  async function handleShareNote(noteLike) {
    if (playChime) playChime('pop');
    const { title, text } = formatNoteShareText(noteLike);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    // Fallback when native Web Share API is unavailable (e.g. desktop browsers)
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard unavailable');
      }
      if (playChime) playChime('success');
      showToast({ kind: 'share', message: 'Copied note text to share!' }, 3000);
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
        showToast({ kind: 'share', message: 'Copied note text to share!' }, 3000);
      } catch {}
    }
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
    const textarea = modalDescRef.current;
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

  function openNew(presetForm = null) {
    if (playChime) playChime('pop');
    const nextCat = category !== 'All' ? category : 'Personal';
    setEditing(null);
    setModalTab('write');
    setSaveState('idle');
    setMobileFolderMenuOpen(false);
    setMobileEditorMoreOpen(false);
    lastSavedSnapshotRef.current = '';
    setForm(presetForm ? { ...emptyForm, category: nextCat, ...presetForm } : { ...emptyForm, category: nextCat });
    setModalOpen(true);
    setTimeout(() => {
      if (presetForm?.description) {
        modalDescRef.current?.focus();
      } else {
        modalTitleRef.current?.focus();
      }
    }, 60);
  }

  function openNewChecklist() {
    openNew({
      title: '',
      description: '- [ ] ',
      color: 'green',
    });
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
    setMobileFolderMenuOpen(false);
    setMobileEditorMoreOpen(false);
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
    setMobileFolderMenuOpen(false);
    setMobileEditorMoreOpen(false);
    setModalOpen(false);
  }

  useEffect(() => {
    closeNoteModalRef.current = closeNoteModal;
  });

  useEffect(() => {
    if (!modalOpen || !isMobileScreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKey(e) {
      if (e.key === 'Escape') {
        if (mobileFolderMenuOpen) {
          setMobileFolderMenuOpen(false);
          return;
        }
        if (mobileEditorMoreOpen) {
          setMobileEditorMoreOpen(false);
          return;
        }
        closeNoteModalRef.current?.();
      }
    }
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey, true);
    };
  }, [modalOpen, isMobileScreen, mobileFolderMenuOpen, mobileEditorMoreOpen]);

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
    setMobileFolderMenuOpen(false);
    setMobileEditorMoreOpen(false);
    setModalOpen(false);
  }

  function handleDeleteFromModal() {
    if (!editing) return;
    clearTimeout(autoSaveTimerRef.current);
    const target = editing;
    setMobileFolderMenuOpen(false);
    setMobileEditorMoreOpen(false);
    setModalOpen(false);
    handleSoftDelete(target);
  }

  function applyTemplateInModal(tpl) {
    if (playChime) playChime('pop');
    setForm((f) => ({
      ...f,
      title: tpl.title,
      description: tpl.body,
      category: tpl.category,
      color: tpl.color,
    }));
    setTimeout(() => modalDescRef.current?.focus(), 40);
  }

  // Multi-select actions (HyperOS Notes batch tools)
  function toggleSelectNote(id) {
    if (playChime) playChime('pop');
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function enterSelectModeWith(note) {
    if (playChime) playChime('pop');
    setSelectMode(true);
    setSelectedIds(note?.id ? [note.id] : []);
    setMoveFolderOpen(false);
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelectedIds([]);
    setMoveFolderOpen(false);
  }

  function handleSelectAllToggle() {
    if (playChime) playChime('pop');
    const visibleIds = filtered.map((n) => n.id);
    const allPicked = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allPicked ? [] : visibleIds);
  }

  async function handleBulkPin() {
    if (selectedIds.length === 0) return;
    const selectedNotes = notes.filter((n) => selectedIds.includes(n.id));
    const shouldPin = selectedNotes.some((n) => !n.pinned);
    await Promise.all(selectedNotes.map((n) => updateNote(n.id, { pinned: shouldPin })));
    if (playChime) playChime('success');
    exitSelectMode();
  }

  async function handleBulkMoveFolder(targetFolder) {
    if (selectedIds.length === 0) return;
    await Promise.all(selectedIds.map((id) => updateNote(id, { category: targetFolder })));
    if (playChime) playChime('success');
    exitSelectMode();
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    const selectedNotes = notes.filter((n) => selectedIds.includes(n.id));
    const snapshots = selectedNotes.map(makeNoteSnapshot);
    if (playChime) playChime('warning');
    await Promise.all(selectedNotes.map((n) => deleteNote(n.id)));
    exitSelectMode();
    showToast(
      {
        kind: 'deleted',
        message: `${snapshots.length} ${snapshots.length === 1 ? 'note' : 'notes'} deleted`,
        noteSnapshots: snapshots,
      },
      5500
    );
  }

  const sortLabel = sortBy === 'newest' ? 'Newest' : sortBy === 'title' ? 'A–Z' : 'Oldest';

  const wordCount = useMemo(() => {
    const trimmed = form.description.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [form.description]);

  const activeFolderLabel = pinnedOnly
    ? 'Pinned'
    : category === 'All'
    ? 'All notes'
    : category;

  const masonryClass =
    layout === 'list'
      ? 'space-y-2.5'
      : 'columns-1 min-[360px]:columns-2 md:columns-3 xl:columns-4 gap-2.5 sm:gap-4 [&>*]:mb-2.5 sm:[&>*]:mb-4';

  const visibleFolderOptions = Array.from(new Set([...CATEGORY_SUGGESTIONS, ...categories.filter((c) => c !== 'All')]));
  const activeColorMeta = NOTE_COLORS.find((c) => c.id === form.color) || NOTE_COLORS[0];

  const renderMarkdownPreview = () => (
    !form.description.trim() ? (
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
    )
  );

  const renderFormatToolbar = (compact = false) => (
    <div className={`flex items-center gap-1.5 ${compact ? 'overflow-x-auto no-scrollbar w-full' : 'flex-wrap'}`}>
      <button
        type="button"
        onClick={() =>
          insertCheckboxAtCursor(
            modalDescRef.current,
            form.description,
            (val) => setForm((f) => ({ ...f, description: val }))
          )
        }
        className={`inline-flex items-center gap-1 rounded-xl border text-[11px] font-bold transition-all hover:brightness-115 active:scale-95 cursor-pointer shrink-0 ${
          compact ? 'px-3 py-2' : 'px-2.5 py-1.5'
        }`}
        style={{
          background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))',
          borderColor: 'color-mix(in srgb, var(--accent-color) 35%, var(--border-subtle))',
          color: 'var(--accent-color)',
        }}
        title="Insert checkbox item"
      >
        <CheckSquare size={compact ? 14 : 12} />
        <span>+ Checkbox</span>
      </button>
      <button
        type="button"
        onClick={() => insertFormatting('**', '**')}
        className={`rounded-xl border text-xs font-bold transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shrink-0 ${
          compact ? 'p-2' : 'p-1.5'
        }`}
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        title="Bold"
      >
        <Bold size={compact ? 14 : 12} />
      </button>
      <button
        type="button"
        onClick={() => insertFormatting('*', '*')}
        className={`rounded-xl border text-xs transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shrink-0 ${
          compact ? 'p-2' : 'p-1.5'
        }`}
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        title="Italic"
      >
        <Italic size={compact ? 14 : 12} />
      </button>
      <button
        type="button"
        onClick={() => insertFormatting('\n## ')}
        className={`rounded-xl border text-xs transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shrink-0 ${
          compact ? 'p-2' : 'p-1.5'
        }`}
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        title="Heading"
      >
        <Heading2 size={compact ? 14 : 12} />
      </button>
      <button
        type="button"
        onClick={() => insertFormatting('\n- ')}
        className={`rounded-xl border text-xs transition-all hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shrink-0 ${
          compact ? 'p-2' : 'p-1.5'
        }`}
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        title="Bullet list"
      >
        <List size={compact ? 14 : 12} />
      </button>
    </div>
  );

  return (
    <div className="w-full min-w-0 space-y-3.5 sm:space-y-4 animate-fade-up max-w-7xl mx-auto pb-24 sm:pb-20">
      {/* ── HyperOS Notes Top Bar: Folder Dropdown + Quick View/Select Controls ── */}
      <div data-odee-target="notes-command-strip" className="relative z-30 space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          {selectMode ? (
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={exitSelectMode}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-2xl border text-xs font-bold cursor-pointer active:scale-95 transition-all"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              >
                <X size={14} />
                <span>Cancel</span>
              </button>
              <span className="font-display text-sm sm:text-base font-extrabold truncate" style={{ color: 'var(--text-primary)' }}>
                {selectedIds.length} selected
              </span>
            </div>
          ) : (
            /* Folder Dropdown Selector (HyperOS Style) */
            <div className="relative min-w-0 flex-1" ref={folderMenuRef}>
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setFolderMenuOpen((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 sm:gap-2 py-1 pr-1.5 sm:pr-2 rounded-2xl transition-all active:scale-95 cursor-pointer group min-w-0 max-w-full"
              >
                <span
                  className="h-8 w-8 sm:h-9 sm:w-9 rounded-2xl border flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--accent-color)',
                  }}
                >
                  <StickyNote size={15} strokeWidth={2.2} />
                </span>
                <span className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                  <span
                    className={`font-display text-lg sm:text-2xl font-extrabold tracking-tight truncate${
                      isNotebook ? ' nb-hand text-xl sm:text-3xl' : ''
                    }`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {activeFolderLabel}
                  </span>
                  <span
                    className="text-[10.5px] sm:text-[11px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded-xl border shrink-0"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    {filtered.length}
                  </span>
                  <ChevronDown
                    size={15}
                    className={`shrink-0 transition-transform duration-200 ${folderMenuOpen ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--text-muted)' }}
                  />
                </span>
              </button>

              {folderMenuOpen && (
                <div
                  className="absolute left-0 top-full mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-3xl border p-2 shadow-2xl space-y-1 z-40 animate-menu-pop"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-card)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                  }}
                >
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Folders
                  </div>
                  {categories.map((c) => {
                    const count = c === 'All' ? notes.length : notes.filter((n) => n.category === c).length;
                    const active = !pinnedOnly && category === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          setPinnedOnly(false);
                          setCategory(c);
                          setFolderMenuOpen(false);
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
                          <FolderOpen size={13} className="shrink-0 opacity-75" />
                          <span className="truncate">{c === 'All' ? 'All notes' : c}</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-75 shrink-0">{count}</span>
                      </button>
                    );
                  })}

                  {pinnedCount > 0 && (
                    <>
                      <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
                      <button
                        type="button"
                        onClick={() => {
                          if (playChime) playChime('pop');
                          setCategory('All');
                          setPinnedOnly((v) => !v);
                          setFolderMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl text-xs font-semibold transition-all cursor-pointer"
                        style={
                          pinnedOnly
                            ? {
                                background: 'rgba(251,191,36,0.16)',
                                color: '#fbbf24',
                              }
                            : {
                                background: 'transparent',
                                color: 'var(--text-primary)',
                              }
                        }
                      >
                        <span className="flex items-center gap-2">
                          <Pin size={13} fill={pinnedOnly ? 'currentColor' : 'none'} className="text-amber-400" />
                          <span>Pinned notes</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-75">{pinnedCount}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Top-Right Compact Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {selectMode ? (
              <button
                type="button"
                onClick={handleSelectAllToggle}
                className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-2xl border text-xs font-bold cursor-pointer active:scale-95 transition-all"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--accent-color)',
                }}
              >
                <ListChecks size={14} />
                <span>{filtered.length > 0 && filtered.every((n) => selectedIds.includes(n.id)) ? 'Deselect' : 'All'}</span>
              </button>
            ) : (
              <>
                <div className="relative" ref={sortMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      if (playChime) playChime('pop');
                      setSortMenuOpen((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2 sm:px-3 rounded-2xl border text-xs font-bold transition-all hover:brightness-110 active:scale-95 cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: sortMenuOpen ? 'var(--accent-color)' : 'var(--border-card)',
                      color: 'var(--text-primary)',
                    }}
                    title={`Sort: ${sortLabel}`}
                  >
                    <ArrowUpDown size={13} style={{ color: 'var(--accent-color)' }} />
                    <span className="hidden sm:inline">{sortLabel}</span>
                    <ChevronDown
                      size={12}
                      className={`hidden sm:inline transition-transform duration-200 ${sortMenuOpen ? 'rotate-180' : ''}`}
                      style={{ color: 'var(--text-muted)' }}
                    />
                  </button>

                  {sortMenuOpen && (
                    <div
                      className="absolute right-0 top-full mt-2 w-48 max-w-[calc(100vw-2rem)] rounded-3xl border p-2 shadow-2xl space-y-0.5 z-40 animate-menu-pop"
                      style={{
                        background: 'var(--bg-card-solid)',
                        borderColor: 'var(--border-card)',
                        backdropFilter: 'blur(16px)',
                        WebkitBackdropFilter: 'blur(16px)',
                      }}
                    >
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        Sort by
                      </div>
                      {[
                        { id: 'newest', label: 'Newest first' },
                        { id: 'title', label: 'Title A–Z' },
                        { id: 'oldest', label: 'Oldest first' },
                      ].map((opt) => {
                        const active = sortBy === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              if (playChime) playChime('pop');
                              setSortBy(opt.id);
                              setSortMenuOpen(false);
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
                              <ArrowUpDown size={12} className="shrink-0 opacity-75" />
                              <span className="truncate">{opt.label}</span>
                            </span>
                            {active && <Check size={12} className="shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Grid vs List Layout Switcher */}
                <div
                  ref={layoutToggleRef}
                  className="relative inline-flex items-center p-0.5 sm:p-1 gap-0.5 h-8 sm:h-9 rounded-2xl border shrink-0"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                  }}
                >
                  <SlidingIndicator
                    containerRef={layoutToggleRef}
                    activeKey={layout}
                    className="rounded-xl"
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
                    aria-label="Masonry grid view"
                    className="relative z-10 p-1.5 rounded-xl transition-colors duration-200 cursor-pointer"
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
                    className="relative z-10 p-1.5 rounded-xl transition-colors duration-200 cursor-pointer"
                    style={{
                      color: layout === 'list' ? 'var(--accent-color)' : 'var(--text-muted)',
                    }}
                  >
                    <Rows3 size={13} />
                  </button>
                </div>

                {notes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => enterSelectModeWith(null)}
                    className="inline-flex items-center gap-1 h-8 sm:h-9 px-2 sm:px-3 rounded-2xl border text-xs font-bold transition-all hover:brightness-110 active:scale-95 cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-card)',
                      color: 'var(--text-muted)',
                    }}
                    title="Select multiple notes"
                  >
                    <CheckSquare size={13} />
                    <span className="hidden sm:inline">Select</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Docked Bulk Actions Bar (Select Mode) OR Search + Quick Create Row */}
        {selectMode ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-3.5 py-2 rounded-3xl border glass-card"
            style={{ borderColor: 'var(--border-card)' }}
          >
            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleBulkPin}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl text-xs font-bold transition-all hover:bg-[var(--bg-surface)] disabled:opacity-40 cursor-pointer active:scale-95"
                style={{ color: 'var(--text-primary)' }}
              >
                <Pin size={13} style={{ color: 'var(--accent-color)' }} />
                <span>Pin</span>
              </button>

              <div className="relative" ref={moveFolderRef}>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => setMoveFolderOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl text-xs font-bold transition-all hover:bg-[var(--bg-surface)] disabled:opacity-40 cursor-pointer active:scale-95"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <FolderOpen size={13} style={{ color: 'var(--accent-color)' }} />
                  <span>Move</span>
                </button>

                {moveFolderOpen && (
                  <div
                    className="absolute top-full left-0 sm:left-1/2 sm:-translate-x-1/2 mt-2 w-44 max-w-[calc(100vw-2rem)] rounded-3xl border p-2 shadow-2xl space-y-0.5 z-50 animate-menu-pop"
                    style={{
                      background: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-card)',
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                    }}
                  >
                    {visibleFolderOptions.map((folder) => (
                      <button
                        key={folder}
                        type="button"
                        onClick={() => handleBulkMoveFolder(folder)}
                        className="w-full text-left px-3 py-2 rounded-2xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {folder}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl text-xs font-bold transition-all hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer active:scale-95 text-rose-600 dark:text-rose-400"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            </div>

            <span className="hidden sm:inline text-[11px] font-medium px-1" style={{ color: 'var(--text-muted)' }}>
              {selectedIds.length === 0 ? 'Tap notes to select' : `${selectedIds.length} ready`}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            {/* Soft Pill Search Bar (HyperOS Signature) */}
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes…"
                className="w-full h-[42px] rounded-2xl sm:rounded-full pl-9 sm:pl-10 pr-8 text-sm outline-none border transition-all"
                style={{
                  background: 'var(--bg-card-solid)',
                  color: 'var(--text-primary)',
                  borderColor: 'var(--border-card)',
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full transition-all hover:bg-[var(--bg-surface)] cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Docked Quick Checklist + New Note Buttons (no page overlay) */}
            <div
              data-odee-target="notes-quick-capture"
              className="flex items-center gap-1.5 sm:gap-2 shrink-0"
            >
              <button
                type="button"
                data-odee-target="notes-templates"
                onClick={openNewChecklist}
                aria-label="New checklist note"
                title="Quick checklist"
                className="h-[42px] px-3 rounded-2xl border flex items-center gap-1.5 text-xs font-bold shadow-xs transition-all hover:brightness-105 active:scale-95 cursor-pointer shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              >
                <CheckSquare size={15} style={{ color: 'var(--accent-color)' }} />
                <span className="hidden sm:inline">Checklist</span>
              </button>

              <button
                type="button"
                onClick={() => openNew()}
                aria-label="Create new note"
                title="New note"
                className="btn-glass-primary h-[42px] px-3 sm:px-4 rounded-2xl flex items-center gap-1.5 text-xs font-bold shadow-md transition-transform active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Plus size={15} strokeWidth={2.5} />
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">New note</span>
              </button>
            </div>
          </div>
        )}

        {/* Active Filter Pill Banner (Only visible if filtering by #tag or Pinned) */}
        {(activeTag || pinnedOnly) && (
          <div className="flex flex-wrap items-center gap-2">
            {pinnedOnly && (
              <button
                type="button"
                onClick={() => setPinnedOnly(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer active:scale-95"
                style={{
                  background: 'rgba(251,191,36,0.16)',
                  borderColor: 'rgba(251,191,36,0.45)',
                  color: '#fbbf24',
                }}
              >
                <Pin size={10} fill="currentColor" />
                <span>Pinned only</span>
                <X size={11} />
              </button>
            )}
            {activeTag && (
              <button
                type="button"
                onClick={() => setActiveTag('')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-mono font-bold cursor-pointer active:scale-95"
                style={{
                  background: 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-surface))',
                  borderColor: 'var(--accent-color)',
                  color: 'var(--accent-color)',
                }}
              >
                <span>#{activeTag}</span>
                <X size={11} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── HyperOS Masonry Grid / Clean List Canvas ── */}
      {filtered.length === 0 ? (
        <Card className="p-8 sm:p-12 text-center" hover={false}>
          <EmptyState
            icon={StickyNote}
            title={notes.length === 0 ? 'No notes yet' : 'No matching notes'}
            description={
              notes.length === 0
                ? 'Tap New above or Create note to jot down a note, checklist, or quick idea.'
                : 'Try clearing your search, folder, or tag filter.'
            }
            actionLabel={notes.length === 0 ? 'Create note' : 'Reset filters'}
            onAction={
              notes.length === 0
                ? () => openNew()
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
        <div className="space-y-5">
          {/* Pinned Waterfall */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 px-1">
              <Pin size={11} className="text-amber-400" fill="currentColor" />
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Pinned
              </span>
            </div>
            <div data-odee-target="notes-grid" className={masonryClass}>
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
                  onShare={handleShareNote}
                  onTagClick={(t) => setActiveTag((cur) => (cur === t ? '' : t))}
                  isNotebook={isNotebook}
                  selectMode={selectMode}
                  selected={selectedIds.includes(note.id)}
                  onToggleSelect={toggleSelectNote}
                  onLongPressSelect={enterSelectModeWith}
                />
              ))}
            </div>
          </div>

          {/* All Other Notes Waterfall */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Others
              </span>
            </div>
            <div className={masonryClass}>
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
                  onShare={handleShareNote}
                  onTagClick={(t) => setActiveTag((cur) => (cur === t ? '' : t))}
                  isNotebook={isNotebook}
                  selectMode={selectMode}
                  selected={selectedIds.includes(note.id)}
                  onToggleSelect={toggleSelectNote}
                  onLongPressSelect={enterSelectModeWith}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div data-odee-target="notes-grid" className={masonryClass}>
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
              selectMode={selectMode}
              selected={selectedIds.includes(note.id)}
              onToggleSelect={toggleSelectNote}
              onLongPressSelect={enterSelectModeWith}
            />
          ))}
        </div>
      )}

      {/* ── Mobile HyperOS Full-Screen Note Writing Page (< 768px only) ── */}
      {modalOpen && isMobileScreen &&
        createPortal(
          <form
            onSubmit={handleSubmit}
            className="fixed inset-0 z-[1250] flex flex-col animate-fade-in"
            style={{
              background: isNotebook
                ? 'var(--bg-card-solid)'
                : `color-mix(in srgb, ${activeColorMeta.hex} 5%, var(--bg-card-solid))`,
              color: 'var(--text-primary)',
            }}
          >
            {/* HyperOS Top Navigation Bar */}
            <header
              className="shrink-0 flex items-center justify-between gap-1.5 px-2.5 pb-2.5 border-b"
              style={{
                paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
                borderColor: 'var(--border-subtle)',
                background: 'var(--bg-card-solid)',
              }}
            >
              <div className="flex items-center gap-1 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={closeNoteModal}
                  aria-label="Back to notes"
                  className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface)] active:scale-95 transition-all cursor-pointer shrink-0"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <ArrowLeft size={19} strokeWidth={2.2} />
                </button>

                {/* Folder Dropdown Chip */}
                <div className="relative min-w-0 max-w-full" ref={mobileFolderMenuRef}>
                  <button
                    type="button"
                    onClick={() => setMobileFolderMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer max-w-full overflow-hidden"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <FolderOpen size={12} style={{ color: 'var(--accent-color)' }} className="shrink-0" />
                    <span className="truncate min-w-0">{form.category || 'Personal'}</span>
                    <ChevronDown
                      size={12}
                      className={`shrink-0 transition-transform ${mobileFolderMenuOpen ? 'rotate-180' : ''}`}
                      style={{ color: 'var(--text-muted)' }}
                    />
                  </button>

                  {mobileFolderMenuOpen && (
                    <div
                      className="absolute left-0 top-full mt-1.5 w-44 max-w-[calc(100vw-2rem)] rounded-3xl border p-2 shadow-2xl space-y-0.5 z-30 animate-menu-pop"
                      style={{
                        background: 'var(--bg-card-solid)',
                        borderColor: 'var(--border-card)',
                      }}
                    >
                      {visibleFolderOptions.map((cat) => {
                        const active = form.category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setForm((f) => ({ ...f, category: cat }));
                              setMobileFolderMenuOpen(false);
                            }}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-2xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                            style={{ color: active ? 'var(--accent-color)' : 'var(--text-primary)' }}
                          >
                            <span className="truncate">{cat}</span>
                            {active && <Check size={12} />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, pinned: !f.pinned }))}
                  aria-label={form.pinned ? 'Unpin note' : 'Pin note'}
                  title={form.pinned ? 'Unpin note' : 'Pin note'}
                  className={`h-8 w-8 rounded-xl flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                    form.pinned ? 'text-amber-600 dark:text-amber-400' : ''
                  }`}
                  style={
                    form.pinned
                      ? { background: 'rgba(245,158,11,0.16)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  <Pin size={16} fill={form.pinned ? 'currentColor' : 'none'} />
                </button>

                <button
                  type="button"
                  onClick={() => handleShareNote(form)}
                  aria-label="Share note"
                  title="Share note"
                  className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface)] active:scale-95 transition-all cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Share2 size={16} />
                </button>

                {editing && (
                  <div className="relative" ref={mobileEditorMoreRef}>
                    <button
                      type="button"
                      onClick={() => setMobileEditorMoreOpen((v) => !v)}
                      aria-label="More note actions"
                      title="More actions"
                      className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface)] active:scale-95 transition-all cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <MoreVertical size={16} />
                    </button>

                    {mobileEditorMoreOpen && (
                      <div
                        className="absolute right-0 top-full mt-1.5 w-44 rounded-3xl border p-2 shadow-2xl space-y-0.5 z-30 animate-menu-pop"
                        style={{
                          background: 'var(--bg-card-solid)',
                          borderColor: 'var(--border-card)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMobileEditorMoreOpen(false);
                            handleSendToTasks(form);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          <Send size={13} style={{ color: 'var(--accent-color)' }} />
                          <span>Send to Tasks</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileEditorMoreOpen(false);
                            handleDeleteFromModal();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-semibold hover:bg-rose-500/10 transition-colors cursor-pointer text-rose-600 dark:text-rose-400"
                        >
                          <Trash2 size={13} />
                          <span>Delete note</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {editing ? (
                  <button
                    type="button"
                    onClick={closeNoteModal}
                    aria-label="Done editing"
                    className="h-8 px-2.5 ml-0.5 rounded-xl flex items-center gap-1 text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer btn-glass-primary shrink-0 whitespace-nowrap"
                  >
                    <Check size={14} strokeWidth={2.6} />
                    <span>Done</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    aria-label="Save note"
                    className="h-8 px-2.5 ml-0.5 rounded-xl flex items-center gap-1 text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer btn-glass-primary shrink-0 whitespace-nowrap"
                  >
                    <Check size={14} strokeWidth={2.6} />
                    <span>Save</span>
                  </button>
                )}
              </div>
            </header>

            {/* Full-Page Scrollable HyperOS Canvas */}
            <div className="flex-1 min-h-0 flex flex-col overflow-y-auto px-4 pt-3 pb-4 space-y-2.5 custom-scrollbar">
              {/* 1-Tap Templates Strip (New Note) */}
              {!editing && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 shrink-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider shrink-0" style={{ color: 'var(--text-muted)' }}>
                    <Sparkles size={10} style={{ color: 'var(--accent-color)' }} /> Templates:
                  </span>
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplateInModal(tpl)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-semibold transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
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

              {/* Color Swatches + Tags Row */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl border shrink-0" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
                  {NOTE_COLORS.map((c) => {
                    const active = form.color === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, color: c.id }))}
                        className="w-4 h-4 rounded-md transition-transform flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: c.hex,
                          transform: active ? 'scale(1.22)' : 'scale(1)',
                          boxShadow: active ? `0 0 8px ${c.hex}` : 'none',
                        }}
                        title={c.label}
                      >
                        {active && <Check size={9} className="text-white drop-shadow" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>

                <input
                  value={form.tags}
                  onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                  placeholder="# tags…"
                  className="flex-1 min-w-0 rounded-xl px-3 py-1.5 text-[13px] sm:text-xs font-sans outline-none border transition-all"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {/* Borderless Large HyperOS Title + Word Count + Save Status + Write/Preview Switch */}
              <div className="shrink-0">
                <input
                  ref={modalTitleRef}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Title"
                  className={`w-full bg-transparent text-xl font-extrabold font-display tracking-tight outline-none py-1${
                    isNotebook ? ' nb-hand text-2xl' : ''
                  }`}
                  style={{ color: 'var(--text-primary)' }}
                />
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[11px] font-sans mt-0.5 min-w-0" style={{ color: 'var(--text-muted)' }}>
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    <span>
                      {wordCount} {wordCount === 1 ? 'word' : 'words'} · {form.description.length} chars
                    </span>
                    {editing && (
                      <span
                        className="inline-flex items-center gap-0.5 font-semibold"
                        style={{ color: saveState === 'saved' ? 'var(--accent-color)' : 'var(--text-muted)' }}
                      >
                        <span>·</span>
                        {saveState === 'saving' ? (
                          <span>Saving…</span>
                        ) : (
                          <>
                            <Check size={10} />
                            <span>Saved</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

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
                      className="relative z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-colors duration-200 cursor-pointer"
                      style={{
                        color: modalTab === 'write' ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      <PenLine size={10} /> Write
                    </button>
                    <button
                      type="button"
                      data-slide-key="preview"
                      onClick={() => setModalTab('preview')}
                      className="relative z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-colors duration-200 cursor-pointer"
                      style={{
                        color: modalTab === 'preview' ? 'var(--accent-color)' : 'var(--text-muted)',
                      }}
                    >
                      <Eye size={10} /> Preview
                    </button>
                  </div>
                </div>
              </div>

              {/* Distraction-Free Full-Height Body */}
              {modalTab === 'write' ? (
                <textarea
                  ref={modalDescRef}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  onKeyDown={(e) =>
                    handleChecklistEnter(e, form.description, (val) =>
                      setForm((f) => ({ ...f, description: val }))
                    )
                  }
                  placeholder="Start typing…"
                  className={`flex-1 w-full min-h-[260px] bg-transparent text-[15px] outline-none resize-none leading-relaxed pt-1${
                    isNotebook ? ' nb-ruled nb-hand px-2 rounded-2xl' : ''
                  }`}
                  style={{ color: 'var(--text-primary)' }}
                />
              ) : (
                <div
                  className="flex-1 w-full rounded-2xl p-3.5 text-sm border min-h-[260px] overflow-y-auto custom-scrollbar space-y-2 leading-relaxed break-words [overflow-wrap:anywhere]"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {renderMarkdownPreview()}
                </div>
              )}
            </div>

            {/* Pinned Bottom HyperOS Formatting Toolbar */}
            {modalTab === 'write' && (
              <div
                className="shrink-0 border-t px-3 pt-2"
                style={{
                  borderColor: 'var(--border-subtle)',
                  background: 'var(--bg-card-solid)',
                  paddingBottom: 'max(0.55rem, env(safe-area-inset-bottom))',
                }}
              >
                {renderFormatToolbar(true)}
              </div>
            )}
          </form>,
          document.body
        )}

      {/* ── HyperOS Distraction-Free Canvas Note Editor Modal (Desktop & Tablet >= 768px) ── */}
      <Modal
        open={modalOpen && !isMobileScreen}
        onClose={closeNoteModal}
        title={editing ? 'Edit note' : 'New note'}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* 1-Tap Templates Strip (when creating a new note) */}
          {!editing && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider shrink-0" style={{ color: 'var(--text-muted)' }}>
                <Sparkles size={10} style={{ color: 'var(--accent-color)' }} /> Templates:
              </span>
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplateInModal(tpl)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-semibold transition-all hover:brightness-115 active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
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

          {/* Top Canvas Meta Strip: Folder + Colors + Pin */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            {/* Folder Chips */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
              {CATEGORY_SUGGESTIONS.map((cat) => {
                const active = form.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, category: cat }))}
                    className="text-[10.5px] font-semibold px-2.5 py-1 rounded-xl border transition-all shrink-0 cursor-pointer"
                    style={{
                      background: active ? 'var(--accent-color)' : 'var(--bg-surface)',
                      borderColor: active ? 'var(--accent-color)' : 'var(--border-subtle)',
                      color: active ? 'var(--accent-on-primary, #ffffff)' : 'var(--text-muted)',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Color Dots + Pin */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1 px-1.5 py-1 rounded-xl border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
                {NOTE_COLORS.map((c) => {
                  const active = form.color === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, color: c.id }))}
                      className="w-4 h-4 rounded-md transition-transform flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: c.hex,
                        transform: active ? 'scale(1.22)' : 'scale(1)',
                        boxShadow: active ? `0 0 8px ${c.hex}` : 'none',
                      }}
                      title={c.label}
                    >
                      {active && <Check size={9} className="text-white drop-shadow" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>

              {editing && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, pinned: !f.pinned }))}
                  className={`h-7 px-2.5 rounded-xl border flex items-center gap-1 text-[11px] font-bold transition-all active:scale-95 cursor-pointer shrink-0 ${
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
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }
                  }
                  title={form.pinned ? 'Unpin note' : 'Pin note'}
                >
                  <Pin size={11} fill={form.pinned ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>
          </div>

          {/* Borderless HyperOS-Style Title + Sub-info Line */}
          <div>
            <input
              ref={modalTitleRef}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Title"
              className={`w-full bg-transparent text-lg sm:text-xl font-extrabold font-display tracking-tight outline-none py-1${
                isNotebook ? ' nb-hand text-2xl' : ''
              }`}
              style={{ color: 'var(--text-primary)' }}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans mt-0.5" style={{ color: 'var(--text-muted)' }}>
              <span>
                {wordCount} {wordCount === 1 ? 'word' : 'words'} · {form.description.length} chars
              </span>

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
                  className="relative z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold transition-colors duration-200 cursor-pointer"
                  style={{
                    color: modalTab === 'write' ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <PenLine size={10} /> Write
                </button>
                <button
                  type="button"
                  data-slide-key="preview"
                  onClick={() => setModalTab('preview')}
                  className="relative z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold transition-colors duration-200 cursor-pointer"
                  style={{
                    color: modalTab === 'preview' ? 'var(--accent-color)' : 'var(--text-muted)',
                  }}
                >
                  <Eye size={10} /> Preview
                </button>
              </div>
            </div>
          </div>

          {/* Open Canvas Body */}
          {modalTab === 'write' ? (
            <textarea
              ref={modalDescRef}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              onKeyDown={(e) =>
                handleChecklistEnter(e, form.description, (val) =>
                  setForm((f) => ({ ...f, description: val }))
                )
              }
              rows={7}
              placeholder="Start typing…"
              className={`w-full rounded-2xl p-3 text-base sm:text-sm outline-none border transition-all resize-y min-h-[155px] max-h-[300px] custom-scrollbar leading-relaxed${
                isNotebook ? ' nb-ruled nb-hand' : ''
              }`}
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          ) : (
            <div
              className="w-full rounded-2xl p-3.5 text-xs sm:text-sm border min-h-[155px] max-h-[300px] overflow-y-auto custom-scrollbar space-y-1.5 leading-relaxed break-words [overflow-wrap:anywhere]"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {renderMarkdownPreview()}
            </div>
          )}

          {/* Bottom Formatting Toolbar + Tags Input */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            {modalTab === 'write' ? (
              renderFormatToolbar(false)
            ) : (
              <div />
            )}

            <input
              value={form.tags}
              onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
              placeholder="# tags (comma-separated)…"
              className="sm:w-52 rounded-xl px-3 py-1.5 text-xs font-sans outline-none border transition-all"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Modal Footer Actions */}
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
                <button
                  type="button"
                  onClick={() => handleShareNote(form)}
                  className="btn-glass flex items-center gap-1.5 rounded-xl px-3 py-2 min-h-[36px] text-xs font-semibold transition-all hover:brightness-110 cursor-pointer shrink-0 whitespace-nowrap"
                  style={{ color: 'var(--accent-color)' }}
                >
                  <Share2 size={12} /> Share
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

      {/* ── Undo Delete & Sent to Tasks Floating Toast (Portaled above dock) ── */}
      {toast &&
        createPortal(
          <div
            key={toast.id}
            className="fixed bottom-[90px] md:bottom-24 inset-x-0 mx-auto w-fit max-w-[calc(100vw-24px)] z-[1300] animate-fade-in"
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
              {toast.kind === 'deleted' && toast.noteSnapshots?.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-transform active:scale-95 shrink-0 whitespace-nowrap"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-transform active:scale-95 shrink-0 whitespace-nowrap"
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
