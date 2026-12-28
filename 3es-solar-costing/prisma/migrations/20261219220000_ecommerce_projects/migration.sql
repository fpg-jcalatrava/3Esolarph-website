ALTER TABLE "Project" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'INTERNAL';
ALTER TABLE "Project" ADD COLUMN "websiteInquiryReference" TEXT;
CREATE UNIQUE INDEX "Project_websiteInquiryReference_key" ON "Project"("websiteInquiryReference");
