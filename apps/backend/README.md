# LOHWS Backend

This is a backend-only MVP implementation. It does not change or connect the web or mobile clients.

## Included in this milestone

- Fastify REST API under `/api/v1`.
- PostgreSQL/Prisma schema for users, roles, profiles, OTP challenges, sessions, help requests, fundraisers, attachments, reviews, notifications, and audit events.
- OTP login and rotating refresh sessions. MSG91 OTP delivery is enabled when its auth key and template ID are configured; fixed OTP delivery is development-only.
- Request and fundraiser drafts, submission, owner checks, and admin approval/rejection.
- Private attachment uploads with five-minute upload tokens, a 10 MB limit, MIME allowlist, file-signature checks, and owner/admin-only downloads. Cloudinary is used when configured; local filesystem storage is the development fallback.
- Admin role/status management, audit listing, and in-app notification listing/read state.
- Public approved-campaign listing, sandbox donation orders, checkout-signature checks, signed webhook processing, idempotency, and a capture ledger.
- Organisation registration and admin verification, approved-case assignment, field-worker visits, and uploaded visit evidence with offline retry protection.
- Goods pledges and receipts, NGO inventory locations and batches, reservations, dispatch, delivery acknowledgement, and stock movement records.
- Recurring sponsorship commitments and instalments, linked to the sandbox donation flow.
- Donor-to-verified-NGO conversations for paid campaigns. Beneficiaries cannot use this messaging flow.
- Complaints, request appeals, notification preferences, and role-scoped reports.
- Swagger UI at `/api/docs` outside production.
- Route tests use an in-memory repository and do not require a database; the regenerated initial migration covers the complete Prisma schema.

Payments use the sandbox by default. A Razorpay adapter supports order creation, checkout signature verification, and raw-body signed webhooks; live payments must remain disabled until provider onboarding, legal/accounting approval, and staging verification are complete. Donation amounts use integer paise, while campaign goals and raised totals are represented in rupees. Optional email addresses can be verified through `/api/v1/me/email-verification/request` and `/api/v1/me/email-verification/verify`; email notification preferences require a verified address. When configured, email notification deliveries are queued through BullMQ/Redis and retried on delivery failures. Push delivery is not implemented. Cloudinary image, video, and PDF uploads use authenticated assets and are served through owner/admin-authorized backend downloads. Production startup requires Cloudinary, MSG91 OTP/email, Redis, and Razorpay configuration; operational and compliance launch checks still apply.

Current route groups: `/auth/*`, `/me`, `/requests`, `/fundraisers`, `/attachments`, `/campaigns`, `/payments/*`, `/goods/*`, `/ngo/*`, `/sponsorships/*`, `/conversations/*`, `/complaints/*`, `/admin/*`, `/field/*`, `/reports/*`, and `/notifications`. All are under `/api/v1`; health and approved campaign reads are public.

The sandbox checkout flow is:

1. A donor calls `POST /api/v1/payments/donations` with an `Idempotency-Key`, campaign ID, and `amountInPaise`.
2. The API returns a deterministic sandbox order. No provider checkout or charge occurs.
3. Sandbox clients can submit a checkout signature to `POST /api/v1/payments/donations/:id/verify`.
4. A signed `payment.captured` sandbox event at `/api/v1/payments/webhooks/sandbox` marks the donation paid and records one ledger entry. Replayed events are deduplicated. With Razorpay configured, the webhook endpoint is `/api/v1/payments/webhooks`.

The sandbox signing key is derived from `JWT_SECRET`. Do not use the sandbox provider for production or expose its test signatures as proof of a real payment.

## Local setup

Requirements: Node.js 20+ and a local PostgreSQL database.

```powershell
Copy-Item .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Set `ADMIN_PHONE` in the shell before `npm run db:seed`. The local `.env.example` enables a fixed development OTP; this mode is rejected in production. Do not expose the development server publicly.
`.env.example` lists all backend environment variables; copy it to `.env` and set credentials locally or in deployment secrets. Never put real credentials in `.env.example` or commit `.env` files. To enable Cloudinary, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` together. To enable MSG91 OTP, set `MSG91_AUTH_KEY` and `MSG91_OTP_TEMPLATE_ID`. MSG91 email requires `MSG91_EMAIL_DOMAIN`, `MSG91_EMAIL_FROM`, `MSG91_EMAIL_FROM_NAME`, `MSG91_EMAIL_VERIFICATION_TEMPLATE_ID`, and `MSG91_EMAIL_NOTIFICATION_TEMPLATE_ID`; configure verification template variables `name` and `otp`, and notification variables `name`, `type`, and `message`. Redis-backed notification delivery requires `REDIS_URL` and the MSG91 email settings. To use Razorpay in test mode, set `PAYMENT_PROVIDER=razorpay`, use a test key ID beginning with `rzp_test_`, and provide `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`. Live key IDs are rejected; production/live payments need separate approval and implementation. Set `ADMIN_PHONE` and `TEST_DATABASE_URL` in your local `.env` when using the seed or database integration test.

The API listens on `http://127.0.0.1:4000`; health check is `GET /api/v1/health`.

## Tests and build

```powershell
npm test
npm run build
```

Tests exercise the HTTP routes via Fastify injection with an in-memory repository, including sandbox payment deduplication, goods inventory lifecycle and stock guards, sponsorship payments, conversation access, complaints, appeals, and NGO/field-worker access controls. Database migration/connection tests require PostgreSQL and are not run by the default test command.

To apply committed migrations to an existing database, explicitly load the intended `DATABASE_URL` into the process and run `npm run db:migrate:deploy` only after confirming the target and obtaining approval. Do not rely on `DOTENV_CONFIG_PATH` alone for Prisma CLI commands; Prisma CLI loads `.env` itself, while a pre-set process `DATABASE_URL` takes precedence. Database integration tests require `DATABASE_URL` and `TEST_DATABASE_URL` to match, require a production target reference from the local `.env`, and refuse to run if the test target matches production. For staging Node commands, load `.env.staging` with `DOTENV_CONFIG_PATH=.env.staging` and `DOTENV_CONFIG_OVERRIDE=true`; apply migrations only with separate approval, then run `npm run test:database`. The test uses a unique `integration-test-` identifier and removes only the row it created.
