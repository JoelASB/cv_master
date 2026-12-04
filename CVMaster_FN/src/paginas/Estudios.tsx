import { estudioSchema, formatoMes, type Estudio } from '@cvmaster/shared'
import { useState } from 'react'
import { api, useLista } from '../lib/api.ts'
import { ESTADOS } from '../lib/textos.ts'
import { BotonBorrar, Cabecera, Carga } from '../ui/basicos.tsx'
import { Formulario } from '../ui/Formulario.tsx'

export function Estudios() {
  const r = useLista<Estudio>('/estudios')
  const [editando, setEditando] = useState<Estudio | 'nuevo' | null>(null)
  return (
    <>
      <Cabecera titulo="Estudios" detalle="Colegio, instituto o universidad. Los cursos sueltos van en Certificados." />
      <Carga r={r}>
        {(lista) => (
          <ul className="space-y-3">
            {lista.map((e) => (
              <li key={e.id} className="ficha grid items-center gap-4 sm:grid-cols-[1fr_7rem_7rem_auto]">
                <div className="min-w-0 wrap-anywhere">
                  <h2 className="text-lg font-bold">{e.institucion}</h2>
                  <p className="text-gris">{e.carrera}</p>
                </div>
                <p><span className="block text-sm text-gris">Inicio</span>{formatoMes(e.inicio)}</p>
                <p><span className="block text-sm text-gris">{ESTADOS[e.estado]}</span>{formatoMes(e.fin) || '—'}</p>
                <div className="flex">
                  <button type="button" className="boton-texto" aria-label={`Editar ${e.institucion}`} onClick={() => setEditando(e)}>Editar</button>
                  <BotonBorrar nombre={e.institucion} alBorrar={async () => { await api.borrar(`/estudios/${e.id}`); r.recargar() }} />
                </div>
              </li>
            ))}
            <li>
              <button type="button" className="nuevo w-full" onClick={() => setEditando('nuevo')}>+ Nuevos estudios</button>
            </li>
          </ul>
        )}
      </Carga>
      {editando && (
        <Formulario<Omit<Estudio, 'id'>>
          titulo={editando === 'nuevo' ? 'Nuevos estudios' : 'Editar estudios'}
          ruta="/estudios"
          esquema={estudioSchema}
          item={editando === 'nuevo' ? undefined : editando}
          vacio={{ institucion: '', carrera: '', estado: 'EN_PROCESO', inicio: '', fin: '' }}
          campos={[
            { nombre: 'institucion', label: 'Institución' },
            { nombre: 'carrera', label: 'Carrera o nivel' },
            { nombre: 'estado', label: 'Estado', tipo: 'opciones', opciones: ESTADOS },
            { nombre: 'inicio', label: 'Inicio', tipo: 'mes' },
            { nombre: 'fin', label: 'Fin', tipo: 'mes', ayuda: 'Vacío si está en proceso' },
          ]}
          alCerrar={() => setEditando(null)}
          alGuardar={r.recargar}
        />
      )}
    </>
  )
}
