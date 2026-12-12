import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  FileText,
  Calendar,
  Gamepad2,
  Check,
  Clock,
  Star,
  ChevronRight,
  Smile,
  Palette,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import OneDeskLogo from '../components/OneDeskLogo';
import SlidingIndicator from '../components/SlidingHighlight';

function NotebookWatermark({ subtitle = 'your life, organized on paper ✦' }) {
  return (
    <div className="pt-4 xs:pt-6 sm:pt-8 pb-2 xs:pb-3 flex flex-col items-center justify-center select-none pointer-events-none">
      <div className="relative inline-block rotate-[-2.5deg] text-center">
        <span className="font-handwriting text-4xl xs:text-5xl sm:text-6xl font-bold tracking-wider text-[#78716c]/40 hover:text-[#78716c]/60 transition-colors">
          onedesk
        </span>
        <svg
          viewBox="0 0 140 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-28 xs:w-32 sm:w-40 h-3 mx-auto mt-0.5 stroke-[#78716c]/35"
        >
          <path
            d="M2 9C24 3 50 12 76 6C100 2 122 10 138 5"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="font-handwriting text-[11px] xs:text-xs sm:text-sm text-[#a8a29e]/60 mt-1 rotate-[0.5deg] text-center px-2">
        {subtitle}
      </span>
    </div>
  );
}

const INITIAL_DEMO_TASKS = [
  { id: 't1', text: 'Finish project outline before dinner', tag: 'HIGH', tagClass: 'bg-rose-100 text-rose-800 border-rose-300', done: false },
  { id: 't2', text: 'Move Friday dentist slot to 4 PM', tag: 'MED', tagClass: 'bg-amber-100 text-amber-800 border-amber-300', done: true },
  { id: 't3', text: 'Try Sky Mint or Notebook theme', tag: 'LOW', tagClass: 'bg-emerald-100 text-emerald-800 border-emerald-300', done: true },
];

const DESK_STICKY_NOTES = [
  {
    title: 'Meet Odee, Your Guide',
    body: 'A little helper sitting quietly on your screen—click to tour any page, change themes, or add tasks in plain words.',
    icon: Smile,
    bg: '#fef9c3',
    border: '#fde047',
    tape: 'rgba(251, 191, 36, 0.42)',
    tilt: '-rotate-1',
    accentText: 'text-amber-900',
  },
  {
    title: 'Smooth Tabs & Phone Swipes',
    body: 'Switch tabs with a smooth glide on laptops, or swipe straight across pages and drawers on your phone.',
    icon: CheckSquare,
    bg: '#ecfdf5',
    border: '#86efac',
    tape: 'rgba(52, 211, 153, 0.35)',
    tilt: 'rotate-1',
    accentText: 'text-emerald-900',
  },
  {
    title: '14 Palettes + Paper Look',
    body: 'Go bright with Sky Mint & Peach Bloom, wind down in dark mode, or write on classic ruled notebook paper.',
    icon: Palette,
    bg: '#fff1f2',
    border: '#fecdd3',
    tape: 'rgba(251, 113, 133, 0.32)',
    tilt: '-rotate-1',
    accentText: 'text-rose-900',
  },
  {
    title: 'Fun Zone Break Games',
    body: 'Pop bubbles on a stopwatch, solve One-Stroke puzzles in a single line, or replay musical Echo Grid patterns.',
    icon: Gamepad2,
    bg: '#f5f3ff',
    border: '#ddd6fe',
    tape: 'rgba(167, 139, 250, 0.34)',
    tilt: 'rotate-1',
    accentText: 'text-purple-900',
  },
];

