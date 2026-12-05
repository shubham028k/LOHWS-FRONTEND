import { Queue, Worker } from 'bullmq';
import type { PrismaClient } from '@prisma/client';
import type { EmailProvider } from '../providers/msg91-email-provider.js';

const QUEUE_NAME = 'notification-email';
const MAX_ATTEMPTS = 5;

type EmailJob = { deliveryId: string };

export async function startNotificationEmailQueue(
  redisUrl: string,
  prisma: PrismaClient,
  emailProvider: EmailProvider,
) {
  const connection = redisConnection(redisUrl);
  const queue = new Queue<EmailJob>(QUEUE_NAME, { connection });
  const worker = new Worker<EmailJob>(
    QUEUE_NAME,
    async (job) => {
      const delivery = await prisma.notificationDelivery.findUnique({
        where: { id: job.data.deliveryId },
        include: {
          notification: {
            include: {
              user: {
                include: { profile: true, notificationPreference: true },
              },
            },
          },
        },
      });
      if (!delivery || ['sent', 'skipped', 'failed'].includes(delivery.status)) return;

      const { notification } = delivery;
      const { user } = notification;
      const email = user.profile?.email;
      if (
        !email ||
        !user.profile?.emailVerifiedAt ||
        !user.notificationPreference?.email
      ) {
        await prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: { status: 'skipped', lastError: null },
        });
        return;
      }

      const attempts = delivery.attempts + 1;
      await prisma.notificationDelivery.update({
        where: { id: delivery.id },
        data: { status: 'processing', attempts },
      });
      try {
        await emailProvider.sendNotificationEmail(
          email,
          user.profile.name,
          notification.type,
          notification.message,
        );
      } catch (error) {
        await prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: attempts >= MAX_ATTEMPTS ? 'failed' : 'pending',
            lastError: 'email_provider_delivery_failed',
          },
        });
        throw error;
      }
      await prisma.notificationDelivery.update({
        where: { id: delivery.id },
        data: { status: 'sent', sentAt: new Date(), lastError: null },
      });
    },
    { connection, concurrency: 5 },
  );

  await Promise.all([queue.waitUntilReady(), worker.waitUntilReady()]);
  const dispatchPending = async () => {
    const pending = await prisma.notificationDelivery.findMany({
      where: { channel: 'email', status: 'pending' },
      orderBy: { createdAt: 'asc' },
      take: 100,
      select: { id: true },
    });
    for (const delivery of pending) {
      await queue.add(
        'send-email',
        { deliveryId: delivery.id },
        {
          jobId: delivery.id,
          attempts: MAX_ATTEMPTS,
          backoff: { type: 'exponential', delay: 1_000 },
          removeOnComplete: 1_000,
          removeOnFail: false,
        },
      );
      await prisma.notificationDelivery.updateMany({
        where: { id: delivery.id, status: 'pending' },
        data: { status: 'queued' },
      });
    }
  };
  await dispatchPending();
  const timer = setInterval(() => {
    void dispatchPending().catch(() => {
      console.error('Could not dispatch pending notification emails.');
    });
  }, 2_000);
  timer.unref();
  worker.on('error', () => {
    console.error('Notification email worker encountered an error.');
  });
  worker.on('failed', (job) => {
    if (!job || job.attemptsMade < MAX_ATTEMPTS) return;
    void prisma.notificationDelivery.updateMany({
      where: {
        id: job.data.deliveryId,
        status: { in: ['pending', 'queued', 'processing'] },
      },
      data: { status: 'failed', lastError: 'email_queue_job_failed' },
    }).catch(() => {
      console.error('Could not record failed notification email delivery.');
    });
  });
  queue.on('error', () => {
    console.error('Notification email queue encountered an error.');
  });

  return {
    async close() {
      clearInterval(timer);
      await Promise.all([worker.close(), queue.close()]);
    },
  };
}

function redisConnection(redisUrl: string) {
  const url = new URL(redisUrl);
  if (url.protocol !== 'redis:' && url.protocol !== 'rediss:') {
    throw new Error('REDIS_URL must use redis:// or rediss://.');
  }
  const port = url.port ? Number(url.port) : url.protocol === 'rediss:' ? 6380 : 6379;
  const database = url.pathname.length > 1 ? Number(url.pathname.slice(1)) : 0;
  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !Number.isInteger(database) ||
    database < 0
  ) {
    throw new Error('REDIS_URL contains an invalid port or database number.');
  }
  return {
    host: url.hostname,
    port,
    db: database,
    maxRetriesPerRequest: null,
    ...(url.username ? { username: decodeURIComponent(url.username) } : {}),
    ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
    ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
  };
}
