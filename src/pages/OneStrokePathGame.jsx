import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RotateCcw,
  Undo2,
  CheckCircle2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  GitCommitHorizontal,
  HelpCircle,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import HowToPlayModal from "../components/HowToPlayModal";

// Each level is an undirected graph guaranteed to have an Eulerian trail (0 or 2 odd-degree vertices).
// Coordinates are in a 0..300 x 0..300 SVG viewBox.
const LEVELS = [
  {
    name: "Diamond",
    difficulty: "Easy",
    nodes: [
      { id: 0, x: 150, y: 40 },
      { id: 1, x: 255, y: 150 },
      { id: 2, x: 150, y: 260 },
      { id: 3, x: 45, y: 150 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 2],
    ],
  },
  {
    name: "House",
    difficulty: "Easy",
    nodes: [
      { id: 0, x: 150, y: 35 },
      { id: 1, x: 245, y: 115 },
      { id: 2, x: 55, y: 115 },
      { id: 3, x: 245, y: 250 },
      { id: 4, x: 55, y: 250 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
      [1, 4],
      [2, 3],
    ],
  },
  {
    name: "Bowtie",
    difficulty: "Easy",
    nodes: [
      { id: 0, x: 55, y: 65 },
      { id: 1, x: 55, y: 235 },
      { id: 2, x: 150, y: 150 },
      { id: 3, x: 245, y: 65 },
      { id: 4, x: 245, y: 235 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 3],
      [2, 4],
      [3, 4],
    ],
  },
  {
    name: "Envelope",
    difficulty: "Medium",
    nodes: [
      { id: 0, x: 50, y: 80 },
      { id: 1, x: 250, y: 80 },
      { id: 2, x: 250, y: 230 },
      { id: 3, x: 50, y: 230 },
      { id: 4, x: 150, y: 155 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
    ],
  },
  {
    name: "Prism",
    difficulty: "Medium",
    nodes: [
      { id: 0, x: 150, y: 35 },
      { id: 1, x: 255, y: 110 },
      { id: 2, x: 215, y: 245 },
      { id: 3, x: 85, y: 245 },
      { id: 4, x: 45, y: 110 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [0, 2],
      [0, 3],
      [1, 4],
    ],
  },
  {
    name: "Hexa-Web",
    difficulty: "Hard",
    nodes: [
      { id: 0, x: 150, y: 35 },
      { id: 1, x: 250, y: 92 },
      { id: 2, x: 250, y: 208 },
      { id: 3, x: 150, y: 265 },
      { id: 4, x: 50, y: 208 },
      { id: 5, x: 50, y: 92 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [0, 2],
      [2, 4],
      [4, 0],
    ],
  },
  {
    name: "Starburst",
    difficulty: "Hard",
    nodes: [
      { id: 0, x: 150, y: 35 },
      { id: 1, x: 255, y: 115 },
      { id: 2, x: 215, y: 250 },
      { id: 3, x: 85, y: 250 },
      { id: 4, x: 45, y: 115 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [0, 2],
      [2, 4],
      [4, 1],
      [1, 3],
      [3, 0],
    ],
  },
];

function edgeKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export default function OneStrokePathGame() {
  const navigate = useNavigate();
  const { playChime } = useSettings();
  const svgRef = useRef(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const [path, setPath] = useState([]); // array of node IDs visited in order
  const [isDragging, setIsDragging] = useState(false);
  const [pointerPos, setPointerPos] = useState(null);
  const [solvedLevels, setSolvedLevels] = useState(() => {
    try {
      const raw = localStorage.getItem("onedesk_funzone_onestroke_solved");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const level = LEVELS[levelIdx];

  // Build set of traversed edge keys from `path`
  const usedEdges = new Set();
  for (let i = 0; i < path.length - 1; i++) {
    usedEdges.add(edgeKey(path[i], path[i + 1]));
  }

  const isSolved = usedEdges.size === level.edges.length;

  const markSolved = useCallback((idx) => {
    setSolvedLevels((prev) => {
      if (prev.includes(idx)) return prev;
      const next = [...prev, idx];
      try {
        localStorage.setItem("onedesk_funzone_onestroke_solved", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const hasEdge = useCallback(
    (a, b) => {
      const k = edgeKey(a, b);
      return level.edges.some(([u, v]) => edgeKey(u, v) === k);
    },
    [level]
  );

  const tryStepToNode = useCallback(
    (nodeId) => {
      if (isSolved) return;

      if (path.length === 0) {
        if (playChime) playChime("pop");
        setPath([nodeId]);
        return;
      }

      const current = path[path.length - 1];
      if (current === nodeId) return;
      if (!hasEdge(current, nodeId)) return;

      const k = edgeKey(current, nodeId);
      for (let i = 0; i < path.length - 1; i++) {
        if (edgeKey(path[i], path[i + 1]) === k) {
          return; // already traversed
        }
      }

      if (playChime) playChime("pop");
      const next = [...path, nodeId];
      setPath(next);
      if (next.length - 1 === level.edges.length) {
        markSolved(levelIdx);
      }
    },
    [hasEdge, isSolved, level.edges.length, levelIdx, markSolved, path, playChime]
  );

  const getSvgCoords = (e) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 300;
    const y = ((e.clientY - rect.top) / rect.height) * 300;
    return { x, y };
  };

  const findNearestNode = (coords, maxDist = 26) => {
    if (!coords) return null;
    let best = null;
    let bestD = maxDist;
    for (const n of level.nodes) {
      const d = Math.hypot(n.x - coords.x, n.y - coords.y);
      if (d <= bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  };

  const handlePointerDown = (e) => {
    if (isSolved) return;
    const coords = getSvgCoords(e);
    const node = findNearestNode(coords, 30);
    if (node) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setIsDragging(true);
      setPointerPos(coords);
      tryStepToNode(node.id);
    }
  };

  const handlePointerMove = (e) => {
    if (!isDragging || isSolved) return;
    const coords = getSvgCoords(e);
    setPointerPos(coords);
    const node = findNearestNode(coords, 24);
    if (node) {
      tryStepToNode(node.id);
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    setPointerPos(null);
  };

  const resetLevel = () => {
    setPath([]);
    setIsDragging(false);
    setPointerPos(null);
  };

  const undoStep = () => {
    if (path.length === 0) return;
    setPath((prev) => prev.slice(0, -1));
  };

  const switchLevel = (nextIdx) => {
    setLevelIdx(nextIdx);
    setPath([]);
    setIsDragging(false);
    setPointerPos(null);
  };

  const lastNode = path.length > 0 ? level.nodes[path[path.length - 1]] : null;

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in select-none">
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
          <GitCommitHorizontal size={18} style={{ color: "var(--accent-color)" }} />
          <h1
            className="text-lg sm:text-xl font-extrabold font-display tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            One-Stroke Path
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
          <div
            className="px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-secondary)",
            }}
          >
            {solvedLevels.length}/{LEVELS.length} Solved
          </div>
        </div>
      </div>

      {/* Level Selector */}
      <div
        className="flex items-center justify-between gap-2 p-3 rounded-2xl border"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-card)",
        }}
      >
        <button
          onClick={() => switchLevel((levelIdx - 1 + LEVELS.length) % LEVELS.length)}
          className="p-2 rounded-xl border transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border-card)",
            color: "var(--text-primary)",
          }}
          aria-label="Previous level"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <span
              className="text-sm sm:text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Level {levelIdx + 1}: {level.name}
            </span>
            {solvedLevels.includes(levelIdx) && (
              <CheckCircle2 size={16} className="text-emerald-400" />
            )}
          </div>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {level.difficulty} • {usedEdges.size}/{level.edges.length} lines traced
          </p>
        </div>

        <button
          onClick={() => switchLevel((levelIdx + 1) % LEVELS.length)}
          className="p-2 rounded-xl border transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border-card)",
            color: "var(--text-primary)",
          }}
          aria-label="Next level"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Game Board */}
      <div
        className="relative rounded-3xl border p-4 sm:p-6 flex flex-col items-center justify-center shadow-sm"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-card)",
        }}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 300 300"
          className="w-full max-w-[340px] aspect-square touch-none cursor-crosshair"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Untraversed Edges */}
          {level.edges.map(([u, v]) => {
            const a = level.nodes[u];
            const b = level.nodes[v];
            const k = edgeKey(u, v);
            const traversed = usedEdges.has(k);
            return (
              <line
                key={k}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={traversed ? "var(--accent-color)" : "var(--border-card)"}
                strokeWidth={traversed ? 8 : 6}
                strokeLinecap="round"
                className="transition-all duration-150"
                style={{
                  opacity: traversed ? 1 : 0.65,
                }}
              />
            );
          })}

          {/* Active rubber-band line while dragging */}
          {isDragging && lastNode && pointerPos && !isSolved && (
            <line
              x1={lastNode.x}
              y1={lastNode.y}
              x2={pointerPos.x}
              y2={pointerPos.y}
              stroke="var(--accent-color)"
              strokeWidth={4}
              strokeDasharray="6 6"
              strokeLinecap="round"
              opacity={0.7}
            />
          )}

          {/* Nodes */}
          {level.nodes.map((node) => {
            const isCurrent = lastNode?.id === node.id;
            const isVisited = path.includes(node.id);
            return (
              <g key={node.id}>
                {isCurrent && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={18}
                    fill="var(--accent-color)"
                    opacity={0.22}
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isCurrent ? 12 : 10}
                  fill={
                    isCurrent || isVisited
                      ? "var(--accent-color)"
                      : "var(--bg-card)"
                  }
                  stroke={
                    isCurrent || isVisited
                      ? "var(--accent-color)"
                      : "var(--text-muted)"
                  }
                  strokeWidth={3}
                  className="transition-all duration-150"
                />
              </g>
            );
          })}
        </svg>

        {/* Solved Banner */}
        {isSolved && (
          <div className="mt-3 flex flex-col items-center gap-2 text-center animate-fade-in">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400">
              <Sparkles size={14} />
              Path Complete!
            </div>
            {levelIdx < LEVELS.length - 1 && (
              <button
                onClick={() => switchLevel(levelIdx + 1)}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
                style={{ background: "var(--accent-color)" }}
              >
                Next Level →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Controls & Tip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Drag or tap connected dots to trace every line once without lifting.
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={undoStep}
            disabled={path.length === 0 || isSolved}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-opacity disabled:opacity-40 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-primary)",
            }}
          >
            <Undo2 size={14} />
            Undo
          </button>
          <button
            onClick={resetLevel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-card)",
              color: "var(--text-primary)",
            }}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>
      <HowToPlayModal
        open={showHelp}
        onClose={() => setShowHelp(false)}
        title="One-Stroke Path"
        type="one-stroke"
        steps={[
          "Start at any dot by pressing down or tapping it.",
          "Drag (or tap) connected dots to trace every line in one continuous path.",
          "You cannot retrace a line you already drew—use Undo or Reset if you get stuck!",
        ]}
      />
    </div>
  );
}
