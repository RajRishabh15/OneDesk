import { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  Pencil,
  Trash2,
  Download,
  Copy,
  Check,
  CheckSquare,
  Square,
  Files,
  MoreHorizontal,
  Plus,
  Send,
  Share2,
} from 'lucide-react';
import Card from './Card';

const COLOR_ACCENTS = {
  violet: {
    hex: '#8b5cf6',
    border: 'rgba(139, 92, 246, 0.34)',
    glow: 'rgba(139, 92, 246, 0.14)',
    badgeBg: 'rgba(139, 92, 246, 0.14)',
    textClass: 'text-violet-700 dark:text-violet-300',
  },
  cyan: {
    hex: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.34)',
    glow: 'rgba(56, 189, 248, 0.14)',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  green: {
    hex: '#34d399',
    border: 'rgba(52, 211, 153, 0.34)',
    glow: 'rgba(52, 211, 153, 0.14)',
    badgeBg: 'rgba(52, 211, 153, 0.14)',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    hex: '#fbbf24',
    border: 'rgba(251, 191, 36, 0.36)',
    glow: 'rgba(251, 191, 36, 0.14)',
    badgeBg: 'rgba(251, 191, 36, 0.14)',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  rose: {
    hex: '#fb7185',
    border: 'rgba(251, 113, 133, 0.34)',
    glow: 'rgba(251, 113, 133, 0.14)',
    badgeBg: 'rgba(251, 113, 133, 0.14)',
    textClass: 'text-rose-700 dark:text-rose-300',
  },
};

function toDateObj(val) {
  if (!val) return null;
  if (typeof val?.toDate === 'function') return val.toDate();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function relativeDate(val) {
  const date = toDateObj(val);
  if (!date) return 'Just now';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 0 || diffDays > 6) {
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  return `${diffDays}d ago`;
}

function renderCleanInline(str) {
  if (!str) return str;
  return str.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold" style={{ color: 'var(--text-primary)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

export default function NoteCard({
  note,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleChecklist,
  onAddChecklistItem,
  onDuplicate,
  onSendToTasks,
  onShare,
  onTagClick,
  layout = 'grid',
  isNotebook,
  selectMode = false,
  selected = false,
  onToggleSelect,
  onLongPressSelect,
}) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState(null);
  const [addingItem, setAddingItem] = useState(false);
  const [newItemText, setNewItemText] = useState('');
  const menuBtnRef = useRef(null);
  const menuPanelRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);
  const touchStartPosRef = useRef({ x: 0, y: 0 });
  const accent = COLOR_ACCENTS[note.color] || COLOR_ACCENTS.violet;

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e) {
      if (
        menuBtnRef.current?.contains(e.target) ||
        menuPanelRef.current?.contains(e.target)
      ) {
        return;
      }
      setMenuOpen(false);
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    function onScrollOrResize() {
      setMenuOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [menuOpen]);

  function handleToggleMenu(e) {
    e.stopPropagation();
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    const rect = menuBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const menuW = 176;
      const estH = 276;
      const openUp = rect.top > estH + 16 && rect.bottom + estH + 16 > window.innerHeight;
      const left = Math.max(12, Math.min(rect.right - menuW, window.innerWidth - menuW - 12));
      const top = openUp
        ? Math.max(12, rect.top - estH - 6)
        : Math.min(window.innerHeight - estH - 12, rect.bottom + 6);
      setMenuPos({ left, top });
    }
    setMenuOpen(true);
  }

  useEffect(() => {
    return () => clearTimeout(longPressTimerRef.current);
  }, []);

  // Notebook washi color per note color
  const nbWashiClass = isNotebook
    ? note.color === 'rose'
      ? 'nb-washi nb-washi-rose'
      : note.color === 'green'
      ? 'nb-washi nb-washi-green'
      : 'nb-washi'
    : '';

  // Parse description into checklist lines & prose lines for 1-tap inline ticking
  const parsedBody = useMemo(() => {
    const raw = note.description || '';
    if (!raw.trim()) return { hasChecklist: false, lines: [], checked: 0, total: 0 };
    const split = raw.split('\n');
    let checked = 0;
    let total = 0;
    const lines = split.map((line, index) => {
      const m = line.match(/^\s*[-*]\s\[( |x|X)\]\s*(.*)$/);
      if (m) {
        const isDone = m[1].toLowerCase() === 'x';
        total += 1;
        if (isDone) checked += 1;
        return { type: 'check', index, isDone, text: m[2] };
      }
      return { type: 'text', index, text: line };
    });
    return { hasChecklist: total > 0, lines, checked, total };
  }, [note.description]);

  const previewProseLines = useMemo(() => {
    const raw = note.description || '';
    if (!raw.trim()) return [];
    return raw.split('\n').filter((l) => l.trim() !== '').slice(0, layout === 'list' ? 2 : 6);
  }, [note.description, layout]);

  async function handleCopy(e) {
    e.stopPropagation();
    const text = `${note.title}\n\n${note.description || ''}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard unavailable');
      }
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
      } catch {}
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleExport(e) {
    e.stopPropagation();
    const created = toDateObj(note.createdAt)?.toISOString() || new Date().toISOString();
    const text = `${note.title}\n\n${note.description || ''}\n\nCategory: ${note.category || 'General'}\nTags: ${note.tags?.join(', ') || 'None'}\nCreated: ${created}`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `${(note.title || 'note').replace(/\s+/g, '_')}.txt`,
    });
    a.click();
    URL.revokeObjectURL(url);
  }

  function submitNewChecklistItem(e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const clean = newItemText.trim();
    if (!clean) {
      setAddingItem(false);
      return;
    }
    onAddChecklistItem?.(note, clean);
    setNewItemText('');
  }

  function handleTouchStart(e) {
    if (selectMode || e.touches.length !== 1) return;
    if (e.target.closest?.('button, input, form')) return;
    const t = e.touches[0];
    touchStartPosRef.current = { x: t.clientX, y: t.clientY };
    longPressTriggeredRef.current = false;
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      onLongPressSelect?.(note);
    }, 420);
  }

  function handleTouchMove(e) {
    if (!longPressTimerRef.current || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - touchStartPosRef.current.x, t.clientY - touchStartPosRef.current.y) > 8) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function handleTouchEnd() {
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = null;
  }

  function handleCardClick() {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (selectMode) {
      onToggleSelect?.(note.id);
      return;
    }
    onEdit(note);
  }

  const isList = layout === 'list';

  return (
    <Card
      onClick={handleCardClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={`relative flex ${
        isList ? 'flex-row items-center justify-between gap-3' : 'flex-col justify-between break-inside-avoid overflow-hidden'
      } rounded-2xl sm:rounded-3xl p-3 sm:p-4 transition-all duration-200 group cursor-pointer hover:brightness-[1.03] active:scale-[0.99] min-w-0${
        isNotebook ? ` nb-dog-ear${note.pinned ? ` ${nbWashiClass} mt-3` : ''}` : ''
      }`}
      style={{
        background: isNotebook
          ? undefined
          : selected
          ? `color-mix(in srgb, var(--accent-color) 13%, var(--bg-card-solid))`
          : `color-mix(in srgb, ${accent.hex} 7%, var(--bg-card-solid))`,
        borderColor: selected
          ? 'var(--accent-color)'
          : isNotebook
          ? 'var(--nb-stitch-color)'
          : note.pinned
          ? accent.border
          : 'var(--border-card)',
        boxShadow: selected
          ? '0 0 0 1px var(--accent-color), 0 8px 24px var(--accent-glow)'
          : note.pinned && !isNotebook
          ? `0 6px 22px ${accent.glow}`
          : undefined,
      }}
    >
      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Top Row: Title + Checklist Counter / Pin or Select Circle */}
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0 flex-1">
            <h3
              className={`font-display text-[13.5px] sm:text-[15px] font-extrabold tracking-tight leading-snug break-words [overflow-wrap:anywhere]${
                isNotebook ? ' nb-hand' : ''
              }`}
              style={{ color: 'var(--text-primary)' }}
            >
              {note.title}
            </h3>
          </div>

          {selectMode ? (
            <span
              aria-hidden="true"
              className="h-5 w-5 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-all"
              style={
                selected
                  ? {
                      background: 'var(--accent-gradient)',
                      borderColor: 'transparent',
                      color: 'var(--accent-on-primary, #ffffff)',
                    }
                  : {
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-card)',
                    }
              }
            >
              {selected && <Check size={12} strokeWidth={3} />}
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(note.id);
              }}
              aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
              title={note.pinned ? 'Unpin note' : 'Pin to top'}
              className={`h-6 w-6 flex items-center justify-center rounded-lg transition-all active:scale-90 cursor-pointer shrink-0 ${
                note.pinned
                  ? `opacity-100 ${accent.textClass}`
                  : 'opacity-45 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100'
              }`}
              style={{
                background: note.pinned ? accent.badgeBg : 'transparent',
                color: note.pinned ? undefined : 'var(--text-muted)',
              }}
            >
              <Pin size={12} fill={note.pinned ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>

        {/* Body: 1-Tap Checklists or Clean Staggered Preview */}
        {parsedBody.hasChecklist ? (
          <div className={`space-y-1 mt-2${isNotebook ? ' nb-ruled px-1 pt-1' : ''}`}>
            {parsedBody.lines
              .filter((l) => l.text.trim() !== '')
              .slice(0, isList ? 2 : 6)
              .map((line) =>
                line.type === 'check' ? (
                  <button
                    key={line.index}
                    type="button"
                    disabled={selectMode}
                    onClick={(e) => {
                      if (selectMode) return;
                      e.stopPropagation();
                      onToggleChecklist?.(note, line.index);
                    }}
                    className="w-full flex items-start gap-1.5 text-left py-0.5 px-1 -mx-1 rounded-lg hover:bg-[var(--bg-surface)] transition-colors cursor-pointer group/chk min-w-0"
                  >
                    <span
                      className={`mt-0.5 shrink-0 transition-transform group-hover/chk:scale-110 ${
                        line.isDone ? 'text-emerald-600 dark:text-emerald-400' : accent.textClass
                      }`}
                    >
                      {line.isDone ? <CheckSquare size={12} /> : <Square size={12} />}
                    </span>
                    <span
                      className={`text-xs leading-snug break-words [overflow-wrap:anywhere] flex-1 min-w-0 ${
                        line.isDone ? 'line-through opacity-45' : ''
                      }`}
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {renderCleanInline(line.text)}
                    </span>
                  </button>
                ) : (
                  <p
                    key={line.index}
                    className="text-[11.5px] leading-relaxed break-words [overflow-wrap:anywhere]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {renderCleanInline(line.text.replace(/^##\s+/, '').replace(/^[-*]\s+/, '• '))}
                  </p>
                )
              )}

            {/* 1-Tap Inline "+ Add item" directly on checklist cards */}
            {!selectMode && onAddChecklistItem && !isList && (
              addingItem ? (
                <form
                  onSubmit={submitNewChecklistItem}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 pt-1"
                >
                  <input
                    autoFocus
                    value={newItemText}
                    onChange={(e) => setNewItemText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation();
                        setAddingItem(false);
                        setNewItemText('');
                      }
                    }}
                    placeholder="Add item…"
                    className="flex-1 min-w-0 rounded-lg px-2 py-1 text-base sm:text-xs outline-none border"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-card)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    className="h-7 px-2 rounded-lg text-[10.5px] font-bold shrink-0 cursor-pointer"
                    style={{
                      background: 'var(--accent-gradient)',
                      color: 'var(--accent-on-primary, #ffffff)',
                    }}
                  >
                    Add
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAddingItem(true);
                  }}
                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold opacity-70 hover:opacity-100 py-0.5 px-1 -mx-1 rounded-lg hover:bg-[var(--bg-surface)] transition-all cursor-pointer"
                  style={{ color: 'var(--accent-color)' }}
                >
                  <Plus size={10} /> Add item
                </button>
              )
            )}
          </div>
        ) : (
          <div
            className={`space-y-0.5 text-xs ${
              isList ? 'line-clamp-2' : 'line-clamp-6'
            } leading-relaxed font-sans mt-1.5${isNotebook ? ' nb-ruled px-1 pt-1' : ''}`}
            style={{ color: 'var(--text-muted)' }}
          >
            {previewProseLines.length > 0 ? (
              previewProseLines.map((line, i) => {
                if (line.startsWith('## ')) {
                  return (
                    <p key={i} className="font-bold break-words [overflow-wrap:anywhere]" style={{ color: 'var(--text-primary)' }}>
                      {renderCleanInline(line.slice(3))}
                    </p>
                  );
                }
                if (/^\s*[-*]\s+/.test(line)) {
                  return (
                    <p key={i} className="break-words [overflow-wrap:anywhere]">
                      • {renderCleanInline(line.replace(/^\s*[-*]\s+/, ''))}
                    </p>
                  );
                }
                return (
                  <p key={i} className="break-words [overflow-wrap:anywhere]">
                    {renderCleanInline(line)}
                  </p>
                );
              })
            ) : (
              <span className="italic opacity-50">Empty note</span>
            )}
          </div>
        )}

        {/* Tags (compact pills) */}
        {note.tags?.length > 0 && !isList && (
          <div className="flex flex-wrap gap-1 mt-2.5">
            {note.tags.slice(0, 3).map((tag, idx) => (
              <button
                key={`${tag}-${idx}`}
                type="button"
                disabled={selectMode}
                onClick={(e) => {
                  if (selectMode) return;
                  e.stopPropagation();
                  onTagClick?.(tag);
                }}
                className="inline-flex items-center rounded-lg px-1.5 py-0.5 max-w-full truncate text-[9.5px] font-mono font-semibold border transition-all hover:brightness-110 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <span className="truncate">#{tag}</span>
              </button>
            ))}
          </div>
        )}

        {/* Calm HyperOS Bottom Meta + Quiet ··· Action Menu */}
        <div className="mt-2.5 pt-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
            <span className="shrink-0">{relativeDate(note.createdAt)}</span>
            {note.category && (
              <>
                <span className="opacity-45 shrink-0">·</span>
                <span className="truncate font-medium">{note.category}</span>
              </>
            )}
            {parsedBody.hasChecklist && (
              <>
                <span className="opacity-45 shrink-0">·</span>
                <span
                  className={`font-mono font-bold shrink-0 ${
                    parsedBody.checked === parsedBody.total ? 'text-emerald-600 dark:text-emerald-400' : ''
                  }`}
                >
                  {parsedBody.checked}/{parsedBody.total}
                </span>
              </>
            )}
          </div>

          {!selectMode && (
            <div className="relative shrink-0">
              <button
                ref={menuBtnRef}
                type="button"
                onClick={handleToggleMenu}
                aria-label="Note actions"
                className="h-6 w-6 flex items-center justify-center rounded-lg opacity-65 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity hover:bg-[var(--bg-surface)] cursor-pointer"
                style={{
                  color: menuOpen ? 'var(--accent-color)' : 'var(--text-muted)',
                  opacity: menuOpen ? 1 : undefined,
                }}
              >
                <MoreHorizontal size={13} />
              </button>

              {menuOpen &&
                menuPos &&
                typeof document !== 'undefined' &&
                createPortal(
                  <div
                    ref={menuPanelRef}
                    onClick={(e) => e.stopPropagation()}
                    className="fixed w-44 rounded-2xl border p-1.5 shadow-2xl space-y-0.5 animate-menu-pop z-[1200]"
                    style={{
                      left: `${menuPos.left}px`,
                      top: `${menuPos.top}px`,
                      background: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-card)',
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onEdit(note);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer text-left"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Pencil size={12} style={{ color: 'var(--accent-color)' }} />
                      <span>Edit note</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        setMenuOpen(false);
                        handleCopy(e);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer text-left"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} style={{ color: 'var(--accent-color)' }} />}
                      <span>{copied ? 'Copied!' : 'Copy text'}</span>
                    </button>
                    {onShare && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onShare(note);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer text-left"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <Share2 size={12} style={{ color: 'var(--accent-color)' }} />
                        <span>Share note</span>
                      </button>
                    )}
                    {onSendToTasks && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onSendToTasks(note);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer text-left"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <Send size={12} style={{ color: 'var(--accent-color)' }} />
                        <span>Send to Tasks</span>
                      </button>
                    )}
                    {onDuplicate && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onDuplicate(note);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer text-left"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <Files size={12} style={{ color: 'var(--accent-color)' }} />
                        <span>Duplicate</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        setMenuOpen(false);
                        handleExport(e);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-surface)] transition-colors cursor-pointer text-left"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Download size={12} style={{ color: 'var(--accent-color)' }} />
                      <span>Download .txt</span>
                    </button>
                    <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete(note);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold hover:bg-rose-500/10 transition-colors cursor-pointer text-left text-rose-600 dark:text-rose-400"
                    >
                      <Trash2 size={12} />
                      <span>Delete note</span>
                    </button>
                  </div>,
                  document.body
                )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
