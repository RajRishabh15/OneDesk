import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Find the first visible DOM element matching a comma-separated CSS selector list.
 * Respects priority order so earlier selectors win when multiple match.
 */
function findVisibleTarget(selectorList) {
  if (!selectorList || typeof document === 'undefined') return null;
  const parts = selectorList
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const sel of parts) {
    let nodes;
    try {
      nodes = document.querySelectorAll(sel);
    } catch {
      continue;
    }
    for (const el of nodes) {
      if (el.closest('[data-odee-ui="true"]')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) continue;
      const style = window.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        parseFloat(style.opacity || '1') <= 0.02
      ) {
        continue;
      }
      return el;
    }
  }
  return null;
}

/**
 * Ray-intersect from the center of a rectangle toward (tx, ty),
 * returning the perimeter point expanded outward by `pad` pixels.
 */
function pointOnRectBoundary(rect, tx, ty, pad = 6) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  const hw = rect.width / 2 + pad;
  const hh = rect.height / 2 + pad;

  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
    return { x: cx, y: rect.top - pad };
  }

  const scaleX = Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY);

  return {
    x: cx + dx * t,
    y: cy + dy * t,
  };
}

/**
 * Renders a smooth, live-tracking colored curved arrow and spotlight ring
 * in Odee's active palette color pointing from Odee to the taught element.
 */
