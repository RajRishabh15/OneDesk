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
  onMobileDockChange,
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
  const outerHaloRef = useRef(null);
  const shimmerBoxRef = useRef(null);
  const bracketsRef = useRef(null);
  const impactRingRef = useRef(null);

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
    lastDock: null,
  });

  stateRef.current.active = Boolean(active);
  stateRef.current.targetSelector = targetSelector || '';
  stateRef.current.stepKey = stepKey || '';
  const dockCbRef = useRef(onMobileDockChange);
  dockCbRef.current = onMobileDockChange;

  function emitDock(nextDock) {
    if (stateRef.current.lastDock !== nextDock) {
      stateRef.current.lastDock = nextDock;
      dockCbRef.current?.(nextDock);
    }
  }

  // Gently scroll off-screen target elements into view using mobile header/dock safe bands
  useEffect(() => {
    if (!active || !targetSelector) {
      emitDock(null);
      return;
    }
    let settled = false;
    function scrollTargetIntoSafeView() {
      const el = findVisibleTarget(targetSelector);
      if (!el) return false;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isTablet = vw < 768;
      const r = el.getBoundingClientRect();
      const safeTop = isTablet ? 72 : 24;
      const safeBottom = isTablet ? vh - 96 : vh - 24;
      if (r.top < safeTop || r.bottom > safeBottom) {
        const blockMode = r.height > vh * 0.52 ? 'start' : 'center';
        el.scrollIntoView({ behavior: 'smooth', block: blockMode, inline: 'nearest' });
      }
      settled = true;
      return true;
    }
    const t1 = setTimeout(() => {
      scrollTargetIntoSafeView();
    }, 70);
    const t2 = setTimeout(() => {
      if (!settled) scrollTargetIntoSafeView();
    }, 220);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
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
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isSmall = vw < 640;
        const isTablet = vw < 768;

        const tRect = el.getBoundingClientRect();
        const oRect = orbEl ? orbEl.getBoundingClientRect() : null;
        const cRect = cardEl ? cardEl.getBoundingClientRect() : null;

        // Check if target is currently scrolled completely off-screen
        const targetOffscreen =
          tRect.bottom < 12 || tRect.top > vh - 12 || tRect.right < 8 || tRect.left > vw - 8;

        // On mobile/small screens, tell Odee card whether to dock opposite the target ('top' vs 'bottom')
        if (isTablet && !targetOffscreen) {
          const safeTopBand = 64;
          const safeBotBand = vh - 88;
          const spaceAboveT = Math.max(0, tRect.top - safeTopBand);
          const spaceBelowT = Math.max(0, safeBotBand - tRect.bottom);
          // Slight hysteresis so card doesn't jitter while scrolling
          const curDock = stateRef.current.lastDock;
          if (curDock === 'top' && spaceBelowT > spaceAboveT + 42) {
            emitDock('bottom');
          } else if (curDock === 'bottom' && spaceAboveT > spaceBelowT + 42) {
            emitDock('top');
          } else if (!curDock) {
            emitDock(spaceBelowT >= spaceAboveT ? 'bottom' : 'top');
          }
        } else {
          emitDock(null);
        }

        // Clamp highlight box inside visible screen bounds so full-width mobile elements never clip
        const boxPad = isSmall ? 4 : 6;
        const hMargin = isSmall ? 6 : 8;
        const vTopMargin = isTablet ? 58 : 6;
        const vBotMargin = vh - 6;

        const rawBx = tRect.left - boxPad;
        const rawBy = tRect.top - boxPad;
        const rawBx2 = tRect.right + boxPad;
        const rawBy2 = tRect.bottom + boxPad;

        const bx = Math.max(hMargin, Math.min(rawBx, vw - hMargin - 20));
        const by = Math.max(vTopMargin, Math.min(rawBy, vBotMargin - 20));
        const bx2 = Math.max(bx + 20, Math.min(rawBx2, vw - hMargin));
        const by2 = Math.max(by + 20, Math.min(rawBy2, vBotMargin));
        const bw = bx2 - bx;
        const bh = by2 - by;

        const visBoxRect = { left: bx, top: by, right: bx2, bottom: by2, width: bw, height: bh };
        const tx = bx + bw / 2;
        const ty = by + bh / 2;

        // On mobile tutorial mode, always shoot arrow straight out from Odee card edge toward visible box
        let srcPt = null;
        if (isTablet && cRect) {
          srcPt = pointOnRectBoundary(cRect, tx, ty, 3);
        } else if (oRect && cRect) {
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

        const dstPt = pointOnRectBoundary(visBoxRect, srcPt.x, srcPt.y, isSmall ? 3 : 4);
        const sx = srcPt.x;
        const sy = srcPt.y;
        const ex = dstPt.x;
        const ey = dstPt.y;

        const dx = ex - sx;
        const dy = ey - sy;
        const dist = Math.max(1, Math.hypot(dx, dy));

        // Compute viewport-contained organic Bezier curve bowing safely inside narrow screens
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2;
        const refRect = cRect || oRect;
        const refCx = refRect.left + refRect.width / 2;
        const refCy = refRect.top + refRect.height / 2;
        const px = -dy / dist;
        const py = dx / dist;
        const maxBend = isSmall ? 32 : isTablet ? 44 : 76;
        const bend = Math.min(maxBend, Math.max(10, dist * (isSmall ? 0.14 : 0.21)));

        const c1x = mx + px * bend;
        const c1y = my + py * bend;
        const c2x = mx - px * bend;
        const c2y = my - py * bend;
        const c1InBounds =
          Math.min(c1x - 14, vw - 14 - c1x, c1y - 14, vh - 14 - c1y);
        const c2InBounds =
          Math.min(c2x - 14, vw - 14 - c2x, c2y - 14, vh - 14 - c2y);

        let sign;
        if (Math.min(c1InBounds, c2InBounds) < 0 && Math.abs(c1InBounds - c2InBounds) > 8) {
          sign = c1InBounds >= c2InBounds ? 1 : -1;
        } else {
          const dot = px * (mx - refCx) + py * (my - refCy);
          sign = dot >= 0 ? 1 : -1;
        }

        const cx = Math.max(14, Math.min(vw - 14, mx + sign * px * bend));
        const cy = Math.max(14, Math.min(vh - 14, my + sign * py * bend));

        // Read border radius subtly to match target shape
        const compStyle = window.getComputedStyle(el);
        const parsedRad = parseFloat(compStyle.borderRadius || '16');
        const targetR = Number.isFinite(parsedRad) ? Math.min(isSmall ? 22 : 28, Math.max(8, parsedRad + 4)) : 16;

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

        // Fade out gently if anchor is overlapping target or target scrolled off-screen
        const desiredOpacity = !targetOffscreen && dist > 18 ? 1 : 0;
        st.opacity += (desiredOpacity - st.opacity) * (1 - Math.exp(-14 * dt));
      } else {
        emitDock(null);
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

        // Target highlight box layers (thin outline + soft halo + shimmer trace + rounded corner brackets)
        const bx = st.bx;
        const by = st.by;
        const bw = Math.max(8, st.bw);
        const bh = Math.max(8, st.bh);
        const br = Math.min(st.br, bw / 2, bh / 2);

        if (ringRef.current) {
          ringRef.current.setAttribute('x', bx.toFixed(1));
          ringRef.current.setAttribute('y', by.toFixed(1));
          ringRef.current.setAttribute('width', bw.toFixed(1));
          ringRef.current.setAttribute('height', bh.toFixed(1));
          ringRef.current.setAttribute('rx', br.toFixed(1));
          ringRef.current.setAttribute('ry', br.toFixed(1));
        }

        if (outerHaloRef.current) {
          const haloExpand = 2.5;
          outerHaloRef.current.setAttribute('x', (bx - haloExpand).toFixed(1));
          outerHaloRef.current.setAttribute('y', (by - haloExpand).toFixed(1));
          outerHaloRef.current.setAttribute('width', (bw + haloExpand * 2).toFixed(1));
          outerHaloRef.current.setAttribute('height', (bh + haloExpand * 2).toFixed(1));
          outerHaloRef.current.setAttribute('rx', (br + haloExpand).toFixed(1));
          outerHaloRef.current.setAttribute('ry', (br + haloExpand).toFixed(1));
        }

        if (shimmerBoxRef.current) {
          const perim = Math.max(40, 2 * (bw + bh) - 8 * br + 2 * Math.PI * br);
          const seg = Math.min(48, Math.max(20, perim * 0.14));
          shimmerBoxRef.current.setAttribute('x', bx.toFixed(1));
          shimmerBoxRef.current.setAttribute('y', by.toFixed(1));
          shimmerBoxRef.current.setAttribute('width', bw.toFixed(1));
          shimmerBoxRef.current.setAttribute('height', bh.toFixed(1));
          shimmerBoxRef.current.setAttribute('rx', br.toFixed(1));
          shimmerBoxRef.current.setAttribute('ry', br.toFixed(1));
          shimmerBoxRef.current.style.strokeDasharray = `${seg.toFixed(1)} ${Math.max(10, perim - seg).toFixed(1)}`;
          shimmerBoxRef.current.style.strokeDashoffset = `${(-(now * 0.085) % perim).toFixed(1)}`;
        }

        if (bracketsRef.current) {
          const isSmallScreen = window.innerWidth < 640;
          const cr = Math.min(br, bw / 4, bh / 4);
          const leg = Math.min(isSmallScreen ? 8 : 11, Math.max(4, Math.min(bw, bh) * 0.14));
          const x1 = bx;
          const y1 = by;
          const x2 = bx + bw;
          const y2 = by + bh;
          const bracketsPath = [
            `M ${x1.toFixed(1)} ${(y1 + cr + leg).toFixed(1)} L ${x1.toFixed(1)} ${(y1 + cr).toFixed(1)} Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${(x1 + cr).toFixed(1)} ${y1.toFixed(1)} L ${(x1 + cr + leg).toFixed(1)} ${y1.toFixed(1)}`,
            `M ${(x2 - cr - leg).toFixed(1)} ${y1.toFixed(1)} L ${(x2 - cr).toFixed(1)} ${y1.toFixed(1)} Q ${x2.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${(y1 + cr).toFixed(1)} L ${x2.toFixed(1)} ${(y1 + cr + leg).toFixed(1)}`,
            `M ${x2.toFixed(1)} ${(y2 - cr - leg).toFixed(1)} L ${x2.toFixed(1)} ${(y2 - cr).toFixed(1)} Q ${x2.toFixed(1)} ${y2.toFixed(1)} ${(x2 - cr).toFixed(1)} ${y2.toFixed(1)} L ${(x2 - cr - leg).toFixed(1)} ${y2.toFixed(1)}`,
            `M ${(x1 + cr + leg).toFixed(1)} ${y2.toFixed(1)} L ${(x1 + cr).toFixed(1)} ${y2.toFixed(1)} Q ${x1.toFixed(1)} ${y2.toFixed(1)} ${x1.toFixed(1)} ${(y2 - cr).toFixed(1)} L ${x1.toFixed(1)} ${(y2 - cr - leg).toFixed(1)}`,
          ].join(' ');
          bracketsRef.current.setAttribute('d', bracketsPath);
        }

        // Gentle contact ripple right where arrowhead meets the highlight box
        if (impactRingRef.current) {
          if (drawT > 0.92) {
            const pT = ((now - st.drawStartTs) % 1500) / 1500;
            impactRingRef.current.setAttribute('cx', st.ex.toFixed(1));
            impactRingRef.current.setAttribute('cy', st.ey.toFixed(1));
            impactRingRef.current.setAttribute('r', (2.5 + pT * 7.5).toFixed(1));
            impactRingRef.current.style.opacity = ((1 - pT) * 0.52).toFixed(2);
          } else {
            impactRingRef.current.style.opacity = '0';
          }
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
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Soft Outer Halo Framing Target Box */}
      <rect
        ref={outerHaloRef}
        fill="none"
        stroke={mainColor}
        strokeWidth="4"
        strokeOpacity="0.12"
      />

      {/* Thin Crisp Spotlight Highlight Box Around Target Element */}
      <rect
        ref={ringRef}
        fill={mainColor}
        fillOpacity="0.045"
        stroke={mainColor}
        strokeWidth="1.25"
        strokeOpacity="0.78"
        className="animate-odee-ring"
      />

      {/* Sleek Orbiting Light Shimmer Trace Along Highlight Perimeter */}
      <rect
        ref={shimmerBoxRef}
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeOpacity="0.58"
        strokeLinecap="round"
        filter={`url(#${glowId})`}
      />

      {/* Sharp Rounded Corner Focus Brackets */}
      <path
        ref={bracketsRef}
        fill="none"
        stroke={mainColor}
        strokeWidth="2.1"
        strokeOpacity="0.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${glowId})`}
      />

      {/* Ambient Soft Halo Behind Slim Curved Arrow */}
      <path
        ref={glowPathRef}
        fill="none"
        stroke={mainColor}
        strokeWidth="4.5"
        strokeOpacity="0.14"
        strokeLinecap="round"
      />

      {/* Main Thin Odee-Colored Curved Shaft */}
      <path
        ref={pathRef}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="1.75"
        strokeLinecap="round"
        filter={`url(#${glowId})`}
      />

      {/* Fine Flowing Light Dash Moving Toward Target */}
      <path
        ref={flowPathRef}
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.6"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeDasharray="4 18"
      />

      {/* Origin Anchor Dot at Odee */}
      <circle
        ref={startDotRef}
        r="2.6"
        fill={startColor}
        stroke={mainColor}
        strokeWidth="1.2"
      />

      {/* Slender Luminous Droplet Gliding From Odee to Target */}
      <circle
        ref={travelDotRef}
        r="2.4"
        fill="#ffffff"
        stroke={mainColor}
        strokeWidth="1.4"
        filter={`url(#${glowId})`}
        style={{ opacity: 0 }}
      />

      {/* Gentle Contact Ripple at Target Touch Point */}
      <circle
        ref={impactRingRef}
        r="3"
        fill="none"
        stroke={mainColor}
        strokeWidth="1.2"
        style={{ opacity: 0 }}
      />

      {/* Slender Tapered Arrowhead Aligned Dynamically to Curve Tangent */}
      <g ref={headRef} filter={`url(#${glowId})`}>
        <path
          d="M -8.5 -3.6 L 1 0 L -8.5 3.6 L -6 0 Z"
          fill={mainColor}
          stroke="#ffffff"
          strokeOpacity="0.72"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
      </g>
    </svg>,
    document.body
  );
}
