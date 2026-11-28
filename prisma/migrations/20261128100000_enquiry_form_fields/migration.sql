-- Website quote form: optional property size, privacy-consent timestamp, form language. Additive; existing enquiries unchanged.
ALTER TABLE "Enquiry"
  ADD COLUMN IF NOT EXISTS "propertySize" TEXT,
  ADD COLUMN IF NOT EXISTS "consentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "language" TEXT;
