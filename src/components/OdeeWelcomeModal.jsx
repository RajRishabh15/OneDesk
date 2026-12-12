import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  ArrowRight,
  X,
  MousePointerClick,
  Wand2,
  Move,
  Check,
} from 'lucide-react';
import { OdeeAvatar } from './OdeeBuddy';
import { ODEE_THEMES, getOdeeTheme } from '../utils/odeeThemes';

const TOTAL_DURATION_MS = 18000;

function getWelcomeScenes(isMobile) {
  return [
    {
      id: 'hello',
      startMs: 0,
      endMs: 4500,
      tag: '01 · Hello',
      title: "Hi! I'm {name}",
      subtitle: isMobile
        ? "I'm your pocket helper in OneDesk. Tap me anytime for quick mobile tips or hands-free actions."
        : "I'm your helper inside OneDesk. Click me anytime for quick help or instant commands.",
      mood: 'excited',
    },
    {
      id: 'point',
      startMs: 4500,
      endMs: 9500,
      tag: '02 · Quick Tour',
      title: isMobile ? 'Mobile Gesture Tour' : 'I Can Show You Around',
      subtitle: isMobile
        ? 'Tap "Get Tutorial" and I will show you page swipes, bottom dock scrubbing, More drawer, and touch tools.'
        : 'Click "Get Tutorial" and I will walk you through every desktop view, Kanban board, and shortcut with my arrow.',
      mood: 'curious',
    },
    {
      id: 'ai',
      startMs: 9500,
      endMs: 14000,
      tag: '03 · Ask Me',
      title: 'Just Tell Me What To Do',
      subtitle: 'Open my AI box to switch themes, add tasks, book events, or change my name and mood.',
      mood: 'thinking',
    },
    {
      id: 'ready',
      startMs: 14000,
      endMs: 18000,
      tag: '04 · All Yours',
      title: isMobile ? 'Move & Swipe Anytime' : 'Move Me Anywhere',
      subtitle: isMobile
        ? 'Drag my orb to any edge, swipe down my menu to close anytime, pick a color below, and tap Meet {name}!'
        : 'Drag me to any corner, pick a color below, and press Meet {name} when you are ready!',
      mood: 'wink',
    },
  ];
}

function formatSec(ms) {
  const s = Math.max(0, Math.min(18, Math.floor(ms / 1000)));
  return `0:${String(s).padStart(2, '0')}`;
}

