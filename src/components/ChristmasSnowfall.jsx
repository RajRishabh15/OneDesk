import { useEffect, useRef } from 'react';

/**
 * Hardware-friendly, DPR-aware canvas snowfall overlay for OneDesk Christmas themes.
 * Uses pre-rendered offscreen snowflake sprites and velocity-coupled cursor repulsion
 * so sweeping the mouse or finger visibly scatters and throws snowflakes at 60fps.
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
    let lastTime = performance.now();

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      lastMoveAt: 0,
      active: false,
      radius: 150,
    };

    // Build tiny pre-rendered flake sprite once so per-frame drawing is a fast drawImage blit
    function buildSprite(isDark) {
      const spriteDpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 28;
      const off = document.createElement('canvas');
      off.width = size * spriteDpr;
      off.height = size * spriteDpr;
      const octx = off.getContext('2d');
      if (!octx) return off;

      octx.scale(spriteDpr, spriteDpr);
      const cx = size / 2;
      const cy = size / 2;

      const grad = octx.createRadialGradient(cx, cy, 1, cx, cy, cx - 1);
      if (isDark) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.42, 'rgba(240, 249, 255, 0.92)');
        grad.addColorStop(0.72, 'rgba(224, 242, 254, 0.28)');
        grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.45, 'rgba(248, 252, 255, 0.96)');
        grad.addColorStop(0.72, 'rgba(125, 175, 210, 0.48)');
        grad.addColorStop(1, 'rgba(125, 175, 210, 0)');
      }

      octx.fillStyle = grad;
      octx.beginPath();
      octx.arc(cx, cy, cx - 1, 0, Math.PI * 2);
      octx.fill();
      return off;
    }

    const flakeSprite = buildSprite(dark);

    function createFlake(randomY = true) {
      const depth = Math.random(); // 0 = far, 1 = close
      const radius = 2.0 + depth * 3.6;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -14 - Math.random() * 48,
        vx: 0,
        vy: 0,
        r: radius,
        speedY: 20 + depth * 42,
        swayAmp: 10 + depth * 18,
        swaySpeed: 0.5 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        opacity: dark ? 0.42 + depth * 0.54 : 0.62 + depth * 0.36,
        depth,
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      pointer.radius = width < 768 ? 110 : 155;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(130, Math.max(58, Math.round((width * height) / 10800)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    }

    function updatePointerCoords(clientX, clientY) {
      const now = performance.now();
      if (pointer.active && pointer.lastMoveAt > 0) {
        const dt = Math.max(0.004, Math.min(0.08, (now - pointer.lastMoveAt) / 1000));
        const rawVx = (clientX - pointer.x) / dt;
        const rawVy = (clientY - pointer.y) / dt;
        // Blend and cap cursor throw velocity for smooth physical scattering
        pointer.vx = Math.max(-1600, Math.min(1600, pointer.vx * 0.35 + rawVx * 0.65));
        pointer.vy = Math.max(-1600, Math.min(1600, pointer.vy * 0.35 + rawVy * 0.65));
      } else {
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = clientX;
      pointer.y = clientY;
      pointer.lastMoveAt = now;
      pointer.active = true;
    }

    function onMouseMove(e) {
      updatePointerCoords(e.clientX, e.clientY);
    }

    function onPointerMove(e) {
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
      // Decay thrown flake velocity gradually so thrown flakes glide across screen
      const flakeDrag = Math.pow(0.18, dt);

      // Decay stored cursor throw velocity if cursor stopped moving
      if (pointer.active && now - pointer.lastMoveAt > 40) {
        const ptrDecay = Math.pow(0.04, dt);
        pointer.vx *= ptrDecay;
        pointer.vy *= ptrDecay;
      }

      ctx.clearRect(0, 0, width, height);

      const repulseR = pointer.radius;
      const repulseRSq = repulseR * repulseR;
      const ptrSpeed = Math.hypot(pointer.vx, pointer.vy);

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

              // 1) Continuous outward radial repulsion when cursor is inside bubble
              const radialAccel = falloff * (1450 + f.depth * 750) * dt;
              f.vx += nx * radialAccel;
              f.vy += ny * radialAccel;

              // 2) Momentum throw in the direction of mouse sweep
              if (ptrSpeed > 25) {
                const throwBlend = falloff * (0.48 + f.depth * 0.42);
                const targetVx = pointer.vx * throwBlend + nx * 180 * falloff;
                const targetVy = pointer.vy * throwBlend + ny * 180 * falloff;
                f.vx += (targetVx - f.vx) * Math.min(1, 14 * dt);
                f.vy += (targetVy - f.vy) * Math.min(1, 14 * dt);
              }
            }
          }

          // Clamp max speed so thrown snow looks smooth, not teleporting
          const maxVel = 980;
          const speedSq = f.vx * f.vx + f.vy * f.vy;
          if (speedSq > maxVel * maxVel) {
            const scale = maxVel / Math.sqrt(speedSq);
            f.vx *= scale;
            f.vy *= scale;
          }

          f.vx *= flakeDrag;
          f.vy *= flakeDrag;

          f.y += (f.speedY + f.vy) * dt;
          f.x += (Math.sin(nowSec * f.swaySpeed + f.phase) * f.swayAmp + f.vx) * dt;

          if (f.y > height + 18 || f.y < -80) {
            flakes[i] = createFlake(false);
            continue;
          }
          if (f.x < -18) f.x = width + 14;
          else if (f.x > width + 18) f.x = -14;
        }

        const drawSize = f.r * 2.5;
        ctx.globalAlpha = f.opacity;
        ctx.drawImage(flakeSprite, f.x - drawSize / 2, f.y - drawSize / 2, drawSize, drawSize);
      }

      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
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
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    resize();
    if (prefersReduced) {
      renderFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('mouseleave', clearPointer, { passive: true });
    window.addEventListener('blur', clearPointer);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', clearPointer, { passive: true });
    window.addEventListener('touchcancel', clearPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('mouseleave', clearPointer);
      window.removeEventListener('blur', clearPointer);
      window.removeEventListener('touchmove', onTouchMove);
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
