-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "sessionNo" INTEGER NOT NULL,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "chiefComplaint" TEXT,
    "painScore" INTEGER,
    "assessment" TEXT,
    "diagnosis" TEXT,
    "treatmentGiven" TEXT,
    "prescription" TEXT,
    "adviceLine" TEXT,
    "nextVisitDate" DATETIME,
    "fee" INTEGER NOT NULL,
    "discount" INTEGER NOT NULL DEFAULT 0,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Session_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Session" ("adviceLine", "assessment", "chiefComplaint", "createdAt", "date", "diagnosis", "fee", "id", "isPaid", "nextVisitDate", "painScore", "patientId", "prescription", "sessionNo", "treatmentGiven", "updatedAt") SELECT "adviceLine", "assessment", "chiefComplaint", "createdAt", "date", "diagnosis", "fee", "id", "isPaid", "nextVisitDate", "painScore", "patientId", "prescription", "sessionNo", "treatmentGiven", "updatedAt" FROM "Session";
DROP TABLE "Session";
ALTER TABLE "new_Session" RENAME TO "Session";
CREATE UNIQUE INDEX "Session_patientId_sessionNo_key" ON "Session"("patientId", "sessionNo");
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "businessName" TEXT NOT NULL,
    "doctorName" TEXT NOT NULL,
    "qualifications" TEXT,
    "logoPath" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "address" TEXT,
    "website" TEXT,
    "socialLinks" TEXT,
    "sessionPrice" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'PKR',
    "discountType" TEXT NOT NULL DEFAULT 'cash',
    "printTagline" TEXT,
    "printFooterText" TEXT,
    "showQrOnPrint" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Settings" ("address", "businessName", "currency", "doctorName", "email", "id", "logoPath", "phone", "printFooterText", "printTagline", "qualifications", "sessionPrice", "showQrOnPrint", "socialLinks", "updatedAt", "website", "whatsapp") SELECT "address", "businessName", "currency", "doctorName", "email", "id", "logoPath", "phone", "printFooterText", "printTagline", "qualifications", "sessionPrice", "showQrOnPrint", "socialLinks", "updatedAt", "website", "whatsapp" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
