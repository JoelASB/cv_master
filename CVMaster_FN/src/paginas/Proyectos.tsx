import { proyectoSchema, type Proyecto } from '@cvmaster/shared'
import { useState } from 'react'
import { api, useLista } from '../lib/api.ts'
import { docsDe, useDocumentos } from '../lib/documentos.ts'
import { BotonBorrar, Cabecera, Carga } from '../ui/basicos.tsx'
import { VerRespaldo, Vista } from '../ui/Documentos.tsx'
import { Formulario } from '../ui/Formulario.tsx'

export function Proyectos() {
  const r = useLista<Proyecto>('/proyectos')
  const docs = useDocumentos()
  const [editando, setEditando] = useState<Proyecto | 'nuevo' | null>(null)
  return (
    <>
      <Cabecera titulo="Proyectos" detalle="Trabajos propios, de estudio o freelance que quieras mostrar." />
      <Carga r={r}>
        {(lista) => (
          <ul className="grid gap-4 md:grid-cols-2">
            {lista.map((p) => {
              const d = docsDe(docs.datos, 'PROYECTO', p.id)
              return (
              <li key={p.id} className="ficha flex min-w-0 flex-col gap-3 overflow-hidden wrap-anywhere">
                {d.VISTA && <Vista doc={d.VISTA} className="-mx-5 -mt-5 mb-1 h-40 w-[calc(100%+2.5rem)] border-b border-linea" />}
                <h2 className="text-lg font-bold">{p.nombre}</h2>
                {p.descripcion && <p className="whitespace-pre-line text-gris">{p.descripcion}</p>}
                {p.tecnologias.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5">{p.tecnologias.map((t) => <li key={t} className="etiqueta">{t}</li>)}</ul>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-x-3">
                  {p.urlDemo && <a className="text-sm underline" href={p.urlDemo} target="_blank" rel="noreferrer">Ver demo</a>}
                  {p.urlRepo && <a className="text-sm underline" href={p.urlRepo} target="_blank" rel="noreferrer">Ver código</a>}
                  <VerRespaldo doc={d.RESPALDO} texto="Ver constancia" />
                  <div className="ml-auto flex">
                    <button type="button" className="boton-texto" aria-label={`Editar ${p.nombre}`} onClick={() => setEditando(p)}>Editar</button>
                    <BotonBorrar nombre={p.nombre} alBorrar={async () => { await api.borrar(`/proyectos/${p.id}`); r.recargar() }} />
                  </div>
                </div>
              </li>
              )
            })}
            <li><button type="button" className="nuevo h-full min-h-36 w-full" onClick={() => setEditando('nuevo')}>+ Nuevo proyecto</button></li>
          </ul>
        )}
      </Carga>
      {editando && (
        <Formulario<Omit<Proyecto, 'id'>>
          titulo={editando === 'nuevo' ? 'Nuevo proyecto' : 'Editar proyecto'}
          ruta="/proyectos"
          esquema={proyectoSchema}
          item={editando === 'nuevo' ? undefined : editando}
          vacio={{ nombre: '', descripcion: '', tecnologias: [], urlRepo: '', urlDemo: '' }}
          campos={[
            { nombre: 'nombre', label: 'Nombre' },
            { nombre: 'descripcion', label: 'Descripción', tipo: 'largo' },
            { nombre: 'tecnologias', label: 'Tecnologías', tipo: 'lista', ayuda: 'Separadas por comas' },
            { nombre: 'urlDemo', label: 'Enlace al proyecto', tipo: 'url' },
            { nombre: 'urlRepo', label: 'Enlace al código', tipo: 'url' },
          ]}
          documentos={{
            ruta: 'proyectos',
            respaldo: 'Constancia o certificado del proyecto',
            actuales: editando === 'nuevo' ? {} : docsDe(docs.datos, 'PROYECTO', editando.id),
          }}
          alCerrar={() => setEditando(null)}
          alGuardar={() => { r.recargar(); docs.recargar() }}
        />
      )}
    </>
  )
}
