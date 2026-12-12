import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, HelpCircle, Play } from "lucide-react";

function OneStrokeDemo() {
  // 4-step looping animation tracing a simple triangle + tail (not a game level)
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => (s + 1) % 5);
    }, 650);
    return () => clearInterval(id);
  }, []);

  const nodes = [
    { x: 40, y: 120 },  // 0: tail start
    { x: 90, y: 120 },  // 1: bottom-left of triangle
    { x: 145, y: 120 }, // 2: bottom-right of triangle
    { x: 117, y: 40 },  // 3: top of triangle
  ];
  // Path: 0 -> 1 -> 2 -> 3 -> 1
  const order = [0, 1, 2, 3, 1];
  const activeCount = step; // 0..4 edges lit

  const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 1],
  ];

  const currentNode = nodes[order[Math.min(step, order.length - 1)]];

  return (
    <div
      className="rounded-2xl border p-3 flex flex-col items-center justify-center relative overflow-hidden"
      style={{
        background: "var(--bg-card)",
        borderColor: "var(--border-card)",
      }}
    >
      <span
        className="absolute top-2 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
        style={{
          background: "var(--bg-surface)",
          color: "var(--text-muted)",
        }}
      >
        Live Demo
      </span>
      <svg viewBox="0 0 180 160" className="w-44 h-36">
        {edges.map(([u, v], idx) => {
          const lit = idx < activeCount;
          return (
            <line
              key={idx}
              x1={nodes[u].x}
              y1={nodes[u].y}
              x2={nodes[v].x}
              y2={nodes[v].y}
              stroke={lit ? "var(--accent-color)" : "var(--border-card)"}
              strokeWidth={lit ? 6 : 4}
              strokeLinecap="round"
              className="transition-all duration-300"
            />
          );
        })}
        {nodes.map((n, idx) => (
          <circle
            key={idx}
            cx={n.x}
            cy={n.y}
            r={7}
            fill="var(--bg-surface)"
            stroke="var(--accent-color)"
            strokeWidth={2.5}
          />
        ))}
        {/* Moving finger/cursor indicator */}
        <circle
          cx={currentNode.x}
          cy={currentNode.y}
          r={12}
          fill="var(--accent-color)"
          opacity={0.3}
          className="transition-all duration-300"
        />
        <circle
          cx={currentNode.x}
          cy={currentNode.y}
          r={5}
          fill="var(--accent-color)"
          className="transition-all duration-300"
        />
      </svg>
    </div>
  );
}

function EchoGridDemo() {
  // Looping demo: Watch (tiles 0, 4, 8 light up) -> Repeat (tiles 0, 4, 8 light up)
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => (t + 1) % 8);
    }, 550);
    return () => clearInterval(id);
  }, []);

  const sequence = [0, 4, 8];
  const isWatching = tick < 4;
  const litIdx =
    tick === 0 || tick === 4
      ? sequence[0]
      : tick === 1 || tick === 5
      ? sequence[1]
      : tick === 2 || tick === 6
      ? sequence[2]
      : -1;

  const colors = [
    "#f43f5e",
    "#fb923c",
    "#fbbf24",
    "#34d399",
    "#22d3ee",
    "#60a5fa",
    "#818cf8",
    "#c084fc",
    "#f472b6",
  ];

  return (
    <div
      className="rounded-2xl border p-3 flex flex-col items-center justify-center relative overflow-hidden"
      style={{
        background: "var(--bg-card)",
        borderColor: "var(--border-card)",
      }}
    >
      <span
        className="absolute top-2 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
        style={{
          background: isWatching ? "rgba(251, 191, 36, 0.15)" : "rgba(52, 211, 153, 0.15)",
          color: isWatching ? "#fbbf24" : "#34d399",
        }}
      >
        {isWatching ? "1. Watch" : "2. Repeat"}
      </span>
      <div className="grid grid-cols-3 gap-2 w-28 h-28 mt-4 mb-1">
        {colors.map((c, idx) => {
          const lit = litIdx === idx;
          return (
            <div
              key={idx}
              className="rounded-lg border transition-all duration-200"
              style={{
                background: lit ? c : "var(--bg-surface)",
                borderColor: lit ? c : "var(--border-card)",
                boxShadow: lit ? `0 0 12px ${c}80` : "none",
                transform: lit ? "scale(0.94)" : "scale(1)",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function ReactionSpeedDemo() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => (s + 1) % 4);
    }, 900);
    return () => clearInterval(id);
  }, []);

  const isGo = step >= 2;

  return (
    <div
      className="rounded-2xl border p-4 flex flex-col items-center justify-center gap-2 relative overflow-hidden"
      style={{
        background: isGo ? "rgba(16, 185, 129, 0.18)" : "rgba(244, 63, 94, 0.14)",
        borderColor: isGo ? "#34d399" : "rgba(244, 63, 94, 0.45)",
      }}
    >
      <span
        className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
        style={{
          background: isGo ? "#10b981" : "rgba(244, 63, 94, 0.25)",
          color: isGo ? "#ffffff" : "#fda4af",
        }}
      >
        {isGo ? (step === 3 ? "196 ms · Tap!" : "Green — Tap Now!") : "Red — Wait…"}
      </span>
      <p className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>
        {isGo ? "Clock your fastest millisecond score" : "Hold until the screen flashes green"}
      </p>
    </div>
  );
}

export default function HowToPlayModal({
  open,
  onClose,
  title,
  type,
  steps = [],
}) {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 overlay-backdrop animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--border-card)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle size={18} style={{ color: "var(--accent-color)" }} />
            <h2
              className="text-base sm:text-lg font-extrabold font-display"
              style={{ color: "var(--text-primary)" }}
            >
              How to Play: {title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              background: "var(--bg-card)",
              borderColor: "var(--border-card)",
              color: "var(--text-muted)",
            }}
            aria-label="Close tutorial"
          >
            <X size={16} />
          </button>
        </div>

        {/* Animated Mini-Video Tutorial */}
        {type === "one-stroke" && <OneStrokeDemo />}
        {type === "echo-grid" && <EchoGridDemo />}
        {type === "reaction-speed" && <ReactionSpeedDemo />}

        {/* Step-by-step rules */}
        <ol className="space-y-2 text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
          {steps.map((text, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span
                className="h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5 text-white"
                style={{ background: "var(--accent-color)" }}
              >
                {i + 1}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>

        <button
          onClick={onClose}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
          style={{ background: "var(--accent-color)" }}
        >
          <Play size={15} />
          Got It, Let&apos;s Play
        </button>
      </div>
    </div>,
    document.body
  );
}
