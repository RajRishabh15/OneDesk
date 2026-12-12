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

function writeIndicatorDom(indicator, x, y, w, h, sx = 1, sy = 1, skew = 0, visible = true) {
  indicator.style.width = `${w.toFixed(2)}px`;
  indicator.style.height = `${h.toFixed(2)}px`;
  indicator.style.opacity = visible ? '1' : '0';
  indicator.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) skewX(${skew.toFixed(2)}deg)`;
}

function stopSpringRaf(sp) {
  if (sp.rafId) {
    cancelAnimationFrame(sp.rafId);
    sp.rafId = 0;
  }
  sp.lastTs = 0;
}

function runSpringLoop(indicator, sp) {
  if (sp.rafId) return;
  sp.lastTs = 0;

  const tick = (ts) => {
    const target = sp.target;
    if (!target) {
      writeIndicatorDom(indicator, sp.x, sp.y, sp.w, sp.h, 1, 1, 0, false);
      stopSpringRaf(sp);
      return;
    }

    if (!sp.lastTs) sp.lastTs = ts;
    const rawDt = (ts - sp.lastTs) / 1000;
    sp.lastTs = ts;
    const dt = Math.min(0.032, Math.max(0.001, rawDt));

    const reduced = shouldReduceMotion();
    const kPos = reduced ? 380 : sp.holding ? 260 : 210;
    const cPos = reduced ? 39 : sp.holding ? 20 : 17.5;
    const kSize = reduced ? 420 : 250;
    const cSize = reduced ? 41 : 19.5;

    const sub = 2;
    const hDt = dt / sub;
    for (let i = 0; i < sub; i++) {
      sp.vx += ((target.x - sp.x) * kPos - sp.vx * cPos) * hDt;
      sp.vy += ((target.y - sp.y) * kPos - sp.vy * cPos) * hDt;
      sp.vw += ((target.w - sp.w) * kSize - sp.vw * cSize) * hDt;
      sp.vh += ((target.h - sp.h) * kSize - sp.vh * cSize) * hDt;
      sp.x += sp.vx * hDt;
      sp.y += sp.vy * hDt;
      sp.w = Math.max(0, sp.w + sp.vw * hDt);
      sp.h = Math.max(0, sp.h + sp.vh * hDt);
    }

    sp.wobbleTime += dt;
    sp.wobbleEnergy *= Math.exp((reduced ? -18 : -6.8) * dt);

    let sx = 1;
    let sy = 1;
    let skew = 0;
    if (!reduced) {
      const stretchX = Math.min(0.18, Math.abs(sp.vx) / 1950);
      const stretchY = Math.min(0.18, Math.abs(sp.vy) / 1950);
      const wave = Math.sin(sp.wobbleTime * 22) * sp.wobbleEnergy;
      sx = 1 + stretchX - stretchY * 0.45 + wave * 0.045;
      sy = 1 + stretchY - stretchX * 0.48 - wave * 0.042;
      const lean = Math.max(-6, Math.min(6, -sp.vx / 225));
      skew = lean + Math.cos(sp.wobbleTime * 19) * sp.wobbleEnergy * 2.6;
    }

    const settled =
      !sp.holding &&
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
      writeIndicatorDom(indicator, sp.x, sp.y, sp.w, sp.h, 1, 1, 0, true);
      stopSpringRaf(sp);
      return;
    }

    writeIndicatorDom(indicator, sp.x, sp.y, sp.w, sp.h, sx, sy, skew, true);
    sp.rafId = requestAnimationFrame(tick);
  };

  sp.rafId = requestAnimationFrame(tick);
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
  interactive = true,
}) {
  const elRef = useRef(null);
  const latestRef = useRef({ activeKey, persistKey, insetX, insetY });
  latestRef.current = { activeKey, persistKey, insetX, insetY };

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
    holding: false,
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

    const startSpringTo = (nextRect, animateFromRect = null) => {
      if (!nextRect) {
        sp.target = null;
        sp.initialized = false;
        writeIndicatorDom(indicator, 0, 0, 0, 0, 1, 1, 0, false);
        stopSpringRaf(sp);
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
        writeIndicatorDom(indicator, sp.x, sp.y, sp.w, sp.h, 1, 1, 0, true);
        return;
      }

      const movedDist = Math.hypot(nextRect.x - sp.x, nextRect.y - sp.y);
      const keyChanged = sp.lastKey !== activeKey;
      sp.lastKey = activeKey;
      sp.target = nextRect;

      if (keyChanged && movedDist > 4 && !shouldReduceMotion()) {
        sp.wobbleTime = 0;
        sp.wobbleEnergy = Math.min(1, movedDist / 120);
      }

      runSpringLoop(indicator, sp);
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
      writeIndicatorDom(indicator, saved.rect.x, saved.rect.y, saved.rect.w, saved.rect.h, 1, 1, 0, true);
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
      stopSpringRaf(sp);
      if (ro) ro.disconnect();
    };
  }, [containerRef, activeKey, persistKey, insetX, insetY, observeKey]);

  // Interactive Touch & Pointer Scrubbing directly across tab items / mobile dock
  useEffect(() => {
    const container = containerRef?.current;
    const indicator = elRef.current;
    if (!interactive || !container || !indicator) return;

    const isScrollableX = container.scrollWidth > container.clientWidth + 6;
    const prevTouchAction = container.style.touchAction;
    if (!isScrollableX) {
      container.dataset.slideScrub = 'true';
      container.style.touchAction = 'pan-y';
    } else {
      delete container.dataset.slideScrub;
    }

    const sp = springRef.current;
    let dispatchingProgrammatic = false;
    let suppressClickUntil = 0;

    const scrub = {
      down: false,
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      candidates: [],
      hovered: null,
    };

    const measureCandidates = () => {
      const { insetX: ix, insetY: iy } = latestRef.current;
      const els = Array.from(container.querySelectorAll('[data-slide-key]'));
      return els
        .map((el) => {
          const key = el.getAttribute('data-slide-key');
          const m = measureRelativeToContainer(el, container);
          if (!key || m.w <= 0 || m.h <= 0) return null;
          return {
            key,
            clickTarget: el.closest('a, button') || el,
            rect: {
              x: Math.round((m.x + ix) * 10) / 10,
              y: Math.round((m.y + iy) * 10) / 10,
              w: Math.max(0, Math.round((m.w - ix * 2) * 10) / 10),
              h: Math.max(0, Math.round((m.h - iy * 2) * 10) / 10),
            },
          };
        })
        .filter(Boolean);
    };

    const driveSpringTo = (targetRect, boostWobble = false) => {
      if (!targetRect) return;
      sp.target = targetRect;
      if (!sp.initialized) {
        sp.x = targetRect.x;
        sp.y = targetRect.y;
        sp.w = targetRect.w;
        sp.h = targetRect.h;
        sp.initialized = true;
      }
      if (boostWobble && !shouldReduceMotion()) {
        sp.wobbleTime = 0;
        sp.wobbleEnergy = Math.max(sp.wobbleEnergy, 0.55);
      }
      runSpringLoop(indicator, sp);
    };

    const onCaptureClick = (e) => {
      if (!dispatchingProgrammatic && performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (container.scrollWidth > container.clientWidth + 6) return;
      if (e.target.closest?.('[data-no-slide-scrub="true"]')) return;
      const cands = measureCandidates();
      if (cands.length < 2) return;

      scrub.down = true;
      scrub.active = false;
      scrub.pointerId = e.pointerId;
      scrub.startX = e.clientX;
      scrub.startY = e.clientY;
      scrub.candidates = cands;
      scrub.hovered = null;
    };

    const onPointerMove = (e) => {
      if (!scrub.down || e.pointerId !== scrub.pointerId) return;
      const dx = e.clientX - scrub.startX;
      const dy = e.clientY - scrub.startY;

      if (!scrub.active) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          scrub.down = false;
          return;
        }
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.1) return;
        scrub.active = true;
        sp.holding = true;
      }

      const cRect = container.getBoundingClientRect();
      const localX = e.clientX - cRect.left + container.scrollLeft;

      let best = scrub.candidates[0];
      let bestDist = Infinity;
      for (const c of scrub.candidates) {
        const cx = c.rect.x + c.rect.w * 0.5;
        const d = Math.abs(localX - cx);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }

      const first = scrub.candidates[0].rect;
      const last = scrub.candidates[scrub.candidates.length - 1].rect;
      const minCenter = first.x + first.w * 0.5;
      const maxCenter = last.x + last.w * 0.5;
      const clampedCenter = Math.max(minCenter, Math.min(maxCenter, localX));
      const freeX = clampedCenter - best.rect.w * 0.5;
      const magnetX = freeX * 0.76 + best.rect.x * 0.24;

      const crossedNewTab = scrub.hovered?.key !== best.key;
      scrub.hovered = best;
      driveSpringTo(
        {
          x: magnetX,
          y: best.rect.y,
          w: best.rect.w,
          h: best.rect.h,
        },
        crossedNewTab
      );
    };

    const finishScrub = () => {
      if (!scrub.down) return;
      const wasActive = scrub.active;
      const winner = scrub.hovered;
      scrub.down = false;
      scrub.active = false;
      sp.holding = false;
      scrub.pointerId = null;
      scrub.hovered = null;

      if (!wasActive) return;

      suppressClickUntil = performance.now() + 90;

      const curKey = String(latestRef.current.activeKey ?? '');
      if (winner && winner.key !== curKey) {
        if (latestRef.current.persistKey) {
          PERSISTED_STATE.set(latestRef.current.persistKey, {
            key: winner.key,
            rect: winner.rect,
          });
        }
        driveSpringTo(winner.rect, true);
        dispatchingProgrammatic = true;
        try {
          winner.clickTarget.click();
        } finally {
          dispatchingProgrammatic = false;
        }
      } else {
        const activeCand = scrub.candidates.find((c) => c.key === curKey);
        if (activeCand) driveSpringTo(activeCand.rect, true);
      }
    };

    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    container.addEventListener('click', onCaptureClick, true);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', finishScrub);
    window.addEventListener('pointercancel', finishScrub);

    return () => {
      sp.holding = false;
      container.style.touchAction = prevTouchAction;
      delete container.dataset.slideScrub;
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('click', onCaptureClick, true);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishScrub);
      window.removeEventListener('pointercancel', finishScrub);
    };
  }, [containerRef, interactive, observeKey]);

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
