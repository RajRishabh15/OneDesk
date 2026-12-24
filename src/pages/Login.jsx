import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Palette,
  Sparkles,
  Check,
  ArrowRight,
  Info,
  X,
  GitBranch,
  Code2,
  Radio,
  Calendar,
  CheckCircle2,
  KeyRound,
  Send,
  Moon,
  Sun,
  Download,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, THEMES, isLightThemeMode, getDisplayThemes, toDarkModeVariant } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import GhostFibers from '../components/GhostFibers';
import OneDeskLogo from '../components/OneDeskLogo';
import OdeeBuddy from '../components/OdeeBuddy';
import SlidingIndicator from '../components/SlidingHighlight';
import {
  getInstallSnapshot,
  subscribeInstallState,
  triggerAppInstall,
} from '../utils/pwaInstall';

export const THEME_FIBER_COLORS = {
  dark: { glowLine: '#140E35', glowColor: '#3437A0' },
  light: { glowLine: '#c7d2fe', glowColor: '#818cf8' },
  'sky-mint': { glowLine: '#bae6fd', glowColor: '#38bdf8' },
  'sky-mint-dark': { glowLine: '#07253a', glowColor: '#0ea5e9' },
  'peach-bloom': { glowLine: '#fed7aa', glowColor: '#fb7185' },
  'peach-bloom-dark': { glowLine: '#381612', glowColor: '#f97316' },
  'cotton-candy': { glowLine: '#f5d0fe', glowColor: '#c084fc' },
  'cotton-candy-dark': { glowLine: '#2c1045', glowColor: '#c026d3' },
  'sunny-citrus': { glowLine: '#fef08a', glowColor: '#fbbf24' },
  'sunny-citrus-dark': { glowLine: '#362605', glowColor: '#eab308' },
  'matcha-frost': { glowLine: '#dcfce7', glowColor: '#34d399' },
  'matcha-frost-dark': { glowLine: '#063022', glowColor: '#10b981' },
  'pearl-rose': { glowLine: '#ffe4e6', glowColor: '#f472b6' },
  'pearl-rose-dark': { glowLine: '#3d0c28', glowColor: '#ec4899' },
  'aurora-ice': { glowLine: '#cffafe', glowColor: '#22d3ee' },
  'aurora-ice-dark': { glowLine: '#08243c', glowColor: '#06b6d4' },
  christmas: { glowLine: '#d1fae5', glowColor: '#ef4444' },
  'christmas-dark': { glowLine: '#0c2c22', glowColor: '#dc2626' },
  'notebook-light': { glowLine: '#fde68a', glowColor: '#d97706' },
  'notebook-dark': { glowLine: '#451a03', glowColor: '#f59e0b' },
};

export default function Login() {
  const { login, authError, clearAuthError, resetPassword } = useAuth();
  const { playChime } = useSettings();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);

  // Clear stale auth errors from other auth routes on mount
  useEffect(() => {
    clearAuthError?.();
  }, [clearAuthError]);

  // Forgot password modal states
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setIsLoading(true);
    const ok = await login(form);
    setIsLoading(false);
    if (ok) navigate('/');
  }

  function handleOpenForgotModal() {
    setResetEmail(form.email || '');
    setResetSuccess(false);
    setResetError('');
    setShowForgotModal(true);
    if (playChime) playChime('pop');
  }

  async function handleSendResetEmail(e) {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setIsResetLoading(true);
    setResetError('');
    const res = await resetPassword(resetEmail);
    setIsResetLoading(false);
    if (res.success) {
      setResetSuccess(true);
      if (playChime) playChime('chime');
    } else {
      setResetError(res.error || 'Failed to send reset email. Please try again.');
    }
  }

  return (
    <>
      <AuthShell activeTab="login">
        <form onSubmit={handleSubmit} className="space-y-2.5 sm:space-y-3">
          <Field
            label="Email Address"
            icon={Mail}
            type="email"
            placeholder="name@gmail.com"
            required
            autoComplete="email"
            value={form.email}
            onChange={(v) => setForm((f) => ({ ...f, email: v }))}
          />
          <Field
            label="Password"
            actionLabel="Forgot password?"
            onAction={handleOpenForgotModal}
            icon={Lock}
            type="password"
            placeholder="Enter your password"
            required
            autoComplete="current-password"
            value={form.password}
            onChange={(v) => setForm((f) => ({ ...f, password: v }))}
          />

          {authError && (
            <div
              className="p-2 sm:p-2.5 rounded-xl border text-xs font-medium animate-fade-in flex items-start gap-2 text-rose-700 dark:text-rose-400"
              style={{
                background: 'rgba(244,63,94,0.1)',
                borderColor: 'rgba(244,63,94,0.25)',
              }}
            >
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 min-h-[42px] text-sm font-bold transition-all shadow-md hover:brightness-110 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-1"
            style={{
              background: 'var(--accent-gradient)',
              color: 'var(--accent-on-primary, #ffffff)',
              boxShadow: '0 6px 20px var(--accent-glow)',
            }}
          >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span>{isLoading ? 'Signing in to OneDesk…' : 'Sign in to workspace'}</span>
            {!isLoading && <ArrowRight size={14} />}
          </button>
        </form>

        {/* Google Login Option (Coming Soon) */}
        <GoogleAuthButton mode="login" />
      </AuthShell>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <ForgotPasswordModal
          email={resetEmail}
          setEmail={setResetEmail}
          isLoading={isResetLoading}
          isSuccess={resetSuccess}
          error={resetError}
          onSubmit={handleSendResetEmail}
          onClose={() => {
            setShowForgotModal(false);
            if (playChime) playChime('pop');
          }}
        />
      )}
    </>
  );
}

