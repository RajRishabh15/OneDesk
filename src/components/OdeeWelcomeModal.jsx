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

const SCENES = [
  {
    id: 'hello',
    startMs: 0,
    endMs: 4500,
    tag: '01 · Say Hi',
    title: "Hey! I'm {name} ✨",
    subtitle: "Your tiny living buddy inside OneDesk — I live right on your screen and help you breeze through every page.",
    mood: 'excited',
  },
  {
    id: 'point',
    startMs: 4500,
    endMs: 9500,
    tag: '02 · Visual Guide',
    title: 'I Point Straight To It 🎯',
    subtitle: 'Tap "Get Tutorial" anytime and I’ll draw a smooth glowing arrow right to the exact button or feature.',
    mood: 'curious',
  },
  {
    id: 'ai',
    startMs: 9500,
    endMs: 14000,
    tag: '03 · Mini AI',
    title: "Say It & I'll Run It ⚡",
    subtitle: 'Open my AI tab to switch workspace themes, add quick tasks, schedule events, or rename me on the spot.',
    mood: 'thinking',
  },
  {
    id: 'ready',
    startMs: 14000,
    endMs: 18000,
    tag: '04 · Make It Yours',
    title: 'Drag Me Anywhere 🚀',
    subtitle: 'Slide me to any corner, pick my bright glow palette below, and tap Meet {name} whenever you’re ready!',
    mood: 'wink',
  },
];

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

  const lastSceneRef = useRef(-1);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const palette = getOdeeTheme(buddyThemeId);
  const c0 = palette?.swatch?.[0] || '#bae6fd';
  const c1 = palette?.swatch?.[1] || '#6ee7b7';
  const dotColor = palette?.dotColor || '#38bdf8';

  // Reset timeline whenever welcome modal opens freshly
  useEffect(() => {
    if (!open) return;
    setElapsedMs(0);
    setPlaying(true);
    setPokeCount(0);
    lastSceneRef.current = -1;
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
    const idx = SCENES.findIndex((s) => elapsedMs >= s.startMs && elapsedMs < s.endMs);
    return idx === -1 ? SCENES.length - 1 : idx;
  }, [elapsedMs]);

  const scene = SCENES[currentSceneIdx] || SCENES[0];
  const sceneSpan = Math.max(1, scene.endMs - scene.startMs);
  const sceneProgress = Math.min(1, Math.max(0, (elapsedMs - scene.startMs) / sceneSpan));

  // Soft synthesized sound beat on scene changes
  useEffect(() => {
    if (!open || !playing) return;
    if (lastSceneRef.current !== currentSceneIdx) {
      lastSceneRef.current = currentSceneIdx;
      if (!mutedRef.current && playChime) {
        playChime(currentSceneIdx === SCENES.length - 1 ? 'success' : 'pop');
      }
    }
  }, [open, playing, currentSceneIdx, playChime]);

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
    const angle = (Math.random() - 0.5) * 70;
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
    const target = SCENES[idx];
    if (!target) return;
    lastSceneRef.current = idx;
    setElapsedMs(target.startMs + 20);
    setPlaying(true);
  }

  // Dynamic choreographed stage transforms per scene
  const isFinished = elapsedMs >= TOTAL_DURATION_MS;
  const activeMood = pokeCount > 0 && sceneProgress < 0.3 ? 'excited' : scene.mood;

  // Actor X/Y choreography smoothly driven by scene + progress
  let actorTransform = 'translate(0px, 0px) scale(1)';
  if (scene.id === 'hello') {
    const bounce = Math.sin(sceneProgress * Math.PI * 3) * 6;
    const scale = sceneProgress < 0.16 ? 0.65 + (sceneProgress / 0.16) * 0.42 : 1.04;
    actorTransform = `translate(0px, ${(-bounce).toFixed(1)}px) scale(${scale.toFixed(2)})`;
  } else if (scene.id === 'point') {
    actorTransform = `translate(-58px, 4px) scale(0.95)`;
  } else if (scene.id === 'ai') {
    const bob = Math.sin(sceneProgress * Math.PI * 4) * 4;
    actorTransform = `translate(-52px, ${bob.toFixed(1)}px) scale(0.95)`;
  } else if (scene.id === 'ready') {
    const glideX = Math.sin(sceneProgress * Math.PI * 2) * 58;
    const glideY = Math.cos(sceneProgress * Math.PI * 2) * 14 - 4;
    actorTransform = `translate(${glideX.toFixed(1)}px, ${glideY.toFixed(1)}px) scale(1.04)`;
  }

  const arrowDraw = scene.id === 'point'
    ? Math.min(1, Math.max(0, (sceneProgress - 0.12) / 0.42))
    : 0;

  return createPortal(
    <div
      data-odee-ui="true"
      role="dialog"
      aria-modal="true"
      aria-label={`Meet ${buddyName}`}
      className="fixed inset-0 z-[1220] flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      style={{
        background: 'rgba(6, 8, 18, 0.72)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
      onClick={onSkip}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[490px] max-h-[92dvh] overflow-y-auto custom-scrollbar rounded-[26px] sm:rounded-[30px] border p-3.5 sm:p-5 shadow-2xl space-y-3.5 animate-odee-panel"
        style={{
          background: 'var(--bg-card-solid)',
          borderColor: 'var(--border-card)',
          boxShadow: `0 28px 80px rgba(0,0,0,0.68), 0 0 0 1px color-mix(in srgb, ${dotColor} 28%, transparent)`,
        }}
      >
        {/* Top Chrome: Badge + Sound Mute + Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider shrink-0"
              style={{
                background: `color-mix(in srgb, ${dotColor} 15%, var(--bg-surface))`,
                borderColor: `color-mix(in srgb, ${dotColor} 40%, transparent)`,
                color: dotColor,
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: dotColor }} />
              <span>Welcome Reel</span>
            </span>
            <span className="text-[11px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>
              {scene.tag}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="h-8 w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: muted ? 'var(--text-muted)' : dotColor,
              }}
              aria-label={muted ? 'Unmute chimes' : 'Mute chimes'}
              title={muted ? 'Unmute chimes' : 'Mute chimes'}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="h-8 w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
              aria-label="Close welcome"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* ── Interactive Mini-Cinema Stage ─────────────────────── */}
        <div
          onClick={triggerPoke}
          className="relative rounded-[22px] border overflow-hidden select-none cursor-pointer group"
          style={{
            background: 'radial-gradient(circle at 50% 35%, color-mix(in srgb, ' + dotColor + ' 16%, #0b1020), #070913 85%)',
            borderColor: `color-mix(in srgb, ${dotColor} 32%, var(--border-subtle))`,
            minHeight: '226px',
          }}
        >
          {/* Animated Ambient Bokeh Glows in Odee Colors */}
          <div
            className="absolute -top-12 -left-10 w-44 h-44 rounded-full blur-3xl opacity-35 pointer-events-none transition-all duration-700"
            style={{ background: c0 }}
          />
          <div
            className="absolute -bottom-12 -right-10 w-44 h-44 rounded-full blur-3xl opacity-30 pointer-events-none transition-all duration-700"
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

          {/* Story Segment Progress Strip at Top of Video Frame */}
          <div className="absolute top-2.5 inset-x-3 z-20 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {SCENES.map((s, idx) => {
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
                  className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${fill}%`,
                      background: `linear-gradient(90deg, ${c0}, ${dotColor})`,
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Stage Centerpiece Choreography */}
          <div className="relative z-10 flex flex-col items-center justify-center px-4 pt-9 pb-16 min-h-[226px]">
            <div className="relative flex items-center justify-center w-full h-[116px]">
              {/* Scene 2 Prop: Mini Focus Card + Smooth Drawing Pointer Arrow */}
              {scene.id === 'point' && (
                <>
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                    viewBox="0 0 360 116"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <path
                      d="M 152 56 Q 192 22 230 50"
                      fill="none"
                      stroke={dotColor}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeDasharray="110"
                      strokeDashoffset={Math.round((1 - arrowDraw) * 110)}
                    />
                    {arrowDraw > 0.72 && (
                      <path
                        d="M 223 43 L 233 51 L 222 54 Z"
                        fill={dotColor}
                      />
                    )}
                  </svg>
                  <div
                    className="absolute right-3 sm:right-8 top-1/2 -translate-y-1/2 rounded-xl border px-3 py-2 text-left shadow-lg transition-all duration-500"
                    style={{
                      background: 'rgba(15, 23, 42, 0.86)',
                      borderColor: arrowDraw > 0.7 ? dotColor : 'rgba(255,255,255,0.16)',
                      boxShadow: arrowDraw > 0.7 ? `0 0 18px ${palette.glow}` : 'none',
                      transform: `translateY(-50%) scale(${arrowDraw > 0.7 ? 1.04 : 0.96})`,
                    }}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <MousePointerClick size={11} style={{ color: dotColor }} />
                      <span className="text-[10px] font-bold text-white">Focus Task</span>
                    </div>
                    <p className="text-[9px] text-slate-300 font-mono">1-tap walkthrough!</p>
                  </div>
                </>
              )}

              {/* Scene 3 Prop: Mini AI Action Chips Cycling Live */}
              {scene.id === 'ai' && (
                <div className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 flex flex-col gap-1.5 pointer-events-none">
                  {[
                    { label: 'Theme → Aurora', activeAt: 0.08 },
                    { label: '+ Task Review slides', activeAt: 0.36 },
                    { label: 'Schedule @ 4pm', activeAt: 0.65 },
                  ].map((chip) => {
                    const lit = sceneProgress >= chip.activeAt;
                    return (
                      <div
                        key={chip.label}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[10px] font-bold transition-all duration-300"
                        style={{
                          background: lit ? `color-mix(in srgb, ${dotColor} 22%, #0f172a)` : 'rgba(15, 23, 42, 0.72)',
                          borderColor: lit ? dotColor : 'rgba(255,255,255,0.14)',
                          color: lit ? '#ffffff' : '#94a3b8',
                          transform: lit ? 'translateX(0px) scale(1)' : 'translateX(10px) scale(0.95)',
                          opacity: lit ? 1 : 0.45,
                        }}
                      >
                        {lit ? <Check size={10} style={{ color: c1 }} /> : <Wand2 size={10} />}
                        <span>{chip.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Scene 4 Prop: Dashed Drag Orbit Track */}
              {scene.id === 'ready' && (
                <div
                  className="absolute inset-x-10 sm:inset-x-16 inset-y-2 rounded-2xl border border-dashed flex items-start justify-end p-2 pointer-events-none"
                  style={{ borderColor: `color-mix(in srgb, ${dotColor} 42%, transparent)` }}
                >
                  <span
                    className="inline-flex items-center gap-1 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(15,23,42,0.78)', color: c0 }}
                  >
                    <Move size={9} /> Drag anywhere
                  </span>
                </div>
              )}

              {/* Starring Actor: Living Odee Orb */}
              <div
                className="relative transition-transform duration-300 ease-out"
                style={{ transform: actorTransform }}
              >
                {/* Speech Wave Tag on Scene 1 */}
                {scene.id === 'hello' && (
                  <div
                    className="absolute -top-6 -right-12 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-md whitespace-nowrap animate-bounce"
                    style={{
                      background: palette.gradient,
                      color: palette.ink,
                    }}
                  >
                    Hiya!! 👋
                  </div>
                )}

                <OdeeAvatar mood={activeMood} size="lg" active themeId={buddyThemeId} />

                {/* Interactive Tap Sparkles */}
                {bursts.map((b) => (
                  <span
                    key={b.id}
                    className="absolute -top-2 left-1/2 -translate-x-1/2 text-xs font-bold pointer-events-none animate-odee-float"
                    style={{
                      color: dotColor,
                      transform: `translate(${Math.round(b.angle * 0.45)}px, -16px)`,
                    }}
                  >
                    ✨
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Subtitle Overlay inside Video Stage */}
          <div
            className="absolute bottom-0 inset-x-0 px-3.5 sm:px-4 py-2.5 backdrop-blur-md border-t"
            style={{
              background: 'rgba(7, 10, 20, 0.72)',
              borderColor: 'rgba(255,255,255,0.1)',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <p className="text-xs sm:text-[13px] font-extrabold text-white font-display truncate">
                {scene.title.replace('{name}', buddyName)}
              </p>
              <span className="text-[9.5px] font-mono text-slate-300 shrink-0 opacity-80">
                Tap stage to poke!
              </span>
            </div>
            <p className="text-[11px] leading-snug text-slate-200">
              {scene.subtitle.replace('{name}', buddyName)}
            </p>
          </div>
        </div>

        {/* ── Video Player Controls Row ─────────────────────────── */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="h-8 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-bold transition-all hover:brightness-125 active:scale-95 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            >
              {playing ? <Pause size={12} style={{ color: dotColor }} /> : <Play size={12} style={{ color: dotColor }} />}
              <span>{playing ? 'Pause' : isFinished ? 'Replay' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="h-8 w-8 rounded-xl border flex items-center justify-center transition-all hover:brightness-125 active:scale-90 cursor-pointer"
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
            <span className="text-[11px] font-mono ml-1" style={{ color: 'var(--text-muted)' }}>
              {formatSec(elapsedMs)} / 0:18
            </span>
          </div>

          <button
            type="button"
            onClick={triggerPoke}
            className="h-8 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-bold transition-all hover:brightness-115 active:scale-90 cursor-pointer"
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
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <span className="text-[11px] font-bold shrink-0" style={{ color: 'var(--text-muted)' }}>
            Try my glow:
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
            className="px-3 py-2 rounded-xl text-xs font-semibold transition-opacity opacity-75 hover:opacity-100 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            Skip intro
          </button>
          <button
            type="button"
            onClick={onComplete}
            className="btn-glass-primary px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg cursor-pointer inline-flex items-center gap-1.5"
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
