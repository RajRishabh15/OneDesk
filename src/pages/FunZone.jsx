import { useNavigate } from "react-router-dom";
import {
  Gamepad2,
  CircleDot,
  ArrowRight,
  Timer,
  Sparkles,
  Trophy,
  Grid3X3,
  Zap,
  Keyboard,
  GitCommitHorizontal,
  Music,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { formatStopwatch } from "./BubblePopGame";

const UPCOMING_GAMES = [
  {
    name: "2048",
    desc: "Classic tile-merging number puzzle for quick strategic breaks.",
    icon: Grid3X3,
    color: "#fbbf24",
    badge: "Next Up",
  },
  {
    name: "Neon Snake",
    desc: "Theme-colored arcade snake with swipe & arrow controls.",
    icon: Zap,
    color: "#34d399",
    badge: "Coming Soon",
  },
  {
    name: "Typing Sprint",
    desc: "30-second WPM challenge powered by OneDesk hourly quotes.",
    icon: Keyboard,
    color: "#818cf8",
    badge: "Coming Soon",
  },
];

export default function FunZone() {
  const navigate = useNavigate();
  const { playChime } = useSettings();

  const totalPopped = (() => {
    try {
      return parseInt(localStorage.getItem("onedesk_funzone_popped") || "0", 10) || 0;
    } catch {
      return 0;
    }
  })();

  const bestZenTime = (() => {
    try {
      const v = parseInt(localStorage.getItem("onedesk_funzone_best_time") || "0", 10);
      return v > 0 ? v : null;
    } catch {
      return null;
    }
  })();

  const bestScore = (() => {
    try {
      return parseInt(localStorage.getItem("onedesk_funzone_best") || "0", 10) || 0;
    } catch {
      return 0;
    }
  })();

  const oneStrokeSolved = (() => {
    try {
      const raw = localStorage.getItem("onedesk_funzone_onestroke_solved");
      return raw ? JSON.parse(raw).length : 0;
    } catch {
      return 0;
    }
  })();

  const echoGridBest = (() => {
    try {
      return parseInt(localStorage.getItem("onedesk_funzone_echogrid_best") || "0", 10) || 0;
    } catch {
      return 0;
    }
  })();

  const reactionBestSingle = (() => {
    try {
      const v = parseInt(localStorage.getItem("onedesk_funzone_reaction_best") || "0", 10);
      return v > 0 ? v : null;
    } catch {
      return null;
    }
  })();

  const reactionBestAvg = (() => {
    try {
      const v = parseInt(localStorage.getItem("onedesk_funzone_reaction_best_avg") || "0", 10);
      return v > 0 ? v : null;
    } catch {
      return null;
    }
  })();

  function openBubblePop() {
    if (playChime) playChime("pop");
    navigate("/fun-zone/bubble-pop");
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6 animate-fade-in select-none">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-sm"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--accent-color)",
            }}
          >
            <Gamepad2 size={22} strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h1
                className="text-xl sm:text-2xl md:text-3xl font-extrabold font-display tracking-tight"
                style={{ color: "var(--text-primary)" }}
              >
                Fun Zone
              </h1>
              <span
                className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                style={{
                  background: "color-mix(in srgb, var(--accent-color) 15%, transparent)",
                  borderColor: "color-mix(in srgb, var(--accent-color) 35%, transparent)",
                  color: "var(--accent-color)",
                }}
              >
                Arcade
              </span>
            </div>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
              Pick a mini-game to unwind, beat your stopwatch record, and recharge between tasks.
            </p>
          </div>
        </div>
      </div>

      {/* ── Playable Game Option Box (Opens Dedicated Game Page) ── */}
      <button
        type="button"
        data-odee-target="fun-bubble-card"
        onClick={openBubblePop}
        className="w-full text-left rounded-3xl border p-4 sm:p-6 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer group relative overflow-hidden"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--border-card)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.14)",
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <div
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
              style={{
                background: "var(--accent-gradient)",
                color: "var(--accent-on-primary, #ffffff)",
              }}
            >
              <CircleDot size={26} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  className="text-base sm:text-lg font-extrabold font-display tracking-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  Zen Bubble Pop &amp; Grid Clear
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  Playable
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Pop tactile bubbles at your own pace or clear matching color clusters. Race the built-in stopwatch to set your fastest sheet record!
              </p>

              {/* Personal Records Strip */}
              <div data-odee-target="fun-records" className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                  <Timer size={12} style={{ color: "var(--accent-color)" }} />
                  Best Time:{" "}
                  <span className="font-mono" style={{ color: "var(--accent-color)" }}>
                    {bestZenTime ? formatStopwatch(bestZenTime) : "--:--.--"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                  <Sparkles size={12} className="text-amber-600 dark:text-amber-400" />
                  Popped: <span className="font-mono">{totalPopped}</span>
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                  <Trophy size={12} className="text-emerald-600 dark:text-emerald-400" />
                  Best Score: <span className="font-mono">{bestScore}</span>
                </span>
              </div>
            </div>
          </div>

          <div
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold shrink-0 shadow-md transition-transform group-hover:translate-x-0.5 w-full sm:w-auto"
            style={{
              background: "var(--accent-gradient)",
              color: "var(--accent-on-primary, #ffffff)",
            }}
          >
            <span>Play Now</span>
            <ArrowRight size={14} />
          </div>
        </div>
      </button>

      {/* ── One-Stroke Path Card ──────────────────────────────── */}
      <button
        type="button"
        data-odee-target="fun-onestroke-card"
        onClick={() => {
          if (playChime) playChime("pop");
          navigate("/fun-zone/one-stroke");
        }}
        className="w-full text-left rounded-3xl border p-4 sm:p-6 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer group relative overflow-hidden"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--border-card)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.14)",
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <div
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
              style={{
                background: "var(--accent-gradient)",
                color: "var(--accent-on-primary, #ffffff)",
              }}
            >
              <GitCommitHorizontal size={26} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  className="text-base sm:text-lg font-extrabold font-display tracking-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  One-Stroke Path
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  Playable
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Trace every line in a geometric shape in one continuous stroke without lifting or retracing. Works seamlessly with touch or mouse!
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                  <Trophy size={12} className="text-emerald-600 dark:text-emerald-400" />
                  Levels Solved: <span className="font-mono">{oneStrokeSolved}/7</span>
                </span>
              </div>
            </div>
          </div>

          <div
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold shrink-0 shadow-md transition-transform group-hover:translate-x-0.5 w-full sm:w-auto"
            style={{
              background: "var(--accent-gradient)",
              color: "var(--accent-on-primary, #ffffff)",
            }}
          >
            <span>Play Now</span>
            <ArrowRight size={14} />
          </div>
        </div>
      </button>

      {/* ── Echo Grid Card ────────────────────────────────────── */}
      <button
        type="button"
        data-odee-target="fun-echogrid-card"
        onClick={() => {
          if (playChime) playChime("pop");
          navigate("/fun-zone/echo-grid");
        }}
        className="w-full text-left rounded-3xl border p-4 sm:p-6 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer group relative overflow-hidden"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--border-card)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.14)",
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <div
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
              style={{
                background: "var(--accent-gradient)",
                color: "var(--accent-on-primary, #ffffff)",
              }}
            >
              <Music size={26} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  className="text-base sm:text-lg font-extrabold font-display tracking-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  Echo Grid
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  Playable
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Watch and listen to the glowing 3×3 pentatonic sound grid, then repeat the growing melody from memory.
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                  <Trophy size={12} className="text-amber-600 dark:text-amber-400" />
                  Best Round: <span className="font-mono">{echoGridBest}</span>
                </span>
              </div>
            </div>
          </div>

          <div
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold shrink-0 shadow-md transition-transform group-hover:translate-x-0.5 w-full sm:w-auto"
            style={{
              background: "var(--accent-gradient)",
              color: "var(--accent-on-primary, #ffffff)",
            }}
          >
            <span>Play Now</span>
            <ArrowRight size={14} />
          </div>
        </div>
      </button>

      {/* ── Reaction Speed Card ───────────────────────────────── */}
      <button
        type="button"
        data-odee-target="fun-reaction-card"
        onClick={() => {
          if (playChime) playChime("pop");
          navigate("/fun-zone/reaction-speed");
        }}
        className="w-full text-left rounded-3xl border p-4 sm:p-6 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer group relative overflow-hidden"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--border-card)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.14)",
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <div
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
              style={{
                background: "var(--accent-gradient)",
                color: "var(--accent-on-primary, #ffffff)",
              }}
            >
              <Zap size={26} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  className="text-base sm:text-lg font-extrabold font-display tracking-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  Reaction Speed
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  Playable
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Test your millisecond reflexes when the arena flashes green—clock 5-round averages or quick single sprints!
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                  <Zap size={12} style={{ color: "var(--accent-color)" }} />
                  Best Single:{" "}
                  <span className="font-mono" style={{ color: "var(--accent-color)" }}>
                    {reactionBestSingle ? `${reactionBestSingle} ms` : "-- ms"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                  <Trophy size={12} className="text-amber-600 dark:text-amber-400" />
                  Best 5-Avg:{" "}
                  <span className="font-mono">
                    {reactionBestAvg ? `${reactionBestAvg} ms` : "-- ms"}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold shrink-0 shadow-md transition-transform group-hover:translate-x-0.5 w-full sm:w-auto"
            style={{
              background: "var(--accent-gradient)",
              color: "var(--accent-on-primary, #ffffff)",
            }}
          >
            <span>Play Now</span>
            <ArrowRight size={14} />
          </div>
        </div>
      </button>

      {/* ── More Arcade Games Grid (Coming Soon) ─────────────── */}
      <div>
        <p
          className="text-[11px] font-bold uppercase tracking-widest mb-3 px-1"
          style={{ color: "var(--text-muted)" }}
        >
          More Games Coming Soon
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {UPCOMING_GAMES.map(({ name, desc, icon: Icon, color, badge }) => (
            <div
              key={name}
              className="rounded-2xl border p-4 flex items-start gap-3.5 opacity-85"
              style={{
                background: "var(--bg-card)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color,
                }}
              >
                <Icon size={18} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold leading-snug break-words" style={{ color: "var(--text-primary)" }}>
                    {name}
                  </h3>
                  <span
                    className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0"
                    style={{
                      background: "var(--bg-surface)",
                      color: "var(--text-muted)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    {badge}
                  </span>
                </div>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