export function AuthShell({ children, activeTab = 'login' }) {
  const { theme, setTheme, isDark, toggleDarkMode } = useTheme();
  const { settings, toggleSetting, playChime } = useSettings();
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);
  const isLight = isLightThemeMode(theme);
  const galleryThemes = getDisplayThemes(isDark);
  const [infoOpen, setInfoOpen] = useState(false);
  const [installState, setInstallState] = useState(() => getInstallSnapshot());
  const [installingApp, setInstallingApp] = useState(false);
  const infoContainerRef = useRef(null);
  const authTabsRef = useRef(null);

  useEffect(() => subscribeInstallState(setInstallState), []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') setInfoOpen(false);
    }
    if (infoOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [infoOpen]);

  function handleInfoToggle() {
    setInfoOpen((prev) => {
      const next = !prev;
      if (playChime) playChime('pop');
      return next;
    });
  }

  async function handleInstallFromAuth() {
    if (playChime) playChime('pop');
    setInfoOpen(false);
    setInstallingApp(true);
    try {
      const outcome = await triggerAppInstall();
      if (outcome === 'accepted') {
        if (playChime) playChime('success');
        setToast({
          id: Date.now(),
          type: 'app',
          text: 'OneDesk app installed! Launch it from your home screen.',
          enabled: true,
        });
      } else if (outcome === 'unavailable') {
        const isInsecureLan =
          typeof window !== 'undefined' &&
          window.location.protocol !== 'https:' &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1';
        setToast({
          id: Date.now(),
          type: 'app',
          text: isInsecureLan
            ? 'Open over HTTPS to install directly on Mobile Chrome.'
            : installState.isIos
            ? 'In Safari, tap Share → Add to Home Screen.'
            : 'In Chrome menu (⋮), tap Install app to add OneDesk.',
          enabled: false,
        });
      } else {
        return;
      }
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setToast(null), 3200);
    } finally {
      setInstallingApp(false);
    }
  }

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const themeColors = THEME_FIBER_COLORS[theme] || THEME_FIBER_COLORS.dark;

  function handleThemeChange(newThemeId, originEvent) {
    const selectedTheme = THEMES.find((t) => t.id === newThemeId);
    if (selectedTheme?.comingSoon) {
      if (playChime) playChime('warning');
      setToast({
        id: Date.now(),
        type: 'theme',
        text: `${selectedTheme.name} theme is coming soon!`,
        color: selectedTheme.color || '#f59e0b',
        isWhite: false,
      });
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => {
        setToast(null);
      }, 2200);
      return;
    }

    setTheme(newThemeId, originEvent);
    if (playChime) playChime('pop');

    // Pop up notification strictly on mobile devices (<640px)
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      const themeName = selectedTheme?.name || newThemeId;
      const isWhite = isLightThemeMode(newThemeId);
      const circleColor = newThemeId === 'notebook-light'
        ? '#f5f0e6'
        : newThemeId === 'light'
        ? '#ffffff'
        : (selectedTheme?.color || selectedTheme?.preview?.[2] || '#818cf8');

      setToast({
        id: Date.now(),
        type: 'theme',
        text: `${themeName} theme applied`,
        color: circleColor,
        isWhite,
      });

      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => {
        setToast(null);
      }, 2200);
    }
  }

  function handleToggleDarkMode(originEvent) {
    const nextId = toDarkModeVariant(theme, !isDark);
    const nextTheme = THEMES.find((t) => t.id === nextId);
    toggleDarkMode(originEvent);
    if (playChime) playChime('pop');

    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      const isWhite = isLightThemeMode(nextId);
      setToast({
        id: Date.now(),
        type: 'theme',
        text: `${nextTheme?.name || nextId} (${!isDark ? 'Dark' : 'Light'} mode)`,
        color: nextTheme?.color || nextTheme?.preview?.[2] || '#818cf8',
        isWhite,
      });
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => {
        setToast(null);
      }, 2200);
    }
  }

  function handleToggleFibers() {
    const isCurrentlyOn = settings?.ghostFibers !== false;
    const willBeEnabled = !isCurrentlyOn;
    if (toggleSetting) toggleSetting('ghostFibers');
    if (playChime) playChime('pop');

    // Pop up notification strictly on mobile devices (<640px)
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setToast({
        id: Date.now(),
        type: 'bg',
        text: `Background animation ${willBeEnabled ? 'enabled' : 'disabled'}`,
        enabled: willBeEnabled,
      });

      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => {
        setToast(null);
      }, 2200);
    }
  }

  return (
    <div
      className="relative flex min-h-[100dvh] flex-col items-center justify-center px-3 sm:px-6 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5rem+env(safe-area-inset-bottom))] sm:py-14 overflow-x-hidden transition-colors duration-500"
      style={{
        background: 'var(--bg-page)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Dynamic Background Fibers */}
      {settings?.ghostFibers !== false && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden fiber-canvas">
          <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <GhostFibers
              lineColor={themeColors.glowLine}
              glowColor={themeColors.glowColor}
              speed={0.2}
              scale={2}
              rotation={0}
              rotationSpeed={0.25}
              layers={4}
              waveAmplitude={0.015}
              waveFrequency={3}
              waveSpeed={0.15}
              layerSpeed={0.08}
              twist={0.1}
              twistFrequency={5}
              twistSpeed={1.2}
              lineFrequency={5}
              lineSpacing={2}
              lineSharpness={16}
              glowFalloff={10}
              glowIntensity={1.6}
              brightness={2}
              blueBoost={1.25}
              vignette={0.8}
              grain={0.05}
              dpr={1}
              lightMode={isLightThemeMode(theme)}
              fps={60}
              paused={false}
            />
          </div>
          <div className="absolute inset-0 page-blur-layer" />
        </div>
      )}

      {/* Dismissal backdrop to absorb outside clicks and prevent misclicks */}
      {infoOpen && (
        <div
          className="fixed inset-0 z-[1165] pointer-events-auto select-none"
          aria-hidden="true"
          style={{ WebkitTapHighlightColor: 'transparent' }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseUp={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setInfoOpen(false);
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setInfoOpen(false);
          }}
        />
      )}

      {/* Brand Pill & Circular App Info Button — Top Centralized on Mobile, Top-Left on Desktop */}
      <div className={`fixed top-[max(0.75rem,env(safe-area-inset-top))] sm:top-4 inset-x-0 sm:inset-x-auto sm:left-8 mx-auto sm:mx-0 w-fit max-w-[calc(100vw-24px)] ${infoOpen ? 'z-[1170]' : 'z-30'} pointer-events-auto flex items-center gap-2`}>
        <Link
          to="/landing"
          onClick={() => playChime && playChime('pop')}
          title="Back to Landing Page"
          className="group flex items-center gap-2 sm:gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-full border shadow-lg backdrop-blur-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card)',
            color: 'var(--text-primary)',
          }}
        >
          {/* OneDesk Bar Circle Badge */}
          <div
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center shrink-0 shadow-xs transition-all duration-200 group-hover:scale-110 group-hover:rotate-[-6deg] group-hover:border-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <OneDeskLogo size={16} className="shrink-0 sm:w-[18px] sm:h-[18px]" />
          </div>
          <span className="font-display font-bold text-xs sm:text-sm tracking-tight group-hover:text-[var(--accent-color)] transition-colors">
            OneDesk
          </span>
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border transition-colors"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-color)',
            }}
          >
            OS v4.12
          </span>
        </Link>

        {/* Separate Circular App Info Button */}
        <div className="relative" ref={infoContainerRef} data-odee-target="auth-app-info">
          <button
            type="button"
            onClick={handleInfoToggle}
            title="App Information & Version Details"
            aria-label="App info"
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border shadow-md backdrop-blur-xl transition-all duration-200 cursor-pointer active:scale-95 hover:scale-105"
            style={{
              background: infoOpen
                ? 'color-mix(in srgb, var(--accent-color) 16%, var(--bg-card-solid))'
                : 'var(--bg-card-solid)',
              borderColor: infoOpen ? 'var(--accent-color)' : 'var(--border-card)',
              color: infoOpen ? 'var(--accent-color)' : 'var(--text-muted)',
              boxShadow: infoOpen ? '0 0 10px color-mix(in srgb, var(--accent-color) 35%, transparent)' : 'none',
            }}
          >
            <Info size={15} strokeWidth={2.2} />
          </button>

          {/* Gliding App Info Box — Symmetrically Centered on Mobile, Highlighted Accent Styling */}
          {infoOpen && (
            <div
              className="fixed sm:absolute top-[calc(3.5rem+env(safe-area-inset-top))] sm:top-full sm:mt-2.5 inset-x-3.5 sm:inset-x-auto sm:left-0 max-w-[340px] sm:w-[320px] max-h-[calc(100dvh-84px)] overflow-y-auto mx-auto sm:mx-0 rounded-3xl border-[1.5px] p-4 sm:p-5 backdrop-blur-2xl shadow-2xl select-none z-[1170] info-box-glide"
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'color-mix(in srgb, var(--accent-color) 45%, var(--border-card))',
                boxShadow: isLight
                  ? '0 16px 45px rgba(0,0,0,0.14), 0 0 0 1px color-mix(in srgb, var(--accent-color) 15%, transparent)'
                  : '0 24px 60px rgba(0,0,0,0.7), 0 0 0 1px color-mix(in srgb, var(--accent-color) 20%, transparent)',
              }}
            >
              {/* Top Specular Accent Highlight Line */}
              <div
                className="absolute top-0 inset-x-4 h-[1.5px] pointer-events-none"
                style={{
                  background: 'linear-gradient(90deg, transparent, var(--accent-color), transparent)',
                }}
              />

              {/* Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 shadow-xs"
                    style={{
                      background: 'var(--accent-gradient)',
                      borderColor: 'color-mix(in srgb, var(--accent-color) 35%, transparent)',
                      color: 'var(--accent-on-primary, #ffffff)',
                    }}
                  >
                    <Info size={14} strokeWidth={2.4} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        App Info
                      </h3>
                      <span
                        className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-full tracking-wider"
                        style={{
                          background: 'color-mix(in srgb, var(--accent-color) 18%, transparent)',
                          color: 'var(--accent-color)',
                          border: '1px solid color-mix(in srgb, var(--accent-color) 30%, transparent)',
                        }}
                      >
                        v4.12
                      </span>
                    </div>
                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      OneDesk Workspace OS
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setInfoOpen(false);
                    if (playChime) playChime('pop');
                  }}
                  className="h-8 w-8 rounded-full flex items-center justify-center border transition-all active:scale-90 cursor-pointer shrink-0"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                  title="Close"
                  aria-label="Close"
                >
                  <X size={13} />
                </button>
              </div>

              {/* Details List */}
              <div className="space-y-2">
                {/* Website Version */}
                <div
                  className="flex items-center justify-between p-2 rounded-xl border text-xs"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <GitBranch size={13} style={{ color: 'var(--accent-color)' }} />
                    <span className="text-[11px] font-medium">Version</span>
                  </div>
                  <span
                    className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-full border"
                    style={{
                      background: 'color-mix(in srgb, var(--accent-color) 12%, var(--bg-surface))',
                      borderColor: 'color-mix(in srgb, var(--accent-color) 40%, transparent)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    v4.12
                  </span>
                </div>

                {/* Developer Name */}
                <div
                  className="flex items-center justify-between p-2 rounded-xl border text-xs"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <Code2 size={13} style={{ color: 'var(--accent-color)' }} />
                    <span className="text-[11px] font-medium">Developer</span>
                  </div>
                  <span className="text-[11px] font-bold" style={{ color: 'var(--text-primary)' }}>
                    Rishabh Raj
                  </span>
                </div>

                {/* Sync Status */}
                <div
                  className="flex items-center justify-between p-2 rounded-xl border text-xs"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <Radio size={13} className="text-emerald-600 dark:text-emerald-400" />
                    <span className="text-[11px] font-medium">Sync Status</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Operational
                    </span>
                  </div>
                </div>

                {/* Last Updated On */}
                <div
                  className="flex items-center justify-between p-2 rounded-xl border text-xs"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <Calendar size={13} style={{ color: 'var(--accent-color)' }} />
                    <span className="text-[11px] font-medium">Last Updated</span>
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    15 Dec 2026
                  </span>
                </div>
              </div>

              {/* Footer Status Line with Highlighted Build Pill */}
              <div
                className="mt-3 pt-2.5 border-t flex items-center justify-between text-[10px]"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <span
                  className="px-2 py-0.5 rounded-full font-mono font-bold text-[9.5px]"
                  style={{
                    background: 'color-mix(in srgb, var(--accent-color) 12%, transparent)',
                    color: 'var(--accent-color)',
                    border: '1px solid color-mix(in srgb, var(--accent-color) 30%, transparent)',
                  }}
                >
                  Build #OD-4.12-4
                </span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  All Systems Normal
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Direct Download / Install App Button (Beside Info Button on Login & Signup) */}
        {!installState.isInstalled && (
          <button
            type="button"
            disabled={installingApp}
            onClick={handleInstallFromAuth}
            title="Install OneDesk App"
            aria-label="Download OneDesk App"
            className="flex items-center justify-center gap-1.5 h-8 w-8 sm:w-auto sm:h-9 sm:px-3 rounded-full border shadow-md backdrop-blur-xl transition-all duration-200 cursor-pointer active:scale-95 hover:scale-105 disabled:opacity-60"
            style={{
              background: installState.canPrompt
                ? 'color-mix(in srgb, var(--accent-color) 14%, var(--bg-card-solid))'
                : 'var(--bg-card-solid)',
              borderColor: installState.canPrompt ? 'var(--accent-color)' : 'var(--border-card)',
              color: installState.canPrompt ? 'var(--accent-color)' : 'var(--text-primary)',
            }}
          >
            {installingApp ? (
              <Loader2 size={14} className="animate-spin shrink-0" />
            ) : (
              <Download size={14} strokeWidth={2.2} className="shrink-0" />
            )}
            <span className="hidden sm:inline text-[11px] font-bold whitespace-nowrap">
              Install App
            </span>
          </button>
        )}
      </div>


      {/* Floating Theme Customizer Pill — Bottom Centralized on Mobile, Top-Right on Desktop */}
      <div data-odee-target="auth-theme-pill" className="fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] sm:bottom-auto sm:top-4 inset-x-0 sm:inset-x-auto sm:right-8 mx-auto sm:mx-0 w-fit max-w-[calc(100vw-20px)] sm:max-w-none px-1 sm:px-0 z-30 pointer-events-auto">
        <div
          className="flex items-center gap-1.5 sm:gap-2 px-2 py-1 sm:px-3 sm:py-1.5 rounded-full border shadow-2xl backdrop-blur-xl transition-all max-w-full overflow-hidden"
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card, rgba(255,255,255,0.18))',
            boxShadow: isLight
              ? '0 8px 24px rgba(0,0,0,0.12)'
              : '0 8px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)',
          }}
        >
          {/* Palette label badge with circular icon border (icon always visible, text on sm+) */}
          <div
            className="flex items-center gap-1.5 pr-2 sm:pr-2.5 shrink-0 border-r"
            style={{
              borderColor: 'var(--border-card, rgba(255,255,255,0.18))',
            }}
          >
            <div
              className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full border flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 hover:rotate-12"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card, rgba(255,255,255,0.28))',
                color: 'var(--accent-color)',
              }}
            >
              <Palette size={12} strokeWidth={2.4} />
            </div>
            <span className="hidden sm:inline text-[11px] font-bold capitalize whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
              {THEMES.find((t) => t.id === theme)?.name || theme}
            </span>
          </div>

          {/* Quick theme bubbles with responsive horizontal scrolling on small screens */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1.5 px-1 max-w-full touch-pan-x">
            {galleryThemes.map((t) => {
              const active = theme === t.id;
              const isWhite = isLightThemeMode(t.id);
              const isDarkPage = !isLightThemeMode(theme);
              const circleColor = t.id === 'notebook-light'
                ? '#f5f0e6'
                : t.id === 'light'
                ? '#ffffff'
                : (t.color || t.preview[2] || t.preview[0]);
              const isLocked = Boolean(t.comingSoon);

              const circleBorder = active
                ? (isWhite ? '2px solid var(--accent-color)' : isDarkPage ? '2px solid #ffffff' : '2px solid #18181b')
                : isLocked
                  ? '1.5px solid rgba(245, 158, 11, 0.6)'
                  : isWhite
                    ? '1.5px solid rgba(0, 0, 0, 0.35)'
                    : isDarkPage
                      ? '1.5px solid rgba(255, 255, 255, 0.38)'
                      : '1.5px solid rgba(0, 0, 0, 0.25)';

              return (
                <button
                  key={t.familyId || t.id}
                  type="button"
                  onClick={(e) => handleThemeChange(t.id, e)}
                  title={isLocked ? `${t.name} (Coming Soon)` : `${t.name}: ${t.description}`}
                  className={`shrink-0 group relative flex items-center justify-center p-1 min-w-[28px] min-h-[28px] rounded-full transition-all duration-200 ${isLocked ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:scale-115 active:scale-95'
                    }`}
                  style={{
                    outline: 'none',
                    transform: active ? 'scale(1.18)' : 'scale(1)',
                  }}
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center transition-all relative overflow-hidden"
                    style={{
                      background: circleColor,
                      border: circleBorder,
                      backgroundClip: 'padding-box',
                      boxShadow: 'none',
                    }}
                  >
                    {isLocked ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[0.5px]">
                        <Lock size={9} className="text-amber-300 drop-shadow-sm" strokeWidth={2.5} />
                      </div>
                    ) : active ? (
                      <Check
                        size={10}
                        className={isWhite ? 'text-stone-900' : 'text-white drop-shadow'}
                        strokeWidth={3}
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Dark Mode toggle for current theme */}
          <button
            type="button"
            onClick={(e) => handleToggleDarkMode(e)}
            title={isDark ? 'Switch to light mode for this theme' : 'Turn on dark mode for this theme'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full border transition-all ml-0.5 cursor-pointer hover:scale-105 active:scale-95"
            style={{
              background: isDark ? 'var(--bg-surface)' : 'transparent',
              borderColor: isDark ? 'var(--accent-color)' : 'var(--border-subtle)',
              color: isDark ? 'var(--accent-color)' : 'var(--text-muted)',
            }}
          >
            {isDark ? <Moon size={13} /> : <Sun size={13} />}
          </button>

          {/* Toggle fibers */}
          <button
            type="button"
            onClick={handleToggleFibers}
            title={settings?.ghostFibers !== false ? 'Disable animated background' : 'Enable animated background'}
            aria-label={settings?.ghostFibers !== false ? 'Disable animated background' : 'Enable animated background'}
            className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full border transition-all ml-0.5 cursor-pointer"
            style={{
              background: settings?.ghostFibers !== false ? 'var(--bg-surface)' : 'transparent',
              borderColor: 'var(--border-subtle)',
              color: settings?.ghostFibers !== false ? 'var(--accent-color)' : 'var(--text-muted)',
            }}
          >
            <Sparkles size={13} />
          </button>
        </div>
      </div>

      {/* Pop-up Notification for Theme, Animated BG, and App Install */}
      {toast && (
        <div
          key={toast.id}
          className={`${toast.type === 'app' ? '' : 'sm:hidden '}fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] sm:bottom-6 inset-x-0 mx-auto w-fit max-w-[calc(100vw-24px)] z-40 pointer-events-none animate-fade-in`}
        >
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-full border shadow-2xl backdrop-blur-xl text-xs font-semibold max-w-full"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor:
                toast.type === 'theme'
                  ? (toast.isWhite ? 'var(--border-card)' : toast.color)
                  : toast.enabled
                    ? 'var(--accent-color)'
                    : 'var(--border-card)',
              color: 'var(--text-primary)',
              boxShadow:
                toast.type === 'theme'
                  ? (toast.isWhite
                    ? '0 10px 28px -4px rgba(79,70,229,0.25), 0 2px 8px rgba(0,0,0,0.06)'
                    : `0 8px 24px -4px ${toast.color}66`)
                  : toast.enabled
                    ? '0 8px 24px -4px var(--accent-glow)'
                    : '0 8px 24px -4px rgba(0,0,0,0.6)',
            }}
          >
            {toast.type === 'theme' ? (
              <Palette
                size={13}
                className="shrink-0"
                style={{ color: toast.isWhite ? 'var(--accent-color)' : toast.color }}
              />
            ) : toast.type === 'app' ? (
              <Download
                size={13}
                className="shrink-0"
                style={{ color: toast.enabled ? 'var(--accent-color)' : 'var(--text-muted)' }}
              />
            ) : (
              <Sparkles
                size={13}
                className="shrink-0"
                style={{ color: toast.enabled ? 'var(--accent-color)' : 'var(--text-muted)' }}
              />
            )}
            <span className="truncate">{toast.text}</span>
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background:
                  toast.type === 'theme'
                    ? (toast.isWhite ? 'var(--accent-color)' : toast.color)
                    : toast.enabled
                      ? '#34d399'
                      : '#f43f5e',
                boxShadow: 'none',
              }}
            />
          </div>
        </div>
      )}


      {/* Main Auth Container — Mobile responsive, compact centered container */}
      <div data-odee-target="auth-form" className="relative z-10 w-full max-w-[380px] sm:max-w-[390px] my-auto">
        {/* Auth Glass Card */}
        <div
          className="rounded-3xl border p-4 sm:p-5 backdrop-blur-2xl shadow-2xl relative overflow-hidden transition-all duration-300 w-full"
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card)',
            boxShadow: '0 25px 60px -15px var(--accent-glow)',
          }}
        >
          {/* Top Specular Line Highlight */}
          <div
            className="absolute top-0 inset-x-8 h-px"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)',
            }}
          />

          {/* Header Branding */}
          <div className="flex flex-col items-center text-center mb-2.5 sm:mb-3">
            <Link
              to="/landing"
              onClick={() => playChime && playChime('pop')}
              title="Go to OneDesk Landing Page"
              className="group flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border shadow-md mb-1.5 flex items-center justify-center transition-all duration-200 group-hover:scale-110 group-hover:border-[var(--accent-color)] active:scale-95"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                <OneDeskLogo size={24} className="sm:w-7 sm:h-7 transition-transform duration-200 group-hover:rotate-[-6deg]" />
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight group-hover:text-[var(--accent-color)] transition-colors" style={{ color: 'var(--text-primary)' }}>
                OneDesk
              </h2>
            </Link>
            <p className="text-[10px] sm:text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Personal workspace &amp; productivity system
            </p>
          </div>

          {/* Mode Switcher Tabs (Sign in / Create account) */}
          <div
            ref={authTabsRef}
            data-odee-target="auth-tabs"
            className="relative grid grid-cols-2 p-0.5 rounded-full border mb-3 sm:mb-3.5"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-card)',
            }}
          >
            <SlidingIndicator
              containerRef={authTabsRef}
              activeKey={activeTab}
              persistKey="auth-mode-tabs"
              className="rounded-full shadow-md"
              style={{
                background: 'var(--accent-gradient)',
              }}
            />
            <Link
              to="/login"
              data-slide-key="login"
              className={`relative z-10 py-1.5 min-h-[34px] flex items-center justify-center text-xs font-bold rounded-full text-center transition-colors duration-200 ${activeTab === 'login' ? '' : 'hover:text-[var(--text-primary)]'
                }`}
              style={{
                color: activeTab === 'login' ? 'var(--accent-on-primary, #ffffff)' : 'var(--text-muted)',
              }}
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              data-slide-key="signup"
              className={`relative z-10 py-1.5 min-h-[34px] flex items-center justify-center text-xs font-bold rounded-full text-center transition-colors duration-200 ${activeTab === 'signup' ? '' : 'hover:text-[var(--text-primary)]'
                }`}
              style={{
                color: activeTab === 'signup' ? 'var(--accent-on-primary, #ffffff)' : 'var(--text-muted)',
              }}
            >
              Create account
            </Link>
          </div>

          {/* Page-Specific Form Children */}
          {children}
        </div>
      </div>

      {/* Floating Onboarding & AI Tutorial Buddy */}
      <OdeeBuddy />
    </div>
  );
}

