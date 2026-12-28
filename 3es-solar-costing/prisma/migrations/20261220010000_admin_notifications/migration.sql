CREATE TABLE "AdminNotification" (
  "id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "projectId" TEXT,
  "reviewId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "readAt" TIMESTAMP(3),
  CONSTRAINT "AdminNotification_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AdminNotification_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AdminNotification_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "ProposalReview"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "AdminNotification_readAt_createdAt_idx" ON "AdminNotification"("readAt", "createdAt");
INSERT INTO "AdminNotification" ("id", "kind", "projectId", "createdAt")
SELECT 'initial_project_' || p."id", 'ECOMMERCE_REQUEST', p."id", p."createdAt"
FROM "Project" p JOIN "WebsiteInquiry" i ON i."reference" = p."websiteInquiryReference"
WHERE p."source" = 'ECOMMERCE' AND i."status" <> 'CLOSED'
AND NOT EXISTS (SELECT 1 FROM "Quotation" q JOIN "AuditLog" a ON a."target" = q."id" AND a."action" = 'QUOTATION_EMAIL_SENT' WHERE q."projectId" = p."id");
INSERT INTO "AdminNotification" ("id", "kind", "projectId", "reviewId", "createdAt")
SELECT 'initial_review_' || r."id", 'PROPOSAL_REVIEW', q."projectId", r."id", r."requestedAt"
FROM "ProposalReview" r JOIN "Quotation" q ON q."id" = r."quotationId" WHERE r."status" = 'PENDING';
