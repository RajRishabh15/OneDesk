import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Clock, ChevronUp, ChevronDown, X } from 'lucide-react';

/**
 * CustomTimePicker - Theme-adaptive, viewport-aware time picker replacing <input type="time">.
 * Renders its popover in a portal so it never clips or forces scrolling inside modals.
 */
export default function CustomTimePicker({
  value,
  onChange,
  placeholder = 'Select time',
  disabled = false,
  className = '',
  style = {},
  align = 'left',
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: null, bottom: null, left: 0, isMobile: false });
  const containerRef = useRef(null);
  const popoverRef = useRef(null);

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const isMobile = window.innerWidth < 640;
    if (isMobile) {
      setCoords({ top: null, bottom: null, left: 0, isMobile: true });
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const popoverWidth = 288;
    const estHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    const placeBelow = spaceBelow >= estHeight || spaceBelow >= spaceAbove;
    const rawLeft = align === 'right' ? rect.right - popoverWidth : rect.left;
    const left = Math.min(Math.max(12, rawLeft), window.innerWidth - popoverWidth - 12);

    setCoords({
      isMobile: false,
      left,
      top: placeBelow ? rect.bottom + 8 : null,
      bottom: placeBelow ? null : window.innerHeight - rect.top + 8,
    });
  }, [align]);

  useEffect(() => {
    if (!open) return;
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
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown, true);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  function formatDisplayTime(val) {
    if (!val) return '';
    if (val.toLowerCase() === 'all day') return 'All Day';

    const parts = val.split(':');
    if (parts.length < 2) return val;

    let h = parseInt(parts[0], 10);
    const m = parts[1];
    if (isNaN(h)) return val;

    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;

    return `${h}:${m} ${ampm}`;
  }

  function emitTime(time24, closeAfter = false) {
    if (disabled) return;
    if (typeof onChange === 'function') {
      onChange({ target: { value: time24 } });
    }
    if (closeAfter) setOpen(false);
  }

  function handleClear(e) {
    e.stopPropagation();
    if (disabled) return;
    if (typeof onChange === 'function') {
      onChange({ target: { value: '' } });
    }
  }

  // Parse current value into 12h parts for stepper
  let currentHour12 = 9;
  let currentMinute = 0;
  let currentAmpm = 'AM';

  if (value && value.toLowerCase() !== 'all day') {
    const parts = value.split(':');
    if (parts.length >= 2) {
      let h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      if (!isNaN(h)) {
        currentAmpm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        currentHour12 = h === 0 ? 12 : h;
      }
      if (!isNaN(m)) {
        currentMinute = m;
      }
    }
  }

  function updateManualTime(newH12, newMin, newAmpm) {
    let h24 = newH12;
    if (newAmpm === 'PM' && h24 < 12) h24 += 12;
    if (newAmpm === 'AM' && h24 === 12) h24 = 0;

    const hStr = String(h24).padStart(2, '0');
    const mStr = String(newMin).padStart(2, '0');
    emitTime(`${hStr}:${mStr}`, false);
  }

  function stepHour(delta) {
    const next = ((currentHour12 - 1 + delta + 12) % 12) + 1;
    updateManualTime(next, currentMinute, currentAmpm);
  }

  function stepMinute(delta) {
    const next = (currentMinute + delta + 60) % 60;
    updateManualTime(currentHour12, next, currentAmpm);
  }

  function setNow() {
    const now = new Date();
    const hStr = String(now.getHours()).padStart(2, '0');
    const mStr = String(now.getMinutes()).padStart(2, '0');
    emitTime(`${hStr}:${mStr}`, true);
  }

  const PRESETS = [
    { label: 'Morning', time: '09:00', display: '9:00 AM' },
    { label: 'Noon', time: '12:00', display: '12:00 PM' },
    { label: 'Afternoon', time: '14:00', display: '2:00 PM' },
    { label: 'Evening', time: '17:00', display: '5:00 PM' },
    { label: 'Night', time: '20:00', display: '8:00 PM' },
    { label: 'All Day', time: 'All Day', display: 'Full day' },
  ];

  const timeCard = (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Time picker"
      onClick={(e) => e.stopPropagation()}
      className="rounded-2xl p-3.5 shadow-2xl border animate-fade-up w-[288px] max-w-[calc(100vw-24px)]"
      style={{
        background: 'var(--bg-card-solid)',
        borderColor: 'var(--border-card)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.06)',
        backdropFilter: 'blur(36px)',
        WebkitBackdropFilter: 'blur(36px)',
        ...(coords.isMobile
          ? {}
          : {
              position: 'fixed',
              zIndex: 90,
              left: `${coords.left}px`,
              ...(coords.top !== null ? { top: `${coords.top}px` } : {}),
              ...(coords.bottom !== null ? { bottom: `${coords.bottom}px` } : {}),
            }),
      }}
    >
      {/* Quick Presets */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Quick Select
        </span>
        <button
          type="button"
          onClick={setNow}
          className="text-[10px] font-bold cursor-pointer hover:underline"
          style={{ color: 'var(--accent-color)' }}
        >
          Use Now
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1.5 mb-3">
        {PRESETS.map((p) => {
          const isSelected = value === p.time;
          return (
            <button
              key={p.time}
              type="button"
              onClick={() => emitTime(p.time, true)}
              className="px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all text-left flex items-center justify-between cursor-pointer active:scale-95"
              style={
                isSelected
                  ? {
                      borderColor: 'var(--accent-color)',
                      background: 'var(--accent-color)',
                      color: '#fff',
                    }
                  : {
                      borderColor: 'var(--border-subtle)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                    }
              }
            >
              <span>{p.label}</span>
              <span className="text-[10px] font-mono opacity-75">{p.display}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Custom Time Stepper (Theme-native, zero OS <select>) */}
      <div className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
          Fine-Tune Time
        </div>

        <div className="flex items-center justify-center gap-2">
          {/* Hour Stepper */}
          <div
            className="flex flex-col items-center rounded-xl border px-2 py-1"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => stepHour(1)}
              className="p-0.5 rounded-md hover:brightness-125 active:scale-90 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Increment hour"
            >
              <ChevronUp size={14} />
            </button>
            <span className="text-sm font-bold font-mono w-7 text-center select-none" style={{ color: 'var(--text-primary)' }}>
              {String(currentHour12).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => stepHour(-1)}
              className="p-0.5 rounded-md hover:brightness-125 active:scale-90 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Decrement hour"
            >
              <ChevronDown size={14} />
            </button>
          </div>

          <span className="text-base font-bold" style={{ color: 'var(--text-muted)' }}>:</span>

          {/* Minute Stepper */}
          <div
            className="flex flex-col items-center rounded-xl border px-2 py-1"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => stepMinute(5)}
              className="p-0.5 rounded-md hover:brightness-125 active:scale-90 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Increment minutes"
            >
              <ChevronUp size={14} />
            </button>
            <span className="text-sm font-bold font-mono w-7 text-center select-none" style={{ color: 'var(--text-primary)' }}>
              {String(currentMinute).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => stepMinute(-5)}
              className="p-0.5 rounded-md hover:brightness-125 active:scale-90 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Decrement minutes"
            >
              <ChevronDown size={14} />
            </button>
          </div>

          {/* AM/PM Toggle */}
          <div
            className="flex flex-col rounded-xl border p-0.5 gap-0.5"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            {['AM', 'PM'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => updateManualTime(currentHour12, currentMinute, mode)}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                style={
                  currentAmpm === mode
                    ? { background: 'var(--accent-color)', color: '#fff' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Minute Quick Chips + Done */}
        <div className="flex items-center justify-between gap-1.5 mt-2.5">
          <div className="flex items-center gap-1">
            {[0, 15, 30, 45].map((mVal) => (
              <button
                key={mVal}
                type="button"
                onClick={() => updateManualTime(currentHour12, mVal, currentAmpm)}
                className="px-2 py-1 rounded-lg text-[10px] font-mono font-semibold border transition-all cursor-pointer"
                style={
                  currentMinute === mVal && value !== 'All Day'
                    ? {
                        borderColor: 'var(--accent-color)',
                        background: 'color-mix(in srgb, var(--accent-color) 16%, transparent)',
                        color: 'var(--accent-color)',
                      }
                    : {
                        borderColor: 'var(--border-subtle)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-muted)',
                      }
                }
              >
                :{String(mVal).padStart(2, '0')}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-3 py-1 rounded-lg text-[11px] font-bold text-white cursor-pointer active:scale-95 transition-all"
            style={{ background: 'var(--accent-gradient)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={[
          'w-full rounded-2xl px-3 py-2 text-xs sm:text-sm outline-none border transition-all select-none',
          'flex items-center justify-between gap-2 text-left cursor-pointer',
          'hover:border-white/20 active:scale-[0.99]',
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
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{formatDisplayTime(value)}</span>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>{placeholder}</span>
          )}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              className="p-0.5 rounded-full hover:bg-white/10 transition-all cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              title="Clear time"
            >
              <X size={12} />
            </span>
          )}
          <Clock
            size={14}
            style={{ color: open ? 'var(--accent-color)' : 'var(--text-muted)' }}
          />
        </div>
      </button>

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
              {timeCard}
            </div>
          ) : (
            timeCard
          ),
          document.body
        )}
    </div>
  );
}