export function Field({ icon: Icon, type = 'text', placeholder, value, onChange, required, label, actionLabel, onAction, ...rest }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="space-y-1">
      {label && (
        <div className="flex items-center justify-between">
          <label className="block text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: 'var(--text-muted)' }}>
            {label}
          </label>
          {actionLabel && (
            <button
              type="button"
              data-odee-target="auth-forgot"
              onClick={onAction}
              className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] rounded-full border text-[10px] sm:text-[11px] font-bold tracking-tight transition-all duration-200 shadow-sm hover:brightness-110 hover:scale-105 active:scale-95 cursor-pointer select-none"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--accent-color)',
                boxShadow: '0 2px 8px -2px var(--accent-glow)',
              }}
            >
              <KeyRound size={11} strokeWidth={2.4} />
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <Icon
            size={14}
            className="pointer-events-none absolute left-3.5 transition-colors shrink-0"
            style={{ color: 'var(--text-muted)' }}
          />
        )}
        <input
          type={effectiveType}
          placeholder={placeholder}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-xl border py-2 sm:py-2.5 text-base sm:text-sm font-medium outline-none transition-all ${Icon ? 'pl-9' : 'pl-3.5'
            } ${isPassword ? 'pr-10' : 'pr-3.5'}`}
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-card)',
            color: 'var(--text-primary)',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = 'var(--accent-color)';
            e.currentTarget.style.boxShadow = '0 0 0 3px var(--accent-glow)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-card)';
            e.currentTarget.style.boxShadow = 'none';
          }}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-1.5 sm:right-2 p-1.5 sm:p-2 rounded-lg text-xs transition-colors hover:text-[var(--text-primary)] cursor-pointer flex items-center justify-center min-w-[36px] min-h-[36px] active:scale-95"
            style={{ color: 'var(--text-muted)' }}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
    </div>
  );
}

export function GoogleIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

export function GoogleAuthButton({ mode = 'login' }) {
  const label = mode === 'signup' ? 'Sign up with Google' : 'Sign in with Google';
  const { signInWithGoogle } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const navigate = useNavigate();
  const { playChime } = useSettings();

  async function handleGoogleClick() {
    if (googleLoading) return;
    setGoogleLoading(true);
    setGoogleError('');
    if (playChime) playChime('pop');
    try {
      const res = await signInWithGoogle();
      if (res && res.success) {
        if (playChime) playChime('success');
        navigate('/', { replace: true });
      } else if (res && res.error) {
        setGoogleError(res.error);
      }
    } catch (err) {
      setGoogleError(err.message || 'Google sign-in failed');
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="mt-2 sm:mt-2.5">
      {/* Hairline Divider with Flanking Lines and Center Rounded Box */}
      <div className="flex items-center gap-2.5 my-3 sm:my-3.5">
        <div className="flex-1 border-t border-[var(--border-subtle)]" />
        <span
          className="px-2.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider rounded-lg border shadow-sm select-none shrink-0"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-card)',
            color: 'var(--text-muted)',
          }}
        >
          or
        </span>
        <div className="flex-1 border-t border-[var(--border-subtle)]" />
      </div>

      {/* Real One-Click Google Sign-in / Sign-up Button */}
      <button
        type="button"
        onClick={handleGoogleClick}
        disabled={googleLoading}
        className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 sm:py-3 rounded-xl border select-none cursor-pointer transition-all duration-200 hover:scale-[1.01] hover:border-[var(--accent-color)] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed group shadow-xs"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        title={label}
        aria-label={label}
      >
        {googleLoading ? (
          <Loader2 size={17} className="shrink-0 animate-spin text-[var(--accent-color)]" />
        ) : (
          <GoogleIcon size={17} className="shrink-0 transition-transform duration-200 group-hover:scale-110" />
        )}
        <span className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
          {googleLoading ? 'Connecting to Google…' : label}
        </span>
      </button>

      {googleError && (
        <div className="mt-2 p-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 text-xs text-center leading-relaxed">
          {googleError}
        </div>
      )}
    </div>
  );
}

export function ForgotPasswordModal({
  email,
  setEmail,
  isLoading,
  isSuccess,
  error,
  onSubmit,
  onClose,
}) {
  const modalRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !isLoading) onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isLoading]);

  return (
    <div className="fixed inset-0 z-[1170] flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Reset Password">
      {/* Blurred Backdrop */}
      <div
        className="fixed inset-0 overlay-backdrop transition-opacity animate-fade-in"
        onClick={() => { if (!isLoading) onClose(); }}
      />

      {/* Modal Dialog Card */}
      <div
        ref={modalRef}
        className="relative w-full max-w-[390px] max-h-[90dvh] overflow-y-auto rounded-3xl border p-5 sm:p-6 backdrop-blur-2xl shadow-2xl animate-sheet-bounce z-10 select-none"
        style={{
          background: 'var(--bg-card-solid)',
          borderColor: 'var(--border-card)',
          boxShadow: '0 25px 60px -12px var(--accent-glow), 0 12px 30px rgba(0,0,0,0.5)',
        }}
      >
        {/* Top Specular Line Highlight */}
        <div
          className="absolute top-0 inset-x-8 h-px"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
          }}
        />

        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shadow-md shrink-0"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--accent-color)',
              }}
            >
              <KeyRound size={20} />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight font-display" style={{ color: 'var(--text-primary)' }}>
                Reset Password
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Recover access to your workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => { if (!isLoading) onClose(); }}
            disabled={isLoading}
            className="p-2 rounded-xl border transition-all hover:bg-[var(--bg-surface)] active:scale-95 cursor-pointer disabled:opacity-50"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
            title="Close"
            aria-label="Close modal"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        {isSuccess ? (
          <div className="space-y-4 py-2 animate-fade-in text-center">
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border shadow-lg text-emerald-600 dark:text-emerald-400"
              style={{
                background: 'rgba(16, 185, 129, 0.12)',
                borderColor: 'rgba(16, 185, 129, 0.3)',
              }}
            >
              <CheckCircle2 size={32} />
            </div>

            <div className="space-y-1.5">
              <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Password Reset Link Sent!
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                We've sent a password reset link to <strong className="break-all" style={{ color: 'var(--text-primary)' }}>{email}</strong>. Please check your inbox and spam/junk folder.
              </p>
            </div>

            <div
              className="p-2.5 rounded-xl border text-[11px] text-left flex items-start gap-2"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <Info size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--accent-color)' }} />
              <span>Click the reset link in your email (check Spam if not in Inbox) to set a new password, then sign in.</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 min-h-[40px] rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer mt-2"
              style={{
                background: 'var(--accent-gradient)',
                color: 'var(--accent-on-primary, #ffffff)',
                boxShadow: '0 4px 16px var(--accent-glow)',
              }}
            >
              Back to Sign in
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3">
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Enter your registered email address below and we'll send you an official password reset link. <span className="font-semibold" style={{ color: 'var(--accent-color)' }}>(Please check your spam/junk mail folder too!)</span>
            </p>

            <Field
              label="Email Address"
              icon={Mail}
              type="email"
              placeholder="name@gmail.com"
              required
              autoComplete="email"
              autoFocus={typeof window !== 'undefined' && window.innerWidth >= 640}
              value={email}
              onChange={setEmail}
            />

            {error && (
              <div
                className="p-2 sm:p-2.5 rounded-xl border text-xs font-medium animate-fade-in flex items-start gap-2 text-rose-700 dark:text-rose-400"
                style={{
                  background: 'rgba(244,63,94,0.1)',
                  borderColor: 'rgba(244,63,94,0.25)',
                }}
              >
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="flex-1 py-2.5 min-h-[40px] rounded-xl border text-xs font-bold transition-all hover:brightness-95 active:scale-95 cursor-pointer"
                style={{
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-muted)',
                  background: 'var(--bg-surface)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || !email.trim()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 min-h-[40px] rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  background: 'var(--accent-gradient)',
                  color: 'var(--accent-on-primary, #ffffff)',
                  boxShadow: '0 4px 16px var(--accent-glow)',
                }}
              >
                {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
                <span>{isLoading ? 'Sending…' : 'Send reset link'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}


