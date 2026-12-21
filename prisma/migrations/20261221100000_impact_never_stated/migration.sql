-- Briefs do not say which department is affected, so an impact is never "stated".
UPDATE "Change" SET "certainty" = 'INFERRED' WHERE "certainty" = 'STATED';
ALTER TYPE "Certainty" RENAME TO "Certainty_old";
CREATE TYPE "Certainty" AS ENUM ('INFERRED', 'UNCERTAIN');
ALTER TABLE "Change" ALTER COLUMN "certainty" TYPE "Certainty" USING ("certainty"::text::"Certainty");
DROP TYPE "Certainty_old";
