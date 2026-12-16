# CV-MASTER

Registra tu información profesional una sola vez (perfil maestro) y arma un CV distinto para cada sector, listo para descargar en PDF. El plan completo está en `Plan/`.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `CVMaster_FN/` | React + Vite + TypeScript + Tailwind: pantallas, formularios y PDF (`client/` en el plan) |
| `CVMaster_BK/` | Express + Prisma + PostgreSQL: API REST y autenticación (`server/` en el plan) |
| `shared/` | Esquemas Zod, tipos y reglas usados por ambos |

Es un solo proyecto con npm workspaces: los comandos se ejecutan desde la raíz.

## Primera vez

Necesitas Node 22.12 o superior y Docker Desktop abierto (o tu propio PostgreSQL).

1. `npm install`
2. Si no existe `CVMaster_BK/.env`, copia `.env.example` con ese nombre y completa `JWT_SECRET`.
3. `npm run db:up` levanta PostgreSQL en Docker.
4. `npm run db:migrate` crea las tablas.
5. `npm run dev` inicia la API (puerto 4000) y la web: <http://localhost:5173>

Los días siguientes basta con `npm run db:up` y `npm run dev`.

### Lectura de documentos con IA (opcional)

El botón «Completar con IA» lee el certificado o constancia subido y rellena el formulario usando Gemini. Sin configurarlo, todo lo demás funciona y el botón no aparece. Para activarlo:

1. Crea una clave en Google AI Studio: <https://aistudio.google.com/apikey>
2. En `CVMaster_BK/.env` descomenta `GEMINI_API_KEY` y pégala ahí.
3. Reinicia la API.

Si Google retira el modelo, cambia `GEMINI_MODELO`. Hay un límite de 30 lecturas por usuario y hora.

## Otros comandos

- `npm test`: pruebas. Las de API se omiten si no defines `TEST_DATABASE_URL`.
- `npm run typecheck`, `npm run lint`, `npm run build`
- `npm run db:studio -w cvmaster_bk`: ver la base de datos en el navegador.

Para las pruebas de API, una sola vez:

1. `docker compose exec db createdb -U cvmaster cvmaster_test`
2. Descomenta `TEST_DATABASE_URL` en `CVMaster_BK/.env`.
3. Aplica las migraciones a esa base. En PowerShell, dentro de `CVMaster_BK`:
   `$env:DATABASE_URL="postgresql://cvmaster:cvmaster@localhost:5432/cvmaster_test"; npx prisma migrate deploy; Remove-Item Env:DATABASE_URL`

## Publicar

1. **API y base (Render):** New > Blueprint, elige el repositorio (usa `render.yaml`). En `CLIENT_URL` pon la URL de Vercel.
2. **Web (Vercel):** importa el repositorio con Root Directory `CVMaster_FN`. Define `VITE_API_URL` con la URL de Render, sin barra final.

## Decisiones

- `cv_items` guarda referencias, no copias. Como apunta a varias tablas no puede tener clave foránea: la API valida al guardar y limpia al eliminar.
- La vista previa es el mismo PDF que se descarga. Incrusta DejaVu Sans: cubre latino, griego, cirílico y símbolos, pero no emojis en color ni chino o japonés.
- Los archivos (certificados, constancias e imágenes de tarjeta) se guardan en PostgreSQL, tabla `documentos`, hasta 8 MB cada uno. No van al disco del servidor porque Render lo borra en cada despliegue. Si crecen mucho, se pueden mover a Cloudinary o Supabase Storage sin cambiar la interfaz.
- El tipo de archivo se reconoce por su contenido, no por su extensión. Se aceptan PDF e imágenes; SVG no, porque puede llevar código.
- Prisma está fijado en la versión 7; la 8 aún es release candidate.
- Las columnas para versiones de texto (técnica o general) ya existen; su interfaz es de la fase 2.
