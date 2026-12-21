'use client';

import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api';
import {
  paypalService,
  type PayPalCheckoutPayload,
} from '@/services/paypal.service';
import {
  IconCheck,
  IconLock,
  IconShield,
  IconSpinner,
} from '@/components/order/OrderCheckoutUI';
import type { CartData, OrderData, PayPalConfig } from '@/types';

interface PayPalButtonsInstance {
  isEligible?: () => boolean;
  render: (container: HTMLElement) => Promise<void>;
  close?: () => Promise<void>;
}

interface PayPalSdkNamespace {
  Buttons: (options: {
    style?: {
      layout?: 'vertical' | 'horizontal';
      color?: 'gold' | 'blue' | 'silver' | 'white' | 'black';
      shape?: 'rect' | 'pill';
      label?: 'paypal' | 'checkout' | 'buynow' | 'pay';
      height?: number;
      tagline?: boolean;
    };
    onClick?: (
      data: Record<string, unknown>,
      actions: { resolve: () => Promise<void>; reject: () => Promise<void> }
    ) => Promise<void>;
    createOrder: () => Promise<string>;
    onApprove: (
      data: { orderID: string },
      actions: { restart: () => Promise<void> }
    ) => Promise<void>;
    onCancel?: () => void;
    onError?: (err: unknown) => void;
  }) => PayPalButtonsInstance;
}

declare global {
  interface Window {
    paypal?: PayPalSdkNamespace;
  }
}

const PAYPAL_SDK_SCRIPT_ID = 'automobilic-paypal-js-sdk';

