-- Edited by hand: rename keeps existing users, the generated version would fail on them.
ALTER TYPE "Role" RENAME VALUE 'MARKETING' TO 'VIEWER';

-- DropForeignKey
ALTER TABLE "Alert" DROP CONSTRAINT "Alert_changeId_organisationId_fkey";

-- DropIndex
DROP INDEX "Alert_changeId_department_key";

-- DropIndex
DROP INDEX "Decision_changeId_organisationId_key";

-- AlterTable
ALTER TABLE "Alert" DROP COLUMN "changeId",
ADD COLUMN     "decisionId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Alert_organisationId_department_idx" ON "Alert"("organisationId", "department");

-- CreateIndex
CREATE UNIQUE INDEX "Alert_decisionId_department_key" ON "Alert"("decisionId", "department");

-- CreateIndex
CREATE INDEX "Decision_changeId_idx" ON "Decision"("changeId");

-- CreateIndex
CREATE UNIQUE INDEX "Decision_id_organisationId_key" ON "Decision"("id", "organisationId");

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_decisionId_organisationId_fkey" FOREIGN KEY ("decisionId", "organisationId") REFERENCES "Decision"("id", "organisationId") ON DELETE RESTRICT ON UPDATE CASCADE;

