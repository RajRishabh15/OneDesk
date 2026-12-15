import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  Loader2,
  Lock,
  Mail,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import Modal from './Modal';
import SlidingIndicator from './SlidingHighlight';

const PRESET_AVATARS = [
  // Nature & Landscapes
  {
    id: 'nat1',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=200&auto=format&fit=crop&q=80',
    label: 'Mountain Peak',
  },
  {
    id: 'nat2',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=200&auto=format&fit=crop&q=80',
    label: 'Misty Pine Forest',
  },
  {
    id: 'nat3',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=200&auto=format&fit=crop&q=80',
    label: 'Ocean Waves',
  },
  {
    id: 'nat4',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=200&auto=format&fit=crop&q=80',
    label: 'Aurora Night Sky',
  },
  {
    id: 'nat5',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=200&auto=format&fit=crop&q=80',
    label: 'Alpine Lake',
  },
  {
    id: 'nat6',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=200&auto=format&fit=crop&q=80',
    label: 'Desert Dunes',
  },
  // Cars & Automotive
  {
    id: 'car1',
    category: 'Cars',
    url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=200&auto=format&fit=crop&q=80',
    label: 'Dark Porsche 911',
  },
  {
    id: 'car2',
    category: 'Cars',
    url: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=200&auto=format&fit=crop&q=80',
    label: 'Matte Supercar',
  },
  {
    id: 'car3',
    category: 'Cars',
    url: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=200&auto=format&fit=crop&q=80',
    label: 'Exotic Sportscar',
  },
  {
    id: 'car4',
    category: 'Cars',
    url: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=200&auto=format&fit=crop&q=80',
    label: 'Classic Blue Coupe',
  },
  {
    id: 'car5',
    category: 'Cars',
    url: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=200&auto=format&fit=crop&q=80',
    label: 'Audi Performance',
  },
];

