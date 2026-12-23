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
  quickOptions?: Array<{ label: string; value: string }>;
};

const PART_TYPE_OPTIONS = [
  { label: 'Engine', value: 'engine' },
  { label: 'Transmission', value: 'transmission' },
];

function isPartTypeQuestion(message: string): boolean {
  return message.includes('?') && /engine/i.test(message) && /(transmission|transfer case)/i.test(message);
}

const WELCOME_MESSAGE: ChatMessage = {
  role: 'assistant',
  content: "Hi there! I'm your Automobilic assistant. I can help you find an engine or transmission, answer general order questions, and point you to the right next step. Choose a topic below or tell me what you need.",
};

const QUICK_TOPICS = [
  {
    label: 'Core return process',
    question: 'How does the core return process work?',
    answer: `Absolutely! Here’s a quick overview of returning a core:

- A remanufactured transmission or transfer case may include a core deposit or fee. The deposit is refunded after your old part is returned.
- Please send the core back within 30 days of delivery.
- It should match the original part number, include its major components, and have no cracks or holes in the housing.
- Ask us to arrange the return first; we’ll provide a prepaid shipping label.
- After the core arrives, we’ll inspect it. Eligible refunds are usually issued within 5–7 business days. If the core doesn’t meet the requirements, a partial refund or return of the core may apply.

To get help starting a core return, call **(+800) 1234 5678 90** or email [support@automobilic-autoparts.com](mailto:support@automobilic-autoparts.com).

Would you like to start searching for a transmission or transfer case for your vehicle?`,
  },
  {
    label: 'Shipping and delivery',
    question: 'How does shipping and delivery work?',
    answer: `Good question! Shipping details depend on the part and where it’s going.

- Delivery estimates can vary by item and destination.
- When tracking is available, we’ll share it so you can follow the shipment.
- For a more specific estimate, send us the part you’re considering and your delivery ZIP code.

If you have a specific product in mind, I can help with details for that item. Would you like to start searching for a part for your vehicle?`,
  },
  {
    label: 'Payment and financing',
    question: 'What payment and financing options are available?',
    answer: `Happy to help! The options shown at checkout are the ones available for your order.

- You can review the available payment methods before placing the order.
- If a financing option is offered, its terms and approval are handled by the financing provider.
- Please check the provider’s offer details before accepting a financing plan.

If you have a specific product in mind, I can help with details for that item. Would you like to start searching for a part for your vehicle?`,
  },
  {
    label: 'Best price guarantee',
    question: 'How does your best price guarantee work?',
    answer: `We’re happy to take a look at a comparable price.

- Send us the part name or part number you’re interested in.
- Include the competing listing and its price so our team can compare the details.
- We’ll review whether the item qualifies under the current price guarantee.

If you have a specific product in mind, I can help with details for that item. Would you like to start searching for a part for your vehicle?`,
  },
  {
    label: 'Returns and cancellations',
    question: 'How do returns and cancellations work?',
    answer: `Of course. The next step depends on your order’s current status.

- If you need to cancel, contact us as soon as you can so we can check whether the order can still be stopped.
- For a return, please share your order number and the item you’d like to send back.
- Available options can depend on the item and whether it has already shipped.

If you have a specific product in mind, I can help with details for that item. Would you like to start searching for a part for your vehicle?`,
  },
];

function renderInlineMessage(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(mailto:[^)]+\))/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\(mailto:([^)]+)\)$/);
    if (link) {
      return <a key={index} href={`mailto:${link[2]}`} className="font-semibold text-blue-700 underline">{link[1]}</a>;
    }
    return part;
  });
}

function MessageContent({ content }: { content: string }) {
  return content.split('\n').map((line, index) => {
    if (line.startsWith('- ')) {
      return <div key={index} className="flex gap-2 pl-1"><span aria-hidden="true">•</span><span>{renderInlineMessage(line.slice(2))}</span></div>;
    }
    if (!line) return <div key={index} aria-hidden="true" className="h-2" />;
    return <p key={index}>{renderInlineMessage(line)}</p>;
  });
}

