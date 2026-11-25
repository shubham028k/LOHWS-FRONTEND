# LOHWS Platform - Phase-by-Phase Implementation Plan

## 1. Product architecture

LOHWS will be delivered as one TypeScript monorepo with three applications:

- `apps/web`: Next.js website, public pages, and role-based web panels.
- `apps/mobile`: React Native + Expo Android/iOS application.
- `apps/backend`: one shared NestJS REST API for web and mobile.

The web and mobile applications are presentation clients. Authentication, authorization, tenant isolation, state transitions, payments, inventory rules, safeguarding, audit events, and notifications are enforced by the backend.

The existing responsive HTML mockup is a design and interaction reference. It is not the final mobile runtime. Its screens will be migrated into React Native + Expo + TypeScript during the foundation and feature phases.

## 2. Approved technology stack

### Monorepo and language

- TypeScript across web, mobile, backend, and shared packages
- pnpm workspaces and Turborepo
- ESLint, Prettier, strict TypeScript, Husky/lint-staged if required

### Web frontend

- Next.js App Router, React, TypeScript
- Tailwind CSS and shadcn/ui
- TanStack Query for server state
- React Hook Form + Zod for forms and validation
- Next.js middleware only for navigation convenience; authorization remains server-side
- Playwright for end-to-end tests, Vitest/React Testing Library for component tests

### Mobile frontend

- React Native, Expo, TypeScript, Expo Router
- TanStack Query and the same generated API client used by web
- React Hook Form + Zod
- Expo SecureStore for refresh credentials and device session data
- Expo Notifications with FCM/APNs for push notifications
- Expo Image Picker/Camera, Document Picker, Location, and Audio for permitted device features
- Encrypted local drafts only where offline support is required
- Jest + React Native Testing Library; Maestro or Detox for critical end-to-end flows

### Backend and API

- Node.js, NestJS, TypeScript, REST API under `/api/v1`
- Swagger UI and generated OpenAPI JSON/YAML
- Generated typed API client shared by web and mobile
- DTO validation with class-validator/class-transformer; shared Zod schemas where appropriate
- Socket.IO only for a proven real-time requirement, not by default

### Data, cache, and background work

- PostgreSQL with Prisma ORM
- PostgreSQL `NUMERIC/DECIMAL` for money and timezone-aware timestamps
- PostGIS only if advanced geo queries become necessary
- Redis for cache, rate-limit support, locks, and queues
- BullMQ workers with transactional outbox/inbox, retry, deduplication, and dead-letter queues

### Images, audio, video, and documents

- Private S3-compatible object storage; no permanent private bucket URLs in clients
- Short-lived pre-signed upload/download URLs
- Sharp for image resize, WebP/AVIF conversion, and EXIF/GPS removal
- FFmpeg/ffprobe for audio/video validation, compression, transcoding, duration checks, and thumbnails
- File type/size allowlists, access checks, malware scanning, moderation status, retention rules
- Media metadata stored in PostgreSQL; binary files stored in object storage

### Payments and receipts

- Razorpay or Cashfree behind a backend payment-provider adapter
- Provider selection only after onboarding and settlement-model approval
- Signed webhook verification using raw request bodies
- Idempotency keys, webhook inbox, settlement reconciliation, refunds, and append-only ledger entries
- 80G/tax receipts only when the receiving NGO and transaction are legally eligible
- Real-money processing remains disabled until legal, accounting, and provider approvals are complete

### Notifications and communication

- In-app notifications
- FCM/APNs push notifications with privacy-safe previews
- Transactional email provider
- Approved Indian SMS/OTP provider
- Template versioning, user preferences, retries, delivery receipts, deduplication

### Security, observability, and DevOps

- Argon2id password hashing; short-lived access tokens and rotating refresh sessions
- MFA for privileged roles; deny-by-default RBAC plus resource and NGO-tenant checks
- Rate limiting, CSRF for cookie-authenticated web mutations, strict CORS/CSP, secure headers
- Sentry, structured logs, correlation IDs, metrics, tracing, and privacy-aware analytics
- Docker, GitHub Actions, managed PostgreSQL/Redis/object storage, secrets manager
- Local, development, staging, and production environments
- Render can host the early backend/web preview; production infrastructure is chosen after load, compliance, backup, and storage requirements are confirmed

## 3. Delivery phases

Each phase ends with a demonstrable increment. A feature is not complete until its screen, API, permission policy, database entity, lifecycle transition, notification behavior, audit behavior, and automated tests are linked.

### Phase 0 - Baseline, repository correction, and mockup mapping

**Purpose:** turn the current scaffold into the approved technical baseline.

**Work:**

