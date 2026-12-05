import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export type PaymentOrder = {
  orderId: string;
  amountInPaise: number;
  currency: 'INR';
};

export type PaymentWebhookEvent = {
  providerEventId: string;
  eventType: 'payment.captured' | 'payment.failed';
  orderId: string;
  paymentId: string;
  amountInPaise: number | null;
  currency: string | null;
};

export interface PaymentProvider {
  readonly providerName: 'sandbox' | 'razorpay';
  readonly checkoutKeyId?: string;
  createOrder(input: {
    donationId: string;
    amountInPaise: number;
    idempotencyKey: string;
  }): Promise<PaymentOrder>;
  verifyCheckout(orderId: string, paymentId: string, signature: string): boolean;
  verifyWebhook(rawBody: string, signature: string): boolean;
  parseWebhook(rawBody: string, eventId?: string): PaymentWebhookEvent | null;
}

export class SandboxPaymentProvider implements PaymentProvider {
  readonly providerName = 'sandbox' as const;
  private readonly signingKey: Buffer;

  constructor(secret: string) {
    this.signingKey = createHmac('sha256', secret)
      .update('lohws-payment-sandbox')
      .digest();
  }

  async createOrder(input: {
    donationId: string;
    amountInPaise: number;
    idempotencyKey: string;
  }): Promise<PaymentOrder> {
    return {
      orderId: `sandbox_${this.sign(`${input.donationId}:${input.idempotencyKey}`)}`,
      amountInPaise: input.amountInPaise,
      currency: 'INR',
    };
  }

  signCheckout(orderId: string, paymentId: string) {
    return this.sign(`${orderId}:${paymentId}`);
  }

  verifyCheckout(orderId: string, paymentId: string, signature: string) {
    return this.matches(this.signCheckout(orderId, paymentId), signature);
  }

  signWebhook(payload: unknown) {
    return this.sign(JSON.stringify(payload));
  }

  verifyWebhook(rawBody: string, signature: string) {
    try {
      return this.matches(this.signWebhook(JSON.parse(rawBody)), signature);
    } catch {
      return false;
    }
  }

  parseWebhook(rawBody: string): PaymentWebhookEvent | null {
    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return null;
    }
    if (!isRecord(payload)) return null;
    if (
      typeof payload.id !== 'string' ||
      (payload.event !== 'payment.captured' && payload.event !== 'payment.failed') ||
      typeof payload.orderId !== 'string' ||
      typeof payload.paymentId !== 'string'
    ) {
      return null;
    }
    return {
      providerEventId: payload.id,
      eventType: payload.event,
      orderId: payload.orderId,
      paymentId: payload.paymentId,
      amountInPaise: typeof payload.amountInPaise === 'number' ? payload.amountInPaise : null,
      currency: typeof payload.currency === 'string' ? payload.currency : null,
    };
  }

  private sign(value: string) {
    return createHmac('sha256', this.signingKey).update(value).digest('hex');
  }

  private matches(expected: string, received: string) {
    const expectedBuffer = Buffer.from(expected, 'hex');
    const receivedBuffer = Buffer.from(received, 'hex');
    return receivedBuffer.length === expectedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer);
  }
}

export class RazorpayPaymentProvider implements PaymentProvider {
  readonly providerName = 'razorpay' as const;
  readonly checkoutKeyId: string;

