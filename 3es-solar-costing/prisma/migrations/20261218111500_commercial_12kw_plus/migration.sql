ALTER TABLE "CommercialDefaults" DROP CONSTRAINT "CommercialDefaults_package_size";
ALTER TABLE "CommercialDefaults" ADD CONSTRAINT "CommercialDefaults_package_size" CHECK ("id" IN (1, 6, 8, 10, 12, 16, 18, 1010, 1012));
