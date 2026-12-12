import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Check,
  Pencil,
  RotateCcw,
  Eye,
  MessageCircle,
  Smile,
  Palette,
  Film,
  Minus,
  Plus,
  Maximize2,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { OdeeAvatar } from '../components/OdeeBuddy';
import { ODEE_THEMES, getOdeeTheme } from '../utils/odeeThemes';
import Toggle from '../components/Toggle';

const MOOD_PRESETS = [
  { id: 'happy', label: 'Cheerful' },
  { id: 'excited', label: 'Excited' },
  { id: 'thinking', label: 'Thinking' },
  { id: 'curious', label: 'Curious' },
  { id: 'wink', label: 'Playful' },
  { id: 'sleepy', label: 'Chill' },
];

export default function OdeeSettings() {
  const { settings, updateSetting, playChime } = useSettings();
  const navigate = useNavigate();

  const currentBuddyName = (settings?.odeeName || '').trim() || 'Odee';
  const buddyThemeId = settings?.odeeTheme || 'sky-mint';
  const activePalette = getOdeeTheme(buddyThemeId);
  const restingMood = settings?.odeeRestingMood || 'happy';
  const odeeScale = Math.min(145, Math.max(75, Number(settings?.odeeScale) || 100));

  const [nameInput, setNameInput] = useState(() => settings?.odeeName || 'Odee');
  const [nameSaved, setNameSaved] = useState(false);
  const [previewMood, setPreviewMood] = useState(restingMood);
  const [posResetDone, setPosResetDone] = useState(false);

  useEffect(() => {
    setNameInput(settings?.odeeName || 'Odee');
  }, [settings?.odeeName]);

  useEffect(() => {
    if (!nameSaved) return;
    const t = setTimeout(() => setNameSaved(false), 2000);
    return () => clearTimeout(t);
  }, [nameSaved]);

  useEffect(() => {
    if (!posResetDone) return;
    const t = setTimeout(() => setPosResetDone(false), 2000);
    return () => clearTimeout(t);
  }, [posResetDone]);

  function handleSaveName(e) {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Odee';
    setNameInput(cleaned);
    updateSetting('odeeName', cleaned);
    setPreviewMood('excited');
    setNameSaved(true);
    if (playChime) playChime('success');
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
          className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded-xl border text-xs font-semibold w-fit transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-xs"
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
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold font-display tracking-tight break-words" style={{ color: 'var(--text-primary)' }}>
              {currentBuddyName} Tutorial Buddy
            </h1>
            <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Rename your workspace companion, choose bright light palettes, and customize floating buddy behavior.
            </p>
          </div>

          <div
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold shrink-0"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
            }}
          >
            <span
              className="w-3 h-3 rounded-md border border-white/70"
              style={{ background: activePalette.gradient }}
            />
            <span>{activePalette.label}</span>
          </div>
        </div>
      </div>

      {/* ── 1. Live Preview & Identity (Rename + Visibility) ── */}
      <div
        className="rounded-3xl border p-4 sm:p-6 backdrop-blur-2xl transition-all duration-300 space-y-5"
        style={{
          background: 'var(--bg-card)',
          borderColor: 'var(--border-card)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (playChime) playChime('pop');
                const ids = MOOD_PRESETS.map((m) => m.id);
                setPreviewMood((cur) => ids[(ids.indexOf(cur) + 1) % ids.length]);
              }}
              className="cursor-pointer active:scale-90 transition-transform shrink-0 p-1"
              title="Tap preview to cycle moods"
            >
              <OdeeAvatar mood={previewMood} size="lg" scale={odeeScale / 100} themeId={buddyThemeId} active />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold font-display tracking-tight break-words" style={{ color: 'var(--text-primary)' }}>
                  Hey! I&rsquo;m {currentBuddyName}
                </h2>
                <span
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border"
                  style={{
                    background: `color-mix(in srgb, ${activePalette.dotColor} 15%, var(--bg-surface))`,
                    borderColor: `color-mix(in srgb, ${activePalette.dotColor} 40%, transparent)`,
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: activePalette.dotColor }} />
                  {MOOD_PRESETS.find((m) => m.id === previewMood)?.label || 'Cheerful'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Tap the orb or mood pills below to preview expressions live.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <span className="text-xs font-semibold sm:hidden" style={{ color: 'var(--text-muted)' }}>
              Enable Floating Orb
            </span>
            <Toggle
              on={settings?.showOdee !== false}
              onToggle={() => {
                if (playChime) playChime('pop');
                updateSetting('showOdee', settings?.showOdee === false);
              }}
              label={`Toggle ${currentBuddyName}`}
            />
          </div>
        </div>

        {/* Expression Tester Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {MOOD_PRESETS.map((m) => {
            const active = previewMood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  setPreviewMood(m.id);
                }}
                className="px-2.5 py-1.5 min-h-[32px] rounded-xl border text-[11px] font-bold transition-all active:scale-95 cursor-pointer"
                style={
                  active
                    ? {
                        background: `color-mix(in srgb, ${activePalette.dotColor} 18%, var(--bg-surface))`,
                        borderColor: activePalette.dotColor,
                        color: 'var(--text-primary)',
                      }
                    : {
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-muted)',
                      }
                }
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Rename Input Box */}
        <div
          className="p-3.5 sm:p-4 rounded-2xl border space-y-2.5"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs sm:text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Pencil size={13} style={{ color: 'var(--accent-color)' }} />
              <span>Companion Name</span>
            </label>
            {nameSaved && <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">✓ Name saved!</span>}
          </div>

          <form onSubmit={handleSaveName} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="text"
              maxLength={18}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g., Odee, Nova, Spark, Mochi…"
              className="flex-1 min-w-[160px] rounded-xl px-3.5 py-2 text-base sm:text-sm font-semibold outline-none border transition-all"
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="btn-glass-primary px-4 py-2 min-h-[38px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Check size={13} />
                <span>Save Name</span>
              </button>
              {currentBuddyName !== 'Odee' && (
                <button
                  type="button"
                  onClick={() => {
                    setNameInput('Odee');
                    updateSetting('odeeName', 'Odee');
                    if (playChime) playChime('pop');
                  }}
                  className="btn-glass px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* ── 2. Bright Light Color Themes Gallery ─────────────── */}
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
            <Palette size={16} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Bright Light Color Themes
            </h3>
            <p className="text-[11px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
              Luminous pastel gradients paired with crisp high-contrast expressions for {currentBuddyName}.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {ODEE_THEMES.map((pal) => {
            const active = buddyThemeId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => {
                  if (playChime) playChime('pop');
                  updateSetting('odeeTheme', pal.id);
                  setPreviewMood('excited');
                }}
                className="relative group flex flex-col gap-2.5 p-3 rounded-2xl border text-left transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer overflow-hidden"
                style={{
                  background: active ? `color-mix(in srgb, ${pal.dotColor} 14%, var(--bg-surface))` : 'var(--bg-surface)',
                  borderColor: active ? pal.dotColor : 'var(--border-subtle)',
                  boxShadow: active ? `0 8px 22px -4px ${pal.glow}` : undefined,
                }}
              >
                {/* Bright Swatch Banner */}
                <div
                  className="w-full h-12 rounded-xl border border-white/75 flex items-center justify-center shadow-inner relative overflow-hidden"
                  style={{ background: pal.gradient }}
                >
                  <div className="w-4 h-4 rounded-full border border-white/80 shadow-xs" style={{ background: pal.dotColor }} />
                  {active && (
                    <span
                      className="absolute top-1.5 right-1.5 w-5 h-5 rounded-lg flex items-center justify-center bg-black/20 text-white"
                    >
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1 min-w-0">
                  <span className="text-xs sm:text-sm font-bold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                    {pal.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 3. Additional Buddy Options & Controls ────────────── */}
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
              Behavior &amp; Quick Controls
            </h3>
            <p className="text-[11px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
              Fine-tune resting mood, floating label chip, and screen placement.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Show "Ask Buddy" Label Chip */}
          <div
            onClick={() => {
              if (playChime) playChime('pop');
              updateSetting('odeeShowLabel', settings?.odeeShowLabel === false);
            }}
            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99]"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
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
                <MessageCircle size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                  Floating &ldquo;Ask {currentBuddyName}&rdquo; Tag
                </p>
                <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Show the compact prompt pill beside {currentBuddyName} when minimized (auto-hides on mobile after first open).
                </p>
              </div>
            </div>
            <Toggle
              on={settings?.odeeShowLabel !== false}
              onToggle={() => {
                if (playChime) playChime('pop');
                updateSetting('odeeShowLabel', settings?.odeeShowLabel === false);
              }}
              label="Toggle floating buddy prompt label"
            />
          </div>

          {/* Default Resting Mood */}
          <div
            className="p-3.5 sm:p-4 rounded-2xl border space-y-2.5"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-color)',
                }}
              >
                <Smile size={14} />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Default Idle Expression
                </p>
                <p className="text-[10px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
                  Choose the resting face {currentBuddyName} wears while docked cleanly on screen.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-6 gap-1.5">
              {MOOD_PRESETS.map((m) => {
                const active = restingMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (playChime) playChime('pop');
                      updateSetting('odeeRestingMood', m.id);
                      setPreviewMood(m.id);
                    }}
                    className="py-2 px-2 min-h-[34px] rounded-xl border text-[11px] font-bold transition-all active:scale-95 cursor-pointer leading-tight"
                    style={
                      active
                        ? {
                            background: 'var(--accent-gradient)',
                            borderColor: 'transparent',
                            color: 'var(--accent-on-primary, #ffffff)',
                            boxShadow: '0 2px 10px var(--accent-glow)',
                          }
                        : {
                            background: 'var(--bg-card-solid)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floating Orb Size Adjuster */}
          <div
            data-odee-target="odee-size-adjuster"
            className="p-3.5 sm:p-4 rounded-2xl border space-y-3"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  <Maximize2 size={14} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Floating Orb Size
                  </p>
                  <p className="text-[10px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
                    Shrink or enlarge {currentBuddyName} across desktop &amp; mobile screens.
                  </p>
                </div>
              </div>
              <span
                className="text-[11px] font-mono font-extrabold px-2.5 py-1 rounded-lg border shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--accent-color)',
                }}
              >
                {odeeScale}%
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={odeeScale <= 75}
                onClick={() => {
                  if (playChime) playChime('pop');
                  updateSetting('odeeScale', Math.max(75, odeeScale - 10));
                }}
                aria-label={`Decrease ${currentBuddyName} size`}
                className="h-9 w-9 rounded-xl border flex items-center justify-center transition-all hover:brightness-110 active:scale-90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              >
                <Minus size={14} />
              </button>

              <input
                type="range"
                min={75}
                max={145}
                step={5}
                value={odeeScale}
                onChange={(e) => updateSetting('odeeScale', Number(e.target.value))}
                aria-label={`${currentBuddyName} size slider`}
                className="flex-1 min-w-0 accent-[var(--accent-color)] cursor-pointer h-2"
              />

              <button
                type="button"
                disabled={odeeScale >= 145}
                onClick={() => {
                  if (playChime) playChime('pop');
                  updateSetting('odeeScale', Math.min(145, odeeScale + 10));
                }}
                aria-label={`Increase ${currentBuddyName} size`}
                className="h-9 w-9 rounded-xl border flex items-center justify-center transition-all hover:brightness-110 active:scale-90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 xs:grid-cols-4 gap-1.5">
              {[
                { label: 'Compact', val: 80 },
                { label: 'Default', val: 100 },
                { label: 'Comfy', val: 120 },
                { label: 'Bold', val: 140 },
              ].map((preset) => {
                const active = odeeScale === preset.val;
                return (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => {
                      if (playChime) playChime('pop');
                      updateSetting('odeeScale', preset.val);
                    }}
                    className="py-1.5 px-2 min-h-[32px] rounded-xl border text-[11px] font-bold transition-all active:scale-95 cursor-pointer leading-tight"
                    style={
                      active
                        ? {
                            background: 'var(--accent-gradient)',
                            borderColor: 'transparent',
                            color: 'var(--accent-on-primary, #ffffff)',
                            boxShadow: '0 2px 10px var(--accent-glow)',
                          }
                        : {
                            background: 'var(--bg-card-solid)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons: Reset Position & Summon */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('onedesk:reset-odee-pos'));
                setPosResetDone(true);
              }}
              className="btn-glass px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={13} />
              <span>{posResetDone ? '✓ Position Reset' : 'Reset Orb Position'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('onedesk:open-odee-welcome'));
                }}
                className="btn-glass px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Film size={13} />
                <span>Watch Intro</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('onedesk:open-odee'));
                }}
                className="btn-glass-primary px-4 py-2 min-h-[38px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Eye size={13} />
                <span>Summon {currentBuddyName}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
