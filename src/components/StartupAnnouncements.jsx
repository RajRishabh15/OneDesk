import { useState, useEffect, useRef, useCallback } from 'react';
import { Palette, Gamepad2, ArrowLeftRight, X, ArrowRight } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';

/**
 * Startup announcement items pushed once per session on app start:
 * 1. New themes announced — check them out
 * 2. New fun games launched in Fun Zone
 * 3. Swipe thru the tabs
 */
const STARTUP_NOTIFICATIONS = [
  {
    id: 'themes-v412',
    sessionKey: 'onedesk_startup_notif_themes_v412',
    delayMs: 850,
    durationMs: 9000,
    icon: Palette,
    badge: 'New',
    title: 'New Themes Announced',
    mobileTitle: 'New Themes Announced',
    mobilePreInfo: 'Sky Mint, Peach & dark modes',
    body: 'Check out fresh bright & dark palettes like Sky Mint, Peach Bloom & Cotton Candy.',
    ctaLabel: 'Check Them Out',
    mobileCtaLabel: 'View',
    targetRoute: '/appearance',
    suppressOnPrefix: '/appearance',
    mobileOnly: false,
    ariaLabel: 'New themes announced — check them out',
  },
  {
    id: 'funzone-v412',
    sessionKey: 'onedesk_startup_notif_games_v412',
    delayMs: 1300,
    durationMs: 9500,
    icon: Gamepad2,
    badge: 'Arcade',
    title: 'New Fun Games Launched',
    mobileTitle: 'New Fun Zone Games',
    mobilePreInfo: 'Play One-Stroke & Echo Grid',
    body: 'One-Stroke Path & Echo Grid launched alongside Zen Bubble Pop—beat your record!',
    ctaLabel: 'Play Games',
    mobileCtaLabel: 'Play',
    targetRoute: '/fun-zone',
    suppressOnPrefix: '/fun-zone',
    mobileOnly: false,
    ariaLabel: 'New fun games launched in Fun Zone',
  },
  {
    id: 'swipe-tabs-v412',
    sessionKey: 'onedesk_startup_notif_swipe_v412',
    delayMs: 1750,
    durationMs: 10000,
    icon: ArrowLeftRight,
    badge: 'Phone',
    title: 'Swipe Thru the Tabs',
    mobileTitle: 'Swipe Thru Tabs',
    mobilePreInfo: 'Swipe pages or bar to switch',
    body: 'Swipe left or right across pages—or glide your finger on the bottom dock to switch tabs.',
    ctaLabel: 'Try It',
    mobileCtaLabel: 'Try',
    targetRoute: null, // Dynamic next-tab switch
    suppressOnPrefix: null,
    mobileOnly: true,
    ariaLabel: 'Swipe thru the tabs tip',
  },
];

