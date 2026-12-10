import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

let activeModalCount = 0;

export default function Modal({ open, onClose, title, children, wide = false }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const prevFocusRef = useRef(null);
  const titleId = useId();
  const { theme } = useTheme();
  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    prevFocusRef.current = document.activeElement;
    activeModalCount += 1;
    const prevOverflow = document.body.style.overflow;
    if (activeModalCount === 1) {
      document.body.style.overflow = 'hidden';
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', onKey, true);
    panelRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKey, true);
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = prevOverflow === 'hidden' ? '' : prevOverflow;
      }
      if (prevFocusRef.current && typeof prevFocusRef.current.focus === 'function') {
        prevFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 overscroll-contain">
      {/* Fullscreen Backdrop — mounted directly to document.body so it covers 100% of the entire viewport */}
      <div
        className="fixed inset-0 transition-opacity"
        style={{
          background: 'var(--bg-overlay)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
        onClick={() => onCloseRef.current?.()}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={[
          'relative w-full outline-none flex flex-col',
          'rounded-[24px] sm:rounded-[28px]',
          'max-h-[88dvh]',
          'overflow-hidden',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
          'animate-modal-up shadow-2xl',
          isNotebook ? 'nb-modal-panel nb-brass-corner' : '',
        ].filter(Boolean).join(' ')}
        style={
          isNotebook
            ? {}
            : {
                background: 'var(--bg-card-solid)',
                border: '1px solid var(--border-card)',
                boxShadow: '0 24px 64px rgba(0,0,0,0.38)',
                backdropFilter: 'blur(40px)',
                WebkitBackdropFilter: 'blur(40px)',
              }
        }
      >
        {/* Notebook decorative accents (shifted left of close button) */}
        {isNotebook && <div className="nb-ribbon-bookmark" style={{ right: '60px' }} />}

        {/* Thin accent line at the top */}
        {!isNotebook && (
          <div
            className="absolute inset-x-0 top-0 h-[1px] rounded-t-[28px] pointer-events-none z-20"
            style={{
              background:
                'linear-gradient(90deg, transparent, var(--border-card) 40%, var(--accent-color) 50%, var(--border-card) 60%, transparent)',
              opacity: 0.55,
            }}
          />
        )}

        {/* Header - Fixed & pinned */}
        <div
          className={`flex items-center justify-between gap-2 px-4 sm:px-5 py-3 shrink-0 z-10 rounded-t-[24px] sm:rounded-t-[28px] ${
            isNotebook ? 'nb-modal-header' : ''
          }`}
          style={{
            borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)',
            background: isNotebook ? undefined : 'var(--bg-card-solid)',
          }}
        >
          <h2
            id={titleId}
            className={`font-bold tracking-tight min-w-0 truncate ${
              isNotebook
                ? 'nb-hand text-lg sm:text-xl text-[var(--accent-color)] flex items-center gap-1.5'
                : 'text-sm sm:text-base text-[var(--text-primary)]'
            }`}
          >
            {isNotebook && <span className="shrink-0">✎</span>}
            <span className="truncate">{title}</span>
          </h2>
          <button
            type="button"
            onClick={() => onCloseRef.current?.()}
            aria-label="Close dialog"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 cursor-pointer ${
              isNotebook
                ? 'hover:brightness-125 border border-[var(--nb-rule-color)]'
                : 'hover:bg-[var(--bg-card-hover)] border'
            }`}
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body - Cleanly contained inside modal bounds across all screen sizes */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 pt-3.5 pb-4 sm:py-4 custom-scrollbar overscroll-contain">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
