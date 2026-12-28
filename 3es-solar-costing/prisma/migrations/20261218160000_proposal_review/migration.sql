CREATE TABLE "ProposalReview" (
 "id" TEXT NOT NULL, "quotationId" TEXT NOT NULL, "requestedBy" TEXT NOT NULL,
 "requestNote" TEXT NOT NULL DEFAULT '', "status" TEXT NOT NULL DEFAULT 'PENDING',
 "responseNote" TEXT NOT NULL DEFAULT '', "reviewedBy" TEXT,
 "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "reviewedAt" TIMESTAMP(3),
 CONSTRAINT "ProposalReview_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "ProposalReview_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "ProposalReview_status_check" CHECK ("status" IN ('PENDING','APPROVED','CHANGES_REQUESTED'))
);
CREATE UNIQUE INDEX "ProposalReview_quotationId_key" ON "ProposalReview"("quotationId");
CREATE INDEX "ProposalReview_status_requestedAt_idx" ON "ProposalReview"("status","requestedAt");
