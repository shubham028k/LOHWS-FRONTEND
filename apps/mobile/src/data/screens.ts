export type Role = 'DON' | 'NGO' | 'REQ' | 'ADM';

export type ScreenDefinition = {
  code: string;
  title: string;
  description: string;
  icon: string;
};

export type RoleDefinition = {
  key: Role;
  shortName: string;
  name: string;
  hero: string;
  home: string;
  screens: ScreenDefinition[];
};

const donor: ScreenDefinition[] = [
  ['DON-01', 'Donor dashboard', 'Giving summary, active sponsorships, saved needs and updates', '⌂'],
  ['DON-02', 'Explore needs', 'Search published needs by category, urgency and location', '⌕'],
  ['DON-03', 'Requirement detail', 'Public need summary, verified status and contribution options', '▤'],
  ['DON-04', 'NGO / campaign directory', 'Approved NGOs and active campaigns', '⚑'],
  ['DON-05', 'Money donation checkout', 'Amount, designation, consent and payment confirmation', '₹'],
  ['DON-06', 'Goods pledge', 'Item, quantity, condition, pickup or drop-off and schedule', '□'],
  ['DON-07', 'Sponsorship checkout', 'Eligible plans, frequency, duration and payment method', '♡'],
  ['DON-08', 'Giving history and receipts', 'Donation, payment, refund and receipt history', '≡'],
  ['DON-09', 'Impact updates', 'Allocation, utilization and delivery evidence', '↗'],
  ['DON-10', 'Saved causes and messages', 'Bookmarks, support and secure conversations', '✉'],
  ['DON-11', 'Profile and settings', 'Privacy, anonymous display, notifications and account controls', '○']
].map(([code, title, description, icon]) => ({ code, title, description, icon }));

const ngo: ScreenDefinition[] = [
  ['NGO-01', 'Overview dashboard', 'Operational KPIs, queues and donation or inventory summaries', '⌂'],
  ['NGO-02', 'Organization profile', 'Legal details, contacts, public profile and documents', '□'],
  ['NGO-03', 'Verification case', 'Documents, clarifications and verification status', '✓'],
  ['NGO-04', 'Staff and roles', 'Invite staff, assign scoped roles and revoke access', '♙'],
  ['NGO-05', 'Requirement review', 'Assign verifier, clarify, verify, approve or reject', '▤'],
  ['NGO-06', 'Campaigns', 'Create campaigns linked to approved requirements', '⚑'],
  ['NGO-07', 'Donations and allocations', 'Confirmed donations, settlement, allocation and reconciliation', '₹'],
  ['NGO-08', 'Goods and inventory', 'Pledge acceptance, inspection, stock movements and batches', '□'],
  ['NGO-09', 'Distribution', 'Reserve, dispatch, delivery proof and acknowledgement', '⇢'],
  ['NGO-10', 'Sponsorships', 'Commitments, instalments, renewals and progress updates', '♡'],
  ['NGO-11', 'Beneficiaries', 'Restricted records, consent and assistance history', '♙'],
  ['NGO-12', 'Reports and impact', 'Utilization evidence, outcomes, reports and export', '▥'],
  ['NGO-13', 'Messages and notifications', 'Secure messaging and notification preferences', '✉'],
  ['NGO-14', 'Settings and audit', 'Security settings and scoped activity log', '⚙']
].map(([code, title, description, icon]) => ({ code, title, description, icon }));

const requirementTaker: ScreenDefinition[] = [
  ['REQ-01', 'Applicant onboarding', 'Individual, institution or community and representative', '♙'],
  ['REQ-02', 'Profile and consent', 'Contact, location, guardian or representative and privacy', '✓'],
  ['REQ-03', 'Create requirement wizard', 'Need breakdown, quantity, budget, urgency and evidence', '+'],
  ['REQ-04', 'My requirements', 'Draft, review, publication and fulfilment tracking', '▤'],
  ['REQ-05', 'Clarification response', 'Respond to requests and submit supporting evidence', '✉'],
  ['REQ-06', 'Verification appointment', 'Schedule field visits or add evidence', '◷'],
  ['REQ-07', 'Assistance and delivery', 'Schedule, delivery, proof of receipt and acknowledgement', '□'],
  ['REQ-08', 'Emergency request', 'Urgent intake with safety review controls', '!'],
  ['REQ-09', 'Messages and complaints', 'Contact NGO, report concerns and appeals', '✉'],
  ['REQ-10', 'Settings', 'Privacy, consent, account and data requests', '⚙']
].map(([code, title, description, icon]) => ({ code, title, description, icon }));

const admin: ScreenDefinition[] = [
  ['ADM-01', 'Platform dashboard', 'Platform health, queues, risk and aggregate KPIs', '⌂'],
  ['ADM-02', 'NGO verification', 'Independent review, evidence, approve, reject or suspend', '✓'],
  ['ADM-03', 'User and access governance', 'Account locking, roles and access investigation', '♙'],
  ['ADM-04', 'Requirement escalations', 'Review reported cases, freeze publication and route review', '!'],
  ['ADM-05', 'Campaign moderation', 'Moderate reported campaigns and content', '⚑'],
  ['ADM-06', 'Payment operations', 'Provider events, settlement exceptions and refund cases', '₹'],
  ['ADM-07', 'Complaints and safeguarding', 'Restricted cases, escalation, actions and evidence', '△'],
  ['ADM-08', 'Taxonomy and locations', 'Categories, units and supported locations', '⌖'],
  ['ADM-09', 'Notifications and templates', 'Templates, retries and feature controls', '✉'],
  ['ADM-10', 'Audit and security', 'Audit search, security events and approved export', '▤'],
  ['ADM-11', 'Reports and configuration', 'Aggregate KPIs, retention policies and feature flags', '⚙']
].map(([code, title, description, icon]) => ({ code, title, description, icon }));

export const roles: Record<Role, RoleDefinition> = {
  DON: {
    key: 'DON', shortName: 'Donor', name: 'Donor', hero: 'Give where it is needed most', home: 'DON-01', screens: donor
  },
  NGO: {
    key: 'NGO', shortName: 'NGO', name: 'NGO', hero: 'Verify, allocate and report', home: 'NGO-01', screens: ngo
  },
  REQ: {
    key: 'REQ', shortName: 'Taker', name: 'Requirement Taker', hero: 'Submit needs, track assistance', home: 'REQ-04', screens: requirementTaker
  },
  ADM: {
    key: 'ADM', shortName: 'Admin', name: 'Super Admin', hero: 'Govern the platform safely', home: 'ADM-01', screens: admin
  }
};

export const roleOrder: Role[] = ['DON', 'NGO', 'REQ', 'ADM'];

export function findScreen(role: Role, code: string) {
  return roles[role].screens.find((screen) => screen.code === code) ?? roles[role].screens[0];
}
