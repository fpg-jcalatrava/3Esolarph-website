-- Keep the original shared defaults (id 1) and allow one record per package size.
ALTER TABLE "CommercialDefaults" DROP CONSTRAINT "CommercialDefaults_singleton";
ALTER TABLE "CommercialDefaults" ADD CONSTRAINT "CommercialDefaults_package_size"
  CHECK ("id" IN (1, 6, 8, 10, 12, 16, 18));
