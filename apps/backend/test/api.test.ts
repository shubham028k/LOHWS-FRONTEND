import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { MemoryRepository } from '../src/memory-repository.js';
import { SandboxPaymentProvider } from '../src/payment-provider.js';

const API = '/api/v1';
const SECRET = 'a-test-secret-that-is-long-enough-for-jwt-signing';
const OTP = '123456';

type TestContext = {
  app: FastifyInstance;
  repository: MemoryRepository;
  uploadDir: string;
};

let context: TestContext;
let emailVerificationCode: string | null;

async function login(phone: string, role?: 'donor' | 'seeker') {
  await context.app.inject({
    method: 'POST',
    url: `${API}/auth/otp/request`,
    payload: { phone, role },
  });
  const response = await context.app.inject({
    method: 'POST',
    url: `${API}/auth/otp/verify`,
    payload: { phone, code: OTP },
  });
  assert.equal(response.statusCode, 200);
  return response.json() as {
    accessToken: string;
    refreshToken: string;
    user: { id: string; roles: string[] };
  };
}

function auth(token: string) {
  return { authorization: `Bearer ${token}` };
}

beforeEach(async () => {
  emailVerificationCode = null;
  const repository = new MemoryRepository();
  const uploadDir = await mkdtemp(join(tmpdir(), 'lohws-api-'));
  const app = await buildApp({
    repository,
    jwtSecret: SECRET,
    nodeEnv: 'test',
    devOtpEnabled: true,
    devOtpCode: OTP,
    uploadDir,
    emailProvider: {
      sendVerificationEmail: async (_email, _name, code) => {
        emailVerificationCode = code;
      },
      sendNotificationEmail: async () => {},
    },
    emailNotificationsEnabled: true,
  });
  context = { app, repository, uploadDir };
});

afterEach(async () => {
  await context.app.close();
  await rm(context.uploadDir, { recursive: true, force: true });
});

