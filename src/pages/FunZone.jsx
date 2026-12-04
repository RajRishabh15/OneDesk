import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Gamepad2,
  Sparkles,
  RotateCcw,
  Trophy,
  Zap,
  Grid3X3,
  CircleDot,
  Volume2,
  VolumeX,
  Clock,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";

const COLS = 6;
const ROWS = 6;

const BUBBLE_PALETTE = [
  { id: "indigo", bg: "linear-gradient(135deg, #818cf8, #4f46e5)", glow: "rgba(99,102,241,0.45)", ring: "#818cf8" },
  { id: "rose",   bg: "linear-gradient(135deg, #fb7185, #e11d48)", glow: "rgba(244,63,94,0.45)",  ring: "#fb7185" },
  { id: "emerald",bg: "linear-gradient(135deg, #34d399, #059669)", glow: "rgba(16,185,129,0.45)", ring: "#34d399" },
  { id: "amber",  bg: "linear-gradient(135deg, #fbbf24, #d97706)", glow: "rgba(245,158,11,0.45)", ring: "#fbbf24" },
  { id: "cyan",   bg: "linear-gradient(135deg, #38bdf8, #0284c7)", glow: "rgba(56,189,248,0.45)", ring: "#38bdf8" },
];

const UPCOMING_GAMES = [
  { name: "2048", desc: "Number merge strategy", badge: "Next" },
  { name: "Neon Snake", desc: "Classic reflex arcade", badge: "Soon" },
  { name: "Typing Sprint", desc: "Quote speed challenge", badge: "Soon" },
  { name: "Reaction Test", desc: "Millisecond leaderboard", badge: "Soon" },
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
  // Collapse bubbles downward within each column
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
  // Shift non-empty columns left
  const nonEmptyCols = [];
  for (let c = 0; c < COLS; c++) {
    const hasBubble = next.some((row) => row[c] !== null);
    if (hasBubble) nonEmptyCols.push(c);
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

export default function FunZone() {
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

  // Persisted stats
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

  useEffect(() => {
    try {
      localStorage.setItem("onedesk_funzone_popped", String(totalPopped));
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

  // Zen mode helpers
  const zenRemaining = useMemo(
    () => zenGrid.flat().filter((b) => !b.popped).length,
    [zenGrid]
  );

  function handleZenPop(r, c) {
    if (zenGrid[r][c].popped) return;
    const next = zenGrid.map((row, ri) =>
      row.map((cell, ci) => (ri === r && ci === c ? { ...cell, popped: true } : cell))
    );
    setZenGrid(next);
    setTotalPopped((p) => p + 1);

    const left = next.flat().filter((b) => !b.popped).length;
    if (left === 0) {
      setSheetsCleared((s) => s + 1);
      triggerSound("success");
    } else {
      triggerSound("pop");
    }
  }

  function resetZen() {
    triggerSound("pop");
    setZenGrid(createZenGrid());
  }

  // Match Clear helpers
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

    if (allCleared || group.length >= 5) {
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
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in select-none">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-sm"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--accent-color)",
            }}
          >
            <Gamepad2 size={22} strokeWidth={2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1
                className="text-xl sm:text-2xl font-extrabold font-display tracking-tight"
                style={{ color: "var(--text-primary)" }}
              >
                Fun Zone
              </h1>
              <span
                className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                style={{
                  background: "color-mix(in srgb, var(--accent-color) 15%, transparent)",
                  borderColor: "color-mix(in srgb, var(--accent-color) 35%, transparent)",
                  color: "var(--accent-color)",
                }}
              >
                v4.12 Arcade
              </span>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
              Zen Bubble Pop &amp; Grid Clear — unwind between tasks.
            </p>
          </div>
        </div>

        {/* Mode Switcher + Sound */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div
            className="inline-flex rounded-2xl p-1 border"
            style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <button
              type="button"
              onClick={() => {
                triggerSound("pop");
                setMode("zen");
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
              style={
                mode === "zen"
                  ? { background: "var(--accent-gradient)", color: "#fff" }
                  : { color: "var(--text-muted)" }
              }
            >
              <CircleDot size={13} />
              Zen Pop
            </button>
            <button
              type="button"
              onClick={() => {
                triggerSound("pop");
                setMode("match");
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
              style={
                mode === "match"
                  ? { background: "var(--accent-gradient)", color: "#fff" }
                  : { color: "var(--text-muted)" }
              }
            >
              <Grid3X3 size={13} />
              Grid Clear
            </button>
          </div>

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

      {/* ── Stats Bar ───────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div
          className="rounded-2xl border p-3 sm:p-3.5 flex items-center gap-2.5"
          style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
        >
          <Sparkles size={16} className="shrink-0" style={{ color: "var(--accent-color)" }} />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
              Total Popped
            </p>
            <p className="text-base sm:text-lg font-extrabold font-mono" style={{ color: "var(--text-primary)" }}>
              {totalPopped}
            </p>
          </div>
        </div>

        <div
          className="rounded-2xl border p-3 sm:p-3.5 flex items-center gap-2.5"
          style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
        >
          <Zap size={16} className="shrink-0 text-amber-400" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
              {mode === "zen" ? "Sheets Cleared" : "Score"}
            </p>
            <p className="text-base sm:text-lg font-extrabold font-mono" style={{ color: "var(--text-primary)" }}>
              {mode === "zen" ? sheetsCleared : score}
            </p>
          </div>
        </div>

        <div
          className="rounded-2xl border p-3 sm:p-3.5 flex items-center gap-2.5"
          style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
        >
          <Trophy size={16} className="shrink-0 text-emerald-400" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
              {mode === "zen" ? "Remaining" : "Best Score"}
            </p>
            <p className="text-base sm:text-lg font-extrabold font-mono" style={{ color: "var(--text-primary)" }}>
              {mode === "zen" ? `${zenRemaining}/${ROWS * COLS}` : bestScore}
            </p>
          </div>
        </div>
      </div>

      {/* ── Game Board Card ─────────────────────────────────── */}
      <div
        className="rounded-3xl border p-4 sm:p-6 backdrop-blur-2xl"
        style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
      >
        {/* Board Toolbar */}
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            {mode === "zen" ? (
              zenRemaining === 0 ? (
                <span className="font-bold text-emerald-400">Sheet cleared! Unroll a fresh one.</span>
              ) : (
                "Tap any bubble to pop at your own pace."
              )
            ) : matchCleared ? (
              <span className="font-bold text-emerald-400">Board cleared! +500 bonus!</span>
            ) : matchGameOver ? (
              <span className="font-bold text-amber-400">No more matching pairs! Start a fresh board.</span>
            ) : lastCombo >= 3 ? (
              <span className="font-bold" style={{ color: "var(--accent-color)" }}>
                Nice! {lastCombo}-bubble combo (+{lastCombo * lastCombo * 10} pts)
              </span>
            ) : (
              "Tap 2+ connected matching bubbles to clear."
            )}
          </div>

          <button
            type="button"
            onClick={mode === "zen" ? resetZen : resetMatch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all active:scale-95 cursor-pointer hover:brightness-110 shrink-0"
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
          className="grid grid-cols-6 gap-2 sm:gap-3 max-w-[380px] mx-auto p-3 sm:p-4 rounded-2xl border"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
          onMouseLeave={() => setHoverGroup(new Set())}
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
                        <span
                          className="w-1/3 h-1/3 rounded-full bg-white/40 absolute top-1.5 left-1.5 pointer-events-none"
                        />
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

      {/* ── Upcoming Arcade Strip ───────────────────────────── */}
      <div
        className="rounded-2xl border p-4"
        style={{ background: "var(--bg-card)", borderColor: "var(--border-card)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Clock size={13} style={{ color: "var(--accent-color)" }} />
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Coming Next to Fun Zone
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {UPCOMING_GAMES.map((g) => (
            <div
              key={g.name}
              className="rounded-xl border p-2.5 flex flex-col justify-between gap-1"
              style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold truncate" style={{ color: "var(--text-primary)" }}>
                  {g.name}
                </span>
                <span
                  className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0"
                  style={{
                    background: "color-mix(in srgb, var(--accent-color) 14%, transparent)",
                    color: "var(--accent-color)",
                  }}
                >
                  {g.badge}
                </span>
              </div>
              <p className="text-[10px] truncate" style={{ color: "var(--text-muted)" }}>
                {g.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
