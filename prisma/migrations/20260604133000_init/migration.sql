-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "email" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "title" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "originalInput" TEXT NOT NULL,
    "analysisJson" TEXT NOT NULL,
    "empathyUnlocked" BOOLEAN NOT NULL DEFAULT false,
    "finalReportJson" TEXT,
    "clarityScore" INTEGER NOT NULL,
    "evidenceScore" INTEGER NOT NULL,
    "empathyScore" INTEGER NOT NULL,
    "biasAwarenessScore" INTEGER NOT NULL,
    "counterargumentHandlingScore" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SteelmanAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "userText" TEXT NOT NULL,
    "evaluationJson" TEXT NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "empathyScore" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SteelmanAttempt_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
