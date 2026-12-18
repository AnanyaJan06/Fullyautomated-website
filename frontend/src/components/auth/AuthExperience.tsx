'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ApiError } from '@/lib/api';
import { authService } from '@/services/auth.service';

type AuthMode = 'signin' | 'signup';

const benefits = [
  {
    badge: 'FITMENT',
    title: '100% Guaranteed Vehicle Match',
    description: 'Filter verified Engine & Transmission assemblies by your saved car.',
  },
  {
    badge: 'PRO TIER',
    title: 'Commercial & DIY Member Pricing',
    description: 'Unlock exclusive bundle discounts on OEM powertrains, Brembo, Michelin & Liqui Moly.',
  },
  {
    badge: 'WARRANTY',
    title: 'One-Click Core Returns & Receipts',
    description: 'Instant digital service logs and hassle-free 30-day return labels.',
  },
];

const fieldClass = 'w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-[#a88100] focus:ring-4 focus:ring-[#facc15]/20';
const labelClass = 'mb-1.5 block text-xs font-bold text-neutral-700';

export function AuthExperience({ initialMode }: { initialMode: AuthMode }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [direction, setDirection] = useState(initialMode === 'signup' ? 1 : -1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const handlePopState = () => {
      const nextMode: AuthMode = window.location.pathname === '/signup' ? 'signup' : 'signin';
      setDirection(nextMode === 'signup' ? 1 : -1);
      setMode(nextMode);
      setShowPassword(false);
      setError('');
      setSuccess('');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function switchMode(nextMode: AuthMode) {
    if (nextMode === mode) return;
    setDirection(nextMode === 'signup' ? 1 : -1);
    setMode(nextMode);
    setShowPassword(false);
    setError('');
    setSuccess('');
    window.history.pushState({}, '', nextMode === 'signup' ? '/signup' : '/login');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match. Please check both fields.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setLoading(true);

    try {
      const response = mode === 'signin'
        ? await authService.signin({ email, password })
        : await authService.signup({
            fullName,
            email,
            password,
            phone: phone || undefined,
          });
      setSuccess(response.message || (mode === 'signin' ? 'Signed in successfully.' : 'Your account has been created.'));
      window.setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 650);
    } catch (cause) {
      setError(cause instanceof ApiError
        ? cause.message
        : 'Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const formVariants = {
    enter: (slideDirection: number) => ({ x: reduceMotion ? 0 : slideDirection * 48, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (slideDirection: number) => ({ x: reduceMotion ? 0 : slideDirection * -48, opacity: 0 }),
  };

  return (
    <main className="min-h-[calc(100vh-76px)] bg-neutral-50 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto w-full max-w-[1220px]">
        <div className="mb-5 flex items-center justify-between gap-3 text-xs text-neutral-500 sm:mb-6">
          <Link href="/" className="font-semibold transition hover:text-[#725800]">← Back to store</Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Secure garage access
          </span>
        </div>

        <div className="grid overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl sm:rounded-3xl lg:grid-cols-12">
          <aside className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#161824] via-[#1d2030] to-[#2c1215] p-6 text-white sm:p-9 lg:col-span-5 lg:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-10"
              style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.4) 1px, transparent 0)', backgroundSize: '24px 24px' }}
            />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#facc15]/30 bg-[#facc15]/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#facc15]">
                ⚡ Automobilic Digital Garage
              </div>
              <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Precision Fitment Starts With Your Garage.
              </h1>

              <div className="mt-7 space-y-3 sm:mt-8 sm:space-y-4">
                {benefits.map((benefit) => (
                  <article key={benefit.badge} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#725800] px-2 py-0.5 text-[10px] font-black tracking-wider">{benefit.badge}</span>
                      <h2 className="text-sm font-extrabold">{benefit.title}</h2>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">{benefit.description}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="relative z-10 mt-7 grid grid-cols-3 gap-2 border-t border-white/10 pt-5 text-center sm:mt-8 sm:gap-4 sm:pt-6">
              <div><span className="block text-lg font-black sm:text-xl">68K+</span><span className="text-[10px] text-neutral-400 sm:text-[11px]">OEM &amp; Track Parts</span></div>
              <div><span className="block text-lg font-black text-[#facc15] sm:text-xl">99.8%</span><span className="text-[10px] text-neutral-400 sm:text-[11px]">Fitment Accuracy</span></div>
              <div><span className="block text-lg font-black sm:text-xl">24/7</span><span className="text-[10px] text-neutral-400 sm:text-[11px]">ASE Tech Support</span></div>
            </div>
          </aside>

          <section className="min-w-0 overflow-hidden p-5 sm:p-9 lg:col-span-7 lg:p-12" aria-label={mode === 'signin' ? 'Sign in' : 'Create account'}>
            <div className="mx-auto w-full max-w-xl">
              <div className="mb-7 grid grid-cols-2 rounded-2xl bg-neutral-100 p-1.5">
                <button type="button" onClick={() => switchMode('signin')} aria-pressed={mode === 'signin'} className={`rounded-xl py-2.5 text-center text-xs transition ${mode === 'signin' ? 'bg-white font-extrabold text-[#202126] shadow-sm' : 'font-bold text-neutral-500 hover:text-[#202126]'}`}>
                  Sign In
                </button>
                <button type="button" onClick={() => switchMode('signup')} aria-pressed={mode === 'signup'} className={`rounded-xl py-2.5 text-center text-xs transition ${mode === 'signup' ? 'bg-white font-extrabold text-[#202126] shadow-sm' : 'font-bold text-neutral-500 hover:text-[#202126]'}`}>
                  Create Account
                </button>
              </div>

              <AnimatePresence initial={false} mode="wait" custom={direction}>
                <motion.div
                  key={mode}
                  custom={direction}
                  variants={formVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
                >
                  <div className="mb-6">
                    <h2 className="text-2xl font-black text-[#202126] sm:text-3xl">
                      {mode === 'signin' ? 'Sign In to Your Account' : 'Create Your Account'}
                    </h2>
                  </div>

                  {error && <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="Dismiss error" className="font-bold">×</button></div>}
                  {success && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">{success}</div>}

                  <form onSubmit={handleSubmit} className="space-y-4" onInvalid={() => setError('')}>
                    {mode === 'signup' && <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div><label className={labelClass} htmlFor="signup-name">Full name</label><input id="signup-name" className={fieldClass} autoComplete="name" required minLength={2} maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Alex Mercer" /></div>
                        <div><label className={labelClass} htmlFor="signup-phone">Phone (optional)</label><input id="signup-phone" className={fieldClass} type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="(555) 234-5678" /></div>
                      </div>
                    </>}

                    <div><label className={labelClass} htmlFor="auth-email">Email address</label><input id="auth-email" className={fieldClass} type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>

                    <div className={mode === 'signup' ? 'grid gap-4 sm:grid-cols-2' : ''}>
                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2"><label className={labelClass} htmlFor="auth-password">Password</label>{mode === 'signin' && <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="text-xs font-bold text-[#725800] hover:underline">{showPassword ? 'Hide' : 'Show'}</button>}</div>
                        <input id="auth-password" className={fieldClass} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={6} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'signin' ? 'Enter your password' : 'At least 6 characters'} />
                      </div>
                      {mode === 'signup' && <div><label className={labelClass} htmlFor="signup-confirm-password">Confirm password</label><input id="signup-confirm-password" className={fieldClass} type="password" autoComplete="new-password" required minLength={6} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter password" /></div>}
                    </div>

                    <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#725800] px-6 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#584400] hover:shadow-lg disabled:cursor-wait disabled:opacity-60">
                      {loading ? (mode === 'signin' ? 'Signing in…' : 'Creating account…') : mode === 'signin' ? 'Sign In' : 'Create Account'}
                      {!loading && <span aria-hidden="true">→</span>}
                    </button>
                  </form>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
