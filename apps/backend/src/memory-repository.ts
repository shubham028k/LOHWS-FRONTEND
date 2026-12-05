import { randomUUID } from 'node:crypto';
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

function page<T extends { id: string; createdAt: string }>(
  records: T[],
  limit: number,
  cursor: PageCursor | null,
) {
  const afterCursor = cursor
    ? records.filter(
        (record) =>
          record.createdAt < cursor.createdAt ||
          (record.createdAt === cursor.createdAt && record.id < cursor.id),
      )
    : records;
  return afterCursor.slice(0, limit).map((record) => structuredClone(record));
}

function domainError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode });
}

function addMonths(value: string, months: number) {
  const date = new Date(value);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString();
}

export class MemoryRepository implements Repository {
  private readonly users = new Map<string, User>();
  private readonly phones = new Map<string, string>();
  private readonly otps = new Map<string, OtpChallenge>();
  private readonly sessions = new Map<string, Session>();
  private readonly requests = new Map<string, HelpRequest>();
  private readonly fundraisers = new Map<string, Fundraiser>();
  private readonly attachments = new Map<string, Attachment>();
  private readonly organisations = new Map<string, Organisation>();
  private readonly assignments = new Map<string, CaseAssignment>();
  private readonly visits = new Map<string, FieldVisit>();
  private readonly visitEvidence = new Map<string, Array<{
    attachmentId: string;
    signatureAttachmentId: string | null;
    capturedAt: string;
  }>>();
  private readonly donations = new Map<string, Donation>();
  private readonly paymentEvents = new Map<string, string>();
  private readonly goodsPledges = new Map<string, GoodsPledge>();
  private readonly inventoryLocations = new Map<string, InventoryLocation>();
  private readonly goodsReceipts = new Map<string, GoodsReceipt>();
  private readonly stockBatches = new Map<string, StockBatch>();
  private readonly inventoryMovements: Array<{
    id: string;
    batchId: string;
    actorId: string;
    movementType: string;
    quantityChange: number;
    reason: string;
    createdAt: string;
  }> = [];
  private readonly stockReservations = new Map<string, StockReservation>();
  private readonly goodsDispatches = new Map<string, GoodsDispatch>();
  private readonly sponsorships = new Map<string, Sponsorship>();
  private readonly sponsorshipInstalments = new Map<string, SponsorshipInstalment>();
  private readonly conversations = new Map<string, Conversation>();
  private readonly conversationMessages = new Map<string, ConversationMessage>();
  private readonly complaints = new Map<string, Complaint>();
  private readonly appeals = new Map<string, Appeal>();
  private readonly notificationPreferences = new Map<string, NotificationPreference>();
  private readonly emailVerificationChallenges = new Map<string, EmailVerificationChallenge>();
  private readonly audits: AuditEntry[] = [];
  private readonly notifications: Notification[] = [];

  async getUserByPhone(phone: string) {
    const id = this.phones.get(phone);
    return id ? this.getUserById(id) : null;
  }

  async getUserById(id: string) {
    const user = this.users.get(id);
    return user ? structuredClone(user) : null;
  }

  async createUser(phone: string, role: Role) {
    const existing = await this.getUserByPhone(phone);
    if (existing) return existing;
    const user: User = {
      id: randomUUID(),
      phone,
      status: 'active',
      roles: [role],
      createdAt: new Date().toISOString(),
      profile: {
        name: null,
        city: null,
        area: null,
        language: 'en',
        email: null,
        emailVerifiedAt: null,
      },
    };
    this.users.set(user.id, user);
    this.phones.set(phone, user.id);
    return structuredClone(user);
  }

  async setUserRoles(userId: string, roles: Role[]) {
    const user = this.users.get(userId);
    if (!user) return null;
    user.roles = [...new Set(roles)];
    return structuredClone(user);
  }

  async setUserStatus(userId: string, status: 'active' | 'blocked') {
    const user = this.users.get(userId);
    if (!user) return null;
    user.status = status;
    return structuredClone(user);
  }

  async countAdmins() {
    return [...this.users.values()].filter(
      (user) => user.status === 'active' && user.roles.includes('admin'),
    ).length;
  }

  async listUsers(query: string, limit: number, cursor: PageCursor | null) {
    const normalized = query.toLowerCase();
    const records = [...this.users.values()]
      .filter((user) => user.phone.toLowerCase().includes(normalized))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    return page(records, limit, cursor);
  }

