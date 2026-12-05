import { Prisma, PrismaClient } from '@prisma/client';
import type {
  AuditEntry,
  AdminReport,
  Appeal,
  Attachment,
  Campaign,
  CaseAssignment,
  Complaint,
  Conversation,
  ConversationMessage,
  Donation,
  EmailVerificationChallenge,
  DonorReport,
  FieldVisit,
  Fundraiser,
  GoodsDispatch,
  GoodsPledge,
  GoodsReceipt,
  HelpRequest,
  InventoryLocation,
  Notification,
  NotificationPreference,
  Organisation,
  OrganisationReport,
  OtpChallenge,
  PageCursor,
  PaymentEventResult,
  ProfileInput,
  RequestInput,
  Role,
  Session,
  Sponsorship,
  SponsorshipInstalment,
  StockBatch,
  StockReservation,
  User,
} from './domain.js';
import type { Repository } from './repository.js';

type UserWithRelations = Prisma.UserGetPayload<{
  include: { roles: true; profile: true };
}>;

function mapUser(record: UserWithRelations): User {
  return {
    id: record.id,
    phone: record.phone,
    status: record.status === 'blocked' ? 'blocked' : 'active',
    roles: record.roles.map(({ role }) => role as Role),
    createdAt: record.createdAt.toISOString(),
    profile: {
      name: record.profile?.name ?? null,
      city: record.profile?.city ?? null,
      area: record.profile?.area ?? null,
      language: record.profile?.language ?? 'en',
      email: record.profile?.email ?? null,
      emailVerifiedAt: record.profile?.emailVerifiedAt?.toISOString() ?? null,
    },
  };
}

