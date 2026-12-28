CREATE TABLE "AppUser" ("id" TEXT NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "role" TEXT NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AppUser_pkey" PRIMARY KEY ("id"), CONSTRAINT "AppUser_agent_role" CHECK ("role" = 'AGENT'));
CREATE UNIQUE INDEX "AppUser_email_key" ON "AppUser"("email");
ALTER TABLE "Project" ADD COLUMN "createdById" TEXT;
ALTER TABLE "Quotation" ADD COLUMN "stage" TEXT NOT NULL DEFAULT 'FINAL';
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_stage_check" CHECK ("stage" IN ('INITIAL','FINAL'));
