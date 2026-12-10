import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Trophy,
  Music,
  HelpCircle,
} from "lucide-react";
import HowToPlayModal from "../components/HowToPlayModal";

// 9-note C-major pentatonic scale (C4..G5) for pleasant, harmonic sequences
const PENTATONIC_FREQS = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
];

const TILE_COLORS = [
  "#f43f5e", // rose
  "#fb923c", // orange
  "#fbbf24", // amber
  "#34d399", // emerald
  "#22d3ee", // cyan
  "#60a5fa", // blue
  "#818cf8", // indigo
  "#c084fc", // purple
  "#f472b6", // pink
];

function pickRandomTile() {
  return Math.floor(Math.random() * 9);
}

export default function EchoGridGame() {
  const navigate = useNavigate();
  const audioCtxRef = useRef(null);
  const timersRef = useRef([]);

  const [sequence, setSequence] = useState([]);
  const [userStep, setUserStep] = useState(0);
  const [activeTile, setActiveTile] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | watching | playing | gameover
  const [muted, setMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [bestScore, setBestScore] = useState(() => {
    try {
      return parseInt(localStorage.getItem("onedesk_funzone_echogrid_best") || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [clearTimers]);

  const playTone = useCallback(
    (index, duration = 0.28) => {
      if (muted) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(PENTATONIC_FREQS[index], ctx.currentTime);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration + 0.02);
      } catch {
        // ignore audio errors
      }
    },
    [muted]
  );

  const playSequence = useCallback(
    (seq) => {
      clearTimers();
      setStatus("watching");
      setUserStep(0);

      const stepMs = Math.max(320, 560 - seq.length * 18);

      seq.forEach((tileIdx, i) => {
        const startT = setTimeout(() => {
          setActiveTile(tileIdx);
          playTone(tileIdx, 0.26);
        }, i * stepMs + 220);

        const endT = setTimeout(() => {
          setActiveTile(null);
        }, i * stepMs + 220 + stepMs * 0.6);

        timersRef.current.push(startT, endT);
      });

      const doneT = setTimeout(() => {
        setStatus("playing");
      }, seq.length * stepMs + 260);
      timersRef.current.push(doneT);
    },
    [clearTimers, playTone]
  );

  const startGame = () => {
    const first = Math.floor(Math.random() * 9);
    const nextSeq = [first];
    setSequence(nextSeq);
    playSequence(nextSeq);
  };

  const handleTileTap = (idx) => {
    if (status !== "playing") return;

    setActiveTile(idx);
    playTone(idx, 0.22);
    const clearT = setTimeout(() => setActiveTile(null), 180);
    timersRef.current.push(clearT);

    if (idx !== sequence[userStep]) {
      // Wrong tile
      setStatus("gameover");
      const score = Math.max(0, sequence.length - 1);
      if (score > bestScore) {
        setBestScore(score);
        try {
          localStorage.setItem("onedesk_funzone_echogrid_best", String(score));
        } catch {
          // ignore
        }
      }
      return;
    }

    const nextStep = userStep + 1;
    if (nextStep === sequence.length) {
      // Completed round!
      const score = sequence.length;
      if (score > bestScore) {
        setBestScore(score);
        try {
          localStorage.setItem("onedesk_funzone_echogrid_best", String(score));
        } catch {
          // ignore
        }
      }
      const nextTile = pickRandomTile();
      const nextSeq = [...sequence, nextTile];
      setSequence(nextSeq);
      const nextRoundT = setTimeout(() => {
        playSequence(nextSeq);
      }, 480);
      timersRef.current.push(nextRoundT);
    } else {
      setUserStep(nextStep);
    }
  };

  const currentRound = sequence.length;

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-in select-none">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => navigate("/fun-zone")}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors hover:opacity-80 cursor-pointer"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-card)",
            color: "var(--text-primary)",
          }}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <div className="flex items-center gap-2">
          <Music size={18} style={{ color: "var(--accent-color)" }} />
          <h1
            className="text-lg sm:text-xl font-extrabold font-display tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Echo Grid
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHelp(true)}
            className="p-2 rounded-xl border transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-primary)",
            }}
            aria-label="How to Play"
            title="How to Play"
          >
            <HelpCircle size={16} />
          </button>
          <button
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-xl border transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-primary)",
            }}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div
        className="flex items-center justify-between p-3.5 rounded-2xl border"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-card)",
        }}
      >
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: "var(--text-muted)" }}>
            Round
          </p>
          <p className="text-lg font-extrabold" style={{ color: "var(--text-primary)" }}>
            {currentRound}
          </p>
        </div>

        <div className="text-center">
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-bold"
            style={{
              background:
                status === "watching"
                  ? "rgba(251, 191, 36, 0.15)"
                  : status === "playing"
                  ? "rgba(52, 211, 153, 0.15)"
                  : status === "gameover"
                  ? "rgba(244, 63, 94, 0.15)"
                  : "var(--bg-card)",
              color:
                status === "watching"
                  ? "#fbbf24"
                  : status === "playing"
                  ? "#34d399"
                  : status === "gameover"
                  ? "#f43f5e"
                  : "var(--text-secondary)",
            }}
          >
            {status === "idle" && "Ready to Play"}
            {status === "watching" && "Watch & Listen..."}
            {status === "playing" && `Your Turn (${userStep}/${sequence.length})`}
            {status === "gameover" && "Missed! Game Over"}
          </span>
        </div>

        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wider font-semibold flex items-center justify-end gap-1" style={{ color: "var(--text-muted)" }}>
            <Trophy size={11} className="text-amber-400" />
            Best
          </p>
          <p className="text-lg font-extrabold" style={{ color: "var(--text-primary)" }}>
            {bestScore}
          </p>
        </div>
      </div>

      {/* 3x3 Responsive Grid */}
      <div
        className="rounded-3xl border p-4 sm:p-6 shadow-sm"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-card)",
        }}
      >
        <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-[340px] mx-auto">
          {TILE_COLORS.map((color, idx) => {
            const isLit = activeTile === idx;
            return (
              <button
                key={idx}
                onPointerDown={() => handleTileTap(idx)}
                disabled={status !== "playing"}
                className="aspect-square rounded-2xl border-2 transition-all duration-150 cursor-pointer active:scale-95 disabled:cursor-default"
                style={{
                  background: isLit ? color : "var(--bg-card)",
                  borderColor: isLit ? color : "var(--border-card)",
                  boxShadow: isLit ? `0 0 24px ${color}80` : "none",
                  transform: isLit ? "scale(0.97)" : "scale(1)",
                }}
                aria-label={`Tile ${idx + 1}`}
              />
            );
          })}
        </div>

        {/* Start / Restart Action */}
        {(status === "idle" || status === "gameover") && (
          <div className="mt-6 flex justify-center">
            <button
              onClick={startGame}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
              style={{ background: "var(--accent-color)" }}
            >
              {status === "gameover" ? <RotateCcw size={16} /> : <Play size={16} />}
              {status === "gameover" ? "Play Again" : "Start Echo Grid"}
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-xs" style={{ color: "var(--text-muted)" }}>
        Each tile plays a pentatonic note. Repeat the growing melody!
      </p>
      <HowToPlayModal
        open={showHelp}
        onClose={() => setShowHelp(false)}
        title="Echo Grid"
        type="echo-grid"
        steps={[
          "Tap Start Echo Grid and watch the 3×3 tiles light up in sequence.",
          "Each tile plays a pentatonic note—use both sight and sound to remember the order.",
          "Repeat the exact sequence. Each round adds one new note to the melody!",
        ]}
      />
    </div>
  );
}