- Keep the agreed monorepo structure and document module ownership.
- Replace `apps/mobile` Capacitor/Vite runtime with React Native + Expo + TypeScript.
- Preserve the current HTML mockup as a read-only design reference under `docs/mockups` or an archive folder.
- Create a screen inventory for all 46 specified screens and map each mockup screen to NGO, Donor, Requirement Taker, or Super Admin.
- Pin supported dependency versions instead of using `latest`.
- Establish strict TypeScript, lint, format, build, and test commands.
- Confirm local environment setup and create safe example environment variables.

**Completion gate:** all three apps start locally; CI builds them; the original mockup remains unchanged and traceable; mobile shows the first real Expo screen.

### Phase 1 - Discovery, policy decisions, and UX contract

**Purpose:** close decisions that affect data models and legally sensitive workflows.

**Work:**

- Confirm MVP geography, English/Hindi scope, supported cities, currencies, and NGO partners.
- Approve role definitions, NGO membership roles, verifier/approver separation, and Super Admin boundaries.
- Decide NGO eligibility evidence, beneficiary verification rules, retention/deletion, goods logistics responsibility, and complaints/appeals policy.
- Obtain written direction for payment settlement, refunds, fees, tax receipts, and provider onboarding.
- Define child/vulnerable-person safeguarding, guardian consent, public media review, and incident response.
- Freeze screen flows, accessibility baseline, design tokens, and public/private field visibility matrix.

**Completion gate:** signed decision log, approved screen map, accepted state machines, initial threat model, and prioritized MVP backlog.

### Phase 2 - Engineering foundation, identity, files, and NGO onboarding

**Purpose:** create the secure platform foundation used by every later domain.

**Backend:**

- PostgreSQL/Prisma baseline migrations and seed data.
- Authentication, access/refresh rotation, session revocation, password reset, MFA foundation.
- RBAC, NGO tenant scoping, ownership checks, separation-of-duties guards, audit events.
- NGO profile, documents, staff memberships, invitations, verification case, admin decision flow.
- Private file service with pre-signed URLs, file validation, image processing, malware-scan hook, and access-controlled downloads.
- Redis, BullMQ, transactional outbox, idempotency, correlation IDs, standard API errors.
- Swagger/OpenAPI generation and typed client generation.

**Web/mobile:**

- Shared design tokens and role-aware app shells.
- Login, registration, forgot/reset password, session handling, and protected navigation.
- NGO onboarding/verification and Super Admin NGO-review screens.
- React Native secure storage, permission prompts at point of need, and safe logout/device revocation.

**Completion gate:** an NGO can register, submit evidence, be independently reviewed, become active, invite scoped staff, and every privileged action is audited and tenant-tested.

### Phase 3 - Beneficiaries, requirements, verification, and public discovery

**Purpose:** deliver the first complete assistance lifecycle without real money.

**Work:**

- Applicant profiles, beneficiaries, representatives/guardians, consent records, and restricted fields.
- Requirement draft wizard with money/items/combined needs, evidence, urgency, location, and offline-safe draft behavior.
- Submit, clarification, field-verification appointment, assigned verifier, approver decision, privacy review, publish, suspend, withdraw, fulfil, and close transitions.
- NGO review queues and separation of verifier/approver duties.
- Public privacy-filtered requirements, approved NGO directory, search/filter/save flows.
- In-app/email/push notifications for submission, clarification, approval/rejection, and publication.
- Complaints/appeal entry points and basic case routing.

**Completion gate:** a Requirement Taker can submit a need, an NGO can verify and approve it through controlled states, and a donor can see only the minimized published listing. IDOR and privacy-redaction tests pass.

### Phase 4 - Monetary donations, payments, allocation, and receipts

**Purpose:** add auditable money flows in provider sandbox mode first.

**Work:**

- Donation intent and checkout for published requirements/campaigns.
- Razorpay/Cashfree adapter, server-created payment intent, idempotency keys.
- Raw-body signed webhook verification, replay prevention, durable webhook inbox, atomic state updates.
- Separate donation, payment, settlement, allocation, refund, ledger, and utilization states.
- Settlement reconciliation and exception queue.
- NGO allocation approval and audited reversal entries.
- Donor giving history, payment status, eligible receipt generation, and privacy-safe impact updates.
- Duplicate, delayed, out-of-order, failed, refunded, disputed, and mismatched-settlement tests.

**Completion gate:** sandbox payments reconcile end-to-end and cannot be confirmed by browser redirect. Production money remains feature-flagged off until external approvals are signed.

### Phase 5 - Physical goods, inventory, distribution, and acknowledgement

**Purpose:** implement the complete in-kind donation lifecycle.

**Work:**

