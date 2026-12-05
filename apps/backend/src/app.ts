import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import rawBody from 'fastify-raw-body';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { z, ZodError, type ZodTypeAny } from 'zod';
import type { Attachment, Donation, PageCursor, Role, User } from './domain.js';
import { LocalAttachmentStorage, type AttachmentStorage } from './infrastructure/storage/attachment-storage.js';
import type { EmailProvider } from './infrastructure/providers/msg91-email-provider.js';
import type { OtpProvider } from './infrastructure/providers/msg91-otp-provider.js';
import { SandboxPaymentProvider, type PaymentProvider } from './payment-provider.js';
import type { Repository } from './repository.js';

const API = '/api/v1';
const OTP_LIFETIME_MS = 5 * 60 * 1000;
const EMAIL_VERIFICATION_LIFETIME_MS = 5 * 60 * 1000;
const REFRESH_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const allowedMimeTypes = [
  'image/jpeg',
  'image/png',
  'application/pdf',
  'video/mp4',
  'video/quicktime',
  'video/webm',
] as const;
const roleSchema = z.enum(['donor', 'seeker', 'field_worker', 'ngo', 'admin']);

export type AppOptions = {
  repository: Repository;
  jwtSecret: string;
  nodeEnv: 'development' | 'test' | 'production';
  devOtpEnabled: boolean;
  devOtpCode: string;
  uploadDir: string;
  attachmentStorage?: AttachmentStorage;
  paymentProvider?: PaymentProvider;
  otpProvider?: OtpProvider;
  emailProvider?: EmailProvider;
  emailNotificationsEnabled?: boolean;
};

const phoneBody = z.object({
  phone: z.string().min(10).max(16),
  role: z.enum(['donor', 'seeker']).optional(),
});
const verifyBody = z.object({
  phone: z.string().min(10).max(16),
  code: z.string().regex(/^\d{6}$/),
});
const emailVerificationRequestBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});
const emailVerificationBody = emailVerificationRequestBody.extend({
  code: z.string().regex(/^\d{6}$/),
});
const refreshBody = z.object({ refreshToken: z.string().min(32).max(256) });
const profileBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  area: z.string().trim().max(120).optional(),
  language: z.enum(['en', 'hi']).optional(),
});
const requestBody = z.object({
  title: z.string().trim().min(3).max(120),
  details: z.string().trim().min(10).max(5000),
  kind: z.enum(['goods', 'service', 'money', 'combined']).default('goods'),
  city: z.string().trim().max(120).optional(),
  area: z.string().trim().max(120).optional(),
  address: z.string().trim().max(300).optional(),
  landmark: z.string().trim().max(200).optional(),
  route: z.enum(['lohws', 'ngo']).optional(),
  data: z.record(z.string(), z.unknown()).optional(),
});
const fundraiserBody = z.object({
  requestId: z.string().uuid(),
  title: z.string().trim().min(3).max(120),
  story: z.string().trim().min(10).max(5000),
  targetAmount: z.number().int().positive().max(100_000_000_00),
});
const decisionBody = z.object({
  decision: z.enum(['approved', 'rejected']),
  reason: z.string().trim().max(1000).optional(),
});
const roleBody = z.object({ roles: z.array(roleSchema).min(1) });
const statusBody = z.object({ status: z.enum(['active', 'blocked']) });
const organisationBody = z.object({
  name: z.string().trim().min(2).max(160),
  registrationNo: z.string().trim().min(3).max(80),
});
const organisationDecisionBody = z.object({
  decision: z.enum(['verified', 'rejected']),
  reason: z.string().trim().min(1).max(1000).optional(),
});
const assignmentBody = z
  .object({
    requestId: z.string().uuid(),
    organisationId: z.string().uuid().optional(),
    workerId: z.string().uuid().optional(),
  })
  .refine((value) => Boolean(value.organisationId) !== Boolean(value.workerId), {
    message: 'Assign a case to exactly one organisation or field worker.',
  });
const visitBody = z.object({
  clientId: z.string().uuid(),
  requestId: z.string().uuid(),
  report: z.string().trim().min(10).max(5000),
  visitedAt: z.string().datetime({ offset: true }),
});
const evidenceBody = z.object({
  attachmentId: z.string().uuid(),
  signatureAttachmentId: z.string().uuid().nullable().optional(),
  capturedAt: z.string().datetime({ offset: true }),
});
const donationBody = z.object({
  fundraiserId: z.string().uuid(),
  amountInPaise: z.number().int().positive().max(100_000_000),
  sponsorshipInstalmentId: z.string().uuid().optional(),
});
const donationVerifyBody = z.object({
  paymentId: z.string().trim().min(1).max(200),
  signature: z.string().regex(/^[a-f0-9]{64}$/i),
});
const goodsPledgeBody = z.object({
  requestId: z.string().uuid(),
  itemName: z.string().trim().min(2).max(120),
  category: z.enum(['food', 'clothing', 'medical', 'education', 'household', 'other']),
  quantity: z.number().int().positive().max(100_000),
  unit: z.string().trim().min(1).max(32),
  condition: z.enum(['new', 'good', 'open_box']),
  deliveryMode: z.enum(['pickup', 'dropoff']),
  pickupLocation: z.string().trim().max(300).optional(),
  preferredAt: z.string().datetime({ offset: true }).optional(),
  expiresAt: z.string().datetime({ offset: true }).optional(),
  scheduleDetails: z.string().trim().max(1000).optional(),
}).refine(
  (value) => !value.expiresAt || Date.parse(value.expiresAt) > Date.now(),
  { message: 'Goods expiry must be in the future.' },
);
const goodsDecisionBody = z.object({
  decision: z.enum(['accepted', 'rejected']),
  reason: z.string().trim().min(1).max(1000).optional(),
});
const logisticsBody = z.object({
  scheduleDetails: z.string().trim().min(4).max(1000),
});
const inventoryLocationBody = z.object({
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(120),
  address: z.string().trim().max(300).optional(),
});
const receiptBody = z.object({
  locationId: z.string().uuid(),
  acceptedQuantity: z.number().int().nonnegative().max(100_000),
  rejectedQuantity: z.number().int().nonnegative().max(100_000),
  rejectionReason: z.string().trim().min(1).max(1000).optional(),
});
const stockAdjustmentBody = z.object({
  quantityChange: z.number().int().min(-100_000).max(100_000).refine((value) => value !== 0),
  reason: z.string().trim().min(5).max(1000),
});
const stockStatusBody = z.object({
  status: z.enum(['available', 'quarantined']),
  reason: z.string().trim().min(5).max(1000),
});
const reservationBody = z.object({
  requestId: z.string().uuid(),
  batchId: z.string().uuid(),
  quantity: z.number().int().positive().max(100_000),
});
const cancelReservationBody = z.object({
  reason: z.string().trim().min(5).max(1000),
});
const dispatchBody = z.object({ proofAttachmentId: z.string().uuid().nullable().optional() });
const acknowledgementBody = z.object({
  recipientName: z.string().trim().min(2).max(120),
  proofAttachmentId: z.string().uuid().nullable().optional(),
});
const dispatchIssueBody = z.object({
  details: z.string().trim().min(10).max(2000),
});
const sponsorshipBody = z.object({
  fundraiserId: z.string().uuid(),
  amountInPaise: z.number().int().positive().max(100_000_000),
  interval: z.enum(['monthly', 'quarterly']),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }).nullable().optional(),
}).refine(
  (value) => !value.endsAt || Date.parse(value.endsAt) > Date.parse(value.startsAt),
  { message: 'End date must be after the start date.' },
);
const sponsorshipStatusBody = z.object({ status: z.enum(['paused', 'active', 'cancelled']) });
const conversationBody = z.object({ fundraiserId: z.string().uuid() });
const messageBody = z.object({ body: z.string().trim().min(1).max(5000) });
const complaintBody = z.object({
  requestId: z.string().uuid().nullable().optional(),
  fundraiserId: z.string().uuid().nullable().optional(),
  category: z.enum(['safety', 'payment', 'service', 'privacy', 'other']),
  details: z.string().trim().min(10).max(5000),
  severity: z.enum(['normal', 'urgent']).default('normal'),
}).refine((value) => Boolean(value.requestId || value.fundraiserId), {
  message: 'A request or fundraiser must be specified.',
});
const complaintDecisionBody = z.object({
  status: z.enum(['triaged', 'resolved', 'closed']),
  resolution: z.string().trim().min(5).max(2000).nullable().optional(),
  assignedToId: z.string().uuid().nullable().optional(),
});
const appealBody = z.object({ details: z.string().trim().min(10).max(3000) });
const appealDecisionBody = z.object({
  decision: z.enum(['accepted', 'rejected']),
  note: z.string().trim().min(5).max(2000),
});
const notificationPreferenceBody = z.object({
  inApp: z.boolean().optional(),
  push: z.boolean().optional(),
  email: z.boolean().optional(),
  sms: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'At least one notification preference must be provided.',
});
const uploadUrlBody = z.object({
  requestId: z.string().uuid(),
  originalName: z.string().trim().min(1).max(200),
  contentType: z.enum(allowedMimeTypes),
  size: z.number().int().positive().max(MAX_FILE_SIZE),
});
const pageQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(200).optional(),
});

function errorResponse(
  reply: FastifyReply,
  statusCode: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
) {
  return reply.code(statusCode).send({ error: { code, message, ...(fields ? { fields } : {}) } });
}