function loadPayPalSdk(clientId: string, currency: string): Promise<PayPalSdkNamespace> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('PayPal SDK can only be loaded in the browser.'));
      return;
    }

    const expectedSrc = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId
    )}&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons`;

    const existing = document.getElementById(PAYPAL_SDK_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing && existing.src === expectedSrc && window.paypal) {
      resolve(window.paypal);
      return;
    }

    if (existing) {
      existing.remove();
      delete window.paypal;
    }

    const script = document.createElement('script');
    script.id = PAYPAL_SDK_SCRIPT_ID;
    script.src = expectedSrc;
    script.async = true;
    script.onload = () => {
      if (window.paypal) {
        resolve(window.paypal);
      } else {
        reject(new Error('PayPal SDK loaded but window.paypal was unavailable.'));
      }
    };
    script.onerror = () => {
      reject(new Error('Unable to load PayPal Checkout SDK. Check your internet connection or Client ID.'));
    };
    document.body.appendChild(script);
  });
}

interface PayPalCheckoutButtonsProps {
  grandTotal: number;
  disabled?: boolean;
  validateForm: () => boolean;
  buildPayload: () => PayPalCheckoutPayload;
  onOrderConfirmed: (result: { order: OrderData; cart: CartData }) => void;
  onError: (message: string) => void;
  onProcessingChange?: (processing: boolean) => void;
}

export function PayPalCheckoutButtons({
  grandTotal,
  disabled = false,
  validateForm,
  buildPayload,
  onOrderConfirmed,
  onError,
  onProcessingChange,
}: PayPalCheckoutButtonsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [config, setConfig] = useState<PayPalConfig | null>(null);
  const [sdkState, setSdkState] = useState<'loading' | 'ready' | 'unconfigured' | 'error'>(
    'loading'
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [isCapturing, setIsCapturing] = useState(false);

  // Keep latest callbacks in refs so the mounted PayPal button never flickers on form edits
  const latestRef = useRef({
    validateForm,
    buildPayload,
    onOrderConfirmed,
    onError,
    onProcessingChange,
  });

  useEffect(() => {
    latestRef.current = {
      validateForm,
      buildPayload,
      onOrderConfirmed,
      onError,
      onProcessingChange,
    };
  }, [validateForm, buildPayload, onOrderConfirmed, onError, onProcessingChange]);

  // Step 1: Load public PayPal configuration from backend
  useEffect(() => {
    let active = true;
    setSdkState('loading');
    setStatusMessage('');

    paypalService
      .getConfig()
      .then((cfg) => {
        if (!active) return;
        setConfig(cfg);
        if (!cfg.configured || !cfg.clientId) {
          setSdkState('unconfigured');
          return;
        }
        return loadPayPalSdk(cfg.clientId, cfg.currency).then(() => {
          if (!active) return;
          setSdkState('ready');
        });
      })
      .catch((err) => {
        if (!active) return;
        setSdkState('error');
        setStatusMessage(
          err instanceof Error
            ? err.message
            : 'Unable to initialize PayPal Checkout. Verify backend connection.'
        );
      });

    return () => {
      active = false;
    };
  }, []);

  // Step 2: Render PayPal Smart Buttons once SDK is ready
  useEffect(() => {
    if (sdkState !== 'ready' || !containerRef.current || !window.paypal) return;

    const container = containerRef.current;
    container.innerHTML = '';

    const buttons = window.paypal.Buttons({
      style: {
        layout: 'vertical',
        color: 'gold',
        shape: 'rect',
        label: 'paypal',
        height: 48,
      },
      onClick: async (_data, actions) => {
        latestRef.current.onError('');
        setStatusMessage('');
        const isValid = latestRef.current.validateForm();
        if (!isValid) {
          return actions.reject();
        }
        return actions.resolve();
      },
      createOrder: async () => {
        try {
          setStatusMessage('');
          const payload = latestRef.current.buildPayload();
          const created = await paypalService.createOrder(payload);
          return created.paypalOrderId;
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : 'Unable to start PayPal checkout. Please try again.';
          latestRef.current.onError(message);
          throw err;
        }
      },
      onApprove: async (data, actions) => {
        setIsCapturing(true);
        latestRef.current.onProcessingChange?.(true);
        latestRef.current.onError('');
        setStatusMessage('');

        try {
          const payload = latestRef.current.buildPayload();
          const result = await paypalService.captureOrder(data.orderID, payload);
          latestRef.current.onOrderConfirmed({
            order: result.order,
            cart: result.cart,
          });
        } catch (err) {
          if (err instanceof ApiError && err.details?.recoverable) {
            setStatusMessage(
              'Your funding source was declined. Re-opening PayPal so you can pick another method...'
            );
            await actions.restart();
            return;
          }
          const message =
            err instanceof Error
              ? err.message
              : 'We could not verify your PayPal payment. Please try again.';
          latestRef.current.onError(message);
        } finally {
          setIsCapturing(false);
          latestRef.current.onProcessingChange?.(false);
        }
      },
      onCancel: () => {
        setStatusMessage(
          'PayPal checkout was cancelled. Your cart items are still saved — you can retry anytime.'
        );
      },
      onError: (err) => {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'PayPal encountered an error while processing your payment. Please try again.';
        latestRef.current.onError(message);
      },
    });

    if (buttons.isEligible && !buttons.isEligible()) {
      setSdkState('error');
      setStatusMessage('PayPal button is not eligible for the current currency or browser.');
      return;
    }

    buttons.render(container).catch((err) => {
      setSdkState('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to render PayPal payment buttons.'
      );
    });

    return () => {
      buttons.close?.().catch(() => {
        // Ignore cleanup errors on unmount
      });
    };
  }, [sdkState]);

  return (
    <div
      id="paypal-payment-panel"
      className="rounded-2xl border border-neutral-200/90 bg-neutral-50/80 p-4 sm:p-6"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-neutral-200/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#003087] text-sm font-black tracking-tight text-white shadow-sm">
            P
          </span>
          <div>
            <h3 className="text-xs font-extrabold text-neutral-950 sm:text-sm">
              PayPal Express &amp; Card Checkout
            </h3>
            <p className="text-[11px] text-neutral-500">
              Pay with your PayPal balance, bank account, Pay Later, or card via PayPal
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {config?.mode === 'sandbox' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Sandbox Test Mode
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-800">
            <IconShield className="h-3 w-3" />
            Buyer Protection
          </span>
        </div>
      </div>

      {/* Summary line */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xs">
        <span className="font-semibold text-neutral-600">Authorized PayPal Total</span>
        <span className="text-base font-black tabular-nums text-[#8a6b00]">
          ${grandTotal.toFixed(2)} {config?.currency || 'USD'}
        </span>
      </div>

      {/* Status notice (cancel / restart / info) */}
      {statusMessage && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900"
        >
          {statusMessage}
        </div>
      )}

      {/* Capturing Overlay */}
      {isCapturing && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center justify-center gap-2.5 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3.5 text-xs font-extrabold text-neutral-900"
        >
          <IconSpinner className="h-4 w-4 text-[#8a6b00]" />
          <span>Verifying &amp; capturing your PayPal payment on server...</span>
        </div>
      )}

      {/* Loading State */}
      {sdkState === 'loading' && (
        <div className="mt-4 space-y-2.5">
          <div className="h-12 w-full rounded-xl skeleton-shimmer" />
          <div className="h-12 w-full rounded-xl skeleton-shimmer" />
        </div>
      )}

      {/* Unconfigured Developer Helper Card */}
      {sdkState === 'unconfigured' && (
        <div className="mt-4 rounded-xl border border-yellow-300 bg-yellow-50/80 p-4 text-xs text-neutral-800">
          <p className="font-extrabold text-neutral-950">
            PayPal Sandbox Credentials Required
          </p>
          <p className="mt-1 leading-relaxed text-neutral-600">
            Add your Sandbox App credentials from{' '}
            <span className="font-semibold text-neutral-900">developer.paypal.com</span> into{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-neutral-900">
              backend/.env
            </code>{' '}
            and restart the backend server to activate the live PayPal buttons:
          </p>
          <pre className="mt-2.5 overflow-x-auto rounded-lg bg-neutral-950 p-3 font-mono text-[11px] leading-relaxed text-[#facc15]">
{`PAYPAL_MODE=sandbox
PAYPAL_CLIENT_ID=your_sandbox_client_id
PAYPAL_CLIENT_SECRET=your_sandbox_client_secret
PAYPAL_CURRENCY=USD`}
          </pre>
        </div>
      )}

      {/* SDK Error State */}
      {sdkState === 'error' && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800">
          {statusMessage || 'Unable to load PayPal Checkout buttons right now.'}
        </div>
      )}

      {/* Mounted PayPal Smart Buttons */}
      <div
        className={`mt-4 transition-opacity ${
          disabled || isCapturing ? 'pointer-events-none opacity-60' : ''
        } ${sdkState === 'ready' ? 'block' : 'hidden'}`}
      >
        <div ref={containerRef} className="min-h-[54px]" />
      </div>

      {/* Security Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80 pt-3 text-[11px] text-neutral-500">
        <span className="inline-flex items-center gap-1.5">
          <IconLock className="h-3.5 w-3.5 text-emerald-600" />
          Server-verified PayPal Orders v2 capture
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
          <IconCheck className="h-3.5 w-3.5" />
          Order confirmed only after COMPLETED capture
        </span>
      </div>
    </div>
  );
}
