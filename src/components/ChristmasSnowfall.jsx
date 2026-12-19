import { useEffect, useRef } from 'react';

const COLLECTOR_SELECTOR =
  '.btn-glass-primary, .btn-glass, .xmas-snow-cap, [data-odee-target="nav-desktop-dock"], [data-odee-target="nav-bottom-dock-mobile"]';

/**
 * Interactive 60fps canvas snowfall overlay for OneDesk Christmas themes.
 * - Falling snowflakes drift, land along the top edges of buttons/docks/avatars,
 *   sparkle on impact, and gradually build up snow drift height (`--xmas-pile`).
 * - Sweeping the mouse/finger repels & throws falling snow AND brushes/scatters
 *   collected snow dust right off snow-capped buttons before it collects again.
 */
export default function ChristmasSnowfall({ dark = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let flakes = [];
    let sparkles = [];
    let collectors = [];
    let lastTime = performance.now();
    let lastSparkleAt = 0;
    let lastBrushAt = 0;
    let lastCollectDriftAt = performance.now();
    let refreshTimer = 0;
    let scrollThrottleAt = 0;

    // Preserve accumulated pile levels across route & layout updates without touching React state
    const pileMap = new WeakMap();
    const appliedPileMap = new WeakMap();

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      lastMoveAt: 0,
      active: false,
      radius: 170,
    };

    function buildSprite(isDark) {
      const spriteDpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 20;
      const off = document.createElement('canvas');
      off.width = size * spriteDpr;
      off.height = size * spriteDpr;
      const octx = off.getContext('2d');
      if (!octx) return off;

      octx.scale(spriteDpr, spriteDpr);
      const cx = size / 2;
      const cy = size / 2;

      const grad = octx.createRadialGradient(cx, cy, 0.5, cx, cy, cx - 1);
      if (isDark) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.5, 'rgba(241, 245, 249, 0.94)');
        grad.addColorStop(0.82, 'rgba(203, 213, 225, 0.25)');
        grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.45, 'rgba(239, 246, 255, 0.95)');
        grad.addColorStop(0.76, 'rgba(100, 155, 195, 0.52)');
        grad.addColorStop(1, 'rgba(100, 155, 195, 0)');
      }

      octx.fillStyle = grad;
      octx.beginPath();
      octx.arc(cx, cy, cx - 1, 0, Math.PI * 2);
      octx.fill();
      return off;
    }

    const flakeSprite = buildSprite(dark);

    function syncCollectorPile(el, targetVal, force = false) {
      const clamped = Math.max(0.24, Math.min(1.08, targetVal));
      pileMap.set(el, clamped);
      const prevApplied = appliedPileMap.get(el);
      if (force || prevApplied === undefined || Math.abs(clamped - prevApplied) >= 0.04) {
        appliedPileMap.set(el, clamped);
        el.style.setProperty('--xmas-pile', clamped.toFixed(2));
      }
    }

    function refreshCollectors() {
      if (typeof document === 'undefined') return;
      const nodes = document.querySelectorAll(COLLECTOR_SELECTOR);
      const next = [];
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        const r = el.getBoundingClientRect();
        if (r.width < 18 || r.height < 16 || r.bottom < 0 || r.top > window.innerHeight) continue;
        if (!pileMap.has(el)) {
          // Start light and naturally drift fuller as snow collects
          syncCollectorPile(el, prefersReduced ? 1.0 : 0.42, true);
        }
        next.push({
          el,
          left: r.left,
          right: r.right,
          top: r.top,
          width: r.width,
        });
      }
      collectors = next;
    }

    function scheduleCollectorRefresh(delayMs = 180) {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshTimer = 0;
        refreshCollectors();
      }, delayMs);
    }

    function createFlake(randomY = true) {
      const depth = Math.random();
      const radius = 1.1 + depth * 2.2;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 44,
        vx: 0,
        vy: 0,
        r: radius,
        speedY: 22 + depth * 44,
        swayAmp: 9 + depth * 18,
        swaySpeed: 0.55 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        opacity: dark ? 0.45 + depth * 0.52 : 0.65 + depth * 0.32,
        depth,
      };
    }

    function spawnBurstDust(x, y, vx, vy, count = 2, upward = false) {
      if (prefersReduced || sparkles.length > 96) return;
      for (let i = 0; i < count; i++) {
        const angle = upward ? -Math.PI * (0.15 + Math.random() * 0.7) : Math.random() * Math.PI * 2;
        const spread = upward ? 28 + Math.random() * 78 : 60 + Math.random() * 140;
        sparkles.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * (upward ? 6 : 24),
          vx: vx * (0.3 + Math.random() * 0.35) + Math.cos(angle) * spread,
          vy: vy * (0.3 + Math.random() * 0.35) + Math.sin(angle) * spread - (upward ? 14 : 25),
          size: 1.3 + Math.random() * 1.9,
          life: 1,
          decay: upward ? 1.8 + Math.random() * 1.2 : 1.5 + Math.random() * 1.2,
        });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      pointer.radius = width < 768 ? 120 : 175;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(180, Math.max(85, Math.round((width * height) / 7600)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }

      refreshCollectors();
    }

    function updatePointerCoords(clientX, clientY) {
      const now = performance.now();
      if (pointer.active && pointer.lastMoveAt > 0) {
        const dt = Math.max(0.004, Math.min(0.08, (now - pointer.lastMoveAt) / 1000));
        const rawVx = (clientX - pointer.x) / dt;
        const rawVy = (clientY - pointer.y) / dt;
        pointer.vx = Math.max(-2200, Math.min(2200, pointer.vx * 0.3 + rawVx * 0.7));
        pointer.vy = Math.max(-2200, Math.min(2200, pointer.vy * 0.3 + rawVy * 0.7));

        const ptrSpeed = Math.hypot(pointer.vx, pointer.vy);
        if (now - lastSparkleAt > 26 && ptrSpeed > 180) {
          lastSparkleAt = now;
          spawnBurstDust(clientX, clientY, pointer.vx, pointer.vy, ptrSpeed > 420 ? 3 : 1);
        }

        // Brush collected snow dust off any button/dock top ridge when sweeping over it
        if (now - lastBrushAt > 48 && ptrSpeed > 240 && collectors.length > 0) {
          for (let i = 0; i < collectors.length; i++) {
            const c = collectors[i];
            if (
              clientX >= c.left - 14 &&
              clientX <= c.right + 14 &&
              clientY >= c.top - 24 &&
              clientY <= c.top + 26
            ) {
              lastBrushAt = now;
              const cur = pileMap.get(c.el) ?? 0.65;
              if (cur > 0.28) {
                syncCollectorPile(c.el, cur - 0.16);
                spawnBurstDust(clientX, c.top - 2, pointer.vx * 0.9, pointer.vy * 0.7 - 80, 5, true);
              }
              break;
            }
          }
        }
      } else {
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = clientX;
      pointer.y = clientY;
      pointer.lastMoveAt = now;
      pointer.active = true;
    }

    function onPointerMove(e) {
      updatePointerCoords(e.clientX, e.clientY);
    }

    function onMouseMove(e) {
      updatePointerCoords(e.clientX, e.clientY);
    }

    function onTouchMove(e) {
      const t = e.touches?.[0];
      if (!t) return;
      updatePointerCoords(t.clientX, t.clientY);
    }

    function clearPointer() {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.lastMoveAt = 0;
    }

    function renderFrame(now) {
      const dt = Math.min(0.045, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const nowSec = now / 1000;
      const flakeDrag = Math.pow(0.16, dt);

      if (pointer.active && now - pointer.lastMoveAt > 45) {
        const ptrDecay = Math.pow(0.04, dt);
        pointer.vx *= ptrDecay;
        pointer.vy *= ptrDecay;
      }

      // Gentle ambient drift buildup across all visible collectors
      if (!prefersReduced && now - lastCollectDriftAt > 950) {
        lastCollectDriftAt = now;
        for (let i = 0; i < collectors.length; i++) {
          const el = collectors[i].el;
          const cur = pileMap.get(el) ?? 0.42;
          if (cur < 1.02) {
            syncCollectorPile(el, cur + 0.035);
          }
        }
      }

      ctx.clearRect(0, 0, width, height);

      const repulseR = pointer.radius;
      const repulseRSq = repulseR * repulseR;
      const ptrSpeed = Math.hypot(pointer.vx, pointer.vy);
      const collectorCount = collectors.length;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReduced) {
          if (pointer.active) {
            const dx = f.x - pointer.x;
            const dy = f.y - pointer.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < repulseRSq) {
              const dist = Math.max(1, Math.sqrt(distSq));
              const falloff = 1 - dist / repulseR;
              const nx = dx / dist;
              const ny = dy / dist;

              const radialPush = falloff * (2100 + f.depth * 1100) * dt;
              f.vx += nx * radialPush;
              f.vy += ny * radialPush;

              if (ptrSpeed > 20) {
                const throwScale = falloff * (0.65 + f.depth * 0.45);
                f.vx += (pointer.vx * throwScale - f.vx) * Math.min(1, 18 * dt);
                f.vy += (pointer.vy * throwScale - f.vy) * Math.min(1, 18 * dt);
              }
            }
          }

          const maxVel = 1280;
          const speedSq = f.vx * f.vx + f.vy * f.vy;
          if (speedSq > maxVel * maxVel) {
            const scale = maxVel / Math.sqrt(speedSq);
            f.vx *= scale;
            f.vy *= scale;
          }

          f.vx *= flakeDrag;
          f.vy *= flakeDrag;

          const nextY = f.y + (f.speedY + f.vy) * dt;
          const nextX = f.x + (Math.sin(nowSec * f.swaySpeed + f.phase) * f.swayAmp + f.vx) * dt;

          // Detect snowflakes landing on top of snow-collecting buttons / docks / avatars
          let landed = false;
          if (collectorCount > 0 && nextY > f.y) {
            for (let cIdx = 0; cIdx < collectorCount; cIdx++) {
              const c = collectors[cIdx];
              if (
                nextX >= c.left + 4 &&
                nextX <= c.right - 4 &&
                f.y <= c.top + 3 &&
                nextY >= c.top - 2
              ) {
                const cur = pileMap.get(c.el) ?? 0.42;
                if (cur < 1.04) {
                  syncCollectorPile(c.el, cur + 0.08);
                }
                // Soft landing snow-dust puff right along the cap ridge
                if (Math.random() > 0.35) {
                  spawnBurstDust(nextX, c.top - 2, f.vx * 0.25, -24, 2, true);
                }
                flakes[i] = createFlake(false);
                landed = true;
                break;
              }
            }
          }
          if (landed) continue;

          f.y = nextY;
          f.x = nextX;

          if (f.y > height + 20 || f.y < -90) {
            flakes[i] = createFlake(false);
            continue;
          }
          if (f.x < -20) f.x = width + 14;
          else if (f.x > width + 20) f.x = -14;
        }

        const drawSize = f.r * 2.4;
        ctx.globalAlpha = f.opacity;
        ctx.drawImage(flakeSprite, f.x - drawSize / 2, f.y - drawSize / 2, drawSize, drawSize);
      }

      if (sparkles.length > 0) {
        ctx.fillStyle = dark ? '#ffffff' : '#e0f2fe';
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const s = sparkles[i];
          s.vx *= flakeDrag;
          s.vy = s.vy * flakeDrag + 46 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= s.decay * dt;

          if (s.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = Math.max(0, s.life * (dark ? 0.92 : 0.78));
          ctx.fillRect(s.x, s.y, s.size, s.size);
        }
      }

      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    function onScroll() {
      const now = performance.now();
      if (now - scrollThrottleAt > 140) {
        scrollThrottleAt = now;
        refreshCollectors();
      } else {
        scheduleCollectorRefresh(150);
      }
    }

    function onVisibilityChange() {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!prefersReduced && !rafId) {
        lastTime = performance.now();
        refreshCollectors();
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    const observer =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => scheduleCollectorRefresh(220))
        : null;
    if (observer && document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    resize();
    if (prefersReduced) {
      renderFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true, capture: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true, capture: true });
    window.addEventListener('mouseleave', clearPointer, { passive: true });
    window.addEventListener('blur', clearPointer);
    window.addEventListener('touchmove', onTouchMove, { passive: true, capture: true });
    window.addEventListener('touchend', clearPointer, { passive: true });
    window.addEventListener('touchcancel', clearPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (refreshTimer) clearTimeout(refreshTimer);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('pointermove', onPointerMove, { capture: true });
      window.removeEventListener('mousemove', onMouseMove, { capture: true });
      window.removeEventListener('mouseleave', clearPointer);
      window.removeEventListener('blur', clearPointer);
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('touchend', clearPointer);
      window.removeEventListener('touchcancel', clearPointer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [dark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[45]"
    />
  );
}
