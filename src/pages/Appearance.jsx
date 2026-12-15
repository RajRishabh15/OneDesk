import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Palette,
  Sparkles,
  Check,
  Lock,
  Volume2,
  VolumeX,
  CheckCircle2,
  Zap,
  Layers,
  Quote,
  Moon,
  Sun,
} from 'lucide-react';
import {
  useTheme,
  THEMES,
  isLightThemeMode,
  getDisplayThemes,
  getBaseThemeId,
  COLOR_THEME_BASES,
} from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import Toggle from '../components/Toggle';

export default function Appearance() {
  const { theme, setTheme, isDark, toggleDarkMode } = useTheme();
  const { settings, toggleSetting, playChime } = useSettings();
  const navigate = useNavigate();

  const activeThemeObj = THEMES.find((t) => t.id === theme) || THEMES[0];
  const galleryThemes = getDisplayThemes(isDark);
  const baseThemeId = getBaseThemeId(theme);
  const hasColorPair = COLOR_THEME_BASES.includes(baseThemeId);
  const activeFamilyName = galleryThemes.find((t) => t.id === theme)?.name || activeThemeObj.name;

  function handleThemeSelect(t, e) {
    if (t.comingSoon) {
      if (playChime) playChime('warning');
      return;
    }
    setTheme(t.id, e);
    if (playChime) playChime('pop');
  }

  function handleToggleDarkMode(e) {
    toggleDarkMode(e);
    if (playChime) playChime('pop');
  }

  function handleToggleSetting(key) {
    if (toggleSetting) toggleSetting(key);
    if (playChime) playChime('pop');
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6 pb-28 sm:pb-20 animate-fade-in select-none">
      {/* ── Top Navigation & Back Header ────────────────────── */}
      <div className="flex flex-col gap-2 pt-1 sm:pt-2">
        <button
          type="button"
          onClick={() => {
            if (playChime) playChime('pop');
            navigate('/settings');
          }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold w-fit transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-xs"
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <ArrowLeft size={14} />
          <span>Settings</span>
        </button>

        <div className="flex items-center justify-between gap-4 mt-1">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Appearance &amp; Interaction
            </h1>
            <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Customize workspace themes, notebook designs, ambient background waves, and tactile interaction dynamics.
            </p>
          </div>

          <div
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-card)',
              color: 'var(--accent-color)',
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ background: activeThemeObj.preview[2] }}
            />
            <span>{activeThemeObj.name} Theme</span>
          </div>
        </div>
      </div>

      {/* ── Theme Selection Gallery ─────────────────────────── */}
      <div
        data-odee-target="appearance-themes"
        className="rounded-3xl border p-4 sm:p-6 backdrop-blur-2xl transition-all duration-300"
        style={{
          background: 'var(--bg-card)',
          borderColor: 'var(--border-card)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-color)',
              }}
            >
              <Palette size={16} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Choose a Theme
              </h3>
              <p className="text-[11px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
                Pick a color palette and toggle Dark Mode for any color theme.
              </p>
            </div>
          </div>

          {/* Dark Mode Option for Active Theme */}
          <div
            data-odee-target="appearance-dark-mode"
            role="button"
            tabIndex={0}
            onClick={handleToggleDarkMode}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleDarkMode(e);
              }
            }}
            className="flex items-center justify-between sm:justify-start gap-3 px-3.5 py-2.5 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: isDark ? 'var(--accent-color)' : 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-7 h-7 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                {isDark ? <Moon size={14} /> : <Sun size={14} />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
                  Dark Mode
                </p>
                <p className="text-[10px] leading-tight mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                  {hasColorPair
                    ? `${activeFamilyName} ${isDark ? 'dark active' : 'light active'}`
                    : theme === 'notebook-light'
                    ? 'Switch to Midnight dark'
                    : isDark
                    ? 'Switch to Daylight'
                    : 'Switch to Midnight'}
                </p>
              </div>
            </div>

            <Toggle
              on={isDark}
              onToggle={handleToggleDarkMode}
              label="Toggle dark mode for active theme"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {galleryThemes.map((t) => {
            const [bg, surface, accent] = t.preview;
            const active = theme === t.id;
            const isWhite = isLightThemeMode(t.id);
            const isLocked = Boolean(t.comingSoon);

            return (
              <button
                key={t.familyId || t.id}
                type="button"
                onClick={(e) => handleThemeSelect(t, e)}
                disabled={isLocked}
                aria-disabled={isLocked}
                className={`group relative flex flex-col justify-between p-3 sm:p-4 rounded-2xl border text-left transition-all duration-200 ${
                  isLocked
                    ? 'opacity-85 cursor-not-allowed border-dashed hover:border-amber-500/40'
                    : active
                    ? 'ring-2 ring-[var(--accent-color)] shadow-lg cursor-pointer active:scale-[0.98]'
                    : 'hover:border-[var(--border-card)] hover:bg-[var(--bg-surface)] cursor-pointer active:scale-[0.98]'
                }`}
                style={{
                  background: active ? 'var(--bg-surface)' : 'var(--bg-card-solid)',
                  borderColor: active
                    ? 'var(--accent-color)'
                    : isLocked
                    ? 'rgba(245, 158, 11, 0.35)'
                    : 'var(--border-subtle)',
                }}
              >
                {/* Palette Canvas Preview */}
                <div
                  className="w-full h-12 sm:h-16 rounded-xl mb-3 relative overflow-hidden border shadow-inner flex items-end p-1.5 sm:p-2"
                  style={{
                    background: bg,
                    borderColor: isWhite ? '#d6cdc0' : 'rgba(255,255,255,0.1)',
                  }}
                >
                  <div
                    className="absolute inset-x-2 bottom-2 h-4 sm:h-5 rounded-lg shadow-xs opacity-90 border border-white/5"
                    style={{ background: surface }}
                  />
                  <div
                    className="absolute top-2 right-2 w-3.5 h-3.5 rounded-full border border-white/30 shadow-sm"
                    style={{ background: accent }}
                  />

                  {/* Coming Soon Glass Overlay */}
                  {isLocked && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 backdrop-blur-[2px] transition-all group-hover:bg-black/50">
                      <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-amber-500/20 border border-amber-400/40 shadow-sm text-amber-300 backdrop-blur-md">
                        <Lock size={11} className="shrink-0 text-amber-400" />
                        <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                          Coming Soon
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between w-full">
                  <div className="min-w-0 pr-1 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-bold tracking-tight leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                        {t.name}
                      </p>
                      {isLocked && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded-lg text-[8px] sm:text-[9px] font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25 tracking-wide uppercase">
                          Soon
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] sm:text-[11px] leading-snug break-words mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {t.description}
                    </p>
                  </div>

                  <div
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                      isLocked
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        : active
                        ? 'border-transparent'
                        : 'border-[var(--border-subtle)] opacity-30'
                    }`}
                    style={{
                      background: isLocked ? 'rgba(245, 158, 11, 0.12)' : active ? 'var(--accent-gradient)' : 'transparent',
                      color: !isLocked && active ? 'var(--accent-on-primary, #ffffff)' : undefined,
                    }}
                  >
                    {isLocked ? (
                      <Lock size={9} strokeWidth={2.5} />
                    ) : (
                      active && <Check size={10} strokeWidth={3} />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Background & Sensory Visuals ────────────────────── */}
      <div
        className="rounded-3xl border p-4 sm:p-6 backdrop-blur-2xl transition-all duration-300"
        style={{
          background: 'var(--bg-card)',
          borderColor: 'var(--border-card)',
        }}
      >
        <div className="flex items-center gap-2.5 mb-4">
          <div
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-color)',
            }}
          >
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Interactive &amp; Sensory Dynamics
            </h3>
            <p className="text-[11px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
              Auditory feedback, tactile spring physics, navigation badges, and ambient waves.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Ambient Background Waves */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleToggleSetting('ghostFibers')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleSetting('ghostFibers');
              }
            }}
            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                <Layers size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                  Ambient Background Waves
                </p>
                <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Render floating wave fibers behind your workspace.
                </p>
              </div>
            </div>

            <Toggle
              on={settings?.ghostFibers !== false}
              onToggle={() => handleToggleSetting('ghostFibers')}
              label="Toggle ambient background fibers"
            />
          </div>

          {/* Sound & Audio Feedback */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleToggleSetting('soundEffects')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleSetting('soundEffects');
              }
            }}
            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                {settings?.soundEffects !== false ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                  Interactive Sound Effects
                </p>
                <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Subtle chimes for task completions, chip taps, and major actions.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playChime('pop');
                }}
                title="Preview sound chime"
                className="p-1.5 rounded-lg border transition-all hover:text-[var(--text-primary)] active:scale-90 cursor-pointer"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <Zap size={13} />
              </button>
              <Toggle
                on={settings?.soundEffects !== false}
                onToggle={() => handleToggleSetting('soundEffects')}
                label="Toggle interactive sound effects"
              />
            </div>
          </div>

          {/* Tactile Spring Physics */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleToggleSetting('bouncyAnimations')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleSetting('bouncyAnimations');
              }
            }}
            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                <Zap size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                  Tactile Spring Physics
                </p>
                <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Smooth spring bounce on buttons, popups, and modal transitions.
                </p>
              </div>
            </div>

            <Toggle
              on={settings?.bouncyAnimations}
              onToggle={() => handleToggleSetting('bouncyAnimations')}
              label="Toggle spring micro-animations"
            />
          </div>

          {/* Due Task Badges */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleToggleSetting('dueTaskBadges')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleSetting('dueTaskBadges');
              }
            }}
            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                <CheckCircle2 size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                  Due Task Navigation Badges
                </p>
                <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Show badge count on the navigation dock when tasks are due.
                </p>
              </div>
            </div>

            <Toggle
              on={settings?.dueTaskBadges}
              onToggle={() => handleToggleSetting('dueTaskBadges')}
              label="Toggle due task badges"
            />
          </div>

          {/* Hourly Quote Top Bar (desktop/tablet >= md only) */}
          <div
            data-odee-target="settings-quotes-toggle"
            role="button"
            tabIndex={0}
            onClick={() => handleToggleSetting('topBarQuotes')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleSetting('topBarQuotes');
              }
            }}
            className="hidden md:flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                <Quote size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                  Top Bar Hourly Quotes
                </p>
                <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Show hourly quotes in a joined top bar; turn off to divide into two floating corner pills.
                </p>
              </div>
            </div>

            <Toggle
              on={settings?.topBarQuotes !== false}
              onToggle={() => handleToggleSetting('topBarQuotes')}
              label="Toggle top bar hourly quotes"
            />
          </div>

          {/* Odee Tutorial Buddy */}
          <div
            data-odee-target="settings-odee-toggle"
            role="button"
            tabIndex={0}
            onClick={() => handleToggleSetting('showOdee')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleSetting('showOdee');
              }
            }}
            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                <Sparkles size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                  Odee Tutorial Buddy
                </p>
                <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Show interactive floating orb buddy with animated expressions &amp; page walkthroughs.
                </p>
              </div>
            </div>

            <Toggle
              on={settings?.showOdee !== false}
              onToggle={() => handleToggleSetting('showOdee')}
              label="Toggle Odee tutorial buddy"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
