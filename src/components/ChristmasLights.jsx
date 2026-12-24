/**
 * Draped string of twinkling Christmas fairy lights along the very top edge
 * of the viewport. Strictly pointer-events-none and uses opacity-only animation
 * with CSS containment so scrolling and interactions remain 60fps.
 */
const BULB_COLORS = [
  { color: '#ef4444', glow: 'rgba(239, 68, 68, 0.6)' },
  { color: '#facc15', glow: 'rgba(250, 204, 21, 0.6)' },
  { color: '#22c55e', glow: 'rgba(34, 197, 94, 0.6)' },
  { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.6)' },
  { color: '#fb923c', glow: 'rgba(251, 146, 60, 0.58)' },
];

const BULB_COUNT = 18;

export default function ChristmasLights({ dark = false }) {
  const wireColor = dark ? 'rgba(20, 60, 44, 0.92)' : 'rgba(22, 101, 52, 0.62)';
  const capColor = dark ? '#1f2937' : '#334155';

  const bulbs = Array.from({ length: BULB_COUNT }, (_, i) => {
    const t = i / (BULB_COUNT - 1);
    const arc = Math.abs(Math.sin(t * Math.PI * 4));
    const topPx = Math.round(3 + arc * 10);
    const palette = BULB_COLORS[i % BULB_COLORS.length];
    return {
      key: i,
      leftPct: (t * 96 + 2).toFixed(2),
      topPx,
      delay: ((i % 5) * 0.45).toFixed(2),
      duration: (2.1 + (i % 3) * 0.5).toFixed(2),
      color: palette.color,
      glow: palette.glow,
      mobileHidden: i % 2 === 1,
    };
  });

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 h-8 pointer-events-none z-[46] overflow-hidden select-none"
      style={{ contain: 'strict' }}
    >
      <svg
        viewBox="0 0 1000 32"
        preserveAspectRatio="none"
        className="absolute top-0 inset-x-0 w-full h-7"
      >
        <path
          d="M 0,4 Q 125,22 250,4 T 500,4 T 750,4 T 1000,4"
          fill="none"
          stroke={wireColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {bulbs.map((b) => (
        <span
          key={b.key}
          className={`xmas-bulb ${b.mobileHidden ? 'hidden sm:flex' : 'flex'} flex-col items-center absolute -translate-x-1/2`}
          style={{
            left: `${b.leftPct}%`,
            top: `${b.topPx}px`,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.duration}s`,
          }}
        >
          <span
            className="w-[5px] h-[4px] rounded-t-[2px]"
            style={{ background: capColor }}
          />
          <span
            className="w-[7px] h-[10px] rounded-[50%_50%_55%_55%] -mt-[1px]"
            style={{
              background: b.color,
              boxShadow: dark ? `0 0 8px 1px ${b.glow}` : `0 0 4px ${b.glow}`,
            }}
          />
        </span>
      ))}
    </div>
  );
}
