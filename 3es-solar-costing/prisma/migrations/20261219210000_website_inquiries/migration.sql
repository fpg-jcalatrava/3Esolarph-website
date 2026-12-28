CREATE TABLE "WebsiteInquiry" (
  "reference" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "payloadDigest" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'NEW',
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WebsiteInquiry_pkey" PRIMARY KEY ("reference")
);
CREATE INDEX "WebsiteInquiry_status_receivedAt_idx" ON "WebsiteInquiry"("status", "receivedAt");
