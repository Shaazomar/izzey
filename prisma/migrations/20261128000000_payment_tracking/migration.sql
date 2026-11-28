-- Payment tracking: transaction reference + confirmation on payments, secret link token on invoices.
-- Additive and idempotent; existing invoices and payments keep all their values.
ALTER TABLE "Payment"
  ADD COLUMN IF NOT EXISTS "reference" TEXT,
  ADD COLUMN IF NOT EXISTS "confirmedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "confirmedByName" TEXT;

-- Payments recorded before this change were already treated as received, so mark them confirmed
-- (at the time they were recorded). PENDING / FAILED rows are left untouched.
UPDATE "Payment" SET "confirmedAt" = "createdAt" WHERE "status" = 'PAID' AND "confirmedAt" IS NULL;

CREATE INDEX IF NOT EXISTS "Payment_invoiceId_status_idx" ON "Payment"("invoiceId", "status");

ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "publicToken" TEXT;
-- 2 x random UUID (no dashes) = 64 hex chars of unguessable token for every existing invoice.
UPDATE "Invoice"
SET "publicToken" = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
WHERE "publicToken" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "Invoice_publicToken_key" ON "Invoice"("publicToken");
