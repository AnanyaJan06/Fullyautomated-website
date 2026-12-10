'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError } from '@/lib/api';
import { AUTH_CHANGE_EVENT, authService } from '@/services/auth.service';
import type { User } from '@/types';

type AccessState = 'loading' | 'allowed' | 'forbidden' | 'error';

export default function DashboardPage() {
  const router = useRouter();
  const [access, setAccess] = useState<AccessState>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');

  const verifyAccess = useCallback(async () => {
    const token = authService.getToken();
    if (!token) {
      router.replace('/login?next=%2Fdashboard');
      return;
    }

    setAccess('loading');
    setError('');
    try {
      const response = await authService.getMe();
      setUser(response.data.user);
      if (response.data.user.role === 'admin') {
        setAccess('allowed');
      } else {
        setAccess('forbidden');
      }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        authService.clearSession();
        router.replace('/login?next=%2Fdashboard');
        return;
      }
      setError(cause instanceof Error ? cause.message : 'Unable to verify your account access.');
      setAccess('error');
    }
  }, [router]);

  useEffect(() => {
    void verifyAccess();
    const handleSessionChange = () => void verifyAccess();
    window.addEventListener(AUTH_CHANGE_EVENT, handleSessionChange);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, handleSessionChange);
  }, [verifyAccess]);

  if (access === 'loading') {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-[1440px] items-center justify-center px-4 py-12">
        <p role="status" className="text-sm font-medium text-neutral-600">Verifying administrator access…</p>
      </main>
    );
  }

  if (access === 'error') {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-[1440px] items-center justify-center px-4 py-12">
        <section className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <h1 className="text-xl font-black text-neutral-950">Could not verify access</h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-neutral-600">{error}</p>
          <button type="button" onClick={() => void verifyAccess()} className="mt-5 rounded-lg bg-[#facc15] px-5 py-2.5 text-sm font-extrabold text-neutral-950 hover:bg-[#eab308]">Try again</button>
        </section>
      </main>
    );
  }

  if (access === 'forbidden') {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-[1440px] items-center justify-center px-4 py-12">
        <section className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xl" aria-hidden="true">!</div>
          <h1 className="mt-4 text-xl font-black text-neutral-950">Administrator access required</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-600">{user?.fullName ? `You’re signed in as ${user.fullName}. ` : ''}This area is only available to authorized administrators.</p>
          <Link href="/" className="mt-5 inline-flex rounded-lg bg-neutral-950 px-5 py-2.5 text-sm font-bold text-white hover:bg-neutral-800">Return to store</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[65vh] max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-8">
        <p className="text-xs font-extrabold uppercase tracking-wider text-neutral-500">Administrator workspace</p>
        <h1 className="mt-1 text-xl font-black tracking-tight text-neutral-900 sm:text-2xl lg:text-3xl">Automation Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">Monitor and manage your automated workflows and scheduled jobs here.</p>
      </div>
    </main>
  );
}
