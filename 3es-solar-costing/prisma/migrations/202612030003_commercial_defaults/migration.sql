CREATE TABLE "CommercialDefaults" (
  "id" INTEGER NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "settings" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommercialDefaults_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommercialDefaults_singleton" CHECK ("id" = 1),
  CONSTRAINT "CommercialDefaults_positive_version" CHECK ("version" > 0)
);