  constructor(
    keyId: string,
    private readonly keySecret: string,
    private readonly webhookSecret: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {
    if (!keyId.startsWith('rzp_test_')) {
      throw new Error('Razorpay live credentials are disabled; use a test key ID.');
    }
    this.checkoutKeyId = keyId;
  }

  async createOrder(input: {
    donationId: string;
    amountInPaise: number;
    idempotencyKey: string;
  }): Promise<PaymentOrder> {
    if (input.amountInPaise < 100) {
      throw new Error('Razorpay orders must be at least INR 1.00.');
    }
    const existing = await this.findOrder(input.donationId, input.amountInPaise);
    if (existing) return existing;

    let response: Response;
    let result: unknown;
    try {
      response = await this.fetcher('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          ...this.authHeaders(),
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          amount: input.amountInPaise,
          currency: 'INR',
          receipt: input.donationId,
          notes: {
            donation_id: input.donationId,
            idempotency_key: input.idempotencyKey,
          },
        }),
        signal: AbortSignal.timeout(10_000),
      });
      result = await readJson(response);
    } catch (error) {
      const recovered = await this.findOrder(input.donationId, input.amountInPaise);
      if (recovered) return recovered;
      throw error;
    }
    if (!response.ok) {
      const recovered = await this.findOrder(input.donationId, input.amountInPaise);
      if (recovered) return recovered;
      throw new Error(`Razorpay order creation failed with HTTP ${response.status}.`);
    }
    return this.mapOrder(result, input.donationId, input.amountInPaise);
  }

  verifyCheckout(orderId: string, paymentId: string, signature: string) {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const expected = createHmac('sha256', this.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return matchesSignature(expected, signature);
  }

  verifyWebhook(rawBody: string, signature: string) {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const expected = createHmac('sha256', this.webhookSecret).update(rawBody).digest('hex');
    return matchesSignature(expected, signature);
  }

  parseWebhook(rawBody: string, eventId?: string): PaymentWebhookEvent | null {
    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return null;
    }
    if (!isRecord(payload)) return null;
    if (payload.event !== 'payment.captured' && payload.event !== 'payment.failed') return null;

    const payment = isRecord(payload.payload) && isRecord(payload.payload.payment)
      ? payload.payload.payment.entity
      : null;
    if (!isRecord(payment) || typeof payment.id !== 'string' || typeof payment.order_id !== 'string') {
      return null;
    }
    return {
      providerEventId: eventId || createHash('sha256').update(rawBody).digest('hex'),
      eventType: payload.event,
      orderId: payment.order_id,
      paymentId: payment.id,
      amountInPaise:
        typeof payment.amount === 'number' && Number.isSafeInteger(payment.amount)
          ? payment.amount
          : null,
      currency: typeof payment.currency === 'string' ? payment.currency : null,
    };
  }

  private async findOrder(receipt: string, amountInPaise: number): Promise<PaymentOrder | null> {
    const url = new URL('https://api.razorpay.com/v1/orders');
    url.searchParams.set('receipt', receipt);
    url.searchParams.set('count', '100');
    const response = await this.fetcher(url, {
      method: 'GET',
      headers: this.authHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    const result = await readJson(response);
    if (!response.ok) {
      throw new Error(`Razorpay order lookup failed with HTTP ${response.status}.`);
    }
    if (!isRecord(result) || !Array.isArray(result.items)) {
      throw new Error('Razorpay returned an invalid order list.');
    }
    const match = result.items.find(
      (item) => isRecord(item) && item.receipt === receipt,
    );
    return match ? this.mapOrder(match, receipt, amountInPaise) : null;
  }

  private mapOrder(value: unknown, receipt: string, amountInPaise: number): PaymentOrder {
    if (
      !isRecord(value) ||
      typeof value.id !== 'string' ||
      value.receipt !== receipt ||
      typeof value.amount !== 'number' ||
      value.amount !== amountInPaise ||
      value.currency !== 'INR'
    ) {
      throw new Error('Razorpay returned an invalid order response.');
    }
    return { orderId: value.id, amountInPaise: value.amount, currency: 'INR' };
  }

  private authHeaders() {
    return {
      authorization: `Basic ${Buffer.from(`${this.checkoutKeyId}:${this.keySecret}`).toString('base64')}`,
    };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error('Payment provider returned invalid JSON.');
  }
}

function matchesSignature(expected: string, received: string) {
  const expectedBuffer = Buffer.from(expected, 'hex');
  const receivedBuffer = Buffer.from(received, 'hex');
  return receivedBuffer.length === expectedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer);
}
