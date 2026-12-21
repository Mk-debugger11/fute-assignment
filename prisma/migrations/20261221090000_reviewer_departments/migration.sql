-- What the AI suggested, kept when a reviewer corrects "departments".
ALTER TABLE "Change" ADD COLUMN "aiDepartments" "Department"[];
UPDATE "Change" SET "aiDepartments" = "departments";
