import { useRef, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Trash2,
  LogOut,
  Palette,
  Check,
  Sparkles,
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Key,
  Bell,
  Info,
  ChevronRight,
  Pencil,
  Clock,
  MessageSquare,
  MessageSquareHeart,
  ExternalLink,
  X,
  Download,
  Smartphone,
  MoreVertical,
} from 'lucide-react';
import { useTheme, THEMES } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { OdeeAvatar } from '../components/OdeeBuddy';
import { getOdeeTheme } from '../utils/odeeThemes';
import Toggle from '../components/Toggle';
import Modal from '../components/Modal';
import ProfileEditModal from '../components/ProfileEditModal';
import LogoutConfirmModal from '../components/LogoutConfirmModal';
import {
  getInstallSnapshot,
  subscribeInstallState,
  triggerAppInstall,
} from '../utils/pwaInstall';

// User Feedback Google Form URL (Provide link to embed)
const GOOGLE_FORM_URL = "https://forms.gle/SBwAELPdwsbXjFpk8";

/* ─── Clean UI Card & Row Primitives ──────────────────────── */

function SettingCard({ icon, title, description, action, children, className = '' }) {
  return (
    <div
      className={`rounded-3xl border p-4 sm:p-6 md:p-7 backdrop-blur-2xl transition-all duration-200 relative overflow-hidden shadow-sm ${className}`}
      style={{
        background: 'var(--bg-card)',
        borderColor: 'var(--border-card)',
      }}
    >
      {/* Top subtle hairline highlight */}
      <div
        className="absolute top-0 inset-x-6 sm:inset-x-8 h-px pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)',
        }}
      />
      {(title || icon) && (
        <SectionHeader icon={icon} title={title} description={description} action={action} />
      )}
      {children}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, description, action }) {
  return (
    <div className="flex items-start justify-between gap-2.5 sm:gap-3 mb-3.5 sm:mb-5">
      <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
        {Icon && (
          <div
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 shadow-xs"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-color)',
            }}
          >
            <Icon size={16} strokeWidth={2.2} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-sm sm:text-base md:text-lg font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h2>
          {description && (
            <p className="text-[11px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {description}
            </p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function SettingRow({ icon: Icon, label, description, children, onClick, danger = false }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`group flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4 p-3 sm:p-4 min-h-[44px] rounded-2xl border transition-all duration-150 ${onClick ? 'cursor-pointer hover:border-[var(--accent-color)] active:scale-[0.99] select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]' : ''
        }`}
      style={{
        background: danger ? 'rgba(244,63,94,0.05)' : 'var(--bg-surface)',
        borderColor: danger ? 'rgba(244,63,94,0.22)' : 'var(--border-subtle)',
      }}
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0 pr-1">
        {Icon && (
          <div
            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${danger ? 'text-rose-600 dark:text-rose-400' : ''}`}
            style={{
              background: danger ? 'rgba(244,63,94,0.1)' : 'var(--bg-card-solid)',
              borderColor: danger ? 'rgba(244,63,94,0.3)' : 'var(--border-subtle)',
              color: danger ? undefined : 'var(--accent-color)',
            }}
          >
            <Icon size={14} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p
            className={`text-xs sm:text-sm font-semibold leading-snug break-words ${danger ? 'text-rose-600 dark:text-rose-400' : ''}`}
            style={{ color: danger ? undefined : 'var(--text-primary)' }}
          >
            {label}
          </p>
          {description && (
            <p className="text-[10px] sm:text-xs mt-0.5 leading-relaxed break-words" style={{ color: 'var(--text-muted)' }}>
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="shrink-0 flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">{children}</div>
    </div>
  );
}

/* ─── Main Settings Component ─────────────────────────────── */

export default function Settings() {
  const { theme } = useTheme();
  const { user, verifyPassword, deleteAccount, changePassword } = useAuth();
  const { tasks, notes, events, clearAll } = useData();
  const {
    settings,
    updateSetting,
    playChime,
    sendPushNotification,
    requestNotificationPermission,
  } = useSettings();
  const navigate = useNavigate();
  const modalTimerRef = useRef(null);
  const pwTimerRef = useRef(null);
  const testTimerRef = useRef(null);
  const clearToastTimerRef = useRef(null);

  // Edit Profile & Logout Confirm States
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  // Clear Workspace Modal & Toast States
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearPassword, setClearPassword] = useState('');
  const [showClearPassword, setShowClearPassword] = useState(false);
  const [clearError, setClearError] = useState('');
  const [clearing, setClearing] = useState(false);
  const [workspaceToast, setWorkspaceToast] = useState(null);

  // Test Alert state
  const [testSent, setTestSent] = useState(false);

  // Delete Account States
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [requirePassword, setRequirePassword] = useState(false);

  // Change Password States
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Latest Updates & App Install States
  const [changelogModalOpen, setChangelogModalOpen] = useState(false);
  const [installState, setInstallState] = useState(() => getInstallSnapshot());
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [installingApp, setInstallingApp] = useState(false);

  const currentBuddyName = (settings?.odeeName || '').trim() || 'Odee';
  const currentBuddyTheme = getOdeeTheme(settings?.odeeTheme || 'sky-mint');

  const location = useLocation();

  useEffect(() => {
    const unsubscribe = subscribeInstallState(setInstallState);
    return () => {
      unsubscribe();
      clearTimeout(modalTimerRef.current);
      clearTimeout(pwTimerRef.current);
      clearTimeout(testTimerRef.current);
      clearTimeout(clearToastTimerRef.current);
    };
  }, []);

  // Auto-open modal when navigated from global search with state
  useEffect(() => {
    const modal = location.state?.openModal;
    if (!modal) return;
    // Clear route state safely via React Router
    navigate('/settings', { replace: true, state: {} });
    clearTimeout(modalTimerRef.current);
    modalTimerRef.current = setTimeout(() => {
      if (modal === 'editProfile') {
        handleOpenEditProfile();
      } else if (modal === 'changePassword') {
        setPasswordError('');
        setPasswordSuccess(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPasswordModalOpen(true);
      } else if (modal === 'changelog') {
        setChangelogModalOpen(true);
      } else if (modal === 'clearWorkspace') {
        setClearError('');
        setClearPassword('');
        setShowClearPassword(false);
        setClearModalOpen(true);
      } else if (modal === 'deleteAccount') {
        setDeleteError('');
        setDeletePassword('');
        setRequirePassword(false);
        setDeleteModalOpen(true);
      }
    }, 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  async function handleInstallApp() {
    if (playChime) playChime('pop');
    if (installState.canPrompt) {
      setInstallingApp(true);
      try {
        const outcome = await triggerAppInstall();
        if (outcome === 'accepted') {
          if (playChime) playChime('success');
          setInstallGuideOpen(false);
          clearTimeout(clearToastTimerRef.current);
          setWorkspaceToast({
            id: Date.now(),
            message: 'OneDesk app installed! Launch it anytime from your home screen.',
          });
          clearToastTimerRef.current = setTimeout(() => setWorkspaceToast(null), 4500);
          return;
        }
        if (outcome === 'unavailable') {
          setInstallGuideOpen(true);
        }
      } finally {
        setInstallingApp(false);
      }
    } else {
      setInstallGuideOpen(true);
    }
  }

  function handleOpenEditProfile() {
    setEditProfileOpen(true);
  }

  async function handleClearWorkspace(e) {
    if (e) e.preventDefault();
    setClearing(true);
    setClearError('');

    try {
      const authRes = await verifyPassword(clearPassword);
      if (!authRes.success) {
        setClearError(authRes.error || 'Password verification failed. Please try again.');
        setClearing(false);
        return;
      }

      await clearAll();
      if (playChime) playChime('pop');
      setClearModalOpen(false);
      setClearPassword('');
      setShowClearPassword(false);
      setClearing(false);

      clearTimeout(clearToastTimerRef.current);
      setWorkspaceToast({
        id: Date.now(),
        message: 'Workspace cleared — all tasks, notes, and events were removed.',
      });
      clearToastTimerRef.current = setTimeout(() => {
        setWorkspaceToast(null);
      }, 4500);
    } catch (err) {
      setClearError(err.message || 'Could not clear workspace. Please try again.');
      setClearing(false);
    }
  }

  async function handleDeleteAccount(e) {
    if (e) e.preventDefault();
    setDeleting(true);
    setDeleteError('');

    try {
      const res = await deleteAccount(deletePassword, clearAll);
      if (!res.success) {
        if (res.requiresPassword) {
          setRequirePassword(true);
        }
        setDeleteError(res.error || 'Failed to delete account. Please try again.');
        setDeleting(false);
        return;
      }

      localStorage.removeItem('lifeos_dashboard_scratchpad');
      localStorage.removeItem('onedesk_settings');

      if (playChime) playChime('pop');
      setDeleteModalOpen(false);
      navigate('/');
    } catch (err) {
      setDeleteError(err.message || 'An unexpected error occurred while deleting account.');
      setDeleting(false);
    }
  }

  async function handleChangePassword(e) {
    if (e) e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('New password cannot be the same as your current password.');
      return;
    }

    setPasswordLoading(true);
    const res = await changePassword({ currentPassword, newPassword });
    setPasswordLoading(false);

    if (!res.success) {
      setPasswordError(res.error || 'Failed to update password. Please check your current password.');
      return;
    }

    setPasswordSuccess(true);
    if (playChime) playChime('success');
    clearTimeout(pwTimerRef.current);
    pwTimerRef.current = setTimeout(() => {
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(false);
    }, 1500);
  }

  const initials = (user?.name || user?.email || 'U').trim()[0]?.toUpperCase() || 'U';

  function handleLogout() {
    if (playChime) playChime('pop');
    setLogoutConfirmOpen(true);
  }

  return (
    <div className="animate-fade-up max-w-4xl mx-auto space-y-4 sm:space-y-6 pb-28 sm:pb-20 px-0 sm:px-2">

      {/* ── Page Header ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 sm:pt-2">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Settings
          </h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Manage your personal profile, workspace theme, notifications, and data.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-xl border text-xs font-semibold transition-all hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-400 active:scale-95 cursor-pointer shadow-xs"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <LogOut size={13} />
          <span>Sign Out</span>
        </button>
      </div>

      {/* ── 1. Profile Box (Non-changeable with Edit Icon) ─── */}
      <SettingCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5">
          {/* Avatar & User Details */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="relative shrink-0">
              <div
                className="w-12 h-12 sm:w-16 sm:h-16 md:w-18 md:h-18 rounded-2xl flex items-center justify-center text-white text-base sm:text-xl md:text-2xl font-bold shadow-md overflow-hidden border border-white/10"
                style={{
                  background: 'var(--accent-gradient)',
                }}
              >
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user?.name || 'User'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
            </div>

            {/* Non-changeable Name & Email */}
            <div className="min-w-0 flex-1">
              <h2
                className="text-sm sm:text-lg md:text-xl font-bold font-display tracking-tight leading-snug break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {user?.name || 'User'}
              </h2>
              <p
                className="text-xs sm:text-sm break-all leading-snug mt-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                {user?.email || 'No email associated'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium text-emerald-500 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Cloud Connected
                </span>
              </div>
            </div>
          </div>

          {/* Edit Icon / Button */}
          <div className="flex items-center gap-2 self-stretch sm:self-center shrink-0">
            <button
              type="button"
              onClick={handleOpenEditProfile}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all hover:border-[var(--accent-color)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shadow-xs"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              title="Edit profile name and picture"
            >
              <Pencil size={13} />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>

        {/* Password & Security Quick Link */}
        <div className="mt-4 pt-3.5 sm:mt-5 sm:pt-4 border-t border-[var(--border-subtle)] flex flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0" style={{ color: 'var(--text-muted)' }}>
            <Key size={13} className="shrink-0" />
            <span className="leading-snug break-words">Password &amp; Security</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPasswordError('');
              setPasswordSuccess(false);
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
              setPasswordModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold transition-all hover:border-[var(--accent-color)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-color)',
            }}
          >
            <Key size={11} />
            <span>Change password</span>
          </button>
        </div>
      </SettingCard>

      {/* ── 2. Appearance & Interaction (Dedicated Page Link for all screens) ── */}
      <SettingCard>
        <div
          data-odee-target="settings-themes-card"
          onClick={() => {
            if (playChime) playChime('pop');
            navigate('/settings/appearance');
          }}
          className="flex items-center justify-between gap-3 cursor-pointer select-none group active:scale-[0.99] transition-all p-0.5"
        >
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs transition-transform group-hover:scale-105"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-color)',
              }}
            >
              <Palette size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Appearance &amp; Interaction
                </h2>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  {THEMES.find((t) => t.id === theme)?.name || theme}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Workspace themes, notebook styles, ambient canvas waves &amp; tactile sensory feedback
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border border-white/20 shadow-xs"
              style={{
                background: THEMES.find((t) => t.id === theme)?.preview?.[2] || 'var(--accent-color)',
              }}
            />
            <ChevronRight size={17} className="transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--text-muted)' }} />
          </div>
        </div>
      </SettingCard>

      {/* ── 3. Odee Tutorial Buddy (Dedicated Page Link like Themes) ── */}
      <SettingCard>
        <div
          data-odee-target="settings-odee-card"
          role="button"
          tabIndex={0}
          onClick={() => {
            if (playChime) playChime('pop');
            navigate('/settings/odee');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (playChime) playChime('pop');
              navigate('/settings/odee');
            }
          }}
          className="flex items-center justify-between gap-3 cursor-pointer select-none group active:scale-[0.99] transition-all p-0.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
        >
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="shrink-0 transition-transform group-hover:scale-105">
              <OdeeAvatar
                mood={settings?.odeeRestingMood || 'happy'}
                size="sm"
                themeId={settings?.odeeTheme || 'sky-mint'}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {currentBuddyName} Tutorial Buddy
                </h2>
                <span
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-lg border"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: currentBuddyTheme.dotColor }}
                  />
                  {settings?.showOdee === false ? 'Hidden' : currentBuddyTheme.label}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Rename companion, bright light palettes, idle expression &amp; orb controls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-md border border-white/60 shadow-xs"
              style={{ background: currentBuddyTheme.gradient }}
            />
            <ChevronRight size={17} className="transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--text-muted)' }} />
          </div>
        </div>
      </SettingCard>

      {/* ── 4. Desktop Notifications & System Alerts ───────── */}
      <SettingCard>
        <SectionHeader
          icon={Bell}
          title="Notifications &amp; Alerts"
          description="Control desktop reminder alerts and deadlines for upcoming tasks."
        />

        <div className="space-y-3">
          {/* Desktop Deadline Reminders */}
          <SettingRow
            icon={Clock}
            label="Desktop Reminder Alerts"
            description="Browser desktop notifications for upcoming schedule events and task deadlines."
            onClick={async () => {
              if (!settings?.reminderAlerts) {
                await requestNotificationPermission();
              } else {
                updateSetting('reminderAlerts', false);
              }
            }}
          >
            <div className="flex flex-wrap items-center justify-end gap-2">
              {settings?.reminderAlerts && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const ok = sendPushNotification('OneDesk: Reminder Alert Test', {
                      body: 'Your desktop deadline notifications are active and working smoothly!',
                    });
                    if (ok) {
                      setTestSent(true);
                      clearTimeout(testTimerRef.current);
                      testTimerRef.current = setTimeout(() => setTestSent(false), 2500);
                    }
                  }}
                  className="px-2.5 py-1 min-h-[32px] text-[11px] font-bold rounded-lg border transition-all hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  {testSent ? '✓ Alert Sent' : 'Test Alert'}
                </button>
              )}
              <Toggle
                on={settings?.reminderAlerts}
                onToggle={async () => {
                  if (!settings?.reminderAlerts) {
                    await requestNotificationPermission();
                  } else {
                    updateSetting('reminderAlerts', false);
                  }
                }}
                label="Toggle desktop reminder alerts"
              />
            </div>
          </SettingRow>
        </div>
      </SettingCard>


      {/* ── Install OneDesk App (Mobile Chrome PWA) ────────── */}
      <SettingCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-color)',
              }}
            >
              <Smartphone size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Download OneDesk App
                </h2>
                {installState.isInstalled ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    <Check size={10} strokeWidth={3} /> Installed
                  </span>
                ) : (
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full font-bold border"
                    style={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-color)',
                    }}
                  >
                    Mobile Chrome
                  </span>
                )}
              </div>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {installState.isInstalled
                  ? 'Running in standalone app mode on your device.'
                  : 'Install OneDesk onto your Android phone or Chrome home screen for full-screen app access.'}
              </p>
            </div>
          </div>

          {!installState.isInstalled && (
            <button
              type="button"
              disabled={installingApp}
              onClick={handleInstallApp}
              className="btn-glass-primary rounded-2xl px-4 py-2.5 min-h-[40px] text-xs font-bold shadow-md active:scale-95 disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {installingApp ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Installing…</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span>{installState.canPrompt ? 'Install App' : 'Get Mobile App'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </SettingCard>

      {/* ── 5. App Info ────────────────────────────────────── */}
      <SettingCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-color)',
              }}
            >
              <Info size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  OneDesk
                </h2>
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-bold border"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  v4.12
                </span>
                <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                  Build #OD-4.12-3
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Last updated: <span className="font-medium" style={{ color: 'var(--text-primary)' }}>December 12, 2026</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (playChime) playChime('pop');
              setChangelogModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all hover:border-[var(--accent-color)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shadow-xs whitespace-nowrap self-start sm:self-auto"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Sparkles size={13} style={{ color: 'var(--accent-color)' }} />
            <span>Latest Updates</span>
          </button>
        </div>
      </SettingCard>
      {/* ── 5. User Feedback & Suggestions ─────────────────── */}
      <SettingCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-color)',
              }}
            >
              <MessageSquareHeart size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold font-display tracking-tight" style={{ color: 'var(--text-primary)' }}>
                User Feedback &amp; Suggestions
              </h2>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Help us improve OneDesk. Share your thoughts, report issues, or suggest new features.
              </p>
            </div>
          </div>

          <a
            href={GOOGLE_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playChime && playChime('pop')}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all hover:border-[var(--accent-color)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer shadow-xs whitespace-nowrap self-start sm:self-auto"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <MessageSquare size={13} style={{ color: 'var(--accent-color)' }} />
            <span>Share Feedback</span>
            <ExternalLink size={12} className="opacity-70" />
          </a>
        </div>
      </SettingCard>


      {/* ── 6. Danger Zone ─────────────────────────────────── */}
      <SettingCard
        icon={AlertTriangle}
        title="Danger Zone"
        description="Permanent and irreversible actions for your workspace."
      >
        <div className="space-y-2.5 sm:space-y-3">
          {/* Clear Workspace Data */}
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400"
                style={{
                  background: 'rgba(244,63,94,0.08)',
                  borderColor: 'rgba(244,63,94,0.2)',
                }}
              >
                <Trash2 size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Clear Workspace Data
                </p>
                <p className="text-[11px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Permanently deletes all tasks, notes, and calendar events.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (playChime) playChime('pop');
                setClearError('');
                setClearPassword('');
                setShowClearPassword(false);
                setClearModalOpen(true);
              }}
              className="w-full sm:w-auto px-3.5 py-2 min-h-[38px] rounded-xl border text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-white hover:bg-rose-600 transition-all active:scale-95 cursor-pointer shrink-0 text-center"
              style={{
                background: 'rgba(244,63,94,0.08)',
                borderColor: 'rgba(244,63,94,0.22)',
              }}
            >
              Clear Workspace
            </button>
          </div>

          {/* Delete Account */}
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400"
                style={{
                  background: 'rgba(244,63,94,0.08)',
                  borderColor: 'rgba(244,63,94,0.2)',
                }}
              >
                <AlertTriangle size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Delete Account Permanently
                </p>
                <p className="text-[11px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Completely removes your user profile, credentials, and cloud data.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setDeleteError('');
                setDeletePassword('');
                setRequirePassword(false);
                setDeleteModalOpen(true);
              }}
              className="w-full sm:w-auto px-3.5 py-2 min-h-[38px] rounded-xl border text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-white hover:bg-rose-600 transition-all active:scale-95 cursor-pointer shrink-0 text-center shadow-xs"
              style={{
                background: 'rgba(244,63,94,0.12)',
                borderColor: 'rgba(244,63,94,0.3)',
              }}
            >
              Delete Account
            </button>
          </div>
        </div>
      </SettingCard>

      {/* Footer Note */}
      <div className="text-center pt-2">
        <p className="text-[11px] font-semibold tracking-wider flex items-center justify-center gap-1" style={{ color: 'var(--text-muted)' }}>
          <span>ONEDESK | MADE BY{' '}
            <a
              href="https://www.linkedin.com/in/rishabhr15"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline transition-colors duration-150 inline-block font-bold"
              style={{ color: 'var(--accent-color)' }}
            >
              RISHABH
            </a>
          </span>
        </p>
      </div>

      {/* ── Edit Profile Menu (Name + PFP, Mobile Sheet & Desktop Modal) ── */}
      <ProfileEditModal
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
      />

      {/* ── Logout Confirmation Dialog ─────────────────────────── */}
      <LogoutConfirmModal
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
      />

      {/* ── Clear Workspace Confirmation Modal (Password Verified) ─ */}
      <Modal
        open={clearModalOpen}
        onClose={() => !clearing && setClearModalOpen(false)}
        title="Clear Workspace Data"
      >
        <div className="space-y-4 sm:space-y-5">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl border bg-rose-500/10 border-rose-500/25 text-rose-800 dark:text-rose-300">
            <AlertTriangle size={20} className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <div className="text-xs space-y-1.5 min-w-0">
              <p className="font-bold text-rose-900 dark:text-rose-200">
                This will permanently clear your workspace
              </p>
              <p className="opacity-90 leading-relaxed">
                Removing {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}, {notes.length} {notes.length === 1 ? 'note' : 'notes'}, and {events.length} {events.length === 1 ? 'event' : 'events'}. Your account, theme, and preferences will remain intact.
              </p>
            </div>
          </div>

          <form onSubmit={handleClearWorkspace} className="space-y-4">
            <div>
              <label
                className="block text-[11px] font-bold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Confirm with your password <span className="text-rose-600 dark:text-rose-400 font-bold">*</span>
              </label>
              <div className="relative">
                <input
                  type={showClearPassword ? 'text' : 'password'}
                  value={clearPassword}
                  onChange={(e) => {
                    setClearPassword(e.target.value);
                    setClearError('');
                  }}
                  placeholder="Enter your account password"
                  required
                  className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm outline-none border transition-all"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: clearError ? '#f43f5e' : 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                  autoFocus={typeof window !== 'undefined' && window.innerWidth >= 640}
                />
                <button
                  type="button"
                  onClick={() => setShowClearPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
                  tabIndex={-1}
                  aria-label="Toggle password visibility"
                >
                  {showClearPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <p className="text-[11px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
                Verifying account <strong className="break-all" style={{ color: 'var(--text-primary)' }}>{user?.email}</strong>
              </p>
            </div>

            {clearError && (
              <div className="p-3 rounded-xl border bg-rose-500/10 border-rose-500/25 text-xs text-rose-700 dark:text-rose-400 font-medium">
                {clearError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5 pt-1">
              <button
                type="button"
                disabled={clearing}
                onClick={() => setClearModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[42px] rounded-xl border text-xs font-semibold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={clearing}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {clearing ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Clearing…</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Clear Workspace</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* ── Delete Account Confirmation Modal ─────────────────── */}
      <Modal
        open={deleteModalOpen}
        onClose={() => !deleting && setDeleteModalOpen(false)}
        title="Delete Account"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3.5 p-3.5 rounded-2xl border bg-rose-500/10 border-rose-500/25 text-rose-800 dark:text-rose-300">
            <AlertTriangle size={20} className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-rose-900 dark:text-rose-200">Warning: This action is permanent and irreversible</p>
              <p className="opacity-90 leading-relaxed">
                Deleting your account will permanently wipe your credentials, tasks, notes, calendar events, and custom preferences. You will be logged out completely.
              </p>
            </div>
          </div>

          <form onSubmit={handleDeleteAccount} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Confirm with your password {requirePassword && <span className="text-rose-600 dark:text-rose-400 font-bold">*</span>}
              </label>
              <div className="relative">
                <input
                  type={showDeletePassword ? 'text' : 'password'}
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    setDeleteError('');
                  }}
                  placeholder="Enter your account password"
                  required={requirePassword}
                  className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-base sm:text-sm outline-none border transition-all"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: deleteError ? '#f43f5e' : 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                  autoFocus={typeof window !== 'undefined' && window.innerWidth >= 640}
                />
                <button
                  type="button"
                  onClick={() => setShowDeletePassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
                  tabIndex={-1}
                  aria-label="Toggle password visibility"
                >
                  {showDeletePassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <p className="text-[11px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
                Deleting account for <strong className="break-all" style={{ color: 'var(--text-primary)' }}>{user?.email}</strong>
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl border bg-rose-500/10 border-rose-500/25 text-xs text-rose-700 dark:text-rose-400 font-medium">
                {deleteError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[40px] rounded-xl border text-xs font-semibold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Deleting…</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* ── Change Password Modal ─────────────────────────────── */}
      <Modal
        open={passwordModalOpen}
        onClose={() => !passwordLoading && setPasswordModalOpen(false)}
        title="Change Password"
      >
        <div className="space-y-5">
          <form onSubmit={handleChangePassword} className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Current Password <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="Enter current password"
                  required
                  autoFocus={typeof window !== 'undefined' && window.innerWidth >= 640}
                  className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-base sm:text-sm outline-none border transition-all"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
                  tabIndex={-1}
                  aria-label="Toggle current password visibility"
                >
                  {showCurrentPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                New Password <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                  className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-base sm:text-sm outline-none border transition-all"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
                  tabIndex={-1}
                  aria-label="Toggle new password visibility"
                >
                  {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Confirm New Password <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="Re-enter new password"
                  required
                  className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-base sm:text-sm outline-none border transition-all"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
                  tabIndex={-1}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {passwordError && (
              <div className="p-3 rounded-xl border bg-rose-500/10 border-rose-500/25 text-xs text-rose-700 dark:text-rose-400 font-medium animate-fade-in">
                {passwordError}
              </div>
            )}

            {/* Success Message */}
            {passwordSuccess && (
              <div className="p-3 rounded-xl border bg-emerald-500/10 border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-2 animate-fade-in">
                <Check size={14} className="shrink-0" />
                <span>Password updated successfully!</span>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5 pt-2">
              <button
                type="button"
                disabled={passwordLoading}
                onClick={() => setPasswordModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[40px] rounded-xl border text-xs font-semibold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 cursor-pointer"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={passwordLoading || passwordSuccess}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
                style={{
                  background: 'var(--accent-gradient)',
                  color: 'var(--accent-on-primary, #ffffff)',
                  boxShadow: '0 4px 14px var(--accent-glow)',
                }}
              >
                {passwordLoading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Updating…</span>
                  </>
                ) : (
                  <>
                    <Key size={14} />
                    <span>Update Password</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* ── Latest Updates Modal ─────────────────────────────── */}
      <Modal
        open={changelogModalOpen}
        onClose={() => setChangelogModalOpen(false)}
        title="What's New in OneDesk"
        wide
      >
        <div className="space-y-3.5 min-w-0">
          {/* Header Banner */}
          <div
            className="p-3 sm:p-4 rounded-2xl border flex items-center justify-between gap-3 min-w-0"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Release v4.12
                </span>
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-bold border shrink-0"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent-color)',
                  }}
                >
                  Current
                </span>
              </div>
              <p className="text-[11px] mt-0.5 break-words" style={{ color: 'var(--text-muted)' }}>
                Released on December 12, 2026 • Build #OD-4.12-3
              </p>
            </div>
            <div
              className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-color)',
              }}
            >
              <Sparkles size={15} />
            </div>
          </div>

          {/* Changelog Highlights */}
          <div className="space-y-2 sm:space-y-2.5 min-w-0">
            {[
              {
                title: '🤖 Meet Odee, Your Workspace Buddy',
                desc: 'A friendly floating helper that welcomes you back (or greets you by name on day one), changes faces with soft sound chimes, tracks your cursor, and can be resized, renamed, or moved anywhere on screen. Just ask Odee to switch themes, add tasks, schedule events, or walk you through the whole app step by step.',
              },
              {
                title: '👆 Swipe to Move Around & Springy Tab Animations',
                desc: 'Switching tabs now glides with a smooth, bouncy pill animation. On phones, you can drag your finger straight across the bottom bar or swipe left and right on pages to move between Home, Tasks, Planner, and Notes—and swipe down to tuck Odee away.',
              },
              {
                title: '🎨 Bright Pastel Themes + Instant Dark Mode',
                desc: 'Seven bright color themes—Sky Mint, Peach Bloom, Cotton Candy, Sunny Citrus, Matcha Frost, Pearl Rose, and Aurora Ice—with a single Dark Mode toggle that transforms your active theme into its matching dark palette, alongside Midnight, Daylight, and Notebook Light.',
              },
              {
                title: '🎮 Fun Zone: Bubble Pop, One-Stroke & Echo Grid',
                desc: 'Three quick break-time games on their own clean pages: Zen Bubble Pop with a live stopwatch, One-Stroke Path single-line puzzles, and Echo Grid memory rounds—all saving your personal bests.',
              },
              {
                title: '🔍 Smarter Search, Split Top Bar & Cleaner Overlays',
                desc: 'Hit Ctrl+K (or tap Search) to jump straight to any task, note, theme, game, or setting. Turning off top-bar quotes in Settings splits the bar smoothly into two floating pills, and background blur behind pop-ups is now lighter and consistent everywhere.',
              },
              {
                title: '📅 Handy Planner & Refreshed Notes Page',
                desc: 'A cleaner Calendar built for both laptops and phones (keeping the calendar right at the top on mobile), rounded squircle buttons throughout, and a tidier Notes layout with quick starters and clickable checklist boxes.',
              },
              {
                title: '🛡️ Password Security & Full Data Control',
                desc: 'Sign in with email or Google, update or reset your password safely, back up and restore your workspace as a JSON file anytime, or permanently delete your account from Settings whenever you choose.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-3 sm:p-3.5 rounded-2xl border space-y-1 min-w-0"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: 'var(--accent-color)' }} />
                  <h3 className="text-xs sm:text-sm font-bold leading-snug break-words min-w-0" style={{ color: 'var(--text-primary)' }}>
                    {item.title}
                  </h3>
                </div>
                <p className="text-[11px] sm:text-xs pl-4 leading-relaxed break-words" style={{ color: 'var(--text-muted)' }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end pt-1">
            <button
              type="button"
              onClick={() => setChangelogModalOpen(false)}
              className="w-full sm:w-auto px-5 py-2 rounded-xl border text-xs font-semibold transition-all hover:brightness-110 active:scale-95 cursor-pointer shadow-xs text-center"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Mobile Chrome App Install Guide Modal ─────────────── */}
      <Modal
        open={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
        title="Download OneDesk App"
      >
        <div className="space-y-4">
          <div
            className="flex items-start gap-3 p-3.5 rounded-2xl border"
            style={{
              background: 'color-mix(in srgb, var(--accent-color) 8%, var(--bg-surface))',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                background: 'var(--bg-card-solid)',
                borderColor: 'var(--border-card)',
                color: 'var(--accent-color)',
              }}
            >
              <Smartphone size={17} />
            </div>
            <div className="text-xs space-y-1 min-w-0">
              <p className="font-bold" style={{ color: 'var(--text-primary)' }}>
                Install on Android Chrome in 3 quick taps
              </p>
              <p className="leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                OneDesk installs directly as a fast, full-screen web app — no app store download required.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {[
              {
                step: '1',
                title: 'Open the Chrome menu',
                desc: 'Tap the three-dot button (⋮) in the top-right corner of Mobile Chrome.',
                icon: MoreVertical,
              },
              {
                step: '2',
                title: 'Tap “Add to Home screen” or “Install app”',
                desc: 'Choose “Install app” (or “Add to Home screen” → “Install”) from the Chrome menu.',
                icon: Download,
              },
              {
                step: '3',
                title: 'Launch from your home screen',
                desc: 'OneDesk will appear alongside your apps and open in full screen without browser bars.',
                icon: Check,
              },
            ].map((item) => {
              const StepIcon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex items-start gap-3 p-3 rounded-2xl border"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <span
                    className="h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5"
                    style={{
                      background: 'var(--accent-gradient)',
                      color: 'var(--accent-on-primary, #ffffff)',
                    }}
                  >
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                      <span>{item.title}</span>
                      <StepIcon size={12} className="shrink-0 opacity-70" style={{ color: 'var(--accent-color)' }} />
                    </p>
                    <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {installState.isIos && (
            <div
              className="p-3 rounded-2xl border text-[11px] leading-relaxed"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>On iPhone / iPad Safari:</strong> Tap the{' '}
              <strong style={{ color: 'var(--text-primary)' }}>Share</strong> button at the bottom and choose{' '}
              <strong style={{ color: 'var(--text-primary)' }}>Add to Home Screen</strong>.
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 min-h-[40px] rounded-2xl border text-xs font-semibold transition-all hover:brightness-110 active:scale-95 cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              Got it
            </button>
            {installState.canPrompt && (
              <button
                type="button"
                disabled={installingApp}
                onClick={handleInstallApp}
                className="btn-glass-primary w-full sm:w-auto px-5 py-2.5 min-h-[40px] rounded-2xl text-xs font-bold shadow-md cursor-pointer"
              >
                <Download size={14} />
                <span>Install Now</span>
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* ── In-App Notification Toast after Workspace Clear ────── */}
      {workspaceToast && (
        <div
          key={workspaceToast.id}
          className="fixed bottom-24 md:bottom-8 inset-x-0 mx-auto w-fit max-w-[calc(100vw-24px)] z-[1300] animate-fade-in"
        >
          <div
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-3xl border shadow-2xl text-xs font-semibold"
            style={{
              background: 'var(--bg-card-solid)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
            }}
          >
            <span
              className="h-5 w-5 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: 'color-mix(in srgb, var(--accent-color) 16%, var(--bg-surface))',
                color: 'var(--accent-color)',
              }}
            >
              <Check size={12} strokeWidth={2.8} />
            </span>
            <span className="min-w-0 leading-snug">{workspaceToast.message}</span>
            <button
              type="button"
              onClick={() => setWorkspaceToast(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer shrink-0"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
