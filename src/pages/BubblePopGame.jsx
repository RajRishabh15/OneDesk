import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  RotateCcw,
  Trophy,
  Zap,
  Grid3X3,
  CircleDot,
  Volume2,
  VolumeX,
  Timer,
  Award,
  Trash2,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import SlidingIndicator from "../components/SlidingHighlight";

const COLS = 6;
const ROWS = 6;

const BUBBLE_PALETTE = [
  { id: "indigo",  bg: "linear-gradient(135deg, #818cf8, #4f46e5)", glow: "rgba(99,102,241,0.45)" },
  { id: "rose",    bg: "linear-gradient(135deg, #fb7185, #e11d48)", glow: "rgba(244,63,94,0.45)" },
  { id: "emerald", bg: "linear-gradient(135deg, #34d399, #059669)", glow: "rgba(16,185,129,0.45)" },
  { id: "amber",   bg: "linear-gradient(135deg, #fbbf24, #d97706)", glow: "rgba(245,158,11,0.45)" },
  { id: "cyan",    bg: "linear-gradient(135deg, #38bdf8, #0284c7)", glow: "rgba(56,189,248,0.45)" },
];

function createZenGrid() {
  return Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({
      id: `${r}-${c}`,
      popped: false,
      colorIdx: (r + c) % BUBBLE_PALETTE.length,
    }))
  );
}

function createMatchGrid() {
  return Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({
      id: `${Date.now()}-${r}-${c}-${Math.random().toString(36).slice(2, 6)}`,
      colorIdx: Math.floor(Math.random() * BUBBLE_PALETTE.length),
    }))
  );
}

