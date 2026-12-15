import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import Modal from './Modal';

export default function LogoutConfirmModal({ open, onClose }) {
  const { user, logout } = useAuth();
  const { playChime } = useSettings();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  if (!open) return null;

  const initials = (user?.name || user?.email || 'U').trim()[0]?.toUpperCase() || 'U';

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      if (playChime) playChime('pop');
      await logout();
      onClose?.();
      navigate('/', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !loggingOut && onClose?.()}
      title="Log out of OneDesk?"
    >
      <div className="space-y-4">
        {/* Account Preview Card */}
        <div
          className="flex items-center gap-3 p-3.5 rounded-2xl border"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div
            className="h-11 w-11 rounded-2xl grid place-items-center text-white text-sm font-black shrink-0 overflow-hidden shadow-sm"
            style={{ background: 'var(--accent-gradient)' }}
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user?.name || 'User'}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p
              className="text-sm font-bold truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {user?.name || 'User'}
            </p>
            <p
              className="text-xs truncate mt-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              {user?.email || 'Signed in account'}
            </p>
          </div>

          <div
            className="h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 text-rose-500 dark:text-rose-400"
            style={{
              background: 'rgba(244,63,94,0.1)',
              borderColor: 'rgba(244,63,94,0.24)',
            }}
          >
            <LogOut size={16} />
          </div>
        </div>

        {/* Friendly Reassurance Copy */}
        <div
          className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl border text-xs leading-relaxed"
          style={{
            background: 'color-mix(in srgb, var(--accent-color) 6%, var(--bg-surface))',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <ShieldCheck
            size={15}
            className="shrink-0 mt-0.5"
            style={{ color: 'var(--accent-color)' }}
          />
          <span>
            Your tasks, notes, and calendar events stay saved to your account. You can sign back in anytime.
          </span>
        </div>

        {/* Responsive Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5 pt-1">
          <button
            type="button"
            disabled={loggingOut}
            onClick={onClose}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 min-h-[42px] rounded-xl border text-xs font-semibold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 cursor-pointer"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            Stay signed in
          </button>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleConfirmLogout}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 transition-all shadow-md active:scale-95 disabled:opacity-60 cursor-pointer"
            style={{
              boxShadow: '0 6px 18px rgba(244,63,94,0.32)',
            }}
          >
            {loggingOut ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Signing out…</span>
              </>
            ) : (
              <>
                <LogOut size={14} />
                <span>Log out</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
