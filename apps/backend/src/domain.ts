export const roles = ['donor', 'seeker', 'field_worker', 'ngo', 'admin'] as const;
export type Role = (typeof roles)[number];

export type User = {
  id: string;
  phone: string;
  status: 'active' | 'blocked';
  roles: Role[];
  createdAt: string;
  profile: {
    name: string | null;
    city: string | null;
    area: string | null;
    language: string;
    email: string | null;
    emailVerifiedAt: string | null;
  };
};

export type HelpRequest = {
  id: string;
  userId: string;
  title: string;
  details: string;
  kind: string;
  city: string | null;
  area: string | null;
  address: string | null;
  landmark: string | null;
  route: string | null;
  data: Record<string, unknown>;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'closed';
  createdAt: string;
  updatedAt: string;
};

export type Fundraiser = {
  id: string;
  userId: string;
  requestId: string;
  title: string;
  story: string;
  targetAmount: number;
  status: HelpRequest['status'];
  createdAt: string;
};

export type RequestInput = {
  title: string;
  details: string;
  kind: string;
  city?: string;
  area?: string;
  address?: string;
  landmark?: string;
  route?: string;
  data?: Record<string, unknown>;
};

export type ProfileInput = {
  name?: string;
  city?: string;
  area?: string;
  language?: 'en' | 'hi';
};

export type AuditEntry = {
  id: string;
  actorId: string | null;
  action: string;
  target: string;
  createdAt: string;
};

export type Notification = {
  id: string;
  userId: string;
  type: string;
  message: string;
  readAt: string | null;
  createdAt: string;
};

export type Attachment = {
  id: string;
  ownerId: string;
  requestId: string | null;
  originalName: string;
  storageKey: string;
  uploadTokenHash: string;
  uploadExpiresAt: string;
  mimeType: string;
  size: number;
  status: 'pending' | 'ready' | 'rejected';
};

export type Session = {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
};

export type OtpChallenge = {
  phone: string;
  codeHash: string;
  requestedRole: 'donor' | 'seeker';
  attempts: number;
  expiresAt: string;
};

export type EmailVerificationChallenge = {
  userId: string;
  email: string;
  codeHash: string;
  attempts: number;
  expiresAt: string;
  createdAt: string;
};

export type PageCursor = {
  id: string;
  createdAt: string;
};

export type Organisation = {
  id: string;
  ownerId: string;
  name: string;
  registrationNo: string;
  status: 'pending' | 'verified' | 'rejected';
};

export type CaseAssignment = {
  id: string;
  requestId: string;
  organisationId: string | null;
  workerId: string | null;
  status: string;
  createdAt: string;
};

export type FieldVisit = {
  id: string;
  clientId: string;
  requestId: string;
  workerId: string;
  report: string;
  visitedAt: string;
  createdAt: string;
};

export type Campaign = {
  id: string;
  title: string;
  name: string;
  area: string;
  cat: string;
  goal: number;
  raised: number;
  donors: number;
  days: number;
  story: string;
  createdAt: string;
};

export type Donation = {
  id: string;
  donorId: string;
  fundraiserId: string;
  sponsorshipInstalmentId: string | null;
  amountInPaise: number;
  currency: 'INR';
  status: 'creating' | 'created' | 'authorized' | 'paid' | 'failed' | 'refunded';
  idempotencyKey: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  createdAt: string;
};

export type PaymentEventResult = {
  duplicate: boolean;
  donation: Donation | null;
};

export type GoodsPledge = {
  id: string;
  donorId: string;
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
  status: 'pending' | 'accepted' | 'rejected' | 'logistics_confirmed' | 'partially_received' | 'received';
  responseReason: string | null;
  createdAt: string;
};

export type InventoryLocation = {
  id: string;
  organisationId: string;
  name: string;
  city: string;
  address: string | null;
  createdAt: string;
};

export type StockBatch = {
  id: string;
  locationId: string;
  itemName: string;
  category: string;
  unit: string;
  condition: string;
  quantityOnHand: number;
  quantityReserved: number;
  status: 'available' | 'quarantined' | 'expired';
  expiresAt: string | null;
  createdAt: string;
};

export type GoodsReceipt = {
  id: string;
  pledgeId: string;
  organisationId: string;
  locationId: string;
  inspectorId: string;
  acceptedQuantity: number;
  rejectedQuantity: number;
  rejectionReason: string | null;
  receivedAt: string;
  batch: StockBatch | null;
};

export type StockReservation = {
  id: string;
  batchId: string;
  organisationId: string;
  requestId: string;
  quantity: number;
  status: 'reserved' | 'dispatched' | 'cancelled';
  reservedById: string;
  createdAt: string;
};

export type GoodsDispatch = {
  id: string;
  reservationId: string;
  organisationId: string;
  dispatchedById: string;
  proofAttachmentId: string | null;
  status: 'dispatched' | 'delivered' | 'issue_reported';
  recipientName: string | null;
  issueReport: string | null;
  dispatchedAt: string;
  acknowledgedAt: string | null;
};

export type Sponsorship = {
  id: string;
  donorId: string;
  fundraiserId: string;
  amountInPaise: number;
  interval: 'monthly' | 'quarterly';
  status: 'active' | 'paused' | 'cancelled' | 'expired';
  startsAt: string;
  endsAt: string | null;
  nextDueAt: string;
  createdAt: string;
};

export type SponsorshipInstalment = {
  id: string;
  sponsorshipId: string;
  periodStart: string;
  periodEnd: string;
  amountInPaise: number;
  status: 'due' | 'paid' | 'failed' | 'skipped';
  attemptCount: number;
  createdAt: string;
};

export type Conversation = {
  id: string;
  fundraiserId: string;
  organisationId: string;
  donorId: string;
  status: 'open' | 'closed';
  createdAt: string;
};

export type ConversationMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
};

export type Complaint = {
  id: string;
  reporterId: string;
  requestId: string | null;
  fundraiserId: string | null;
  category: string;
  details: string;
  severity: 'normal' | 'urgent';
  status: 'open' | 'triaged' | 'resolved' | 'closed';
  assignedToId: string | null;
  resolution: string | null;
  createdAt: string;
};

export type Appeal = {
  id: string;
  requestId: string;
  applicantId: string;
  details: string;
  status: 'open' | 'accepted' | 'rejected';
  decisionNote: string | null;
  decidedById: string | null;
  createdAt: string;
  decidedAt: string | null;
};

export type NotificationPreference = {
  userId: string;
  inApp: boolean;
  push: boolean;
  email: boolean;
  sms: boolean;
};

export type AdminReport = {
  users: number;
  requests: number;
  approvedRequests: number;
  activeCampaigns: number;
  paidDonationsInPaise: number;
  openComplaints: number;
  availableGoodsUnits: number;
};

export type DonorReport = {
  paidDonations: number;
  paidTotalInPaise: number;
  activeSponsorships: number;
  deliveredGoodsPledges: number;
};

export type OrganisationReport = {
  assignedCases: number;
  activePledges: number;
  availableGoodsUnits: number;
  activeReservations: number;
  openComplaints: number;
};
