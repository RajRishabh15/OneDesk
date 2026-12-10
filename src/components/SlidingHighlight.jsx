import { useEffect, useRef } from 'react';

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

function shouldReduceMotion() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ||
      document.documentElement.classList.contains('reduce-bounciness')
  );
}

/**
 * Shared sliding highlight indicator for segmented controls, tab strips, and nav docks.
 * Uses real-time damped spring physics + velocity-driven liquid squash/stretch & wobble
 * directly on GPU transforms for a buttery, springy, squiggly glide across tabs.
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
  const elRef = useRef(null);
  const springRef = useRef({
    initialized: false,
    lastKey: activeKey,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    vx: 0,
    vy: 0,
    vw: 0,
    vh: 0,
    target: null,
    wobbleTime: 0,
    wobbleEnergy: 0,
    rafId: 0,
    lastTs: 0,
  });

  useEffect(() => {
    const container = containerRef?.current;
    const indicator = elRef.current;
    if (!container || !indicator) return;

    const sp = springRef.current;
    let measureRaf1 = 0;
    let measureRaf2 = 0;

    const findAndMeasure = () => {
      if (activeKey === null || activeKey === undefined || activeKey === '') {
        return null;
      }
      const target = container.querySelector(`[data-slide-key="${escapeKey(activeKey)}"]`);
      if (!target) return null;
      const m = measureRelativeToContainer(target, container);
      if (m.w <= 0 || m.h <= 0) return null;
      return {
        x: Math.round((m.x + insetX) * 10) / 10,
        y: Math.round((m.y + insetY) * 10) / 10,
        w: Math.max(0, Math.round((m.w - insetX * 2) * 10) / 10),
        h: Math.max(0, Math.round((m.h - insetY * 2) * 10) / 10),
      };
    };

    const scrollActiveIntoView = (rect) => {
      if (!rect || container.scrollWidth <= container.clientWidth + 2) return;
      const cLeft = container.scrollLeft;
      const cWidth = container.clientWidth;
      if (rect.x < cLeft + 8) {
        container.scrollTo({ left: Math.max(0, rect.x - 12), behavior: 'smooth' });
      } else if (rect.x + rect.w > cLeft + cWidth - 8) {
        container.scrollTo({ left: rect.x + rect.w - cWidth + 12, behavior: 'smooth' });
      }
    };

    const applyDomTransform = (x, y, w, h, sx = 1, sy = 1, skew = 0, visible = true) => {
      indicator.style.width = `${w.toFixed(2)}px`;
      indicator.style.height = `${h.toFixed(2)}px`;
      indicator.style.opacity = visible ? '1' : '0';
      indicator.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) skewX(${skew.toFixed(2)}deg)`;
    };

    const stopLoop = () => {
      if (sp.rafId) {
        cancelAnimationFrame(sp.rafId);
        sp.rafId = 0;
      }
      sp.lastTs = 0;
    };

    const stepPhysics = (ts) => {
      const target = sp.target;
      if (!target) {
        applyDomTransform(sp.x, sp.y, sp.w, sp.h, 1, 1, 0, false);
        stopLoop();
        return;
      }

      if (!sp.lastTs) sp.lastTs = ts;
      const rawDt = (ts - sp.lastTs) / 1000;
      sp.lastTs = ts;
      const dt = Math.min(0.032, Math.max(0.001, rawDt));

      const reduced = shouldReduceMotion();
      // Underdamped spring constants for buttery overshoot + liquid settle
      const kPos = reduced ? 380 : 210;
      const cPos = reduced ? 39 : 17.5; // zeta ~0.60 when bouncy for silky spring rebound
      const kSize = reduced ? 420 : 245;
      const cSize = reduced ? 41 : 19.2;

      // Sub-step physics (2 substeps) for ultra-stable high-refresh smoothness
      const steps = 2;
      const hDt = dt / steps;
      for (let i = 0; i < steps; i++) {
        const ax = (target.x - sp.x) * kPos - sp.vx * cPos;
        const ay = (target.y - sp.y) * kPos - sp.vy * cPos;
        const aw = (target.w - sp.w) * kSize - sp.vw * cSize;
        const ah = (target.h - sp.h) * kSize - sp.vh * cSize;

        sp.vx += ax * hDt;
        sp.vy += ay * hDt;
        sp.vw += aw * hDt;
        sp.vh += ah * hDt;

        sp.x += sp.vx * hDt;
        sp.y += sp.vy * hDt;
        sp.w = Math.max(0, sp.w + sp.vw * hDt);
        sp.h = Math.max(0, sp.h + sp.vh * hDt);
      }

      sp.wobbleTime += dt;
      sp.wobbleEnergy *= Math.exp((reduced ? -18 : -6.8) * dt);

      // Liquid squash/stretch + gentle organic squiggle driven smoothly by spring velocity & energy
      let sx = 1;
      let sy = 1;
      let skew = 0;

      if (!reduced) {
        const speedX = Math.abs(sp.vx);
        const speedY = Math.abs(sp.vy);
        const stretchX = Math.min(0.16, speedX / 2100);
        const stretchY = Math.min(0.16, speedY / 2100);
        const wobbleWave = Math.sin(sp.wobbleTime * 22) * sp.wobbleEnergy;

        sx = 1 + stretchX - stretchY * 0.45 + wobbleWave * 0.045;
        sy = 1 + stretchY - stretchX * 0.48 - wobbleWave * 0.042;
        const velLean = Math.max(-5.5, Math.min(5.5, -sp.vx / 240));
        skew = velLean + Math.cos(sp.wobbleTime * 19) * sp.wobbleEnergy * 2.8;
      }

      const settled =
        Math.abs(target.x - sp.x) < 0.08 &&
        Math.abs(target.y - sp.y) < 0.08 &&
        Math.abs(target.w - sp.w) < 0.08 &&
        Math.abs(target.h - sp.h) < 0.08 &&
        Math.abs(sp.vx) < 0.4 &&
        Math.abs(sp.vy) < 0.4 &&
        Math.abs(sp.vw) < 0.4 &&
        Math.abs(sp.vh) < 0.4 &&
        sp.wobbleEnergy < 0.01;

      if (settled) {
        sp.x = target.x;
        sp.y = target.y;
        sp.w = target.w;
        sp.h = target.h;
        sp.vx = 0;
        sp.vy = 0;
        sp.vw = 0;
        sp.vh = 0;
        sp.wobbleEnergy = 0;
        applyDomTransform(sp.x, sp.y, sp.w, sp.h, 1, 1, 0, true);
        stopLoop();
        return;
      }

      applyDomTransform(sp.x, sp.y, sp.w, sp.h, sx, sy, skew, true);
      sp.rafId = requestAnimationFrame(stepPhysics);
    };

    const startSpringTo = (nextRect, animateFromRect = null) => {
      if (!nextRect) {
        sp.target = null;
        sp.initialized = false;
        applyDomTransform(0, 0, 0, 0, 1, 1, 0, false);
        stopLoop();
        return;
      }

      if (persistKey) {
        PERSISTED_STATE.set(persistKey, { key: activeKey, rect: nextRect });
      }

      if (animateFromRect && !sp.initialized) {
        sp.x = animateFromRect.x;
        sp.y = animateFromRect.y;
        sp.w = animateFromRect.w;
        sp.h = animateFromRect.h;
        sp.initialized = true;
      }

      if (!sp.initialized) {
        sp.x = nextRect.x;
        sp.y = nextRect.y;
        sp.w = nextRect.w;
        sp.h = nextRect.h;
        sp.vx = 0;
        sp.vy = 0;
        sp.vw = 0;
        sp.vh = 0;
        sp.wobbleEnergy = 0;
        sp.target = nextRect;
        sp.initialized = true;
        applyDomTransform(sp.x, sp.y, sp.w, sp.h, 1, 1, 0, true);
        return;
      }

      const movedDist = Math.hypot(nextRect.x - sp.x, nextRect.y - sp.y);
      const keyChanged = sp.lastKey !== activeKey;
      sp.lastKey = activeKey;
      sp.target = nextRect;

      if (keyChanged && movedDist > 4 && !shouldReduceMotion()) {
        // Trigger lively liquid squish wave on tab switch
        sp.wobbleTime = 0;
        sp.wobbleEnergy = Math.min(1, movedDist / 120);
      }

      if (!sp.rafId) {
        sp.lastTs = 0;
        sp.rafId = requestAnimationFrame(stepPhysics);
      }
    };

    const saved = persistKey ? PERSISTED_STATE.get(persistKey) : null;
    const savedValid = Boolean(
      saved &&
        saved.rect &&
        saved.key !== activeKey &&
        activeKey != null &&
        saved.rect.x + saved.rect.w <= container.scrollWidth + 40
    );

    if (savedValid && !sp.initialized) {
      applyDomTransform(saved.rect.x, saved.rect.y, saved.rect.w, saved.rect.h, 1, 1, 0, true);
    }

    if (sp.initialized && !savedValid) {
      const nextRect = findAndMeasure();
      if (nextRect) {
        scrollActiveIntoView(nextRect);
        startSpringTo(nextRect);
      }
    } else {
      measureRaf1 = requestAnimationFrame(() => {
        const nextRect = findAndMeasure();
        if (savedValid) {
          measureRaf2 = requestAnimationFrame(() => {
            const settledTarget = findAndMeasure() || nextRect;
            scrollActiveIntoView(settledTarget);
            startSpringTo(settledTarget, saved.rect);
          });
        } else {
          scrollActiveIntoView(nextRect);
          startSpringTo(nextRect);
        }
      });
    }

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        const nextRect = findAndMeasure();
        if (nextRect) {
          startSpringTo(nextRect);
        }
      });
      ro.observe(container);
      const targetEl =
        activeKey !== null && activeKey !== undefined && activeKey !== ''
          ? container.querySelector(`[data-slide-key="${escapeKey(activeKey)}"]`)
          : null;
      if (targetEl) ro.observe(targetEl);
    }

    return () => {
      cancelAnimationFrame(measureRaf1);
      cancelAnimationFrame(measureRaf2);
      stopLoop();
      if (ro) ro.disconnect();
    };
  }, [containerRef, activeKey, persistKey, insetX, insetY, observeKey]);

  return (
    <span
      ref={elRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 0,
        opacity: 0,
        transformOrigin: 'center center',
        willChange: 'transform, width, height',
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