export default function Landing() {
  const { user } = useAuth();
  const { playChime } = useSettings();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('tasks');
  const [demoTasks, setDemoTasks] = useState(INITIAL_DEMO_TASKS);
  const deckTabsRef = useRef(null);

  const completedDemoCount = demoTasks.filter((t) => t.done).length;

  function toggleDemoTask(id) {
    if (playChime) playChime('pop');
    setDemoTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }


  function handleAction(path) {
    if (playChime) playChime('pop');
    navigate(path);
  }

  function handleTabClick(tabKey) {
    if (playChime) playChime('pop');
    setActiveTab(tabKey);
  }


  return (
    <div
      className="relative min-h-screen min-h-[100dvh] flex flex-col justify-between text-[#292524] overflow-x-hidden"
      style={{
        backgroundColor: '#f5f0e6',
        backgroundImage: `radial-gradient(#ded5c5 1.2px, transparent 1.2px)`,
        backgroundSize: '24px 24px',
      }}
    >
      {/* ── Top Leather/Stationery Header ─────────────────────── */}
      <header className="relative z-30 w-full max-w-7xl mx-auto px-2.5 xs:px-4 sm:px-6 lg:px-8 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4">
        <nav className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 px-3 xs:px-4 sm:px-6 py-2 sm:py-2.5 rounded-3xl border border-[#dcd4c5] shadow-xs backdrop-blur-md bg-[#faf7f0]/90">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => playChime && playChime('pop')}
            className="flex items-center gap-2 sm:gap-2.5 transition-transform hover:scale-[1.02] active:scale-[0.98] touch-manipulation shrink-0"
          >
            <OneDeskLogo size={24} className="shrink-0 sm:w-7 sm:h-7" />
            <span className="font-display font-black text-sm xs:text-base sm:text-lg tracking-tight text-[#1c1917]">
              OneDesk
            </span>
          </Link>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-1.5 xs:gap-2 sm:gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => handleAction('/')}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 xs:px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-xs bg-[#1c1917] hover:bg-[#292524] text-[#faf7f0] touch-manipulation min-h-[36px]"
              >
                <span>Open Notebook</span>
                <ArrowRight size={13} className="sm:w-3.5 sm:h-3.5 text-amber-200" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleAction('/login')}
                  className="px-2.5 xs:px-3.5 sm:px-4 py-1.5 rounded-xl text-[11px] xs:text-xs font-bold text-[#57534e] hover:text-[#1c1917] border border-[#dcd4c5] bg-[#ede6d8]/60 hover:bg-[#ede6d8] transition-all hover:scale-105 active:scale-95 cursor-pointer touch-manipulation min-h-[36px] whitespace-nowrap"
                >
                  Sign In
                </button>

                <button
                  type="button"
                  onClick={() => handleAction('/signup')}
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-3 xs:px-3.5 sm:px-5 py-1.5 rounded-xl text-[11px] xs:text-xs font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-xs bg-[#1c1917] hover:bg-[#292524] text-[#faf7f0] touch-manipulation min-h-[36px] whitespace-nowrap"
                >
                  <span>Get Started</span>
                  <ArrowRight size={12} className="hidden xs:inline-block sm:w-3.5 sm:h-3.5 text-amber-200" />
                </button>
              </>
            )}
          </div>
        </nav>

      </header>

      {/* ── Main Notebook Canvas ──────────────────────────────── */}
      <main className="relative z-20 w-full max-w-6xl mx-auto px-2.5 xs:px-4 sm:px-6 lg:px-8 py-4 xs:py-6 lg:py-6 flex-1 flex flex-col justify-center space-y-5 sm:space-y-6">
        {/* The Open Two-Page Notebook Container */}
        <div className="relative rounded-3xl border border-[#ded5c6] bg-[#fbf9f4] shadow-[0_12px_36px_rgba(60,50,40,0.09),0_1px_3px_rgba(60,50,40,0.05)] overflow-hidden">

          {/* Subtle Top Warm Satin Ribbon Bookmark (Right Page Corner) */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute top-0 right-10 w-5 h-10 z-20 pointer-events-none shadow-sm"
            style={{
              background: 'linear-gradient(180deg, #dc2626 0%, #b91c1c 100%)',
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
            }}
          />

          {/* Mobile Top Spiral Coil Wire Loops (Steno / Reporter's Notepad style) */}
          <div className="lg:hidden flex items-center justify-between px-3 sm:px-6 py-2 border-b border-[#e5ddcf] bg-[#f2ecdf] overflow-hidden">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="relative flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-[#44403c] shadow-inner" />
                <div
                  className="absolute -top-1 w-3.5 h-4.5 rounded-full border-[2px] border-stone-400 pointer-events-none"
                  style={{
                    borderColor: '#a8a29e',
                    borderTopColor: '#e7e5e4',
                    borderBottomColor: '#78716c',
                    filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.2))',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Dual Page Layout on Desktop / Stacked on Mobile */}
          <div className="relative grid grid-cols-1 lg:grid-cols-12 lg:min-h-[520px]">

            {/* Center Twin-Wire Spiral Spine (Desktop Only — Realistic Open Book Crease) */}
            <div
              aria-hidden="true"
              className="hidden lg:flex flex-col items-center justify-evenly py-8 absolute inset-y-0 left-1/2 -translate-x-1/2 w-7 z-20 pointer-events-none"
            >
              <div
                className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 opacity-45"
                style={{
                  background: 'linear-gradient(90deg, rgba(120,113,108,0.18) 0%, rgba(255,255,255,0.25) 50%, rgba(120,113,108,0.22) 100%)',
                }}
              />
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="relative flex items-center justify-between w-full px-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#57534e]/75 shadow-inner" />
                  <span
                    className="h-[3.5px] flex-1 mx-[-2px] rounded-full"
                    style={{
                      background: 'linear-gradient(180deg, #e7e5e4 0%, #a8a29e 50%, #57534e 100%)',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.22)',
                    }}
                  />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#57534e]/75 shadow-inner" />
                </div>
              ))}
            </div>

            {/* ── Left Page: Hero Story & Actions ─────────────── */}
            <div
              className="lg:col-span-6 p-4 xs:p-6 sm:p-8 lg:p-10 lg:pr-12 flex flex-col justify-between relative border-b lg:border-b-0 lg:border-r border-[#e5ddcf] min-w-0"
              style={{
                backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, rgba(148, 163, 184, 0.13) 32px)',
              }}
            >
              {/* Classic Red Vertical Margin Line + 3 Binder Holes */}
              <div className="absolute top-0 bottom-0 left-6 sm:left-8 w-[1.5px] bg-rose-400/45 pointer-events-none hidden sm:block" />
              <div aria-hidden="true" className="hidden sm:flex flex-col justify-between py-14 absolute left-2 inset-y-0 pointer-events-none">
                {[0, 1, 2].map((hole) => (
                  <div
                    key={hole}
                    className="w-3 h-3 rounded-full border border-[#d6cdc0] bg-[#ebe5d9] shadow-inner"
                  />
                ))}
              </div>

              <div className="space-y-4 sm:space-y-5 sm:pl-6 min-w-0">
                {/* Washi Tape Badge */}
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 px-3 py-1 max-w-full bg-amber-100/90 text-amber-900 border-y border-amber-300/60 shadow-xs text-[9.5px] sm:text-[11px] font-bold sm:rotate-[-1.5deg] tracking-wide font-mono uppercase rounded-lg">
                  <span>✦</span>
                  <span className="text-center">Your Everyday Digital Notebook</span>
                  <span>✦</span>
                </div>

                {/* Main Headline with Natural Highlighter */}
                <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-[42px] font-black font-display tracking-tight leading-[1.2] sm:leading-[1.15] text-[#1c1917] break-words">
                  One calm place for everything you{' '}
                  <span
                    className="inline px-1.5 xs:px-2 py-0.5 text-[#1c1917] font-black rounded-lg bg-[#fde047]/80"
                    style={{
                      boxDecorationBreak: 'clone',
                      WebkitBoxDecorationBreak: 'clone',
                      boxShadow: '0 2px 8px rgba(253, 224, 71, 0.3)',
                    }}
                  >
                    plan, note &amp; remember.
                  </span>
                </h1>

                {/* Plain Human Description */}
                <p className="text-xs xs:text-[13px] sm:text-sm md:text-base leading-relaxed text-[#57534e] max-w-xl">
                  Tired of bouncing between three different apps just to check your day? OneDesk puts your tasks, quick notes, calendar, break games, and friendly guide Odee together in one clean desk—styled like real paper or any color mood you pick.
                </p>

                {/* CTA Action Buttons */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 w-full max-w-md">
                  <button
                    type="button"
                    onClick={() => handleAction(user ? '/' : '/signup')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-black transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-md bg-[#1c1917] hover:bg-[#292524] text-[#fbf9f4] min-h-[44px] touch-manipulation"
                  >
                    <span>{user ? 'Open My OneDesk' : 'Start Your Notebook Free'}</span>
                    <ArrowRight size={14} className="text-amber-300" />
                  </button>

                  {!user && (
                    <button
                      type="button"
                      onClick={() => handleAction('/login')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-[#d6cdc0] text-xs sm:text-sm font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer bg-[#ede6d8]/60 hover:bg-[#ede6d8] text-[#44403c] min-h-[44px] touch-manipulation"
                    >
                      <span>Sign In</span>
                      <ChevronRight size={13} className="text-[#78716c]" />
                    </button>
                  )}
                </div>

                {/* Handwritten margin note & arrow */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <span className="font-handwriting text-lg xs:text-xl sm:text-2xl text-amber-800 sm:rotate-[-1.5deg]">
                    free to use · synced on phones &amp; laptops ✨
                  </span>
                  <svg width="24" height="20" viewBox="0 0 24 20" fill="none" className="stroke-amber-700 -rotate-12">
                    <path d="M2 10C8 6 14 6 21 11M21 11L16 7M21 11L18 16" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* Bottom Status & OneDesk Ink Stamp */}
              <div className="mt-5 pt-4 sm:pl-6 border-t border-[#e5ddcf]/60 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#78716c]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-mono font-semibold">Saved automatically everywhere</span>
                </div>

                {/* Ink Rubber Stamp */}
                <div className="border border-dashed border-rose-500/80 text-rose-600 font-mono text-[9px] sm:text-[10px] font-black px-2 py-0.5 rounded-lg rotate-[-2deg] tracking-wider uppercase select-none opacity-90">
                  ★ ONEDESK v4.12 ★
                </div>
              </div>
            </div>

            {/* ── Right Page: Interactive Notebook Deck with Tabs ─── */}
            <div
              className="lg:col-span-6 p-3.5 xs:p-5 sm:p-8 lg:pl-11 flex flex-col justify-between bg-[#fcfbf7] relative min-w-0"
              style={{
                backgroundImage: activeTab === 'funzone'
                  ? 'linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px)'
                  : 'repeating-linear-gradient(transparent, transparent 31px, rgba(148, 163, 184, 0.13) 32px)',
                backgroundSize: activeTab === 'funzone' ? '18px 18px' : 'auto',
              }}
            >
              <div className="min-w-0">
                {/* Notebook Index Tabs (protruding divider tabs) */}
                <div
                  ref={deckTabsRef}
                  className="relative flex items-end gap-1 xs:gap-1.5 sm:gap-2 mb-4 pt-1 border-b border-[#e5ddcf] overflow-x-auto no-scrollbar"
                >
                  <SlidingIndicator
                    containerRef={deckTabsRef}
                    activeKey={activeTab}
                    className="rounded-t-xl z-20"
                    style={{
                      background: 'transparent',
                      borderTop: `3px solid ${
                        activeTab === 'tasks'
                          ? '#d97706'
                          : activeTab === 'notes'
                          ? '#059669'
                          : activeTab === 'schedule'
                          ? '#0284c7'
                          : '#9333ea'
                      }`,
                    }}
                  />
                  {[
                    {
                      id: 'tasks',
                      label: 'Tasks',
                      icon: CheckSquare,
                      activeBg: 'bg-[#fef3c7]',
                      activeBorder: 'border-[#fde68a]',
                      activeText: 'text-[#92400e]',
                    },
                    {
                      id: 'notes',
                      label: 'Notes',
                      icon: FileText,
                      activeBg: 'bg-[#ecfdf5]',
                      activeBorder: 'border-[#a7f3d0]',
                      activeText: 'text-[#065f46]',
                    },
                    {
                      id: 'schedule',
                      label: 'Schedule',
                      icon: Calendar,
                      activeBg: 'bg-[#f0f9ff]',
                      activeBorder: 'border-[#bae6fd]',
                      activeText: 'text-[#075985]',
                    },
                    {
                      id: 'funzone',
                      label: 'Fun Zone',
                      icon: Gamepad2,
                      activeBg: 'bg-[#faf5ff]',
                      activeBorder: 'border-[#e9d5ff]',
                      activeText: 'text-[#6b21a8]',
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        data-slide-key={tab.id}
                        type="button"
                        onClick={() => handleTabClick(tab.id)}
                        className={`relative z-10 -mb-px flex-1 sm:flex-initial flex items-center justify-center gap-1 xs:gap-1.5 sm:gap-2 px-2 xs:px-3.5 sm:px-4 py-2 sm:py-2.5 min-h-[36px] rounded-t-xl text-[10.5px] xs:text-xs sm:text-[13px] font-bold border transition-colors duration-200 cursor-pointer touch-manipulation whitespace-nowrap ${active
                            ? `${tab.activeBg} ${tab.activeBorder} ${tab.activeText} border-b-transparent shadow-xs`
                            : 'bg-[#f0ebd8]/80 text-[#64748b] border-[#ded7cb] hover:bg-[#ede6d8] hover:text-[#1c1917]'
                          }`}
                      >
                        <Icon size={13} className="shrink-0 sm:w-3.5 sm:h-3.5" strokeWidth={2.2} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* ── Interactive Content Inside the Notebook Page ── */}
                <div className="min-h-[220px] sm:min-h-[250px] flex flex-col justify-between">
                  {/* TAB 1: Interactive Tasks Checklist */}
                  {activeTab === 'tasks' && (
                    <div className="space-y-2.5 animate-fade-in">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="font-mono text-xs font-bold text-[#44403c]">Today’s To-Do List</span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300/70 text-amber-900 font-bold">
                          {completedDemoCount}/{demoTasks.length} Done
                        </span>
                      </div>

                      {demoTasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => toggleDemoTask(task.id)}
                          className="w-full text-left p-3 rounded-xl border border-[#dcd4c5] bg-[#faf7f0] flex items-center justify-between gap-2.5 cursor-pointer shadow-xs transition-all hover:border-[#a8a29e] active:scale-[0.99] touch-manipulation"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                                task.done
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-[#a8a29e] bg-white'
                              }`}
                            >
                              {task.done && <Check size={11} strokeWidth={3} />}
                            </div>
                            <span
                              className={`text-xs sm:text-sm font-medium leading-snug break-words transition-all ${
                                task.done
                                  ? 'line-through text-[#a8a29e] decoration-rose-500 decoration-2'
                                  : 'text-[#1c1917]'
                              }`}
                            >
                              {task.text}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-lg border ${task.tagClass}`}
                          >
                            {task.tag}
                          </span>
                        </button>
                      ))}

                      <NotebookWatermark subtitle="tap any item above to check it off ✦" />
                    </div>
                  )}

                  {/* TAB 2: Yellow Legal Pad Note */}
                  {activeTab === 'notes' && (
                    <div className="animate-fade-in space-y-3">
                      <div className="relative bg-[#fefce8] p-3.5 xs:p-4 rounded-2xl border border-amber-200/80 shadow-xs space-y-2">
                        {/* Silver Paperclip */}
                        <div className="absolute -top-2.5 right-4 w-3.5 h-6 border-2 border-stone-400 rounded-full rotate-12 shadow-2xs" />

                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-amber-950 font-display">Weekend Errands &amp; Ideas</span>
                          <span className="text-[10px] font-mono text-amber-800/70">saved just now</span>
                        </div>
                        <p className="text-xs sm:text-[13px] leading-relaxed text-amber-900 font-editorial">
                          &ldquo;Jot thoughts fast, type <code className="px-1 py-0.5 rounded bg-amber-200/60 text-[11px]">- [ ]</code> for real checkboxes right on your card, and pin your important notes on top.&rdquo;
                        </p>
                        <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                          <span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-amber-200/80 text-amber-900 border border-amber-300">#weekend</span>
                          <span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-amber-200/80 text-amber-900 border border-amber-300">#checklist</span>
                          <span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-emerald-200/80 text-emerald-900 border border-emerald-300">#pinned</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-[#e5ddcf] bg-[#faf7f0] flex flex-col xs:flex-row items-start xs:items-center justify-between gap-1 text-xs text-[#57534e]">
                        <span className="font-handwriting text-base xs:text-lg text-emerald-800">✏️ autosaves cleanly as you type</span>
                        <span className="font-mono text-[9px] xs:text-[10px] font-bold text-[#1c1917] shrink-0">1-Tap Templates</span>
                      </div>

                      <NotebookWatermark subtitle="all your quick notes in one place ✦" />
                    </div>
                  )}

                  {/* TAB 3: Daily Agenda & Mini Strip */}
                  {activeTab === 'schedule' && (
                    <div className="animate-fade-in space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-bold font-mono text-[#44403c]">Today’s Plans</span>
                        <span className="text-[10px] font-mono text-sky-800 bg-sky-100 border border-sky-300 px-2 py-0.5 rounded-lg font-bold">2 Events</span>
                      </div>

                      {/* Mini Week Strip Preview (matches Calendar Strip view) */}
                      <div className="grid grid-cols-7 gap-1 p-1.5 rounded-xl border border-[#e5ddcf] bg-[#faf7f0] text-center font-mono text-[10px]">
                        {[
                          { d: 'M', n: 9 },
                          { d: 'T', n: 10 },
                          { d: 'W', n: 11 },
                          { d: 'T', n: 12, today: true },
                          { d: 'F', n: 13 },
                          { d: 'S', n: 14 },
                          { d: 'S', n: 15 },
                        ].map((cell, idx) => (
                          <div
                            key={idx}
                            className={`py-1 rounded-lg ${
                              cell.today
                                ? 'bg-[#fde047]/80 text-[#1c1917] font-black border border-amber-400/60'
                                : 'text-[#78716c]'
                            }`}
                          >
                            <div className="text-[8px] opacity-75">{cell.d}</div>
                            <div>{cell.n}</div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <div className="p-2.5 rounded-xl border border-sky-300 bg-sky-50/80 flex items-center gap-2.5 shadow-xs">
                          <Clock size={14} className="text-sky-700 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-sky-950 leading-snug break-words">Study Sync with Team</p>
                            <p className="text-[10px] text-sky-800 leading-snug break-words font-mono">10:00 AM – 11:30 AM · Online</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/80 flex items-center gap-2.5 shadow-xs">
                          <Clock size={14} className="text-emerald-700 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-emerald-950 leading-snug break-words">Evening Walk &amp; Weekly Wrap-Up</p>
                            <p className="text-[10px] text-emerald-800 leading-snug break-words font-mono">05:30 PM – 06:15 PM · Personal</p>
                          </div>
                        </div>
                      </div>

                      <NotebookWatermark subtitle="day, week, month & strip views ✦" />
                    </div>
                  )}

                  {/* TAB 4: Graph Paper Break Arcade */}
                  {activeTab === 'funzone' && (
                    <div className="animate-fade-in text-center py-1.5 space-y-2.5">
                      <div className="w-11 h-11 rounded-2xl mx-auto border-2 border-purple-400 bg-purple-100/90 flex items-center justify-center text-purple-900 shadow-xs">
                        <Gamepad2 size={22} />
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-[#1c1917]">3 Quick Games Inside Fun Zone</h4>
                      <p className="text-[11px] sm:text-xs text-[#57534e] max-w-xs mx-auto leading-relaxed">
                        Take a 5-minute breather between tasks without opening another app—right inside OneDesk.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {['Zen Bubble Pop', 'One-Stroke Path', 'Echo Grid'].map((g) => (
                          <span
                            key={g}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border border-purple-300 bg-purple-100 text-purple-900 font-mono"
                          >
                            <Star size={10} className="fill-purple-600 text-purple-600 shrink-0" />
                            <span>{g}</span>
                          </span>
                        ))}
                      </div>

                      <NotebookWatermark subtitle="take a breather, then jump back in ✦" />
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Notebook Tear-Off Perforation & Link */}
              <div className="pt-3 border-t-2 border-dashed border-[#ded5c6] mt-4 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-[#78716c]">
                <span className="font-mono">Tap any tab or checkbox above</span>
                <Link
                  to={user ? '/' : '/signup'}
                  onClick={() => playChime && playChime('pop')}
                  className="font-bold inline-flex items-center gap-1 min-h-[36px] text-[#1c1917] hover:text-amber-800 hover:underline touch-manipulation shrink-0"
                >
                  <span>Try full workspace</span>
                  <ArrowRight size={11} className="text-amber-700 shrink-0" />
                </Link>
              </div>
            </div>

          </div>
        </div>

        {/* ── Taped Desk Sticky Notes (OneDesk Highlights in Plain Words) ── */}
        <section aria-label="What is inside OneDesk" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 pt-1">
          {DESK_STICKY_NOTES.map((note) => {
            const Icon = note.icon;
            return (
              <div
                key={note.title}
                className={`relative rounded-2xl border p-4 pt-5 shadow-sm transition-transform duration-200 hover:rotate-0 hover:-translate-y-0.5 ${note.tilt}`}
                style={{
                  background: note.bg,
                  borderColor: note.border,
                }}
              >
                {/* Translucent Masking Tape Piece */}
                <div
                  aria-hidden="true"
                  className="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3.5 rounded-sm rotate-[-2deg] pointer-events-none"
                  style={{
                    background: note.tape,
                    boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                  }}
                />
                <div className="flex items-start gap-2.5">
                  <div className={`w-7 h-7 rounded-xl bg-white/80 border border-black/10 flex items-center justify-center shrink-0 mt-0.5 ${note.accentText}`}>
                    <Icon size={14} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className={`text-xs sm:text-[13px] font-extrabold font-display leading-snug break-words ${note.accentText}`}>
                      {note.title}
                    </h3>
                    <p className="text-[11px] leading-relaxed text-[#44403c] break-words">
                      {note.body}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </main>

      {/* ── Notebook Footer ───────────────────────────────────── */}
      <footer className="relative z-30 w-full max-w-7xl mx-auto px-2.5 xs:px-4 sm:px-6 lg:px-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4 pt-1 sm:pt-0">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-2 sm:py-2.5 rounded-3xl border border-[#dcd4c5] text-[10px] sm:text-[11px] backdrop-blur-md bg-[#faf7f0]/80 text-[#78716c] text-center sm:text-left shadow-xs">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-1.5 gap-y-0.5 sm:gap-2">
            <span>© 2026 OneDesk</span>
            <span>·</span>
            <span>Built to keep your day simple and calm</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:gap-4 font-medium">
            <Link to="/login" className="hover:text-[#1c1917] hover:underline transition-colors touch-manipulation min-h-[36px] inline-flex items-center px-1" onClick={() => playChime && playChime('pop')}>
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-[#1c1917] hover:underline transition-colors touch-manipulation min-h-[36px] inline-flex items-center px-1" onClick={() => playChime && playChime('pop')}>
              Create Account
            </Link>
            <span className="hidden sm:inline">·</span>
            <span className="text-emerald-700 font-mono font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              Online &amp; ready
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
