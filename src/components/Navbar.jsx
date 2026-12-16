import { useMemo, useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Menu, LogOut, User as UserIcon, Plus, CheckSquare, FileText, CalendarPlus, X, Sparkles, ArrowRight, Settings as SettingsIcon, Palette, Key, Database, Bell as BellIcon, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import LogoutConfirmModal from './LogoutConfirmModal';

/* ── Static searchable settings registry ─────────────────── */
const SETTINGS_ITEMS = [
  {
    id: 'profile',
    label: 'Profile & Account',
    description: 'Edit your display name, avatar, email address',
    keywords: ['profile', 'name', 'avatar', 'photo', 'picture', 'account', 'user', 'display'],
    icon: UserIcon,
    path: '/settings',
    color: '#818cf8',
  },
  {
    id: 'password',
    label: 'Change Password',
    description: 'Update your password and security settings',
    keywords: ['password', 'security', 'login', 'change password', 'reset', 'credentials', 'auth'],
    icon: Key,
    path: '/settings',
    action: 'openPasswordModal',
    color: '#f59e0b',
  },
  {
    id: 'appearance',
    label: 'Appearance & Themes',
    description: 'Switch themes, notebook styles, dark mode, canvas waves',
    keywords: ['theme', 'dark', 'light', 'appearance', 'color', 'notebook', 'style', 'palette', 'mode', 'background', 'wave'],
    icon: Palette,
    path: '/settings/appearance',
    color: '#34d399',
  },
  {
    id: 'notifications',
    label: 'Notifications & Alerts',
    description: 'Desktop reminder alerts and deadline notifications',
    keywords: ['notification', 'alert', 'reminder', 'deadline', 'bell', 'push', 'desktop'],
    icon: BellIcon,
    path: '/settings',
    color: '#f472b6',
  },
  {
    id: 'data',
    label: 'Data & Backups',
    description: 'Export, import or restore your workspace data',
    keywords: ['data', 'backup', 'export', 'import', 'restore', 'download', 'json', 'sync'],
    icon: Database,
    path: '/settings',
    color: '#60a5fa',
  },
  {
    id: 'danger',
    label: 'Delete Account',
    description: 'Permanently delete your account and all data',
    keywords: ['delete', 'account', 'remove', 'danger', 'terminate', 'deactivate', 'wipe'],
    icon: Trash2,
    path: '/settings',
    color: '#f87171',
  },
];

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth();
  const { notes, tasks, events } = useData();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const boxRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const quickAddRef = useRef(null);
  const inputRef = useRef(null);

  function handleLogout() {
    setProfileOpen(false);
    setLogoutConfirmOpen(true);
  }

  useEffect(() => {
    function onClickAway(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setShowResults(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (quickAddRef.current && !quickAddRef.current.contains(e.target)) {
        setQuickAddOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickAway);
    return () => document.removeEventListener('mousedown', onClickAway);
  }, []);

  // Keyboard shortcut Ctrl+K or / to focus search
  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setShowResults(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const results = useMemo(() => {
    if (!query.trim()) return { notes: [], tasks: [], events: [], settings: [] };
    const q = query.toLowerCase();
    return {
      notes: notes.filter((n) => n.title.toLowerCase().includes(q) || n.description?.toLowerCase().includes(q)),
      tasks: tasks.filter((t) => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)),
      events: events.filter((e) => e.title.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q)),
      settings: SETTINGS_ITEMS.filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.keywords.some((k) => k.includes(q))
      ),
    };
  }, [query, notes, tasks, events]);

  const dueSoon = tasks.filter(
    (t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) <= new Date(Date.now() + 86400000)
  );

  const initials = (user?.name || user?.email || 'U').trim()[0]?.toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-stone-200/80 dark:border-stone-800/80 bg-[#fafaf9]/90 dark:bg-[#121211]/90 backdrop-blur-md px-4 md:px-6 py-2.5">
      <div className="flex items-center gap-3 flex-1 max-w-lg" ref={boxRef}>
        <button className="md:hidden text-stone-500 hover:text-stone-800 dark:hover:text-white" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={18} />
        </button>

        <div className="relative flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowResults(true);
            }}
            onFocus={() => setShowResults(true)}
            placeholder="Search anything… (Ctrl+K)"
            className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1c1c1a] py-1.5 pl-8 pr-8 text-xs outline-none transition-all placeholder:text-stone-400 focus:border-stone-400 dark:focus:border-stone-600 focus:ring-1 focus:ring-stone-400"
          />
          {query && (
            <button
              onClick={() => { setQuery(''); setShowResults(false); }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
            >
              <X size={13} />
            </button>
          )}

          {showResults && query.trim() && (
            <div className="absolute mt-1.5 w-full rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1c1c1a] shadow-xl p-3 space-y-3 animate-fade-up z-50 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {results.settings.length > 0 && (
                <SettingsSearchGroup
                  items={results.settings}
                  onSelect={(item) => {
                    setShowResults(false);
                    setQuery('');
                    navigate(item.path);
                  }}
                />
              )}
              <SearchGroup
                label="Tasks"
                count={results.tasks.length}
                items={results.tasks.map((t) => t.title)}
                onSee={() => { setShowResults(false); navigate('/tasks'); }}
              />
              <SearchGroup
                label="Notes"
                count={results.notes.length}
                items={results.notes.map((n) => n.title)}
                onSee={() => { setShowResults(false); navigate('/notes'); }}
              />
              <SearchGroup
                label="Schedule"
                count={results.events.length}
                items={results.events.map((e) => e.title)}
                onSee={() => { setShowResults(false); navigate('/calendar'); }}
              />
              {results.notes.length + results.tasks.length + results.events.length + results.settings.length === 0 && (
                <p className="text-xs text-stone-400 py-1">No matches for &ldquo;{query}&rdquo;.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Quick Add Button */}
        <div className="relative" ref={quickAddRef}>
          <button
            type="button"
            onClick={() => {
              setQuickAddOpen((v) => !v);
              setNotifOpen(false);
              setProfileOpen(false);
            }}
            className="h-[34px] w-[34px] rounded-full flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 text-white"
            style={{
              background: 'var(--accent-gradient)',
              boxShadow: quickAddOpen ? '0 0 20px var(--accent-glow)' : '0 2px 14px var(--accent-glow)',
            }}
            aria-label="Quick Create"
            title="Quick Create"
          >
            <Plus
              size={17}
              strokeWidth={2.4}
              style={{
                transition: 'transform 0.28s cubic-bezier(0.34, 1.45, 0.64, 1)',
                transform: quickAddOpen ? 'rotate(45deg)' : 'rotate(0deg)',
              }}
            />
          </button>

          {quickAddOpen && (
            <div
              className="absolute right-0 mt-3 w-80 rounded-3xl border shadow-2xl p-3.5 space-y-2.5 animate-menu-pop z-50 overflow-hidden"
              style={{
                background: 'var(--bg-card)',
                borderColor: 'var(--border-card)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                boxShadow: '0 24px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.12)',
              }}
            >
              <div className="flex items-center justify-between px-1 pt-0.5">
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-indigo-400 border border-indigo-500/25 bg-indigo-500/10">
                  <Sparkles size={11} className="animate-pulse text-indigo-400" />
                  <span>Quick Create</span>
                </div>
                <span
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded-lg border"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                >
                  ESC
                </span>
              </div>
              <p className="text-[11px] font-medium px-1 -mt-1" style={{ color: 'var(--text-muted)' }}>
                Capture actionable items & notes instantly
              </p>
              <div className="space-y-1.5">
                {[
                  {
                    title: 'New Task',
                    subtitle: 'Action item with priority & due date',
                    to: '/tasks',
                    icon: CheckSquare,
                    color: 'var(--accent-color)',
                    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.22), rgba(139,92,246,0.12))',
                    border: 'rgba(99,102,241,0.3)',
                    glow: 'rgba(99,102,241,0.25)',
                  },
                  {
                    title: 'Quick Note',
                    subtitle: 'Capture ideas, drafts & markdown',
                    to: '/notes',
                    icon: FileText,
                    color: '#34d399',
                    gradient: 'linear-gradient(135deg, rgba(52,211,153,0.22), rgba(16,185,129,0.12))',
                    border: 'rgba(52,211,153,0.3)',
                    glow: 'rgba(52,211,153,0.25)',
                  },
                  {
                    title: 'Schedule Event',
                    subtitle: 'Block calendar meeting or milestone',
                    to: '/calendar',
                    icon: CalendarPlus,
                    color: '#fbbf24',
                    gradient: 'linear-gradient(135deg, rgba(251,191,36,0.22), rgba(245,158,11,0.12))',
                    border: 'rgba(251,191,36,0.3)',
                    glow: 'rgba(251,191,36,0.25)',
                  },
                ].map((action) => (
                  <button
                    key={action.to}
                    onClick={() => { setQuickAddOpen(false); navigate(action.to); }}
                    className="w-full flex items-center justify-between p-2.5 rounded-2xl border transition-all duration-200 text-left group hover:scale-[1.015] active:scale-[0.98]"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = action.border;
                      e.currentTarget.style.boxShadow = `0 4px 18px ${action.glow}`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-subtle)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-110"
                        style={{
                          background: action.gradient,
                          borderColor: action.border,
                          color: action.color,
                        }}
                      >
                        <action.icon size={17} strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                          {action.title}
                        </div>
                        <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                          {action.subtitle}
                        </div>
                      </div>
                    </div>
                    <div
                      className="h-6 w-6 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 opacity-60 group-hover:opacity-100"
                      style={{ color: action.color }}
                    >
                      <ArrowRight size={13} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
              setQuickAddOpen(false);
            }}
            className="relative rounded-lg p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={17} />
            {dueSoon.length > 0 && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white dark:ring-stone-900" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1c1c1a] shadow-xl p-3 animate-fade-up z-50">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-stone-900 dark:text-white">Deadlines</p>
                {dueSoon.length > 0 && (
                  <span className="text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded border border-rose-200/50 dark:border-rose-900/30">
                    {dueSoon.length} due
                  </span>
                )}
              </div>
              {dueSoon.length === 0 ? (
                <p className="text-xs text-stone-400 py-2 text-center">All caught up.</p>
              ) : (
                <ul className="space-y-1.5 max-h-56 overflow-y-auto custom-scrollbar">
                  {dueSoon.slice(0, 5).map((t) => (
                    <li key={t.id} className="text-xs p-1.5 rounded-lg hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer" onClick={() => { setNotifOpen(false); navigate('/tasks'); }}>
                      <span className="font-medium block text-stone-800 dark:text-stone-200 truncate">{t.title}</span>
                      <span className="block text-[10px] text-stone-400 font-mono">Due {t.dueDate}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
              setQuickAddOpen(false);
            }}
            className="flex items-center justify-center rounded-full p-1 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            title={user?.name || 'Account'}
            aria-label="Account profile"
          >
            <div className="grid h-7 w-7 place-items-center rounded-full bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-[11px] font-bold">
              {initials || <UserIcon size={13} />}
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1c1c1a] shadow-xl p-2 space-y-0.5 animate-fade-up z-50">
              <div className="px-2.5 py-1.5 border-b border-stone-100 dark:border-stone-800 mb-1">
                <p className="text-xs font-semibold text-stone-900 dark:text-white truncate">{user?.name}</p>
                <p className="text-[10px] text-stone-400 truncate font-mono">{user?.email}</p>
              </div>
              <button
                onClick={() => { setProfileOpen(false); navigate('/settings'); }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <UserIcon size={13} /> Account
              </button>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <LogOut size={13} /> Log out
              </button>
            </div>
          )}
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
      />
    </header>
  );
}

function SearchGroup({ label, count, items, onSee }) {
  if (count === 0) return null;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {label} ({count})
        </p>
        <button onClick={onSee} className="text-[11px] font-semibold text-stone-900 dark:text-stone-100 hover:underline">
          View all
        </button>
      </div>
      <ul className="space-y-1">
        {items.slice(0, 3).map((t, i) => (
          <li
            key={i}
            onClick={onSee}
            className="truncate text-xs text-slate-700 dark:text-slate-300 py-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SettingsSearchGroup({ items, onSelect }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <SettingsIcon size={11} className="text-stone-400" />
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Settings ({items.length})
        </p>
      </div>
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.id}
              onClick={() => onSelect(item)}
              className="flex items-center gap-2.5 text-xs py-1.5 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer group transition-colors"
            >
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border"
                style={{
                  background: `${item.color}18`,
                  borderColor: `${item.color}35`,
                  color: item.color,
                }}
              >
                <Icon size={12} strokeWidth={2.3} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-stone-800 dark:text-stone-200 truncate">{item.label}</div>
                <div className="text-[10px] text-stone-400 truncate">{item.description}</div>
              </div>
              <ArrowRight size={11} className="text-stone-300 group-hover:text-stone-500 shrink-0 transition-colors" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
