CREATE TABLE "Quotation" (
  "id" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "revisionId" TEXT NOT NULL,
  "document" JSONB NOT NULL,
  "approvedBy" TEXT NOT NULL,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Quotation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Quotation_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Quotation_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "CostingRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Quotation_reference_key" ON "Quotation"("reference");
CREATE UNIQUE INDEX "Quotation_revisionId_key" ON "Quotation"("revisionId");
CREATE INDEX "Quotation_projectId_approvedAt_idx" ON "Quotation"("projectId", "approvedAt");
