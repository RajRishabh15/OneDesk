import { useState, useMemo } from 'react';
import {
  Pin,
  Pencil,
  Trash2,
  Download,
  Copy,
  Check,
  Clock,
  CheckSquare,
  Square,
  Files,
} from 'lucide-react';
import Card from './Card';

const COLOR_ACCENTS = {
  violet: {
    border: 'rgba(139, 92, 246, 0.42)',
    glow: 'rgba(139, 92, 246, 0.16)',
    bar: 'linear-gradient(90deg, #8b5cf6, #6366f1)',
    badgeBg: 'rgba(139, 92, 246, 0.14)',
    textClass: 'text-violet-700 dark:text-violet-300',
  },
  cyan: {
    border: 'rgba(56, 189, 248, 0.42)',
    glow: 'rgba(56, 189, 248, 0.16)',
    bar: 'linear-gradient(90deg, #0284c7, #38bdf8)',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  green: {
    border: 'rgba(52, 211, 153, 0.42)',
    glow: 'rgba(52, 211, 153, 0.16)',
    bar: 'linear-gradient(90deg, #059669, #34d399)',
    badgeBg: 'rgba(52, 211, 153, 0.14)',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    border: 'rgba(251, 191, 36, 0.42)',
    glow: 'rgba(251, 191, 36, 0.16)',
    bar: 'linear-gradient(90deg, #d97706, #fbbf24)',
    badgeBg: 'rgba(251, 191, 36, 0.14)',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  rose: {
    border: 'rgba(251, 113, 133, 0.42)',
    glow: 'rgba(251, 113, 133, 0.16)',
    bar: 'linear-gradient(90deg, #e11d48, #fb7185)',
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
  if (diffDays < 0) return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${diffDays}d ago`;
}

export default function NoteCard({
  note,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleChecklist,
  onDuplicate,
  onTagClick,
  layout = 'grid',
  isNotebook,
}) {
  const [copied, setCopied] = useState(false);
  const accent = COLOR_ACCENTS[note.color] || COLOR_ACCENTS.violet;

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

  const isList = layout === 'list';

  return (
    <Card
      onClick={() => onEdit(note)}
      className={`relative flex ${isList ? 'flex-col sm:flex-row sm:items-center gap-3.5' : 'flex-col justify-between'} overflow-hidden p-4 sm:p-5 transition-all duration-200 group cursor-pointer hover:brightness-[1.04] active:scale-[0.995] min-w-0${
        isNotebook ? ` nb-dog-ear${note.pinned ? ` ${nbWashiClass} mt-4` : ''}` : ''
      }`}
      style={{
        borderColor: isNotebook ? 'var(--nb-stitch-color)' : note.pinned ? accent.border : 'var(--border-card)',
        boxShadow: note.pinned && !isNotebook ? `0 8px 28px ${accent.glow}` : undefined,
      }}
    >
      {/* Accent strip */}
      {!isNotebook && (
        <div
          className={`absolute ${isList ? 'left-0 inset-y-0 w-1.5 sm:w-1.5' : 'top-0 inset-x-0 h-1.5'} transition-opacity`}
          style={{
            background: accent.bar,
            opacity: note.pinned ? 1 : 0.72,
          }}
        />
      )}

      {/* Main Content */}
      <div className={`min-w-0 flex-1 ${isList && !isNotebook ? 'pl-1.5' : ''}`}>
        {/* Top Row: Category + Checklist Progress + Pin */}
        <div className="flex items-start justify-between gap-2.5 mb-2 min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              {note.category && (
                <span
                  className={`inline-flex items-center max-w-full truncate text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border${
                    isNotebook ? ' nb-stamp nb-stamp-memo' : ` ${accent.textClass}`
                  }`}
                  style={
                    isNotebook
                      ? {}
                      : {
                          background: accent.badgeBg,
                          borderColor: accent.border,
                        }
                  }
                >
                  {note.category}
                </span>
              )}
              {parsedBody.hasChecklist && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg border ${
                    parsedBody.checked === parsedBody.total ? 'text-emerald-600 dark:text-emerald-400' : ''
                  }`}
                  style={{
                    background:
                      parsedBody.checked === parsedBody.total
                        ? 'rgba(16,185,129,0.14)'
                        : 'var(--bg-surface)',
                    borderColor:
                      parsedBody.checked === parsedBody.total
                        ? 'rgba(16,185,129,0.35)'
                        : 'var(--border-subtle)',
                    color:
                      parsedBody.checked === parsedBody.total
                        ? undefined
                        : 'var(--text-muted)',
                  }}
                >
                  <CheckSquare size={10} />
                  {parsedBody.checked}/{parsedBody.total}
                </span>
              )}
            </div>

            <h3
              className={`font-display text-sm sm:text-base font-extrabold tracking-tight leading-snug break-words${
                isNotebook ? ' nb-hand' : ''
              }`}
              style={{ color: 'var(--text-primary)' }}
            >
              {note.title}
            </h3>
          </div>

          {/* 1-Tap Pin Squircle Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(note.id);
            }}
            aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
            title={note.pinned ? 'Unpin note' : 'Pin to top'}
            className={`h-8 w-8 flex items-center justify-center rounded-xl transition-all active:scale-90 cursor-pointer shrink-0 border ${
              note.pinned ? accent.textClass : ''
            }`}
            style={{
              background: note.pinned ? accent.badgeBg : 'var(--bg-surface)',
              color: note.pinned ? undefined : 'var(--text-muted)',
              borderColor: note.pinned ? accent.border : 'var(--border-subtle)',
            }}
          >
            <Pin size={13} fill={note.pinned ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Body: 1-Tap Interactive Checklists + Clean Prose Preview */}
        {parsedBody.hasChecklist ? (
          <div className={`space-y-1.5 mt-2${isNotebook ? ' nb-ruled px-1 pt-1' : ''}`}>
            {parsedBody.lines
              .filter((l) => l.text.trim() !== '')
              .slice(0, isList ? 2 : 5)
              .map((line) =>
                line.type === 'check' ? (
                  <button
                    key={line.index}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleChecklist?.(note, line.index);
                    }}
                    className="w-full flex items-start gap-2 text-left py-0.5 px-1.5 -mx-1.5 rounded-lg hover:bg-[var(--bg-surface)] transition-colors cursor-pointer group/chk min-w-0"
                  >
                    <span
                      className={`mt-0.5 shrink-0 transition-transform group-hover/chk:scale-110 ${
                        line.isDone ? 'text-emerald-600 dark:text-emerald-400' : accent.textClass
                      }`}
                    >
                      {line.isDone ? <CheckSquare size={13} /> : <Square size={13} />}
                    </span>
                    <span
                      className={`text-xs sm:text-[13px] leading-snug break-words flex-1 min-w-0 ${
                        line.isDone ? 'line-through opacity-45' : ''
                      }`}
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {line.text}
                    </span>
                  </button>
                ) : (
                  <p
                    key={line.index}
                    className="text-xs leading-relaxed break-words"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {line.text}
                  </p>
                )
              )}
          </div>
        ) : (
          <p
            className={`whitespace-pre-line break-words text-xs sm:text-sm ${
              isList ? 'line-clamp-2' : 'line-clamp-4'
            } leading-relaxed font-sans mt-1.5${isNotebook ? ' nb-ruled px-1 pt-1' : ''}`}
            style={{ color: 'var(--text-muted)' }}
          >
            {note.description || <span className="italic opacity-50">Tap to start writing…</span>}
          </p>
        )}

        {/* Clickable Tags */}
        {note.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {note.tags.map((tag, idx) => (
              <button
                key={`${tag}-${idx}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTagClick?.(tag);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 max-w-full truncate text-[10px] font-mono font-semibold border transition-all hover:brightness-110 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                title={`Filter by #${tag}`}
              >
                <span className="truncate">#{tag}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer / Action Cluster */}
      <div
        className={`${
          isList
            ? 'flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2 pt-3 sm:pt-0 sm:pl-4 sm:border-l border-t sm:border-t-0 shrink-0'
            : 'mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-2'
        }`}
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <span className="flex items-center gap-1 text-[11px] font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>
          <Clock size={11} className="opacity-70" />
          {relativeDate(note.createdAt)}
        </span>

        {/* Squircle Action Cluster (Touch-always-visible on mobile) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy note content"
            title={copied ? 'Copied!' : 'Copy note'}
            className={`h-8 w-8 flex items-center justify-center rounded-lg border transition-all active:scale-90 cursor-pointer ${
              copied ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`}
            style={{
              background: 'var(--bg-surface)',
              borderColor: copied ? 'rgba(16,185,129,0.45)' : 'var(--border-subtle)',
              color: copied ? undefined : 'var(--text-muted)',
            }}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
          </button>
          {onDuplicate && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate(note);
              }}
              aria-label="Duplicate note"
              title="Duplicate note"
              className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 touch-always-visible h-8 w-8 flex items-center justify-center rounded-lg border transition-all hover:text-[var(--text-primary)] active:scale-90 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <Files size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={handleExport}
            aria-label="Export note as text file"
            title="Download as .txt"
            className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 touch-always-visible h-8 w-8 flex items-center justify-center rounded-lg border transition-all hover:text-[var(--text-primary)] active:scale-90 cursor-pointer"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <Download size={12} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(note);
            }}
            aria-label="Edit note"
            title="Edit note"
            className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 touch-always-visible h-8 w-8 flex items-center justify-center rounded-lg border transition-all hover:text-[var(--text-primary)] active:scale-90 cursor-pointer"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <Pencil size={12} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(note.id);
            }}
            aria-label="Delete note"
            title="Delete note"
            className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 touch-always-visible h-8 w-8 flex items-center justify-center rounded-lg border transition-all hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 active:scale-90 cursor-pointer"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </Card>
  );
}