function findConnectedGroup(grid, startR, startC) {
  const target = grid[startR]?.[startC];
  if (!target) return [];
  const colorIdx = target.colorIdx;
  const visited = new Set();
  const stack = [[startR, startC]];
  const group = [];

  while (stack.length > 0) {
    const [r, c] = stack.pop();
    const key = `${r},${c}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const cell = grid[r]?.[c];
    if (!cell || cell.colorIdx !== colorIdx) continue;
    group.push([r, c]);

    if (r > 0) stack.push([r - 1, c]);
    if (r < ROWS - 1) stack.push([r + 1, c]);
    if (c > 0) stack.push([r, c - 1]);
    if (c < COLS - 1) stack.push([r, c + 1]);
  }
  return group;
}

function applyGravity(grid) {
  const next = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  for (let c = 0; c < COLS; c++) {
    let writeRow = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][c] !== null) {
        next[writeRow][c] = grid[r][c];
        writeRow--;
      }
    }
  }
  const nonEmptyCols = [];
  for (let c = 0; c < COLS; c++) {
    if (next.some((row) => row[c] !== null)) nonEmptyCols.push(c);
  }
  const shifted = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  nonEmptyCols.forEach((srcCol, destCol) => {
    for (let r = 0; r < ROWS; r++) {
      shifted[r][destCol] = next[r][srcCol];
    }
  });
  return shifted;
}

function hasAnyMatchMove(grid) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = grid[r][c];
      if (!cell) continue;
      if (r + 1 < ROWS && grid[r + 1][c]?.colorIdx === cell.colorIdx) return true;
      if (c + 1 < COLS && grid[r][c + 1]?.colorIdx === cell.colorIdx) return true;
    }
  }
  return false;
}

export function formatStopwatch(ms) {
  if (!ms || ms < 0) return "00:00.00";
  const totalCentis = Math.floor(ms / 10);
  const centis = totalCentis % 100;
  const totalSecs = Math.floor(totalCentis / 100);
  const secs = totalSecs % 60;
  const mins = Math.floor(totalSecs / 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
}

export default function BubblePopGame() {
  const navigate = useNavigate();
  const { playChime } = useSettings();

  const [mode, setMode] = useState("zen"); // 'zen' | 'match'
  const [soundOn, setSoundOn] = useState(true);

  // Zen Bubble Pop state
  const [zenGrid, setZenGrid] = useState(createZenGrid);
  const [sheetsCleared, setSheetsCleared] = useState(0);

  // Grid Clear (Match) state
  const [matchGrid, setMatchGrid] = useState(createMatchGrid);
  const [score, setScore] = useState(0);
  const [lastCombo, setLastCombo] = useState(0);
  const [hoverGroup, setHoverGroup] = useState(new Set());

  // Stopwatch state
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [confirmResetStats, setConfirmResetStats] = useState(false);
  const modeSwitchRef = useRef(null);
  const startTimeRef = useRef(0);

  // Persisted records
  const [totalPopped, setTotalPopped] = useState(() => {
    try {
      return parseInt(localStorage.getItem("onedesk_funzone_popped") || "0", 10) || 0;
    } catch {
      return 0;
    }
  });
  const [bestScore, setBestScore] = useState(() => {
    try {
      return parseInt(localStorage.getItem("onedesk_funzone_best") || "0", 10) || 0;
    } catch {
      return 0;
    }
  });
  const [bestZenTimeMs, setBestZenTimeMs] = useState(() => {
    try {
      const v = parseInt(localStorage.getItem("onedesk_funzone_best_time") || "0", 10);
      return v > 0 ? v : null;
    } catch {
      return null;
    }
  });
  const [bestMatchTimeMs, setBestMatchTimeMs] = useState(() => {
    try {
      const v = parseInt(localStorage.getItem("onedesk_funzone_match_best_time") || "0", 10);
      return v > 0 ? v : null;
    } catch {
      return null;
    }
  });

  // Live stopwatch ticker
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setElapsedMs(performance.now() - startTimeRef.current);
    }, 30);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    try {
      if (totalPopped > 0) {
        localStorage.setItem("onedesk_funzone_popped", String(totalPopped));
      } else {
        localStorage.removeItem("onedesk_funzone_popped");
      }
    } catch {}
  }, [totalPopped]);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      try {
        localStorage.setItem("onedesk_funzone_best", String(score));
      } catch {}
    }
  }, [score, bestScore]);

  const triggerSound = useCallback(
    (type) => {
      if (soundOn && playChime) playChime(type);
    },
    [soundOn, playChime]
  );

  function startStopwatchIfNeeded() {
    if (!timerRunning && elapsedMs === 0) {
      startTimeRef.current = performance.now();
      setTimerRunning(true);
      setIsNewRecord(false);
    }
  }

  function stopAndRecordTime(activeMode) {
    const finalMs = timerRunning ? Math.max(10, Math.round(performance.now() - startTimeRef.current)) : elapsedMs;
    setTimerRunning(false);
    setElapsedMs(finalMs);

    if (activeMode === "zen") {
      if (bestZenTimeMs === null || finalMs < bestZenTimeMs) {
        setBestZenTimeMs(finalMs);
        setIsNewRecord(true);
        try {
          localStorage.setItem("onedesk_funzone_best_time", String(finalMs));
        } catch {}
      }
    } else {
      if (bestMatchTimeMs === null || finalMs < bestMatchTimeMs) {
        setBestMatchTimeMs(finalMs);
        setIsNewRecord(true);
        try {
          localStorage.setItem("onedesk_funzone_match_best_time", String(finalMs));
        } catch {}
      }
    }
  }

  function resetStopwatch() {
    setTimerRunning(false);
    setElapsedMs(0);
    setIsNewRecord(false);
  }

  useEffect(() => {
    if (!confirmResetStats) return;
    const t = setTimeout(() => setConfirmResetStats(false), 3000);
    return () => clearTimeout(t);
  }, [confirmResetStats]);

  function handleResetStats() {
    if (!confirmResetStats) {
      triggerSound("pop");
      setConfirmResetStats(true);
      return;
    }
    triggerSound("warning");
    setConfirmResetStats(false);
    setTotalPopped(0);
    setBestScore(0);
    setBestZenTimeMs(null);
    setBestMatchTimeMs(null);
    setSheetsCleared(0);
    setScore(0);
    setLastCombo(0);
    setZenGrid(createZenGrid());
    setMatchGrid(createMatchGrid());
    setHoverGroup(new Set());
    resetStopwatch();
    try {
      localStorage.removeItem("onedesk_funzone_popped");
      localStorage.removeItem("onedesk_funzone_best");
      localStorage.removeItem("onedesk_funzone_best_time");
      localStorage.removeItem("onedesk_funzone_match_best_time");
    } catch {}
  }

  const zenRemaining = useMemo(
    () => zenGrid.flat().filter((b) => !b.popped).length,
    [zenGrid]
  );

  function handleZenPop(r, c) {
    if (zenGrid[r][c].popped) return;
    startStopwatchIfNeeded();

    const next = zenGrid.map((row, ri) =>
      row.map((cell, ci) => (ri === r && ci === c ? { ...cell, popped: true } : cell))
    );
    setZenGrid(next);
    setTotalPopped((p) => p + 1);

    const left = next.flat().filter((b) => !b.popped).length;
    if (left === 0) {
      setSheetsCleared((s) => s + 1);
      stopAndRecordTime("zen");
      triggerSound("success");
    } else {
      triggerSound("pop");
    }
  }

  function resetZen() {
    triggerSound("pop");
    setZenGrid(createZenGrid());
    resetStopwatch();
  }

  const matchRemaining = useMemo(
    () => matchGrid.flat().filter((b) => b !== null).length,
    [matchGrid]
  );
  const matchGameOver = useMemo(
    () => matchRemaining > 0 && !hasAnyMatchMove(matchGrid),
    [matchGrid, matchRemaining]
  );
  const matchCleared = matchRemaining === 0;

  function handleMatchClick(r, c) {
    const group = findConnectedGroup(matchGrid, r, c);
    if (group.length < 2) {
      triggerSound("warning");
      return;
    }

    startStopwatchIfNeeded();

    const toClear = new Set(group.map(([gr, gc]) => `${gr},${gc}`));
    const clearedGrid = matchGrid.map((row, ri) =>
      row.map((cell, ci) => (toClear.has(`${ri},${ci}`) ? null : cell))
    );
    const settled = applyGravity(clearedGrid);
    const pts = group.length * group.length * 10;
    const allCleared = settled.flat().every((b) => b === null);

    setMatchGrid(settled);
    setHoverGroup(new Set());
    setLastCombo(group.length);
    setTotalPopped((p) => p + group.length);
    setScore((s) => s + pts + (allCleared ? 500 : 0));

    if (allCleared) {
      stopAndRecordTime("match");
      triggerSound("success");
    } else if (!hasAnyMatchMove(settled)) {
      setTimerRunning(false);
      triggerSound("warning");
    } else if (group.length >= 5) {
      triggerSound("success");
    } else {
      triggerSound("pop");
    }
  }

  function resetMatch() {
    triggerSound("pop");
    setMatchGrid(createMatchGrid());
    setScore(0);
    setLastCombo(0);
    setHoverGroup(new Set());
    resetStopwatch();
  }

  function handleModeSwitch(nextMode) {
    if (nextMode === mode) return;
    triggerSound("pop");
    setMode(nextMode);
    if (nextMode === "zen") {
      setZenGrid(createZenGrid());
    } else {
      setMatchGrid(createMatchGrid());
      setScore(0);
      setLastCombo(0);
      setHoverGroup(new Set());
    }
    resetStopwatch();
  }

  const activeBestTime = mode === "zen" ? bestZenTimeMs : bestMatchTimeMs;

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5 animate-fade-in select-none">
      {/* ── Top Back + Controls Row ─────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              triggerSound("pop");
              navigate("/fun-zone");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl border text-xs font-semibold transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
            style={{
              background: "var(--bg-card-solid)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-muted)",
            }}
          >
            <ArrowLeft size={14} />
            <span>Fun Zone</span>
          </button>

          <div className="min-w-0">
            <h1
              className="text-lg sm:text-xl font-extrabold font-display tracking-tight leading-tight break-words"
              style={{ color: "var(--text-primary)" }}
            >
              {mode === "zen" ? "Zen Bubble Pop" : "Grid Clear"}
            </h1>
          </div>
        </div>

        {/* Mode Switcher + Sound */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto w-full sm:w-auto">
          <div
            ref={modeSwitchRef}
            className="relative inline-flex rounded-2xl p-1 border max-w-full"
            style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <SlidingIndicator
              containerRef={modeSwitchRef}
              activeKey={mode}
              className="rounded-xl"
              style={{
                background: "var(--accent-gradient)",
                boxShadow: "0 2px 10px var(--accent-glow)",
              }}
            />
            <button
              type="button"
              data-slide-key="zen"
              onClick={() => handleModeSwitch("zen")}
              className="relative z-10 flex items-center gap-1.5 px-2.5 xs:px-3 py-1.5 min-h-[32px] rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer whitespace-nowrap"
              style={{
                color: mode === "zen" ? "var(--accent-on-primary, #ffffff)" : "var(--text-muted)",
              }}
            >
              <CircleDot size={13} />
              Zen Pop
            </button>
            <button
              type="button"
              data-slide-key="match"
              onClick={() => handleModeSwitch("match")}
              className="relative z-10 flex items-center gap-1.5 px-2.5 xs:px-3 py-1.5 min-h-[32px] rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer whitespace-nowrap"
              style={{
                color: mode === "match" ? "var(--accent-on-primary, #ffffff)" : "var(--text-muted)",
              }}
            >
              <Grid3X3 size={13} />
              Grid Clear
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetStats}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
              confirmResetStats ? "text-rose-700 dark:text-rose-400" : ""
            }`}
            style={
              confirmResetStats
                ? {
                    background: "rgba(244,63,94,0.16)",
                    borderColor: "rgba(244,63,94,0.45)",
                  }
                : {
                    background: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-muted)",
                  }
            }
            title="Reset all saved game stats and best time records"
          >
            <Trash2 size={13} />
            <span>{confirmResetStats ? "Confirm?" : "Reset Stats"}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className="h-9 w-9 rounded-xl border flex items-center justify-center transition-all active:scale-95 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: soundOn ? "var(--accent-color)" : "var(--text-muted)",
            }}
            title={soundOn ? "Mute pop chimes" : "Enable pop chimes"}
            aria-label="Toggle sound"
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </div>

      {/* ── Stopwatch + Record Stats Bar ────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Live Stopwatch */}
        <div
          className="rounded-2xl border p-3 flex items-center gap-2.5"
          style={{
            background: "var(--bg-card)",
            borderColor: timerRunning ? "var(--accent-color)" : "var(--border-card)",
          }}
        >
          <Timer
            size={16}
            className={`shrink-0 ${timerRunning ? "animate-pulse" : ""}`}
            style={{ color: "var(--accent-color)" }}
          />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
              Stopwatch
            </p>
            <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
              {formatStopwatch(elapsedMs)}
            </p>
          </div>
        </div>

        {/* Best Time Record */}
        <div
          className="rounded-2xl border p-3 flex items-center gap-2.5"
          style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
        >
          <Award size={16} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
              Best Time
            </p>
            <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
              {activeBestTime ? formatStopwatch(activeBestTime) : "--:--.--"}
            </p>
          </div>
        </div>

        {/* Total Popped */}
        <div
          className="rounded-2xl border p-3 flex items-center gap-2.5"
          style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
        >
          <Sparkles size={16} className="shrink-0" style={{ color: "var(--accent-color)" }} />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
              Total Popped
            </p>
            <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
              {totalPopped}
            </p>
          </div>
        </div>

        {/* Remaining / Best Score */}
        <div
          className="rounded-2xl border p-3 flex items-center gap-2.5"
          style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
        >
          {mode === "zen" ? (
            <Zap size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Trophy size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
          )}
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
              {mode === "zen" ? `Left (${sheetsCleared} done)` : `Score (${bestScore} best)`}
            </p>
            <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
              {mode === "zen" ? `${zenRemaining}/${ROWS * COLS}` : score}
            </p>
          </div>
        </div>
      </div>

      {/* ── Game Board Card ─────────────────────────────────── */}
      <div
        className="rounded-3xl border p-3.5 sm:p-6 backdrop-blur-2xl"
        style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
      >
        {/* Board Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium min-w-0" style={{ color: "var(--text-muted)" }}>
            {mode === "zen" ? (
              zenRemaining === 0 ? (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Cleared in {formatStopwatch(elapsedMs)}!
                </span>
              ) : (
                "Pop your first bubble to start the stopwatch."
              )
            ) : matchCleared ? (
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                Board cleared in {formatStopwatch(elapsedMs)}! +500 bonus!
              </span>
            ) : matchGameOver ? (
              <span className="font-bold text-amber-600 dark:text-amber-400">No more matching pairs! Try a fresh board.</span>
            ) : lastCombo >= 3 ? (
              <span className="font-bold" style={{ color: "var(--accent-color)" }}>
                Nice! {lastCombo}-bubble combo (+{lastCombo * lastCombo * 10} pts)
              </span>
            ) : (
              "Tap 2+ connected matching bubbles to clear."
            )}

            {isNewRecord && (
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 shrink-0">
                New Time Record!
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={mode === "zen" ? resetZen : resetMatch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl border text-xs font-semibold transition-all active:scale-95 cursor-pointer hover:brightness-110 shrink-0"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <RotateCcw size={12} />
            <span>{mode === "zen" ? "Fresh Sheet" : "New Board"}</span>
          </button>
        </div>

        {/* 6x6 Bubble Grid */}
        <div
          className="grid grid-cols-6 gap-1.5 xs:gap-2 sm:gap-3 w-full max-w-[380px] mx-auto p-2.5 xs:p-3 sm:p-4 rounded-2xl border"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
          onMouseLeave={() => setHoverGroup(new Set())}
          onTouchEnd={() => setHoverGroup(new Set())}
        >
          {mode === "zen"
            ? zenGrid.map((row, r) =>
                row.map((cell, c) => {
                  const palette = BUBBLE_PALETTE[cell.colorIdx];
                  return (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => handleZenPop(r, c)}
                      aria-label={cell.popped ? "Popped bubble" : "Pop bubble"}
                      className={[
                        "aspect-square w-full rounded-full transition-all duration-200 flex items-center justify-center relative cursor-pointer",
                        cell.popped
                          ? "scale-75 opacity-35 cursor-default"
                          : "hover:scale-105 active:scale-75 shadow-md",
                      ].join(" ")}
                      style={
                        cell.popped
                          ? {
                              background: "var(--bg-card-solid)",
                              border: "2px dashed var(--border-subtle)",
                              boxShadow: "inset 0 2px 6px rgba(0,0,0,0.35)",
                            }
                          : {
                              background: palette.bg,
                              boxShadow: `0 6px 14px ${palette.glow}, inset 0 2px 4px rgba(255,255,255,0.45)`,
                            }
                      }
                    >
                      {!cell.popped && (
                        <span className="w-1/3 h-1/3 rounded-full bg-white/40 absolute top-1.5 left-1.5 pointer-events-none" />
                      )}
                    </button>
                  );
                })
              )
            : matchGrid.map((row, r) =>
                row.map((cell, c) => {
                  if (!cell) {
                    return (
                      <div
                        key={`empty-${r}-${c}`}
                        className="aspect-square w-full rounded-full opacity-15"
                        style={{ background: "var(--bg-card-solid)" }}
                      />
                    );
                  }
                  const palette = BUBBLE_PALETTE[cell.colorIdx];
                  const isHighlighted = hoverGroup.has(`${r},${c}`);
                  return (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => handleMatchClick(r, c)}
                      onMouseEnter={() => {
                        const grp = findConnectedGroup(matchGrid, r, c);
                        if (grp.length >= 2) {
                          setHoverGroup(new Set(grp.map(([gr, gc]) => `${gr},${gc}`)));
                        } else {
                          setHoverGroup(new Set());
                        }
                      }}
                      aria-label="Match bubble"
                      className={[
                        "aspect-square w-full rounded-full transition-all duration-150 flex items-center justify-center relative cursor-pointer active:scale-75",
                        isHighlighted ? "scale-110 ring-2 ring-white/80 z-10" : "hover:scale-105",
                      ].join(" ")}
                      style={{
                        background: palette.bg,
                        boxShadow: isHighlighted
                          ? `0 0 18px ${palette.glow}, inset 0 2px 5px rgba(255,255,255,0.55)`
                          : `0 5px 12px ${palette.glow}, inset 0 2px 4px rgba(255,255,255,0.4)`,
                      }}
                    >
                      <span className="w-1/3 h-1/3 rounded-full bg-white/40 absolute top-1.5 left-1.5 pointer-events-none" />
                    </button>
                  );
                })
              )}
        </div>
      </div>
    </div>
  );
}