  async updateProfile(userId: string, profile: ProfileInput) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    user.profile = { ...user.profile, ...profile };
    return structuredClone(user);
  }

  async saveOtp(challenge: OtpChallenge) {
    this.otps.set(challenge.phone, structuredClone(challenge));
  }

  async getOtp(phone: string) {
    const challenge = this.otps.get(phone);
    return challenge ? structuredClone(challenge) : null;
  }

  async incrementOtpAttempts(phone: string) {
    const challenge = this.otps.get(phone);
    if (!challenge) return 0;
    challenge.attempts += 1;
    return challenge.attempts;
  }

  async consumeOtp(phone: string, codeHash: string) {
    const challenge = this.otps.get(phone);
    if (
      !challenge ||
      challenge.codeHash !== codeHash ||
      challenge.attempts >= 5 ||
      Date.parse(challenge.expiresAt) <= Date.now()
    ) {
      return false;
    }
    this.otps.delete(phone);
    return true;
  }

  async deleteOtp(phone: string) {
    this.otps.delete(phone);
  }

  async getEmailVerificationChallenge(userId: string) {
    const challenge = this.emailVerificationChallenges.get(userId);
    return challenge ? structuredClone(challenge) : null;
  }

  async saveEmailVerificationChallenge(challenge: EmailVerificationChallenge) {
    const emailInUse = [...this.users.values()].some(
      (user) => user.id !== challenge.userId && user.profile.email === challenge.email,
    );
    const pendingForAnotherUser = [...this.emailVerificationChallenges.values()].some(
      (item) => item.userId !== challenge.userId && item.email === challenge.email,
    );
    if (emailInUse || pendingForAnotherUser) return false;
    this.emailVerificationChallenges.set(challenge.userId, structuredClone(challenge));
    return true;
  }

  async incrementEmailVerificationAttempts(userId: string) {
    const challenge = this.emailVerificationChallenges.get(userId);
    if (!challenge) return 0;
    challenge.attempts += 1;
    return challenge.attempts;
  }

  async deleteEmailVerificationChallenge(userId: string) {
    this.emailVerificationChallenges.delete(userId);
  }

  async consumeEmailVerificationChallenge(userId: string, email: string, codeHash: string) {
    const challenge = this.emailVerificationChallenges.get(userId);
    if (
      !challenge ||
      challenge.email !== email ||
      challenge.codeHash !== codeHash ||
      challenge.attempts >= 5 ||
      Date.parse(challenge.expiresAt) <= Date.now()
    ) {
      return false;
    }
    const user = this.users.get(userId);
    if (!user) return false;
    const duplicateEmail = [...this.users.values()].some(
      (item) => item.id !== userId && item.profile.email === email,
    );
    if (duplicateEmail) throw Object.assign(new Error('Email is already in use.'), { code: 'P2002' });
    user.profile.email = email;
    user.profile.emailVerifiedAt = new Date().toISOString();
    this.emailVerificationChallenges.delete(userId);
    return true;
  }

  async createSession(session: Session) {
    this.sessions.set(session.id, structuredClone(session));
  }

  async getSessionByHash(hash: string) {
    const session = [...this.sessions.values()].find((item) => item.refreshTokenHash === hash);
    return session ? structuredClone(session) : null;
  }

  async getSessionById(id: string) {
    const session = this.sessions.get(id);
    return session ? structuredClone(session) : null;
  }

  async rotateSession(id: string, currentHash: string, nextHash: string, expiresAt: string) {
    const session = this.sessions.get(id);
    if (
      !session ||
      session.refreshTokenHash !== currentHash ||
      session.revokedAt !== null ||
      Date.parse(session.expiresAt) <= Date.now()
    ) {
      return false;
    }
    session.refreshTokenHash = nextHash;
    session.expiresAt = expiresAt;
    return true;
  }

  async revokeSession(id: string) {
    const session = this.sessions.get(id);
    if (session) session.revokedAt = new Date().toISOString();
  }

  async createRequest(userId: string, input: RequestInput) {
    const now = new Date().toISOString();
    const request: HelpRequest = {
      id: randomUUID(),
      userId,
      title: input.title,
      details: input.details,
      kind: input.kind,
      city: input.city ?? null,
      area: input.area ?? null,
      address: input.address ?? null,
      landmark: input.landmark ?? null,
      route: input.route ?? null,
      data: input.data ?? {},
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    this.requests.set(request.id, request);
    return structuredClone(request);
  }

  async getRequest(id: string) {
    const request = this.requests.get(id);
    return request ? structuredClone(request) : null;
  }

  async listRequests(userId: string | null, limit: number, cursor: PageCursor | null) {
    const records = [...this.requests.values()]
      .filter((request) => userId === null || request.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    return page(records, limit, cursor);
  }

  async updateRequest(id: string, input: RequestInput) {
    const request = this.requests.get(id);
    if (!request) throw new Error('Request not found');
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined) Object.assign(request, { [key]: value });
    }
    request.updatedAt = new Date().toISOString();
    return structuredClone(request);
  }

  async submitRequest(id: string) {
    const request = this.requests.get(id);
    if (!request) throw new Error('Request not found');
    request.status = 'submitted';
    request.updatedAt = new Date().toISOString();
    const fundraiser = [...this.fundraisers.values()].find((item) => item.requestId === id);
    if (fundraiser) fundraiser.status = 'submitted';
    return structuredClone(request);
  }

  async createFundraiser(
    userId: string,
    requestId: string,
    input: { title: string; story: string; targetAmount: number },
  ) {
    const request = this.requests.get(requestId);
    if (!request || request.userId !== userId) throw new Error('Request not found');
    if ([...this.fundraisers.values()].some((item) => item.requestId === requestId)) {
      throw new Error('Fundraiser already exists');
    }
    const fundraiser: Fundraiser = {
      id: randomUUID(),
      userId,
      requestId,
      ...input,
      status: request.status,
      createdAt: new Date().toISOString(),
    };
    this.fundraisers.set(fundraiser.id, fundraiser);
    return structuredClone(fundraiser);
  }

  async listFundraisers(userId: string | null, limit: number, cursor: PageCursor | null) {
    const records = [...this.fundraisers.values()]
      .filter((fundraiser) => userId === null || fundraiser.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    return page(records, limit, cursor);
  }

  async hasFundraiserForRequest(requestId: string) {
    return [...this.fundraisers.values()].some((item) => item.requestId === requestId);
  }

  async createAttachment(attachment: Attachment) {
    this.attachments.set(attachment.id, structuredClone(attachment));
  }

  async getAttachment(id: string) {
    const attachment = this.attachments.get(id);
    return attachment ? structuredClone(attachment) : null;
  }

  async completeAttachment(id: string) {
    const attachment = this.attachments.get(id);
    if (!attachment) throw new Error('Attachment not found');
    attachment.status = 'ready';
  }

  async listPendingReviews(limit: number, cursor: PageCursor | null) {
    const records = [...this.requests.values()]
      .filter((request) => request.status === 'submitted' || request.status === 'under_review')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    return page(records, limit, cursor);
  }

  async decideReview(
    requestId: string,
    adminId: string,
    decision: 'approved' | 'rejected',
    reason: string | null,
  ) {
    const request = this.requests.get(requestId);
    if (!request) throw new Error('Request not found');
    if (request.status !== 'submitted' && request.status !== 'under_review') {
      throw new Error('Request is not awaiting review');
    }
    request.status = decision;
    request.updatedAt = new Date().toISOString();
    const fundraiser = [...this.fundraisers.values()].find((item) => item.requestId === requestId);
    if (fundraiser) fundraiser.status = decision;
    this.audits.push({
      id: randomUUID(),
      actorId: adminId,
      action: `request.${decision}${reason ? `:${reason}` : ''}`,
      target: requestId,
      createdAt: new Date().toISOString(),
    });
    this.notifications.push({
      id: randomUUID(),
      userId: request.userId,
      type: `request.${decision}`,
      message: decision === 'approved' ? 'Your request was approved.' : `Your request needs changes: ${reason ?? 'Please contact support.'}`,
      readAt: null,
      createdAt: new Date().toISOString(),
    });
    return structuredClone(request);
  }

  async createAudit(actorId: string | null, action: string, target: string) {
    this.audits.push({
      id: randomUUID(),
      actorId,
      action,
      target,
      createdAt: new Date().toISOString(),
    });
  }

  async listAudit(limit: number, cursor: PageCursor | null) {
    const records = [...this.audits].sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
    );
    return page(records, limit, cursor);
  }

  async listNotifications(userId: string, limit: number, cursor: PageCursor | null) {
    const records = this.notifications
      .filter((item) => item.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    return page(records, limit, cursor);
  }

  async markNotificationRead(userId: string, id: string) {
    const notification = this.notifications.find((item) => item.id === id && item.userId === userId);
    if (!notification) return false;
    notification.readAt = new Date().toISOString();
    return true;
  }

  async registerOrganisation(userId: string, input: { name: string; registrationNo: string }) {
    if (
      [...this.organisations.values()].some(
        (item) => item.registrationNo === input.registrationNo || item.ownerId === userId,
      )
    ) {
      throw Object.assign(new Error('Organisation registration number already exists.'), {
        statusCode: 409,
      });
    }
    const organisation: Organisation = {
      id: randomUUID(),
      ownerId: userId,
      ...input,
      status: 'pending',
    };
    this.organisations.set(organisation.id, organisation);
    return structuredClone(organisation);
  }

  async getOrganisation(id: string) {
    const organisation = this.organisations.get(id);
    return organisation ? structuredClone(organisation) : null;
  }

  async getOrganisationForOwner(userId: string) {
    const organisation = [...this.organisations.values()].find((item) => item.ownerId === userId);
    return organisation ? structuredClone(organisation) : null;
  }

  async verifyOrganisation(
    id: string,
    adminId: string,
    decision: 'verified' | 'rejected',
    reason: string | null,
  ) {
    const organisation = this.organisations.get(id);
    if (!organisation || organisation.status !== 'pending') return null;
    organisation.status = decision;
    if (decision === 'verified') {
      const owner = this.users.get(organisation.ownerId);
      if (owner && !owner.roles.includes('ngo')) owner.roles.push('ngo');
    }
    this.audits.push({
      id: randomUUID(),
      actorId: adminId,
      action: `organisation.${decision}`,
      target: id,
      createdAt: new Date().toISOString(),
    });
    this.notifications.push({
      id: randomUUID(),
      userId: organisation.ownerId,
      type: `organisation.${decision}`,
      message: decision === 'verified' ? 'Your organisation was verified.' : `Organisation review: ${reason ?? 'Please contact support.'}`,
      readAt: null,
      createdAt: new Date().toISOString(),
    });
    return structuredClone(organisation);
  }

  async createAssignment(
    adminId: string,
    requestId: string,
    target: { organisationId?: string; workerId?: string },
  ) {
    if (this.assignments.has(requestId)) {
      throw Object.assign(new Error('Request already assigned.'), { statusCode: 409 });
    }
    const request = this.requests.get(requestId);
    if (!request) throw new Error('Request not found.');
    const assignment: CaseAssignment = {
      id: randomUUID(),
      requestId,
      organisationId: target.organisationId ?? null,
      workerId: target.workerId ?? null,
      status: 'assigned',
      createdAt: new Date().toISOString(),
    };
    this.assignments.set(requestId, assignment);
    await this.createAudit(adminId, 'case.assign', assignment.id);
    return structuredClone(assignment);
  }

  async isWorkerAssignedToRequest(workerId: string, requestId: string) {
    return [...this.assignments.values()].some(
      (assignment) => assignment.workerId === workerId && assignment.requestId === requestId,
    );
  }

  async isOrganisationAssignedToRequest(organisationOwnerId: string, requestId: string) {
    const organisation = this.verifiedOrganisationForOwner(organisationOwnerId);
    return Boolean(
      organisation &&
        this.assignments.get(requestId)?.organisationId === organisation.id &&
        this.assignments.get(requestId)?.status === 'assigned',
    );
  }

  async listWorkerAssignments(workerId: string, limit: number) {
    return [...this.assignments.values()]
      .filter((assignment) => assignment.workerId === workerId && assignment.status === 'assigned')
      .slice(0, limit)
      .flatMap((assignment) => {
        const request = this.requests.get(assignment.requestId);
        return request
          ? [{ assignment: structuredClone(assignment), request: structuredClone(request) }]
          : [];
      });
  }

  async listOrganisationCases(userId: string, limit: number) {
    const organisation = [...this.organisations.values()].find(
      (item) => item.ownerId === userId && item.status === 'verified',
    );
    if (!organisation) return [];
    return [...this.assignments.values()]
      .filter((assignment) => assignment.organisationId === organisation.id && assignment.status === 'assigned')
      .slice(0, limit)
      .flatMap((assignment) => {
        const request = this.requests.get(assignment.requestId);
        return request
          ? [{ assignment: structuredClone(assignment), request: structuredClone(request) }]
          : [];
      });
  }

  async createFieldVisit(
    workerId: string,
    input: { clientId: string; requestId: string; report: string; visitedAt: string },
  ) {
    const existing = [...this.visits.values()].find((visit) => visit.clientId === input.clientId);
    if (existing) {
      if (existing.workerId === workerId && existing.requestId === input.requestId) {
        return { visit: structuredClone(existing), duplicate: true };
      }
      throw Object.assign(new Error('Client visit ID is already in use.'), { statusCode: 409 });
    }
    const visit: FieldVisit = {
      id: randomUUID(),
      ...input,
      workerId,
      createdAt: new Date().toISOString(),
    };
    this.visits.set(visit.id, visit);
    this.visitEvidence.set(visit.id, []);
    return { visit: structuredClone(visit), duplicate: false };
  }

  async getFieldVisit(id: string) {
    const visit = this.visits.get(id);
    return visit ? structuredClone(visit) : null;
  }

  async createVisitEvidence(input: {
    visitId: string;
    workerId: string;
    attachmentId: string;
    signatureAttachmentId: string | null;
    capturedAt: string;
  }) {
    const visit = this.visits.get(input.visitId);
    const attachment = this.attachments.get(input.attachmentId);
    const signature = input.signatureAttachmentId
      ? this.attachments.get(input.signatureAttachmentId)
      : null;
    if (
      !visit ||
      visit.workerId !== input.workerId ||
      !attachment ||
      attachment.ownerId !== input.workerId ||
      attachment.requestId !== visit.requestId ||
      attachment.status !== 'ready' ||
      (input.signatureAttachmentId &&
        (!signature ||
          signature.ownerId !== input.workerId ||
          signature.requestId !== visit.requestId ||
          signature.status !== 'ready'))
    ) {
      throw Object.assign(new Error('Visit evidence is not accessible.'), { statusCode: 404 });
    }
    this.visitEvidence.get(visit.id)?.push({
      attachmentId: input.attachmentId,
      signatureAttachmentId: input.signatureAttachmentId,
      capturedAt: input.capturedAt,
    });
  }

  private async campaignFromFundraiser(fundraiser: Fundraiser): Promise<Campaign | null> {
    const request = this.requests.get(fundraiser.requestId);
    const user = this.users.get(fundraiser.userId);
    if (!request || !user) return null;
    const donations = [...this.donations.values()].filter(
      (donation) => donation.fundraiserId === fundraiser.id && donation.status === 'paid',
    );
    const ageDays = Math.floor((Date.now() - Date.parse(fundraiser.createdAt)) / 86_400_000);
    return {
      id: fundraiser.id,
      title: fundraiser.title,
      name: 'Verified recipient',
      area: [request.area, request.city].filter(Boolean).join(', '),
      cat: request.kind,
      goal: fundraiser.targetAmount,
      raised: donations.reduce((total, donation) => total + donation.amountInPaise, 0) / 100,
      donors: new Set(donations.map((donation) => donation.donorId)).size,
      days: Math.max(0, 30 - ageDays),
      story: fundraiser.story,
      createdAt: fundraiser.createdAt,
    };
  }

  async listCampaigns(limit: number, cursor: PageCursor | null) {
    const fundraisers = [...this.fundraisers.values()]
      .filter((fundraiser) => fundraiser.status === 'approved')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    const eligible = cursor
      ? fundraisers.filter(
          (item) =>
            item.createdAt < cursor.createdAt ||
            (item.createdAt === cursor.createdAt && item.id < cursor.id),
        )
      : fundraisers;
    const campaigns = await Promise.all(
      eligible.slice(0, limit).map((fundraiser) => this.campaignFromFundraiser(fundraiser)),
    );
    return campaigns.filter((campaign): campaign is Campaign => campaign !== null);
  }

  async getCampaign(id: string) {
    const fundraiser = this.fundraisers.get(id);
    return fundraiser?.status === 'approved' ? this.campaignFromFundraiser(fundraiser) : null;
  }

  async getDonationByIdempotencyKey(key: string) {
    const donation = [...this.donations.values()].find((item) => item.idempotencyKey === key);
    return donation ? structuredClone(donation) : null;
  }

  async createDonation(input: {
    donorId: string;
    fundraiserId: string;
    amountInPaise: number;
    idempotencyKey: string;
    sponsorshipInstalmentId?: string;
  }) {
    if ([...this.donations.values()].some((item) => item.idempotencyKey === input.idempotencyKey)) {
      throw Object.assign(new Error('Idempotency key already exists.'), { statusCode: 409 });
    }
    if (input.sponsorshipInstalmentId) {
      const instalment = this.sponsorshipInstalments.get(input.sponsorshipInstalmentId);
      const sponsorship = instalment ? this.sponsorships.get(instalment.sponsorshipId) : null;
      if (
        !instalment ||
        sponsorship?.donorId !== input.donorId ||
        instalment.amountInPaise !== input.amountInPaise ||
        instalment.status === 'paid' ||
        instalment.status === 'skipped'
      ) {
        throw domainError(409, 'Sponsorship instalment is not payable.');
      }
      if (instalment.status === 'failed') {
        instalment.status = 'due';
        instalment.attemptCount += 1;
      }
    }
    const donation: Donation = {
      id: randomUUID(),
      ...input,
      sponsorshipInstalmentId: input.sponsorshipInstalmentId ?? null,
      currency: 'INR',
      status: 'creating',
      providerOrderId: null,
      providerPaymentId: null,
      createdAt: new Date().toISOString(),
    };
    this.donations.set(donation.id, donation);
    return structuredClone(donation);
  }

  async setDonationOrder(id: string, orderId: string) {
    const donation = this.donations.get(id);
    if (!donation) throw new Error('Donation not found.');
    donation.providerOrderId = orderId;
    donation.status = 'created';
    return structuredClone(donation);
  }

  async getDonationById(id: string) {
    const donation = this.donations.get(id);
    return donation ? structuredClone(donation) : null;
  }

  async getDonationByOrderId(orderId: string) {
    const donation = [...this.donations.values()].find((item) => item.providerOrderId === orderId);
    return donation ? structuredClone(donation) : null;
  }

  async setDonationAuthorized(id: string, paymentId: string) {
    const donation = this.donations.get(id);
    if (!donation) throw new Error('Donation not found.');
    if (donation.status === 'created') {
      donation.status = 'authorized';
      donation.providerPaymentId = paymentId;
    } else if (
      (donation.status === 'authorized' || donation.status === 'paid') &&
      donation.providerPaymentId === paymentId
    ) {
      return structuredClone(donation);
    } else {
      throw Object.assign(new Error('Donation cannot be authorized with this payment.'), {
        statusCode: 409,
      });
    }
    return structuredClone(donation);
  }

  async processPaymentEvent(input: {
    providerEventId: string;
    eventType: string;
    payloadHash: string;
    orderId: string | null;
    paymentId: string | null;
  }): Promise<PaymentEventResult> {
    const previousHash = this.paymentEvents.get(input.providerEventId);
    if (previousHash !== undefined) {
      if (previousHash !== input.payloadHash) {
        throw Object.assign(new Error('Payment event ID was reused with a different payload.'), {
          statusCode: 409,
        });
      }
      return {
        duplicate: true,
        donation: input.orderId ? await this.getDonationByOrderId(input.orderId) : null,
      };
    }
    this.paymentEvents.set(input.providerEventId, input.payloadHash);
    const donation = input.orderId ? [...this.donations.values()].find(
      (item) => item.providerOrderId === input.orderId,
    ) : undefined;
    if (
      donation &&
      input.eventType === 'payment.captured' &&
      donation.status !== 'refunded' &&
      (!donation.providerPaymentId || donation.providerPaymentId === input.paymentId)
    ) {
      donation.status = 'paid';
      donation.providerPaymentId = input.paymentId;
      if (donation.sponsorshipInstalmentId) {
        const instalment = this.sponsorshipInstalments.get(donation.sponsorshipInstalmentId);
        if (instalment) instalment.status = 'paid';
      }
    } else if (donation && input.eventType === 'payment.failed' && donation.status === 'created') {
      donation.status = 'failed';
      if (donation.sponsorshipInstalmentId) {
        const instalment = this.sponsorshipInstalments.get(donation.sponsorshipInstalmentId);
        if (instalment && instalment.status !== 'paid') instalment.status = 'failed';
      }
    }
    return { duplicate: false, donation: donation ? structuredClone(donation) : null };
  }

  private verifiedOrganisationForOwner(userId: string) {
    return [...this.organisations.values()].find(
      (item) => item.ownerId === userId && item.status === 'verified',
    ) ?? null;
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
    const pledge: GoodsPledge = {
      id: randomUUID(),
      donorId,
      ...input,
      status: 'pending',
      responseReason: null,
      createdAt: new Date().toISOString(),
    };
    this.goodsPledges.set(pledge.id, pledge);
    return structuredClone(pledge);
  }

  async getGoodsPledge(id: string) {
    const pledge = this.goodsPledges.get(id);
    return pledge ? structuredClone(pledge) : null;
  }

  async listGoodsPledges(
    donorId: string | null,
    organisationOwnerId: string | null,
    limit: number,
  ) {
    const organisation = organisationOwnerId
      ? this.verifiedOrganisationForOwner(organisationOwnerId)
      : null;
    return [...this.goodsPledges.values()]
      .filter((pledge) => {
        if (donorId) return pledge.donorId === donorId;
        if (organisationOwnerId) {
          return this.assignments.get(pledge.requestId)?.organisationId === organisation?.id;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((pledge) => structuredClone(pledge));
  }

  async decideGoodsPledge(
    id: string,
    organisationOwnerId: string,
    decision: 'accepted' | 'rejected',
    reason: string | null,
  ) {
    const pledge = this.goodsPledges.get(id);
    const organisation = this.verifiedOrganisationForOwner(organisationOwnerId);
    if (
      !pledge ||
      !organisation ||
      this.assignments.get(pledge.requestId)?.organisationId !== organisation.id ||
      pledge.status !== 'pending'
    ) {
      return null;
    }
    pledge.status = decision;
    pledge.responseReason = reason;
    return structuredClone(pledge);
  }

  async confirmGoodsLogistics(
    id: string,
    organisationOwnerId: string,
    scheduleDetails: string,
  ) {
    const pledge = this.goodsPledges.get(id);
    const organisation = this.verifiedOrganisationForOwner(organisationOwnerId);
    if (
      !pledge ||
      !organisation ||
      this.assignments.get(pledge.requestId)?.organisationId !== organisation.id ||
      pledge.status !== 'accepted'
    ) {
      return null;
    }
    pledge.status = 'logistics_confirmed';
    pledge.scheduleDetails = scheduleDetails;
    return structuredClone(pledge);
  }

  async createInventoryLocation(
    userId: string,
    input: { name: string; city: string; address: string | null },
  ) {
    const organisation = this.verifiedOrganisationForOwner(userId);
    if (!organisation) throw domainError(403, 'A verified organisation is required.');
    if ([...this.inventoryLocations.values()].some(
      (location) => location.organisationId === organisation.id && location.name === input.name,
    )) {
      throw domainError(409, 'Inventory location already exists.');
    }
    const location: InventoryLocation = {
      id: randomUUID(),
      organisationId: organisation.id,
      ...input,
      createdAt: new Date().toISOString(),
    };
    this.inventoryLocations.set(location.id, location);
    return structuredClone(location);
  }

  async listInventory(userId: string) {
    const organisation = this.verifiedOrganisationForOwner(userId);
    if (!organisation) throw domainError(403, 'A verified organisation is required.');
    return {
      locations: [...this.inventoryLocations.values()]
        .filter((location) => location.organisationId === organisation.id)
        .map((location) => structuredClone(location)),
      batches: [...this.stockBatches.values()]
        .filter((batch) => this.inventoryLocations.get(batch.locationId)?.organisationId === organisation.id)
        .map((batch) => structuredClone(batch)),
    };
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
    const pledge = this.goodsPledges.get(input.pledgeId);
    const organisation = this.verifiedOrganisationForOwner(input.organisationOwnerId);
    const location = this.inventoryLocations.get(input.locationId);
    if (
      !pledge ||
      !organisation ||
      !location ||
      location.organisationId !== organisation.id ||
      this.assignments.get(pledge.requestId)?.organisationId !== organisation.id ||
      pledge.status !== 'logistics_confirmed' ||
      input.acceptedQuantity + input.rejectedQuantity !== pledge.quantity ||
      (input.rejectedQuantity > 0 && !input.rejectionReason) ||
      [...this.goodsReceipts.values()].some((receipt) => receipt.pledgeId === pledge.id)
    ) {
      return null;
    }
    const receivedAt = new Date().toISOString();
    const receiptId = randomUUID();
    let batch: StockBatch | null = null;
    if (input.acceptedQuantity > 0) {
      batch = {
        id: randomUUID(),
        locationId: location.id,
        itemName: pledge.itemName,
        category: pledge.category,
        unit: pledge.unit,
        condition: pledge.condition,
        quantityOnHand: input.acceptedQuantity,
        quantityReserved: 0,
        status:
          pledge.expiresAt && Date.parse(pledge.expiresAt) <= Date.now()
            ? 'expired'
            : 'available',
        expiresAt: pledge.expiresAt,
        createdAt: receivedAt,
      };
      this.stockBatches.set(batch.id, batch);
      this.inventoryMovements.push({
        id: randomUUID(),
        batchId: batch.id,
        actorId: input.inspectorId,
        movementType: 'receipt',
        quantityChange: input.acceptedQuantity,
        reason: `Accepted goods pledge ${pledge.id}.`,
        createdAt: receivedAt,
      });
    }
    const receipt: GoodsReceipt = {
      id: receiptId,
      pledgeId: pledge.id,
      organisationId: organisation.id,
      locationId: location.id,
      inspectorId: input.inspectorId,
      acceptedQuantity: input.acceptedQuantity,
      rejectedQuantity: input.rejectedQuantity,
      rejectionReason: input.rejectionReason,
      receivedAt,
      batch: batch ? structuredClone(batch) : null,
    };
    this.goodsReceipts.set(receipt.id, receipt);
    pledge.status = input.acceptedQuantity === pledge.quantity ? 'received' : 'partially_received';
    return structuredClone(receipt);
  }

  async adjustStock(userId: string, batchId: string, quantityChange: number, reason: string) {
    const batch = this.stockBatches.get(batchId);
    const organisation = this.verifiedOrganisationForOwner(userId);
    const location = batch ? this.inventoryLocations.get(batch.locationId) : null;
    if (!batch || !organisation || location?.organisationId !== organisation.id) return null;
    if (quantityChange === 0 || batch.quantityOnHand + quantityChange < batch.quantityReserved) {
      throw domainError(409, 'Adjustment would reduce stock below its reserved quantity.');
    }
    batch.quantityOnHand += quantityChange;
    this.inventoryMovements.push({
      id: randomUUID(),
      batchId,
      actorId: userId,
      movementType: 'adjustment',
      quantityChange,
      reason,
      createdAt: new Date().toISOString(),
    });
    return structuredClone(batch);
  }

  async setStockBatchStatus(
    userId: string,
    batchId: string,
    status: 'available' | 'quarantined',
    reason: string,
  ) {
    const batch = this.stockBatches.get(batchId);
    const organisation = this.verifiedOrganisationForOwner(userId);
    const location = batch ? this.inventoryLocations.get(batch.locationId) : null;
    if (!batch || !organisation || location?.organisationId !== organisation.id) return null;
    if (batch.status === 'expired') throw domainError(409, 'Expired stock cannot be reactivated.');
    batch.status = status;
    this.inventoryMovements.push({
      id: randomUUID(),
      batchId,
      actorId: userId,
      movementType: status === 'quarantined' ? 'quarantine' : 'release_quarantine',
      quantityChange: 0,
      reason,
      createdAt: new Date().toISOString(),
    });
    return structuredClone(batch);
  }

  async expireStockBatches(adminId: string, now: string) {
    let count = 0;
    for (const batch of this.stockBatches.values()) {
      if (
        batch.status === 'available' &&
        batch.expiresAt &&
        Date.parse(batch.expiresAt) <= Date.parse(now) &&
        batch.quantityReserved === 0
      ) {
        batch.status = 'expired';
        count += 1;
        this.inventoryMovements.push({
          id: randomUUID(),
          batchId: batch.id,
          actorId: adminId,
          movementType: 'expiry',
          quantityChange: 0,
          reason: 'Batch expired by scheduled administrative review.',
          createdAt: now,
        });
      }
    }
    return count;
  }

  async reserveStock(userId: string, requestId: string, batchId: string, quantity: number) {
    const batch = this.stockBatches.get(batchId);
    const organisation = this.verifiedOrganisationForOwner(userId);
    const location = batch ? this.inventoryLocations.get(batch.locationId) : null;
    const helpRequest = this.requests.get(requestId);
    if (
      !batch ||
      !organisation ||
      batch.status !== 'available' ||
      location?.organisationId !== organisation.id ||
      !helpRequest ||
      helpRequest.status !== 'approved' ||
      this.assignments.get(requestId)?.organisationId !== organisation.id
    ) {
      throw domainError(404, 'Approved case or inventory batch not found.');
    }
    if (
      batch.status !== 'available' ||
      (batch.expiresAt !== null && Date.parse(batch.expiresAt) <= Date.now()) ||
      batch.quantityOnHand - batch.quantityReserved < quantity
    ) {
      throw domainError(409, 'Insufficient unreserved inventory.');
    }
    batch.quantityReserved += quantity;
    const reservation: StockReservation = {
      id: randomUUID(),
      batchId,
      organisationId: organisation.id,
      requestId,
      quantity,
      status: 'reserved',
      reservedById: userId,
      createdAt: new Date().toISOString(),
    };
    this.stockReservations.set(reservation.id, reservation);
    this.inventoryMovements.push({
      id: randomUUID(),
      batchId,
      actorId: userId,
      movementType: 'reservation',
      quantityChange: 0,
      reason: `Reserved ${quantity} ${batch.unit} for case ${requestId}.`,
      createdAt: reservation.createdAt,
    });
    return structuredClone(reservation);
  }

  async cancelReservation(userId: string, reservationId: string, reason: string) {
    const reservation = this.stockReservations.get(reservationId);
    const organisation = this.verifiedOrganisationForOwner(userId);
    if (!reservation || !organisation || reservation.organisationId !== organisation.id) return null;
    if (reservation.status !== 'reserved') throw domainError(409, 'Reservation is no longer active.');
    const batch = this.stockBatches.get(reservation.batchId);
    if (!batch || batch.quantityReserved < reservation.quantity) {
      throw domainError(409, 'Reserved inventory state is inconsistent.');
    }
    batch.quantityReserved -= reservation.quantity;
    reservation.status = 'cancelled';
    this.inventoryMovements.push({
      id: randomUUID(),
      batchId: batch.id,
      actorId: userId,
      movementType: 'reservation_cancel',
      quantityChange: 0,
      reason,
      createdAt: new Date().toISOString(),
    });
    return structuredClone(reservation);
  }

  async dispatchStock(
    userId: string,
    reservationId: string,
    proofAttachmentId: string | null,
  ) {
    const reservation = this.stockReservations.get(reservationId);
    const organisation = this.verifiedOrganisationForOwner(userId);
    if (!reservation || !organisation || reservation.organisationId !== organisation.id) return null;
    if (reservation.status !== 'reserved') throw domainError(409, 'Reservation is no longer active.');
    const batch = this.stockBatches.get(reservation.batchId);
    const proof = proofAttachmentId ? this.attachments.get(proofAttachmentId) : null;
    if (
      !batch ||
      batch.status !== 'available' ||
      (batch.expiresAt !== null && Date.parse(batch.expiresAt) <= Date.now()) ||
      batch.quantityReserved < reservation.quantity ||
      batch.quantityOnHand < reservation.quantity ||
      (proofAttachmentId &&
        (!proof ||
          proof.ownerId !== userId ||
          proof.requestId !== reservation.requestId ||
          proof.status !== 'ready'))
    ) {
      throw domainError(400, 'Dispatch proof or inventory is invalid.');
    }
    batch.quantityReserved -= reservation.quantity;
    batch.quantityOnHand -= reservation.quantity;
    reservation.status = 'dispatched';
    const dispatch: GoodsDispatch = {
      id: randomUUID(),
      reservationId,
      organisationId: organisation.id,
      dispatchedById: userId,
      proofAttachmentId,
      status: 'dispatched',
      recipientName: null,
      issueReport: null,
      dispatchedAt: new Date().toISOString(),
      acknowledgedAt: null,
    };
    this.goodsDispatches.set(dispatch.id, dispatch);
    this.inventoryMovements.push({
      id: randomUUID(),
      batchId: batch.id,
      actorId: userId,
      movementType: 'dispatch',
      quantityChange: -reservation.quantity,
      reason: `Dispatched goods for case ${reservation.requestId}.`,
      createdAt: dispatch.dispatchedAt,
    });
    return structuredClone(dispatch);
  }

  async acknowledgeDispatch(
    userId: string,
    dispatchId: string,
    recipientName: string,
    proofAttachmentId: string | null,
  ) {
    const dispatch = this.goodsDispatches.get(dispatchId);
    const reservation = dispatch ? this.stockReservations.get(dispatch.reservationId) : null;
    const helpRequest = reservation ? this.requests.get(reservation.requestId) : null;
    const proof = proofAttachmentId ? this.attachments.get(proofAttachmentId) : null;
    if (
      !dispatch ||
      !reservation ||
      helpRequest?.userId !== userId ||
      dispatch.status !== 'dispatched' ||
      (proofAttachmentId &&
        (!proof ||
          proof.ownerId !== userId ||
          proof.requestId !== reservation.requestId ||
          proof.status !== 'ready'))
    ) {
      return null;
    }
    dispatch.status = 'delivered';
    dispatch.recipientName = recipientName;
    dispatch.acknowledgedAt = new Date().toISOString();
    if (proofAttachmentId) dispatch.proofAttachmentId = proofAttachmentId;
    return structuredClone(dispatch);
  }

  async reportDispatchIssue(userId: string, dispatchId: string, details: string) {
    const dispatch = this.goodsDispatches.get(dispatchId);
    const reservation = dispatch ? this.stockReservations.get(dispatch.reservationId) : null;
    const request = reservation ? this.requests.get(reservation.requestId) : null;
    const isRecipient = request?.userId === userId;
    const isOrganisation = dispatch?.organisationId === this.verifiedOrganisationForOwner(userId)?.id;
    if (!dispatch || !reservation || (!isRecipient && !isOrganisation)) return null;
    if (dispatch.status === 'issue_reported') throw domainError(409, 'An issue was already reported.');
    dispatch.status = 'issue_reported';
    dispatch.issueReport = details;
    return structuredClone(dispatch);
  }

  async createSponsorship(input: {
    donorId: string;
    fundraiserId: string;
    amountInPaise: number;
    interval: 'monthly' | 'quarterly';
    startsAt: string;
    endsAt: string | null;
  }) {
    const sponsorship: Sponsorship = {
      id: randomUUID(),
      ...input,
      status: 'active',
      nextDueAt: input.startsAt,
      createdAt: new Date().toISOString(),
    };
    this.sponsorships.set(sponsorship.id, sponsorship);
    return structuredClone(sponsorship);
  }

  async listSponsorships(donorId: string) {
    return [...this.sponsorships.values()]
      .filter((item) => item.donorId === donorId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => structuredClone(item));
  }

  async changeSponsorshipStatus(
    donorId: string,
    id: string,
    status: 'paused' | 'active' | 'cancelled',
  ) {
    const sponsorship = this.sponsorships.get(id);
    if (!sponsorship || sponsorship.donorId !== donorId) return null;
    const allowed =
      (status === 'paused' && sponsorship.status === 'active') ||
      (status === 'active' && sponsorship.status === 'paused') ||
      (status === 'cancelled' && ['active', 'paused'].includes(sponsorship.status));
    if (!allowed) throw domainError(409, 'Sponsorship cannot transition to that status.');
    sponsorship.status = status;
    return structuredClone(sponsorship);
  }

  async createDueInstalment(donorId: string, sponsorshipId: string, now: string) {
    const sponsorship = this.sponsorships.get(sponsorshipId);
    if (!sponsorship || sponsorship.donorId !== donorId) return null;
    if (sponsorship.status !== 'active') throw domainError(409, 'Sponsorship is not active.');
    if (Date.parse(sponsorship.nextDueAt) > Date.parse(now)) {
      throw domainError(409, 'The next sponsorship instalment is not due yet.');
    }
    if (sponsorship.endsAt && Date.parse(sponsorship.nextDueAt) > Date.parse(sponsorship.endsAt)) {
      sponsorship.status = 'expired';
      return null;
    }
    const periodStart = sponsorship.nextDueAt;
    const periodEnd = addMonths(periodStart, sponsorship.interval === 'monthly' ? 1 : 3);
    const instalment: SponsorshipInstalment = {
      id: randomUUID(),
      sponsorshipId,
      periodStart,
      periodEnd,
      amountInPaise: sponsorship.amountInPaise,
      status: 'due',
      attemptCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.sponsorshipInstalments.set(instalment.id, instalment);
    sponsorship.nextDueAt = periodEnd;
    if (sponsorship.endsAt && Date.parse(sponsorship.nextDueAt) > Date.parse(sponsorship.endsAt)) {
      sponsorship.status = 'expired';
    }
    return structuredClone(instalment);
  }

  async listInstalments(donorId: string, sponsorshipId: string) {
    const sponsorship = this.sponsorships.get(sponsorshipId);
    if (!sponsorship || sponsorship.donorId !== donorId) return [];
    return [...this.sponsorshipInstalments.values()]
      .filter((item) => item.sponsorshipId === sponsorshipId)
      .sort((a, b) => a.periodStart.localeCompare(b.periodStart))
      .map((item) => structuredClone(item));
  }

  async getInstalmentForDonor(donorId: string, instalmentId: string) {
    const instalment = this.sponsorshipInstalments.get(instalmentId);
    const sponsorship = instalment ? this.sponsorships.get(instalment.sponsorshipId) : null;
    return sponsorship?.donorId === donorId && instalment ? structuredClone(instalment) : null;
  }

  async createConversation(donorId: string, fundraiserId: string) {
    const fundraiser = this.fundraisers.get(fundraiserId);
    const donation = [...this.donations.values()].find(
      (item) => item.donorId === donorId && item.fundraiserId === fundraiserId && item.status === 'paid',
    );
    const request = fundraiser ? this.requests.get(fundraiser.requestId) : null;
    const organisationId = request ? this.assignments.get(request.id)?.organisationId : null;
    if (!fundraiser || fundraiser.status !== 'approved' || !donation || !organisationId) return null;
    const existing = [...this.conversations.values()].find(
      (item) =>
        item.fundraiserId === fundraiserId &&
        item.organisationId === organisationId &&
        item.donorId === donorId,
    );
    if (existing) return structuredClone(existing);
    const conversation: Conversation = {
      id: randomUUID(),
      fundraiserId,
      organisationId,
      donorId,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    this.conversations.set(conversation.id, conversation);
    return structuredClone(conversation);
  }

  private canAccessConversation(userId: string, conversation: Conversation) {
    return (
      conversation.donorId === userId ||
      [...this.organisations.values()].some(
        (item) => item.id === conversation.organisationId && item.ownerId === userId && item.status === 'verified',
      )
    );
  }

  async listConversations(userId: string) {
    return [...this.conversations.values()]
      .filter((conversation) => this.canAccessConversation(userId, conversation))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((conversation) => structuredClone(conversation));
  }

  async getConversation(userId: string, id: string) {
    const conversation = this.conversations.get(id);
    return conversation && this.canAccessConversation(userId, conversation)
      ? structuredClone(conversation)
      : null;
  }

  async listConversationMessages(
    userId: string,
    conversationId: string,
    limit: number,
    cursor: PageCursor | null,
  ) {
    if (!(await this.getConversation(userId, conversationId))) return [];
    return page(
      [...this.conversationMessages.values()]
        .filter((message) => message.conversationId === conversationId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
      limit,
      cursor,
    );
  }

  async createConversationMessage(userId: string, conversationId: string, body: string) {
    const conversation = await this.getConversation(userId, conversationId);
    if (!conversation || conversation.status !== 'open') return null;
    const message: ConversationMessage = {
      id: randomUUID(),
      conversationId,
      senderId: userId,
      body,
      createdAt: new Date().toISOString(),
    };
    this.conversationMessages.set(message.id, message);
    return structuredClone(message);
  }

  async createComplaint(input: {
    reporterId: string;
    requestId: string | null;
    fundraiserId: string | null;
    category: string;
    details: string;
    severity: 'normal' | 'urgent';
  }) {
    const complaint: Complaint = {
      id: randomUUID(),
      ...input,
      status: 'open',
      assignedToId: null,
      resolution: null,
      createdAt: new Date().toISOString(),
    };
    this.complaints.set(complaint.id, complaint);
    return structuredClone(complaint);
  }

  async listComplaints(
    reporterId: string | null,
    limit: number,
    cursor: PageCursor | null,
  ) {
    const records = [...this.complaints.values()]
      .filter((complaint) => reporterId === null || complaint.reporterId === reporterId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    return page(records, limit, cursor);
  }

  async decideComplaint(
    id: string,
    adminId: string,
    status: 'triaged' | 'resolved' | 'closed',
    resolution: string | null,
    assignedToId: string | null,
  ) {
    const complaint = this.complaints.get(id);
    if (!complaint) return null;
    complaint.status = status;
    complaint.resolution = resolution;
    complaint.assignedToId = assignedToId;
    await this.createAudit(adminId, `complaint.${status}`, id);
    return structuredClone(complaint);
  }

  async createAppeal(applicantId: string, requestId: string, details: string) {
    const request = this.requests.get(requestId);
    if (!request || request.userId !== applicantId || request.status !== 'rejected') return null;
    if ([...this.appeals.values()].some((appeal) => appeal.requestId === requestId)) {
      throw domainError(409, 'An appeal already exists for this request.');
    }
    const appeal: Appeal = {
      id: randomUUID(),
      requestId,
      applicantId,
      details,
      status: 'open',
      decisionNote: null,
      decidedById: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    this.appeals.set(appeal.id, appeal);
    return structuredClone(appeal);
  }

  async listAppeals(limit: number, cursor: PageCursor | null) {
    return page(
      [...this.appeals.values()].sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
      ),
      limit,
      cursor,
    );
  }

  async decideAppeal(id: string, adminId: string, decision: 'accepted' | 'rejected', note: string) {
    const appeal = this.appeals.get(id);
    if (!appeal || appeal.status !== 'open') return null;
    appeal.status = decision;
    appeal.decisionNote = note;
    appeal.decidedById = adminId;
    appeal.decidedAt = new Date().toISOString();
    if (decision === 'accepted') {
      const request = this.requests.get(appeal.requestId);
      if (request) {
        request.status = 'under_review';
        const fundraiser = [...this.fundraisers.values()].find((item) => item.requestId === request.id);
        if (fundraiser) fundraiser.status = 'under_review';
      }
    }
    await this.createAudit(adminId, `appeal.${decision}`, id);
    this.notifications.push({
      id: randomUUID(),
      userId: appeal.applicantId,
      type: `appeal.${decision}`,
      message: decision === 'accepted' ? 'Your appeal was accepted for another review.' : 'Your appeal was rejected.',
      readAt: null,
      createdAt: new Date().toISOString(),
    });
    return structuredClone(appeal);
  }

  async getNotificationPreference(userId: string) {
    return structuredClone(this.notificationPreferences.get(userId) ?? {
      userId,
      inApp: true,
      push: false,
      email: false,
      sms: false,
    });
  }

  async setNotificationPreference(
    userId: string,
    preference: Partial<Omit<NotificationPreference, 'userId'>>,
  ) {
    const current = await this.getNotificationPreference(userId);
    const updated = { ...current, ...preference };
    this.notificationPreferences.set(userId, updated);
    return structuredClone(updated);
  }

  async getAdminReport(): Promise<AdminReport> {
    return {
      users: this.users.size,
      requests: this.requests.size,
      approvedRequests: [...this.requests.values()].filter((item) => item.status === 'approved').length,
      activeCampaigns: [...this.fundraisers.values()].filter((item) => item.status === 'approved').length,
      paidDonationsInPaise: [...this.donations.values()]
        .filter((item) => item.status === 'paid')
        .reduce((sum, item) => sum + item.amountInPaise, 0),
      openComplaints: [...this.complaints.values()].filter(
        (item) => item.status === 'open' || item.status === 'triaged',
      ).length,
      availableGoodsUnits: [...this.stockBatches.values()].reduce(
        (sum, batch) =>
          sum +
          (batch.status === 'available' &&
          (!batch.expiresAt || Date.parse(batch.expiresAt) > Date.now())
            ? batch.quantityOnHand - batch.quantityReserved
            : 0),
        0,
      ),
    };
  }

  async getDonorReport(userId: string): Promise<DonorReport> {
    return {
      paidDonations: [...this.donations.values()].filter(
        (item) => item.donorId === userId && item.status === 'paid',
      ).length,
      paidTotalInPaise: [...this.donations.values()]
        .filter((item) => item.donorId === userId && item.status === 'paid')
        .reduce((sum, item) => sum + item.amountInPaise, 0),
      activeSponsorships: [...this.sponsorships.values()].filter(
        (item) => item.donorId === userId && item.status === 'active',
      ).length,
      deliveredGoodsPledges: [...this.goodsPledges.values()].filter((pledge) => {
        if (pledge.donorId !== userId) return false;
        const receipt = [...this.goodsReceipts.values()].find((item) => item.pledgeId === pledge.id);
        return [...this.goodsDispatches.values()].some(
          (dispatch) =>
            dispatch.status === 'delivered' &&
            this.stockReservations.get(dispatch.reservationId)?.requestId === pledge.requestId &&
            receipt !== undefined,
        );
      }).length,
    };
  }

  async getOrganisationReport(userId: string): Promise<OrganisationReport> {
    const organisation = this.verifiedOrganisationForOwner(userId);
    if (!organisation) throw domainError(403, 'A verified organisation is required.');
    const assignments = [...this.assignments.values()].filter(
      (assignment) => assignment.organisationId === organisation.id && assignment.status === 'assigned',
    );
    const locations = [...this.inventoryLocations.values()].filter(
      (location) => location.organisationId === organisation.id,
    );
    const locationIds = new Set(locations.map((location) => location.id));
    const batches = [...this.stockBatches.values()].filter((batch) => locationIds.has(batch.locationId));
    return {
      assignedCases: assignments.length,
      activePledges: [...this.goodsPledges.values()].filter(
        (pledge) =>
          assignments.some((assignment) => assignment.requestId === pledge.requestId) &&
          ['pending', 'accepted', 'logistics_confirmed'].includes(pledge.status),
      ).length,
      availableGoodsUnits: batches.reduce(
        (sum, batch) =>
          sum +
          (batch.status === 'available' &&
          (!batch.expiresAt || Date.parse(batch.expiresAt) > Date.now())
            ? batch.quantityOnHand - batch.quantityReserved
            : 0),
        0,
      ),
      activeReservations: [...this.stockReservations.values()].filter(
        (reservation) => reservation.organisationId === organisation.id && reservation.status === 'reserved',
      ).length,
      openComplaints: [...this.complaints.values()].filter(
        (complaint) =>
          (complaint.status === 'open' || complaint.status === 'triaged') &&
          (assignments.some(
            (assignment) =>
              assignment.requestId === complaint.requestId ||
              this.fundraisers.get(complaint.fundraiserId ?? '')?.requestId === assignment.requestId,
          )),
      ).length,
    };
  }
}
