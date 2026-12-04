import type { CvResumen } from '@cvmaster/shared'
import { useState } from 'react'
import { Link } from 'react-router'
import { api, mensaje } from '../lib/api.ts'
import { descargarCv } from '../lib/descargar.ts'
import { fechaCorta } from '../lib/textos.ts'
import { Aviso, BotonBorrar } from './basicos.tsx'

export function FichaCv({ cv, alBorrar }: { cv: CvResumen; alBorrar?(): void }) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function descargar() {
    setOcupado(true)
    setError('')
    try {
      await descargarCv(cv.id)
    } catch (e) {
      setError(mensaje(e))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <li className="ficha flex min-w-0 flex-col gap-1 wrap-anywhere">
      <h2 className="text-lg font-bold">
        <Link className="hover:underline" to={`/cvs/${cv.id}`}>{cv.nombre}</Link>
      </h2>
      <p>{cv.sector}</p>
      <p className="text-sm text-gris">Plantilla clásica, {cv.totalItems} {cv.totalItems === 1 ? 'ítem' : 'ítems'}</p>
      <p className="text-sm text-gris">Editado el {fechaCorta(cv.actualizadoEn)}</p>
      {error && <Aviso>{error}</Aviso>}
      <div className="mt-auto flex flex-wrap items-center gap-1 pt-4">
        <button type="button" className="boton" aria-label={`Descargar PDF de ${cv.nombre}`} disabled={ocupado} onClick={descargar}>
          {ocupado ? 'Generando…' : 'Descargar PDF'}
        </button>
        <Link className="boton-texto" aria-label={`Editar ${cv.nombre}`} to={`/cvs/${cv.id}`}>Editar</Link>
        {alBorrar && (
          <BotonBorrar
            nombre={cv.nombre}
            detalle="Se elimina este CV. Tu perfil maestro no cambia."
            alBorrar={async () => {
              await api.borrar(`/cvs/${cv.id}`)
              alBorrar()
            }}
          />
        )}
      </div>
    </li>
  )
}
