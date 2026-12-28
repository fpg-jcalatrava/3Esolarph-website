CREATE TABLE "CalculationPreview" (
  "id" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CalculationPreview_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CalculationPreview_expiresAt_idx" ON "CalculationPreview"("expiresAt");
