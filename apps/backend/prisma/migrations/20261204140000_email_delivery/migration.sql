ALTER TABLE "profiles"
ADD COLUMN "email" TEXT,
ADD COLUMN "email_verified_at" TIMESTAMPTZ(3);

CREATE UNIQUE INDEX "profiles_email_key" ON "profiles"("email");

CREATE TABLE "email_verification_challenges" (
    "user_id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verification_challenges_pkey" PRIMARY KEY ("user_id")
);

CREATE UNIQUE INDEX "email_verification_challenges_email_key"
ON "email_verification_challenges"("email");
CREATE INDEX "email_verification_challenges_expires_at_idx"
ON "email_verification_challenges"("expires_at");

CREATE TABLE "notification_deliveries" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ(3),

    CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "notification_deliveries_notification_id_channel_key"
ON "notification_deliveries"("notification_id", "channel");
CREATE INDEX "notification_deliveries_channel_status_created_at_idx"
ON "notification_deliveries"("channel", "status", "created_at");

ALTER TABLE "email_verification_challenges"
ADD CONSTRAINT "email_verification_challenges_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "notification_deliveries"
ADD CONSTRAINT "notification_deliveries_notification_id_fkey"
FOREIGN KEY ("notification_id") REFERENCES "notifications"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
