-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Prestamo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "socioId" INTEGER NOT NULL,
    "libroId" INTEGER NOT NULL,
    "creado" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "devuelto" DATETIME,
    "vence" DATETIME NOT NULL,
    CONSTRAINT "Prestamo_socioId_fkey" FOREIGN KEY ("socioId") REFERENCES "Socio" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Prestamo_libroId_fkey" FOREIGN KEY ("libroId") REFERENCES "Libro" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
-- Editado a mano: los préstamos que ya existían vencen 14 días después de creados
INSERT INTO "new_Prestamo" ("creado", "devuelto", "id", "libroId", "socioId", "vence") SELECT "creado", "devuelto", "id", "libroId", "socioId", datetime("creado", '+14 days') FROM "Prestamo";
DROP TABLE "Prestamo";
ALTER TABLE "new_Prestamo" RENAME TO "Prestamo";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
