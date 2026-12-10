import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * CustomDatePicker - Theme-adaptive, viewport-aware date picker replacing <input type="date">.
 * Renders its calendar popover in a portal so it never clips or forces scrolling inside modals.
 */
export default function CustomDatePicker({
  value,
  onChange,
  placeholder = 'Pick a date',
  disabled = false,
  required = false,
  className = '',
  style = {},
  align = 'left',
}) {
  const [open, setOpen] = useState(false);
  const [pickingMonthYear, setPickingMonthYear] = useState(false);
  const [coords, setCoords] = useState({ top: null, bottom: null, left: 0, isMobile: false });
  const containerRef = useRef(null);
  const popoverRef = useRef(null);

  const parsedDate = value ? new Date(value + 'T00:00:00') : null;
  const today = new Date();

  const [viewDate, setViewDate] = useState(() => {
    return parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : new Date();
  });

  useEffect(() => {
    if (value) {
      const d = new Date(value + 'T00:00:00');
      if (!isNaN(d.getTime())) setViewDate(d);
    }
  }, [value]);

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const isMobile = window.innerWidth < 640;
    if (isMobile) {
      setCoords({ top: null, bottom: null, left: 0, isMobile: true });
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const popoverWidth = Math.min(308, window.innerWidth - 24);
    const estHeight = 355;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    const placeBelow = spaceBelow >= estHeight || spaceBelow >= spaceAbove;
    const availH = Math.max(160, (placeBelow ? spaceBelow : spaceAbove) - 8);
    const rawLeft = align === 'right' ? rect.right - popoverWidth : rect.left;
    const left = Math.min(Math.max(12, rawLeft), window.innerWidth - popoverWidth - 12);

    setCoords({
      isMobile: false,
      left,
      maxHeight: Math.min(420, availH),
      top: placeBelow ? rect.bottom + 8 : null,
      bottom: placeBelow ? null : window.innerHeight - rect.top + 8,
    });
  }, [align]);

  useEffect(() => {
    if (!open) {
      setPickingMonthYear(false);
      return;
    }
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    function handleClickOutside(e) {
      const inTrigger = containerRef.current && containerRef.current.contains(e.target);
      const inPopover = popoverRef.current && popoverRef.current.contains(e.target);
      if (!inTrigger && !inPopover) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener('pointerdown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown, true);
    }
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function formatDisplayDate(val) {
    if (!val) return '';
    const d = new Date(val + 'T00:00:00');
    if (isNaN(d.getTime())) return val;

    const isToday =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const isTomorrow =
      d.getDate() === tomorrow.getDate() &&
      d.getMonth() === tomorrow.getMonth() &&
      d.getFullYear() === tomorrow.getFullYear();

    const formatted = d.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    if (isToday) return `Today, ${d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}`;
    if (isTomorrow) return `Tomorrow, ${d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}`;
    return formatted;
  }

  function handleSelectDate(d) {
    if (disabled) return;
    const yearStr = d.getFullYear();
    const monthStr = String(d.getMonth() + 1).padStart(2, '0');
    const dayStr = String(d.getDate()).padStart(2, '0');
    const isoString = `${yearStr}-${monthStr}-${dayStr}`;

    if (typeof onChange === 'function') {
      onChange({ target: { value: isoString } });
    }
    setOpen(false);
  }

  function handleClear(e) {
    e.stopPropagation();
    if (disabled) return;
    if (typeof onChange === 'function') {
      onChange({ target: { value: '' } });
    }
  }

  function handleQuickSelect(offsetDays) {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    handleSelectDate(target);
  }

  function handleWeekendSelect() {
    const target = new Date();
    const day = target.getDay();
    const daysUntilSat = (6 - day + 7) % 7 || 7;
    target.setDate(target.getDate() + daysUntilSat);
    handleSelectDate(target);
  }

  function prevMonth(e) {
    e.stopPropagation();
    setViewDate(new Date(year, month - 1, 1));
  }

  function nextMonth(e) {
    e.stopPropagation();
    setViewDate(new Date(year, month + 1, 1));
  }

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const calendarDays = [];
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    calendarDays.push({ date: new Date(year, month - 1, daysInPrevMonth - i), isCurrentMonth: false });
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push({ date: new Date(year, month, i), isCurrentMonth: true });
  }
  const remaining = (7 - (calendarDays.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    calendarDays.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
  }

  const selectedIso = value || '';

  const calendarCard = (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Calendar picker"
      onClick={(e) => e.stopPropagation()}
      className="rounded-2xl p-3.5 shadow-2xl border animate-fade-up w-[308px] max-w-[calc(100vw-24px)] max-h-[85dvh] overflow-y-auto custom-scrollbar"
      style={{
        background: 'var(--bg-card-solid)',
        borderColor: 'var(--border-card)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.36)',
        backdropFilter: 'blur(36px)',
        WebkitBackdropFilter: 'blur(36px)',
        ...(coords.isMobile
          ? {}
          : {
              position: 'fixed',
              zIndex: 90,
              left: `${coords.left}px`,
              ...(coords.maxHeight ? { maxHeight: `${coords.maxHeight}px` } : {}),
              ...(coords.top !== null ? { top: `${coords.top}px` } : {}),
              ...(coords.bottom !== null ? { bottom: `${coords.bottom}px` } : {}),
            }),
      }}
    >
      {/* Quick Presets */}
      <div className="grid grid-cols-4 gap-1.5 pb-3 mb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        {[
          { label: 'Today', fn: () => handleQuickSelect(0) },
          { label: 'Tomorrow', fn: () => handleQuickSelect(1) },
          { label: 'Weekend', fn: handleWeekendSelect },
          { label: '+1 Week', fn: () => handleQuickSelect(7) },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={preset.fn}
            className="text-[10px] font-semibold py-1.5 px-1 rounded-xl border transition-all active:scale-95 cursor-pointer truncate text-center hover:brightness-125"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Month & Year Navigation Header */}
      <div className="flex items-center justify-between mb-3 px-0.5">
        <button
          type="button"
          onClick={pickingMonthYear ? () => setViewDate(new Date(year - 1, month, 1)) : prevMonth}
          className="h-7 w-7 rounded-xl border flex items-center justify-center hover:brightness-125 active:scale-90 transition-all cursor-pointer"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          aria-label={pickingMonthYear ? 'Previous year' : 'Previous month'}
        >
          <ChevronLeft size={14} />
        </button>

        <button
          type="button"
          onClick={() => setPickingMonthYear((v) => !v)}
          className="px-2.5 py-1 rounded-xl text-xs font-bold tracking-tight transition-all cursor-pointer hover:brightness-125"
          style={{
            color: pickingMonthYear ? 'var(--accent-color)' : 'var(--text-primary)',
            background: pickingMonthYear ? 'color-mix(in srgb, var(--accent-color) 14%, transparent)' : 'transparent',
          }}
          title="Click to switch month or year"
        >
          {pickingMonthYear ? year : `${monthNames[month]} ${year}`}
        </button>

        <button
          type="button"
          onClick={pickingMonthYear ? () => setViewDate(new Date(year + 1, month, 1)) : nextMonth}
          className="h-7 w-7 rounded-xl border flex items-center justify-center hover:brightness-125 active:scale-90 transition-all cursor-pointer"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          aria-label={pickingMonthYear ? 'Next year' : 'Next month'}
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {pickingMonthYear ? (
        /* Fast Month Grid */
        <div className="grid grid-cols-3 gap-1.5 py-1">
          {shortMonths.map((mLabel, mIdx) => {
            const isCurrent = mIdx === month;
            return (
              <button
                key={mLabel}
                type="button"
                onClick={() => {
                  setViewDate(new Date(year, mIdx, 1));
                  setPickingMonthYear(false);
                }}
                className="py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95 border"
                style={
                  isCurrent
                    ? {
                        background: 'var(--accent-color)',
                        borderColor: 'var(--accent-color)',
                        color: 'var(--accent-on-primary, #ffffff)',
                      }
                    : {
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }
                }
              >
                {mLabel}
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {/* Weekday Row */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
              <span key={w} className="text-[10px] font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {w}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarDays.map(({ date: d, isCurrentMonth }, idx) => {
              const yStr = d.getFullYear();
              const mStr = String(d.getMonth() + 1).padStart(2, '0');
              const dStr = String(d.getDate()).padStart(2, '0');
              const currentIso = `${yStr}-${mStr}-${dStr}`;

              const isSelected = selectedIso === currentIso;
              const isToday =
                d.getDate() === today.getDate() &&
                d.getMonth() === today.getMonth() &&
                d.getFullYear() === today.getFullYear();

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDate(d)}
                  className={[
                    'h-8 w-8 mx-auto rounded-xl flex items-center justify-center text-xs font-semibold transition-all cursor-pointer select-none active:scale-90',
                    isSelected
                      ? 'shadow-md font-bold scale-105'
                      : isToday
                      ? 'border'
                      : isCurrentMonth
                      ? 'hover:brightness-125'
                      : 'opacity-30 hover:opacity-65',
                  ].join(' ')}
                  style={
                    isSelected
                      ? { background: 'var(--accent-color)', color: 'var(--accent-on-primary, #ffffff)' }
                      : isToday
                      ? { borderColor: 'var(--accent-color)', color: 'var(--accent-color)', background: 'color-mix(in srgb, var(--accent-color) 12%, transparent)' }
                      : { color: isCurrentMonth ? 'var(--text-primary)' : 'var(--text-muted)' }
                  }
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Footer Shortcuts */}
      <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t text-[11px]" style={{ borderColor: 'var(--border-subtle)' }}>
        {value && !required ? (
          <button
            type="button"
            onClick={handleClear}
            className="hover:text-rose-400 transition-colors font-medium cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            Clear
          </button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleQuickSelect(0)}
            className="hover:underline font-bold cursor-pointer"
            style={{ color: 'var(--accent-color)' }}
          >
            Select Today
          </button>
          {coords.isMobile && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-semibold cursor-pointer px-2 py-0.5 rounded-lg"
              style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
      {/* Trigger Row (separate sibling clear button for valid HTML & keyboard access) */}
      <div className="relative flex items-center w-full">
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          className={[
            'w-full rounded-2xl px-3 py-2 text-sm outline-none border transition-all select-none',
            'flex items-center justify-between gap-2 text-left cursor-pointer',
            value && !required && !disabled ? 'pr-12' : 'pr-9',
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
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <span className="truncate">
            {value ? (
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{formatDisplayDate(value)}</span>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>{placeholder}</span>
            )}
          </span>
        </button>

        <div className="pointer-events-none absolute right-3 flex items-center gap-1">
          <CalendarIcon
            size={14}
            style={{ color: open ? 'var(--accent-color)' : 'var(--text-muted)' }}
          />
        </div>
        {value && !required && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-7 p-1 rounded-full hover:bg-[var(--bg-card-hover)] transition-all cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Clear date"
            title="Clear date"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Portal Popover / Mobile Centered Sheet */}
      {open &&
        createPortal(
          coords.isMobile ? (
            <div
              className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
            >
              {calendarCard}
            </div>
          ) : (
            calendarCard
          ),
          document.body
        )}
    </div>
  );
}
