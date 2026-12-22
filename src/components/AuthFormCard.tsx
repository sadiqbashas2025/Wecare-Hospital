import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { validateEmail, validatePhone } from '../utils/storage';

interface AuthFormCardProps {
  initialMode?: 'signin' | 'signup';
  heading?: string;
  subheading?: string;
  onSuccess?: () => void;
}

export function AuthFormCard({
  initialMode = 'signin',
  heading,
  subheading,
  onSuccess,
}: AuthFormCardProps) {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, sendPasswordReset } =
    useAuth();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const switchMode = (next: 'signin' | 'signup' | 'reset') => {
    setMode(next);
    setError(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (mode === 'reset') {
      if (!validateEmail(email)) {
        setError('Please enter a valid email address.');
        return;
      }
      setLoading(true);
      try {
        await sendPasswordReset(email);
        setInfoMessage('Password reset email sent. Please check your inbox.');
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (!validateEmail(email)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (!validatePhone(phone)) {
        setError('Please enter a valid phone number (at least 10 digits).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setLoading(true);
      try {
        await signUpWithEmail({ fullName, email, phone, password });
        onSuccess?.();
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmail(email, password);
      onSuccess?.();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfoMessage(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const resolvedHeading =
    heading ??
    (mode === 'signup'
      ? 'Create your patient account'
      : mode === 'reset'
      ? 'Reset your password'
      : 'Sign in to your account');

  const resolvedSubheading =
    subheading ??
    (mode === 'signup'
      ? 'Your profile and appointment bookings are securely saved with WeCare Hospitals.'
      : mode === 'reset'
      ? 'Enter your email address and we will send you a password reset link.'
      : 'Access your saved details and manage all upcoming appointments.');

  return (
    <div className="w-full">
      <div className="mb-5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B3A66]">
          {resolvedHeading}
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">{resolvedSubheading}</p>
      </div>

      {mode !== 'reset' && (
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`h-9 cursor-pointer rounded-lg text-sm font-semibold transition-colors ${
              mode === 'signin'
                ? 'bg-white text-[#0B3A66] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`h-9 cursor-pointer rounded-lg text-sm font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-white text-[#0B3A66] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-800 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {infoMessage && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs leading-relaxed text-teal-900 sm:text-sm"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
          <span>{infoMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label
              htmlFor="auth-full-name"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Full Name
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-full-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Jordan Matthews"
                className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>
        </div>

        {mode === 'signup' && (
          <div>
            <label
              htmlFor="auth-phone"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Phone Number
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 234-5678"
                className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        )}

        {mode !== 'reset' && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="cursor-pointer text-xs font-medium text-[#0B5FA5] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        )}

        {mode === 'signup' && (
          <div>
            <label
              htmlFor="auth-confirm-password"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B5FA5] focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0B5FA5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A66] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {mode === 'signup'
            ? 'Create Account & Continue'
            : mode === 'reset'
            ? 'Send Reset Link'
            : 'Sign In & Continue'}
        </button>

        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="w-full cursor-pointer text-center text-xs font-medium text-[#0B5FA5] hover:underline"
          >
            Back to Sign In
          </button>
        )}
      </form>

      {mode !== 'reset' && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
            <span>or</span>
            <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading || googleLoading}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-500" aria-hidden="true" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            Continue with Google
          </button>
        </>
      )}
    </div>
  );
}
