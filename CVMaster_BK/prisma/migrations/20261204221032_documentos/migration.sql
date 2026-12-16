-- CreateEnum
CREATE TYPE "RolDocumento" AS ENUM ('RESPALDO', 'VISTA');

-- CreateTable
CREATE TABLE "documentos" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tipo" "TipoItem" NOT NULL,
    "itemId" TEXT NOT NULL,
    "rol" "RolDocumento" NOT NULL,
    "nombre" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "tamano" INTEGER NOT NULL,
    "datos" BYTEA NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "documentos_usuarioId_idx" ON "documentos"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "documentos_tipo_itemId_rol_key" ON "documentos"("tipo", "itemId", "rol");

-- AddForeignKey
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