- Goods pledge with category, unit, quantity, condition, pickup/drop-off, location, and schedule.
- NGO accept/decline and logistics confirmation.
- Receipt inspection with partial acceptance/rejection and reasons.
- Inventory locations, stock batches, immutable movements, reservations, quarantine, loss, expiry, and adjustment.
- Dispatch, delivery proof, recipient/representative acknowledgement, and issue reporting.
- Quantity-balanced transactions, concurrency protection, and negative-stock prevention.

**Completion gate:** a pledge never becomes stock before inspection; accepted stock can be reserved and delivered once; all changes have reasons and audit records.

### Phase 6 - Campaigns, sponsorships, communication, notifications, and reporting

**Purpose:** complete long-running engagement and operational insight.

**Work:**

- Campaigns linked to approved requirements without replacing requirement verification.
- Sponsorship plans, consent, commitments, schedules, instalments, retry, pause/resume, cancellation, expiry, and updates.
- Secure conversations with explicit participants and protected attachments; no direct donor-to-child messaging.
- Notification templates, preferences, delivery history, retries, dedupe, and dead-letter handling.
- Role-scoped dashboards and read-only reports for funds, goods, fulfilment, operations, and impact.
- Complaint, dispute, safeguarding incident, and appeal workflows with restricted access.

**Completion gate:** campaign and sponsorship lifecycles operate independently; failed instalments do not silently cancel sponsorships; reports do not mutate source data; restricted cases are access-logged.

### Phase 7 - Complete web and mobile experiences

**Purpose:** finish and polish every role flow across both clients using the shared API.

**Work:**

- Implement all 46 screens in Next.js and the required touch-first subset/full set in React Native as approved.
- Complete NGO, Donor, Requirement Taker, and Super Admin navigation and dashboards.
- Migrate all accepted visual behavior from the HTML mockup into reusable React Native components.
- Camera/gallery/documents, audio recording, video upload, location evidence, progress/retry/cancel, and upload recovery.
- Safe offline drafts and explicit conflict handling; no sensitive cache without encryption and policy approval.
- English/Hindi localization, Indian date/number/currency display, accessibility, responsive layouts, deep links, and push routing authorization.
- Web browser compatibility and Android/iOS device testing.

**Completion gate:** every approved screen is connected to a real API or clearly marked gated capability; no demo-only action appears functional; critical user journeys pass web and device end-to-end tests.

### Phase 8 - Hardening, UAT, deployment, and controlled launch

**Purpose:** prove the system is safe and operable before production use.

**Work:**

- Full unit, integration, API/security, end-to-end, financial, inventory, safeguarding, and resilience test suites.
- Tenant-isolation, IDOR, role-escalation, CSRF, webhook replay, signature failure, file-access, and rate-limit tests.
- Performance/load tests, accessibility audit, dependency/security scans, and external penetration review as required.
- Staging UAT with NGO, donor, requirement-taker, operations, safeguarding, finance, and admin representatives.
- Structured monitoring/alerts, backup and point-in-time recovery, restore drill, reconciliation runbook, rollback drill, and incident response.
- Deploy web, API/workers, database, Redis, storage, and mobile release channels; staged rollout with feature flags.

**Production launch gates:** security review, payment-provider approval, legal review, backup restoration test, reconciliation test, and safeguarding procedures must all be signed off. Foreign contributions, public child storytelling, and direct beneficiary messaging remain locked until separately approved.

## 4. Recommended implementation order inside each phase

For each domain slice, use this order:

1. Approve lifecycle, permissions, privacy, and acceptance criteria.
2. Add Prisma models and migration.
3. Implement NestJS domain service and guarded REST endpoints.
4. Generate Swagger/OpenAPI and update the typed API client.
5. Build Next.js and React Native screens against the same contract.
6. Add outbox notifications, audit events, and provider adapters.
7. Add unit, integration, security, and end-to-end tests.
8. Demonstrate the slice in staging and update the traceability matrix.

## 5. Definition of done

A feature is complete only when:

- Business lifecycle and allowed transitions are enforced by the backend.
- Role, ownership, NGO scope, state, and separation-of-duties checks pass server-side.
- Sensitive fields and media are minimized, protected, and access-logged.
- Web and mobile use the same versioned API contract.
- Database migration, audit event, notification behavior, and error handling exist.
- Loading, empty, offline/retry, validation, success, and failure states are designed.
- Automated tests cover happy paths and prohibited actions.
- Swagger/OpenAPI, traceability documentation, and operational runbooks are updated.
- The feature has passed review in staging and has an explicit release/feature-flag decision.

## 6. Immediate next implementation milestone

Start with Phase 0, then Phase 1. Do not continue building the current Capacitor/Vite mobile runtime as the final app. The first code milestone should be a clean Expo Router TypeScript application, a stable NestJS development API, a working Next.js shell, shared generated contracts, and a CI build that verifies all three applications.
