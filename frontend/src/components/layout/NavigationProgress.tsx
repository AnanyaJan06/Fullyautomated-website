'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const activeRef = useRef(false);
  const visibleRef = useRef(false);
  const showTimerRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const startProgress = useCallback(() => {
    if (activeRef.current) return;
    activeRef.current = true;

    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }

    setProgress(8);
    showTimerRef.current = window.setTimeout(() => {
      visibleRef.current = true;
      setVisible(true);
      showTimerRef.current = null;
    }, 100);

    progressTimerRef.current = window.setInterval(() => {
      setProgress((current) => Math.min(90, current + Math.max(1, (90 - current) * 0.08)));
    }, 180);
  }, []);

  const finishProgress = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;

    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }

    if (!visibleRef.current) {
      setProgress(0);
      return;
    }

    setProgress(100);
    finishTimerRef.current = window.setTimeout(() => {
      visibleRef.current = false;
      setVisible(false);
      setProgress(0);
      finishTimerRef.current = null;
    }, 220);
  }, []);

  useEffect(() => {
    finishProgress();
  }, [pathname, search, finishProgress]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
      ) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search
      ) return;

      startProgress();
    }

    function handleSubmit(event: SubmitEvent) {
      if (event.defaultPrevented) return;
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || form.method.toLowerCase() !== 'get') return;

      const destination = new URL(form.action, window.location.href);
      if (destination.origin === window.location.origin) startProgress();
    }

    function handlePopState() {
      startProgress();
    }

    document.addEventListener('click', handleClick, true);
    document.addEventListener('submit', handleSubmit);
    window.addEventListener('popstate', handlePopState);

    return () => {
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('submit', handleSubmit);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [startProgress]);

  useEffect(() => () => {
    if (showTimerRef.current !== null) window.clearTimeout(showTimerRef.current);
    if (progressTimerRef.current !== null) window.clearInterval(progressTimerRef.current);
    if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px]"
    >
      <div
        className="h-full origin-left bg-[#facc15] shadow-[0_0_10px_rgba(250,204,21,0.7)] transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