function SwipeableToast({ item, isPhone, onAction, onDone }) {
  const { playChime } = useSettings();
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [swipeDir, setSwipeDir] = useState(0); // -1 left, 0 fade/down, 1 right
  const [isInteracting, setIsInteracting] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  const cardRef = useRef(null);
  const timerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const suppressClickUntilRef = useRef(0);
  const gestureRef = useRef({
    down: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    dx: 0,
    startTime: 0,
  });

  const isSuppressed =
    (item.mobileOnly && !isPhone) ||
    Boolean(item.suppressOnPrefix && pathname.startsWith(item.suppressOnPrefix));

  const dismiss = useCallback(
    (dir = 0) => {
      if (closing) return;
      clearTimeout(timerRef.current);
      setClosing(true);
      setSwipeDir(dir);
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        setVisible(false);
        if (onDone) onDone(item.id);
      }, 280);
    },
    [closing, item.id, onDone]
  );

  // Staggered show once per session
  useEffect(() => {
    if (isSuppressed) return;
    try {
      if (sessionStorage.getItem(item.sessionKey)) return;
    } catch {
      // Ignore storage access restrictions
    }
    const t = setTimeout(() => {
      setVisible(true);
      try {
        sessionStorage.setItem(item.sessionKey, '1');
      } catch {
        // Ignore storage access restrictions
      }
    }, item.delayMs);
    return () => clearTimeout(t);
  }, [isSuppressed, item.delayMs, item.sessionKey]);

  // Trigger buttery CSS transform/opacity entrance on the next frame (avoids CSS keyframe overrides)
  useEffect(() => {
    if (!visible) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [visible]);

  // Auto-dismiss countdown (pauses smoothly while user drags or hovers)
  useEffect(() => {
    if (!visible || closing || isInteracting) return;
    timerRef.current = setTimeout(() => dismiss(0), item.durationMs);
    return () => clearTimeout(timerRef.current);
  }, [visible, closing, isInteracting, dismiss, item.durationMs]);

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      clearTimeout(hideTimerRef.current);
    };
  }, []);

  // Horizontal swipe-left / swipe-right pointer gesture
  useEffect(() => {
    if (!visible) return;
    const el = cardRef.current;
    if (!el) return;

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      gestureRef.current = {
        down: true,
        dragging: false,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dx: 0,
        startTime: performance.now(),
      };
    };

    const onPointerMove = (e) => {
      const g = gestureRef.current;
      if (!g.down || e.pointerId !== g.pointerId) return;

      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      g.dx = dx;

      if (!g.dragging) {
        if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
          g.down = false;
          return;
        }
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.1) return;
        g.dragging = true;
        setIsInteracting(true);
        try {
          el.setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore unsupported capture
        }
      }

      setDragOffsetX(dx);
    };

    const finishSwipe = (e) => {
      const g = gestureRef.current;
      if (!g.down || (e.pointerId !== undefined && e.pointerId !== g.pointerId)) return;

      const wasDragging = g.dragging;
      const dx = g.dx;
      const elapsed = Math.max(1, performance.now() - g.startTime);
      g.down = false;
      g.dragging = false;
      g.pointerId = null;

      if (!wasDragging) return;

      suppressClickUntilRef.current = performance.now() + 260;
      setIsInteracting(false);

      const velocity = Math.abs(dx) / elapsed;
      const shouldDismiss = Math.abs(dx) >= 68 || (Math.abs(dx) >= 28 && velocity >= 0.42);

      if (shouldDismiss) {
        const dir = dx >= 0 ? 1 : -1;
        setDragOffsetX(dir * 380);
        if (playChime) playChime('pop');
        dismiss(dir);
      } else {
        setDragOffsetX(0);
      }
    };

    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', finishSwipe);
    window.addEventListener('pointercancel', finishSwipe);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishSwipe);
      window.removeEventListener('pointercancel', finishSwipe);
    };
  }, [visible, dismiss, playChime]);

  if (!visible || isSuppressed) return null;

  const Icon = item.icon;
  const dragOpacity = !entered
    ? 0
    : isInteracting
    ? Math.max(0.22, 1 - Math.abs(dragOffsetX) / 180)
    : closing
    ? 0
    : 1;

  const transformValue = !entered
    ? isPhone
      ? 'translate3d(0, 14px, 0) scale(0.97)'
      : 'translate3d(24px, 0, 0) scale(0.97)'
    : closing
    ? swipeDir !== 0
      ? `translate3d(${swipeDir * 115}%, 0, 0) rotate(${swipeDir * 3}deg)`
      : 'translate3d(0, 10px, 0) scale(0.96)'
    : dragOffsetX !== 0
    ? `translate3d(${dragOffsetX.toFixed(1)}px, 0, 0) rotate(${(dragOffsetX * 0.014).toFixed(2)}deg)`
    : 'translate3d(0, 0, 0) scale(1)';

  return (
    <div
      className="grid w-full max-w-[390px] md:w-[320px] transition-all duration-300 ease-out"
      style={{
        gridTemplateRows: closing ? '0fr' : '1fr',
        gridTemplateColumns: 'minmax(0, 1fr)',
        opacity: closing ? 0 : 1,
        paddingBottom: closing ? 0 : isPhone ? 6 : 8,
      }}
    >
      <div className="min-h-0 min-w-0 w-full overflow-visible">
        <div
          ref={cardRef}
          role="alertdialog"
          aria-live="polite"
          aria-label={item.ariaLabel}
          data-no-page-swipe="true"
          onMouseEnter={() => setIsInteracting(true)}
          onMouseLeave={() => {
            if (!gestureRef.current.dragging) setIsInteracting(false);
          }}
          onClickCapture={(e) => {
            if (performance.now() < suppressClickUntilRef.current) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          className={`w-full pointer-events-auto relative rounded-2xl border overflow-hidden select-none box-border ${
            isPhone ? 'px-2.5 py-2' : 'p-3'
          }`}
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card)',
            boxShadow: '0 14px 36px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.08)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            touchAction: 'pan-y',
            opacity: dragOpacity,
            transform: transformValue,
            transition: isInteracting
              ? 'none'
              : 'opacity 280ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1.14, 0.36, 1)',
          }}
        >
          {isPhone ? (
            /* ── Phone Compact Responsive Pre-Info Notification ── */
            <div className="flex items-center gap-2 min-w-0 w-full">
              <div
                className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                style={{
                  background: 'var(--accent-gradient)',
                  color: 'var(--accent-on-primary, #ffffff)',
                }}
              >
                <Icon size={13} strokeWidth={2.2} />
              </div>

              <div className="flex-1 min-w-0">
                <p
                  className="text-[11.5px] font-bold leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.mobileTitle}
                </p>
                <p
                  className="text-[10px] leading-snug mt-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.mobilePreInfo}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    dismiss(0);
                    onAction(item);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] rounded-xl text-[10.5px] font-bold shrink-0 cursor-pointer active:scale-95 shadow-xs"
                  style={{
                    background: 'var(--accent-gradient)',
                    color: 'var(--accent-on-primary, #ffffff)',
                  }}
                >
                  <span>{item.mobileCtaLabel}</span>
                  <ArrowRight size={10} strokeWidth={2.4} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (playChime) playChime('pop');
                    dismiss(0);
                  }}
                  aria-label="Dismiss notification"
                  className="w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer active:scale-90"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    background: 'var(--bg-surface)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <X size={11} />
                </button>
              </div>
            </div>
          ) : (
            /* ── Desktop & Tablet Toast Card ── */
            <>
              <button
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  dismiss(0);
                }}
                aria-label="Dismiss notification"
                className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full border flex items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-90"
                style={{
                  borderColor: 'var(--border-subtle)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-muted)',
                }}
              >
                <X size={12} />
              </button>

              <div className="flex items-center gap-2.5 mb-1.5 pr-8">
                <div
                  className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                  style={{
                    background: 'var(--accent-gradient)',
                    color: 'var(--accent-on-primary, #ffffff)',
                  }}
                >
                  <Icon size={14} strokeWidth={2.2} />
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <p
                    className="text-xs font-bold leading-snug break-words"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.title}
                  </p>
                  <span
                    className="shrink-0 text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-lg border"
                    style={{
                      color: 'var(--accent-color)',
                      background: 'color-mix(in srgb, var(--accent-color) 14%, transparent)',
                      borderColor: 'color-mix(in srgb, var(--accent-color) 34%, transparent)',
                    }}
                  >
                    {item.badge}
                  </span>
                </div>
              </div>

              <p
                className="text-[11px] leading-relaxed mb-2.5"
                style={{ color: 'var(--text-muted)' }}
              >
                {item.body}
              </p>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    dismiss(0);
                    onAction(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[30px] rounded-xl text-[11px] font-bold cursor-pointer transition-all hover:brightness-110 active:scale-95 shadow-xs"
                  style={{
                    background: 'var(--accent-gradient)',
                    color: 'var(--accent-on-primary, #ffffff)',
                  }}
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight size={11} strokeWidth={2.4} />
                </button>
              </div>
            </>
          )}

          {/* Countdown Progress Bar */}
          <div
            className="absolute bottom-0 inset-x-0 h-[2px] overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full origin-left opacity-55"
              style={{
                background: 'var(--accent-gradient)',
                animation: `startup-bar ${item.durationMs}ms linear forwards`,
                animationPlayState: isInteracting ? 'paused' : 'running',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StartupAnnouncements() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { playChime } = useSettings();
  const navTimerRef = useRef(null);
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      clearTimeout(navTimerRef.current);
    };
  }, []);

  const handleAction = useCallback(
    (item) => {
      if (playChime) playChime('pop');
      clearTimeout(navTimerRef.current);
      navTimerRef.current = setTimeout(() => {
        if (item.targetRoute) {
          navigate(item.targetRoute);
        } else {
          // Swipe thru the tabs CTA -> cycle cleanly to another primary tab
          const nextRoute = pathname === '/tasks' ? '/calendar' : '/tasks';
          navigate(nextRoute);
        }
      }, 180);
    },
    [navigate, pathname, playChime]
  );

  return (
    <>
      <div
        data-no-page-swipe="true"
        className="startup-toast-stack fixed z-[45] pointer-events-none inset-x-3 flex flex-col items-center md:inset-x-auto md:right-5 md:items-end"
      >
        {STARTUP_NOTIFICATIONS.map((item) => (
          <SwipeableToast key={item.id} item={item} isPhone={isPhone} onAction={handleAction} />
        ))}
      </div>

      <style>{`
        .startup-toast-stack {
          bottom: max(84px, calc(74px + env(safe-area-inset-bottom, 0px)));
        }

        @media (min-width: 768px) {
          .startup-toast-stack {
            bottom: 88px;
          }
        }

        @media (min-width: 1280px) {
          .startup-toast-stack {
            bottom: 20px;
          }
        }

        @keyframes startup-bar {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      `}</style>
    </>
  );
}
