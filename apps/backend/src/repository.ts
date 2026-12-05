import type {
  AuditEntry,
  Attachment,
  Campaign,
  Complaint,
  Conversation,
  ConversationMessage,
  CaseAssignment,
  Donation,
  EmailVerificationChallenge,
  DonorReport,
  Appeal,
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
  AdminReport,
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

export interface Repository {
  getUserByPhone(phone: string): Promise<User | null>;
  getUserById(id: string): Promise<User | null>;
  createUser(phone: string, role: Role): Promise<User>;
  setUserRoles(userId: string, roles: Role[]): Promise<User | null>;
  setUserStatus(userId: string, status: 'active' | 'blocked'): Promise<User | null>;
  countAdmins(): Promise<number>;
  listUsers(query: string, limit: number, cursor: PageCursor | null): Promise<User[]>;
  updateProfile(userId: string, profile: ProfileInput): Promise<User>;
  saveOtp(challenge: OtpChallenge): Promise<void>;
  getOtp(phone: string): Promise<OtpChallenge | null>;
  incrementOtpAttempts(phone: string): Promise<number>;
  consumeOtp(phone: string, codeHash: string): Promise<boolean>;
  deleteOtp(phone: string): Promise<void>;
  getEmailVerificationChallenge(userId: string): Promise<EmailVerificationChallenge | null>;
  saveEmailVerificationChallenge(challenge: EmailVerificationChallenge): Promise<boolean>;
  incrementEmailVerificationAttempts(userId: string): Promise<number>;
  deleteEmailVerificationChallenge(userId: string): Promise<void>;
  consumeEmailVerificationChallenge(userId: string, email: string, codeHash: string): Promise<boolean>;
  createSession(session: Session): Promise<void>;
  getSessionById(id: string): Promise<Session | null>;
  getSessionByHash(hash: string): Promise<Session | null>;
  rotateSession(
    id: string,
    currentHash: string,
    nextHash: string,
    expiresAt: string,
  ): Promise<boolean>;
  revokeSession(id: string): Promise<void>;
  createRequest(userId: string, input: RequestInput): Promise<HelpRequest>;
  getRequest(id: string): Promise<HelpRequest | null>;
  listRequests(userId: string | null, limit: number, cursor: PageCursor | null): Promise<HelpRequest[]>;
  updateRequest(id: string, input: RequestInput): Promise<HelpRequest>;
  submitRequest(id: string): Promise<HelpRequest>;
  createFundraiser(
    userId: string,
    requestId: string,
    input: { title: string; story: string; targetAmount: number },
  ): Promise<Fundraiser>;
  hasFundraiserForRequest(requestId: string): Promise<boolean>;
  createAttachment(attachment: Attachment): Promise<void>;
  getAttachment(id: string): Promise<Attachment | null>;
  completeAttachment(id: string): Promise<void>;
  listFundraisers(userId: string | null, limit: number, cursor: PageCursor | null): Promise<Fundraiser[]>;
  listPendingReviews(limit: number, cursor: PageCursor | null): Promise<HelpRequest[]>;
  decideReview(
    requestId: string,
    adminId: string,
    decision: 'approved' | 'rejected',
    reason: string | null,
  ): Promise<HelpRequest>;
  createAudit(actorId: string | null, action: string, target: string): Promise<void>;
  listAudit(limit: number, cursor: PageCursor | null): Promise<AuditEntry[]>;
  listNotifications(userId: string, limit: number, cursor: PageCursor | null): Promise<Notification[]>;
  markNotificationRead(userId: string, id: string): Promise<boolean>;
  registerOrganisation(userId: string, input: { name: string; registrationNo: string }): Promise<Organisation>;
  getOrganisation(id: string): Promise<Organisation | null>;
  getOrganisationForOwner(userId: string): Promise<Organisation | null>;
  verifyOrganisation(
    id: string,
    adminId: string,
    decision: 'verified' | 'rejected',
    reason: string | null,
  ): Promise<Organisation | null>;
  createAssignment(
    adminId: string,
    requestId: string,
    target: { organisationId?: string; workerId?: string },
  ): Promise<CaseAssignment>;
  isWorkerAssignedToRequest(workerId: string, requestId: string): Promise<boolean>;
  isOrganisationAssignedToRequest(organisationOwnerId: string, requestId: string): Promise<boolean>;
  listWorkerAssignments(workerId: string, limit: number): Promise<Array<{ assignment: CaseAssignment; request: HelpRequest }>>;
  listOrganisationCases(userId: string, limit: number): Promise<Array<{ assignment: CaseAssignment; request: HelpRequest }>>;
  createFieldVisit(
    workerId: string,
    input: { clientId: string; requestId: string; report: string; visitedAt: string },
  ): Promise<{ visit: FieldVisit; duplicate: boolean }>;
  getFieldVisit(id: string): Promise<FieldVisit | null>;
  createVisitEvidence(input: {
    visitId: string;
    workerId: string;
    attachmentId: string;
    signatureAttachmentId: string | null;
    capturedAt: string;
  }): Promise<void>;
  listCampaigns(limit: number, cursor: PageCursor | null): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | null>;
  getDonationByIdempotencyKey(key: string): Promise<Donation | null>;
  createDonation(input: {
    donorId: string;
    fundraiserId: string;
    amountInPaise: number;
    idempotencyKey: string;
    sponsorshipInstalmentId?: string;
  }): Promise<Donation>;
  setDonationOrder(id: string, orderId: string): Promise<Donation>;
  getDonationById(id: string): Promise<Donation | null>;
  getDonationByOrderId(orderId: string): Promise<Donation | null>;
  setDonationAuthorized(id: string, paymentId: string): Promise<Donation>;
  processPaymentEvent(input: {
    providerEventId: string;
    eventType: string;
    payloadHash: string;
    orderId: string | null;
    paymentId: string | null;
  }): Promise<PaymentEventResult>;
  createGoodsPledge(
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
  ): Promise<GoodsPledge>;
  getGoodsPledge(id: string): Promise<GoodsPledge | null>;
  listGoodsPledges(
    donorId: string | null,
    organisationOwnerId: string | null,
    limit: number,
  ): Promise<GoodsPledge[]>;
  decideGoodsPledge(
    id: string,
    organisationOwnerId: string,
    decision: 'accepted' | 'rejected',
    reason: string | null,
  ): Promise<GoodsPledge | null>;
  confirmGoodsLogistics(
    id: string,
    organisationOwnerId: string,
    scheduleDetails: string,
  ): Promise<GoodsPledge | null>;
  createInventoryLocation(
    userId: string,
    input: { name: string; city: string; address: string | null },
  ): Promise<InventoryLocation>;
  listInventory(userId: string): Promise<{
    locations: InventoryLocation[];
    batches: StockBatch[];
  }>;
  receiveGoodsPledge(input: {
    pledgeId: string;
    organisationOwnerId: string;
    inspectorId: string;
    locationId: string;
    acceptedQuantity: number;
    rejectedQuantity: number;
    rejectionReason: string | null;
  }): Promise<GoodsReceipt | null>;
  adjustStock(
    userId: string,
    batchId: string,
    quantityChange: number,
    reason: string,
  ): Promise<StockBatch | null>;
  setStockBatchStatus(
    userId: string,
    batchId: string,
    status: 'available' | 'quarantined',
    reason: string,
  ): Promise<StockBatch | null>;
  expireStockBatches(adminId: string, now: string): Promise<number>;
  reserveStock(
    userId: string,
    requestId: string,
    batchId: string,
    quantity: number,
  ): Promise<StockReservation>;
  cancelReservation(
    userId: string,
    reservationId: string,
    reason: string,
  ): Promise<StockReservation | null>;
  dispatchStock(
    userId: string,
    reservationId: string,
    proofAttachmentId: string | null,
  ): Promise<GoodsDispatch | null>;
  acknowledgeDispatch(
    userId: string,
    dispatchId: string,
    recipientName: string,
    proofAttachmentId: string | null,
  ): Promise<GoodsDispatch | null>;
  reportDispatchIssue(
    userId: string,
    dispatchId: string,
    details: string,
  ): Promise<GoodsDispatch | null>;
  createSponsorship(input: {
    donorId: string;
    fundraiserId: string;
    amountInPaise: number;
    interval: 'monthly' | 'quarterly';
    startsAt: string;
    endsAt: string | null;
  }): Promise<Sponsorship>;
  listSponsorships(donorId: string): Promise<Sponsorship[]>;
  changeSponsorshipStatus(
    donorId: string,
    id: string,
    status: 'paused' | 'active' | 'cancelled',
  ): Promise<Sponsorship | null>;
  createDueInstalment(
    donorId: string,
    sponsorshipId: string,
    now: string,
  ): Promise<SponsorshipInstalment | null>;
  listInstalments(donorId: string, sponsorshipId: string): Promise<SponsorshipInstalment[]>;
  getInstalmentForDonor(donorId: string, instalmentId: string): Promise<SponsorshipInstalment | null>;
  createConversation(donorId: string, fundraiserId: string): Promise<Conversation | null>;
  listConversations(userId: string): Promise<Conversation[]>;
  getConversation(userId: string, id: string): Promise<Conversation | null>;
  listConversationMessages(
    userId: string,
    conversationId: string,
    limit: number,
    cursor: PageCursor | null,
  ): Promise<ConversationMessage[]>;
  createConversationMessage(
    userId: string,
    conversationId: string,
    body: string,
  ): Promise<ConversationMessage | null>;
  createComplaint(input: {
    reporterId: string;
    requestId: string | null;
    fundraiserId: string | null;
    category: string;
    details: string;
    severity: 'normal' | 'urgent';
  }): Promise<Complaint>;
  listComplaints(
    reporterId: string | null,
    limit: number,
    cursor: PageCursor | null,
  ): Promise<Complaint[]>;
  decideComplaint(
    id: string,
    adminId: string,
    status: 'triaged' | 'resolved' | 'closed',
    resolution: string | null,
    assignedToId: string | null,
  ): Promise<Complaint | null>;
  createAppeal(applicantId: string, requestId: string, details: string): Promise<Appeal | null>;
  listAppeals(limit: number, cursor: PageCursor | null): Promise<Appeal[]>;
  decideAppeal(
    id: string,
    adminId: string,
    decision: 'accepted' | 'rejected',
    note: string,
  ): Promise<Appeal | null>;
  getNotificationPreference(userId: string): Promise<NotificationPreference>;
  setNotificationPreference(
    userId: string,
    preference: Partial<Omit<NotificationPreference, 'userId'>>,
  ): Promise<NotificationPreference>;
  getAdminReport(): Promise<AdminReport>;
  getDonorReport(userId: string): Promise<DonorReport>;
  getOrganisationReport(userId: string): Promise<OrganisationReport>;
}