function mapRequest(record: Prisma.HelpRequestGetPayload<object>): HelpRequest {
  const data = record.data;
  return {
    id: record.id,
    userId: record.userId,
    title: record.title,
    details: record.details,
    kind: record.kind,
    city: record.city,
    area: record.area,
    address: record.address,
    landmark: record.landmark,
    route: record.route,
    data:
      data !== null && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : {},
    status: record.status as HelpRequest['status'],
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapFundraiser(record: Prisma.FundraiserGetPayload<object>): Fundraiser {
  return {
    id: record.id,
    userId: record.userId,
    requestId: record.requestId,
    title: record.title,
    story: record.story,
    targetAmount: Number(record.targetAmount),
    status: record.status as HelpRequest['status'],
    createdAt: record.createdAt.toISOString(),
  };
}

function mapOrganisation(record: Prisma.OrganisationGetPayload<object>): Organisation {
  return {
    id: record.id,
    ownerId: record.ownerId,
    name: record.name,
    registrationNo: record.registrationNo,
    status: record.status as Organisation['status'],
  };
}

function mapAssignment(record: Prisma.CaseAssignmentGetPayload<object>): CaseAssignment {
  return {
    id: record.id,
    requestId: record.requestId,
    organisationId: record.organisationId,
    workerId: record.workerId,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapFieldVisit(record: Prisma.FieldVisitGetPayload<object>): FieldVisit {
  return {
    id: record.id,
    clientId: record.clientId,
    requestId: record.requestId,
    workerId: record.workerId,
    report: record.report,
    visitedAt: record.visitedAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
  };
}

function mapDonation(record: Prisma.DonationGetPayload<object>): Donation {
  return {
    id: record.id,
    donorId: record.donorId,
    fundraiserId: record.fundraiserId,
    sponsorshipInstalmentId: record.sponsorshipInstalmentId,
    amountInPaise: Number(record.amountInPaise),
    currency: 'INR',
    status: record.status as Donation['status'],
    idempotencyKey: record.idempotencyKey,
    providerOrderId: record.providerOrderId,
    providerPaymentId: record.providerPaymentId,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapGoodsPledge(record: Prisma.GoodsPledgeGetPayload<object>): GoodsPledge {
  return {
    id: record.id,
    donorId: record.donorId,
    requestId: record.requestId,
    itemName: record.itemName,
    category: record.category,
    quantity: record.quantity,
    unit: record.unit,
    condition: record.condition,
    deliveryMode: record.deliveryMode as GoodsPledge['deliveryMode'],
    pickupLocation: record.pickupLocation,
    preferredAt: record.preferredAt?.toISOString() ?? null,
    expiresAt: record.expiresAt?.toISOString() ?? null,
    scheduleDetails: record.scheduleDetails,
    status: record.status as GoodsPledge['status'],
    responseReason: record.responseReason,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapLocation(record: Prisma.InventoryLocationGetPayload<object>): InventoryLocation {
  return {
    id: record.id,
    organisationId: record.organisationId,
    name: record.name,
    city: record.city,
    address: record.address,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapStockBatch(record: Prisma.StockBatchGetPayload<object>): StockBatch {
  return {
    id: record.id,
    locationId: record.locationId,
    itemName: record.itemName,
    category: record.category,
    unit: record.unit,
    condition: record.condition,
    quantityOnHand: record.quantityOnHand,
    quantityReserved: record.quantityReserved,
    status: record.status as StockBatch['status'],
    expiresAt: record.expiresAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapReceipt(
  record: Prisma.GoodsReceiptGetPayload<{ include: { batch: true } }>,
): GoodsReceipt {
  return {
    id: record.id,
    pledgeId: record.pledgeId,
    organisationId: record.organisationId,
    locationId: record.locationId,
    inspectorId: record.inspectorId,
    acceptedQuantity: record.acceptedQuantity,
    rejectedQuantity: record.rejectedQuantity,
    rejectionReason: record.rejectionReason,
    receivedAt: record.receivedAt.toISOString(),
    batch: record.batch ? mapStockBatch(record.batch) : null,
  };
}

function mapReservation(record: Prisma.StockReservationGetPayload<object>): StockReservation {
  return {
    id: record.id,
    batchId: record.batchId,
    organisationId: record.organisationId,
    requestId: record.requestId,
    quantity: record.quantity,
    status: record.status as StockReservation['status'],
    reservedById: record.reservedById,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapDispatch(record: Prisma.GoodsDispatchGetPayload<object>): GoodsDispatch {
  return {
    id: record.id,
    reservationId: record.reservationId,
    organisationId: record.organisationId,
    dispatchedById: record.dispatchedById,
    proofAttachmentId: record.proofAttachmentId,
    status: record.status as GoodsDispatch['status'],
    recipientName: record.recipientName,
    issueReport: record.issueReport,
    dispatchedAt: record.dispatchedAt.toISOString(),
    acknowledgedAt: record.acknowledgedAt?.toISOString() ?? null,
  };
}

function mapSponsorship(record: Prisma.SponsorshipGetPayload<object>): Sponsorship {
  return {
    id: record.id,
    donorId: record.donorId,
    fundraiserId: record.fundraiserId,
    amountInPaise: Number(record.amountInPaise),
    interval: record.interval as Sponsorship['interval'],
    status: record.status as Sponsorship['status'],
    startsAt: record.startsAt.toISOString(),
    endsAt: record.endsAt?.toISOString() ?? null,
    nextDueAt: record.nextDueAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
  };
}

function mapInstalment(
  record: Prisma.SponsorshipInstalmentGetPayload<object>,
): SponsorshipInstalment {
  return {
    id: record.id,
    sponsorshipId: record.sponsorshipId,
    periodStart: record.periodStart.toISOString(),
    periodEnd: record.periodEnd.toISOString(),
    amountInPaise: Number(record.amountInPaise),
    status: record.status as SponsorshipInstalment['status'],
    attemptCount: record.attemptCount,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapConversation(record: Prisma.ConversationGetPayload<object>): Conversation {
  return {
    id: record.id,
    fundraiserId: record.fundraiserId,
    organisationId: record.organisationId,
    donorId: record.donorId,
    status: record.status as Conversation['status'],
    createdAt: record.createdAt.toISOString(),
  };
}

function mapMessage(record: Prisma.ConversationMessageGetPayload<object>): ConversationMessage {
  return {
    id: record.id,
    conversationId: record.conversationId,
    senderId: record.senderId,
    body: record.body,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapComplaint(record: Prisma.ComplaintGetPayload<object>): Complaint {
  return {
    id: record.id,
    reporterId: record.reporterId,
    requestId: record.requestId,
    fundraiserId: record.fundraiserId,
    category: record.category,
    details: record.details,
    severity: record.severity as Complaint['severity'],
    status: record.status as Complaint['status'],
    assignedToId: record.assignedToId,
    resolution: record.resolution,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapAppeal(record: Prisma.AppealGetPayload<object>): Appeal {
  return {
    id: record.id,
    requestId: record.requestId,
    applicantId: record.applicantId,
    details: record.details,
    status: record.status as Appeal['status'],
    decisionNote: record.decisionNote,
    decidedById: record.decidedById,
    createdAt: record.createdAt.toISOString(),
    decidedAt: record.decidedAt?.toISOString() ?? null,
  };
}

function notFoundError(message: string) {
  return Object.assign(new Error(message), { statusCode: 404 });
}

function cursorWhere(cursor: PageCursor) {
  const timestamp = new Date(cursor.createdAt);
  return {
    OR: [
      { createdAt: { lt: timestamp } },
      { createdAt: timestamp, id: { lt: cursor.id } },
    ],
  };
}

function addMonths(value: Date, months: number) {
  const date = new Date(value);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date;
}

export class PrismaRepository implements Repository {
  constructor(private readonly prisma: PrismaClient) {}

  async getUserByPhone(phone: string) {
    const user = await this.prisma.user.findUnique({
      where: { phone },
      include: { roles: true, profile: true },
    });
    return user ? mapUser(user) : null;
  }

  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: true, profile: true },
    });
    return user ? mapUser(user) : null;
  }

  async createUser(phone: string, role: Role) {
    const user = await this.prisma.user.create({
      data: {
        phone,
        roles: { create: { role } },
        profile: { create: {} },
      },
      include: { roles: true, profile: true },
    });
    return mapUser(user);
  }

  async setUserRoles(userId: string, roles: Role[]) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.userRole.deleteMany({ where: { userId } });
      await transaction.userRole.createMany({
        data: [...new Set(roles)].map((role) => ({ userId, role })),
      });
      const user = await transaction.user.findUnique({
        where: { id: userId },
        include: { roles: true, profile: true },
      });
      return user ? mapUser(user) : null;
    });
  }

  async setUserStatus(userId: string, status: 'active' | 'blocked') {
    const result = await this.prisma.user.updateMany({ where: { id: userId }, data: { status } });
    return result.count ? this.getUserById(userId) : null;
  }

  async countAdmins() {
    return this.prisma.user.count({
      where: { status: 'active', roles: { some: { role: 'admin' } } },
    });
  }

  async listUsers(query: string, limit: number, cursor: PageCursor | null) {
    const users = await this.prisma.user.findMany({
      where: {
        phone: { contains: query },
        ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { roles: true, profile: true },
    });
    return users.map(mapUser);
  }

  async updateProfile(userId: string, profile: ProfileInput) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          upsert: {
            create: profile,
            update: profile,
          },
        },
      },
      include: { roles: true, profile: true },
    });
    return mapUser(user);
  }

  async saveOtp(challenge: OtpChallenge) {
    await this.prisma.otpChallenge.upsert({
      where: { phone: challenge.phone },
      create: {
        phone: challenge.phone,
        codeHash: challenge.codeHash,
        requestedRole: challenge.requestedRole,
        attempts: challenge.attempts,
        expiresAt: new Date(challenge.expiresAt),
      },
      update: {
        codeHash: challenge.codeHash,
        requestedRole: challenge.requestedRole,
        attempts: challenge.attempts,
        expiresAt: new Date(challenge.expiresAt),
      },
    });
  }

  async getOtp(phone: string) {
    const otp = await this.prisma.otpChallenge.findUnique({ where: { phone } });
    return otp
      ? {
          phone: otp.phone,
          codeHash: otp.codeHash,
          requestedRole: otp.requestedRole as OtpChallenge['requestedRole'],
          attempts: otp.attempts,
          expiresAt: otp.expiresAt.toISOString(),
        }
      : null;
  }

  async incrementOtpAttempts(phone: string) {
    await this.prisma.otpChallenge.updateMany({
      where: { phone },
      data: { attempts: { increment: 1 } },
    });
    return (await this.getOtp(phone))?.attempts ?? 0;
  }

  async consumeOtp(phone: string, codeHash: string) {
    const result = await this.prisma.otpChallenge.deleteMany({
      where: {
        phone,
        codeHash,
        attempts: { lt: 5 },
        expiresAt: { gt: new Date() },
      },
    });
    return result.count === 1;
  }

  async deleteOtp(phone: string) {
    await this.prisma.otpChallenge.deleteMany({ where: { phone } });
  }

  async getEmailVerificationChallenge(userId: string) {
    const challenge = await this.prisma.emailVerificationChallenge.findUnique({ where: { userId } });
    return challenge
      ? {
          userId: challenge.userId,
          email: challenge.email,
          codeHash: challenge.codeHash,
          attempts: challenge.attempts,
          expiresAt: challenge.expiresAt.toISOString(),
          createdAt: challenge.createdAt.toISOString(),
        }
      : null;
  }

  async saveEmailVerificationChallenge(challenge: EmailVerificationChallenge) {
    return this.prisma.$transaction(async (transaction) => {
      const owner = await transaction.profile.findFirst({
        where: { email: challenge.email, userId: { not: challenge.userId } },
        select: { userId: true },
      });
      if (owner) return false;
      const pendingOwner = await transaction.emailVerificationChallenge.findFirst({
        where: { email: challenge.email, userId: { not: challenge.userId } },
        select: { userId: true },
      });
      if (pendingOwner) return false;
      await transaction.emailVerificationChallenge.upsert({
        where: { userId: challenge.userId },
        create: {
          userId: challenge.userId,
          email: challenge.email,
          codeHash: challenge.codeHash,
          attempts: challenge.attempts,
          expiresAt: new Date(challenge.expiresAt),
          createdAt: new Date(challenge.createdAt),
        },
        update: {
          email: challenge.email,
          codeHash: challenge.codeHash,
          attempts: challenge.attempts,
          expiresAt: new Date(challenge.expiresAt),
          createdAt: new Date(challenge.createdAt),
        },
      });
      return true;
    });
  }

  async incrementEmailVerificationAttempts(userId: string) {
    await this.prisma.emailVerificationChallenge.updateMany({
      where: { userId },
      data: { attempts: { increment: 1 } },
    });
    return (await this.getEmailVerificationChallenge(userId))?.attempts ?? 0;
  }

  async deleteEmailVerificationChallenge(userId: string) {
    await this.prisma.emailVerificationChallenge.deleteMany({ where: { userId } });
  }

  async consumeEmailVerificationChallenge(userId: string, email: string, codeHash: string) {
    return this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.emailVerificationChallenge.deleteMany({
        where: {
          userId,
          email,
          codeHash,
          attempts: { lt: 5 },
          expiresAt: { gt: new Date() },
        },
      });
      if (consumed.count !== 1) return false;
      await transaction.profile.upsert({
        where: { userId },
        create: { userId, email, emailVerifiedAt: new Date() },
        update: { email, emailVerifiedAt: new Date() },
      });
      return true;
    });
  }

  async createSession(session: Session) {
    await this.prisma.session.create({
      data: {
        id: session.id,
        userId: session.userId,
        refreshTokenHash: session.refreshTokenHash,
        expiresAt: new Date(session.expiresAt),
      },
    });
  }

  async getSessionByHash(hash: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshTokenHash: hash },
    });
    return session
      ? {
          id: session.id,
          userId: session.userId,
          refreshTokenHash: session.refreshTokenHash,
          expiresAt: session.expiresAt.toISOString(),
          revokedAt: session.revokedAt?.toISOString() ?? null,
        }
      : null;
  }

  async getSessionById(id: string) {
    const session = await this.prisma.session.findUnique({ where: { id } });
    return session
      ? {
          id: session.id,
          userId: session.userId,
          refreshTokenHash: session.refreshTokenHash,
          expiresAt: session.expiresAt.toISOString(),
          revokedAt: session.revokedAt?.toISOString() ?? null,
        }
      : null;
  }

  async rotateSession(id: string, currentHash: string, nextHash: string, expiresAt: string) {
    const result = await this.prisma.session.updateMany({
      where: {
        id,
        refreshTokenHash: currentHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { refreshTokenHash: nextHash, expiresAt: new Date(expiresAt) },
    });
    return result.count === 1;
  }

  async revokeSession(id: string) {
    await this.prisma.session.updateMany({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  async createRequest(userId: string, input: RequestInput) {
    const request = await this.prisma.helpRequest.create({
      data: {
        userId,
        title: input.title,
        details: input.details,
        kind: input.kind,
        city: input.city,
        area: input.area,
        address: input.address,
        landmark: input.landmark,
        route: input.route,
        data: (input.data ?? {}) as Prisma.InputJsonValue,
      },
    });
    return mapRequest(request);
  }

  async getRequest(id: string) {
    const request = await this.prisma.helpRequest.findUnique({ where: { id } });
    return request ? mapRequest(request) : null;
  }

  async listRequests(userId: string | null, limit: number, cursor: PageCursor | null) {
    const requests = await this.prisma.helpRequest.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return requests.map(mapRequest);
  }

  async updateRequest(id: string, input: RequestInput) {
    const request = await this.prisma.helpRequest.update({
      where: { id },
      data: {
        title: input.title,
        details: input.details,
        kind: input.kind,
        city: input.city,
        area: input.area,
        address: input.address,
        landmark: input.landmark,
        route: input.route,
        data: input.data === undefined ? undefined : (input.data as Prisma.InputJsonValue),
      },
    });
    return mapRequest(request);
  }

  async submitRequest(id: string) {
    const request = await this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.helpRequest.update({
        where: { id },
        data: { status: 'submitted', submittedAt: new Date() },
      });
      await transaction.fundraiser.updateMany({
        where: { requestId: id },
        data: { status: 'submitted' },
      });
      return updated;
    });
    return mapRequest(request);
  }

  async createFundraiser(
    userId: string,
    requestId: string,
    input: { title: string; story: string; targetAmount: number },
  ) {
    const fundraiser = await this.prisma.fundraiser.create({
      data: {
        userId,
        requestId,
        title: input.title,
        story: input.story,
        targetAmount: BigInt(input.targetAmount),
      },
    });
    return mapFundraiser(fundraiser);
  }

  async listFundraisers(userId: string | null, limit: number, cursor: PageCursor | null) {
    const fundraisers = await this.prisma.fundraiser.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return fundraisers.map(mapFundraiser);
  }

  async hasFundraiserForRequest(requestId: string) {
    return (await this.prisma.fundraiser.count({ where: { requestId } })) > 0;
  }

  async createAttachment(attachment: Attachment) {
    await this.prisma.attachment.create({
      data: {
        id: attachment.id,
        ownerId: attachment.ownerId,
        requestId: attachment.requestId,
        originalName: attachment.originalName,
        storageKey: attachment.storageKey,
        uploadTokenHash: attachment.uploadTokenHash,
        uploadExpiresAt: new Date(attachment.uploadExpiresAt),
        mimeType: attachment.mimeType,
        size: attachment.size,
        status: attachment.status,
      },
    });
  }

  async getAttachment(id: string) {
    const attachment = await this.prisma.attachment.findUnique({ where: { id } });
    return attachment
      ? {
          id: attachment.id,
          ownerId: attachment.ownerId,
          requestId: attachment.requestId,
          originalName: attachment.originalName,
          storageKey: attachment.storageKey,
          uploadTokenHash: attachment.uploadTokenHash,
          uploadExpiresAt: attachment.uploadExpiresAt.toISOString(),
          mimeType: attachment.mimeType,
          size: attachment.size,
          status: attachment.status as Attachment['status'],
        }
      : null;
  }

  async completeAttachment(id: string) {
    await this.prisma.attachment.update({ where: { id }, data: { status: 'ready' } });
  }

  async listPendingReviews(limit: number, cursor: PageCursor | null) {
    const requests = await this.prisma.helpRequest.findMany({
      where: {
        status: { in: ['submitted', 'under_review'] },
        ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return requests.map(mapRequest);
  }

  async decideReview(
    requestId: string,
    adminId: string,
    decision: 'approved' | 'rejected',
    reason: string | null,
  ) {
    const request = await this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.helpRequest.update({
        where: { id: requestId },
        data: { status: decision },
      });
      await transaction.fundraiser.updateMany({
        where: { requestId },
        data: { status: decision },
      });
      await transaction.review.create({
        data: { requestId, adminId, decision, reason },
      });
      await transaction.auditLog.create({
        data: { actorId: adminId, action: `request.${decision}`, target: requestId },
      });
      const notification = await transaction.notification.create({
        data: {
          userId: updated.userId,
          type: `request.${decision}`,
          message:
            decision === 'approved'
              ? 'Your request was approved.'
              : `Your request needs changes: ${reason ?? 'Please contact support.'}`,
        },
      });
      await transaction.notificationDelivery.create({
        data: { notificationId: notification.id, channel: 'email' },
      });
      return updated;
    });
    return mapRequest(request);
  }

  async createAudit(actorId: string | null, action: string, target: string) {
    await this.prisma.auditLog.create({ data: { actorId, action, target } });
  }

  async listAudit(limit: number, cursor: PageCursor | null) {
    const entries = await this.prisma.auditLog.findMany({
      take: limit,
      where: cursor ? { AND: [cursorWhere(cursor)] } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return entries.map(
      (entry): AuditEntry => ({
        id: entry.id,
        actorId: entry.actorId,
        action: entry.action,
        target: entry.target,
        createdAt: entry.createdAt.toISOString(),
      }),
    );
  }

  async listNotifications(userId: string, limit: number, cursor: PageCursor | null) {
    const notifications = await this.prisma.notification.findMany({
      where: { userId },
      take: limit,
      ...(cursor
        ? { where: { userId, AND: [cursorWhere(cursor)] } }
        : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return notifications.map(
      (notification): Notification => ({
        id: notification.id,
        userId: notification.userId,
        type: notification.type,
        message: notification.message,
        readAt: notification.readAt?.toISOString() ?? null,
        createdAt: notification.createdAt.toISOString(),
      }),
    );
  }

  async markNotificationRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() },
    });
    return result.count > 0;
  }

  async registerOrganisation(userId: string, input: { name: string; registrationNo: string }) {
    const organisation = await this.prisma.organisation.create({
      data: { ownerId: userId, ...input },
    });
    return mapOrganisation(organisation);
  }

  async getOrganisation(id: string) {
    const organisation = await this.prisma.organisation.findUnique({ where: { id } });
    return organisation ? mapOrganisation(organisation) : null;
  }

  async getOrganisationForOwner(userId: string) {
    const organisation = await this.prisma.organisation.findFirst({
      where: { ownerId: userId },
      orderBy: { createdAt: 'desc' },
    });
    return organisation ? mapOrganisation(organisation) : null;
  }

  async verifyOrganisation(
    id: string,
    adminId: string,
    decision: 'verified' | 'rejected',
    reason: string | null,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const changed = await transaction.organisation.updateMany({
        where: { id, status: 'pending' },
        data: {
          status: decision,
          rejectionReason: decision === 'rejected' ? reason : null,
          verifiedById: adminId,
          verifiedAt: decision === 'verified' ? new Date() : null,
        },
      });
      if (!changed.count) return null;
      const updated = await transaction.organisation.findUniqueOrThrow({ where: { id } });
      if (decision === 'verified') {
        await transaction.userRole.upsert({
          where: { userId_role: { userId: updated.ownerId, role: 'ngo' } },
          create: { userId: updated.ownerId, role: 'ngo' },
          update: {},
        });
      }
      await transaction.auditLog.create({
        data: { actorId: adminId, action: `organisation.${decision}`, target: id },
      });
      const notification = await transaction.notification.create({
        data: {
          userId: updated.ownerId,
          type: `organisation.${decision}`,
          message:
            decision === 'verified'
              ? 'Your organisation was verified.'
              : `Organisation review: ${reason ?? 'Please contact support.'}`,
        },
      });
      await transaction.notificationDelivery.create({
        data: { notificationId: notification.id, channel: 'email' },
      });
      return mapOrganisation(updated);
    });
  }

  async createAssignment(
    adminId: string,
    requestId: string,
    target: { organisationId?: string; workerId?: string },
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const assignment = await transaction.caseAssignment.create({
        data: {
          requestId,
          assignedById: adminId,
          organisationId: target.organisationId,
          workerId: target.workerId,
        },
      });
      await transaction.auditLog.create({
        data: { actorId: adminId, action: 'case.assign', target: assignment.id },
      });
      return mapAssignment(assignment);
    });
  }

  async isWorkerAssignedToRequest(workerId: string, requestId: string) {
    return (await this.prisma.caseAssignment.count({
      where: { workerId, requestId, status: 'assigned' },
    })) > 0;
  }

  async isOrganisationAssignedToRequest(organisationOwnerId: string, requestId: string) {
    return (await this.prisma.caseAssignment.count({
      where: {
        requestId,
        status: 'assigned',
        organisation: { ownerId: organisationOwnerId, status: 'verified' },
      },
    })) > 0;
  }

  async listWorkerAssignments(workerId: string, limit: number) {
    const assignments = await this.prisma.caseAssignment.findMany({
      where: { workerId, status: 'assigned' },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { request: true },
    });
    return assignments.map(({ request, ...assignment }) => ({
      assignment: mapAssignment(assignment),
      request: mapRequest(request),
    }));
  }

  async listOrganisationCases(userId: string, limit: number) {
    const organisation = await this.prisma.organisation.findFirst({
      where: { ownerId: userId, status: 'verified' },
      include: {
        assignments: {
          where: { status: 'assigned' },
          take: limit,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          include: { request: true },
        },
      },
    });
    return (organisation?.assignments ?? []).map(({ request, ...assignment }) => ({
      assignment: mapAssignment(assignment),
      request: mapRequest(request),
    }));
  }

  async createFieldVisit(
    workerId: string,
    input: { clientId: string; requestId: string; report: string; visitedAt: string },
  ) {
    try {
      const visit = await this.prisma.fieldVisit.create({
        data: {
          ...input,
          workerId,
          visitedAt: new Date(input.visitedAt),
        },
      });
      return { visit: mapFieldVisit(visit), duplicate: false };
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
        throw error;
      }
      const existing = await this.prisma.fieldVisit.findUnique({
        where: { clientId: input.clientId },
      });
      if (existing?.workerId === workerId && existing.requestId === input.requestId) {
        return { visit: mapFieldVisit(existing), duplicate: true };
      }
      throw error;
    }
  }

  async getFieldVisit(id: string) {
    const visit = await this.prisma.fieldVisit.findUnique({ where: { id } });
    return visit ? mapFieldVisit(visit) : null;
  }

  async createVisitEvidence(input: {
    visitId: string;
    workerId: string;
    attachmentId: string;
    signatureAttachmentId: string | null;
    capturedAt: string;
  }) {
    await this.prisma.$transaction(async (transaction) => {
      const visit = await transaction.fieldVisit.findFirst({
        where: { id: input.visitId, workerId: input.workerId },
      });
      if (!visit) throw notFoundError('Field visit not found.');
      const attachmentIds = [input.attachmentId, input.signatureAttachmentId].filter(
        (id): id is string => id !== null,
      );
      const attachments = await transaction.attachment.findMany({
        where: {
          id: { in: attachmentIds },
          ownerId: input.workerId,
          requestId: visit.requestId,
          status: 'ready',
        },
        select: { id: true },
      });
      if (attachments.length !== attachmentIds.length) {
        throw notFoundError('Visit evidence is not accessible.');
      }
      await transaction.visitEvidence.create({
        data: {
          visitId: visit.id,
          attachmentId: input.attachmentId,
          signatureAttachmentId: input.signatureAttachmentId,
          capturedAt: new Date(input.capturedAt),
        },
      });
    });
  }

  async listCampaigns(limit: number, cursor: PageCursor | null) {
    const fundraisers = await this.prisma.fundraiser.findMany({
      where: {
        status: 'approved',
        ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        request: { select: { city: true, area: true, kind: true } },
        donations: {
          where: { status: 'paid' },
          select: { donorId: true, amountInPaise: true },
        },
      },
    });
    return fundraisers.map(
      (fundraiser): Campaign => ({
        id: fundraiser.id,
        title: fundraiser.title,
        name: 'Verified recipient',
        area: [fundraiser.request.area, fundraiser.request.city].filter(Boolean).join(', '),
        cat: fundraiser.request.kind,
        goal: Number(fundraiser.targetAmount),
        raised: fundraiser.donations.reduce((total, donation) => total + Number(donation.amountInPaise), 0) / 100,
        donors: new Set(fundraiser.donations.map((donation) => donation.donorId)).size,
        days: Math.max(
          0,
          30 - Math.floor((Date.now() - fundraiser.createdAt.getTime()) / 86_400_000),
        ),
        story: fundraiser.story,
        createdAt: fundraiser.createdAt.toISOString(),
      }),
    );
  }

  async getCampaign(id: string) {
    const fundraiser = await this.prisma.fundraiser.findFirst({
      where: { id, status: 'approved' },
      include: {
        request: { select: { city: true, area: true, kind: true } },
        donations: { where: { status: 'paid' }, select: { donorId: true, amountInPaise: true } },
      },
    });
    if (!fundraiser) return null;
    return {
      id: fundraiser.id,
      title: fundraiser.title,
      name: 'Verified recipient',
      area: [fundraiser.request.area, fundraiser.request.city].filter(Boolean).join(', '),
      cat: fundraiser.request.kind,
      goal: Number(fundraiser.targetAmount),
      raised: fundraiser.donations.reduce((total, donation) => total + Number(donation.amountInPaise), 0) / 100,
      donors: new Set(fundraiser.donations.map((donation) => donation.donorId)).size,
      days: Math.max(
        0,
        30 - Math.floor((Date.now() - fundraiser.createdAt.getTime()) / 86_400_000),
      ),
      story: fundraiser.story,
      createdAt: fundraiser.createdAt.toISOString(),
    } satisfies Campaign;
  }

  async getDonationByIdempotencyKey(key: string) {
    const donation = await this.prisma.donation.findUnique({ where: { idempotencyKey: key } });
    return donation ? mapDonation(donation) : null;
  }

  async createDonation(input: {
    donorId: string;
    fundraiserId: string;
    amountInPaise: number;
    idempotencyKey: string;
    sponsorshipInstalmentId?: string;
  }) {
    const donation = await this.prisma.$transaction(async (transaction) => {
      if (input.sponsorshipInstalmentId) {
        const instalment = await transaction.sponsorshipInstalment.findFirst({
          where: {
            id: input.sponsorshipInstalmentId,
            sponsorship: { donorId: input.donorId },
          },
        });
        if (
          !instalment ||
          instalment.amountInPaise !== BigInt(input.amountInPaise) ||
          instalment.status === 'paid' ||
          instalment.status === 'skipped'
        ) {
          throw Object.assign(new Error('Sponsorship instalment is not payable.'), { statusCode: 409 });
        }
        if (instalment.status === 'failed') {
          await transaction.sponsorshipInstalment.update({
            where: { id: instalment.id },
            data: { status: 'due', attemptCount: { increment: 1 } },
          });
        }
      }
      return transaction.donation.create({
        data: {
          ...input,
          sponsorshipInstalmentId: input.sponsorshipInstalmentId,
          amountInPaise: BigInt(input.amountInPaise),
        },
      });
    });
    return mapDonation(donation);
  }

  async setDonationOrder(id: string, orderId: string) {
    await this.prisma.$transaction(async (transaction) => {
      const result = await transaction.donation.updateMany({
        where: { id, status: 'creating' },
        data: { providerOrderId: orderId, status: 'created' },
      });
      if (!result.count) {
        const existing = await transaction.donation.findUnique({ where: { id } });
        if (!existing || existing.providerOrderId !== orderId) {
          throw notFoundError('Donation cannot be updated.');
        }
      }
    });
    const donation = await this.prisma.donation.findUnique({ where: { id } });
    if (!donation) throw notFoundError('Donation not found.');
    return mapDonation(donation);
  }

  async getDonationById(id: string) {
    const donation = await this.prisma.donation.findUnique({ where: { id } });
    return donation ? mapDonation(donation) : null;
  }

  async getDonationByOrderId(orderId: string) {
    const donation = await this.prisma.donation.findUnique({ where: { providerOrderId: orderId } });
    return donation ? mapDonation(donation) : null;
  }

  async setDonationAuthorized(id: string, paymentId: string) {
    await this.prisma.donation.updateMany({
      where: { id, status: 'created' },
      data: { status: 'authorized', providerPaymentId: paymentId },
    });
    const donation = await this.prisma.donation.findUnique({ where: { id } });
    if (!donation) throw notFoundError('Donation not found.');
    if (
      (donation.status === 'authorized' || donation.status === 'paid') &&
      donation.providerPaymentId === paymentId
    ) {
      return mapDonation(donation);
    }
    if (donation.status !== 'authorized' && donation.status !== 'paid') {
      throw Object.assign(new Error('Donation cannot be authorized in its current state.'), {
        statusCode: 409,
      });
    }
    throw Object.assign(new Error('Donation was authorized with another payment.'), {
      statusCode: 409,
    });
  }

  async processPaymentEvent(input: {
    providerEventId: string;
    eventType: string;
    payloadHash: string;
    orderId: string | null;
    paymentId: string | null;
  }): Promise<PaymentEventResult> {
    const previousEvent = await this.prisma.paymentEvent.findUnique({
      where: { providerEventId: input.providerEventId },
    });
    if (previousEvent) {
      if (previousEvent.payloadHash !== input.payloadHash) {
        throw Object.assign(new Error('Payment event ID was reused with a different payload.'), {
          statusCode: 409,
        });
      }
      const donation = input.orderId ? await this.getDonationByOrderId(input.orderId) : null;
      return { duplicate: true, donation };
    }
    try {
      return await this.prisma.$transaction(async (transaction) => {
        await transaction.paymentEvent.create({
          data: {
            providerEventId: input.providerEventId,
            eventType: input.eventType,
            payloadHash: input.payloadHash,
          },
        });
        const donation = input.orderId
          ? await transaction.donation.findUnique({ where: { providerOrderId: input.orderId } })
          : null;
        if (donation && input.eventType === 'payment.captured') {
          const updated = await transaction.donation.updateMany({
            where: {
              id: donation.id,
              status: { notIn: ['paid', 'refunded'] },
              OR: [{ providerPaymentId: null }, { providerPaymentId: input.paymentId }],
            },
            data: {
              status: 'paid',
              providerPaymentId: input.paymentId ?? undefined,
            },
          });
          if (updated.count) {
            await transaction.ledgerEntry.create({
              data: {
                donationId: donation.id,
                entryType: 'donation_captured',
                amountInPaise: donation.amountInPaise,
              },
            });
            if (donation.sponsorshipInstalmentId) {
              await transaction.sponsorshipInstalment.updateMany({
                where: { id: donation.sponsorshipInstalmentId, status: { not: 'paid' } },
                data: { status: 'paid' },
              });
            }
          }
        } else if (donation && input.eventType === 'payment.failed') {
          const failed = await transaction.donation.updateMany({
            where: { id: donation.id, status: 'created' },
            data: { status: 'failed' },
          });
          if (failed.count && donation.sponsorshipInstalmentId) {
            await transaction.sponsorshipInstalment.updateMany({
              where: { id: donation.sponsorshipInstalmentId, status: 'due' },
              data: { status: 'failed' },
            });
          }
        }
        await transaction.paymentEvent.update({
          where: { providerEventId: input.providerEventId },
          data: { processedAt: new Date() },
        });
        const updatedDonation = donation
          ? await transaction.donation.findUnique({ where: { id: donation.id } })
          : null;
        return {
          duplicate: false,
          donation: updatedDonation ? mapDonation(updatedDonation) : null,
        };
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
        throw error;
      }
      const concurrentDuplicate = await this.prisma.paymentEvent.findUnique({
        where: { providerEventId: input.providerEventId },
      });
      if (!concurrentDuplicate) throw error;
      if (concurrentDuplicate.payloadHash !== input.payloadHash) {
        throw Object.assign(new Error('Payment event ID was reused with a different payload.'), {
          statusCode: 409,
        });
      }
      const donation = input.orderId ? await this.getDonationByOrderId(input.orderId) : null;
      return { duplicate: true, donation };
    }
  }

  async createGoodsPledge(
    donorId: string,
    input: {
      requestId: string;
      itemName: string;
      category: string;
      quantity: number;
      unit: string;
      condition: string;
      deliveryMode: 'pickup' | 'dropoff';
      pickupLocation: string | null;
      preferredAt: string | null;
      expiresAt: string | null;
      scheduleDetails: string | null;
    },
  ) {
    const pledge = await this.prisma.goodsPledge.create({
      data: {
        ...input,
        donorId,
        preferredAt: input.preferredAt ? new Date(input.preferredAt) : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });
    return mapGoodsPledge(pledge);
  }

  async getGoodsPledge(id: string) {
    const pledge = await this.prisma.goodsPledge.findUnique({ where: { id } });
    return pledge ? mapGoodsPledge(pledge) : null;
  }

  async listGoodsPledges(
    donorId: string | null,
    organisationOwnerId: string | null,
    limit: number,
  ) {
    const pledges = await this.prisma.goodsPledge.findMany({
      where: donorId
        ? { donorId }
        : organisationOwnerId
          ? {
              request: {
                assignment: {
                  organisation: { ownerId: organisationOwnerId, status: 'verified' },
                },
              },
            }
          : {},
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return pledges.map(mapGoodsPledge);
  }

  async decideGoodsPledge(
    id: string,
    organisationOwnerId: string,
    decision: 'accepted' | 'rejected',
    reason: string | null,
  ) {
    const pledge = await this.prisma.goodsPledge.findFirst({
      where: {
        id,
        status: 'pending',
        request: {
          assignment: {
            organisation: { ownerId: organisationOwnerId, status: 'verified' },
          },
        },
      },
    });
    if (!pledge) return null;
    const updated = await this.prisma.goodsPledge.updateMany({
      where: { id, status: 'pending' },
      data: { status: decision, responseReason: reason },
    });
    if (!updated.count) return null;
    const result = await this.prisma.goodsPledge.findUnique({ where: { id } });
    return result ? mapGoodsPledge(result) : null;
  }

  async confirmGoodsLogistics(
    id: string,
    organisationOwnerId: string,
    scheduleDetails: string,
  ) {
    const result = await this.prisma.goodsPledge.updateMany({
      where: {
        id,
        status: 'accepted',
        request: {
          assignment: {
            organisation: { ownerId: organisationOwnerId, status: 'verified' },
          },
        },
      },
      data: { status: 'logistics_confirmed', scheduleDetails },
    });
    if (!result.count) return null;
    const pledge = await this.prisma.goodsPledge.findUnique({ where: { id } });
    return pledge ? mapGoodsPledge(pledge) : null;
  }

  async createInventoryLocation(
    userId: string,
    input: { name: string; city: string; address: string | null },
  ) {
    const organisation = await this.prisma.organisation.findFirst({
      where: { ownerId: userId, status: 'verified' },
    });
    if (!organisation) throw Object.assign(new Error('A verified organisation is required.'), { statusCode: 403 });
    const location = await this.prisma.inventoryLocation.create({
      data: { ...input, organisationId: organisation.id },
    });
    return mapLocation(location);
  }

  async listInventory(userId: string) {
    const organisation = await this.prisma.organisation.findFirst({
      where: { ownerId: userId, status: 'verified' },
    });
    if (!organisation) throw Object.assign(new Error('A verified organisation is required.'), { statusCode: 403 });
    const [locations, batches] = await Promise.all([
      this.prisma.inventoryLocation.findMany({
        where: { organisationId: organisation.id },
        orderBy: [{ city: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.stockBatch.findMany({
        where: { location: { organisationId: organisation.id } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    ]);
    return { locations: locations.map(mapLocation), batches: batches.map(mapStockBatch) };
  }

  async receiveGoodsPledge(input: {
    pledgeId: string;
    organisationOwnerId: string;
    inspectorId: string;
    locationId: string;
    acceptedQuantity: number;
    rejectedQuantity: number;
    rejectionReason: string | null;
  }) {
    return this.prisma.$transaction(async (transaction) => {
      const [pledge, location] = await Promise.all([
        transaction.goodsPledge.findFirst({
          where: {
            id: input.pledgeId,
            status: 'logistics_confirmed',
            request: {
              assignment: {
                organisation: { ownerId: input.organisationOwnerId, status: 'verified' },
              },
            },
          },
        }),
        transaction.inventoryLocation.findFirst({
          where: {
            id: input.locationId,
            organisation: { ownerId: input.organisationOwnerId, status: 'verified' },
          },
        }),
      ]);
      if (
        !pledge ||
        !location ||
        input.acceptedQuantity + input.rejectedQuantity !== pledge.quantity ||
        (input.rejectedQuantity > 0 && !input.rejectionReason)
      ) {
        return null;
      }
      const updated = await transaction.goodsPledge.updateMany({
        where: { id: pledge.id, status: 'logistics_confirmed' },
        data: {
          status: input.acceptedQuantity === pledge.quantity ? 'received' : 'partially_received',
        },
      });
      if (!updated.count) return null;
      const receipt = await transaction.goodsReceipt.create({
        data: {
          pledgeId: pledge.id,
          organisationId: location.organisationId,
          locationId: location.id,
          inspectorId: input.inspectorId,
          acceptedQuantity: input.acceptedQuantity,
          rejectedQuantity: input.rejectedQuantity,
          rejectionReason: input.rejectionReason,
          ...(input.acceptedQuantity > 0
            ? {
                batch: {
                  create: {
                    locationId: location.id,
                    itemName: pledge.itemName,
                    category: pledge.category,
                    unit: pledge.unit,
                    condition: pledge.condition,
                    quantityOnHand: input.acceptedQuantity,
                    expiresAt: pledge.expiresAt,
                    movements: {
                      create: {
                        actorId: input.inspectorId,
                        movementType: 'receipt',
                        quantityChange: input.acceptedQuantity,
                        reason: `Accepted goods pledge ${pledge.id}.`,
                      },
                    },
                  },
                },
              }
            : {}),
        },
        include: { batch: true },
      });
      return mapReceipt(receipt);
    });
  }

  async adjustStock(userId: string, batchId: string, quantityChange: number, reason: string) {
    const batch = await this.prisma.stockBatch.findFirst({
      where: {
        id: batchId,
        location: { organisation: { ownerId: userId, status: 'verified' } },
      },
    });
    if (!batch) return null;
    if (batch.status === 'expired') {
      throw Object.assign(new Error('Expired stock cannot be adjusted.'), { statusCode: 409 });
    }
    if (quantityChange === 0 || batch.quantityOnHand + quantityChange < batch.quantityReserved) {
      throw Object.assign(new Error('Adjustment would reduce stock below its reserved quantity.'), {
        statusCode: 409,
      });
    }
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.stockBatch.updateMany({
        where: {
          id: batch.id,
          quantityOnHand: batch.quantityOnHand,
          quantityReserved: batch.quantityReserved,
        },
        data: { quantityOnHand: { increment: quantityChange } },
      });
      if (!updated.count) throw Object.assign(new Error('Inventory changed concurrently; retry.'), { statusCode: 409 });
      await transaction.inventoryMovement.create({
        data: {
          batchId,
          actorId: userId,
          movementType: 'adjustment',
          quantityChange,
          reason,
        },
      });
      const result = await transaction.stockBatch.findUniqueOrThrow({ where: { id: batchId } });
      return mapStockBatch(result);
    });
  }

  async setStockBatchStatus(
    userId: string,
    batchId: string,
    status: 'available' | 'quarantined',
    reason: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const batch = await transaction.stockBatch.findFirst({
        where: {
          id: batchId,
          location: { organisation: { ownerId: userId, status: 'verified' } },
        },
      });
      if (!batch) return null;
      if (batch.status === 'expired') {
        throw Object.assign(new Error('Expired stock cannot be reactivated.'), { statusCode: 409 });
      }
      const changed = await transaction.stockBatch.updateMany({
        where: { id: batch.id, status: batch.status },
        data: { status },
      });
      if (!changed.count) throw Object.assign(new Error('Stock batch changed concurrently; retry.'), { statusCode: 409 });
      await transaction.inventoryMovement.create({
        data: {
          batchId,
          actorId: userId,
          movementType: status === 'quarantined' ? 'quarantine' : 'release_quarantine',
          quantityChange: 0,
          reason,
        },
      });
      const updated = await transaction.stockBatch.findUniqueOrThrow({ where: { id: batchId } });
      return mapStockBatch(updated);
    });
  }

  async expireStockBatches(adminId: string, now: string) {
    return this.prisma.$transaction(async (transaction) => {
      const nowDate = new Date(now);
      const eligible = await transaction.stockBatch.findMany({
        where: {
          status: 'available',
          expiresAt: { lte: nowDate },
          quantityReserved: 0,
        },
        select: { id: true },
      });
      if (!eligible.length) return 0;
      let expiredCount = 0;
      for (const batch of eligible) {
        const changed = await transaction.stockBatch.updateMany({
          where: {
            id: batch.id,
            status: 'available',
            quantityReserved: 0,
            expiresAt: { lte: nowDate },
          },
          data: { status: 'expired' },
        });
        if (!changed.count) continue;
        await transaction.inventoryMovement.create({
          data: {
            batchId: batch.id,
            actorId: adminId,
            movementType: 'expiry',
            quantityChange: 0,
            reason: 'Batch expired by scheduled administrative review.',
            createdAt: nowDate,
          },
        });
        expiredCount += 1;
      }
      return expiredCount;
    });
  }

  async reserveStock(userId: string, requestId: string, batchId: string, quantity: number) {
    return this.prisma.$transaction(async (transaction) => {
      const organisation = await transaction.organisation.findFirst({
        where: { ownerId: userId, status: 'verified' },
      });
      const [request, batch] = await Promise.all([
        organisation
          ? transaction.helpRequest.findFirst({
              where: {
                id: requestId,
                status: 'approved',
                assignment: { organisationId: organisation.id, status: 'assigned' },
              },
            })
          : null,
        organisation
          ? transaction.stockBatch.findFirst({
              where: {
                id: batchId,
                status: 'available',
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
                location: { organisationId: organisation.id },
              },
            })
          : null,
      ]);
      if (!organisation || !request || !batch) {
        throw Object.assign(new Error('Approved case or inventory batch not found.'), { statusCode: 404 });
      }
      if (batch.quantityOnHand - batch.quantityReserved < quantity) {
        throw Object.assign(new Error('Insufficient unreserved inventory.'), { statusCode: 409 });
      }
      const changed = await transaction.stockBatch.updateMany({
        where: {
          id: batch.id,
          quantityOnHand: batch.quantityOnHand,
          quantityReserved: batch.quantityReserved,
        },
        data: { quantityReserved: { increment: quantity } },
      });
      if (!changed.count) throw Object.assign(new Error('Inventory changed concurrently; retry.'), { statusCode: 409 });
      const reservation = await transaction.stockReservation.create({
        data: {
          batchId,
          organisationId: organisation.id,
          requestId,
          quantity,
          reservedById: userId,
        },
      });
      await transaction.inventoryMovement.create({
        data: {
          batchId,
          actorId: userId,
          movementType: 'reservation',
          quantityChange: 0,
          reason: `Reserved ${quantity} ${batch.unit} for case ${requestId}.`,
          referenceId: reservation.id,
        },
      });
      return mapReservation(reservation);
    });
  }

  async cancelReservation(userId: string, reservationId: string, reason: string) {
    return this.prisma.$transaction(async (transaction) => {
      const reservation = await transaction.stockReservation.findFirst({
        where: {
          id: reservationId,
          status: 'reserved',
          organisation: { ownerId: userId, status: 'verified' },
        },
      });
      if (!reservation) return null;
      const batch = await transaction.stockBatch.findUnique({ where: { id: reservation.batchId } });
      if (!batch || batch.quantityReserved < reservation.quantity) {
        throw Object.assign(new Error('Reserved inventory state is inconsistent.'), { statusCode: 409 });
      }
      const updatedBatch = await transaction.stockBatch.updateMany({
        where: {
          id: batch.id,
          quantityOnHand: batch.quantityOnHand,
          quantityReserved: batch.quantityReserved,
        },
        data: { quantityReserved: { decrement: reservation.quantity } },
      });
      const updatedReservation = await transaction.stockReservation.updateMany({
        where: { id: reservation.id, status: 'reserved' },
        data: { status: 'cancelled' },
      });
      if (!updatedBatch.count || !updatedReservation.count) {
        throw Object.assign(new Error('Reservation changed concurrently; retry.'), { statusCode: 409 });
      }
      await transaction.inventoryMovement.create({
        data: {
          batchId: batch.id,
          actorId: userId,
          movementType: 'reservation_cancel',
          quantityChange: 0,
          reason,
          referenceId: reservation.id,
        },
      });
      const result = await transaction.stockReservation.findUniqueOrThrow({ where: { id: reservation.id } });
      return mapReservation(result);
    });
  }

  async dispatchStock(
    userId: string,
    reservationId: string,
    proofAttachmentId: string | null,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const reservation = await transaction.stockReservation.findFirst({
        where: {
          id: reservationId,
          status: 'reserved',
          organisation: { ownerId: userId, status: 'verified' },
        },
      });
      if (!reservation) return null;
      const [batch, proof] = await Promise.all([
        transaction.stockBatch.findUnique({ where: { id: reservation.batchId } }),
        proofAttachmentId
          ? transaction.attachment.findFirst({
              where: {
                id: proofAttachmentId,
                ownerId: userId,
                requestId: reservation.requestId,
                status: 'ready',
              },
            })
          : null,
      ]);
      if (
        !batch ||
        batch.status !== 'available' ||
        (batch.expiresAt !== null && batch.expiresAt <= new Date()) ||
        batch.quantityReserved < reservation.quantity ||
        batch.quantityOnHand < reservation.quantity ||
        (proofAttachmentId && !proof)
      ) {
        throw Object.assign(new Error('Dispatch proof or inventory is invalid.'), { statusCode: 400 });
      }
      const updatedBatch = await transaction.stockBatch.updateMany({
        where: {
          id: batch.id,
          quantityOnHand: batch.quantityOnHand,
          quantityReserved: batch.quantityReserved,
        },
        data: {
          quantityOnHand: { decrement: reservation.quantity },
          quantityReserved: { decrement: reservation.quantity },
        },
      });
      const updatedReservation = await transaction.stockReservation.updateMany({
        where: { id: reservation.id, status: 'reserved' },
        data: { status: 'dispatched' },
      });
      if (!updatedBatch.count || !updatedReservation.count) {
        throw Object.assign(new Error('Reservation changed concurrently; retry.'), { statusCode: 409 });
      }
      const dispatch = await transaction.goodsDispatch.create({
        data: {
          reservationId: reservation.id,
          organisationId: reservation.organisationId,
          dispatchedById: userId,
          proofAttachmentId,
        },
      });
      await transaction.inventoryMovement.create({
        data: {
          batchId: batch.id,
          actorId: userId,
          movementType: 'dispatch',
          quantityChange: -reservation.quantity,
          reason: `Dispatched goods for case ${reservation.requestId}.`,
          referenceId: dispatch.id,
        },
      });
      return mapDispatch(dispatch);
    });
  }

  async acknowledgeDispatch(
    userId: string,
    dispatchId: string,
    recipientName: string,
    proofAttachmentId: string | null,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const dispatch = await transaction.goodsDispatch.findFirst({
        where: {
          id: dispatchId,
          status: 'dispatched',
          reservation: { request: { userId } },
        },
        include: { reservation: true },
      });
      if (!dispatch) return null;
      if (proofAttachmentId) {
        const proof = await transaction.attachment.findFirst({
          where: {
            id: proofAttachmentId,
            ownerId: userId,
            requestId: dispatch.reservation.requestId,
            status: 'ready',
          },
        });
        if (!proof) return null;
      }
      const result = await transaction.goodsDispatch.updateMany({
        where: { id: dispatchId, status: 'dispatched' },
        data: {
          status: 'delivered',
          recipientName,
          acknowledgedAt: new Date(),
          ...(proofAttachmentId ? { proofAttachmentId } : {}),
        },
      });
      if (!result.count) return null;
      const updated = await transaction.goodsDispatch.findUnique({ where: { id: dispatchId } });
      return updated ? mapDispatch(updated) : null;
    });
  }

  async reportDispatchIssue(userId: string, dispatchId: string, details: string) {
    const result = await this.prisma.goodsDispatch.updateMany({
      where: {
        id: dispatchId,
        status: { in: ['dispatched', 'delivered'] },
        OR: [
          { reservation: { request: { userId } } },
          { organisation: { ownerId: userId, status: 'verified' } },
        ],
      },
      data: { status: 'issue_reported', issueReport: details },
    });
    if (!result.count) return null;
    const dispatch = await this.prisma.goodsDispatch.findUnique({ where: { id: dispatchId } });
    return dispatch ? mapDispatch(dispatch) : null;
  }

  async createSponsorship(input: {
    donorId: string;
    fundraiserId: string;
    amountInPaise: number;
    interval: 'monthly' | 'quarterly';
    startsAt: string;
    endsAt: string | null;
  }) {
    const sponsorship = await this.prisma.sponsorship.create({
      data: {
        ...input,
        amountInPaise: BigInt(input.amountInPaise),
        startsAt: new Date(input.startsAt),
        nextDueAt: new Date(input.startsAt),
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
      },
    });
    return mapSponsorship(sponsorship);
  }

  async listSponsorships(donorId: string) {
    const sponsorships = await this.prisma.sponsorship.findMany({
      where: { donorId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return sponsorships.map(mapSponsorship);
  }

  async changeSponsorshipStatus(
    donorId: string,
    id: string,
    status: 'paused' | 'active' | 'cancelled',
  ) {
    const allowedPrevious =
      status === 'paused'
        ? ['active']
        : status === 'active'
          ? ['paused']
          : ['active', 'paused'];
    const changed = await this.prisma.sponsorship.updateMany({
      where: { id, donorId, status: { in: allowedPrevious } },
      data: { status },
    });
    if (!changed.count) {
      const current = await this.prisma.sponsorship.findFirst({ where: { id, donorId } });
      if (!current) return null;
      throw Object.assign(new Error('Sponsorship cannot transition to that status.'), { statusCode: 409 });
    }
    const sponsorship = await this.prisma.sponsorship.findUnique({ where: { id } });
    return sponsorship ? mapSponsorship(sponsorship) : null;
  }

  async createDueInstalment(donorId: string, sponsorshipId: string, now: string) {
    return this.prisma.$transaction(async (transaction) => {
      const sponsorship = await transaction.sponsorship.findFirst({
        where: { id: sponsorshipId, donorId },
      });
      if (!sponsorship) return null;
      if (sponsorship.status !== 'active') {
        throw Object.assign(new Error('Sponsorship is not active.'), { statusCode: 409 });
      }
      const currentTime = new Date(now);
      if (sponsorship.nextDueAt > currentTime) {
        throw Object.assign(new Error('The next sponsorship instalment is not due yet.'), {
          statusCode: 409,
        });
      }
      if (sponsorship.endsAt && sponsorship.nextDueAt > sponsorship.endsAt) {
        await transaction.sponsorship.updateMany({
          where: { id: sponsorshipId, status: 'active' },
          data: { status: 'expired' },
        });
        return null;
      }
      const periodEnd = addMonths(
        sponsorship.nextDueAt,
        sponsorship.interval === 'monthly' ? 1 : 3,
      );
      const nextStatus =
        sponsorship.endsAt && periodEnd > sponsorship.endsAt ? 'expired' : 'active';
      const updated = await transaction.sponsorship.updateMany({
        where: {
          id: sponsorship.id,
          status: 'active',
          nextDueAt: sponsorship.nextDueAt,
        },
        data: { nextDueAt: periodEnd, status: nextStatus },
      });
      if (!updated.count) {
        throw Object.assign(new Error('Sponsorship schedule changed concurrently; retry.'), {
          statusCode: 409,
        });
      }
      const instalment = await transaction.sponsorshipInstalment.create({
        data: {
          sponsorshipId,
          periodStart: sponsorship.nextDueAt,
          periodEnd,
          amountInPaise: sponsorship.amountInPaise,
        },
      });
      return mapInstalment(instalment);
    });
  }

  async listInstalments(donorId: string, sponsorshipId: string) {
    const instalments = await this.prisma.sponsorshipInstalment.findMany({
      where: { sponsorshipId, sponsorship: { donorId } },
      orderBy: [{ periodStart: 'desc' }, { id: 'desc' }],
    });
    return instalments.map(mapInstalment);
  }

  async getInstalmentForDonor(donorId: string, instalmentId: string) {
    const instalment = await this.prisma.sponsorshipInstalment.findFirst({
      where: { id: instalmentId, sponsorship: { donorId } },
    });
    return instalment ? mapInstalment(instalment) : null;
  }

  async createConversation(donorId: string, fundraiserId: string) {
    const fundraiser = await this.prisma.fundraiser.findFirst({
      where: {
        id: fundraiserId,
        status: 'approved',
        donations: { some: { donorId, status: 'paid' } },
        request: {
          assignment: {
            status: 'assigned',
            organisation: { status: 'verified' },
          },
        },
      },
      include: { request: { include: { assignment: true } } },
    });
    const organisationId = fundraiser?.request.assignment?.organisationId;
    if (!organisationId) return null;
    const conversation = await this.prisma.conversation.upsert({
      where: {
        fundraiserId_organisationId_donorId: { fundraiserId, organisationId, donorId },
      },
      create: { fundraiserId, organisationId, donorId },
      update: {},
    });
    return mapConversation(conversation);
  }

  async listConversations(userId: string) {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        OR: [
          { donorId: userId },
          { organisation: { ownerId: userId, status: 'verified' } },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return conversations.map(mapConversation);
  }

  async getConversation(userId: string, id: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id,
        OR: [
          { donorId: userId },
          { organisation: { ownerId: userId, status: 'verified' } },
        ],
      },
    });
    return conversation ? mapConversation(conversation) : null;
  }

  async listConversationMessages(
    userId: string,
    conversationId: string,
    limit: number,
    cursor: PageCursor | null,
  ) {
    const messages = await this.prisma.conversationMessage.findMany({
      where: {
        conversation: {
          id: conversationId,
          OR: [
            { donorId: userId },
            { organisation: { ownerId: userId, status: 'verified' } },
          ],
        },
        ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return messages.map(mapMessage);
  }

  async createConversationMessage(userId: string, conversationId: string, body: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        status: 'open',
        OR: [
          { donorId: userId },
          { organisation: { ownerId: userId, status: 'verified' } },
        ],
      },
    });
    if (!conversation) return null;
    const message = await this.prisma.conversationMessage.create({
      data: { conversationId, senderId: userId, body },
    });
    return mapMessage(message);
  }

  async createComplaint(input: {
    reporterId: string;
    requestId: string | null;
    fundraiserId: string | null;
    category: string;
    details: string;
    severity: 'normal' | 'urgent';
  }) {
    const complaint = await this.prisma.complaint.create({ data: input });
    return mapComplaint(complaint);
  }

  async listComplaints(
    reporterId: string | null,
    limit: number,
    cursor: PageCursor | null,
  ) {
    const complaints = await this.prisma.complaint.findMany({
      where: {
        ...(reporterId ? { reporterId } : {}),
        ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
      },
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return complaints.map(mapComplaint);
  }

  async decideComplaint(
    id: string,
    adminId: string,
    status: 'triaged' | 'resolved' | 'closed',
    resolution: string | null,
    assignedToId: string | null,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const complaint = await transaction.complaint.findFirst({
        where: { id, status: { in: ['open', 'triaged'] } },
      });
      if (!complaint) return null;
      if (assignedToId) {
        const admin = await transaction.user.count({
          where: { id: assignedToId, status: 'active', roles: { some: { role: 'admin' } } },
        });
        if (!admin) throw Object.assign(new Error('Complaint assignee must be an active admin.'), { statusCode: 400 });
      }
      const updated = await transaction.complaint.updateMany({
        where: { id, status: { in: ['open', 'triaged'] } },
        data: { status, resolution, assignedToId },
      });
      if (!updated.count) return null;
      await transaction.auditLog.create({
        data: { actorId: adminId, action: `complaint.${status}`, target: id },
      });
      const result = await transaction.complaint.findUnique({ where: { id } });
      return result ? mapComplaint(result) : null;
    });
  }

  async createAppeal(applicantId: string, requestId: string, details: string) {
    const request = await this.prisma.helpRequest.findFirst({
      where: { id: requestId, userId: applicantId, status: 'rejected' },
    });
    if (!request) return null;
    const appeal = await this.prisma.appeal.create({
      data: { applicantId, requestId, details },
    });
    return mapAppeal(appeal);
  }

  async listAppeals(limit: number, cursor: PageCursor | null) {
    const appeals = await this.prisma.appeal.findMany({
      where: cursor ? { AND: [cursorWhere(cursor)] } : undefined,
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return appeals.map(mapAppeal);
  }

  async decideAppeal(id: string, adminId: string, decision: 'accepted' | 'rejected', note: string) {
    return this.prisma.$transaction(async (transaction) => {
      const appeal = await transaction.appeal.findFirst({ where: { id, status: 'open' } });
      if (!appeal) return null;
      const updated = await transaction.appeal.updateMany({
        where: { id, status: 'open' },
        data: { status: decision, decisionNote: note, decidedById: adminId, decidedAt: new Date() },
      });
      if (!updated.count) return null;
      if (decision === 'accepted') {
        await transaction.helpRequest.update({
          where: { id: appeal.requestId },
          data: { status: 'under_review' },
        });
        await transaction.fundraiser.updateMany({
          where: { requestId: appeal.requestId },
          data: { status: 'under_review' },
        });
      }
      await transaction.auditLog.create({
        data: { actorId: adminId, action: `appeal.${decision}`, target: id },
      });
      const notification = await transaction.notification.create({
        data: {
          userId: appeal.applicantId,
          type: `appeal.${decision}`,
          message:
            decision === 'accepted'
              ? 'Your appeal was accepted for another review.'
              : 'Your appeal was rejected.',
        },
      });
      await transaction.notificationDelivery.create({
        data: { notificationId: notification.id, channel: 'email' },
      });
      const result = await transaction.appeal.findUnique({ where: { id } });
      return result ? mapAppeal(result) : null;
    });
  }

  async getNotificationPreference(userId: string) {
    const preference = await this.prisma.notificationPreference.findUnique({ where: { userId } });
    return preference
      ? {
          userId: preference.userId,
          inApp: preference.inApp,
          push: preference.push,
          email: preference.email,
          sms: preference.sms,
        }
      : { userId, inApp: true, push: false, email: false, sms: false };
  }

  async setNotificationPreference(
    userId: string,
    preference: Partial<Omit<NotificationPreference, 'userId'>>,
  ) {
    const defaults = { inApp: true, push: false, email: false, sms: false };
    const result = await this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId, ...defaults, ...preference },
      update: preference,
    });
    return {
      userId: result.userId,
      inApp: result.inApp,
      push: result.push,
      email: result.email,
      sms: result.sms,
    };
  }

  async getAdminReport(): Promise<AdminReport> {
    const [
      users,
      requests,
      approvedRequests,
      activeCampaigns,
      donations,
      openComplaints,
      batches,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.helpRequest.count(),
      this.prisma.helpRequest.count({ where: { status: 'approved' } }),
      this.prisma.fundraiser.count({ where: { status: 'approved' } }),
      this.prisma.donation.aggregate({
        where: { status: 'paid' },
        _sum: { amountInPaise: true },
      }),
      this.prisma.complaint.count({ where: { status: { in: ['open', 'triaged'] } } }),
      this.prisma.stockBatch.findMany({
        where: {
          status: 'available',
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        select: { quantityOnHand: true, quantityReserved: true },
      }),
    ]);
    return {
      users,
      requests,
      approvedRequests,
      activeCampaigns,
      paidDonationsInPaise: Number(donations._sum.amountInPaise ?? 0n),
      openComplaints,
      availableGoodsUnits: batches.reduce(
        (sum, batch) => sum + batch.quantityOnHand - batch.quantityReserved,
        0,
      ),
    };
  }

  async getDonorReport(userId: string): Promise<DonorReport> {
    const [donations, activeSponsorships, deliveredGoodsPledges] = await Promise.all([
      this.prisma.donation.aggregate({
        where: { donorId: userId, status: 'paid' },
        _count: { _all: true },
        _sum: { amountInPaise: true },
      }),
      this.prisma.sponsorship.count({ where: { donorId: userId, status: 'active' } }),
      this.prisma.goodsPledge.count({
        where: {
          donorId: userId,
          receipt: { isNot: null },
          request: {
            reservations: { some: { dispatch: { is: { status: 'delivered' } } } },
          },
        },
      }),
    ]);
    return {
      paidDonations: donations._count._all,
      paidTotalInPaise: Number(donations._sum.amountInPaise ?? 0n),
      activeSponsorships,
      deliveredGoodsPledges,
    };
  }

  async getOrganisationReport(userId: string): Promise<OrganisationReport> {
    const organisation = await this.prisma.organisation.findFirst({
      where: { ownerId: userId, status: 'verified' },
    });
    if (!organisation) throw Object.assign(new Error('A verified organisation is required.'), { statusCode: 403 });
    const [
      assignedCases,
      activePledges,
      batches,
      activeReservations,
      openComplaints,
    ] = await Promise.all([
      this.prisma.caseAssignment.count({
        where: { organisationId: organisation.id, status: 'assigned' },
      }),
      this.prisma.goodsPledge.count({
        where: {
          status: { in: ['pending', 'accepted', 'logistics_confirmed'] },
          request: { assignment: { organisationId: organisation.id } },
        },
      }),
      this.prisma.stockBatch.findMany({
        where: {
          status: 'available',
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          location: { organisationId: organisation.id },
        },
        select: { quantityOnHand: true, quantityReserved: true },
      }),
      this.prisma.stockReservation.count({
        where: { organisationId: organisation.id, status: 'reserved' },
      }),
      this.prisma.complaint.count({
        where: {
          status: { in: ['open', 'triaged'] },
          OR: [
            { request: { assignment: { organisationId: organisation.id } } },
            { fundraiser: { request: { assignment: { organisationId: organisation.id } } } },
          ],
        },
      }),
    ]);
    return {
      assignedCases,
      activePledges,
      availableGoodsUnits: batches.reduce(
        (sum, batch) => sum + batch.quantityOnHand - batch.quantityReserved,
        0,
      ),
      activeReservations,
      openComplaints,
    };
  }
}
