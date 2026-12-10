import { useState, useEffect, useRef, useCallback } from "react";
import { Gamepad2, X, ArrowRight } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";

const SESSION_KEY = "onedesk_funzone_announced";

export default function FunZoneAnnouncement() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { playChime } = useSettings();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const hideTimerRef = useRef(null);
  const navTimerRef = useRef(null);

  const isOnTargetRoute = pathname.startsWith("/fun-zone");

  const dismiss = useCallback(() => {
    setLeaving(true);
    clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setVisible(false), 300);
  }, []);

  // Show once per session
  useEffect(() => {
    if (isOnTargetRoute || sessionStorage.getItem(SESSION_KEY)) return;
    const t = setTimeout(() => {
      setVisible(true);
      sessionStorage.setItem(SESSION_KEY, "1");
    }, 1800);
    return () => clearTimeout(t);
  }, [isOnTargetRoute]);

  // Auto-dismiss after 8s
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => dismiss(), 8000);
    return () => clearTimeout(t);
  }, [visible, dismiss]);

  useEffect(() => {
    return () => {
      clearTimeout(hideTimerRef.current);
      clearTimeout(navTimerRef.current);
    };
  }, []);

  function goToBubblePop() {
    if (leaving) return;
    dismiss();
    if (playChime) playChime("pop");
    clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => navigate("/fun-zone/bubble-pop"), 200);
  }

  function goToFunZone() {
    if (leaving) return;
    dismiss();
    if (playChime) playChime("pop");
    clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => navigate("/fun-zone"), 200);
  }

  if (!visible || isOnTargetRoute) return null;

  return (
    <>
      <div
        role="alertdialog"
        aria-live="polite"
        aria-label="New game in Fun Zone"
        className="fz-toast pointer-events-auto"
        style={{
          background: "var(--bg-card-solid)",
          border: "1px solid var(--border-card)",
          borderRadius: "16px",
          boxShadow: "0 14px 36px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.08)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          transition: "opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1), transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)",
          opacity: leaving ? 0 : 1,
          transform: leaving ? "translateY(8px) scale(0.97)" : "translateY(0) scale(1)",
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            width: 30,
            height: 30,
            borderRadius: "50%",
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-surface)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            color: "var(--text-muted)",
          }}
        >
          <X size={12} />
        </button>

        {/* Header Row */}
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6, paddingRight: 34 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: "var(--accent-gradient)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
            }}
          >
            <Gamepad2 size={14} strokeWidth={2.2} style={{ color: "#fff" }} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <p style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
              Zen Bubble Pop
            </p>
            <span
              className="text-emerald-700 dark:text-emerald-400 shrink-0"
              style={{
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                padding: "1px 6px",
                borderRadius: 999,
                background: "rgba(16, 185, 129, 0.14)",
                border: "1px solid rgba(16, 185, 129, 0.35)",
              }}
            >
              New Game
            </span>
          </div>
        </div>

        {/* Concise Description */}
        <p style={{ fontSize: 11.5, lineHeight: 1.45, color: "var(--text-muted)", marginBottom: 10 }}>
          Pop tactile bubbles or match Grid Clear combos with live stopwatch records in Fun Zone.
        </p>

        {/* Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={goToBubblePop}
            className="fz-toast-btn-primary"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              minHeight: 32,
              fontSize: 11,
              fontWeight: 700,
              color: "var(--accent-on-primary, #ffffff)",
              background: "var(--accent-gradient)",
              border: "1px solid transparent",
              borderRadius: 999,
              padding: "5px 12px",
              cursor: "pointer",
              transition: "filter 0.15s, transform 0.15s",
            }}
          >
            <span>Play now</span>
            <ArrowRight size={10} strokeWidth={2.4} />
          </button>

          <button
            type="button"
            onClick={goToFunZone}
            className="fz-toast-btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              minHeight: 32,
              fontSize: 11,
              fontWeight: 600,
              color: "var(--text-muted)",
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 999,
              padding: "5px 10px",
              cursor: "pointer",
              transition: "background 0.15s, border-color 0.15s, transform 0.15s",
            }}
          >
            <span>Fun Zone</span>
          </button>
        </div>

        {/* Countdown Progress Bar */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 2.5,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              background: "var(--accent-gradient)",
              animation: "fz-bar 8s linear forwards",
              transformOrigin: "left",
              opacity: 0.5,
            }}
          />
        </div>
      </div>

      <style>{`
        /* Responsive card inside shared flex stack */
        .fz-toast {
          position: relative;
          width: min(310px, calc(100vw - 28px));
          padding: 12px 14px 13px;
          box-sizing: border-box;
          overflow: hidden;
          animation: fz-enter-right 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* Mobile + small tablet: full-width up to 360px centered */
        @media (max-width: 767px) {
          .fz-toast {
            width: 100%;
            max-width: 360px;
            animation: fz-enter-up 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
        }

        .fz-toast-btn-primary:hover {
          filter: brightness(1.1);
          transform: translateY(-0.5px);
        }
        .fz-toast-btn-primary:active {
          transform: scale(0.96);
        }

        .fz-toast-btn:hover {
          background: color-mix(in srgb, var(--accent-color) 12%, transparent) !important;
          border-color: var(--accent-color) !important;
          transform: translateY(-0.5px);
        }
        .fz-toast-btn:active {
          transform: scale(0.96);
        }

        @keyframes fz-enter-right {
          from { transform: translateX(24px); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
        @keyframes fz-enter-up {
          from { transform: translateY(16px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
        @keyframes fz-bar {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      `}</style>
    </>
  );
}