export default function OdeeWelcomeModal({
  open,
  buddyName = 'Odee',
  buddyThemeId = 'sky-mint',
  onSelectOdeeTheme,
  onComplete,
  onSkip,
  playChime,
}) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [pokeCount, setPokeCount] = useState(0);
  const [bursts, setBursts] = useState([]);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 480 : false
  );

  const scenes = useMemo(() => getWelcomeScenes(isMobileView), [isMobileView]);

  const lastSceneRef = useRef(-1);
  const mutedRef = useRef(muted);
  const touchStartRef = useRef(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const palette = getOdeeTheme(buddyThemeId);
  const c0 = palette?.swatch?.[0] || '#bae6fd';
  const c1 = palette?.swatch?.[1] || '#6ee7b7';
  const dotColor = palette?.dotColor || '#38bdf8';

  useEffect(() => {
    function onResize() {
      setIsMobileView(window.innerWidth < 768);
      setIsCompact(window.innerWidth < 480);
    }
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reset timeline whenever welcome modal opens freshly
  useEffect(() => {
    if (!open) return;
    const rafId = requestAnimationFrame(() => {
      setElapsedMs(0);
      setPlaying(true);
      setPokeCount(0);
      lastSceneRef.current = -1;
    });
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  // Smooth 60fps video clock
  useEffect(() => {
    if (!open || !playing) return;
    let rafId = 0;
    let lastTs = performance.now();

    function frame(now) {
      const dt = Math.min(60, now - lastTs);
      lastTs = now;
      setElapsedMs((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_DURATION_MS) {
          setPlaying(false);
          return TOTAL_DURATION_MS;
        }
        return next;
      });
      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [open, playing]);

  const currentSceneIdx = useMemo(() => {
    const idx = scenes.findIndex((s) => elapsedMs >= s.startMs && elapsedMs < s.endMs);
    return idx === -1 ? scenes.length - 1 : idx;
  }, [elapsedMs, scenes]);

  const scene = scenes[currentSceneIdx] || scenes[0];
  const sceneSpan = Math.max(1, scene.endMs - scene.startMs);
  const sceneProgress = Math.min(1, Math.max(0, (elapsedMs - scene.startMs) / sceneSpan));

  // Soft synthesized sound beat on scene changes
  useEffect(() => {
    if (!open || !playing) return;
    if (lastSceneRef.current !== currentSceneIdx) {
      lastSceneRef.current = currentSceneIdx;
      if (!mutedRef.current && playChime) {
        playChime(currentSceneIdx === scenes.length - 1 ? 'success' : 'pop');
      }
    }
  }, [open, playing, currentSceneIdx, playChime, scenes.length]);

  // Keyboard shortcuts: Escape = skip, Space = play/pause
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip?.();
      } else if (e.key === ' ') {
        e.preventDefault();
        setElapsedMs((ms) => (ms >= TOTAL_DURATION_MS ? 0 : ms));
        setPlaying((p) => !p);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onSkip]);

  if (!open) return null;

  function triggerPoke(e) {
    e?.stopPropagation?.();
    setPokeCount((n) => n + 1);
    if (!muted && playChime) playChime('pop');
    const id = Date.now() + Math.random();
    const angle = (Math.random() - 0.5) * 60;
    setBursts((prev) => [...prev.slice(-5), { id, angle }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 750);
  }

  function handleTogglePlay() {
    if (!muted && playChime) playChime('pop');
    if (elapsedMs >= TOTAL_DURATION_MS) {
      setElapsedMs(0);
      lastSceneRef.current = -1;
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  }

  function handleReplay() {
    if (!muted && playChime) playChime('pop');
    lastSceneRef.current = -1;
    setElapsedMs(0);
    setPlaying(true);
  }

  function jumpToScene(idx) {
    if (!muted && playChime) playChime('pop');
    const clampedIdx = Math.max(0, Math.min(scenes.length - 1, idx));
    const target = scenes[clampedIdx];
    if (!target) return;
    lastSceneRef.current = clampedIdx;
    setElapsedMs(target.startMs + 20);
    setPlaying(true);
  }

  function handleStageTouchStart(e) {
    const t = e.touches?.[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }

  function handleStageTouchEnd(e) {
    const start = touchStartRef.current;
    const t = e.changedTouches?.[0];
    touchStartRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      jumpToScene(dx < 0 ? currentSceneIdx + 1 : currentSceneIdx - 1);
    }
  }

  const isFinished = elapsedMs >= TOTAL_DURATION_MS;
  const activeMood = pokeCount > 0 && sceneProgress < 0.3 ? 'excited' : scene.mood;

  // Dynamic responsive choreography transforms per scene
  let actorTransform = 'translate(0px, 0px) scale(1)';
  if (scene.id === 'hello') {
    const bounce = Math.sin(sceneProgress * Math.PI * 3) * (isCompact ? 4 : 6);
    const scale = sceneProgress < 0.16 ? 0.65 + (sceneProgress / 0.16) * 0.4 : 1.03;
    actorTransform = `translate(0px, ${(-bounce).toFixed(1)}px) scale(${scale.toFixed(2)})`;
  } else if (scene.id === 'ready') {
    const ampX = isCompact ? 34 : 58;
    const ampY = isCompact ? 8 : 13;
    const glideX = Math.sin(sceneProgress * Math.PI * 2) * ampX;
    const glideY = Math.cos(sceneProgress * Math.PI * 2) * ampY - 2;
    actorTransform = `translate(${glideX.toFixed(1)}px, ${glideY.toFixed(1)}px) scale(1.03)`;
  } else if (scene.id === 'ai' || scene.id === 'point') {
    const bob = Math.sin(sceneProgress * Math.PI * 3) * 3;
    actorTransform = `translate(0px, ${bob.toFixed(1)}px) scale(0.96)`;
  }

  const arrowDraw = scene.id === 'point'
    ? Math.min(1, Math.max(0, (sceneProgress - 0.12) / 0.45))
    : 0;

  const avatarSize = isCompact ? 'md' : 'lg';

  const odeeActorNode = (
    <div
      className="relative shrink-0 transition-transform duration-300 ease-out"
      style={{ transform: actorTransform }}
    >
      {scene.id === 'hello' && (
        <div
          className="absolute -top-5 -right-9 sm:-top-6 sm:-right-11 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-extrabold shadow-md whitespace-nowrap animate-bounce"
          style={{
            background: palette.gradient,
            color: palette.ink,
          }}
        >
          Hiya!! 👋
        </div>
      )}

      <OdeeAvatar mood={activeMood} size={avatarSize} active themeId={buddyThemeId} />

      {bursts.map((b) => (
        <span
          key={b.id}
          className="absolute -top-2 left-1/2 -translate-x-1/2 text-xs font-bold pointer-events-none animate-odee-float"
          style={{
            color: dotColor,
            transform: `translate(${Math.round(b.angle * 0.4)}px, -16px)`,
          }}
        >
          ✨
        </span>
      ))}
    </div>
  );

  return createPortal(
    <div
      data-odee-ui="true"
      role="dialog"
      aria-modal="true"
      aria-label={`Meet ${buddyName}`}
      className="fixed inset-0 z-[1220] flex items-center justify-center p-2.5 sm:p-5 overlay-backdrop animate-fade-in"
      onClick={onSkip}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[490px] max-h-[94dvh] overflow-y-auto custom-scrollbar rounded-3xl border p-3 sm:p-5 shadow-2xl space-y-2.5 sm:space-y-3.5 animate-odee-panel"
        style={{
          background: 'var(--bg-card-solid)',
          borderColor: 'var(--border-card)',
          boxShadow: `0 28px 80px rgba(0,0,0,0.68), 0 0 0 1px color-mix(in srgb, ${dotColor} 28%, transparent)`,
        }}
      >
        {/* Top Chrome: Badge + Sound Mute + Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full border text-[9.5px] sm:text-[10px] font-extrabold uppercase tracking-wider shrink-0"
              style={{
                background: `color-mix(in srgb, ${dotColor} 15%, var(--bg-surface))`,
                borderColor: `color-mix(in srgb, ${dotColor} 40%, transparent)`,
                color: dotColor,
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: dotColor }} />
              <span>Welcome Reel</span>
            </span>
            <span className="text-[10.5px] sm:text-[11px] font-mono leading-tight break-words" style={{ color: 'var(--text-muted)' }}>
              {scene.tag}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="h-7 w-7 sm:h-8 sm:w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: muted ? 'var(--text-muted)' : dotColor,
              }}
              aria-label={muted ? 'Unmute chimes' : 'Mute chimes'}
              title={muted ? 'Unmute chimes' : 'Mute chimes'}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="h-7 w-7 sm:h-8 sm:w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
              aria-label="Close welcome"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {/* ── Interactive Mini-Cinema Stage (Responsive Flex Stack so subtitles NEVER cover actor) ── */}
        <div
          onClick={triggerPoke}
          onTouchStart={handleStageTouchStart}
          onTouchEnd={handleStageTouchEnd}
          className="relative isolate rounded-3xl border overflow-hidden select-none cursor-pointer flex flex-col"
          style={{
            background: `radial-gradient(circle at 50% 35%, color-mix(in srgb, ${dotColor} 16%, #0b1020), #070913 85%)`,
            borderColor: `color-mix(in srgb, ${dotColor} 32%, var(--border-subtle))`,
            touchAction: 'pan-y',
          }}
        >
          {/* Animated Ambient Bokeh Glows in Odee Colors */}
          <div
            className="absolute -top-12 -left-10 w-36 sm:w-44 h-36 sm:h-44 rounded-full blur-3xl opacity-35 pointer-events-none transition-all duration-700"
            style={{ background: c0 }}
          />
          <div
            className="absolute -bottom-12 -right-10 w-36 sm:w-44 h-36 sm:h-44 rounded-full blur-3xl opacity-30 pointer-events-none transition-all duration-700"
            style={{ background: c1 }}
          />

          {/* Subtle Cinema Grid Backdrop */}
          <div
            className="absolute inset-0 opacity-[0.07] pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          />

          {/* Story Segment Progress Strip with Generous Mobile Touch Targets */}
          <div
            className="relative z-20 px-3 pt-2.5 pb-1 flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {scenes.map((s, idx) => {
              const fill =
                idx < currentSceneIdx
                  ? 100
                  : idx > currentSceneIdx
                  ? 0
                  : Math.round(sceneProgress * 100);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpToScene(idx)}
                  aria-label={`Jump to scene ${idx + 1}: ${s.tag}`}
                  className="flex-1 py-2 -my-1.5 cursor-pointer group"
                >
                  <div className="h-1.5 w-full rounded-full overflow-hidden bg-white/15 group-hover:bg-white/25 transition-colors">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${fill}%`,
                        background: `linear-gradient(90deg, ${c0}, ${dotColor})`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stage Choreography Zone — Clean Responsive Layout for Any Screen Width */}
          <div className="relative z-10 flex items-center justify-center px-3 sm:px-6 py-4 sm:py-5 min-h-[124px] sm:min-h-[152px]">
            {scene.id === 'hello' && (
              <div className="flex items-center justify-center w-full">
                {odeeActorNode}
              </div>
            )}

            {scene.id === 'point' && (
              <div className="flex items-center justify-center gap-2 sm:gap-4 w-full max-w-[360px]">
                {odeeActorNode}

                {/* Responsive Drawing Pointer Arrow */}
                <svg
                  className="w-10 xs:w-14 sm:w-20 h-12 shrink-0 overflow-visible pointer-events-none"
                  viewBox="0 0 80 48"
                  preserveAspectRatio="xMidYMid meet"
                >
                  <path
                    d="M 4 28 Q 40 6 74 24"
                    fill="none"
                    stroke={dotColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="90"
                    strokeDashoffset={Math.round((1 - arrowDraw) * 90)}
                  />
                  {arrowDraw > 0.72 && (
                    <path d="M 67 18 L 76 25 L 66 28 Z" fill={dotColor} />
                  )}
                </svg>

                {/* Highlighted Target Sample Card */}
                <div
                  className="rounded-xl border px-2.5 sm:px-3 py-1.5 sm:py-2 text-left shadow-lg transition-all duration-500 min-w-0"
                  style={{
                    background: 'rgba(15, 23, 42, 0.88)',
                    borderColor: arrowDraw > 0.7 ? dotColor : 'rgba(255,255,255,0.16)',
                    boxShadow: arrowDraw > 0.7 ? `0 0 16px ${palette.glow}` : 'none',
                    transform: `scale(${arrowDraw > 0.7 ? 1.03 : 0.96})`,
                  }}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <MousePointerClick size={11} style={{ color: dotColor }} className="shrink-0" />
                    <span className="text-[10px] sm:text-[11px] font-bold text-white whitespace-nowrap">
                      Focus Task
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-300 font-mono whitespace-nowrap">
                    Thought cloud tour!
                  </p>
                </div>
              </div>
            )}

            {scene.id === 'ai' && (
              <div className="flex items-center justify-center gap-3 sm:gap-6 w-full max-w-[360px]">
                {odeeActorNode}

                <div className="flex flex-col gap-1.5 min-w-0 pointer-events-none">
                  {[
                    { label: 'Theme → Sky Mint', activeAt: 0.08 },
                    { label: '+ Task Review slides', activeAt: 0.36 },
                    { label: 'Schedule @ 4pm', activeAt: 0.65 },
                  ].map((chip) => {
                    const lit = sceneProgress >= chip.activeAt;
                    return (
                      <div
                        key={chip.label}
                        className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl border text-[9.5px] sm:text-[10px] font-bold transition-all duration-300 whitespace-nowrap"
                        style={{
                          background: lit ? `color-mix(in srgb, ${dotColor} 22%, #0f172a)` : 'rgba(15, 23, 42, 0.72)',
                          borderColor: lit ? dotColor : 'rgba(255,255,255,0.14)',
                          color: lit ? '#ffffff' : '#94a3b8',
                          transform: lit ? 'translateX(0px) scale(1)' : 'translateX(8px) scale(0.95)',
                          opacity: lit ? 1 : 0.45,
                        }}
                      >
                        {lit ? <Check size={10} style={{ color: c1 }} className="shrink-0" /> : <Wand2 size={10} className="shrink-0" />}
                        <span className="leading-tight break-words">{chip.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {scene.id === 'ready' && (
              <div className="relative flex items-center justify-center w-full max-w-[330px] py-2">
                <div
                  className="absolute inset-x-1 sm:inset-x-4 inset-y-0 rounded-2xl border border-dashed flex items-start justify-end p-1.5 sm:p-2 pointer-events-none"
                  style={{ borderColor: `color-mix(in srgb, ${dotColor} 42%, transparent)` }}
                >
                  <span
                    className="inline-flex items-center gap-1 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(15,23,42,0.78)', color: c0 }}
                  >
                    <Move size={9} /> Drag anywhere
                  </span>
                </div>
                {odeeActorNode}
              </div>
            )}
          </div>

          {/* Bottom Subtitle Bar (Rounded to match stage corners with zero GPU blur corner leak) */}
          <div
            className="relative z-20 px-3.5 sm:px-4 py-2 sm:py-2.5 border-t rounded-b-3xl"
            style={{
              background: 'rgba(7, 10, 20, 0.88)',
              borderColor: 'rgba(255,255,255,0.1)',
            }}
          >
            <div className="flex items-start justify-between gap-2 mb-0.5">
              <p className="text-xs sm:text-[13px] font-extrabold text-white font-display leading-snug break-words">
                {scene.title.replace('{name}', buddyName)}
              </p>
              <span className="text-[9px] font-mono text-slate-300 shrink-0 opacity-80 hidden xs:inline">
                Tap or swipe!
              </span>
            </div>
            <p className="text-[10.5px] sm:text-[11px] leading-snug text-slate-200">
              {scene.subtitle.replace('{name}', buddyName)}
            </p>
          </div>
        </div>

        {/* ── Video Player Controls Row ─────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-0.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="h-7 sm:h-8 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-bold transition-all hover:brightness-125 active:scale-95 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            >
              {playing ? <Pause size={11} style={{ color: dotColor }} /> : <Play size={11} style={{ color: dotColor }} />}
              <span>{playing ? 'Pause' : isFinished ? 'Replay' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="h-7 w-7 sm:h-8 sm:w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
              aria-label="Restart intro"
              title="Restart intro"
            >
              <RotateCcw size={12} />
            </button>
            <span className="text-[10.5px] sm:text-[11px] font-mono ml-0.5" style={{ color: 'var(--text-muted)' }}>
              {formatSec(elapsedMs)} / 0:18
            </span>
          </div>

          <button
            type="button"
            onClick={triggerPoke}
            className="h-7 sm:h-8 px-2.5 rounded-xl border inline-flex items-center gap-1 text-[11px] font-bold transition-all hover:brightness-115 active:scale-90 cursor-pointer"
            style={{
              background: `color-mix(in srgb, ${dotColor} 14%, var(--bg-surface))`,
              borderColor: `color-mix(in srgb, ${dotColor} 35%, transparent)`,
              color: dotColor,
            }}
          >
            <Sparkles size={11} />
            <span>Boop{pokeCount > 0 ? ` ×${pokeCount}` : ''}</span>
          </button>
        </div>

        {/* ── Live Bright Palette Tester ────────────────────────── */}
        <div
          className="flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl border"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <span className="text-[10.5px] sm:text-[11px] font-bold shrink-0" style={{ color: 'var(--text-muted)' }}>
            Try glow:
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {ODEE_THEMES.map((pal) => {
              const active = buddyThemeId === pal.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => {
                    if (!muted && playChime) playChime('pop');
                    onSelectOdeeTheme?.(pal.id);
                  }}
                  title={pal.label}
                  aria-label={`Select ${pal.label} palette`}
                  className="h-5 w-5 rounded-lg border shrink-0 transition-transform active:scale-90 cursor-pointer"
                  style={{
                    background: pal.gradient,
                    borderColor: active ? pal.dotColor : 'rgba(255,255,255,0.45)',
                    transform: active ? 'scale(1.16)' : 'scale(1)',
                    boxShadow: active ? `0 0 10px ${pal.glow}` : 'none',
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* ── Footer CTAs ───────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={onSkip}
            className="px-2.5 py-2 rounded-xl text-xs font-semibold transition-opacity opacity-75 hover:opacity-100 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            Skip intro
          </button>
          <button
            type="button"
            onClick={onComplete}
            className="btn-glass-primary px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Meet {buddyName}</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
