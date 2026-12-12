import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  RotateCcw,
  Trophy,
  Zap,
  HelpCircle,
  Timer,
  Trash2,
  Play,
  AlertTriangle,
} from "lucide-react";
import HowToPlayModal from "../components/HowToPlayModal";

const BEST_SINGLE_KEY = "onedesk_funzone_reaction_best";
const BEST_AVG_KEY = "onedesk_funzone_reaction_best_avg";
const TOTAL_ROUNDS = 5;

function readIntStorage(key) {
  try {
    const val = parseInt(localStorage.getItem(key) || "0", 10);
    return val > 0 ? val : null;
  } catch {
    return null;
  }
}

function getReflexTier(ms) {
  if (!ms) return { label: "Ready", color: "var(--accent-color)" };
  if (ms < 185) return { label: "Lightning", color: "#34d399" };
  if (ms < 235) return { label: "Razor Sharp", color: "#22d3ee" };
  if (ms < 290) return { label: "Quick", color: "#fbbf24" };
  return { label: "Steady", color: "#c084fc" };
}

export default function ReactionSpeedGame() {
  const navigate = useNavigate();
  const timerRef = useRef(null);
  const goTsRef = useRef(0);
  const audioCtxRef = useRef(null);

  const [mode, setMode] = useState("five"); // five | quick
  const [phase, setPhase] = useState("idle"); // idle | waiting | ready | result | tooSoon | summary
  const [rounds, setRounds] = useState([]);
  const [lastMs, setLastMs] = useState(null);
  const [muted, setMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [newSingleRecord, setNewSingleRecord] = useState(false);
  const [newAvgRecord, setNewAvgRecord] = useState(false);

  const [bestSingle, setBestSingle] = useState(() => readIntStorage(BEST_SINGLE_KEY));
  const [bestAvg, setBestAvg] = useState(() => readIntStorage(BEST_AVG_KEY));

  const clearWaitTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearWaitTimer();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [clearWaitTimer]);

  const playTone = useCallback(
    (type) => {
      if (muted) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;

        if (type === "go") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(660, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.18);
        } else if (type === "hit") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(784, now + 0.09);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.2, now + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.15);
        } else {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.exponentialRampToValueAtTime(135, now + 0.16);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.22);
        }
      } catch {
        // Ignore audio errors
      }
    },
    [muted]
  );

  const beginWaitRound = useCallback(
    (resetSession = false) => {
      clearWaitTimer();
      if (resetSession) {
        setRounds([]);
        setLastMs(null);
        setNewSingleRecord(false);
        setNewAvgRecord(false);
      }
      setPhase("waiting");
      const delay = 1400 + Math.floor(Math.random() * 2400);
      timerRef.current = setTimeout(() => {
        goTsRef.current = performance.now();
        setPhase("ready");
        playTone("go");
      }, delay);
    },
    [clearWaitTimer, playTone]
  );

  const handleStageTap = useCallback(() => {
    if (showHelp) return;

    if (phase === "idle" || phase === "summary") {
      beginWaitRound(true);
      return;
    }

    if (phase === "tooSoon" || phase === "result") {
      if (mode === "five" && rounds.length >= TOTAL_ROUNDS) {
        setPhase("summary");
      } else {
        beginWaitRound(mode === "quick");
      }
      return;
    }

    if (phase === "waiting") {
      clearWaitTimer();
      playTone("fault");
      setPhase("tooSoon");
      return;
    }

    if (phase === "ready") {
      const reaction = Math.max(45, Math.round(performance.now() - goTsRef.current));
      playTone("hit");
      setLastMs(reaction);

      if (bestSingle === null || reaction < bestSingle) {
        setBestSingle(reaction);
        setNewSingleRecord(true);
        try {
          localStorage.setItem(BEST_SINGLE_KEY, String(reaction));
        } catch {
          // Ignore storage restrictions
        }
      }

      if (mode === "quick") {
        setRounds([reaction]);
        setPhase("result");
      } else {
        const nextRounds = [...rounds, reaction];
        setRounds(nextRounds);
        if (nextRounds.length >= TOTAL_ROUNDS) {
          const avg = Math.round(nextRounds.reduce((a, b) => a + b, 0) / nextRounds.length);
          if (bestAvg === null || avg < bestAvg) {
            setBestAvg(avg);
            setNewAvgRecord(true);
            try {
              localStorage.setItem(BEST_AVG_KEY, String(avg));
            } catch {
              // Ignore storage restrictions
            }
          }
          setPhase("summary");
        } else {
          setPhase("result");
        }
      }
    }
  }, [showHelp, phase, mode, rounds, bestSingle, bestAvg, beginWaitRound, clearWaitTimer, playTone]);

  // Keyboard support (Spacebar triggers tap seamlessly)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === "Space" && !e.repeat && !showHelp) {
        e.preventDefault();
        handleStageTap();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleStageTap, showHelp]);

  function handleModeSwitch(nextMode) {
    if (nextMode === mode) return;
    clearWaitTimer();
    setMode(nextMode);
    setRounds([]);
    setLastMs(null);
    setNewSingleRecord(false);
    setNewAvgRecord(false);
    setPhase("idle");
  }

  function handleResetStats() {
    clearWaitTimer();
    setBestSingle(null);
    setBestAvg(null);
    setRounds([]);
    setLastMs(null);
    setNewSingleRecord(false);
    setNewAvgRecord(false);
    setPhase("idle");
    try {
      localStorage.removeItem(BEST_SINGLE_KEY);
      localStorage.removeItem(BEST_AVG_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }

  const avgMs =
    rounds.length > 0 ? Math.round(rounds.reduce((sum, n) => sum + n, 0) / rounds.length) : null;
  const displayTier = getReflexTier(phase === "summary" ? avgMs : lastMs);

  const stageStyle = (() => {
    if (phase === "ready") {
      return {
        background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
        borderColor: "#34d399",
        color: "#ffffff",
        boxShadow: "0 18px 46px rgba(16, 185, 129, 0.35)",
      };
    }
    if (phase === "waiting") {
      return {
        background: "linear-gradient(135deg, rgba(244, 63, 94, 0.22), rgba(251, 146, 60, 0.18))",
        borderColor: "rgba(244, 63, 94, 0.55)",
        color: "var(--text-primary)",
      };
    }
    if (phase === "tooSoon") {
      return {
        background: "rgba(245, 158, 11, 0.16)",
        borderColor: "rgba(245, 158, 11, 0.55)",
        color: "var(--text-primary)",
      };
    }
    return {
      background: "var(--bg-card)",
      borderColor: "var(--border-card)",
      color: "var(--text-primary)",
    };
  })();

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-5 animate-fade-in select-none pb-24 sm:pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => navigate("/fun-zone")}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors hover:opacity-80 cursor-pointer"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-card)",
            color: "var(--text-primary)",
          }}
        >
          <ArrowLeft size={15} />
          <span>Fun Zone</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <Zap size={18} style={{ color: "var(--accent-color)" }} className="shrink-0" />
          <h1
            className="text-lg sm:text-xl font-extrabold font-display tracking-tight leading-tight break-words"
            style={{ color: "var(--text-primary)" }}
          >
            Reaction Speed
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            className="p-2 rounded-xl border transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-primary)",
            }}
            aria-label="How to play Reaction Speed"
            title="How to Play"
          >
            <HelpCircle size={16} />
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-xl border transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-primary)",
            }}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            title={muted ? "Unmute sound" : "Mute sound"}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            type="button"
            onClick={handleResetStats}
            className="p-2 rounded-xl border transition-colors hover:text-rose-500 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-muted)",
            }}
            aria-label="Reset game stats"
            title="Reset saved records"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Mode Switcher + Personal Records Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div
          className="inline-flex p-1 rounded-2xl border self-start"
          style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          {[
            { id: "five", label: "5-Round Avg" },
            { id: "quick", label: "Quick Try" },
          ].map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleModeSwitch(tab.id)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                style={
                  active
                    ? {
                        background: "var(--accent-gradient)",
                        color: "var(--accent-on-primary, #ffffff)",
                      }
                    : { color: "var(--text-muted)" }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div
            className="px-3 py-1.5 rounded-xl border flex items-center gap-1.5"
            style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <Zap size={12} style={{ color: "var(--accent-color)" }} />
            <span style={{ color: "var(--text-muted)" }}>Best Single:</span>
            <span className="font-mono font-bold" style={{ color: "var(--text-primary)" }}>
              {bestSingle ? `${bestSingle} ms` : "-- ms"}
            </span>
          </div>
          <div
            className="px-3 py-1.5 rounded-xl border flex items-center gap-1.5"
            style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <Trophy size={12} className="text-amber-500" />
            <span style={{ color: "var(--text-muted)" }}>Best Avg:</span>
            <span className="font-mono font-bold" style={{ color: "var(--text-primary)" }}>
              {bestAvg ? `${bestAvg} ms` : "-- ms"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Reflex Touch/Click Arena */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          handleStageTap();
        }}
        className="w-full min-h-[280px] sm:min-h-[330px] rounded-3xl border-2 p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-3 transition-all duration-150 cursor-pointer touch-manipulation active:scale-[0.99]"
        style={stageStyle}
      >
        {phase === "idle" && (
          <>
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
              style={{
                background: "var(--accent-gradient)",
                color: "var(--accent-on-primary, #ffffff)",
              }}
            >
              <Play size={26} />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold font-display leading-snug break-words">
              {mode === "five" ? "Test Your 5-Round Reflexes" : "Quick Single Reflex Check"}
            </h2>
            <p className="text-xs sm:text-sm max-w-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Tap anywhere in this box when it turns bright green. Don&apos;t jump early!
            </p>
            <span
              className="mt-1 px-4 py-2 rounded-xl text-xs font-bold"
              style={{
                background: "var(--accent-gradient)",
                color: "var(--accent-on-primary, #ffffff)",
              }}
            >
              Tap or Press Space to Start
            </span>
          </>
        )}

        {phase === "waiting" && (
          <>
            <Timer size={40} className="text-rose-500 animate-pulse" />
            <h2 className="text-2xl sm:text-3xl font-black font-display tracking-tight">
              Wait for Green…
            </h2>
            <p className="text-xs sm:text-sm opacity-80">
              {mode === "five" ? `Round ${rounds.length + 1} of ${TOTAL_ROUNDS}` : "Get ready…"}
            </p>
          </>
        )}

        {phase === "ready" && (
          <>
            <Zap size={48} strokeWidth={2.5} />
            <h2 className="text-3xl sm:text-4xl font-black font-display tracking-tight">
              TAP NOW!
            </h2>
            <p className="text-xs sm:text-sm font-semibold opacity-95">
              Tap screen or hit Spacebar!
            </p>
          </>
        )}

        {phase === "tooSoon" && (
          <>
            <AlertTriangle size={38} className="text-amber-500" />
            <h2 className="text-xl sm:text-2xl font-black font-display">Too Soon!</h2>
            <p className="text-xs sm:text-sm max-w-xs" style={{ color: "var(--text-muted)" }}>
              You tapped before it turned green. Tap anywhere to retry this round cleanly.
            </p>
          </>
        )}

        {phase === "result" && lastMs !== null && (
          <>
            <span
              className="px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border"
              style={{
                color: displayTier.color,
                background: `color-mix(in srgb, ${displayTier.color} 15%, var(--bg-surface))`,
                borderColor: `color-mix(in srgb, ${displayTier.color} 35%, transparent)`,
              }}
            >
              {displayTier.label}
              {newSingleRecord ? " · New Best!" : ""}
            </span>
            <div className="text-4xl sm:text-5xl font-black font-mono tracking-tight">
              {lastMs} <span className="text-xl sm:text-2xl font-bold opacity-75">ms</span>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
              {mode === "five"
                ? `Tap anywhere for Round ${rounds.length + 1} of ${TOTAL_ROUNDS}`
                : "Tap anywhere to try again"}
            </p>
          </>
        )}

        {phase === "summary" && avgMs !== null && (
          <>
            <span
              className="px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border"
              style={{
                color: displayTier.color,
                background: `color-mix(in srgb, ${displayTier.color} 15%, var(--bg-surface))`,
                borderColor: `color-mix(in srgb, ${displayTier.color} 35%, transparent)`,
              }}
            >
              {newAvgRecord ? "New 5-Round Record!" : `${displayTier.label} Reflexes`}
            </span>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                5-Round Average
              </p>
              <div className="text-4xl sm:text-5xl font-black font-mono tracking-tight mt-0.5">
                {avgMs} <span className="text-xl sm:text-2xl font-bold opacity-75">ms</span>
              </div>
            </div>
            <span
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
              style={{
                background: "var(--accent-gradient)",
                color: "var(--accent-on-primary, #ffffff)",
              }}
            >
              <RotateCcw size={13} />
              <span>Play Another 5 Rounds</span>
            </span>
          </>
        )}
      </button>

      {/* Round Split Pills */}
      {mode === "five" && (
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => {
            const val = rounds[i];
            const filled = val !== undefined;
            return (
              <div
                key={i}
                className="p-2 rounded-xl border text-center transition-all"
                style={{
                  background: filled ? "var(--bg-surface)" : "var(--bg-card)",
                  borderColor: filled ? "var(--accent-color)" : "var(--border-subtle)",
                }}
              >
                <div className="text-[10px] font-mono uppercase" style={{ color: "var(--text-muted)" }}>
                  R{i + 1}
                </div>
                <div
                  className="text-xs sm:text-sm font-mono font-bold mt-0.5"
                  style={{ color: filled ? "var(--text-primary)" : "var(--text-muted)" }}
                >
                  {filled ? `${val}ms` : "—"}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <HowToPlayModal
        open={showHelp}
        onClose={() => setShowHelp(false)}
        title="Reaction Speed"
        type="reaction-speed"
        steps={[
          "Tap the arena or press Spacebar to start.",
          "Wait calmly while the panel is red—tapping early triggers a false start.",
          "As soon as the panel flashes bright green, tap immediately to clock your millisecond reflex!",
        ]}
      />
    </div>
  );
}
