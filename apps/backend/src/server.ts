import 'dotenv/config';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { buildApp } from './app.js';
import {
  CloudinaryAttachmentStorage,
  LocalAttachmentStorage,
} from './infrastructure/storage/attachment-storage.js';
import {
  Msg91EmailProvider,
  type Msg91EmailConfiguration,
} from './infrastructure/providers/msg91-email-provider.js';
import { Msg91OtpProvider } from './infrastructure/providers/msg91-otp-provider.js';
import { startNotificationEmailQueue } from './infrastructure/queue/notification-email-queue.js';
import { PrismaRepository } from './prisma-repository.js';
import { RazorpayPaymentProvider, type PaymentProvider } from './payment-provider.js';

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set.`);
  return value;
}

async function main() {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  if (nodeEnv !== 'development' && nodeEnv !== 'test' && nodeEnv !== 'production') {
    throw new Error('NODE_ENV must be development, test, or production.');
  }
  const cloudinaryValues = [
    process.env.CLOUDINARY_CLOUD_NAME,
    process.env.CLOUDINARY_API_KEY,
    process.env.CLOUDINARY_API_SECRET,
  ];
  const hasCloudinaryValues = cloudinaryValues.some((value) => Boolean(value?.trim()));
  const hasAllCloudinaryValues = cloudinaryValues.every((value) => Boolean(value?.trim()));
  if (hasCloudinaryValues && !hasAllCloudinaryValues) {
    throw new Error('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must all be set together.');
  }
  if (nodeEnv === 'production' && !hasAllCloudinaryValues) {
    throw new Error('Cloudinary credentials are required in production.');
  }
  let attachmentStorage: CloudinaryAttachmentStorage | LocalAttachmentStorage;
  if (hasAllCloudinaryValues) {
    const [cloudName, apiKey, apiSecret] = cloudinaryValues;
    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error('Cloudinary credentials are incomplete.');
    }
    attachmentStorage = new CloudinaryAttachmentStorage({ cloudName, apiKey, apiSecret });
  } else {
    attachmentStorage = new LocalAttachmentStorage(resolve(process.env.UPLOAD_DIR ?? '.data/uploads'));
  }

  const msg91Values = [process.env.MSG91_AUTH_KEY, process.env.MSG91_OTP_TEMPLATE_ID];
  const hasMsg91Values = msg91Values.some((value) => Boolean(value?.trim()));
  const hasAllMsg91Values = msg91Values.every((value) => Boolean(value?.trim()));
  if (hasMsg91Values && !hasAllMsg91Values) {
    throw new Error('MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID must both be set.');
  }
  if (nodeEnv === 'production' && !hasAllMsg91Values) {
    throw new Error('MSG91 credentials are required in production.');
  }
  let otpProvider: Msg91OtpProvider | undefined;
  if (hasAllMsg91Values) {
    const [authKey, templateId] = msg91Values;
    if (!authKey || !templateId) throw new Error('MSG91 credentials are incomplete.');
    otpProvider = new Msg91OtpProvider(authKey, templateId);
  }

  const emailValues = [
    process.env.MSG91_EMAIL_DOMAIN,
    process.env.MSG91_EMAIL_FROM,
    process.env.MSG91_EMAIL_FROM_NAME,
    process.env.MSG91_EMAIL_VERIFICATION_TEMPLATE_ID,
    process.env.MSG91_EMAIL_NOTIFICATION_TEMPLATE_ID,
  ];
  const hasEmailValues = emailValues.some((value) => Boolean(value?.trim()));
  const hasAllEmailValues = emailValues.every((value) => Boolean(value?.trim()));
  if (hasEmailValues && !hasAllEmailValues) {
    throw new Error('All MSG91 email domain, sender, and template settings must be set together.');
  }
  if (hasAllEmailValues && !process.env.MSG91_AUTH_KEY?.trim()) {
    throw new Error('MSG91_AUTH_KEY is required for email delivery.');
  }
  if (nodeEnv === 'production' && !hasAllEmailValues) {
    throw new Error('MSG91 email templates and sender settings are required in production.');
  }
  let emailProvider: Msg91EmailProvider | undefined;
  if (hasAllEmailValues) {
    const [domain, fromEmail, fromName, verificationTemplateId, notificationTemplateId] = emailValues;
    const authKey = process.env.MSG91_AUTH_KEY;
    if (!domain || !fromEmail || !fromName || !verificationTemplateId || !notificationTemplateId || !authKey) {
      throw new Error('MSG91 email configuration is incomplete.');
    }
    const emailConfiguration: Msg91EmailConfiguration = {
      authKey,
      domain,
      fromEmail,
      fromName,
      verificationTemplateId,
      notificationTemplateId,
    };
    emailProvider = new Msg91EmailProvider(emailConfiguration);
  }

  const redisUrl = process.env.REDIS_URL;
  if (redisUrl && !emailProvider) {
    throw new Error('MSG91 email configuration is required when REDIS_URL is set.');
  }
  if (nodeEnv === 'production' && !redisUrl) {
    throw new Error('REDIS_URL is required in production.');
  }

  const paymentProviderSetting = process.env.PAYMENT_PROVIDER ?? 'sandbox';
  if (paymentProviderSetting !== 'sandbox' && paymentProviderSetting !== 'razorpay') {
    throw new Error('PAYMENT_PROVIDER must be sandbox or razorpay.');
  }
  const razorpayValues = [
    process.env.RAZORPAY_KEY_ID,
    process.env.RAZORPAY_KEY_SECRET,
    process.env.RAZORPAY_WEBHOOK_SECRET,
  ];
  const hasRazorpayValues = razorpayValues.some((value) => Boolean(value?.trim()));
  const hasAllRazorpayValues = razorpayValues.every((value) => Boolean(value?.trim()));
  if (hasRazorpayValues && !hasAllRazorpayValues) {
    throw new Error('RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET must all be set together.');
  }
  if (paymentProviderSetting === 'razorpay' && !hasAllRazorpayValues) {
    throw new Error('Razorpay credentials are required when PAYMENT_PROVIDER=razorpay.');
  }
  if (paymentProviderSetting === 'sandbox' && hasRazorpayValues) {
    throw new Error('Set PAYMENT_PROVIDER=razorpay to use the configured Razorpay credentials.');
  }
  if (nodeEnv === 'production' && paymentProviderSetting !== 'razorpay') {
    throw new Error('PAYMENT_PROVIDER=razorpay is required in production.');
  }
  let paymentProvider: PaymentProvider | undefined;
  if (paymentProviderSetting === 'razorpay') {
    const [keyId, keySecret, webhookSecret] = razorpayValues;
    if (!keyId || !keySecret || !webhookSecret) {
      throw new Error('Razorpay credentials are incomplete.');
    }
    paymentProvider = new RazorpayPaymentProvider(keyId, keySecret, webhookSecret);
  }

  const jwtSecret = required('JWT_SECRET');
  const prisma = new PrismaClient();
  let closeEmailQueue: (() => Promise<void>) | undefined;
  try {
    await prisma.$connect();
    if (redisUrl && emailProvider) {
      const emailQueue = await startNotificationEmailQueue(redisUrl, prisma, emailProvider);
      closeEmailQueue = emailQueue.close;
    }
    const app = await buildApp({
      repository: new PrismaRepository(prisma),
      jwtSecret,
      nodeEnv,
      devOtpEnabled: process.env.DEV_OTP_ENABLED === 'true',
      devOtpCode: process.env.DEV_OTP_CODE ?? '123456',
      uploadDir: resolve(process.env.UPLOAD_DIR ?? '.data/uploads'),
      attachmentStorage,
      emailNotificationsEnabled: Boolean(closeEmailQueue),
      ...(otpProvider ? { otpProvider } : {}),
      ...(emailProvider ? { emailProvider } : {}),
      ...(paymentProvider ? { paymentProvider } : {}),
    });
    const port = Number(process.env.PORT ?? 4000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT is invalid.');
    await app.listen({ host: process.env.HOST ?? '127.0.0.1', port });

    const shutdown = async () => {
      await app.close();
      await closeEmailQueue?.();
      await prisma.$disconnect();
    };
    process.once('SIGINT', () => void shutdown());
    process.once('SIGTERM', () => void shutdown());
  } catch (error) {
    await closeEmailQueue?.();
    await prisma.$disconnect();
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error('Backend failed to start:', error);
  process.exitCode = 1;
});
