import { useEffect, useRef } from 'react';

/**
 * Lightweight, DPR-aware canvas snowfall overlay for OneDesk Christmas themes.
 * Strictly pointer-events-none and pauses automatically when the tab is hidden
 * or when prefers-reduced-motion is enabled.
 */
export default function ChristmasSnowfall({ dark = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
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

    function createFlake(randomY = true) {
      const depth = Math.random(); // 0 = far, 1 = close
      const radius = 1.2 + depth * 3.1;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10 - Math.random() * 40,
        r: radius,
        speedY: 16 + depth * 38,
        swayAmp: 8 + depth * 18,
        swaySpeed: 0.45 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        opacity: dark ? 0.35 + depth * 0.55 : 0.55 + depth * 0.4,
        twinkle: Math.random() > 0.85,
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(96, Math.max(36, Math.round((width * height) / 14500)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    }

    function drawFlake(f, nowSec) {
      const alpha = f.twinkle
        ? f.opacity * (0.72 + 0.28 * Math.sin(nowSec * 2.1 + f.phase))
        : f.opacity;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);

      if (dark) {
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.fill();
        if (f.r > 2.8) {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(224, 242, 254, ${(alpha * 0.16).toFixed(3)})`;
          ctx.fill();
        }
      } else {
        // Light snowy background: soft ice-blue outer rim + crisp white core for clear visibility
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha + 0.15).toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(125, 175, 210, ${(alpha * 0.42).toFixed(3)})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }

    function renderFrame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const nowSec = now / 1000;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReduced) {
          f.y += f.speedY * dt;
          f.x += Math.sin(nowSec * f.swaySpeed + f.phase) * f.swayAmp * dt;

          if (f.y > height + 12) {
            flakes[i] = createFlake(false);
            continue;
          }
          if (f.x < -14) f.x = width + 12;
          else if (f.x > width + 14) f.x = -12;
        }
        drawFlake(f, nowSec);
      }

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
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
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