function ProfileEditContent({ onClose }) {
  const { user, updateProfile } = useAuth();
  const { playChime } = useSettings();
  const photoFileRef = useRef(null);
  const sheetRef = useRef(null);
  const presetTabRef = useRef(null);
  const dragStartYRef = useRef(null);
  const dragDeltaYRef = useRef(0);
  const onCloseRef = useRef(onClose);

  const [isMobileScreen, setIsMobileScreen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [editName, setEditName] = useState(() => user?.name || user?.displayName || '');
  const [editPhoto, setEditPhoto] = useState(() => user?.photoURL || '');
  const [presetCategory, setPresetCategory] = useState('All');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const onResize = () => setIsMobileScreen(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isMobileScreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape' && !editSaving) {
        onCloseRef.current?.();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey, true);
    };
  }, [isMobileScreen, editSaving]);

  const avatarInitial = (editName || user?.email || 'U').trim()[0]?.toUpperCase() || 'U';
  const filteredPresets =
    presetCategory === 'All'
      ? PRESET_AVATARS
      : PRESET_AVATARS.filter((av) => av.category === presetCategory);

  function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setEditError('Image is too large. Please select a photo under 8MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Resize onto a crisp canvas (max 200x200) to keep profile photo lightweight & speedy
        const canvas = document.createElement('canvas');
        const maxDim = 200;
        let w = img.width;
        let h = img.height;
        if (w > h) {
          if (w > maxDim) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          }
        } else {
          if (h > maxDim) {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setEditPhoto(dataUrl);
        setEditError('');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveProfile(e) {
    if (e) e.preventDefault();
    if (!editName.trim()) {
      setEditError('Please enter a display name.');
      return;
    }
    setEditSaving(true);
    setEditError('');

    try {
      const success = await updateProfile({
        name: editName.trim(),
        photoURL: editPhoto,
      });

      if (success !== false) {
        if (playChime) playChime('success');
        onClose();
      } else {
        setEditError('Failed to save profile. Please try again.');
      }
    } catch {
      setEditError('An unexpected error occurred while saving.');
    } finally {
      setEditSaving(false);
    }
  }

  function handleSheetTouchStart(e) {
    if (editSaving || !e.touches?.[0]) return;
    dragStartYRef.current = e.touches[0].clientY;
    dragDeltaYRef.current = 0;
    if (sheetRef.current) {
      sheetRef.current.style.transition = 'none';
    }
  }

  function handleSheetTouchMove(e) {
    if (dragStartYRef.current == null || !e.touches?.[0]) return;
    const dy = Math.max(0, e.touches[0].clientY - dragStartYRef.current);
    dragDeltaYRef.current = dy;
    if (sheetRef.current) {
      sheetRef.current.style.transform = `translateY(${dy}px)`;
    }
  }

  function handleSheetTouchEnd() {
    if (dragStartYRef.current == null) return;
    const dy = dragDeltaYRef.current;
    dragStartYRef.current = null;
    dragDeltaYRef.current = 0;
    if (sheetRef.current) {
      sheetRef.current.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
      if (dy > 76 && !editSaving) {
        sheetRef.current.style.transform = 'translateY(100%)';
        if (playChime) playChime('pop');
        setTimeout(() => onClose(), 180);
        return;
      }
      sheetRef.current.style.transform = 'translateY(0px)';
    }
  }

  const sharedFileInput = (
    <input
      ref={photoFileRef}
      type="file"
      accept="image/*"
      className="hidden"
      onChange={handlePhotoUpload}
    />
  );

  if (isMobileScreen) {
    return createPortal(
      <div
        data-no-page-swipe="true"
        className="fixed inset-0 z-[1250] flex items-end justify-center animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-label="Edit Profile"
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 transition-opacity overlay-backdrop"
          onClick={() => !editSaving && onClose()}
        />

        {/* Thumb-Friendly Mobile Bottom Sheet */}
        <form
          ref={sheetRef}
          onSubmit={handleSaveProfile}
          className="relative z-10 w-full rounded-t-3xl border-t border-x shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden"
          style={{
            background: 'var(--bg-card-solid)',
            borderColor: 'var(--border-card)',
            color: 'var(--text-primary)',
          }}
        >
          {/* Swipe-Down Handle & Header */}
          <div
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            onTouchCancel={handleSheetTouchEnd}
            className="shrink-0 px-4 pt-3 pb-3 border-b"
            style={{
              borderColor: 'var(--border-subtle)',
              touchAction: 'none',
            }}
          >
            <div
              className="h-1.5 w-11 rounded-full mx-auto mb-3 opacity-35"
              style={{ background: 'var(--text-muted)' }}
            />
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2
                  className="text-base font-extrabold font-display tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Edit Profile
                </h2>
                <p className="text-[11px] leading-tight mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Name, photo &amp; presets · Swipe down to close
                </p>
              </div>
              <button
                type="button"
                disabled={editSaving}
                onClick={onClose}
                aria-label="Close edit profile"
                className="h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 active:scale-90 transition-all cursor-pointer disabled:opacity-50"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Scrollable Sheet Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 space-y-4 custom-scrollbar">
            {/* Hero Avatar + Instant Photo Controls */}
            <div
              className="flex items-center gap-3.5 p-3 rounded-2xl border"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-md overflow-hidden border border-white/15 shrink-0"
                style={{ background: 'var(--accent-gradient)' }}
              >
                {editPhoto ? (
                  <img src={editPhoto} alt="Avatar preview" className="w-full h-full object-cover" />
                ) : (
                  avatarInitial
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoFileRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                    style={{
                      background: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-card)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Camera size={13} style={{ color: 'var(--accent-color)' }} />
                    <span>Upload Photo</span>
                  </button>
                  {editPhoto && (
                    <button
                      type="button"
                      onClick={() => setEditPhoto('')}
                      aria-label="Remove profile picture"
                      title="Remove photo"
                      className="h-[34px] px-2.5 rounded-xl border inline-flex items-center justify-center text-rose-500 dark:text-rose-400 active:scale-95 transition-all cursor-pointer"
                      style={{
                        background: 'rgba(244,63,94,0.08)',
                        borderColor: 'rgba(244,63,94,0.22)',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <p className="text-[11px] leading-tight" style={{ color: 'var(--text-muted)' }}>
                  PNG, JPG, or WebP · tap a quick preset below
                </p>
              </div>
              {sharedFileInput}
            </div>

            {/* Display Name (Immediately Reachable on Mobile) */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                Display Name
              </label>
              <div className="relative">
                <User
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    setEditError('');
                  }}
                  placeholder="Your full name"
                  required
                  className="w-full rounded-xl pl-10 pr-9 py-2.5 text-sm outline-none border transition-all font-medium"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                />
                {editName && (
                  <button
                    type="button"
                    onClick={() => setEditName('')}
                    aria-label="Clear display name"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Compact Swipeable Preset Avatar Strip */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Quick Avatars
                </span>
                <div className="inline-flex items-center gap-1">
                  {['All', 'Nature', 'Cars'].map((cat) => {
                    const active = presetCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPresetCategory(cat)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer active:scale-95"
                        style={
                          active
                            ? {
                                background: 'var(--accent-color)',
                                borderColor: 'var(--accent-color)',
                                color: 'var(--accent-on-primary, #ffffff)',
                              }
                            : {
                                background: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-muted)',
                              }
                        }
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1 px-0.5">
                {filteredPresets.map((av) => {
                  const selected = editPhoto === av.url;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setEditPhoto(av.url)}
                      title={av.label}
                      className={`relative w-14 h-14 rounded-2xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer active:scale-90 touch-manipulation ${
                        selected
                          ? 'ring-2 ring-[var(--accent-color)] border-[var(--accent-color)] scale-105 shadow-md'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img src={av.url} alt={av.label} className="w-full h-full object-cover" />
                      {selected && (
                        <span
                          className="absolute bottom-1 right-1 w-4 h-4 rounded-full flex items-center justify-center shadow"
                          style={{
                            background: 'var(--accent-color)',
                            color: 'var(--accent-on-primary, #ffffff)',
                          }}
                        >
                          <Check size={10} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Read-Only Account Email */}
            <div
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border opacity-75"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Mail size={14} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
                <span className="text-xs truncate font-medium" style={{ color: 'var(--text-muted)' }}>
                  {user?.email || 'No email'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                <Lock size={10} /> Read-only
              </span>
            </div>

            {editError && (
              <div className="p-3 rounded-xl border bg-rose-500/10 border-rose-500/25 text-xs text-rose-700 dark:text-rose-400 font-medium">
                {editError}
              </div>
            )}
          </div>

          {/* Sticky Thumb-Zone Save Bar */}
          <div
            className="shrink-0 border-t px-4 pt-3 flex items-center gap-2.5"
            style={{
              borderColor: 'var(--border-subtle)',
              background: 'var(--bg-card-solid)',
              paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom, 0.85rem))',
            }}
          >
            <button
              type="button"
              disabled={editSaving}
              onClick={onClose}
              className="flex-1 inline-flex items-center justify-center px-4 py-2.5 min-h-[42px] rounded-xl border text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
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
              disabled={editSaving}
              className="flex-[1.5] inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
              style={{
                background: 'var(--accent-gradient)',
                color: 'var(--accent-on-primary, #ffffff)',
                boxShadow: '0 4px 14px var(--accent-glow)',
              }}
            >
              {editSaving ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Saving…</span>
                </>
              ) : (
                <>
                  <Check size={14} />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>,
      document.body
    );
  }

  return (
    <Modal open onClose={() => !editSaving && onClose()} title="Edit Profile" wide>
      <form onSubmit={handleSaveProfile} className="space-y-4">
        {sharedFileInput}

        <div className="grid grid-cols-1 md:grid-cols-[248px_1fr] gap-4 items-stretch">
          {/* Left Column: Live Identity Card + Display Name */}
          <div className="flex flex-col gap-3">
            <div
              className="p-4 rounded-2xl border flex flex-col items-center text-center gap-3 relative overflow-hidden"
              style={{
                background: 'color-mix(in srgb, var(--accent-color) 6%, var(--bg-surface))',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {/* Interactive Avatar */}
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => photoFileRef.current?.click()}
                  title="Upload new photo"
                  className="w-22 h-22 rounded-3xl flex items-center justify-center text-white text-2xl font-bold shadow-lg overflow-hidden border-2 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer relative"
                  style={{
                    background: 'var(--accent-gradient)',
                    borderColor: 'var(--bg-card-solid)',
                  }}
                >
                  {editPhoto ? (
                    <img src={editPhoto} alt="Avatar preview" className="w-full h-full object-cover" />
                  ) : (
                    avatarInitial
                  )}
                  <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-white">
                    <Camera size={16} />
                    <span>Change</span>
                  </span>
                </button>
                {editPhoto && (
                  <button
                    type="button"
                    onClick={() => setEditPhoto('')}
                    aria-label="Remove photo"
                    title="Remove photo"
                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full border flex items-center justify-center shadow-md transition-transform hover:scale-110 active:scale-90 cursor-pointer text-rose-500"
                    style={{
                      background: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-card)',
                    }}
                  >
                    <X size={12} strokeWidth={2.6} />
                  </button>
                )}
              </div>

              {/* Live Name + Read-Only Email Pill */}
              <div className="w-full min-w-0 space-y-1">
                <p
                  className="text-sm font-extrabold font-display tracking-tight truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {editName.trim() || 'Your Name'}
                </p>
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border max-w-full text-[11px]"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                  title="Managed via account credentials"
                >
                  <Mail size={10} className="shrink-0" />
                  <span className="truncate">{user?.email || 'No email'}</span>
                  <Lock size={9} className="shrink-0 opacity-65" />
                </div>
              </div>

              {/* Upload / Remove Compact Pill Buttons */}
              <div className="flex items-center justify-center gap-2 w-full pt-0.5">
                <button
                  type="button"
                  onClick={() => photoFileRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:border-[var(--accent-color)] transition-all cursor-pointer active:scale-95"
                  style={{
                    background: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Camera size={12} style={{ color: 'var(--accent-color)' }} />
                  <span>Upload</span>
                </button>
                {editPhoto && (
                  <button
                    type="button"
                    onClick={() => setEditPhoto('')}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer active:scale-95"
                    style={{
                      background: 'var(--bg-card-solid)',
                      borderColor: 'rgba(244,63,94,0.24)',
                    }}
                  >
                    <Trash2 size={12} />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Display Name Input */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Display Name
              </label>
              <div className="relative">
                <User
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    setEditError('');
                  }}
                  placeholder="Your full name"
                  required
                  className="w-full rounded-xl pl-9 pr-8 py-2 text-sm outline-none border transition-all font-medium"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }}
                />
                {editName && (
                  <button
                    type="button"
                    onClick={() => setEditName('')}
                    aria-label="Clear display name"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Compact Segmented Preset Avatar Gallery */}
          <div
            className="p-3.5 rounded-2xl border flex flex-col gap-3"
            style={{
              background: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Avatar Presets
                </h3>
                <p className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                  Tap any photo to apply immediately
                </p>
              </div>

              <div
                ref={presetTabRef}
                className="relative inline-flex items-center p-0.5 gap-0.5 rounded-xl border shrink-0"
                style={{
                  background: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <SlidingIndicator
                  containerRef={presetTabRef}
                  activeKey={presetCategory}
                  className="rounded-lg"
                  style={{
                    background: 'var(--bg-surface)',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.14)',
                  }}
                />
                {['All', 'Nature', 'Cars'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    data-slide-key={cat}
                    onClick={() => setPresetCategory(cat)}
                    className="relative z-10 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors duration-200 cursor-pointer"
                    style={{
                      color: presetCategory === cat ? 'var(--accent-color)' : 'var(--text-muted)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {filteredPresets.map((av) => {
                const selected = editPhoto === av.url;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setEditPhoto(av.url)}
                    title={av.label}
                    className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all cursor-pointer active:scale-92 ${
                      selected
                        ? 'ring-2 ring-[var(--accent-color)] border-[var(--accent-color)] scale-[1.03] shadow-md'
                        : 'border-transparent opacity-80 hover:opacity-100 hover:scale-[1.02]'
                    }`}
                  >
                    <img src={av.url} alt={av.label} className="w-full h-full object-cover" />
                    {selected && (
                      <span
                        className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center shadow-md"
                        style={{
                          background: 'var(--accent-color)',
                          color: 'var(--accent-on-primary, #ffffff)',
                        }}
                      >
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {editError && (
          <div className="p-2.5 rounded-xl border bg-rose-500/10 border-rose-500/25 text-xs text-rose-700 dark:text-rose-400 font-medium">
            {editError}
          </div>
        )}

        {/* Footer Actions — Always Visible Without Scrolling */}
        <div
          className="flex items-center justify-between gap-3 pt-3 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            PNG, JPG, or WebP · auto-scaled for speed
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={editSaving}
              onClick={onClose}
              className="inline-flex items-center justify-center px-4 py-2 min-h-[38px] rounded-xl border text-xs font-semibold transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 cursor-pointer"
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
              disabled={editSaving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
              style={{
                background: 'var(--accent-gradient)',
                color: 'var(--accent-on-primary, #ffffff)',
                boxShadow: '0 4px 14px var(--accent-glow)',
              }}
            >
              {editSaving ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Saving…</span>
                </>
              ) : (
                <>
                  <Check size={14} />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default function ProfileEditModal({ open, onClose }) {
  if (!open) return null;
  return <ProfileEditContent onClose={onClose} />;
}