function PartResult({ part }: { part: DatabasePart }) {
  const category = part.partType === 'transmission' ? 'Transmission' : 'Engine';
  return (
    <article className="rounded-xl border border-neutral-200 bg-white p-3 text-neutral-900">
      <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">{category} · {part.condition}</p>
      <h4 className="mt-1 text-sm font-extrabold leading-5">{part.title || part.part}</h4>
      <p className="mt-1 text-xs text-neutral-600">{part.year} {part.make} {part.model}{part.trim ? ` · ${part.trim}` : ''}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-sm font-black">{new Intl.NumberFormat('en-US', { style: 'currency', currency: part.currency || 'USD' }).format(part.price)}</span>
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
  const conversationRef = useRef(0);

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

  function resetConversation() {
    conversationRef.current += 1;
    setMessages([WELCOME_MESSAGE]);
    setInput('');
    setError('');
    setSending(false);
    scrollAreaRef.current?.scrollTo({ top: 0 });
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

  async function sendMessage(content: string) {
    content = content.trim();
    if (!content || sending) return;

    const nextMessages: ChatMessage[] = [...messages.map((message) => ({ ...message, quickOptions: undefined })), { role: 'user', content }];
    const conversationId = conversationRef.current;
    setMessages(nextMessages);
    setInput('');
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
      if (conversationId !== conversationRef.current) return;
      setMessages((current) => [...current, {
        role: 'assistant',
        content: response.data.message,
        parts: response.data.parts,
        quickOptions: isPartTypeQuestion(response.data.message) ? PART_TYPE_OPTIONS : undefined,
      }]);
    } catch (cause) {
      if (conversationId !== conversationRef.current) return;
      setError(cause instanceof Error ? cause.message : 'Could not reach the assistant. Please try again.');
    } finally {
      if (conversationId === conversationRef.current) {
        setSending(false);
        inputRef.current?.focus();
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleQuickTopic(question: string, answer: string) {
    if (sending) return;
    setMessages((current) => [...current, { role: 'user', content: question }, { role: 'assistant', content: answer }]);
    setError('');
  }

  function startVehicleSearch() {
    if (sending) return;
    setMessages((current) => [
      ...current,
      { role: 'user', content: 'I want to search for a part by my vehicle.' },
      { role: 'assistant', content: 'Are you looking for an engine or a transmission for your vehicle?', quickOptions: PART_TYPE_OPTIONS },
    ]);
    setError('');
  }

  return (
    <>
      {panelMounted && (
        <section
          role="dialog"
          aria-label="AI part finding assistant"
          aria-hidden={!open}
          className={`fixed inset-x-3 bottom-[5.5rem] z-[70] flex h-[min(680px,calc(100dvh-7rem))] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl transition-[opacity,transform] duration-200 ease-out sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100dvh-8rem))] sm:w-[480px] ${panelVisible ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-[0.98] opacity-0'}`}
        >
          <header className="flex items-center justify-between gap-3 bg-neutral-950 px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#facc15] text-lg text-neutral-950" aria-hidden="true">✦</span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-black lowercase tracking-wide">automobilic</h2>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={resetConversation} aria-label="Reset conversation" title="Reset conversation" className="rounded-lg p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#facc15]">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M3 11a9 9 0 1 1 2.64 6.36M3 4v7h7" /></svg>
              </button>
              <button type="button" onClick={closeAssistant} aria-label="Minimize chat" title="Minimize chat" className="rounded-lg p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#facc15]">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5"><path d="M5 12h14" /></svg>
              </button>
            </div>
          </header>

          <div ref={scrollAreaRef} className="flex-1 space-y-4 overflow-y-auto bg-neutral-50 p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${index}-${message.role}`} className={message.role === 'user' ? 'ml-8' : 'mr-4'}>
                <div className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-3 text-sm leading-5 ${message.role === 'user' ? 'rounded-br-md bg-neutral-950 text-white' : 'rounded-bl-md border border-neutral-200 bg-white text-neutral-800'}`}>
                  <MessageContent content={message.content} />
                </div>
                {message.quickOptions && message.quickOptions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2" aria-label="Choose a part type">
                    {message.quickOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        disabled={sending}
                        onClick={() => void sendMessage(option.value)}
                        className="rounded-full border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-neutral-800 transition hover:border-[#eab308] hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                )}
                {message.parts && message.parts.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {message.parts.map((part) => <PartResult key={part.id} part={part} />)}
                  </div>
                )}
              </div>
            ))}
            {messages.length === 1 && (
              <section aria-label="Topics I can help with" className="pt-1">
                <p className="mb-2 text-[11px] font-bold text-neutral-500">Topics I can help with</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TOPICS.map(({ label, question, answer }) => (
                    <button
                      key={label}
                      type="button"
                      disabled={sending}
                      onClick={() => handleQuickTopic(question, answer)}
                      className="rounded-full border border-amber-300 bg-white px-3 py-2 text-left text-xs font-bold text-neutral-700 transition hover:border-[#eab308] hover:bg-amber-50 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[11px] font-bold text-neutral-500">Find your part</p>
                <button type="button" onClick={startVehicleSearch} className="mt-1.5 flex w-full items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 text-left transition hover:border-amber-300 hover:bg-amber-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-lg text-amber-700" aria-hidden="true">⌕</span>
                  <span><span className="block text-xs font-extrabold text-neutral-900">Search by year, make and model</span><span className="mt-1 block text-[11px] leading-4 text-neutral-500">Find engines or transmissions for your vehicle</span></span>
                </button>
              </section>
            )}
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
        {!open && <button
          type="button"
          onClick={open ? closeAssistant : openAssistant}
          aria-expanded={open}
          aria-label={open ? 'Close parts assistant' : 'Open parts assistant'}
          className="group relative h-[68px] w-[68px] shrink-0 overflow-visible rounded-full border-[3px] border-[#eab308] bg-[#facc15] shadow-[0_6px_22px_rgba(15,23,42,0.2)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_10px_28px_rgba(15,23,42,0.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-700 before:pointer-events-none before:absolute before:-inset-[7px] before:rounded-full before:border-[3px] before:border-[#facc15]/80 before:shadow-[0_0_18px_rgba(250,204,21,0.45)] before:animate-[assistant-avatar-pulse_2s_ease-out_infinite]"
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
        </button>}
      </div>
    </>
  );
}