describe('LOHWS backend API', () => {
  it('exposes health without a client integration', async () => {
    const response = await context.app.inject({ method: 'GET', url: `${API}/health` });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), { status: 'ok' });

    const docs = await context.app.inject({ method: 'GET', url: '/api/docs' });
    assert.equal(docs.statusCode, 200);
  });

  it('rejects invalid Indian phone numbers and invalid request bodies', async () => {
    const otp = await context.app.inject({
      method: 'POST',
      url: `${API}/auth/otp/request`,
      payload: { phone: '1234567890' },
    });
    assert.equal(otp.statusCode, 400);
    assert.equal(otp.json().error.code, 'INVALID_PHONE');

    const unauthenticated = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      payload: {},
    });
    assert.equal(unauthenticated.statusCode, 401);
  });

  it('returns a generic internal error without exposing exception details', async () => {
    context.repository.listRequests = async () => {
      throw new Error('internal-test-sentinel');
    };
    const tokens = await login('9876543210', 'seeker');

    const response = await context.app.inject({
      method: 'GET',
      url: `${API}/requests`,
      headers: auth(tokens.accessToken),
    });

    assert.equal(response.statusCode, 500);
    assert.equal(response.json().error.code, 'INTERNAL_ERROR');
    assert.equal(response.body.includes('internal-test-sentinel'), false);
  });

  it('issues and rotates sessions, and rejects reuse of a rotated refresh token', async () => {
    const tokens = await login('9876543210', 'donor');
    assert.deepEqual(tokens.user.roles, ['donor']);
    const [firstRefresh, racedRefresh] = await Promise.all([
      context.app.inject({
        method: 'POST',
        url: `${API}/auth/refresh`,
        payload: { refreshToken: tokens.refreshToken },
      }),
      context.app.inject({
        method: 'POST',
        url: `${API}/auth/refresh`,
        payload: { refreshToken: tokens.refreshToken },
      }),
    ]);
    const refreshed = [firstRefresh, racedRefresh].find((response) => response.statusCode === 200);
    const rejectedRefresh = [firstRefresh, racedRefresh].find((response) => response.statusCode === 401);
    assert.ok(refreshed);
    assert.ok(rejectedRefresh);
    const nextTokens = refreshed.json() as { accessToken: string; refreshToken: string };
    assert.notEqual(nextTokens.refreshToken, tokens.refreshToken);

    const replay = await context.app.inject({
      method: 'POST',
      url: `${API}/auth/refresh`,
      payload: { refreshToken: tokens.refreshToken },
    });
    assert.equal(replay.statusCode, 401);
    const replayOtp = await context.app.inject({
      method: 'POST',
      url: `${API}/auth/otp/verify`,
      payload: { phone: '9876543210', code: OTP },
    });
    assert.equal(replayOtp.statusCode, 401);

    const profile = await context.app.inject({
      method: 'GET',
      url: `${API}/me`,
      headers: auth(nextTokens.accessToken),
    });
    assert.equal(profile.statusCode, 200);
    const updatedProfile = await context.app.inject({
      method: 'PATCH',
      url: `${API}/me`,
      headers: auth(nextTokens.accessToken),
      payload: { name: 'API Test User', city: 'Jabalpur', language: 'hi' },
    });
    assert.equal(updatedProfile.statusCode, 200);
    assert.equal(updatedProfile.json().profile.city, 'Jabalpur');

    const logout = await context.app.inject({
      method: 'POST',
      url: `${API}/auth/logout`,
      payload: { refreshToken: nextTokens.refreshToken },
    });
    assert.equal(logout.statusCode, 204);
    const revokedAccess = await context.app.inject({
      method: 'GET',
      url: `${API}/me`,
      headers: auth(nextTokens.accessToken),
    });
    assert.equal(revokedAccess.statusCode, 401);
  });

  it('consumes an OTP once when verification requests race', async () => {
    await context.app.inject({
      method: 'POST',
      url: `${API}/auth/otp/request`,
      payload: { phone: '9876543210' },
    });
    const verify = () =>
      context.app.inject({
        method: 'POST',
        url: `${API}/auth/otp/verify`,
        payload: { phone: '9876543210', code: OTP },
      });
    const responses = await Promise.all([verify(), verify()]);
    assert.deepEqual(
      responses.map((response) => response.statusCode).sort(),
      [200, 401],
    );
  });

  it('enforces draft submission, ownership and admin review state transitions', async () => {
    const seeker = await login('9876543210');
    const anotherSeeker = await login('9123456780');
    const adminUser = await context.repository.createUser('+919876543211', 'seeker');
    await context.repository.setUserRoles(adminUser.id, ['admin']);
    const admin = await login('9876543211');

    const selfRoleChange = await context.app.inject({
      method: 'PUT',
      url: `${API}/admin/users/${admin.user.id}/roles`,
      headers: auth(admin.accessToken),
      payload: { roles: ['seeker'] },
    });
    assert.equal(selfRoleChange.statusCode, 409);

    const create = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'Help with school supplies',
        details: 'Need books and uniforms for two children this school year.',
        kind: 'goods',
        city: 'Jabalpur',
        area: 'Adhartal',
        data: { items: [{ name: 'School kits', quantity: 2 }] },
      },
    });
    assert.equal(create.statusCode, 201);
    const requestId = create.json().id as string;

    const forbiddenDetail = await context.app.inject({
      method: 'GET',
      url: `${API}/requests/${requestId}`,
      headers: auth(anotherSeeker.accessToken),
    });
    assert.equal(forbiddenDetail.statusCode, 404);

    const submit = await context.app.inject({
      method: 'POST',
      url: `${API}/requests/${requestId}/submit`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(submit.statusCode, 200);
    assert.equal(submit.json().status, 'submitted');

    const deniedReview = await context.app.inject({
      method: 'GET',
      url: `${API}/admin/reviews`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(deniedReview.statusCode, 403);

    const decision = await context.app.inject({
      method: 'POST',
      url: `${API}/admin/reviews/${requestId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'rejected', reason: 'Please attach a current school fee estimate.' },
    });
    assert.equal(decision.statusCode, 200);
    assert.equal(decision.json().status, 'rejected');

    const notification = await context.app.inject({
      method: 'GET',
      url: `${API}/notifications`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(notification.statusCode, 200);
    assert.equal(notification.json().items[0].type, 'request.rejected');
  });

  it('uses opaque cursors to retrieve subsequent request pages', async () => {
    const seeker = await login('9876543210');
    for (const title of ['First assistance request', 'Second assistance request']) {
      await context.app.inject({
        method: 'POST',
        url: `${API}/requests`,
        headers: auth(seeker.accessToken),
        payload: {
          title,
          details: 'Need essential household support for this month.',
          kind: 'goods',
        },
      });
    }

    const firstPage = await context.app.inject({
      method: 'GET',
      url: `${API}/requests?limit=1`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(firstPage.statusCode, 200);
    const firstPayload = firstPage.json() as { items: Array<{ id: string }>; nextCursor: string | null };
    assert.equal(firstPayload.items.length, 1);
    assert.ok(firstPayload.nextCursor);

    const secondPage = await context.app.inject({
      method: 'GET',
      url: `${API}/requests?limit=1&cursor=${encodeURIComponent(firstPayload.nextCursor!)}`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(secondPage.statusCode, 200);
    const secondPayload = secondPage.json() as { items: Array<{ id: string }>; nextCursor: string | null };
    assert.equal(secondPayload.items.length, 1);
    assert.notEqual(secondPayload.items[0].id, firstPayload.items[0].id);
    assert.equal(secondPayload.nextCursor, null);
  });

  it('creates a fundraiser only for an owned draft and links its lifecycle to review', async () => {
    const seeker = await login('9876543210');
    const adminUser = await context.repository.createUser('+919876543211', 'seeker');
    await context.repository.setUserRoles(adminUser.id, ['admin']);
    const admin = await login('9876543211');

    const request = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'Emergency medical support',
        details: 'Need help paying for urgent diagnostic tests and medicines.',
        kind: 'service',
      },
    });
    const requestId = request.json().id as string;
    const fundraiser = await context.app.inject({
      method: 'POST',
      url: `${API}/fundraisers`,
      headers: auth(seeker.accessToken),
      payload: {
        requestId,
        title: 'Support urgent treatment',
        story: 'The family needs help with essential diagnostic tests and medicines.',
        targetAmount: 2500000,
      },
    });
    assert.equal(fundraiser.statusCode, 201);

    await context.app.inject({
      method: 'POST',
      url: `${API}/requests/${requestId}/submit`,
      headers: auth(seeker.accessToken),
    });
    const decision = await context.app.inject({
      method: 'POST',
      url: `${API}/admin/reviews/${requestId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'approved' },
    });
    assert.equal(decision.statusCode, 200);
    const list = await context.app.inject({
      method: 'GET',
      url: `${API}/fundraisers`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(list.json().items[0].status, 'approved');
  });

  it('limits private uploads, checks file signatures and enforces owner access', async () => {
    const seeker = await login('9876543210');
    const other = await login('9123456780');
    const request = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'Need food support',
        details: 'Our family needs a ration kit for the coming month.',
        kind: 'goods',
      },
    });
    const requestId = request.json().id as string;
    const urlResponse = await context.app.inject({
      method: 'POST',
      url: `${API}/attachments/upload-url`,
      headers: auth(seeker.accessToken),
      payload: {
        requestId,
        originalName: 'proof.png',
        contentType: 'image/png',
        size: 8,
      },
    });
    assert.equal(urlResponse.statusCode, 201);
    const upload = urlResponse.json() as { attachmentId: string; uploadUrl: string; uploadToken: string };

    const wrongContentType = await context.app.inject({
      method: 'PUT',
      url: upload.uploadUrl,
      headers: { 'x-upload-token': upload.uploadToken, 'content-type': 'application/pdf' },
      payload: Buffer.from('%PDF-1.7'),
    });
    assert.equal(wrongContentType.statusCode, 415);

    const invalidFile = await context.app.inject({
      method: 'PUT',
      url: upload.uploadUrl,
      headers: { 'x-upload-token': upload.uploadToken, 'content-type': 'image/png' },
      payload: Buffer.from('not-png!'),
    });
    assert.equal(invalidFile.statusCode, 400);

    const validFile = await context.app.inject({
      method: 'PUT',
      url: upload.uploadUrl,
      headers: { 'x-upload-token': upload.uploadToken, 'content-type': 'image/png' },
      payload: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    });
    assert.equal(validFile.statusCode, 201);

    const forbidden = await context.app.inject({
      method: 'GET',
      url: `${API}/attachments/${upload.attachmentId}`,
      headers: auth(other.accessToken),
    });
    assert.equal(forbidden.statusCode, 404);
    const ownerDownload = await context.app.inject({
      method: 'GET',
      url: `${API}/attachments/${upload.attachmentId}`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(ownerDownload.statusCode, 200);
    assert.equal(ownerDownload.headers['cache-control'], 'private, no-store');
  });

  it('accepts valid MP4 uploads through the private attachment flow', async () => {
    const seeker = await login('9876543210');
    const request = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'Video evidence upload',
        details: 'We need to attach a short video as evidence for this request.',
        kind: 'goods',
      },
    });
    const requestId = request.json().id as string;
    const video = Buffer.alloc(12);
    video.writeUInt32BE(video.length, 0);
    video.write('ftyp', 4);
    video.write('isom', 8);

    const reservation = await context.app.inject({
      method: 'POST',
      url: `${API}/attachments/upload-url`,
      headers: auth(seeker.accessToken),
      payload: {
        requestId,
        originalName: 'evidence.mp4',
        contentType: 'video/mp4',
        size: video.length,
      },
    });
    assert.equal(reservation.statusCode, 201);
    const upload = reservation.json() as { attachmentId: string; uploadUrl: string; uploadToken: string };
    const uploaded = await context.app.inject({
      method: 'PUT',
      url: upload.uploadUrl,
      headers: { 'x-upload-token': upload.uploadToken, 'content-type': 'video/mp4' },
      payload: video,
    });
    assert.equal(uploaded.statusCode, 201);

    const download = await context.app.inject({
      method: 'GET',
      url: `${API}/attachments/${upload.attachmentId}`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(download.statusCode, 200);
    assert.equal(download.headers['content-type'], 'video/mp4');
    assert.deepEqual(download.rawPayload, video);
  });

  it('creates idempotent sandbox donation orders and deduplicates captured payment events', async () => {
    const seeker = await login('9876543210');
    const request = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'Emergency medical support',
        details: 'Need help paying for urgent diagnostic tests and medicines.',
        kind: 'service',
      },
    });
    const requestId = request.json().id as string;
    await context.app.inject({
      method: 'POST',
      url: `${API}/fundraisers`,
      headers: auth(seeker.accessToken),
      payload: {
        requestId,
        title: 'Support urgent treatment',
        story: 'The family needs help with essential diagnostic tests and medicines.',
        targetAmount: 250000,
      },
    });
    await context.app.inject({
      method: 'POST',
      url: `${API}/requests/${requestId}/submit`,
      headers: auth(seeker.accessToken),
    });
    const adminUser = await context.repository.createUser('+919876543211', 'seeker');
    await context.repository.setUserRoles(adminUser.id, ['admin']);
    const admin = await login('9876543211');
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/reviews/${requestId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'approved' },
    });

    const donor = await login('9123456780', 'donor');
    const campaigns = await context.app.inject({ method: 'GET', url: `${API}/campaigns` });
    assert.equal(campaigns.statusCode, 200);
    const fundraiserId = campaigns.json().items[0].id as string;
    const headers = { ...auth(donor.accessToken), 'idempotency-key': 'donation-order-001' };
    const createDonation = () =>
      context.app.inject({
        method: 'POST',
        url: `${API}/payments/donations`,
        headers,
        payload: { fundraiserId, amountInPaise: 125000 },
      });
    const created = await createDonation();
    const retry = await createDonation();
    assert.equal(created.statusCode, 201);
    assert.equal(retry.statusCode, 200);
    assert.equal(retry.json().id, created.json().id);
    assert.equal(retry.json().providerOrderId, created.json().providerOrderId);
    const conflictingRetry = await context.app.inject({
      method: 'POST',
      url: `${API}/payments/donations`,
      headers,
      payload: { fundraiserId, amountInPaise: 125001 },
    });
    assert.equal(conflictingRetry.statusCode, 409);

    const paymentId = 'sandbox-payment-001';
    const provider = new SandboxPaymentProvider(SECRET);
    const verified = await context.app.inject({
      method: 'POST',
      url: `${API}/payments/donations/${created.json().id}/verify`,
      headers: auth(donor.accessToken),
      payload: {
        paymentId,
        signature: provider.signCheckout(created.json().providerOrderId, paymentId),
      },
    });
    assert.equal(verified.statusCode, 200);
    assert.equal(verified.json().status, 'authorized');

    const event = {
      id: 'sandbox-event-001',
      event: 'payment.captured',
      orderId: created.json().providerOrderId as string,
      paymentId,
    };
    const sendWebhook = () =>
      context.app.inject({
        method: 'POST',
        url: `${API}/payments/webhooks/sandbox`,
        headers: { 'x-payment-signature': provider.signWebhook(event) },
        payload: event,
      });
    const captured = await sendWebhook();
    const duplicate = await sendWebhook();
    assert.equal(captured.statusCode, 200);
    assert.equal(captured.json().duplicate, false);
    assert.equal(duplicate.json().duplicate, true);
    const lateFailure = {
      ...event,
      id: 'sandbox-event-late-failure',
      event: 'payment.failed',
    };
    const failedEvent = await context.app.inject({
      method: 'POST',
      url: `${API}/payments/webhooks/sandbox`,
      headers: { 'x-payment-signature': provider.signWebhook(lateFailure) },
      payload: lateFailure,
    });
    assert.equal(failedEvent.statusCode, 200);
    const paidDonation = await context.repository.getDonationById(created.json().id);
    assert.ok(paidDonation);
    assert.equal(paidDonation.status, 'paid');
    const campaign = await context.app.inject({
      method: 'GET',
      url: `${API}/campaigns/${fundraiserId}`,
    });
    assert.equal(campaign.json().raised, 1250);
  });

  it('verifies organisations and restricts assignments, visits and uploaded evidence to assigned workers', async () => {
    const seeker = await login('9876543210');
    const adminUser = await context.repository.createUser('+919876543211', 'seeker');
    await context.repository.setUserRoles(adminUser.id, ['admin']);
    const admin = await login('9876543211');

    const createApprovedRequest = async (title: string) => {
      const created = await context.app.inject({
        method: 'POST',
        url: `${API}/requests`,
        headers: auth(seeker.accessToken),
        payload: {
          title,
          details: 'Need essential support and a field assessment for this family.',
          kind: 'goods',
        },
      });
      const requestId = created.json().id as string;
      await context.app.inject({
        method: 'POST',
        url: `${API}/requests/${requestId}/submit`,
        headers: auth(seeker.accessToken),
      });
      const decision = await context.app.inject({
        method: 'POST',
        url: `${API}/admin/reviews/${requestId}/decision`,
        headers: auth(admin.accessToken),
        payload: { decision: 'approved' },
      });
      assert.equal(decision.statusCode, 200);
      return requestId;
    };

    const ngoRequestId = await createApprovedRequest('Community food assistance');
    const fieldRequestId = await createApprovedRequest('Household support assessment');
    const registration = await context.app.inject({
      method: 'POST',
      url: `${API}/organisations`,
      headers: auth(seeker.accessToken),
      payload: { name: 'Jabalpur Community Trust', registrationNo: 'JCT-2026-001' },
    });
    assert.equal(registration.statusCode, 201);
    const organisationId = registration.json().id as string;
    const verification = await context.app.inject({
      method: 'POST',
      url: `${API}/admin/organisations/${organisationId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'verified' },
    });
    assert.equal(verification.statusCode, 200);

    const ngoAssignment = await context.app.inject({
      method: 'POST',
      url: `${API}/admin/assignments`,
      headers: auth(admin.accessToken),
      payload: { requestId: ngoRequestId, organisationId },
    });
    assert.equal(ngoAssignment.statusCode, 201);
    const ngoCases = await context.app.inject({
      method: 'GET',
      url: `${API}/ngo/cases`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(ngoCases.statusCode, 200);
    assert.equal(ngoCases.json().items.length, 1);

    const workerUser = await context.repository.createUser('+919123456781', 'seeker');
    await context.repository.setUserRoles(workerUser.id, ['field_worker']);
    const worker = await login('9123456781');
    const fieldAssignment = await context.app.inject({
      method: 'POST',
      url: `${API}/admin/assignments`,
      headers: auth(admin.accessToken),
      payload: { requestId: fieldRequestId, workerId: worker.user.id },
    });
    assert.equal(fieldAssignment.statusCode, 201);
    const assignments = await context.app.inject({
      method: 'GET',
      url: `${API}/field/assignments`,
      headers: auth(worker.accessToken),
    });
    assert.equal(assignments.statusCode, 200);
    assert.equal(assignments.json().items.length, 1);

    const visitBody = {
      clientId: '4a9d9816-7a82-4c0d-b82c-4c2b950279ad',
      requestId: fieldRequestId,
      report: 'Met the family and confirmed the requested household items.',
      visitedAt: '2026-12-03T10:00:00.000Z',
    };
    const visit = await context.app.inject({
      method: 'POST',
      url: `${API}/field/visits`,
      headers: auth(worker.accessToken),
      payload: visitBody,
    });
    const visitRetry = await context.app.inject({
      method: 'POST',
      url: `${API}/field/visits`,
      headers: auth(worker.accessToken),
      payload: visitBody,
    });
    assert.equal(visit.statusCode, 201);
    assert.equal(visitRetry.statusCode, 200);
    assert.equal(visitRetry.json().duplicate, true);

    const upload = await context.app.inject({
      method: 'POST',
      url: `${API}/attachments/upload-url`,
      headers: auth(worker.accessToken),
      payload: {
        requestId: fieldRequestId,
        originalName: 'visit-proof.png',
        contentType: 'image/png',
        size: 8,
      },
    });
    assert.equal(upload.statusCode, 201);
    const uploadData = upload.json() as { attachmentId: string; uploadUrl: string; uploadToken: string };
    const uploaded = await context.app.inject({
      method: 'PUT',
      url: uploadData.uploadUrl,
      headers: { 'x-upload-token': uploadData.uploadToken, 'content-type': 'image/png' },
      payload: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    });
    assert.equal(uploaded.statusCode, 201);
    const evidence = await context.app.inject({
      method: 'POST',
      url: `${API}/field/visits/${visit.json().visit.id}/evidence`,
      headers: auth(worker.accessToken),
      payload: {
        attachmentId: uploadData.attachmentId,
        capturedAt: '2026-12-03T10:00:00.000Z',
      },
    });
    assert.equal(evidence.statusCode, 201);

    const otherWorkerUser = await context.repository.createUser('+919123456782', 'seeker');
    await context.repository.setUserRoles(otherWorkerUser.id, ['field_worker']);
    const otherWorker = await login('9123456782');
    const forbiddenVisit = await context.app.inject({
      method: 'POST',
      url: `${API}/field/visits`,
      headers: auth(otherWorker.accessToken),
      payload: { ...visitBody, clientId: '6362f409-7f6d-4ed1-8564-4304cc852c3b' },
    });
    assert.equal(forbiddenVisit.statusCode, 403);
  });

  it('receives, reserves, dispatches and acknowledges goods with stock quantity guards', async () => {
    const seeker = await login('9876543210');
    const adminUser = await context.repository.createUser('+919876543211', 'seeker');
    await context.repository.setUserRoles(adminUser.id, ['admin']);
    const admin = await login('9876543211');
    const request = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'School supplies assistance',
        details: 'Need books and uniforms for children this school year.',
        kind: 'goods',
      },
    });
    const requestId = request.json().id as string;
    await context.app.inject({
      method: 'POST',
      url: `${API}/requests/${requestId}/submit`,
      headers: auth(seeker.accessToken),
    });
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/reviews/${requestId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'approved' },
    });
    const organisationResponse = await context.app.inject({
      method: 'POST',
      url: `${API}/organisations`,
      headers: auth(seeker.accessToken),
      payload: { name: 'Jabalpur Goods Trust', registrationNo: 'JGT-2026-001' },
    });
    const organisationId = organisationResponse.json().id as string;
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/organisations/${organisationId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'verified' },
    });
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/assignments`,
      headers: auth(admin.accessToken),
      payload: { requestId, organisationId },
    });
    const locationResponse = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/locations`,
      headers: auth(seeker.accessToken),
      payload: { name: 'Adhartal Store', city: 'Jabalpur' },
    });
    assert.equal(locationResponse.statusCode, 201);

    const donor = await login('9123456780', 'donor');
    const expiredPledge = await context.app.inject({
      method: 'POST',
      url: `${API}/goods/pledges`,
      headers: auth(donor.accessToken),
      payload: {
        requestId,
        itemName: 'Expired school kit',
        category: 'education',
        quantity: 1,
        unit: 'kits',
        condition: 'new',
        deliveryMode: 'dropoff',
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
      },
    });
    assert.equal(expiredPledge.statusCode, 400);
    const pledgeResponse = await context.app.inject({
      method: 'POST',
      url: `${API}/goods/pledges`,
      headers: auth(donor.accessToken),
      payload: {
        requestId,
        itemName: 'School kit',
        category: 'education',
        quantity: 3,
        unit: 'kits',
        condition: 'new',
        deliveryMode: 'dropoff',
        expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      },
    });
    assert.equal(pledgeResponse.statusCode, 201);
    const pledgeId = pledgeResponse.json().id as string;
    const decision = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/goods/pledges/${pledgeId}/decision`,
      headers: auth(seeker.accessToken),
      payload: { decision: 'accepted' },
    });
    assert.equal(decision.statusCode, 200);
    const logistics = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/goods/pledges/${pledgeId}/logistics`,
      headers: auth(seeker.accessToken),
      payload: { scheduleDetails: 'Drop off at the Adhartal store on the agreed date.' },
    });
    assert.equal(logistics.json().status, 'logistics_confirmed');
    const receipt = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/goods/pledges/${pledgeId}/receipt`,
      headers: auth(seeker.accessToken),
      payload: {
        locationId: locationResponse.json().id,
        acceptedQuantity: 2,
        rejectedQuantity: 1,
        rejectionReason: 'One kit arrived with damaged packaging.',
      },
    });
    assert.equal(receipt.statusCode, 201);
    assert.equal(receipt.json().batch.quantityOnHand, 2);
    const batchId = receipt.json().batch.id as string;
    const quarantine = await context.app.inject({
      method: 'PATCH',
      url: `${API}/ngo/inventory/batches/${batchId}/status`,
      headers: auth(seeker.accessToken),
      payload: { status: 'quarantined', reason: 'Inspecting packaging condition.' },
    });
    assert.equal(quarantine.statusCode, 200);
    const quarantinedReservation = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations`,
      headers: auth(seeker.accessToken),
      payload: { requestId, batchId, quantity: 1 },
    });
    assert.equal(quarantinedReservation.statusCode, 404);
    const release = await context.app.inject({
      method: 'PATCH',
      url: `${API}/ngo/inventory/batches/${batchId}/status`,
      headers: auth(seeker.accessToken),
      payload: { status: 'available', reason: 'Packaging inspection passed.' },
    });
    assert.equal(release.statusCode, 200);

    const invalidReservation = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations`,
      headers: auth(seeker.accessToken),
      payload: { requestId, batchId: receipt.json().batch.id, quantity: 3 },
    });
    assert.equal(invalidReservation.statusCode, 409);
    const reservation = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations`,
      headers: auth(seeker.accessToken),
      payload: { requestId, batchId: receipt.json().batch.id, quantity: 2 },
    });
    assert.equal(reservation.statusCode, 201);
    const conflictingReservation = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations`,
      headers: auth(seeker.accessToken),
      payload: { requestId, batchId, quantity: 1 },
    });
    assert.equal(conflictingReservation.statusCode, 409);
    const cancellation = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations/${reservation.json().id}/cancel`,
      headers: auth(seeker.accessToken),
      payload: { reason: 'Recipient appointment was rescheduled.' },
    });
    assert.equal(cancellation.statusCode, 200);
    assert.equal(cancellation.json().status, 'cancelled');
    const repeatedCancellation = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations/${reservation.json().id}/cancel`,
      headers: auth(seeker.accessToken),
      payload: { reason: 'Attempt to cancel again.' },
    });
    assert.equal(repeatedCancellation.statusCode, 409);
    const activeReservation = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations`,
      headers: auth(seeker.accessToken),
      payload: { requestId, batchId, quantity: 2 },
    });
    assert.equal(activeReservation.statusCode, 201);
    const dispatch = await context.app.inject({
      method: 'POST',
      url: `${API}/ngo/inventory/reservations/${activeReservation.json().id}/dispatch`,
      headers: auth(seeker.accessToken),
      payload: {},
    });
    assert.equal(dispatch.statusCode, 201);
    const acknowledgement = await context.app.inject({
      method: 'POST',
      url: `${API}/goods/dispatches/${dispatch.json().id}/acknowledge`,
      headers: auth(seeker.accessToken),
      payload: { recipientName: 'Applicant' },
    });
    assert.equal(acknowledgement.statusCode, 200);
    assert.equal(acknowledgement.json().status, 'delivered');
    const inventory = await context.app.inject({
      method: 'GET',
      url: `${API}/ngo/inventory`,
      headers: auth(seeker.accessToken),
    });
    assert.equal(inventory.json().batches[0].quantityOnHand, 0);
    assert.equal(inventory.json().batches[0].quantityReserved, 0);
    assert.equal(
      await context.repository.expireStockBatches(
        adminUser.id,
        new Date(Date.now() + 31 * 86_400_000).toISOString(),
      ),
      1,
    );
    const expiredBatch = await context.app.inject({
      method: 'PATCH',
      url: `${API}/ngo/inventory/batches/${batchId}/status`,
      headers: auth(seeker.accessToken),
      payload: { status: 'available', reason: 'Attempt to release expired goods.' },
    });
    assert.equal(expiredBatch.statusCode, 409);
  });

  it('supports due sponsorship instalments, donor-NGO messaging, complaints, appeals and scoped reports', async () => {
    const seeker = await login('9876543210');
    const adminUser = await context.repository.createUser('+919876543211', 'seeker');
    await context.repository.setUserRoles(adminUser.id, ['admin']);
    const admin = await login('9876543211');
    const request = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'Urgent treatment assistance',
        details: 'Need help paying for essential diagnostic tests and medicines.',
        kind: 'money',
      },
    });
    const requestId = request.json().id as string;
    const fundraiser = await context.app.inject({
      method: 'POST',
      url: `${API}/fundraisers`,
      headers: auth(seeker.accessToken),
      payload: {
        requestId,
        title: 'Support urgent treatment',
        story: 'The family needs help with essential tests and medicines.',
        targetAmount: 100000,
      },
    });
    const fundraiserId = fundraiser.json().id as string;
    await context.app.inject({
      method: 'POST',
      url: `${API}/requests/${requestId}/submit`,
      headers: auth(seeker.accessToken),
    });
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/reviews/${requestId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'approved' },
    });
    const organisationResponse = await context.app.inject({
      method: 'POST',
      url: `${API}/organisations`,
      headers: auth(seeker.accessToken),
      payload: { name: 'Medical Support Trust', registrationNo: 'MST-2026-001' },
    });
    const organisationId = organisationResponse.json().id as string;
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/organisations/${organisationId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'verified' },
    });
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/assignments`,
      headers: auth(admin.accessToken),
      payload: { requestId, organisationId },
    });

    const donor = await login('9123456780', 'donor');
    const donation = await context.app.inject({
      method: 'POST',
      url: `${API}/payments/donations`,
      headers: { ...auth(donor.accessToken), 'idempotency-key': 'sponsor-initial-gift-1' },
      payload: { fundraiserId, amountInPaise: 10000 },
    });
    const provider = new SandboxPaymentProvider(SECRET);
    const firstPaymentId = 'sponsor-gift-payment';
    await context.app.inject({
      method: 'POST',
      url: `${API}/payments/donations/${donation.json().id}/verify`,
      headers: auth(donor.accessToken),
      payload: {
        paymentId: firstPaymentId,
        signature: provider.signCheckout(donation.json().providerOrderId, firstPaymentId),
      },
    });
    const firstEvent = {
      id: 'sponsor-gift-event',
      event: 'payment.captured',
      orderId: donation.json().providerOrderId as string,
      paymentId: firstPaymentId,
    };
    await context.app.inject({
      method: 'POST',
      url: `${API}/payments/webhooks/sandbox`,
      headers: { 'x-payment-signature': provider.signWebhook(firstEvent) },
      payload: firstEvent,
    });

    const sponsorship = await context.app.inject({
      method: 'POST',
      url: `${API}/sponsorships`,
      headers: auth(donor.accessToken),
      payload: {
        fundraiserId,
        amountInPaise: 3000,
        interval: 'monthly',
        startsAt: new Date().toISOString(),
      },
    });
    assert.equal(sponsorship.statusCode, 201);
    const instalment = await context.app.inject({
      method: 'POST',
      url: `${API}/sponsorships/${sponsorship.json().id}/instalments/due`,
      headers: auth(donor.accessToken),
    });
    assert.equal(instalment.statusCode, 201);
    const instalmentDonation = await context.app.inject({
      method: 'POST',
      url: `${API}/payments/donations`,
      headers: { ...auth(donor.accessToken), 'idempotency-key': 'sponsorship-installment-01' },
      payload: {
        fundraiserId,
        amountInPaise: 3000,
        sponsorshipInstalmentId: instalment.json().id,
      },
    });
    assert.equal(instalmentDonation.statusCode, 201);
    const failedPaymentId = 'sponsor-installment-failed-payment';
    const failedEvent = {
      id: 'sponsor-installment-failed-event',
      event: 'payment.failed',
      orderId: instalmentDonation.json().providerOrderId as string,
      paymentId: failedPaymentId,
    };
    await context.app.inject({
      method: 'POST',
      url: `${API}/payments/webhooks/sandbox`,
      headers: { 'x-payment-signature': provider.signWebhook(failedEvent) },
      payload: failedEvent,
    });
    const failedInstalments = await context.app.inject({
      method: 'GET',
      url: `${API}/sponsorships/${sponsorship.json().id}/instalments`,
      headers: auth(donor.accessToken),
    });
    assert.equal(failedInstalments.json().items[0].status, 'failed');
    const retryDonation = await context.app.inject({
      method: 'POST',
      url: `${API}/payments/donations`,
      headers: { ...auth(donor.accessToken), 'idempotency-key': 'sponsorship-installment-01-retry' },
      payload: {
        fundraiserId,
        amountInPaise: 3000,
        sponsorshipInstalmentId: instalment.json().id,
      },
    });
    assert.equal(retryDonation.statusCode, 201);
    const retryPaymentId = 'sponsor-installment-retry-payment';
    await context.app.inject({
      method: 'POST',
      url: `${API}/payments/donations/${retryDonation.json().id}/verify`,
      headers: auth(donor.accessToken),
      payload: {
        paymentId: retryPaymentId,
        signature: provider.signCheckout(retryDonation.json().providerOrderId, retryPaymentId),
      },
    });
    const secondEvent = {
      id: 'sponsor-installment-retry-event',
      event: 'payment.captured',
      orderId: retryDonation.json().providerOrderId as string,
      paymentId: retryPaymentId,
    };
    await context.app.inject({
      method: 'POST',
      url: `${API}/payments/webhooks/sandbox`,
      headers: { 'x-payment-signature': provider.signWebhook(secondEvent) },
      payload: secondEvent,
    });
    const instalments = await context.app.inject({
      method: 'GET',
      url: `${API}/sponsorships/${sponsorship.json().id}/instalments`,
      headers: auth(donor.accessToken),
    });
    assert.equal(instalments.json().items[0].status, 'paid');
    assert.equal(instalments.json().items[0].attemptCount, 1);
    await context.app.inject({
      method: 'PATCH',
      url: `${API}/sponsorships/${sponsorship.json().id}/status`,
      headers: auth(donor.accessToken),
      payload: { status: 'paused' },
    });
    const pausedDue = await context.app.inject({
      method: 'POST',
      url: `${API}/sponsorships/${sponsorship.json().id}/instalments/due`,
      headers: auth(donor.accessToken),
    });
    assert.equal(pausedDue.statusCode, 409);
    await context.app.inject({
      method: 'PATCH',
      url: `${API}/sponsorships/${sponsorship.json().id}/status`,
      headers: auth(donor.accessToken),
      payload: { status: 'active' },
    });
    await context.app.inject({
      method: 'PATCH',
      url: `${API}/sponsorships/${sponsorship.json().id}/status`,
      headers: auth(donor.accessToken),
      payload: { status: 'cancelled' },
    });
    const cancelledDue = await context.app.inject({
      method: 'POST',
      url: `${API}/sponsorships/${sponsorship.json().id}/instalments/due`,
      headers: auth(donor.accessToken),
    });
    assert.equal(cancelledDue.statusCode, 409);

    const conversation = await context.app.inject({
      method: 'POST',
      url: `${API}/conversations`,
      headers: auth(donor.accessToken),
      payload: { fundraiserId },
    });
    assert.equal(conversation.statusCode, 201);
    const message = await context.app.inject({
      method: 'POST',
      url: `${API}/conversations/${conversation.json().id}/messages`,
      headers: auth(donor.accessToken),
      payload: { body: 'Please share a privacy-safe update on this campaign.' },
    });
    assert.equal(message.statusCode, 201);
    const otherDonor = await login('9123456782', 'donor');
    const forbiddenConversation = await context.app.inject({
      method: 'GET',
      url: `${API}/conversations/${conversation.json().id}/messages`,
      headers: auth(otherDonor.accessToken),
    });
    assert.equal(forbiddenConversation.statusCode, 404);

    const complaint = await context.app.inject({
      method: 'POST',
      url: `${API}/complaints`,
      headers: auth(donor.accessToken),
      payload: {
        fundraiserId,
        category: 'privacy',
        details: 'Please review the campaign update for sensitive personal information.',
        severity: 'urgent',
      },
    });
    assert.equal(complaint.statusCode, 201);
    const complaintDecision = await context.app.inject({
      method: 'POST',
      url: `${API}/admin/complaints/${complaint.json().id}/decision`,
      headers: auth(admin.accessToken),
      payload: { status: 'resolved', resolution: 'Reviewed and removed identifying details.' },
    });
    assert.equal(complaintDecision.statusCode, 200);
    const emailRequest = await context.app.inject({
      method: 'POST',
      url: `${API}/me/email-verification/request`,
      headers: auth(donor.accessToken),
      payload: { email: 'donor@example.com' },
    });
    assert.equal(emailRequest.statusCode, 202);
    assert.ok(emailVerificationCode);
    const emailVerification = await context.app.inject({
      method: 'POST',
      url: `${API}/me/email-verification/verify`,
      headers: auth(donor.accessToken),
      payload: { email: 'donor@example.com', code: emailVerificationCode },
    });
    assert.equal(emailVerification.statusCode, 200);
    const preferences = await context.app.inject({
      method: 'PATCH',
      url: `${API}/me/notification-preferences`,
      headers: auth(donor.accessToken),
      payload: { email: true, sms: false },
    });
    assert.equal(preferences.statusCode, 200);
    assert.equal(preferences.json().email, true);
    const donorReport = await context.app.inject({
      method: 'GET',
      url: `${API}/reports/me`,
      headers: auth(donor.accessToken),
    });
    assert.equal(donorReport.json().paidDonations, 2);

    const rejectedRequest = await context.app.inject({
      method: 'POST',
      url: `${API}/requests`,
      headers: auth(seeker.accessToken),
      payload: {
        title: 'Appeal eligible assistance',
        details: 'Requesting review of the decision and newly supplied information.',
        kind: 'goods',
      },
    });
    const rejectedId = rejectedRequest.json().id as string;
    await context.app.inject({
      method: 'POST',
      url: `${API}/requests/${rejectedId}/submit`,
      headers: auth(seeker.accessToken),
    });
    await context.app.inject({
      method: 'POST',
      url: `${API}/admin/reviews/${rejectedId}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'rejected', reason: 'Missing supporting documents.' },
    });
    const appeal = await context.app.inject({
      method: 'POST',
      url: `${API}/requests/${rejectedId}/appeals`,
      headers: auth(seeker.accessToken),
      payload: { details: 'Additional documentation is now available for review.' },
    });
    assert.equal(appeal.statusCode, 201);
    const appealDecision = await context.app.inject({
      method: 'POST',
      url: `${API}/admin/appeals/${appeal.json().id}/decision`,
      headers: auth(admin.accessToken),
      payload: { decision: 'accepted', note: 'Reopened for another review.' },
    });
    assert.equal(appealDecision.statusCode, 200);
    assert.equal((await context.repository.getRequest(rejectedId))?.status, 'under_review');
  });
});
