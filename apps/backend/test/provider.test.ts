import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { buildApp } from '../src/app.js';
import { Msg91EmailProvider } from '../src/infrastructure/providers/msg91-email-provider.js';
import { Msg91OtpProvider } from '../src/infrastructure/providers/msg91-otp-provider.js';
import { CloudinaryAttachmentStorage } from '../src/infrastructure/storage/attachment-storage.js';
import { MemoryRepository } from '../src/memory-repository.js';
import { RazorpayPaymentProvider } from '../src/payment-provider.js';

describe('external provider adapters', () => {
  it('stores and reads authenticated Cloudinary assets with the matching resource types', async () => {
    const uploads: Array<{ publicId: string; resourceType: string; data: Buffer }> = [];
    const downloads: Array<{ publicId: string; format: string; resourceType: string; expiresAt: number }> = [];
    const file = Buffer.from('cloudinary-file');
    let fetchedUrl = '';
    const storage = new CloudinaryAttachmentStorage(
      { cloudName: 'test-cloud', apiKey: 'test-key', apiSecret: 'test-secret' },
      {
        async upload(publicId, resourceType, data) {
          uploads.push({ publicId, resourceType, data });
        },
        privateDownloadUrl(publicId, format, resourceType, expiresAt) {
          downloads.push({ publicId, format, resourceType, expiresAt });
          return 'https://download.example.test/signed';
        },
      },
      async (input, init) => {
        fetchedUrl = String(input);
        assert.ok(init?.signal);
        return new Response(file, { status: 200 });
      },
    );

    await storage.save('image-id', 'image/png', file);
    await storage.save('video-id', 'video/mp4', file);
    await storage.save('document-id', 'application/pdf', file);
    assert.deepEqual(uploads.map(({ publicId, resourceType }) => ({ publicId, resourceType })), [
      { publicId: 'lohws/attachments/image-id', resourceType: 'image' },
      { publicId: 'lohws/attachments/video-id', resourceType: 'video' },
      { publicId: 'lohws/attachments/document-id.pdf', resourceType: 'raw' },
    ]);

    const downloaded = await storage.read('document-id', 'application/pdf');
    assert.deepEqual(downloaded, file);
    assert.equal(fetchedUrl, 'https://download.example.test/signed');
    assert.equal(downloads[0].publicId, 'lohws/attachments/document-id.pdf');
    assert.equal(downloads[0].format, 'pdf');
    assert.equal(downloads[0].resourceType, 'raw');
    assert.ok(Number.isSafeInteger(downloads[0].expiresAt));
    assert.ok(downloads[0].expiresAt >= Math.floor(Date.now() / 1000));
  });

  it('creates signed Cloudinary download URLs without putting the API secret in the URL', async () => {
    let requestedUrl = '';
    const storage = new CloudinaryAttachmentStorage(
      { cloudName: 'test-cloud', apiKey: 'test-key', apiSecret: 'test-secret' },
      undefined,
      async (input) => {
        requestedUrl = String(input);
        return new Response('image-data', { status: 200 });
      },
    );

    assert.equal((await storage.read('image-id', 'image/png')).toString(), 'image-data');
    const downloadUrl = new URL(requestedUrl);
    assert.equal(downloadUrl.hostname, 'api.cloudinary.com');
    assert.equal(downloadUrl.searchParams.get('public_id'), 'lohws/attachments/image-id');
    assert.equal(downloadUrl.searchParams.get('format'), 'png');
    assert.equal(downloadUrl.searchParams.get('type'), 'authenticated');
    assert.equal(downloadUrl.searchParams.get('api_key'), 'test-key');
    assert.ok(downloadUrl.searchParams.get('signature'));
    assert.equal(requestedUrl.includes('test-secret'), false);
  });

  it('uses the configured OTP provider instead of returning the development code', async () => {
    const repository = new MemoryRepository();
    const uploadDir = await mkdtemp(join(tmpdir(), 'lohws-msg91-'));
    let sentPhone = '';
    const app = await buildApp({
      repository,
      jwtSecret: 'provider-test-secret-long-enough-for-jwt-signing',
      nodeEnv: 'test',
      devOtpEnabled: true,
      devOtpCode: '123456',
      uploadDir,
      otpProvider: {
        async sendOtp(phone) {
          sentPhone = phone;
        },
        async verifyOtp(phone, code) {
          return phone === sentPhone && code === '654321';
        },
      },
    });

    try {
      const request = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/otp/request',
        payload: { phone: '9876543210', role: 'donor' },
      });
      assert.equal(request.statusCode, 202);
      assert.equal(request.json().developmentCode, undefined);
      assert.equal(sentPhone, '+919876543210');

      const verification = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/otp/verify',
        payload: { phone: '9876543210', code: '654321' },
      });
      assert.equal(verification.statusCode, 200);
      assert.deepEqual(verification.json().user.roles, ['donor']);
    } finally {
      await app.close();
      await rm(uploadDir, { recursive: true, force: true });
    }
  });

  it('sends and verifies MSG91 OTPs without exposing provider credentials', async () => {
    const requests: Array<{ url: URL; init?: RequestInit }> = [];
    const responses = [
      new Response(JSON.stringify({ type: 'success' }), { status: 200 }),
      new Response(JSON.stringify({ type: 'success' }), { status: 200 }),
      new Response(JSON.stringify({ type: 'error', message: 'OTP not match' }), { status: 200 }),
    ];
    const fetcher: typeof fetch = async (input, init) => {
      requests.push({ url: new URL(String(input)), init });
      const response = responses.shift();
      if (!response) throw new Error('Unexpected MSG91 request.');
      return response;
    };
    const provider = new Msg91OtpProvider('test-auth-key', 'test-template', fetcher);

    await provider.sendOtp('+919876543210');
    assert.equal(requests[0].url.pathname, '/api/v5/otp');
    assert.equal(requests[0].url.searchParams.get('mobile'), '919876543210');
    assert.equal(requests[0].url.searchParams.get('template_id'), 'test-template');
    assert.equal(requests[0].init?.headers && new Headers(requests[0].init.headers).get('authkey'), 'test-auth-key');
    assert.equal(await provider.verifyOtp('+919876543210', '123456'), true);
    assert.equal(await provider.verifyOtp('+919876543210', '000000'), false);
  });

  it('sends MSG91 template emails and reports provider delivery failures', async () => {
    const requests: Array<{ url: string; init?: RequestInit }> = [];
    const responses = [
      new Response(JSON.stringify({ status: 'success' }), { status: 200 }),
      new Response(JSON.stringify({ status: 'error', hasError: true }), { status: 400 }),
    ];
    const fetcher: typeof fetch = async (input, init) => {
      requests.push({ url: String(input), init });
      const response = responses.shift();
      if (!response) throw new Error('Unexpected MSG91 email request.');
      return response;
    };
    const provider = new Msg91EmailProvider({
      authKey: 'test-auth-key',
      domain: 'mail.example.com',
      fromEmail: 'updates@example.com',
      fromName: 'LOHWS',
      verificationTemplateId: 'verify-template',
      notificationTemplateId: 'notification-template',
    }, fetcher);

    await provider.sendVerificationEmail('donor@example.com', 'A donor', '123456');
    assert.equal(requests[0].url, 'https://control.msg91.com/api/v5/email/send');
    assert.equal(new Headers(requests[0].init?.headers).get('authkey'), 'test-auth-key');
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), {
      recipients: [{ to: [{ name: 'A donor', email: 'donor@example.com' }], variables: { name: 'A donor', otp: '123456' } }],
      from: { name: 'LOHWS', email: 'updates@example.com' },
      domain: 'mail.example.com',
      template_id: 'verify-template',
    });
    await assert.rejects(
      provider.sendNotificationEmail('donor@example.com', null, 'request.approved', 'Approved'),
      /MSG91 email delivery failed with HTTP 400/,
    );
    assert.equal(JSON.parse(String(requests[1].init?.body)).template_id, 'notification-template');
  });

  it('creates Razorpay orders and validates checkout and raw-body webhook signatures', async () => {
    const requests: Array<{ url: string; init?: RequestInit }> = [];
    const responses = [
      new Response(JSON.stringify({ items: [] }), { status: 200 }),
      new Response(JSON.stringify({
        id: 'order_test_123',
        amount: 12500,
        currency: 'INR',
        receipt: 'donation-test-id',
      }), { status: 200 }),
      new Response(JSON.stringify({
        items: [{
          id: 'order_test_123',
          amount: 12500,
          currency: 'INR',
          receipt: 'donation-test-id',
        }],
      }), { status: 200 }),
    ];
    const fetcher: typeof fetch = async (input, init) => {
      requests.push({ url: String(input), init });
      const response = responses.shift();
      if (!response) throw new Error('Unexpected Razorpay request.');
      return response;
    };
    const provider = new RazorpayPaymentProvider(
      'rzp_test_key_id',
      'test-key-secret',
      'test-webhook-secret',
      fetcher,
    );
    const order = await provider.createOrder({
      donationId: 'donation-test-id',
      amountInPaise: 12500,
      idempotencyKey: 'donation-test-key',
    });
    assert.equal(order.orderId, 'order_test_123');
    assert.match(requests[0].url, /^https:\/\/api\.razorpay\.com\/v1\/orders\?/);
    assert.equal(requests[1].url, 'https://api.razorpay.com/v1/orders');
    assert.equal(
      new Headers(requests[1].init?.headers).get('authorization'),
      `Basic ${Buffer.from('rzp_test_key_id:test-key-secret').toString('base64')}`,
    );
    assert.equal(
      JSON.parse(String(requests[1].init?.body)).receipt,
      'donation-test-id',
    );
    const repeatedOrder = await provider.createOrder({
      donationId: 'donation-test-id',
      amountInPaise: 12500,
      idempotencyKey: 'donation-test-key',
    });
    assert.equal(repeatedOrder.orderId, order.orderId);
    assert.equal(requests.length, 3);

    const checkoutSignature = createHmac('sha256', 'test-key-secret')
      .update('order_test_123|payment_test_456')
      .digest('hex');
    assert.equal(provider.verifyCheckout('order_test_123', 'payment_test_456', checkoutSignature), true);
    assert.equal(provider.verifyCheckout('order_test_123', 'payment_test_456', 'not-a-signature'), false);

    const rawBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'payment_test_456',
            order_id: 'order_test_123',
            amount: 12500,
            currency: 'INR',
          },
        },
      },
    });
    const webhookSignature = createHmac('sha256', 'test-webhook-secret')
      .update(rawBody)
      .digest('hex');
    assert.equal(provider.verifyWebhook(rawBody, webhookSignature), true);
    assert.equal(provider.verifyWebhook(`${rawBody} `, webhookSignature), false);
    assert.deepEqual(provider.parseWebhook(rawBody, 'event_test_789'), {
      providerEventId: 'event_test_789',
      eventType: 'payment.captured',
      orderId: 'order_test_123',
      paymentId: 'payment_test_456',
      amountInPaise: 12500,
      currency: 'INR',
    });
    assert.throws(
      () => new RazorpayPaymentProvider('rzp_live_key_id', 'key-secret', 'webhook-secret'),
      /Razorpay live credentials are disabled/,
    );
  });
});
