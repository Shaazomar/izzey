-- Reason printed on invoices issued without VAT (e.g. § 19 UStG). Nullable; existing invoices unchanged.
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "vatNote" TEXT;
