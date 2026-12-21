'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { apiFetcher } from '@/lib/api';
import { createPartDetailsPath } from '@/lib/partSlug';
import type { ApiResponse, DatabasePart } from '@/types';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  parts?: DatabasePart[];
};

const WELCOME_MESSAGE: ChatMessage = {
  role: 'assistant',
  content: 'Hi! I can help find an engine or transmission for your vehicle. What part are you looking for, and what year, make, and model is your vehicle?',
};

function PartResult({ part }: { part: DatabasePart }) {
  const category = part.partType === 'transmission' ? 'Transmission' : 'Engine';
  return (
    <article className="rounded-xl border border-neutral-200 bg-white p-3 text-neutral-900">
      <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">{category} · {part.condition}</p>
      <h4 className="mt-1 text-sm font-extrabold leading-5">{part.part}</h4>
      <p className="mt-1 text-xs text-neutral-600">{part.year} {part.make} {part.model}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-sm font-black">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(part.price)}</span>
        <Link href={createPartDetailsPath(part)} className="rounded-md bg-[#facc15] px-3 py-2 text-xs font-extrabold text-neutral-950 hover:bg-[#eab308]">View part</Link>
      </div>
    </article>
  );
}

export function PartFinderChatWidget() {
  const [open, setOpen] = useState(false);
  const [panelMounted, setPanelMounted] = useState(false);
  const [panelVisible, setPanelVisible] = useState(false);
  const [greetingVisible, setGreetingVisible] = useState(true);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelTimerRef = useRef<number | null>(null);

  function openAssistant() {
    if (panelTimerRef.current !== null) window.clearTimeout(panelTimerRef.current);
    setPanelMounted(true);
    setOpen(true);
    window.requestAnimationFrame(() => setPanelVisible(true));
  }

  function closeAssistant() {
    setOpen(false);
    setPanelVisible(false);
    if (panelTimerRef.current !== null) window.clearTimeout(panelTimerRef.current);
    panelTimerRef.current = window.setTimeout(() => setPanelMounted(false), 220);
  }

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      scrollAreaRef.current?.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [open, messages, sending]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeAssistant();
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || sending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setSending(true);
    try {
      const response = await apiFetcher<ApiResponse<{ message: string; parts: DatabasePart[] }>>(
        '/assistant/chat',
        {
          method: 'POST',
          body: JSON.stringify({ messages: nextMessages.map(({ role, content: text }) => ({ role, content: text })).slice(-12) }),
        }
      );
      setMessages((current) => [...current, {
        role: 'assistant',
        content: response.data.message,
        parts: response.data.parts,
      }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reach the assistant. Please try again.');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  return (
    <>
      {panelMounted && (
        <section
          role="dialog"
          aria-label="AI part finding assistant"
          aria-hidden={!open}
          className={`fixed inset-x-3 bottom-[5.5rem] z-[70] flex h-[min(680px,calc(100dvh-7rem))] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl transition-[opacity,transform] duration-200 ease-out sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100dvh-8rem))] sm:w-[400px] ${panelVisible ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-[0.98] opacity-0'}`}
        >
          <header className="flex items-center justify-between gap-3 bg-neutral-950 px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#facc15] text-lg text-neutral-950" aria-hidden="true">✦</span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-black lowercase tracking-wide">automobilic</h2>
              </div>
            </div>
            <button type="button" onClick={closeAssistant} aria-label="Close assistant" className="rounded-lg p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#facc15]">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </header>

          <div ref={scrollAreaRef} className="flex-1 space-y-4 overflow-y-auto bg-neutral-50 p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${index}-${message.role}`} className={message.role === 'user' ? 'ml-8' : 'mr-4'}>
                <div className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-3 text-sm leading-5 ${message.role === 'user' ? 'rounded-br-md bg-neutral-950 text-white' : 'rounded-bl-md border border-neutral-200 bg-white text-neutral-800'}`}>
                  {message.content}
                </div>
                {message.parts && message.parts.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {message.parts.map((part) => <PartResult key={part.id} part={part} />)}
                  </div>
                )}
              </div>
            ))}
            {sending && <p className="mr-auto rounded-2xl rounded-bl-md border border-neutral-200 bg-white px-3.5 py-3 text-xs text-neutral-500">Looking through the parts catalog…</p>}
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-700">{error}</p>}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-neutral-200 bg-white p-3">
            <label htmlFor="part-assistant-message" className="sr-only">Message the parts assistant</label>
            <div className="flex items-end gap-2 rounded-xl border border-neutral-300 bg-white p-2 focus-within:border-yellow-500 focus-within:ring-2 focus-within:ring-yellow-100">
              <textarea
                ref={inputRef}
                id="part-assistant-message"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                maxLength={1200}
                rows={1}
                placeholder="Ask about a part or vehicle…"
                className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-1 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
              />
              <button type="submit" disabled={!input.trim() || sending} aria-label="Send message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#facc15] text-neutral-950 transition hover:bg-[#eab308] disabled:cursor-not-allowed disabled:opacity-50">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-neutral-500">Fitment suggestions are based on our current catalog.</p>
          </form>
        </section>
      )}

      <div className="fixed bottom-4 right-4 z-[71] flex max-w-[calc(100vw-2rem)] items-end gap-3 sm:bottom-6 sm:right-6">
        {!open && greetingVisible && (
          <div className="relative mb-1 w-[min(300px,calc(100vw-6.5rem))] rounded-[20px] border border-slate-200 bg-white px-4 py-3 shadow-[0_8px_30px_rgba(15,23,42,0.18)]">
            <span aria-hidden="true" className="absolute -right-[7px] bottom-5 h-3.5 w-3.5 rotate-45 border-r border-t border-slate-200 bg-white" />
            <button
              type="button"
              onClick={() => setGreetingVisible(false)}
              aria-label="Dismiss assistant greeting"
              className="absolute right-2.5 top-2.5 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5"><path d="m5 5 10 10M15 5 5 15" /></svg>
            </button>
            <button type="button" onClick={openAssistant} className="block pr-3 text-left">
              <span className="block text-sm font-extrabold leading-5 text-blue-600"> your Autobot is here</span>
              <span className="mt-1.5 block text-xs leading-5 text-slate-700">Tell me what you need. You can come back to chat anytime.</span>
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={open ? closeAssistant : openAssistant}
          aria-expanded={open}
          aria-label={open ? 'Close parts assistant' : 'Open parts assistant'}
          className="group relative h-[68px] w-[68px] shrink-0 overflow-visible rounded-full border-[3px] border-[#eab308] bg-[#facc15] shadow-[0_6px_22px_rgba(15,23,42,0.2)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_10px_28px_rgba(15,23,42,0.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-700 before:pointer-events-none before:absolute before:-inset-1 before:rounded-full before:border-2 before:border-[#facc15]/70 before:animate-[assistant-pulse_1.8s_ease-out_infinite]"
        >
          {open ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mx-auto h-6 w-6 text-blue-700"><path d="m6 6 12 12M18 6 6 18" /></svg>
          ) : (
            <Image
              src="/images/avatharlogo.jpeg"
              alt="Automobilic logo"
              width={80}
              height={80}
              className="h-full w-full scale-[1.3] rounded-full object-cover"
              priority
            />
          )}
        </button>
      </div>
    </>
  );
}
