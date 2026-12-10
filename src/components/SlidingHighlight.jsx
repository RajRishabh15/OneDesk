import { useEffect, useState } from 'react';

const PERSISTED_STATE = new Map();

function measureRelativeToContainer(target, container) {
  let x = 0;
  let y = 0;
  let el = target;

  while (el && el !== container && container.contains(el)) {
    x += el.offsetLeft;
    y += el.offsetTop;
    el = el.offsetParent;
  }

  if (el === container) {
    return {
      x,
      y,
      w: target.offsetWidth,
      h: target.offsetHeight,
    };
  }

  const cRect = container.getBoundingClientRect();
  const tRect = target.getBoundingClientRect();
  return {
    x: tRect.left - cRect.left + container.scrollLeft,
    y: tRect.top - cRect.top + container.scrollTop,
    w: target.offsetWidth || tRect.width,
    h: target.offsetHeight || tRect.height,
  };
}

function escapeKey(val) {
  const s = String(val);
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(s);
  }
  return s.replace(/["\\]/g, '\\$&');
}

/**
 * Shared sliding highlight indicator for segmented controls, tab strips, and nav docks.
 * Tag each option element inside `containerRef` with `data-slide-key="<value>"`.
 */
export default function SlidingIndicator({
  containerRef,
  activeKey,
  persistKey = null,
  className = '',
  style = {},
  bottomAccent = false,
  insetY = 0,
  insetX = 0,
  observeKey = '',
}) {
  const [state, setState] = useState(() => {
    const saved = persistKey ? PERSISTED_STATE.get(persistKey) : null;
    if (saved && saved.rect && saved.key !== activeKey && activeKey != null) {
      return { rect: saved.rect, animated: false };
    }
    return { rect: null, animated: false };
  });

  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;

    let raf1 = 0;
    let raf2 = 0;

    const findAndMeasure = () => {
      if (activeKey === null || activeKey === undefined || activeKey === '') {
        return null;
      }
      const target = container.querySelector(`[data-slide-key="${escapeKey(activeKey)}"]`);
      if (!target) return null;
      const m = measureRelativeToContainer(target, container);
      if (m.w <= 0 || m.h <= 0) return null;
      const rect = {
        x: Math.round((m.x + insetX) * 10) / 10,
        y: Math.round((m.y + insetY) * 10) / 10,
        w: Math.max(0, Math.round((m.w - insetX * 2) * 10) / 10),
        h: Math.max(0, Math.round((m.h - insetY * 2) * 10) / 10),
      };
      return rect;
    };

    const saved = persistKey ? PERSISTED_STATE.get(persistKey) : null;
    const shouldGlideFromPersisted = Boolean(
      saved && saved.rect && saved.key !== activeKey && activeKey != null
    );

    raf1 = requestAnimationFrame(() => {
      if (shouldGlideFromPersisted) {
        setState((prev) => ({ rect: prev.rect || saved.rect, animated: true }));
        raf2 = requestAnimationFrame(() => {
          const nextRect = findAndMeasure();
          if (persistKey && nextRect) {
            PERSISTED_STATE.set(persistKey, { key: activeKey, rect: nextRect });
          }
          if (nextRect && container.scrollWidth > container.clientWidth + 2) {
            const cLeft = container.scrollLeft;
            const cWidth = container.clientWidth;
            if (nextRect.x < cLeft + 8) {
              container.scrollTo({ left: Math.max(0, nextRect.x - 12), behavior: 'smooth' });
            } else if (nextRect.x + nextRect.w > cLeft + cWidth - 8) {
              container.scrollTo({ left: nextRect.x + nextRect.w - cWidth + 12, behavior: 'smooth' });
            }
          }
          setState({ rect: nextRect, animated: true });
        });
      } else {
        const nextRect = findAndMeasure();
        if (persistKey && nextRect) {
          PERSISTED_STATE.set(persistKey, { key: activeKey, rect: nextRect });
        }
        if (nextRect && container.scrollWidth > container.clientWidth + 2) {
          const cLeft = container.scrollLeft;
          const cWidth = container.clientWidth;
          if (nextRect.x < cLeft + 8) {
            container.scrollTo({ left: Math.max(0, nextRect.x - 12), behavior: 'smooth' });
          } else if (nextRect.x + nextRect.w > cLeft + cWidth - 8) {
            container.scrollTo({ left: nextRect.x + nextRect.w - cWidth + 12, behavior: 'smooth' });
          }
        }
        setState((prev) => ({
          rect: nextRect,
          animated: prev.rect !== null && prev.animated,
        }));
        if (nextRect) {
          raf2 = requestAnimationFrame(() => {
            setState((prev) => (prev.animated ? prev : { ...prev, animated: true }));
          });
        }
      }
    });

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        const nextRect = findAndMeasure();
        if (nextRect) {
          if (persistKey) {
            PERSISTED_STATE.set(persistKey, { key: activeKey, rect: nextRect });
          }
          setState((prev) => ({
            rect: nextRect,
            animated: prev.rect !== null ? prev.animated : false,
          }));
        }
      });
      ro.observe(container);
      const target =
        activeKey !== null && activeKey !== undefined && activeKey !== ''
          ? container.querySelector(`[data-slide-key="${escapeKey(activeKey)}"]`)
          : null;
      if (target) ro.observe(target);
    }

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (ro) ro.disconnect();
    };
  }, [containerRef, activeKey, persistKey, insetX, insetY, observeKey]);

  const { rect, animated } = state;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 0,
        width: rect ? `${rect.w}px` : 0,
        height: rect ? `${rect.h}px` : 0,
        transform: rect ? `translate3d(${rect.x}px, ${rect.y}px, 0)` : 'translate3d(0, 0, 0)',
        opacity: rect ? 1 : 0,
        transition: animated
          ? 'transform 300ms cubic-bezier(0.22, 1.12, 0.36, 1), width 300ms cubic-bezier(0.22, 1.12, 0.36, 1), height 260ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 180ms ease'
          : 'opacity 150ms ease',
        willChange: 'transform, width',
        ...style,
      }}
    >
      {bottomAccent && (
        <span
          className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-[3px] w-4 rounded-full"
          style={{ background: 'var(--accent-gradient)' }}
        />
      )}
    </span>
  );
}
