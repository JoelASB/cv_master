-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('GRATUITO', 'PREMIUM');

-- CreateEnum
CREATE TYPE "TipoItem" AS ENUM ('ESTUDIO', 'EXPERIENCIA', 'LOGRO', 'PROYECTO', 'HABILIDAD', 'IDIOMA', 'CERTIFICADO');

-- CreateEnum
CREATE TYPE "VersionTexto" AS ENUM ('GENERAL', 'TECNICA');

-- CreateEnum
CREATE TYPE "EstadoEstudio" AS ENUM ('EN_PROCESO', 'CONCLUIDO', 'EGRESADO', 'TITULADO');

-- CreateEnum
CREATE TYPE "NivelIdioma" AS ENUM ('BASICO', 'INTERMEDIO', 'AVANZADO', 'NATIVO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "plan" "Plan" NOT NULL DEFAULT 'GRATUITO',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "perfil" (
    "usuarioId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "titular" TEXT NOT NULL DEFAULT '',
    "emailContacto" TEXT NOT NULL DEFAULT '',
    "telefono" TEXT NOT NULL DEFAULT '',
    "ciudad" TEXT NOT NULL DEFAULT '',
    "linkedin" TEXT NOT NULL DEFAULT '',
    "github" TEXT NOT NULL DEFAULT '',
    "web" TEXT NOT NULL DEFAULT '',
    "resumenes" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "perfil_pkey" PRIMARY KEY ("usuarioId")
);

-- CreateTable
CREATE TABLE "estudios" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "institucion" TEXT NOT NULL,
    "carrera" TEXT NOT NULL,
    "estado" "EstadoEstudio" NOT NULL,
    "inicio" TEXT NOT NULL,
    "fin" TEXT NOT NULL DEFAULT '',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "estudios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experiencias" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "empresa" TEXT NOT NULL,
    "puesto" TEXT NOT NULL,
    "inicio" TEXT NOT NULL,
    "fin" TEXT NOT NULL DEFAULT '',
    "descripcion" TEXT NOT NULL DEFAULT '',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "experiencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logros" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "experienciaId" TEXT NOT NULL,
    "textoGeneral" TEXT NOT NULL,
    "textoTecnico" TEXT NOT NULL DEFAULT '',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proyectos" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "tecnologias" TEXT[],
    "urlRepo" TEXT NOT NULL DEFAULT '',
    "urlDemo" TEXT NOT NULL DEFAULT '',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proyectos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "habilidades" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "etiquetas" TEXT[],
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "habilidades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idiomas" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "idioma" TEXT NOT NULL,
    "nivel" "NivelIdioma" NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idiomas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificados" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "institucion" TEXT NOT NULL,
    "nivel" TEXT NOT NULL DEFAULT '',
    "fecha" TEXT NOT NULL,
    "etiqueta" TEXT NOT NULL DEFAULT '',
    "enlace" TEXT NOT NULL DEFAULT '',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "certificados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cvs" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "plantilla" TEXT NOT NULL DEFAULT 'CLASICA',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cvs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cv_items" (
    "cvId" TEXT NOT NULL,
    "tipo" "TipoItem" NOT NULL,
    "itemId" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,
    "version" "VersionTexto" NOT NULL DEFAULT 'GENERAL',

    CONSTRAINT "cv_items_pkey" PRIMARY KEY ("cvId","tipo","itemId")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "estudios_usuarioId_idx" ON "estudios"("usuarioId");

-- CreateIndex
CREATE INDEX "experiencias_usuarioId_idx" ON "experiencias"("usuarioId");

-- CreateIndex
CREATE INDEX "logros_usuarioId_idx" ON "logros"("usuarioId");

-- CreateIndex
CREATE INDEX "logros_experienciaId_idx" ON "logros"("experienciaId");

-- CreateIndex
CREATE INDEX "proyectos_usuarioId_idx" ON "proyectos"("usuarioId");

-- CreateIndex
CREATE INDEX "habilidades_usuarioId_idx" ON "habilidades"("usuarioId");

-- CreateIndex
CREATE INDEX "idiomas_usuarioId_idx" ON "idiomas"("usuarioId");

-- CreateIndex
CREATE INDEX "certificados_usuarioId_idx" ON "certificados"("usuarioId");

-- CreateIndex
CREATE INDEX "cvs_usuarioId_idx" ON "cvs"("usuarioId");

-- CreateIndex
CREATE INDEX "cv_items_tipo_itemId_idx" ON "cv_items"("tipo", "itemId");

-- AddForeignKey
ALTER TABLE "perfil" ADD CONSTRAINT "perfil_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estudios" ADD CONSTRAINT "estudios_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiencias" ADD CONSTRAINT "experiencias_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logros" ADD CONSTRAINT "logros_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logros" ADD CONSTRAINT "logros_experienciaId_fkey" FOREIGN KEY ("experienciaId") REFERENCES "experiencias"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proyectos" ADD CONSTRAINT "proyectos_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "habilidades" ADD CONSTRAINT "habilidades_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idiomas" ADD CONSTRAINT "idiomas_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificados" ADD CONSTRAINT "certificados_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cvs" ADD CONSTRAINT "cvs_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cv_items" ADD CONSTRAINT "cv_items_cvId_fkey" FOREIGN KEY ("cvId") REFERENCES "cvs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
