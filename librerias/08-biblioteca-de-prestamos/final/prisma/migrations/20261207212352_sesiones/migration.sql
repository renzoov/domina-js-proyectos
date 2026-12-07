-- AlterTable
ALTER TABLE "Socio" ADD COLUMN "clave" TEXT;

-- CreateTable
CREATE TABLE "Sesion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "socioId" INTEGER NOT NULL,
    "expira" DATETIME NOT NULL,
    CONSTRAINT "Sesion_socioId_fkey" FOREIGN KEY ("socioId") REFERENCES "Socio" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
