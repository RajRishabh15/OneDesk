import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthShell, Field, GoogleAuthButton } from './Login';

export default function Signup() {
  const { signup, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [localError, setLocalError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    clearAuthError?.();
  }, [clearAuthError]);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) {
      setLocalError('Please enter your name.');
      return;
    }
    setLocalError('');
    setIsLoading(true);
    const ok = await signup({
      ...form,
      name: cleanName,
    });
    setIsLoading(false);
    if (ok) navigate('/');
  }

  return (
    <AuthShell activeTab="signup">
      <form onSubmit={handleSubmit} className="space-y-2 sm:space-y-2.5">
        <Field
          label="Your Name"
          icon={User}
          type="text"
          placeholder="e.g., Rishabh"
          required
          autoComplete="name"
          value={form.name}
          onChange={(v) => setForm((f) => ({ ...f, name: v }))}
        />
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
          label="Choose Password"
          icon={Lock}
          type="password"
          placeholder="Minimum 6 characters"
          required
          minLength={6}
          autoComplete="new-password"
          value={form.password}
          onChange={(v) => setForm((f) => ({ ...f, password: v }))}
        />

        {(localError || authError) && (
          <div
            className="p-2 sm:p-2.5 rounded-xl border text-xs font-medium animate-fade-in flex items-start gap-2 text-rose-700 dark:text-rose-400"
            style={{
              background: 'rgba(244,63,94,0.1)',
              borderColor: 'rgba(244,63,94,0.25)',
            }}
          >
            <span>{localError || authError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 rounded-xl sm:rounded-2xl py-2.5 min-h-[42px] text-sm font-bold transition-all shadow-md hover:brightness-110 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-1"
          style={{
            background: 'var(--accent-gradient)',
            color: 'var(--accent-on-primary, #ffffff)',
            boxShadow: '0 6px 20px var(--accent-glow)',
          }}
        >
          {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
          <span>{isLoading ? 'Creating your workspace…' : 'Create workspace'}</span>
          {!isLoading && <ArrowRight size={14} />}
        </button>
      </form>

      {/* Google Signup Option (Coming Soon) */}
      <GoogleAuthButton mode="signup" />
    </AuthShell>
  );
}