function parseValue<T extends ZodTypeAny>(
  schema: T,
  value: unknown,
  reply: FastifyReply,
): z.infer<T> | null {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields = Object.fromEntries(
    parsed.error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]),
  );
  errorResponse(reply, 400, 'INVALID_INPUT', 'Request validation failed.', fields);
  return null;
}

function parseBody<T extends ZodTypeAny>(schema: T, request: FastifyRequest, reply: FastifyReply) {
  return parseValue(schema, request.body, reply);
}

function parseQuery<T extends ZodTypeAny>(schema: T, request: FastifyRequest, reply: FastifyReply) {
  return parseValue(schema, request.query, reply);
}

function decodeCursor(value: string | undefined, reply: FastifyReply): PageCursor | null | undefined {
  if (!value) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    errorResponse(reply, 400, 'INVALID_CURSOR', 'Pagination cursor is invalid.');
    return undefined;
  }
  const decoded = Buffer.from(value, 'base64url').toString('utf8');
  const separator = decoded.lastIndexOf('|');
  const createdAt = decoded.slice(0, separator);
  const id = decoded.slice(separator + 1);
  if (separator <= 0 || !Number.isFinite(Date.parse(createdAt)) || !z.string().uuid().safeParse(id).success) {
    errorResponse(reply, 400, 'INVALID_CURSOR', 'Pagination cursor is invalid.');
    return undefined;
  }
  return { id, createdAt: new Date(createdAt).toISOString() };
}

function pageResult<T extends { id: string; createdAt: string }>(records: T[], limit: number) {
  const items = records.slice(0, limit);
  const hasMore = records.length > limit;
  const last = items[items.length - 1];
  return {
    items,
    nextCursor:
      hasMore && last
        ? Buffer.from(`${last.createdAt}|${last.id}`).toString('base64url')
        : null,
  };
}

function parsePhone(input: string) {
  const digits = input.replace(/\D/g, '');
  const national = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(national) ? `+91${national}` : null;
}

function hashValue(secret: string, value: string) {
  return createHmac('sha256', secret).update(value).digest('hex');
}

function equalHash(left: string, right: string) {
  const leftBuffer = Buffer.from(left, 'hex');
  const rightBuffer = Buffer.from(right, 'hex');
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function fileSignatureMatches(type: string, data: Buffer) {
  if (type === 'image/jpeg') return data.length >= 3 && data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (type === 'image/png') return data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (type === 'application/pdf') return data.subarray(0, 5).toString('ascii') === '%PDF-';
  if (type === 'video/mp4') return data.length >= 12 && data.subarray(4, 8).toString('ascii') === 'ftyp';
  if (type === 'video/quicktime') {
    return data.length >= 12 &&
      data.subarray(4, 8).toString('ascii') === 'ftyp' &&
      data.subarray(8, 12).toString('ascii') === 'qt  ';
  }
  if (type === 'video/webm') {
    return data.length >= 4 &&
      data.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) &&
      data.subarray(0, 64).includes(Buffer.from('webm'));
  }
  return false;
}

