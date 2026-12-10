import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

/**
 * CustomSelect - Glassmorphic, accessible dropdown replacement for <select>.
 *
 * @param {string} value - Current selected value
 * @param {function} onChange - Change handler receiving ({ target: { value } })
 * @param {Array<string|{value: string, label: string, color?: string, icon?: React.ReactNode}>} options
 * @param {string} placeholder
 * @param {boolean} disabled
 * @param {string} className
 * @param {object} style
 */
export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  disabled = false,
  className = '',
  style = {},
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: null, bottom: null, left: 8, width: 160, maxHeight: 240 });
  const [focusIdx, setFocusIdx] = useState(0);
  const containerRef = useRef(null);
  const menuRef = useRef(null);

  const normalizedOptions = options.map((opt) => {
    if (typeof opt === 'string') {
      let color;
      const lower = opt.toLowerCase();
      if (lower === 'high') color = '#f43f5e';
      else if (lower === 'medium') color = '#f59e0b';
      else if (lower === 'low') color = '#10b981';
      else if (lower === 'todo') color = '#38bdf8';
      else if (lower === 'in progress') color = '#f59e0b';
      else if (lower === 'completed') color = '#10b981';
      else if (lower === 'work') color = '#818cf8';
      else if (lower === 'meeting') color = '#a855f7';
      else if (lower === 'personal') color = '#fb7185';
      else if (lower === 'urgent') color = '#f43f5e';
      return { value: opt, label: opt, color };
    }
    return opt;
  });

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const spaceBelow = Math.max(80, vh - rect.bottom - 12);
    const spaceAbove = Math.max(80, rect.top - 12);
    const placeBelow = spaceBelow >= 180 || spaceBelow >= spaceAbove;
    const availHeight = placeBelow ? spaceBelow : spaceAbove;
    const maxHeight = Math.min(240, Math.max(110, availHeight - 8));
    const width = Math.min(Math.max(120, rect.width), vw - 16);
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));

    setCoords({
      left,
      width,
      maxHeight,
      top: placeBelow ? rect.bottom + 6 : null,
      bottom: placeBelow ? null : vh - rect.top + 6,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const curIdx = normalizedOptions.findIndex((o) => o.value === value);
    setFocusIdx(curIdx >= 0 ? curIdx : 0);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    function handleOutsidePointer(e) {
      const inTrigger = containerRef.current && containerRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusIdx((i) => (i + 1) % Math.max(1, normalizedOptions.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusIdx((i) => (i - 1 + Math.max(1, normalizedOptions.length)) % Math.max(1, normalizedOptions.length));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setFocusIdx(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setFocusIdx(Math.max(0, normalizedOptions.length - 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const picked = normalizedOptions[focusIdx];
        if (picked) handleSelect(picked.value);
      }
    }

    if (open) {
      document.addEventListener('pointerdown', handleOutsidePointer);
      document.addEventListener('keydown', handleKeyDown, true);
    }
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, focusIdx, normalizedOptions.length]);

  const selectedOpt = normalizedOptions.find((opt) => opt.value === value);

  function handleSelect(val) {
    if (disabled) return;
    if (typeof onChange === 'function') {
      onChange({ target: { value: val } });
    }
    setOpen(false);
  }

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={[
          'w-full rounded-2xl px-3.5 py-2.5 text-sm outline-none border transition-all select-none',
          'flex items-center justify-between gap-2 text-left cursor-pointer',
          'hover:border-[var(--accent-color)] active:scale-[0.99]',
          disabled ? 'opacity-50 cursor-not-allowed' : '',
          open ? 'ring-2 ring-[var(--accent-glow)] border-[var(--accent-color)]' : '',
        ].join(' ')}
        style={{
          background: 'var(--bg-surface)',
          borderColor: open ? 'var(--accent-color)' : 'var(--border-card)',
          color: 'var(--text-primary)',
          ...style,
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 truncate min-w-0">
          {selectedOpt?.color && (
            <span
              className="h-2 w-2 rounded-full shrink-0 shadow-sm"
              style={{ background: selectedOpt.color }}
            />
          )}
          {selectedOpt?.icon && <span className="shrink-0">{selectedOpt.icon}</span>}
          <span className="truncate">
            {selectedOpt ? selectedOpt.label : <span style={{ color: 'var(--text-muted)' }}>{placeholder}</span>}
          </span>
        </span>

        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-200 opacity-60 ${open ? 'rotate-180 opacity-100 text-[var(--accent-color)]' : ''}`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl p-1.5 space-y-0.5 shadow-2xl border animate-fade-up overflow-y-auto custom-scrollbar"
            style={{
              position: 'fixed',
              zIndex: 90,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              ...(coords.top !== null ? { top: `${coords.top}px` } : {}),
              ...(coords.bottom !== null ? { bottom: `${coords.bottom}px` } : {}),
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              boxShadow: '0 16px 40px rgba(0,0,0,0.34)',
              backdropFilter: 'blur(36px)',
              WebkitBackdropFilter: 'blur(36px)',
            }}
          >
            {normalizedOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isFocused = idx === focusIdx;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setFocusIdx(idx)}
                  onClick={() => handleSelect(opt.value)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all text-left cursor-pointer"
                  style={{
                    background: isSelected || isFocused ? 'var(--bg-surface)' : 'transparent',
                    color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: isSelected ? 600 : 500,
                  }}
                >
                  <div className="flex items-center gap-2 truncate min-w-0">
                    {opt.color && (
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ background: opt.color }}
                      />
                    )}
                    {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                    <span className="truncate">{opt.label}</span>
                  </div>

                  {isSelected && (
                    <Check size={14} className="shrink-0" style={{ color: 'var(--accent-color)' }} />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
