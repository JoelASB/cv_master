import type { ListaCvs } from '@cvmaster/shared'
import { Link } from 'react-router'
import { api, useDatos } from '../lib/api.ts'
import { Cabecera, Carga } from '../ui/basicos.tsx'
import { FichaCv } from '../ui/FichaCv.tsx'

const cargar = () => api.get<ListaCvs>('/cvs')

export function MisCvs() {
  const r = useDatos(cargar)
  return (
    <>
      <Cabecera titulo="Mis CVs" detalle="Cada CV es una selección de tu perfil. Si cambias un dato allí, cambia en todos." />
      <Carga r={r}>
        {({ cvs, limite }) => (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {cvs.map((cv) => <FichaCv key={cv.id} cv={cv} alBorrar={r.recargar} />)}
              {(limite === null || cvs.length < limite) && (
                <li><Link to="/cvs/nuevo" className="nuevo grid h-full min-h-44 place-items-center">+ Nuevo CV</Link></li>
              )}
            </ul>
            {limite !== null && (
              <p className="mt-6 text-gris">
                {cvs.length < limite
                  ? `Usas ${cvs.length} de ${limite} CVs del plan gratuito.`
                  : `Llegaste al límite de ${limite} CVs del plan gratuito. Para crear otro, elimina uno o reutiliza uno existente.`}
              </p>
            )}
          </>
        )}
      </Carga>
    </>
  )
}