function isPrismaUniqueError(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export async function buildApp(options: AppOptions) {
  if (options.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.');
  if (options.nodeEnv === 'production' && options.devOtpEnabled) {
    throw new Error('Development OTP mode cannot be enabled in production.');
  }
  if (options.nodeEnv === 'production' && !options.otpProvider) {
    throw new Error('A production SMS OTP provider must be explicitly configured.');
  }
  if (options.nodeEnv === 'production' && !options.paymentProvider) {
    throw new Error('A production payment provider must be explicitly configured.');
  }
  const paymentProvider: PaymentProvider =
    options.paymentProvider ?? new SandboxPaymentProvider(options.jwtSecret);
  const attachmentStorage = options.attachmentStorage ?? new LocalAttachmentStorage(options.uploadDir);
  const donationResponse = (donation: Donation) => ({
    ...donation,
    ...(paymentProvider.checkoutKeyId
      ? {
          checkout: {
            keyId: paymentProvider.checkoutKeyId,
            orderId: donation.providerOrderId,
            amountInPaise: donation.amountInPaise,
            currency: donation.currency,
          },
        }
      : {}),
  });

  const app = Fastify({
    logger: options.nodeEnv !== 'test',
    bodyLimit: MAX_FILE_SIZE,
  });
  app.decorateRequest('currentUser', null);
  app.addContentTypeParser(
    [...allowedMimeTypes, 'application/octet-stream'],
    { parseAs: 'buffer', bodyLimit: MAX_FILE_SIZE },
    (_request, body, done) => done(null, body),
  );

  await app.register(helmet);
  await app.register(rateLimit, { global: true, max: 120, timeWindow: '1 minute' });
  await app.register(jwt, { secret: options.jwtSecret });
  await app.register(rawBody, { global: false, encoding: 'utf8' });
  await app.register(swagger, {
    openapi: {
      info: { title: 'LOHWS Backend API', version: '0.1.0' },
      servers: [{ url: API }],
      components: {
        securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      },
    },
  });
  if (options.nodeEnv !== 'production') {
    await app.register(swaggerUi, { routePrefix: '/api/docs' });
  }

  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch {
      errorResponse(reply, 401, 'UNAUTHENTICATED', 'A valid access token is required.');
      return;
    }

    const user = await options.repository.getUserById(request.user.sub);
    const session = await options.repository.getSessionById(request.user.sessionId);
    if (
      !user ||
      user.status !== 'active' ||
      !session ||
      session.userId !== user.id ||
      session.revokedAt !== null ||
      Date.parse(session.expiresAt) <= Date.now()
    ) {
      errorResponse(reply, 401, 'SESSION_INVALID', 'This account or session is no longer active.');
      return;
    }
    request.currentUser = user;
  };

  const requireRoles = (...allowed: Role[]) => async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.currentUser) {
      errorResponse(reply, 401, 'UNAUTHENTICATED', 'A valid access token is required.');
      return;
    }
    if (!request.currentUser.roles.some((role) => allowed.includes(role))) {
      errorResponse(reply, 403, 'FORBIDDEN', 'Your account cannot perform this action.');
    }
  };

  const sendTokens = async (reply: FastifyReply, user: User, sessionId: string, refreshToken: string) => {
    const accessToken = await reply.jwtSign(
      { sub: user.id, sessionId },
      { expiresIn: '15m' },
    );
    return reply.send({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        phone: user.phone,
        roles: user.roles,
        profile: user.profile,
      },
    });
  };

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      const fields = Object.fromEntries(
        error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]),
      );
      return errorResponse(reply, 400, 'INVALID_INPUT', 'Request validation failed.', fields);
    }
    if (isPrismaUniqueError(error)) {
      return errorResponse(reply, 409, 'CONFLICT', 'A record with these values already exists.');
    }
    const statusCode =
      error instanceof Error &&
      'statusCode' in error &&
      typeof error.statusCode === 'number' &&
      error.statusCode < 500
        ? error.statusCode
        : 500;
    if (statusCode === 500) request.log.error(error);
    return errorResponse(
      reply,
      statusCode,
      statusCode === 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED',
      statusCode === 500
        ? 'An unexpected server error occurred.'
        : error instanceof Error
          ? error.message
          : 'Request failed.',
    );
  });

  app.get(`${API}/health`, {
    schema: { tags: ['System'], summary: 'Check API health' },
  }, async () => ({ status: 'ok' }));

  app.post(`${API}/auth/otp/request`, {
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    schema: { tags: ['Auth'], summary: 'Request a sign-in OTP' },
  }, async (request, reply) => {
    const body = parseBody(phoneBody, request, reply);
    if (!body) return;
    const phone = parsePhone(body.phone);
    if (!phone) return errorResponse(reply, 400, 'INVALID_PHONE', 'Enter a valid Indian mobile number.');
    if (!options.otpProvider && !options.devOtpEnabled) {
      return errorResponse(reply, 503, 'OTP_PROVIDER_UNAVAILABLE', 'No OTP provider is configured.');
    }
    await options.repository.saveOtp({
      phone,
      codeHash: hashValue(
        options.jwtSecret,
        options.otpProvider
          ? `${phone}:${randomBytes(32).toString('hex')}`
          : `${phone}:${options.devOtpCode}`,
      ),
      requestedRole: body.role ?? 'seeker',
      attempts: 0,
      expiresAt: new Date(Date.now() + OTP_LIFETIME_MS).toISOString(),
    });
    if (options.otpProvider) {
      try {
        await options.otpProvider.sendOtp(phone);
      } catch {
        await options.repository.deleteOtp(phone);
        request.log.error('OTP provider request failed.');
        return errorResponse(reply, 502, 'OTP_DELIVERY_FAILED', 'Could not send an OTP. Please try again.');
      }
    }
    return reply.code(202).send({
      accepted: true,
      ...(options.nodeEnv === 'development' && options.devOtpEnabled && !options.otpProvider
        ? { developmentCode: options.devOtpCode }
        : {}),
    });
  });

  app.post(`${API}/auth/otp/verify`, {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: { tags: ['Auth'], summary: 'Verify OTP and create a session' },
  }, async (request, reply) => {
    const body = parseBody(verifyBody, request, reply);
    if (!body) return;
    const phone = parsePhone(body.phone);
    if (!phone) return errorResponse(reply, 400, 'INVALID_PHONE', 'Enter a valid Indian mobile number.');
    const challenge = await options.repository.getOtp(phone);
    if (!challenge || Date.parse(challenge.expiresAt) <= Date.now()) {
      await options.repository.deleteOtp(phone);
      return errorResponse(reply, 401, 'OTP_EXPIRED', 'Request a new OTP and try again.');
    }
    if (challenge.attempts >= 5) {
      await options.repository.deleteOtp(phone);
      return errorResponse(reply, 429, 'OTP_ATTEMPTS_EXCEEDED', 'Request a new OTP and try again.');
    }
    const isValidOtp = options.otpProvider
      ? await options.otpProvider.verifyOtp(phone, body.code)
      : equalHash(
          challenge.codeHash,
          hashValue(options.jwtSecret, `${phone}:${body.code}`),
        );
    if (!isValidOtp) {
      const attempts = await options.repository.incrementOtpAttempts(phone);
      if (attempts >= 5) await options.repository.deleteOtp(phone);
      return errorResponse(reply, 401, 'OTP_INVALID', 'The OTP is incorrect.');
    }
    const consumed = await options.repository.consumeOtp(phone, challenge.codeHash);
    if (!consumed) {
      return errorResponse(reply, 401, 'OTP_INVALID', 'The OTP has expired or was already used.');
    }

    let user = await options.repository.getUserByPhone(phone);
    if (!user) user = await options.repository.createUser(phone, challenge.requestedRole);
    if (user.status !== 'active') {
      return errorResponse(reply, 403, 'ACCOUNT_BLOCKED', 'This account is blocked.');
    }

    const sessionId = randomUUID();
    const refreshToken = randomBytes(48).toString('base64url');
    await options.repository.createSession({
      id: sessionId,
      userId: user.id,
      refreshTokenHash: hashValue(options.jwtSecret, refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_LIFETIME_MS).toISOString(),
      revokedAt: null,
    });
    await options.repository.createAudit(user.id, 'auth.login', sessionId);
    return sendTokens(reply, user, sessionId, refreshToken);
  });

  app.post(`${API}/auth/refresh`, {
    schema: { tags: ['Auth'], summary: 'Rotate refresh token' },
  }, async (request, reply) => {
    const body = parseBody(refreshBody, request, reply);
    if (!body) return;
    const tokenHash = hashValue(options.jwtSecret, body.refreshToken);
    const session = await options.repository.getSessionByHash(tokenHash);
    if (!session || session.revokedAt || Date.parse(session.expiresAt) <= Date.now()) {
      return errorResponse(reply, 401, 'REFRESH_INVALID', 'Refresh token is invalid or expired.');
    }
    const user = await options.repository.getUserById(session.userId);
    if (!user || user.status !== 'active') {
      await options.repository.revokeSession(session.id);
      return errorResponse(reply, 401, 'SESSION_INVALID', 'This account or session is no longer active.');
    }
    const refreshToken = randomBytes(48).toString('base64url');
    const rotated = await options.repository.rotateSession(
      session.id,
      tokenHash,
      hashValue(options.jwtSecret, refreshToken),
      new Date(Date.now() + REFRESH_LIFETIME_MS).toISOString(),
    );
    if (!rotated) {
      return errorResponse(reply, 401, 'REFRESH_INVALID', 'Refresh token is invalid or expired.');
    }
    return sendTokens(reply, user, session.id, refreshToken);
  });

  app.post(`${API}/auth/logout`, {
    schema: { tags: ['Auth'], summary: 'Revoke a refresh session' },
  }, async (request, reply) => {
    const body = parseBody(refreshBody, request, reply);
    if (!body) return;
    const session = await options.repository.getSessionByHash(
      hashValue(options.jwtSecret, body.refreshToken),
    );
    if (session) await options.repository.revokeSession(session.id);
    return reply.code(204).send();
  });

  app.get(`${API}/me`, { preHandler: authenticate, schema: { tags: ['Profile'] } }, async (request) => ({
    id: request.currentUser!.id,
    phone: request.currentUser!.phone,
    roles: request.currentUser!.roles,
    profile: request.currentUser!.profile,
  }));

  app.patch(`${API}/me`, {
    preHandler: authenticate,
    schema: { tags: ['Profile'], summary: 'Update own profile' },
  }, async (request, reply) => {
    const body = parseBody(profileBody, request, reply);
    if (!body) return;
    const user = await options.repository.updateProfile(request.currentUser!.id, body);
    return { profile: user.profile };
  });

  app.post(`${API}/me/email-verification/request`, {
    preHandler: authenticate,
    config: { rateLimit: { max: 3, timeWindow: '1 minute' } },
    schema: { tags: ['Profile'], summary: 'Send a verification code to an email address' },
  }, async (request, reply) => {
    const body = parseBody(emailVerificationRequestBody, request, reply);
    if (!body) return;
    if (!options.emailProvider) {
      return errorResponse(reply, 503, 'EMAIL_PROVIDER_UNAVAILABLE', 'Email verification is not configured.');
    }
    if (
      request.currentUser!.profile.email === body.email &&
      request.currentUser!.profile.emailVerifiedAt
    ) {
      return errorResponse(reply, 409, 'EMAIL_ALREADY_VERIFIED', 'This email address is already verified.');
    }
    const previousChallenge = await options.repository.getEmailVerificationChallenge(request.currentUser!.id);
    if (
      previousChallenge &&
      previousChallenge.email === body.email &&
      Date.now() - Date.parse(previousChallenge.createdAt) < 60_000
    ) {
      return errorResponse(reply, 429, 'EMAIL_VERIFICATION_RATE_LIMITED', 'Wait before requesting another verification code.');
    }

    const code = String(randomInt(100_000, 1_000_000));
    const challenge = {
      userId: request.currentUser!.id,
      email: body.email,
      codeHash: hashValue(options.jwtSecret, `${request.currentUser!.id}:${body.email}:${code}`),
      attempts: 0,
      expiresAt: new Date(Date.now() + EMAIL_VERIFICATION_LIFETIME_MS).toISOString(),
      createdAt: new Date().toISOString(),
    };
    let saved: boolean;
    try {
      saved = await options.repository.saveEmailVerificationChallenge(challenge);
    } catch (error) {
      if (isPrismaUniqueError(error)) {
        return errorResponse(reply, 409, 'EMAIL_UNAVAILABLE', 'This email address cannot be used.');
      }
      throw error;
    }
    if (!saved) {
      return errorResponse(reply, 409, 'EMAIL_UNAVAILABLE', 'This email address cannot be used.');
    }
    try {
      await options.emailProvider.sendVerificationEmail(
        body.email,
        request.currentUser!.profile.name,
        code,
      );
    } catch {
      await options.repository.deleteEmailVerificationChallenge(request.currentUser!.id);
      request.log.error('Email verification delivery failed.');
      return errorResponse(reply, 502, 'EMAIL_DELIVERY_FAILED', 'Could not send a verification code.');
    }
    return reply.code(202).send({ accepted: true });
  });

  app.post(`${API}/me/email-verification/verify`, {
    preHandler: authenticate,
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: { tags: ['Profile'], summary: 'Verify and save an email address' },
  }, async (request, reply) => {
    const body = parseBody(emailVerificationBody, request, reply);
    if (!body) return;
    const userId = request.currentUser!.id;
    const challenge = await options.repository.getEmailVerificationChallenge(userId);
    if (
      !challenge ||
      challenge.email !== body.email ||
      challenge.attempts >= 5 ||
      Date.parse(challenge.expiresAt) <= Date.now()
    ) {
      await options.repository.deleteEmailVerificationChallenge(userId);
      return errorResponse(reply, 401, 'EMAIL_VERIFICATION_EXPIRED', 'Request a new verification code.');
    }
    const codeHash = hashValue(options.jwtSecret, `${userId}:${body.email}:${body.code}`);
    if (!equalHash(challenge.codeHash, codeHash)) {
      const attempts = await options.repository.incrementEmailVerificationAttempts(userId);
      if (attempts >= 5) await options.repository.deleteEmailVerificationChallenge(userId);
      return errorResponse(reply, 401, 'EMAIL_VERIFICATION_INVALID', 'The verification code is incorrect.');
    }
    try {
      const verified = await options.repository.consumeEmailVerificationChallenge(
        userId,
        body.email,
        challenge.codeHash,
      );
      if (!verified) {
        return errorResponse(reply, 401, 'EMAIL_VERIFICATION_INVALID', 'The verification code is invalid or expired.');
      }
    } catch (error) {
      if (isPrismaUniqueError(error)) {
        await options.repository.deleteEmailVerificationChallenge(userId);
        return errorResponse(reply, 409, 'EMAIL_UNAVAILABLE', 'This email address cannot be used.');
      }
      throw error;
    }
    await options.repository.createAudit(userId, 'profile.email.verified', userId);
    const user = await options.repository.getUserById(userId);
    return { email: user?.profile.email ?? body.email, emailVerifiedAt: user?.profile.emailVerifiedAt ?? null };
  });

  app.post(`${API}/requests`, {
    preHandler: [authenticate, requireRoles('seeker')],
    schema: { tags: ['Requests'], summary: 'Create a draft help request' },
  }, async (request, reply) => {
    const body = parseBody(requestBody, request, reply);
    if (!body) return;
    const created = await options.repository.createRequest(request.currentUser!.id, body);
    await options.repository.createAudit(request.currentUser!.id, 'request.create', created.id);
    return reply.code(201).send(created);
  });

  app.get(`${API}/requests`, {
    preHandler: [authenticate, requireRoles('seeker', 'admin')],
    schema: { tags: ['Requests'], summary: 'List own requests' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const userId = request.currentUser!.roles.includes('admin') ? null : request.currentUser!.id;
    const records = await options.repository.listRequests(userId, query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.get(`${API}/requests/:id`, {
    preHandler: authenticate,
    schema: { tags: ['Requests'], summary: 'Get a request owned by the caller' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Request ID is invalid.');
    const found = await options.repository.getRequest(params.data.id);
    if (!found || (found.userId !== request.currentUser!.id && !request.currentUser!.roles.includes('admin'))) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    }
    return found;
  });

  app.patch(`${API}/requests/:id`, {
    preHandler: [authenticate, requireRoles('seeker')],
    schema: { tags: ['Requests'], summary: 'Edit a draft request' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Request ID is invalid.');
    const body = parseBody(requestBody, request, reply);
    if (!body) return;
    const found = await options.repository.getRequest(params.data.id);
    if (!found || found.userId !== request.currentUser!.id) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    }
    if (found.status !== 'draft') {
      return errorResponse(reply, 409, 'STATE_CONFLICT', 'Only draft requests can be edited.');
    }
    return options.repository.updateRequest(found.id, body);
  });

  app.post(`${API}/requests/:id/submit`, {
    preHandler: [authenticate, requireRoles('seeker')],
    schema: { tags: ['Requests'], summary: 'Submit a draft request for review' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Request ID is invalid.');
    const found = await options.repository.getRequest(params.data.id);
    if (!found || found.userId !== request.currentUser!.id) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    }
    if (found.status !== 'draft') {
      return errorResponse(reply, 409, 'STATE_CONFLICT', 'Only draft requests can be submitted.');
    }
    const submitted = await options.repository.submitRequest(found.id);
    await options.repository.createAudit(request.currentUser!.id, 'request.submit', found.id);
    return submitted;
  });

  app.post(`${API}/fundraisers`, {
    preHandler: [authenticate, requireRoles('seeker')],
    schema: { tags: ['Fundraisers'], summary: 'Create a fundraiser for an owned request' },
  }, async (request, reply) => {
    const body = parseBody(fundraiserBody, request, reply);
    if (!body) return;
    const helpRequest = await options.repository.getRequest(body.requestId);
    if (!helpRequest || helpRequest.userId !== request.currentUser!.id) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    }
    if (helpRequest.status !== 'draft') {
      return errorResponse(reply, 409, 'STATE_CONFLICT', 'Create the fundraiser before submitting the request.');
    }
    const existing = await options.repository.hasFundraiserForRequest(body.requestId);
    if (existing) return errorResponse(reply, 409, 'FUNDRAISER_EXISTS', 'This request already has a fundraiser.');
    const { requestId, ...input } = body;
    const fundraiser = await options.repository.createFundraiser(
      request.currentUser!.id,
      requestId,
      input,
    );
    await options.repository.createAudit(request.currentUser!.id, 'fundraiser.create', fundraiser.id);
    return reply.code(201).send(fundraiser);
  });

  app.get(`${API}/fundraisers`, {
    preHandler: [authenticate, requireRoles('seeker', 'admin')],
    schema: { tags: ['Fundraisers'], summary: 'List own fundraisers' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const userId = request.currentUser!.roles.includes('admin') ? null : request.currentUser!.id;
    const records = await options.repository.listFundraisers(userId, query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.post(`${API}/attachments/upload-url`, {
    preHandler: authenticate,
    schema: { tags: ['Attachments'], summary: 'Create a short-lived private upload URL' },
  }, async (request, reply) => {
    const body = parseBody(uploadUrlBody, request, reply);
    if (!body) return;
    const helpRequest = await options.repository.getRequest(body.requestId);
    if (!helpRequest) return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    const isSeekerDraft =
      request.currentUser!.roles.includes('seeker') &&
      helpRequest.userId === request.currentUser!.id &&
      helpRequest.status === 'draft';
    const isAssignedWorker =
      request.currentUser!.roles.includes('field_worker') &&
      (await options.repository.isWorkerAssignedToRequest(
        request.currentUser!.id,
        helpRequest.id,
      ));
    const isAssignedOrganisation =
      request.currentUser!.roles.includes('ngo') &&
      (await options.repository.isOrganisationAssignedToRequest(
        request.currentUser!.id,
        helpRequest.id,
      ));
    if (!isSeekerDraft && !isAssignedWorker && !isAssignedOrganisation) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    }
    const id = randomUUID();
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const attachment: Attachment = {
      id,
      ownerId: request.currentUser!.id,
      requestId: body.requestId,
      originalName: body.originalName,
      storageKey: id,
      uploadTokenHash: hashValue(options.jwtSecret, token),
      uploadExpiresAt: expiresAt,
      mimeType: body.contentType,
      size: body.size,
      status: 'pending',
    };
    await options.repository.createAttachment(attachment);
    return reply.code(201).send({
      attachmentId: id,
      uploadUrl: `${API}/attachments/${id}/content`,
      uploadToken: token,
      expiresAt,
    });
  });

  app.put(`${API}/attachments/:id/content`, {
    schema: { tags: ['Attachments'], summary: 'Upload a file using a short-lived upload token' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    const token = request.headers['x-upload-token'];
    if (!params.success || typeof token !== 'string' || token.length < 32 || token.length > 256) {
      return errorResponse(reply, 400, 'INVALID_INPUT', 'Upload URL is invalid.');
    }
    const attachment = await options.repository.getAttachment(params.data.id);
    if (
      !attachment ||
      attachment.status !== 'pending' ||
      Date.parse(attachment.uploadExpiresAt) <= Date.now() ||
      !equalHash(attachment.uploadTokenHash, hashValue(options.jwtSecret, token))
    ) {
      return errorResponse(reply, 401, 'UPLOAD_TOKEN_INVALID', 'Upload URL is invalid or expired.');
    }
    const incomingType = request.headers['content-type']?.split(';')[0];
    if (incomingType && incomingType !== 'application/octet-stream' && incomingType !== attachment.mimeType) {
      return errorResponse(reply, 415, 'CONTENT_TYPE_MISMATCH', 'Upload content type does not match the reservation.');
    }
    const data = Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0);
    if (data.length !== attachment.size || !fileSignatureMatches(attachment.mimeType, data)) {
      return errorResponse(reply, 400, 'FILE_INVALID', 'Uploaded file does not match the declared type and size.');
    }
    await attachmentStorage.save(attachment.storageKey, attachment.mimeType, data);
    await options.repository.completeAttachment(attachment.id);
    return reply.code(201).send({ attachmentId: attachment.id, status: 'ready' });
  });

  app.get(`${API}/attachments/:id`, {
    preHandler: authenticate,
    schema: { tags: ['Attachments'], summary: 'Download an owned attachment' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Attachment ID is invalid.');
    const attachment = await options.repository.getAttachment(params.data.id);
    if (
      !attachment ||
      attachment.status !== 'ready' ||
      (attachment.ownerId !== request.currentUser!.id && !request.currentUser!.roles.includes('admin'))
    ) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Attachment not found.');
    }
    const file = await attachmentStorage.read(attachment.storageKey, attachment.mimeType);
    reply.header('content-type', attachment.mimeType);
    reply.header('content-disposition', `attachment; filename="${attachment.originalName.replace(/["\\\r\n]/g, '_')}"`);
    reply.header('cache-control', 'private, no-store');
    return reply.send(file);
  });

  app.get(`${API}/admin/reviews`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin'], summary: 'List requests awaiting review' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listPendingReviews(query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.post(`${API}/admin/reviews/:id/decision`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin'], summary: 'Approve or reject a submitted request' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Request ID is invalid.');
    const body = parseBody(decisionBody, request, reply);
    if (!body) return;
    const found = await options.repository.getRequest(params.data.id);
    if (!found) return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    if (found.status !== 'submitted' && found.status !== 'under_review') {
      return errorResponse(reply, 409, 'STATE_CONFLICT', 'Request is not awaiting review.');
    }
    if (body.decision === 'rejected' && !body.reason) {
      return errorResponse(reply, 400, 'REASON_REQUIRED', 'A rejection reason is required.');
    }
    return options.repository.decideReview(
      found.id,
      request.currentUser!.id,
      body.decision,
      body.reason ?? null,
    );
  });

  app.get(`${API}/admin/users`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin'], summary: 'Search users by phone' },
  }, async (request, reply) => {
    const querySchema = z.object({
      q: z.string().max(32).default(''),
      ...pageQuery.shape,
    });
    const query = parseQuery(querySchema, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listUsers(query.q, query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.put(`${API}/admin/users/:id/roles`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin'], summary: 'Set a user roles list' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'User ID is invalid.');
    const body = parseBody(roleBody, request, reply);
    if (!body) return;
    const target = await options.repository.getUserById(params.data.id);
    if (!target) return errorResponse(reply, 404, 'NOT_FOUND', 'User not found.');
    if (params.data.id === request.currentUser!.id && !body.roles.includes('admin')) {
      return errorResponse(reply, 409, 'LAST_ADMIN_GUARD', 'You cannot remove your own admin role.');
    }
    if (
      target.roles.includes('admin') &&
      !body.roles.includes('admin') &&
      (await options.repository.countAdmins()) <= 1
    ) {
      return errorResponse(reply, 409, 'LAST_ADMIN_GUARD', 'At least one active admin must remain.');
    }
    const user = await options.repository.setUserRoles(params.data.id, body.roles);
    if (!user) return errorResponse(reply, 404, 'NOT_FOUND', 'User not found.');
    await options.repository.createAudit(request.currentUser!.id, 'user.roles.update', user.id);
    return { id: user.id, roles: user.roles };
  });

  app.patch(`${API}/admin/users/:id/status`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin'], summary: 'Block or unblock a user' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'User ID is invalid.');
    const body = parseBody(statusBody, request, reply);
    if (!body) return;
    const target = await options.repository.getUserById(params.data.id);
    if (!target) return errorResponse(reply, 404, 'NOT_FOUND', 'User not found.');
    if (params.data.id === request.currentUser!.id && body.status === 'blocked') {
      return errorResponse(reply, 409, 'SELF_BLOCK_GUARD', 'You cannot block your own account.');
    }
    if (
      target.status === 'active' &&
      target.roles.includes('admin') &&
      body.status === 'blocked' &&
      (await options.repository.countAdmins()) <= 1
    ) {
      return errorResponse(reply, 409, 'LAST_ADMIN_GUARD', 'At least one active admin must remain.');
    }
    const user = await options.repository.setUserStatus(params.data.id, body.status);
    if (!user) return errorResponse(reply, 404, 'NOT_FOUND', 'User not found.');
    await options.repository.createAudit(request.currentUser!.id, 'user.status.update', user.id);
    return { id: user.id, status: user.status };
  });

  app.get(`${API}/admin/audit-logs`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin'], summary: 'List audit events' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listAudit(query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.get(`${API}/notifications`, {
    preHandler: authenticate,
    schema: { tags: ['Notifications'], summary: 'List own notifications' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listNotifications(
      request.currentUser!.id,
      query.limit + 1,
      cursor,
    );
    return pageResult(records, query.limit);
  });

  app.patch(`${API}/notifications/:id/read`, {
    preHandler: authenticate,
    schema: { tags: ['Notifications'], summary: 'Mark own notification as read' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Notification ID is invalid.');
    const updated = await options.repository.markNotificationRead(request.currentUser!.id, params.data.id);
    if (!updated) return errorResponse(reply, 404, 'NOT_FOUND', 'Notification not found.');
    return reply.code(204).send();
  });

  app.get(`${API}/campaigns`, {
    schema: { tags: ['Campaigns'], summary: 'List approved fundraising campaigns' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listCampaigns(query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.get(`${API}/campaigns/:id`, {
    schema: { tags: ['Campaigns'], summary: 'Get an approved fundraising campaign' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Campaign ID is invalid.');
    const campaign = await options.repository.getCampaign(params.data.id);
    if (!campaign) return errorResponse(reply, 404, 'NOT_FOUND', 'Campaign not found.');
    return campaign;
  });

  app.post(`${API}/organisations`, {
    preHandler: [authenticate, requireRoles('seeker', 'ngo')],
    schema: { tags: ['Organisations'], summary: 'Register an organisation for review' },
  }, async (request, reply) => {
    const body = parseBody(organisationBody, request, reply);
    if (!body) return;
    const existing = await options.repository.getOrganisationForOwner(request.currentUser!.id);
    if (existing) {
      return errorResponse(reply, 409, 'ORGANISATION_EXISTS', 'This account already has an organisation registration.');
    }
    const organisation = await options.repository.registerOrganisation(request.currentUser!.id, body);
    return reply.code(201).send(organisation);
  });

  app.get(`${API}/organisations/me`, {
    preHandler: [authenticate, requireRoles('seeker', 'ngo')],
    schema: { tags: ['Organisations'], summary: 'Get the caller organisation registration' },
  }, async (request, reply) => {
    const organisation = await options.repository.getOrganisationForOwner(request.currentUser!.id);
    if (!organisation) return errorResponse(reply, 404, 'NOT_FOUND', 'Organisation not found.');
    return organisation;
  });

  app.post(`${API}/admin/organisations/:id/decision`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin', 'Organisations'], summary: 'Verify or reject an organisation' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Organisation ID is invalid.');
    const body = parseBody(organisationDecisionBody, request, reply);
    if (!body) return;
    if (body.decision === 'rejected' && !body.reason) {
      return errorResponse(reply, 400, 'REASON_REQUIRED', 'A rejection reason is required.');
    }
    const organisation = await options.repository.verifyOrganisation(
      params.data.id,
      request.currentUser!.id,
      body.decision,
      body.reason ?? null,
    );
    if (!organisation) return errorResponse(reply, 409, 'STATE_CONFLICT', 'Organisation is not awaiting review.');
    return organisation;
  });

  app.post(`${API}/admin/assignments`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Admin', 'Field'], summary: 'Assign an approved case to an organisation or field worker' },
  }, async (request, reply) => {
    const body = parseBody(assignmentBody, request, reply);
    if (!body) return;
    const helpRequest = await options.repository.getRequest(body.requestId);
    if (!helpRequest) return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    if (helpRequest.status !== 'approved') {
      return errorResponse(reply, 409, 'STATE_CONFLICT', 'Only approved cases can be assigned.');
    }
    if (body.organisationId) {
      const organisation = await options.repository.getOrganisation(body.organisationId);
      if (!organisation || organisation.status !== 'verified') {
        return errorResponse(reply, 400, 'ORGANISATION_NOT_VERIFIED', 'A verified organisation is required.');
      }
    }
    if (body.workerId) {
      const worker = await options.repository.getUserById(body.workerId);
      if (!worker || worker.status !== 'active' || !worker.roles.includes('field_worker')) {
        return errorResponse(reply, 400, 'INVALID_FIELD_WORKER', 'An active field worker is required.');
      }
    }
    const { requestId, ...target } = body;
    const assignment = await options.repository.createAssignment(
      request.currentUser!.id,
      requestId,
      target,
    );
    return reply.code(201).send(assignment);
  });

  app.get(`${API}/field/assignments`, {
    preHandler: [authenticate, requireRoles('field_worker')],
    schema: { tags: ['Field'], summary: 'List cases assigned to the caller' },
  }, async (request, reply) => {
    const query = parseQuery(z.object({ limit: pageQuery.shape.limit }), request, reply);
    if (!query) return;
    return {
      items: await options.repository.listWorkerAssignments(request.currentUser!.id, query.limit),
    };
  });

  app.get(`${API}/ngo/cases`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Organisations'], summary: 'List cases assigned to the caller organisation' },
  }, async (request, reply) => {
    const organisation = await options.repository.getOrganisationForOwner(request.currentUser!.id);
    if (!organisation || organisation.status !== 'verified') {
      return errorResponse(reply, 403, 'ORGANISATION_NOT_VERIFIED', 'A verified organisation is required.');
    }
    const query = parseQuery(z.object({ limit: pageQuery.shape.limit }), request, reply);
    if (!query) return;
    return { items: await options.repository.listOrganisationCases(request.currentUser!.id, query.limit) };
  });

  app.post(`${API}/field/visits`, {
    preHandler: [authenticate, requireRoles('field_worker')],
    schema: { tags: ['Field'], summary: 'Record an assigned field visit with offline retry protection' },
  }, async (request, reply) => {
    const body = parseBody(visitBody, request, reply);
    if (!body) return;
    const assigned = await options.repository.isWorkerAssignedToRequest(
      request.currentUser!.id,
      body.requestId,
    );
    if (!assigned) return errorResponse(reply, 403, 'CASE_NOT_ASSIGNED', 'This case is not assigned to you.');
    const result = await options.repository.createFieldVisit(
      request.currentUser!.id,
      body,
    );
    return reply.code(result.duplicate ? 200 : 201).send(result);
  });

  app.post(`${API}/field/visits/:id/evidence`, {
    preHandler: [authenticate, requireRoles('field_worker')],
    schema: { tags: ['Field'], summary: 'Attach uploaded evidence to a field visit' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Visit ID is invalid.');
    const body = parseBody(evidenceBody, request, reply);
    if (!body) return;
    const visit = await options.repository.getFieldVisit(params.data.id);
    if (!visit || visit.workerId !== request.currentUser!.id) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Field visit not found.');
    }
    await options.repository.createVisitEvidence({
      visitId: visit.id,
      workerId: request.currentUser!.id,
      attachmentId: body.attachmentId,
      signatureAttachmentId: body.signatureAttachmentId ?? null,
      capturedAt: body.capturedAt,
    });
    return reply.code(201).send({ visitId: visit.id, status: 'attached' });
  });

  app.post(`${API}/payments/donations`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Payments'], summary: 'Create a donation payment order' },
  }, async (request, reply) => {
    const body = parseBody(donationBody, request, reply);
    if (!body) return;
    if (paymentProvider.providerName === 'razorpay' && body.amountInPaise < 100) {
      return errorResponse(reply, 400, 'AMOUNT_TOO_SMALL', 'Razorpay payments must be at least INR 1.00.');
    }
    const keyHeader = request.headers['idempotency-key'];
    if (typeof keyHeader !== 'string' || keyHeader.length < 8 || keyHeader.length > 200) {
      return errorResponse(reply, 400, 'IDEMPOTENCY_KEY_REQUIRED', 'Provide a valid Idempotency-Key header.');
    }
    const existing = await options.repository.getDonationByIdempotencyKey(keyHeader);
    if (existing) {
      if (
        existing.donorId !== request.currentUser!.id ||
        existing.fundraiserId !== body.fundraiserId ||
        existing.amountInPaise !== body.amountInPaise ||
        existing.sponsorshipInstalmentId !== (body.sponsorshipInstalmentId ?? null)
      ) {
        return errorResponse(reply, 409, 'IDEMPOTENCY_CONFLICT', 'This key was already used for a different donation.');
      }
      if (existing.providerOrderId) return reply.send(donationResponse(existing));
      const order = await paymentProvider.createOrder({
        donationId: existing.id,
        amountInPaise: existing.amountInPaise,
        idempotencyKey: keyHeader,
      });
      const donation = await options.repository.setDonationOrder(existing.id, order.orderId);
      return reply.send(donationResponse(donation));
    }
    const campaign = await options.repository.getCampaign(body.fundraiserId);
    if (!campaign) return errorResponse(reply, 404, 'NOT_FOUND', 'Approved campaign not found.');
    if (body.sponsorshipInstalmentId) {
      const instalment = await options.repository.getInstalmentForDonor(
        request.currentUser!.id,
        body.sponsorshipInstalmentId,
      );
      const sponsorship = instalment
        ? (await options.repository.listSponsorships(request.currentUser!.id)).find(
            (item) => item.id === instalment.sponsorshipId,
          )
        : null;
      if (
        !instalment ||
        !sponsorship ||
        sponsorship.fundraiserId !== body.fundraiserId ||
        instalment.amountInPaise !== body.amountInPaise ||
        (instalment.status !== 'due' && instalment.status !== 'failed')
      ) {
        return errorResponse(reply, 409, 'INSTALMENT_NOT_PAYABLE', 'Sponsorship instalment is not payable.');
      }
    }
    const remainingPaise = Math.max(0, Math.round((campaign.goal - campaign.raised) * 100));
    if (body.amountInPaise > remainingPaise) {
      return errorResponse(reply, 400, 'AMOUNT_EXCEEDS_GOAL', 'Donation exceeds the campaign amount remaining.');
    }
    let donation: Donation;
    try {
      donation = await options.repository.createDonation({
        donorId: request.currentUser!.id,
        fundraiserId: body.fundraiserId,
        amountInPaise: body.amountInPaise,
        idempotencyKey: keyHeader,
        ...(body.sponsorshipInstalmentId
          ? { sponsorshipInstalmentId: body.sponsorshipInstalmentId }
          : {}),
      });
    } catch (error) {
      const statusCode =
        typeof error === 'object' && error !== null && 'statusCode' in error
          ? error.statusCode
          : undefined;
      if (!isPrismaUniqueError(error) && statusCode !== 409) throw error;
      const duplicate = await options.repository.getDonationByIdempotencyKey(keyHeader);
      if (!duplicate) throw error;
      if (
        duplicate.donorId !== request.currentUser!.id ||
        duplicate.fundraiserId !== body.fundraiserId ||
        duplicate.amountInPaise !== body.amountInPaise ||
        duplicate.sponsorshipInstalmentId !== (body.sponsorshipInstalmentId ?? null)
      ) {
        return errorResponse(reply, 409, 'IDEMPOTENCY_CONFLICT', 'This key was already used for a different donation.');
      }
      if (duplicate.providerOrderId) return reply.send(donationResponse(duplicate));
      donation = duplicate;
    }
    const order = await paymentProvider.createOrder({
      donationId: donation.id,
      amountInPaise: donation.amountInPaise,
      idempotencyKey: keyHeader,
    });
    const savedDonation = await options.repository.setDonationOrder(donation.id, order.orderId);
    return reply.code(201).send(donationResponse(savedDonation));
  });

  app.post(`${API}/payments/donations/:id/verify`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Payments'], summary: 'Verify a payment checkout response' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Donation ID is invalid.');
    const body = parseBody(donationVerifyBody, request, reply);
    if (!body) return;
    const donation = await options.repository.getDonationById(params.data.id);
    if (!donation || donation.donorId !== request.currentUser!.id || !donation.providerOrderId) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Donation not found.');
    }
    if (!paymentProvider.verifyCheckout(donation.providerOrderId, body.paymentId, body.signature)) {
      return errorResponse(reply, 400, 'PAYMENT_SIGNATURE_INVALID', 'Payment signature is invalid.');
    }
    return options.repository.setDonationAuthorized(donation.id, body.paymentId);
  });

  const paymentWebhookPath = paymentProvider.providerName === 'sandbox'
    ? `${API}/payments/webhooks/sandbox`
    : `${API}/payments/webhooks`;
  app.post(paymentWebhookPath, {
    config: { rawBody: true, rateLimit: { max: 60, timeWindow: '1 minute' } },
    schema: { tags: ['Payments'], summary: 'Process a signed payment-provider event' },
  }, async (request, reply) => {
    const rawBody = request.rawBody;
    if (typeof rawBody !== 'string') {
      return errorResponse(reply, 400, 'INVALID_WEBHOOK', 'Webhook body is missing.');
    }
    const signatureHeader =
      paymentProvider.providerName === 'razorpay' ? 'x-razorpay-signature' : 'x-payment-signature';
    const signature = request.headers[signatureHeader];
    if (
      typeof signature !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(signature) ||
      !paymentProvider.verifyWebhook(rawBody, signature)
    ) {
      return errorResponse(reply, 401, 'PAYMENT_SIGNATURE_INVALID', 'Webhook signature is invalid.');
    }
    const eventId = request.headers['x-razorpay-event-id'];
    const event = paymentProvider.parseWebhook(
      rawBody,
      typeof eventId === 'string' ? eventId : undefined,
    );
    if (!event) {
      return errorResponse(reply, 400, 'INVALID_WEBHOOK', 'Webhook event is not supported or malformed.');
    }
    const donation = await options.repository.getDonationByOrderId(event.orderId);
    if (
      paymentProvider.providerName === 'razorpay' &&
      (event.amountInPaise === null || event.currency === null)
    ) {
      return errorResponse(reply, 400, 'INVALID_WEBHOOK', 'Razorpay payment amount is missing.');
    }
    if (
      donation &&
      event.amountInPaise !== null &&
      (event.amountInPaise !== donation.amountInPaise || event.currency !== donation.currency)
    ) {
      return errorResponse(reply, 400, 'PAYMENT_AMOUNT_MISMATCH', 'Webhook payment does not match the donation.');
    }
    const result = await options.repository.processPaymentEvent({
      providerEventId: event.providerEventId,
      eventType: event.eventType,
      payloadHash: hashValue(options.jwtSecret, rawBody),
      orderId: event.orderId,
      paymentId: event.paymentId,
    });
    return { received: true, duplicate: result.duplicate };
  });

  app.post(`${API}/goods/pledges`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Goods'], summary: 'Pledge goods for an approved assistance request' },
  }, async (request, reply) => {
    const body = parseBody(goodsPledgeBody, request, reply);
    if (!body) return;
    const helpRequest = await options.repository.getRequest(body.requestId);
    if (
      !helpRequest ||
      helpRequest.status !== 'approved' ||
      (helpRequest.kind !== 'goods' && helpRequest.kind !== 'combined')
    ) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Approved goods request not found.');
    }
    if (body.deliveryMode === 'pickup' && !body.pickupLocation) {
      return errorResponse(reply, 400, 'PICKUP_LOCATION_REQUIRED', 'Pickup location is required.');
    }
    if (body.expiresAt && Date.parse(body.expiresAt) <= Date.now()) {
      return errorResponse(reply, 400, 'INVALID_EXPIRY', 'Expiry must be a future date.');
    }
    const pledge = await options.repository.createGoodsPledge(request.currentUser!.id, {
      ...body,
      pickupLocation: body.pickupLocation ?? null,
      preferredAt: body.preferredAt ?? null,
      expiresAt: body.expiresAt ?? null,
      scheduleDetails: body.scheduleDetails ?? null,
    });
    await options.repository.createAudit(request.currentUser!.id, 'goods.pledge.create', pledge.id);
    return reply.code(201).send(pledge);
  });

  app.get(`${API}/goods/pledges`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Goods'], summary: 'List the caller goods pledges' },
  }, async (request) => ({
    items: await options.repository.listGoodsPledges(request.currentUser!.id, null, 100),
  }));

  app.get(`${API}/ngo/goods/pledges`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Goods', 'Organisations'], summary: 'List goods pledges for assigned NGO cases' },
  }, async (request, reply) => {
    const organisation = await options.repository.getOrganisationForOwner(request.currentUser!.id);
    if (!organisation || organisation.status !== 'verified') {
      return errorResponse(reply, 403, 'ORGANISATION_NOT_VERIFIED', 'A verified organisation is required.');
    }
    return {
      items: await options.repository.listGoodsPledges(null, request.currentUser!.id, 100),
    };
  });

  app.post(`${API}/ngo/goods/pledges/:id/decision`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Goods'], summary: 'Accept or reject an assigned goods pledge' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Goods pledge ID is invalid.');
    const body = parseBody(goodsDecisionBody, request, reply);
    if (!body) return;
    if (body.decision === 'rejected' && !body.reason) {
      return errorResponse(reply, 400, 'REASON_REQUIRED', 'A rejection reason is required.');
    }
    const pledge = await options.repository.decideGoodsPledge(
      params.data.id,
      request.currentUser!.id,
      body.decision,
      body.reason ?? null,
    );
    if (!pledge) return errorResponse(reply, 409, 'STATE_CONFLICT', 'Pledge is not assigned or awaiting a decision.');
    await options.repository.createAudit(request.currentUser!.id, `goods.pledge.${body.decision}`, pledge.id);
    return pledge;
  });

  app.post(`${API}/ngo/goods/pledges/:id/logistics`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Goods'], summary: 'Confirm logistics for an accepted goods pledge' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Goods pledge ID is invalid.');
    const body = parseBody(logisticsBody, request, reply);
    if (!body) return;
    const pledge = await options.repository.confirmGoodsLogistics(
      params.data.id,
      request.currentUser!.id,
      body.scheduleDetails,
    );
    if (!pledge) return errorResponse(reply, 409, 'STATE_CONFLICT', 'Pledge is not accepted or assigned to you.');
    await options.repository.createAudit(request.currentUser!.id, 'goods.pledge.logistics', pledge.id);
    return pledge;
  });

  app.post(`${API}/ngo/goods/pledges/:id/receipt`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Goods', 'Inventory'], summary: 'Inspect a delivery and stock accepted quantities' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Goods pledge ID is invalid.');
    const body = parseBody(receiptBody, request, reply);
    if (!body) return;
    const pledge = await options.repository.getGoodsPledge(params.data.id);
    if (!pledge) return errorResponse(reply, 404, 'NOT_FOUND', 'Goods pledge not found.');
    if (body.acceptedQuantity + body.rejectedQuantity !== pledge.quantity) {
      return errorResponse(reply, 400, 'QUANTITY_MISMATCH', 'Accepted and rejected quantities must equal the pledge quantity.');
    }
    if (body.rejectedQuantity > 0 && !body.rejectionReason) {
      return errorResponse(reply, 400, 'REASON_REQUIRED', 'A rejection reason is required for rejected goods.');
    }
    const receipt = await options.repository.receiveGoodsPledge({
      pledgeId: pledge.id,
      organisationOwnerId: request.currentUser!.id,
      inspectorId: request.currentUser!.id,
      locationId: body.locationId,
      acceptedQuantity: body.acceptedQuantity,
      rejectedQuantity: body.rejectedQuantity,
      rejectionReason: body.rejectionReason ?? null,
    });
    if (!receipt) return errorResponse(reply, 409, 'STATE_CONFLICT', 'Pledge, location, or organisation is not eligible for receipt.');
    await options.repository.createAudit(request.currentUser!.id, 'goods.pledge.received', pledge.id);
    return reply.code(201).send(receipt);
  });

  app.get(`${API}/ngo/inventory`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Inventory'], summary: 'List the organisation inventory' },
  }, async (request) => options.repository.listInventory(request.currentUser!.id));

  app.post(`${API}/ngo/inventory/locations`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Inventory'], summary: 'Create an inventory location' },
  }, async (request, reply) => {
    const body = parseBody(inventoryLocationBody, request, reply);
    if (!body) return;
    const location = await options.repository.createInventoryLocation(request.currentUser!.id, {
      ...body,
      address: body.address ?? null,
    });
    await options.repository.createAudit(request.currentUser!.id, 'inventory.location.create', location.id);
    return reply.code(201).send(location);
  });

  app.post(`${API}/ngo/inventory/batches/:id/adjust`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Inventory'], summary: 'Adjust stock with a reason and immutable movement record' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Stock batch ID is invalid.');
    const body = parseBody(stockAdjustmentBody, request, reply);
    if (!body) return;
    const batch = await options.repository.adjustStock(
      request.currentUser!.id,
      params.data.id,
      body.quantityChange,
      body.reason,
    );
    if (!batch) return errorResponse(reply, 404, 'NOT_FOUND', 'Stock batch not found.');
    await options.repository.createAudit(request.currentUser!.id, 'inventory.stock.adjust', batch.id);
    return batch;
  });

  app.patch(`${API}/ngo/inventory/batches/:id/status`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Inventory'], summary: 'Quarantine or release a stock batch' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Stock batch ID is invalid.');
    const body = parseBody(stockStatusBody, request, reply);
    if (!body) return;
    const batch = await options.repository.setStockBatchStatus(
      request.currentUser!.id,
      params.data.id,
      body.status,
      body.reason,
    );
    if (!batch) return errorResponse(reply, 404, 'NOT_FOUND', 'Stock batch not found.');
    await options.repository.createAudit(request.currentUser!.id, `inventory.stock.${body.status}`, batch.id);
    return batch;
  });

  app.post(`${API}/admin/inventory/expire`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Inventory', 'Admin'], summary: 'Expire unreserved stock past its expiry date' },
  }, async (request) => {
    const expiredCount = await options.repository.expireStockBatches(
      request.currentUser!.id,
      new Date().toISOString(),
    );
    await options.repository.createAudit(
      request.currentUser!.id,
      'inventory.stock.expire',
      String(expiredCount),
    );
    return { expiredCount };
  });

  app.post(`${API}/ngo/inventory/reservations`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Inventory'], summary: 'Reserve available stock for an assigned approved case' },
  }, async (request, reply) => {
    const body = parseBody(reservationBody, request, reply);
    if (!body) return;
    const reservation = await options.repository.reserveStock(
      request.currentUser!.id,
      body.requestId,
      body.batchId,
      body.quantity,
    );
    await options.repository.createAudit(request.currentUser!.id, 'inventory.stock.reserve', reservation.id);
    return reply.code(201).send(reservation);
  });

  app.post(`${API}/ngo/inventory/reservations/:id/cancel`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Inventory'], summary: 'Cancel an active stock reservation' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Reservation ID is invalid.');
    const body = parseBody(cancelReservationBody, request, reply);
    if (!body) return;
    const reservation = await options.repository.cancelReservation(
      request.currentUser!.id,
      params.data.id,
      body.reason,
    );
    if (!reservation) return errorResponse(reply, 404, 'NOT_FOUND', 'Reservation not found.');
    await options.repository.createAudit(request.currentUser!.id, 'inventory.stock.reservation.cancel', reservation.id);
    return reservation;
  });

  app.post(`${API}/ngo/inventory/reservations/:id/dispatch`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Inventory'], summary: 'Dispatch reserved goods and decrement stock atomically' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Reservation ID is invalid.');
    const body = parseBody(dispatchBody, request, reply);
    if (!body) return;
    const dispatch = await options.repository.dispatchStock(
      request.currentUser!.id,
      params.data.id,
      body.proofAttachmentId ?? null,
    );
    if (!dispatch) return errorResponse(reply, 409, 'STATE_CONFLICT', 'Reservation is not active or assigned to your organisation.');
    await options.repository.createAudit(request.currentUser!.id, 'goods.dispatch.create', dispatch.id);
    return reply.code(201).send(dispatch);
  });

  app.post(`${API}/goods/dispatches/:id/acknowledge`, {
    preHandler: [authenticate, requireRoles('seeker')],
    schema: { tags: ['Goods'], summary: 'Acknowledge receipt of delivered goods' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Dispatch ID is invalid.');
    const body = parseBody(acknowledgementBody, request, reply);
    if (!body) return;
    const dispatch = await options.repository.acknowledgeDispatch(
      request.currentUser!.id,
      params.data.id,
      body.recipientName,
      body.proofAttachmentId ?? null,
    );
    if (!dispatch) return errorResponse(reply, 404, 'NOT_FOUND', 'Dispatch not found or already acknowledged.');
    await options.repository.createAudit(request.currentUser!.id, 'goods.dispatch.acknowledge', dispatch.id);
    return dispatch;
  });

  app.post(`${API}/goods/dispatches/:id/issues`, {
    preHandler: [authenticate, requireRoles('seeker', 'ngo')],
    schema: { tags: ['Goods'], summary: 'Report an issue with a goods delivery' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Dispatch ID is invalid.');
    const body = parseBody(dispatchIssueBody, request, reply);
    if (!body) return;
    const dispatch = await options.repository.reportDispatchIssue(
      request.currentUser!.id,
      params.data.id,
      body.details,
    );
    if (!dispatch) return errorResponse(reply, 404, 'NOT_FOUND', 'Dispatch not found.');
    await options.repository.createAudit(request.currentUser!.id, 'goods.dispatch.issue', dispatch.id);
    return dispatch;
  });

  app.post(`${API}/sponsorships`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Sponsorships'], summary: 'Create a recurring sponsorship commitment' },
  }, async (request, reply) => {
    const body = parseBody(sponsorshipBody, request, reply);
    if (!body) return;
    const campaign = await options.repository.getCampaign(body.fundraiserId);
    if (!campaign) return errorResponse(reply, 404, 'NOT_FOUND', 'Approved campaign not found.');
    if (Date.parse(body.startsAt) < Date.now() - 60_000) {
      return errorResponse(reply, 400, 'INVALID_START_DATE', 'Sponsorship must start now or in the future.');
    }
    const sponsorship = await options.repository.createSponsorship({
      donorId: request.currentUser!.id,
      fundraiserId: body.fundraiserId,
      amountInPaise: body.amountInPaise,
      interval: body.interval,
      startsAt: body.startsAt,
      endsAt: body.endsAt ?? null,
    });
    await options.repository.createAudit(request.currentUser!.id, 'sponsorship.create', sponsorship.id);
    return reply.code(201).send(sponsorship);
  });

  app.get(`${API}/sponsorships`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Sponsorships'], summary: 'List the caller sponsorships' },
  }, async (request) => ({
    items: await options.repository.listSponsorships(request.currentUser!.id),
  }));

  app.patch(`${API}/sponsorships/:id/status`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Sponsorships'], summary: 'Pause, resume, or cancel a sponsorship' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Sponsorship ID is invalid.');
    const body = parseBody(sponsorshipStatusBody, request, reply);
    if (!body) return;
    const sponsorship = await options.repository.changeSponsorshipStatus(
      request.currentUser!.id,
      params.data.id,
      body.status,
    );
    if (!sponsorship) return errorResponse(reply, 404, 'NOT_FOUND', 'Sponsorship not found.');
    await options.repository.createAudit(request.currentUser!.id, `sponsorship.${body.status}`, sponsorship.id);
    return sponsorship;
  });

  app.get(`${API}/sponsorships/:id/instalments`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Sponsorships'], summary: 'List sponsorship instalments' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Sponsorship ID is invalid.');
    const sponsorship = (await options.repository.listSponsorships(request.currentUser!.id)).find(
      (item) => item.id === params.data.id,
    );
    if (!sponsorship) return errorResponse(reply, 404, 'NOT_FOUND', 'Sponsorship not found.');
    return { items: await options.repository.listInstalments(request.currentUser!.id, sponsorship.id) };
  });

  app.post(`${API}/sponsorships/:id/instalments/due`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Sponsorships'], summary: 'Create the next due instalment without charging automatically' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Sponsorship ID is invalid.');
    const instalment = await options.repository.createDueInstalment(
      request.currentUser!.id,
      params.data.id,
      new Date().toISOString(),
    );
    if (!instalment) return errorResponse(reply, 404, 'NOT_FOUND', 'Sponsorship is not active or has expired.');
    await options.repository.createAudit(request.currentUser!.id, 'sponsorship.instalment.create', instalment.id);
    return reply.code(201).send(instalment);
  });

  app.post(`${API}/conversations`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Conversations'], summary: 'Start a private donor-to-verified-NGO conversation' },
  }, async (request, reply) => {
    const body = parseBody(conversationBody, request, reply);
    if (!body) return;
    const conversation = await options.repository.createConversation(
      request.currentUser!.id,
      body.fundraiserId,
    );
    if (!conversation) {
      return errorResponse(
        reply,
        403,
        'CONVERSATION_NOT_ALLOWED',
        'A paid donation and a verified NGO assignment are required to start this conversation.',
      );
    }
    return reply.code(201).send(conversation);
  });

  app.get(`${API}/conversations`, {
    preHandler: [authenticate, requireRoles('donor', 'ngo')],
    schema: { tags: ['Conversations'], summary: 'List conversations where the caller is a participant' },
  }, async (request) => ({
    items: await options.repository.listConversations(request.currentUser!.id),
  }));

  app.get(`${API}/conversations/:id/messages`, {
    preHandler: [authenticate, requireRoles('donor', 'ngo')],
    schema: { tags: ['Conversations'], summary: 'List messages in an accessible conversation' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Conversation ID is invalid.');
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const conversation = await options.repository.getConversation(request.currentUser!.id, params.data.id);
    if (!conversation) return errorResponse(reply, 404, 'NOT_FOUND', 'Conversation not found.');
    const messages = await options.repository.listConversationMessages(
      request.currentUser!.id,
      conversation.id,
      query.limit + 1,
      cursor,
    );
    return pageResult(messages, query.limit);
  });

  app.post(`${API}/conversations/:id/messages`, {
    preHandler: [authenticate, requireRoles('donor', 'ngo')],
    schema: { tags: ['Conversations'], summary: 'Send a private message to an accessible conversation' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Conversation ID is invalid.');
    const body = parseBody(messageBody, request, reply);
    if (!body) return;
    const message = await options.repository.createConversationMessage(
      request.currentUser!.id,
      params.data.id,
      body.body,
    );
    if (!message) return errorResponse(reply, 404, 'NOT_FOUND', 'Open conversation not found.');
    return reply.code(201).send(message);
  });

  app.post(`${API}/complaints`, {
    preHandler: authenticate,
    schema: { tags: ['Complaints'], summary: 'Submit a restricted complaint or safeguarding report' },
  }, async (request, reply) => {
    const body = parseBody(complaintBody, request, reply);
    if (!body) return;
    if (body.requestId && !(await options.repository.getRequest(body.requestId))) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Request not found.');
    }
    if (body.fundraiserId && !(await options.repository.getCampaign(body.fundraiserId))) {
      return errorResponse(reply, 404, 'NOT_FOUND', 'Approved campaign not found.');
    }
    const complaint = await options.repository.createComplaint({
      reporterId: request.currentUser!.id,
      requestId: body.requestId ?? null,
      fundraiserId: body.fundraiserId ?? null,
      category: body.category,
      details: body.details,
      severity: body.severity,
    });
    await options.repository.createAudit(request.currentUser!.id, 'complaint.create', complaint.id);
    return reply.code(201).send(complaint);
  });

  app.get(`${API}/complaints`, {
    preHandler: authenticate,
    schema: { tags: ['Complaints'], summary: 'List complaints submitted by the caller' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listComplaints(
      request.currentUser!.id,
      query.limit + 1,
      cursor,
    );
    return pageResult(records, query.limit);
  });

  app.get(`${API}/admin/complaints`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Complaints', 'Admin'], summary: 'List restricted complaint and safeguarding reports' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listComplaints(null, query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.post(`${API}/admin/complaints/:id/decision`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Complaints', 'Admin'], summary: 'Triage or resolve a complaint' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Complaint ID is invalid.');
    const body = parseBody(complaintDecisionBody, request, reply);
    if (!body) return;
    if ((body.status === 'resolved' || body.status === 'closed') && !body.resolution) {
      return errorResponse(reply, 400, 'RESOLUTION_REQUIRED', 'A resolution note is required.');
    }
    if (body.assignedToId) {
      const assignee = await options.repository.getUserById(body.assignedToId);
      if (!assignee || assignee.status !== 'active' || !assignee.roles.includes('admin')) {
        return errorResponse(reply, 400, 'INVALID_ASSIGNEE', 'Complaint assignee must be an active admin.');
      }
    }
    const complaint = await options.repository.decideComplaint(
      params.data.id,
      request.currentUser!.id,
      body.status,
      body.resolution ?? null,
      body.assignedToId ?? null,
    );
    if (!complaint) return errorResponse(reply, 409, 'STATE_CONFLICT', 'Complaint is not open or triaged.');
    return complaint;
  });

  app.post(`${API}/requests/:id/appeals`, {
    preHandler: [authenticate, requireRoles('seeker')],
    schema: { tags: ['Appeals'], summary: 'Appeal a rejected request decision' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Request ID is invalid.');
    const body = parseBody(appealBody, request, reply);
    if (!body) return;
    const appeal = await options.repository.createAppeal(
      request.currentUser!.id,
      params.data.id,
      body.details,
    );
    if (!appeal) return errorResponse(reply, 409, 'APPEAL_NOT_ALLOWED', 'Only the owner of a rejected request may appeal.');
    await options.repository.createAudit(request.currentUser!.id, 'appeal.create', appeal.id);
    return reply.code(201).send(appeal);
  });

  app.get(`${API}/admin/appeals`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Appeals', 'Admin'], summary: 'List request appeals awaiting review' },
  }, async (request, reply) => {
    const query = parseQuery(pageQuery, request, reply);
    if (!query) return;
    const cursor = decodeCursor(query.cursor, reply);
    if (cursor === undefined) return;
    const records = await options.repository.listAppeals(query.limit + 1, cursor);
    return pageResult(records, query.limit);
  });

  app.post(`${API}/admin/appeals/:id/decision`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Appeals', 'Admin'], summary: 'Accept or reject a request appeal' },
  }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 400, 'INVALID_INPUT', 'Appeal ID is invalid.');
    const body = parseBody(appealDecisionBody, request, reply);
    if (!body) return;
    const appeal = await options.repository.decideAppeal(
      params.data.id,
      request.currentUser!.id,
      body.decision,
      body.note,
    );
    if (!appeal) return errorResponse(reply, 409, 'STATE_CONFLICT', 'Appeal is not awaiting a decision.');
    return appeal;
  });

  app.get(`${API}/me/notification-preferences`, {
    preHandler: authenticate,
    schema: { tags: ['Notifications'], summary: 'Get notification channel preferences' },
  }, async (request) => options.repository.getNotificationPreference(request.currentUser!.id));

  app.patch(`${API}/me/notification-preferences`, {
    preHandler: authenticate,
    schema: { tags: ['Notifications'], summary: 'Update notification channel preferences' },
  }, async (request, reply) => {
    const body = parseBody(notificationPreferenceBody, request, reply);
    if (!body) return;
    if (body.email === true) {
      if (!options.emailNotificationsEnabled) {
        return errorResponse(reply, 503, 'EMAIL_NOTIFICATIONS_UNAVAILABLE', 'Email notifications are not configured.');
      }
      if (!request.currentUser!.profile.email || !request.currentUser!.profile.emailVerifiedAt) {
        return errorResponse(reply, 409, 'EMAIL_NOT_VERIFIED', 'Verify an email address before enabling email notifications.');
      }
    }
    return options.repository.setNotificationPreference(request.currentUser!.id, body);
  });

  app.get(`${API}/reports/me`, {
    preHandler: [authenticate, requireRoles('donor')],
    schema: { tags: ['Reports'], summary: 'Get the caller donor activity summary' },
  }, async (request) => options.repository.getDonorReport(request.currentUser!.id));

  app.get(`${API}/ngo/reports/summary`, {
    preHandler: [authenticate, requireRoles('ngo')],
    schema: { tags: ['Reports', 'Organisations'], summary: 'Get the verified organisation operations summary' },
  }, async (request) => options.repository.getOrganisationReport(request.currentUser!.id));

  app.get(`${API}/admin/reports/overview`, {
    preHandler: [authenticate, requireRoles('admin')],
    schema: { tags: ['Reports', 'Admin'], summary: 'Get an aggregate read-only operations overview' },
  }, async () => options.repository.getAdminReport());

  return app;
}
