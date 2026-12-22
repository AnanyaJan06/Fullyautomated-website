import { env } from '../config/env';
import { IOrderAddress } from '../models/Order.model';

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

let tokenCache: CachedToken | null = null;

const COUNTRY_ISO_MAP: Record<string, string> = {
  'united states': 'US',
  usa: 'US',
  us: 'US',
  canada: 'CA',
  ca: 'CA',
  'united kingdom': 'GB',
  uk: 'GB',
  gb: 'GB',
  australia: 'AU',
  au: 'AU',
  mexico: 'MX',
  mx: 'MX',
  germany: 'DE',
  de: 'DE',
  france: 'FR',
  fr: 'FR',
  india: 'IN',
  in: 'IN',
};

function toCountryCode(country?: string): string {
  if (!country) return 'US';
  const normalized = country.trim().toLowerCase();
  if (COUNTRY_ISO_MAP[normalized]) return COUNTRY_ISO_MAP[normalized];
  if (/^[a-z]{2}$/i.test(country.trim())) return country.trim().toUpperCase();
  return 'US';
}

export class PayPalServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 502,
    public readonly issue?: string,
    public readonly debugId?: string
  ) {
    super(message);
    this.name = 'PayPalServiceError';
  }
}

export interface CreatePayPalOrderInput {
  referenceId: string;
  currency?: string;
  partsAndWarrantySubtotal: number;
  shippingCost: number;
  handlingCost: number;
  grandTotal: number;
  items: Array<{
    name: string;
    sku: string;
    quantity: number;
    unitPriceWithWarranty: number;
  }>;
  shippingAddress?: IOrderAddress;
}

export interface PayPalCaptureResult {
  paypalOrderId: string;
  orderStatus: string;
  captureId: string;
  captureStatus: string;
  capturedAmount: number;
  capturedCurrency: string;
  payerId?: string;
  payerEmail?: string;
  raw: Record<string, unknown>;
}

export function isPayPalConfigured(): boolean {
  return Boolean(
    env.paypalClientId &&
      env.paypalClientSecret &&
      !env.paypalClientId.startsWith('replace-with-') &&
      !env.paypalClientSecret.startsWith('replace-with-')
  );
}

export function getPayPalPublicConfig() {
  return {
    configured: isPayPalConfigured(),
    clientId: isPayPalConfigured() ? env.paypalClientId : '',
    mode: env.paypalMode,
    currency: env.paypalCurrency,
  };
}