export default function OdeePointerOverlay({
  active,
  targetSelector,
  stepKey,
  palette,
  orbRef,
  cardRef,
}) {
  const rawUid = useId().replace(/:/g, '');
  const gradId = `odee-ptr-grad-${rawUid}`;
  const glowId = `odee-ptr-glow-${rawUid}`;

  const rootRef = useRef(null);
  const pathRef = useRef(null);
  const glowPathRef = useRef(null);
  const flowPathRef = useRef(null);
  const headRef = useRef(null);
  const startDotRef = useRef(null);
  const travelDotRef = useRef(null);
  const ringRef = useRef(null);
  const badgeRef = useRef(null);

  const stateRef = useRef({
    active: false,
    targetSelector: '',
    stepKey: '',
    lastStepKey: '',
    wasVisible: false,
    lastTs: 0,
    drawStartTs: 0,
    // Interpolated values
    sx: 0,
    sy: 0,
    cx: 0,
    cy: 0,
    ex: 0,
    ey: 0,
    bx: 0,
    by: 0,
    bw: 0,
    bh: 0,
    br: 16,
    opacity: 0,
  });

  stateRef.current.active = Boolean(active);
  stateRef.current.targetSelector = targetSelector || '';
  stateRef.current.stepKey = stepKey || '';

  // Gently scroll off-screen target elements into view when changing guide steps
  useEffect(() => {
    if (!active || !targetSelector) return;
    const timer = setTimeout(() => {
      const el = findVisibleTarget(targetSelector);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const safeTop = 72;
      const safeBottom = window.innerHeight - 92;
      if (r.top < safeTop || r.bottom > safeBottom) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [active, targetSelector, stepKey]);

  // Frame-rate independent smooth SVG geometry & traveling particle animation loop
  useEffect(() => {
    let rafId = 0;

    function tick(now) {
      const st = stateRef.current;
      const dt = st.lastTs ? Math.min(0.05, (now - st.lastTs) / 1000) : 0.016;
      st.lastTs = now;

      const el = st.active ? findVisibleTarget(st.targetSelector) : null;
      const orbEl = orbRef?.current;
      const cardEl = cardRef?.current;

      const hasGeometry = Boolean(el && (orbEl || cardEl));

      if (hasGeometry) {
        const tRect = el.getBoundingClientRect();
        const oRect = orbEl ? orbEl.getBoundingClientRect() : null;
        const cRect = cardEl ? cardEl.getBoundingClientRect() : null;

        const tx = tRect.left + tRect.width / 2;
        const ty = tRect.top + tRect.height / 2;

        // Pick whichever source perimeter (Odee card edge vs Odee orb edge) is cleanest & closest
        let srcPt = null;
        if (oRect && cRect) {
          const oEdge = pointOnRectBoundary(oRect, tx, ty, 5);
          const cEdge = pointOnRectBoundary(cRect, tx, ty, 4);
          const oDist = Math.hypot(tx - oEdge.x, ty - oEdge.y);
          const cDist = Math.hypot(tx - cEdge.x, ty - cEdge.y);
          srcPt = oDist < cDist - 12 ? oEdge : cEdge;
        } else if (oRect) {
          srcPt = pointOnRectBoundary(oRect, tx, ty, 5);
        } else if (cRect) {
          srcPt = pointOnRectBoundary(cRect, tx, ty, 4);
        }

        const dstPt = pointOnRectBoundary(tRect, srcPt.x, srcPt.y, 10);
        const sx = srcPt.x;
        const sy = srcPt.y;
        const ex = dstPt.x;
        const ey = dstPt.y;

        const dx = ex - sx;
        const dy = ey - sy;
        const dist = Math.max(1, Math.hypot(dx, dy));

        // Compute organic curve bowing cleanly away from Odee card center
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2;
        const refRect = cRect || oRect;
        const refCx = refRect.left + refRect.width / 2;
        const refCy = refRect.top + refRect.height / 2;
        const px = -dy / dist;
        const py = dx / dist;
        const dot = px * (mx - refCx) + py * (my - refCy);
        const sign = dot >= 0 ? 1 : -1;
        const bend = Math.min(86, Math.max(20, dist * 0.22));
        const cx = mx + sign * px * bend;
        const cy = my + sign * py * bend;

        // Read border radius subtly to match target shape
        const compStyle = window.getComputedStyle(el);
        const parsedRad = parseFloat(compStyle.borderRadius || '16');
        const targetR = Number.isFinite(parsedRad) ? Math.min(28, Math.max(10, parsedRad + 4)) : 16;

        const boxPad = 5;
        const bx = tRect.left - boxPad;
        const by = tRect.top - boxPad;
        const bw = tRect.width + boxPad * 2;
        const bh = tRect.height + boxPad * 2;

        // Restart draw extension whenever newly shown or switching step
        if (!st.wasVisible) {
          st.sx = sx;
          st.sy = sy;
          st.cx = cx;
          st.cy = cy;
          st.ex = ex;
          st.ey = ey;
          st.bx = bx;
          st.by = by;
          st.bw = bw;
          st.bh = bh;
          st.br = targetR;
          st.drawStartTs = now;
          st.lastStepKey = st.stepKey;
          st.wasVisible = true;
        } else {
          if (st.lastStepKey !== st.stepKey) {
            st.drawStartTs = now;
            st.lastStepKey = st.stepKey;
          }
          const lerpAlpha = 1 - Math.exp(-15 * dt);
          st.sx += (sx - st.sx) * lerpAlpha;
          st.sy += (sy - st.sy) * lerpAlpha;
          st.cx += (cx - st.cx) * lerpAlpha;
          st.cy += (cy - st.cy) * lerpAlpha;
          st.ex += (ex - st.ex) * lerpAlpha;
          st.ey += (ey - st.ey) * lerpAlpha;
          st.bx += (bx - st.bx) * lerpAlpha;
          st.by += (by - st.by) * lerpAlpha;
          st.bw += (bw - st.bw) * lerpAlpha;
          st.bh += (bh - st.bh) * lerpAlpha;
          st.br += (targetR - st.br) * lerpAlpha;
        }

        // Fade out gently if anchor is practically overlapping target
        const desiredOpacity = dist > 26 ? 1 : 0;
        st.opacity += (desiredOpacity - st.opacity) * (1 - Math.exp(-14 * dt));
      } else {
        st.opacity += (0 - st.opacity) * (1 - Math.exp(-16 * dt));
        if (st.opacity < 0.015) {
          st.opacity = 0;
          st.wasVisible = false;
        }
      }

      if (rootRef.current) {
        rootRef.current.style.opacity = st.opacity.toFixed(3);
      }

      if (st.opacity > 0.01 && pathRef.current) {
        const d = `M ${st.sx.toFixed(1)} ${st.sy.toFixed(1)} Q ${st.cx.toFixed(1)} ${st.cy.toFixed(1)} ${st.ex.toFixed(1)} ${st.ey.toFixed(1)}`;
        pathRef.current.setAttribute('d', d);
        glowPathRef.current?.setAttribute('d', d);
        flowPathRef.current?.setAttribute('d', d);

        const totalLen = Math.max(1, pathRef.current.getTotalLength());
        const rawT = Math.min(1, Math.max(0, (now - st.drawStartTs) / 520));
        const drawT = 1 - Math.pow(1 - rawT, 3); // Cubic ease-out
        const visibleLen = Math.max(0.5, totalLen * drawT);

        // Smooth draw-in extension on main & glow paths
        pathRef.current.style.strokeDasharray = `${visibleLen.toFixed(1)} ${totalLen.toFixed(1)}`;
        if (glowPathRef.current) {
          glowPathRef.current.style.strokeDasharray = `${visibleLen.toFixed(1)} ${totalLen.toFixed(1)}`;
        }
        if (flowPathRef.current) {
          flowPathRef.current.style.strokeDashoffset = `${(-(now * 0.045) % 28).toFixed(1)}`;
          flowPathRef.current.style.opacity = drawT > 0.85 ? ((drawT - 0.85) / 0.15).toFixed(2) : '0';
        }

        // Position arrowhead right at current drawn tip with exact tangent angle + gentle idle bob
        const headPt = pathRef.current.getPointAtLength(visibleLen);
        const prevPt = pathRef.current.getPointAtLength(Math.max(0, visibleLen - 6));
        const angle = (Math.atan2(headPt.y - prevPt.y, headPt.x - prevPt.x) * 180) / Math.PI;
        const pulse = drawT >= 0.99 ? Math.sin(now * 0.005) * 1.6 : 0;

        if (headRef.current) {
          headRef.current.setAttribute(
            'transform',
            `translate(${headPt.x.toFixed(1)}, ${headPt.y.toFixed(1)}) rotate(${angle.toFixed(1)}) translate(${pulse.toFixed(1)}, 0)`
          );
          headRef.current.style.opacity = drawT > 0.08 ? '1' : '0';
        }

        if (startDotRef.current) {
          startDotRef.current.setAttribute('cx', st.sx.toFixed(1));
          startDotRef.current.setAttribute('cy', st.sy.toFixed(1));
        }

        // Traveling luminous droplet gliding smoothly from Odee along curve to element
        if (travelDotRef.current) {
          if (drawT > 0.75) {
            const loopT = ((now - st.drawStartTs) % 1650) / 1650;
            const easedLoop = loopT < 0.5
              ? 2 * loopT * loopT
              : 1 - Math.pow(-2 * loopT + 2, 2) / 2;
            const tp = pathRef.current.getPointAtLength(easedLoop * totalLen);
            const dotFade = Math.sin(loopT * Math.PI);
            travelDotRef.current.setAttribute('cx', tp.x.toFixed(1));
            travelDotRef.current.setAttribute('cy', tp.y.toFixed(1));
            travelDotRef.current.style.opacity = (dotFade * 0.95).toFixed(2);
          } else {
            travelDotRef.current.style.opacity = '0';
          }
        }

        // Target highlight ring + floating corner pointer dot
        if (ringRef.current) {
          ringRef.current.setAttribute('x', st.bx.toFixed(1));
          ringRef.current.setAttribute('y', st.by.toFixed(1));
          ringRef.current.setAttribute('width', Math.max(8, st.bw).toFixed(1));
          ringRef.current.setAttribute('height', Math.max(8, st.bh).toFixed(1));
          ringRef.current.setAttribute('rx', st.br.toFixed(1));
          ringRef.current.setAttribute('ry', st.br.toFixed(1));
        }

        if (badgeRef.current) {
          badgeRef.current.setAttribute('cx', (st.bx + st.bw).toFixed(1));
          badgeRef.current.setAttribute('cy', st.by.toFixed(1));
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [orbRef, cardRef]);

  const startColor = palette?.swatch?.[0] || '#bae6fd';
  const mainColor = palette?.dotColor || '#38bdf8';

  return createPortal(
    <svg
      ref={rootRef}
      data-odee-ui="true"
      aria-hidden="true"
      className="fixed inset-0 w-screen h-screen pointer-events-none z-[1140]"
      style={{ opacity: 0, overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={startColor} />
          <stop offset="100%" stopColor={mainColor} />
        </linearGradient>
        <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Breathing Spotlight Highlight Ring Around Target Element */}
      <rect
        ref={ringRef}
        fill={mainColor}
        fillOpacity="0.06"
        stroke={mainColor}
        strokeWidth="2.2"
        strokeOpacity="0.88"
        filter={`url(#${glowId})`}
        className="animate-odee-ring"
      />

      {/* Ambient Soft Halo Behind Curved Arrow */}
      <path
        ref={glowPathRef}
        fill="none"
        stroke={mainColor}
        strokeWidth="10"
        strokeOpacity="0.22"
        strokeLinecap="round"
      />

      {/* Main Crisp Odee-Colored Curved Shaft */}
      <path
        ref={pathRef}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        filter={`url(#${glowId})`}
      />

      {/* Flowing Dashed Light Stream Moving Toward Target */}
      <path
        ref={flowPathRef}
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="6 22"
      />

      {/* Origin Anchor Dot at Odee */}
      <circle
        ref={startDotRef}
        r="4.5"
        fill={startColor}
        stroke={mainColor}
        strokeWidth="1.5"
      />

      {/* Luminous Droplet Gliding From Odee to Target */}
      <circle
        ref={travelDotRef}
        r="4.2"
        fill="#ffffff"
        stroke={mainColor}
        strokeWidth="2"
        filter={`url(#${glowId})`}
        style={{ opacity: 0 }}
      />

      {/* Crisp Rounded Arrowhead Aligned Dynamically to Curve Tangent */}
      <g ref={headRef} filter={`url(#${glowId})`}>
        <path
          d="M -11 -6.5 L 1.5 0 L -11 6.5 L -8.2 0 Z"
          fill={mainColor}
          stroke="#ffffff"
          strokeOpacity="0.7"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>

      {/* Subtle Corner Pulse Dot on Highlighted Target */}
      <circle
        ref={badgeRef}
        r="3.5"
        fill={mainColor}
        stroke="#ffffff"
        strokeWidth="1.4"
        style={{ opacity: 0.9 }}
      />
    </svg>,
    document.body
  );
}
