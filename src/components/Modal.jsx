import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Modal({ open, onClose, title, children, wide = false }) {
  const panelRef = useRef(null);
  const { theme } = useTheme();
  const isNotebook = theme === 'notebook-light' || theme === 'notebook-dark';

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose?.();
    }
    if (open) {
      document.addEventListener('keydown', onKey);
      // Lock page body scrolling while modal is open
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.removeEventListener('keydown', onKey);
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [open, onClose]);

  // Trap focus inside modal
  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overscroll-contain">
      {/* Fullscreen Backdrop — mounted directly to document.body so it covers 100% of the entire viewport */}
      <div
        className="fixed inset-0 transition-opacity"
        style={{
          background: 'var(--bg-overlay)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={[
          'relative w-full outline-none flex flex-col',
          'rounded-[26px] sm:rounded-[28px]',
          'max-h-[90dvh]',
          'overflow-hidden',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
          'animate-modal-up shadow-2xl',
          isNotebook ? 'nb-modal-panel nb-brass-corner' : '',
        ].filter(Boolean).join(' ')}
        style={isNotebook ? {} : {
          background: 'var(--bg-card-solid)',
          border: '1px solid var(--border-card)',
          boxShadow: '0 32px 90px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)',
          backdropFilter: 'blur(40px)',
          WebkitBackdropFilter: 'blur(40px)',
        }}
      >
        {/* Notebook decorative accents */}
        {isNotebook && <div className="nb-ribbon-bookmark" />}

        {/* Thin accent line at the top */}
        {!isNotebook && (
          <div
            className="absolute inset-x-0 top-0 h-[1px] rounded-t-[32px] pointer-events-none z-20"
            style={{
              background:
                'linear-gradient(90deg, transparent, var(--border-card) 40%, rgba(255,255,255,0.18) 50%, var(--border-card) 60%, transparent)',
            }}
          />
        )}

        {/* Header - Fixed & pinned */}
        <div
          className={`flex items-center justify-between px-4 sm:px-5 py-3 shrink-0 z-10 rounded-t-[26px] sm:rounded-t-[28px] ${
            isNotebook ? 'nb-modal-header' : ''
          }`}
          style={{
            borderBottom: isNotebook ? '2px solid var(--nb-rule-color)' : '1px solid var(--border-subtle)',
            background: isNotebook ? undefined : 'var(--bg-card-solid)',
          }}
        >
          <h2
            className={`font-bold tracking-tight ${
              isNotebook
                ? 'nb-hand text-lg sm:text-xl text-[var(--accent-color)] flex items-center gap-1.5'
                : 'text-base text-[var(--text-primary)]'
            }`}
          >
            {isNotebook && <span>✎</span>}
            <span>{title}</span>
          </h2>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all active:scale-95 cursor-pointer ${
              isNotebook
                ? 'hover:brightness-125 border border-[var(--nb-rule-color)]'
                : 'hover:bg-white/10 border'
            }`}
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Body - Cleanly contained inside modal bounds across all screen sizes */}
        <div
          className={`px-4 sm:px-5 py-3.5 sm:py-4 min-h-0 overflow-y-auto overscroll-contain flex-1 custom-scrollbar ${
            isNotebook ? 'nb-ruled nb-margin' : ''
          }`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