async function getAccessToken(): Promise<string> {
  if (!isPayPalConfigured()) {
    throw new PayPalServiceError(
      'PayPal is not configured on the server. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in backend/.env.',
      503,
      'PAYPAL_NOT_CONFIGURED'
    );
  }

  const now = Date.now();
  if (tokenCache && tokenCache.expiresAt > now + 60_000) {
    return tokenCache.accessToken;
  }

  const credentials = Buffer.from(
    `${env.paypalClientId}:${env.paypalClientSecret}`,
    'utf8'
  ).toString('base64');

  const response = await fetch(`${env.paypalApiBase}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(15_000),
  });

  const body = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
    error?: string;
  };

  if (!response.ok || !body.access_token) {
    throw new PayPalServiceError(
      body.error_description || body.error || 'Failed to authenticate with PayPal API.',
      502,
      body.error
    );
  }

  const expiresInSeconds = Number(body.expires_in) || 3200;
  tokenCache = {
    accessToken: body.access_token,
    expiresAt: now + expiresInSeconds * 1000,
  };

  return body.access_token;
}

async function paypalFetch<T>(
  path: string,
  options: RequestInit & { idempotencyKey?: string } = {}
): Promise<T> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (options.idempotencyKey) {
    headers['PayPal-Request-Id'] = options.idempotencyKey;
  }

  const response = await fetch(`${env.paypalApiBase}${path}`, {
    ...options,
    headers,
    signal: AbortSignal.timeout(20_000),
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (!response.ok) {
    const details = Array.isArray(data.details)
      ? (data.details as Array<{ issue?: string; description?: string }>)
      : [];
    const primaryIssue = details[0]?.issue || (data.name as string | undefined);
    const message =
      details[0]?.description ||
      (data.message as string | undefined) ||
      `PayPal API request failed (${response.status})`;
    const debugId = data.debug_id as string | undefined;

    // Clear token cache on 401 so next request re-authenticates cleanly
    if (response.status === 401) {
      tokenCache = null;
    }

    throw new PayPalServiceError(
      message,
      response.status >= 400 && response.status < 500 ? response.status : 502,
      primaryIssue,
      debugId
    );
  }

  return data as T;
}

export async function createPayPalOrder(input: CreatePayPalOrderInput) {
  const currency = (input.currency || env.paypalCurrency || 'USD').toUpperCase();
  const itemTotal = Number(input.partsAndWarrantySubtotal.toFixed(2));
  const shippingTotal = Number(input.shippingCost.toFixed(2));
  const handlingTotal = Number(input.handlingCost.toFixed(2));
  const grandTotal = Number(input.grandTotal.toFixed(2));

  const paypalItems = input.items.map((item) => ({
    name: item.name.slice(0, 127),
    sku: item.sku.slice(0, 127),
    quantity: String(item.quantity),
    category: 'PHYSICAL_GOODS',
    unit_amount: {
      currency_code: currency,
      value: Number(item.unitPriceWithWarranty).toFixed(2),
    },
  }));

  const purchaseUnit: Record<string, unknown> = {
    reference_id: input.referenceId.slice(0, 64),
    description: 'Automobilic Auto Parts Order',
    items: paypalItems,
    amount: {
      currency_code: currency,
      value: grandTotal.toFixed(2),
      breakdown: {
        item_total: {
          currency_code: currency,
          value: itemTotal.toFixed(2),
        },
        shipping: {
          currency_code: currency,
          value: shippingTotal.toFixed(2),
        },
        handling: {
          currency_code: currency,
          value: handlingTotal.toFixed(2),
        },
      },
    },
  };

  if (input.shippingAddress) {
    purchaseUnit.shipping = {
      name: {
        full_name: `${input.shippingAddress.firstName} ${input.shippingAddress.lastName}`
          .trim()
          .slice(0, 120),
      },
      address: {
        address_line_1: input.shippingAddress.addressLine1.slice(0, 300),
        ...(input.shippingAddress.addressLine2
          ? { address_line_2: input.shippingAddress.addressLine2.slice(0, 300) }
          : {}),
        admin_area_2: input.shippingAddress.city.slice(0, 120),
        admin_area_1: input.shippingAddress.state.slice(0, 120),
        postal_code: input.shippingAddress.postalCode.slice(0, 60),
        country_code: toCountryCode(input.shippingAddress.country),
      },
    };
  }

  const payload = {
    intent: 'CAPTURE',
    purchase_units: [purchaseUnit],
    application_context: {
      brand_name: 'Automobilic Auto Parts',
      shipping_preference: input.shippingAddress ? 'SET_PROVIDED_ADDRESS' : 'NO_SHIPPING',
      user_action: 'PAY_NOW',
    },
  };

  const data = await paypalFetch<{
    id: string;
    status: string;
    links?: Array<{ rel: string; href: string }>;
  }>('/v2/checkout/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  const approvalUrl = data.links?.find((l) => l.rel === 'approve')?.href || '';

  return {
    paypalOrderId: data.id,
    status: data.status,
    approvalUrl,
    amount: grandTotal,
    currency,
    mode: env.paypalMode,
  };
}

export async function capturePayPalOrder(paypalOrderId: string): Promise<PayPalCaptureResult> {
  const safeId = encodeURIComponent(paypalOrderId.trim());
  const data = await paypalFetch<Record<string, unknown>>(
    `/v2/checkout/orders/${safeId}/capture`,
    {
      method: 'POST',
      body: JSON.stringify({}),
      idempotencyKey: `capture_${paypalOrderId.trim()}`,
    }
  );

  const purchaseUnits = Array.isArray(data.purchase_units)
    ? (data.purchase_units as Array<Record<string, unknown>>)
    : [];
  const payments = purchaseUnits[0]?.payments as
    | { captures?: Array<Record<string, unknown>> }
    | undefined;
  const capture = payments?.captures?.[0];
  const captureAmountObj = capture?.amount as
    | { value?: string; currency_code?: string }
    | undefined;
  const payer = data.payer as
    | { payer_id?: string; email_address?: string }
    | undefined;

  return {
    paypalOrderId: String(data.id || paypalOrderId),
    orderStatus: String(data.status || 'UNKNOWN').toUpperCase(),
    captureId: String(capture?.id || ''),
    captureStatus: String(capture?.status || data.status || 'UNKNOWN').toUpperCase(),
    capturedAmount: Number(captureAmountObj?.value || 0),
    capturedCurrency: String(captureAmountObj?.currency_code || env.paypalCurrency).toUpperCase(),
    payerId: payer?.payer_id,
    payerEmail: payer?.email_address,
    raw: data,
  };
}

export async function getPayPalOrderDetails(paypalOrderId: string) {
  const safeId = encodeURIComponent(paypalOrderId.trim());
  return paypalFetch<Record<string, unknown>>(`/v2/checkout/orders/${safeId}`, {
    method: 'GET',
  });
}

export async function verifyPayPalWebhookSignature(params: {
  transmissionId?: string;
  transmissionTime?: string;
  certUrl?: string;
  authAlgo?: string;
  transmissionSig?: string;
  webhookEvent: Record<string, unknown>;
}): Promise<boolean> {
  if (!env.paypalWebhookId) {
    // Allow local sandbox testing when PAYPAL_WEBHOOK_ID is not yet configured,
    // but require verification in production.
    return env.nodeEnv !== 'production';
  }

  if (
    !params.transmissionId ||
    !params.transmissionTime ||
    !params.certUrl ||
    !params.authAlgo ||
    !params.transmissionSig
  ) {
    return false;
  }

  const verification = await paypalFetch<{ verification_status?: string }>(
    '/v1/notifications/verify-webhook-signature',
    {
      method: 'POST',
      body: JSON.stringify({
        auth_algo: params.authAlgo,
        cert_url: params.certUrl,
        transmission_id: params.transmissionId,
        transmission_sig: params.transmissionSig,
        transmission_time: params.transmissionTime,
        webhook_id: env.paypalWebhookId,
        webhook_event: params.webhookEvent,
      }),
    }
  );

  return verification.verification_status === 'SUCCESS';
}

export const paypalService = {
  isPayPalConfigured,
  getPayPalPublicConfig,
  createPayPalOrder,
  capturePayPalOrder,
  getPayPalOrderDetails,
  verifyPayPalWebhookSignature,
};
